/** Month keys look like "2026-11". Days are 1-based. */

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function monthKey(year: number, month: number): string {
  return `${year}-${pad(month)}`;
}

export function parseMonthKey(key: string): { year: number; month: number } {
  const [year, month] = key.split("-").map(Number);
  return { year, month };
}

export function daysInMonth(key: string): number {
  const { year, month } = parseMonthKey(key);
  // Day 0 of the next month is the last day of this one.
  return new Date(year, month, 0).getDate();
}

export function addMonths(key: string, delta: number): string {
  const { year, month } = parseMonthKey(key);
  const d = new Date(year, month - 1 + delta, 1);
  return monthKey(d.getFullYear(), d.getMonth() + 1);
}

/** "2026-11-07" in the device's local time zone. */
export function isoToday(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function splitIsoDate(iso: string): { key: string; day: number } {
  return { key: iso.slice(0, 7), day: Number(iso.slice(8, 10)) };
}

export function isoDate(key: string, day: number): string {
  return `${key}-${pad(day)}`;
}

export function monthName(key: string): string {
  return MONTHS[parseMonthKey(key).month - 1];
}

export function monthLabel(key: string): string {
  const { year } = parseMonthKey(key);
  const name = monthName(key);
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

/**
 * How many days of the month can already be marked, given today's ISO date:
 * all of them for past months, up to today for the current one, none for the future.
 */
export function elapsedDays(key: string, todayIso: string): number {
  const today = splitIsoDate(todayIso);
  if (key < today.key) return daysInMonth(key);
  if (key > today.key) return 0;
  return today.day;
}

export function weekdayLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
