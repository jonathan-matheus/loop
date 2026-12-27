import { daysInMonth, elapsedDays, isoDate, monthName, parseMonthKey, splitIsoDate } from "./dates";
import { isExpected, resolveMonth } from "./model";
import type { AppData, Mark } from "./types";
import { isoWeekNumber, weekView } from "./week";

/**
 * What the habit wheel draws, independent of the period: one ring per habit
 * and one slice per day. The month wheel has 28–31 slices; the week wheel has
 * 7 (Monday to Sunday). Same look for both, as on the paper board.
 */

export type WheelSlice = {
  /** Month key and day this slice writes to (a week can cross two months). */
  key: string;
  day: number;
  iso: string;
  /** Text around the wheel: the day number, plus the weekday in the week wheel. */
  label: string;
  sublabel?: string;
  locked: boolean; // future day
  isToday: boolean;
  /** habitId → mark; habits missing here did not exist on that day (blank cell). */
  marks: Record<string, Mark | undefined>;
};

export type WheelModel = {
  rings: { id: string; name: string }[];
  slices: WheelSlice[];
  center: { title: string; line1: string; line2: string };
  ariaLabel: string;
};

export function monthWheel(data: AppData, key: string, todayIso: string): WheelModel {
  const month = resolveMonth(data, key);
  const elapsed = elapsedDays(key, todayIso);
  const today = splitIsoDate(todayIso);
  const slices = Array.from({ length: daysInMonth(key) }, (_, i): WheelSlice => {
    const day = i + 1;
    const marks: WheelSlice["marks"] = {};
    const iso = isoDate(key, day);
    for (const h of month.habits) {
      const mark = month.marks[h.id]?.[day];
      if (isExpected(h, iso, mark)) marks[h.id] = mark;
    }
    return {
      key,
      day,
      iso,
      label: String(day),
      locked: day > elapsed,
      isToday: key === today.key && day === today.day,
      marks,
    };
  });
  return {
    rings: month.habits.map((h) => ({ id: h.id, name: h.name })),
    slices,
    center: { title: "MÊS/ANO", line1: monthName(key).toUpperCase(), line2: String(parseMonthKey(key).year) },
    ariaLabel: `Roda de hábitos de ${monthName(key)}`,
  };
}

const MONTHS_SHORT = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

export function weekWheel(data: AppData, start: string, todayIso: string): WheelModel {
  const week = weekView(data, start, todayIso);
  const slices = week.days.map((d, i): WheelSlice => {
    const marks: WheelSlice["marks"] = {};
    for (const row of week.rows) {
      const cell = row.cells[i];
      if (cell.available) marks[row.id] = cell.mark;
    }
    const { key, day } = splitIsoDate(d.iso);
    return {
      key,
      day,
      iso: d.iso,
      label: String(day),
      sublabel: d.weekday.toUpperCase(),
      locked: d.future,
      isToday: d.isToday,
      marks,
    };
  });
  const [first, last] = [week.days[0].iso, week.days[6].iso];
  const m1 = MONTHS_SHORT[Number(first.slice(5, 7)) - 1];
  const m2 = MONTHS_SHORT[Number(last.slice(5, 7)) - 1];
  const range =
    m1 === m2
      ? `${Number(first.slice(8))}–${Number(last.slice(8))} ${m2}`
      : `${Number(first.slice(8))} ${m1}–${Number(last.slice(8))} ${m2}`;
  return {
    rings: week.rows.map((r) => ({ id: r.id, name: r.name })),
    slices,
    center: { title: `SEMANA ${isoWeekNumber(start)}`, line1: range, line2: last.slice(0, 4) },
    ariaLabel: `Roda de hábitos da semana ${isoWeekNumber(start)}`,
  };
}
