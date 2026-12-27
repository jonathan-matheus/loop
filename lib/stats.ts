import { addMonths, daysInMonth, elapsedDays, isoDate, splitIsoDate } from "./dates";
import { isExpected } from "./model";
import type { AppData, MonthData } from "./types";

export type HabitStats = {
  id: string;
  name: string;
  done: number;
  fail: number;
  /** Days so far that count: from the day the habit was created. */
  possible: number;
  /** done ÷ possible (0 to 1). */
  rate: number;
  /** Consecutive "done" days up to today (today counts only if already marked). */
  streak: number;
};

export function monthStats(data: AppData, month: MonthData, key: string, todayIso: string) {
  const elapsed = elapsedDays(key, todayIso);
  const habits: HabitStats[] = month.habits.map((h) => {
    const marks = month.marks[h.id] ?? {};
    let done = 0;
    let fail = 0;
    let possible = 0;
    for (let d = 1; d <= elapsed; d++) {
      if (isExpected(h, isoDate(key, d), marks[d])) possible++;
      if (marks[d] === "done") done++;
      if (marks[d] === "fail") fail++;
    }
    return {
      id: h.id,
      name: h.name,
      done,
      fail,
      possible,
      rate: possible ? done / possible : 0,
      streak: streak(data, h.id, todayIso),
    };
  });
  const possible = habits.reduce((sum, h) => sum + h.possible, 0);
  const done = habits.reduce((sum, h) => sum + h.done, 0);
  return { elapsed, habits, done, possible, rate: possible ? done / possible : 0 };
}

/** Walks back day by day, across months, while the habit is marked done. */
export function streak(data: AppData, habitId: string, todayIso: string): number {
  let { key, day } = splitIsoDate(todayIso);
  const markAt = (k: string, d: number) => data.months[k]?.marks[habitId]?.[d];

  // An unmarked today does not break the streak yet: the day isn't over.
  if (!markAt(key, day)) day--;

  let count = 0;
  for (let guard = 0; guard < 3660; guard++) {
    if (day < 1) {
      key = addMonths(key, -1);
      if (!data.months[key]) break;
      day = daysInMonth(key);
    }
    if (markAt(key, day) !== "done") break;
    count++;
    day--;
  }
  return count;
}

export const percent = (rate: number) => `${Math.round(rate * 100)}%`;
