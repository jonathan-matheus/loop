import { addMonths, daysInMonth, isoDate, splitIsoDate } from "./dates";
import type { ImageStyle } from "./imageStyle";
import { MAX_GOALS, MAX_HABITS, type AppData, type GoalStatus, type Habit, type Mark, type MonthData } from "./types";

export const DEFAULT_MOTTO =
  "A disciplina não se importa como você se sente. A disciplina é fazer o que precisa ser feito, mesmo quando você não sente vontade de fazê-lo.";

export function emptyData(): AppData {
  return { version: 1, motto: DEFAULT_MOTTO, months: {} };
}

/** A month starts with no key goals; they are added one by one. */
export function emptyGoals(): MonthData["keyGoals"] {
  return [];
}

/**
 * The month as it should be shown. A month nobody has touched yet inherits
 * the habits of the latest earlier month, like rewriting the list on a new board.
 * Reading never writes; the month is only saved on its first change.
 */
export function resolveMonth(data: AppData, key: string): MonthData {
  const existing = data.months[key];
  if (existing) return existing;
  const previous = Object.keys(data.months)
    .filter((k) => k < key)
    .sort()
    .pop();
  return {
    habits: previous ? data.months[previous].habits.map((h) => ({ ...h })) : [],
    marks: {},
    notes: "",
    keyGoals: emptyGoals(),
  };
}

/** Does this day count for the habit? Not before it was created, unless it was marked by hand. */
export function isExpected(habit: Habit, iso: string, mark: Mark | undefined): boolean {
  return mark !== undefined || !habit.since || iso >= habit.since;
}

/** After a longer absence (or an old backup) the months nobody used stay out of the history. */
const MAX_UNUSED_MONTHS = 12;

/**
 * Closes the days that are over: every expected day before `today` still without
 * a mark becomes ✗. Covers the months already used and the ones that went by
 * since the last of them. Returns the same object when there is nothing to close.
 */
export function closeDays(data: AppData, today: string): AppData {
  const { key: todayKey, day: todayDay } = splitIsoDate(today);
  const keys = Object.keys(data.months).filter((k) => k <= todayKey).sort();
  if (!keys.length) return data;

  const unused: string[] = [];
  for (let k = addMonths(keys[keys.length - 1], 1); k <= todayKey && unused.length <= MAX_UNUSED_MONTHS; k = addMonths(k, 1)) unused.push(k);
  if (unused.length <= MAX_UNUSED_MONTHS) keys.push(...unused);

  let result = data;
  for (const key of keys) {
    const month = resolveMonth(result, key);
    const last = key === todayKey ? todayDay - 1 : daysInMonth(key);
    const marks = { ...month.marks };
    let changed = false;
    for (const habit of month.habits) {
      const byDay = { ...marks[habit.id] };
      for (let day = 1; day <= last; day++) {
        if (byDay[day] || !isExpected(habit, isoDate(key, day), undefined)) continue;
        byDay[day] = "fail";
        changed = true;
      }
      marks[habit.id] = byDay;
    }
    if (changed) result = { ...result, months: { ...result.months, [key]: { ...month, marks } } };
  }
  return result;
}

/** New habit id. The browser creates it, so the server and the screen agree on it. */
export function newId(): string {
  // crypto.randomUUID only exists on HTTPS/localhost, so keep a simple fallback.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export type Action =
  | { type: "cycleMark"; key: string; habitId: string; day: number }
  | { type: "setMark"; key: string; habitId: string; day: number; mark: Mark | null }
  | { type: "setNotes"; key: string; notes: string }
  | { type: "setGoalText"; key: string; index: number; text: string }
  | { type: "cycleGoal"; key: string; index: number }
  | { type: "addGoal"; key: string }
  | { type: "removeGoal"; key: string; index: number }
  | { type: "addHabit"; key: string; habitId: string; name: string; since?: string }
  | { type: "renameHabit"; key: string; habitId: string; name: string }
  | { type: "moveHabit"; key: string; habitId: string; delta: -1 | 1 }
  | { type: "removeHabit"; key: string; habitId: string }
  | { type: "closeDays"; today: string }
  | { type: "setMotto"; motto: string }
  | { type: "setImageStyle"; style: ImageStyle }
  | { type: "replaceAll"; data: AppData };

const NEXT_MARK: Record<string, Mark | null> = { none: "done", done: "fail", fail: null };
const NEXT_GOAL: Record<GoalStatus, GoalStatus> = { none: "done", done: "fail", fail: "none" };

function withMonth(data: AppData, key: string, change: (m: MonthData) => MonthData): AppData {
  return { ...data, months: { ...data.months, [key]: change(resolveMonth(data, key)) } };
}

function writeMark(m: MonthData, habitId: string, day: number, mark: Mark | null): MonthData {
  const habitMarks = { ...(m.marks[habitId] ?? {}) };
  if (mark) habitMarks[day] = mark;
  else delete habitMarks[day];
  return { ...m, marks: { ...m.marks, [habitId]: habitMarks } };
}

export function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case "cycleMark":
      return withMonth(data, action.key, (m) => {
        const current = m.marks[action.habitId]?.[action.day] ?? "none";
        return writeMark(m, action.habitId, action.day, NEXT_MARK[current]);
      });

    case "setMark":
      return withMonth(data, action.key, (m) => writeMark(m, action.habitId, action.day, action.mark));

    case "setNotes":
      return withMonth(data, action.key, (m) => ({ ...m, notes: action.notes }));

    case "setGoalText":
      return withMonth(data, action.key, (m) => ({
        ...m,
        keyGoals: m.keyGoals.map((g, i) => (i === action.index ? { ...g, text: action.text } : g)),
      }));

    case "cycleGoal":
      return withMonth(data, action.key, (m) => ({
        ...m,
        keyGoals: m.keyGoals.map((g, i) => (i === action.index ? { ...g, status: NEXT_GOAL[g.status] } : g)),
      }));

    case "addGoal":
      return withMonth(data, action.key, (m) =>
        m.keyGoals.length >= MAX_GOALS ? m : { ...m, keyGoals: [...m.keyGoals, { text: "", status: "none" }] },
      );

    case "removeGoal":
      return withMonth(data, action.key, (m) => ({ ...m, keyGoals: m.keyGoals.filter((_, i) => i !== action.index) }));

    case "addHabit": {
      const name = action.name.trim();
      if (!name) return data;
      return withMonth(data, action.key, (m) =>
        m.habits.length >= MAX_HABITS || m.habits.some((h) => h.id === action.habitId)
          ? m
          : { ...m, habits: [...m.habits, { id: action.habitId, name, ...(action.since && { since: action.since }) }] },
      );
    }

    case "renameHabit":
      return withMonth(data, action.key, (m) => ({
        ...m,
        habits: m.habits.map((h) => (h.id === action.habitId ? { ...h, name: action.name } : h)),
      }));

    case "moveHabit":
      return withMonth(data, action.key, (m) => {
        const i = m.habits.findIndex((h) => h.id === action.habitId);
        const j = i + action.delta;
        if (i < 0 || j < 0 || j >= m.habits.length) return m;
        const habits = [...m.habits];
        [habits[i], habits[j]] = [habits[j], habits[i]];
        return { ...m, habits };
      });

    case "removeHabit":
      return withMonth(data, action.key, (m) => {
        const marks = { ...m.marks };
        delete marks[action.habitId];
        return { ...m, habits: m.habits.filter((h) => h.id !== action.habitId), marks };
      });

    case "closeDays":
      return closeDays(data, action.today);

    case "setMotto":
      return { ...data, motto: action.motto };

    case "setImageStyle":
      return { ...data, imageStyle: action.style };

    case "replaceAll":
      // a backup from before v0.7.0 has no image style: keep the current one
      return action.data.imageStyle ? action.data : { ...action.data, imageStyle: data.imageStyle };
  }
}
