"use client";

import { useSyncExternalStore } from "react";
import { isoToday } from "./dates";
import { emptyData, reducer, validateBackup, type Action } from "./model";
import type { AppData } from "./types";

/**
 * A tiny external store: the reducer in model.ts computes the next state,
 * this module keeps it in memory, saves it to localStorage and tells
 * React to re-render (useSyncExternalStore). On the server/at build time
 * there is no data yet, so components render a skeleton first.
 */

const STORAGE_KEY = "loop:v1";
const listeners = new Set<() => void>();
let current: AppData | null = null;

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return validateBackup(JSON.parse(raw));
  } catch {
    // Corrupt or blocked storage: start fresh rather than crash.
  }
  return emptyData();
}

function save(data: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the data: reload it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      current = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): AppData {
  current ??= load();
  return current;
}

const getServerSnapshot = () => null;

export function dispatch(action: Action) {
  current = reducer(getSnapshot(), action);
  save(current);
  emit();
}

/** null until the browser data is loaded (first render after hydration). */
export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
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
