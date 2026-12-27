"use client";

import { useSyncExternalStore } from "react";
import { isoToday } from "./dates";
import { reducer, type Action } from "./model";
import type { AppData } from "./types";
import { validateBackup } from "./validation";

/**
 * The server (PostgreSQL, through /api) is the only source of truth.
 *
 * - On start, the data comes from GET /api/data. A copy is kept in
 *   localStorage only to *show* the app offline (read-only).
 * - dispatch() applies the action on screen at once (same pure reducer as the
 *   server) and queues it for POST /api/actions, one request at a time.
 * - Typing (notes, goals, names, motto) is grouped: only the last value is sent,
 *   after a short pause, so a sentence is not one request per key.
 * - If a save fails, the screen goes back to what the server has and says so.
 */

const CACHE_KEY = "loop:cache"; // read-only copy for offline viewing
const TYPING_DELAY_MS = 600;

export type SyncState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "saving" }
  | { status: "offline" } // showing the cached copy, changes disabled
  | { status: "error"; message: string };

let current: AppData | null = null;
let sync: SyncState = { status: "loading" };
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function setSync(next: SyncState) {
  sync = next;
  emit();
}

function goToLogin() {
  localStorage.removeItem(CACHE_KEY);
  window.location.replace("/login");
}

function readCache(): AppData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? validateBackup(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeCache(data: AppData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // storage full or blocked: the cache is optional
  }
}

/** (Re)loads everything from the server. */
async function load() {
  try {
    const res = await fetch("/api/data", { cache: "no-store" });
    if (res.status === 401) return goToLogin();
    if (!res.ok) throw new Error(String(res.status));
    current = (await res.json()) as AppData;
    writeCache(current);
    setSync({ status: "ready" });
    closePastDays();
  } catch {
    const cached = readCache();
    if (cached && !current) current = cached;
    setSync(current ? { status: "offline" } : { status: "error", message: "Sem conexão com o servidor." });
  }
}

/* ---------- closing the days that are over (unmarked → ✗) ---------- */

let closeRefusedOn: string | null = null; // the server said no today: do not insist in a loop

/** Runs after every load, so it always starts from what the server has. */
function closePastDays() {
  const today = isoToday();
  if (!current || closeRefusedOn === today) return;
  const action: Action = { type: "closeDays", today };
  if (reducer(current, action) !== current) dispatch(action);
}

/** App left open past midnight: load again, which closes the day. */
function watchMidnight() {
  let day = isoToday();
  window.setInterval(() => {
    if (isoToday() === day || sync.status !== "ready" || queue.length) return;
    day = isoToday();
    void load();
  }, 30_000);
}

function start() {
  // The login page has no data to load (and a 401 there would reload it forever).
  if (started || typeof window === "undefined" || window.location.pathname === "/login") return;
  started = true;
  void load();
  watchMidnight();
  window.addEventListener("online", () => void load());
  window.addEventListener("offline", () => setSync({ status: "offline" }));
  // Leaving the page: send any pending typing right away.
  window.addEventListener("pagehide", () => flushTyping(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushTyping(true);
    else if (sync.status === "ready" && !queue.length) void load(); // back to the app: pick up changes from other devices
  });
}

/* ---------- sending ---------- */

const queue: Action[] = [];
let sending = false;

async function post(action: Action, keepalive = false): Promise<Response> {
  return fetch("/api/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
    keepalive,
  });
}

async function drain() {
  if (sending) return;
  sending = true;
  setSync({ status: "saving" });
  while (queue.length) {
    const action = queue[0];
    let res: Response | null = null;
    try {
      res = await post(action);
    } catch {
      res = null;
    }
    if (res?.status === 401) return goToLogin();
    if (!res?.ok) {
      const message = res
        ? ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Erro ao salvar."
        : "Sem conexão: a última alteração não foi salva.";
      if (action.type === "closeDays" && res) closeRefusedOn = isoToday();
      queue.length = 0;
      typing.clear();
      sending = false;
      await load(); // show exactly what the server has
      setSync({ status: "error", message });
      return;
    }
    queue.shift();
  }
  sending = false;
  writeCache(current!);
  setSync({ status: "ready" });
}

/* ---------- grouping keystrokes ---------- */

const typing = new Map<string, Action>();
let typingTimer: ReturnType<typeof setTimeout> | undefined;

function typingKey(a: Action): string | null {
  switch (a.type) {
    case "setNotes":
      return `notes:${a.key}`;
    case "setGoalText":
      return `goal:${a.key}:${a.index}`;
    case "renameHabit":
      return `name:${a.key}:${a.habitId}`;
    case "setMotto":
      return "motto";
    case "setImageStyle": // color pickers fire on every drag step
      return "imageStyle";
    default:
      return null;
  }
}

/** Moves pending typing into the send queue (keepalive: the page is closing). */
function flushTyping(keepalive = false) {
  clearTimeout(typingTimer);
  if (!typing.size) return;
  const pending = [...typing.values()];
  typing.clear();
  if (keepalive) {
    pending.forEach((a) => void post(a, true).catch(() => {}));
    return;
  }
  queue.push(...pending);
  void drain();
}

/* ---------- public API (same shape the screens always used) ---------- */

export function dispatch(action: Action) {
  if (!current) return;
  if (sync.status === "offline" || sync.status === "loading") {
    setSync({ status: "error", message: "Sem conexão: só dá para ver os dados agora." });
    return;
  }
  current = reducer(current, action);
  emit();

  const key = typingKey(action);
  if (key) {
    typing.set(key, action);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => flushTyping(), TYPING_DELAY_MS);
    if (sync.status !== "saving") setSync({ status: "saving" });
    return;
  }
  flushTyping(); // keep the order: earlier typing goes first
  queue.push(action);
  void drain();
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** null until the data arrives from the server (or the offline copy). */
export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

const LOADING: SyncState = { status: "loading" };

export function useSyncState(): SyncState {
  return useSyncExternalStore(subscribe, () => sync, () => LOADING);
}

/** Fetches everything from the server again (after an import, for example). */
export function reload(): Promise<void> {
  return load();
}

export async function logout() {
  flushTyping(true);
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    goToLogin();
  }
}

/* ---------- today's date, refreshed when the app comes back or the day changes ---------- */

function subscribeToday(listener: () => void) {
  const timer = window.setInterval(listener, 60_000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** "YYYY-MM-DD" in local time; "" during server rendering. */
export function useToday(): string {
  return useSyncExternalStore(subscribeToday, () => isoToday(), () => "");
}

/* ---------- which month the Mês / Histórico / Ajustes screens are showing ---------- */

let viewKey: string | null = null;
const viewListeners = new Set<() => void>();

export function setViewKey(key: string) {
  viewKey = key;
  viewListeners.forEach((l) => l());
}

function subscribeView(listener: () => void) {
  viewListeners.add(listener);
  return () => viewListeners.delete(listener);
}

/** Month being viewed; defaults to the current month. */
export function useViewKey(): string | null {
  const today = useToday();
  const key = useSyncExternalStore(subscribeView, () => viewKey, () => null);
  return key ?? (today ? today.slice(0, 7) : null);
}

/* ---------- which wheel the Mês screen shows, and which week ---------- */

export type WheelMode = "month" | "week";
const MODE_KEY = "loop:roda"; // remembered on this device
let wheelMode: WheelMode | null = null;
let viewWeek: string | null = null; // Monday of the week shown
const wheelListeners = new Set<() => void>();

function emitWheel() {
  wheelListeners.forEach((l) => l());
}

function subscribeWheel(listener: () => void) {
  wheelListeners.add(listener);
  return () => wheelListeners.delete(listener);
}

function readMode(): WheelMode {
  if (wheelMode) return wheelMode;
  try {
    wheelMode = localStorage.getItem(MODE_KEY) === "week" ? "week" : "month";
  } catch {
    wheelMode = "month";
  }
  return wheelMode;
}

export function setWheelMode(mode: WheelMode) {
  wheelMode = mode;
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // not remembered, still works
  }
  emitWheel();
}

export function useWheelMode(): WheelMode {
  return useSyncExternalStore(subscribeWheel, readMode, () => "month");
}

/** null = the current week. */
export function setViewWeek(start: string | null) {
  viewWeek = start;
  emitWheel();
}

export function useViewWeek(): string | null {
  return useSyncExternalStore(subscribeWheel, () => viewWeek, () => null);
}
