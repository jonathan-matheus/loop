import { KEY_GOALS, MAX_HABITS, type AppData, type GoalStatus, type Mark, type MonthData } from "./types";

export const DEFAULT_MOTTO =
  "A disciplina não se importa como você se sente. A disciplina é fazer o que precisa ser feito, mesmo quando você não sente vontade de fazê-lo.";

export function emptyData(): AppData {
  return { version: 1, motto: DEFAULT_MOTTO, months: {} };
}

export function emptyGoals() {
  return Array.from({ length: KEY_GOALS }, () => ({ text: "", status: "none" as GoalStatus }));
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

export function newId(): string {
  // crypto.randomUUID only exists on HTTPS/localhost, so keep a simple fallback.
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export type Action =
  | { type: "cycleMark"; key: string; habitId: string; day: number }
  | { type: "setMark"; key: string; habitId: string; day: number; mark: Mark | null }
  | { type: "setNotes"; key: string; notes: string }
  | { type: "setGoalText"; key: string; index: number; text: string }
  | { type: "cycleGoal"; key: string; index: number }
  | { type: "addHabit"; key: string; name: string }
  | { type: "renameHabit"; key: string; habitId: string; name: string }
  | { type: "moveHabit"; key: string; habitId: string; delta: -1 | 1 }
  | { type: "removeHabit"; key: string; habitId: string }
  | { type: "setMotto"; motto: string }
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

    case "addHabit": {
      const name = action.name.trim();
      if (!name) return data;
      return withMonth(data, action.key, (m) =>
        m.habits.length >= MAX_HABITS ? m : { ...m, habits: [...m.habits, { id: newId(), name }] },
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

    case "setMotto":
      return { ...data, motto: action.motto };

    case "replaceAll":
      return action.data;
  }
}

/** Accepts a parsed backup file and returns valid AppData, or throws. */
export function validateBackup(raw: unknown): AppData {
  const d = raw as Partial<AppData> | null;
  if (!d || d.version !== 1 || typeof d.months !== "object" || d.months === null) {
    throw new Error("Arquivo não é um backup do Loop.");
  }
  for (const [key, m] of Object.entries(d.months)) {
    if (!/^\d{4}-\d{2}$/.test(key) || !Array.isArray(m.habits) || typeof m.marks !== "object") {
      throw new Error(`Mês inválido no backup: ${key}`);
    }
    m.notes ??= "";
    if (!Array.isArray(m.keyGoals) || m.keyGoals.length !== KEY_GOALS) m.keyGoals = emptyGoals();
  }
  return { version: 1, motto: typeof d.motto === "string" ? d.motto : DEFAULT_MOTTO, months: d.months };
}
