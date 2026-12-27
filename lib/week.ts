import { splitIsoDate } from "./dates";
import { isExpected, resolveMonth } from "./model";
import type { AppData, Mark } from "./types";

/**
 * Weekly view: Monday to Sunday. A week can cross two months, and each month
 * has its own habit list (a new month copies the previous one with the same
 * ids), so a row is a habit id and each cell looks up the month of its day.
 */

const pad = (n: number) => String(n).padStart(2, "0");

function toDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12); // noon: no daylight-saving surprises
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const d = toDate(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

/** Monday of the week that contains `iso`. */
export function weekStart(iso: string): string {
  const weekday = (toDate(iso).getDay() + 6) % 7; // Monday = 0 … Sunday = 6
  return addDays(iso, -weekday);
}

/** The 7 dates of the week that starts on `start` (a Monday). */
export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** ISO-8601 week number (the week with the year's first Thursday is week 1). */
export function isoWeekNumber(iso: string): number {
  const thursday = toDate(addDays(weekStart(iso), 3));
  const jan1 = new Date(thursday.getFullYear(), 0, 1, 12);
  const dayOfYear = Math.round((thursday.getTime() - jan1.getTime()) / 86_400_000); // 0-based
  return Math.floor(dayOfYear / 7) + 1;
}

const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "7 – 13 dez 2026", or "30 nov – 6 dez 2026", or "29 dez 2026 – 4 jan 2027". */
export function weekLabel(start: string): string {
  const end = addDays(start, 6);
  const [y1, m1, d1] = start.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  const right = `${d2} ${MONTHS_SHORT[m2 - 1]} ${y2}`;
  if (y1 !== y2) return `${d1} ${MONTHS_SHORT[m1 - 1]} ${y1} – ${right}`;
  if (m1 !== m2) return `${d1} ${MONTHS_SHORT[m1 - 1]} – ${right}`;
  return `${d1} – ${right}`;
}

const WEEKDAYS_SHORT = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

export type WeekCell = {
  iso: string;
  key: string; // month key of this day
  day: number;
  mark: Mark | undefined;
  /** The habit is in that month's list and already existed on this day (otherwise the cell is blank). */
  available: boolean;
  future: boolean;
};

export type WeekRow = { id: string; name: string; cells: WeekCell[]; done: number; possible: number };

export type WeekView = {
  start: string;
  days: { iso: string; weekday: string; day: number; isToday: boolean; future: boolean; done: number; possible: number }[];
  rows: WeekRow[];
  done: number;
  possible: number;
};

export function weekView(data: AppData, start: string, todayIso: string): WeekView {
  const isos = weekDays(start);
  const monthOf = new Map<string, ReturnType<typeof resolveMonth>>();
  for (const iso of isos) {
    const { key } = splitIsoDate(iso);
    if (!monthOf.has(key)) monthOf.set(key, resolveMonth(data, key));
  }

  // Row order and names follow the latest month of the week; habits that only
  // exist in the earlier month come after.
  const order: { id: string; name: string }[] = [];
  for (const month of [...monthOf.values()].reverse()) {
    for (const h of month.habits) if (!order.some((o) => o.id === h.id)) order.push({ id: h.id, name: h.name });
  }

  const rows: WeekRow[] = order.map(({ id, name }) => {
    const cells = isos.map((iso): WeekCell => {
      const { key, day } = splitIsoDate(iso);
      const month = monthOf.get(key)!;
      const habit = month.habits.find((h) => h.id === id);
      const mark = month.marks[id]?.[day];
      return {
        iso,
        key,
        day,
        mark,
        available: habit !== undefined && isExpected(habit, iso, mark),
        future: iso > todayIso,
      };
    });
    const counted = cells.filter((c) => c.available && !c.future);
    return { id, name, cells, done: counted.filter((c) => c.mark === "done").length, possible: counted.length };
  });

  const days = isos.map((iso, i) => {
    const cells = rows.map((r) => r.cells[i]).filter((c) => c.available);
    return {
      iso,
      weekday: WEEKDAYS_SHORT[i],
      day: splitIsoDate(iso).day,
      isToday: iso === todayIso,
      future: iso > todayIso,
      done: cells.filter((c) => c.mark === "done").length,
      possible: iso > todayIso ? 0 : cells.length,
    };
  });

  return {
    start,
    days,
    rows,
    done: rows.reduce((s, r) => s + r.done, 0),
    possible: rows.reduce((s, r) => s + r.possible, 0),
  };
}
