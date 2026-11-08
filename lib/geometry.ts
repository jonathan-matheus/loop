/**
 * Polar geometry of the habit wheel, as on the paper board:
 * day 1 starts at 12 o'clock and the days go clockwise over 270°,
 * leaving the top-left quadrant free for the habit names.
 * Ring 0 (habit 1) is the outer ring.
 */

export const WHEEL = {
  size: 400,
  cx: 200,
  cy: 200,
  rInner: 62,
  rOuter: 172,
  rDayLabel: 186,
  startDeg: -90,
  sweepDeg: 270,
} as const;

const rad = (deg: number) => (deg * Math.PI) / 180;

export function polar(r: number, deg: number) {
  return {
    x: WHEEL.cx + r * Math.cos(rad(deg)),
    y: WHEEL.cy + r * Math.sin(rad(deg)),
  };
}

const f = (n: number) => Number(n.toFixed(2));

/** SVG path of an annular sector (works in <path d> and in canvas Path2D). */
export function sectorPath(r0: number, r1: number, a0: number, a1: number): string {
  const large = a1 - a0 > 180 ? 1 : 0;
  const p0 = polar(r1, a0);
  const p1 = polar(r1, a1);
  const p2 = polar(r0, a1);
  const p3 = polar(r0, a0);
  return [
    `M${f(p0.x)} ${f(p0.y)}`,
    `A${r1} ${r1} 0 ${large} 1 ${f(p1.x)} ${f(p1.y)}`,
    `L${f(p2.x)} ${f(p2.y)}`,
    `A${r0} ${r0} 0 ${large} 0 ${f(p3.x)} ${f(p3.y)}`,
    "Z",
  ].join(" ");
}

export function ringBounds(ring: number, rings: number) {
  const w = (WHEEL.rOuter - WHEEL.rInner) / rings;
  const outer = WHEEL.rOuter - ring * w;
  return { inner: outer - w, outer };
}

export function dayAngles(day: number, days: number) {
  const step = WHEEL.sweepDeg / days;
  const a0 = WHEEL.startDeg + (day - 1) * step;
  return { a0, a1: a0 + step, mid: a0 + step / 2 };
}

export function cellPath(ring: number, rings: number, day: number, days: number) {
  const { inner, outer } = ringBounds(ring, rings);
  const { a0, a1 } = dayAngles(day, days);
  return sectorPath(inner, outer, a0, a1);
}

/** The whole wedge of one day, across all rings (used for today's outline and taps). */
export function dayWedgePath(day: number, days: number) {
  const { a0, a1 } = dayAngles(day, days);
  return sectorPath(WHEEL.rInner, WHEEL.rOuter, a0, a1);
}

export function dayLabelPosition(day: number, days: number) {
  return polar(WHEEL.rDayLabel, dayAngles(day, days).mid);
}

/** Habit names sit in the free quadrant, level with their ring at 12 o'clock. */
export function habitLabelPosition(ring: number, rings: number) {
  const { inner, outer } = ringBounds(ring, rings);
  return { x: WHEEL.cx - 8, y: WHEEL.cy - (inner + outer) / 2 };
}
