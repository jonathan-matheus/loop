import { WHEEL, sectorPath } from "./geometry";

/** The app icon: a small 270° habit wheel, mostly green with a few red cells. */
export function iconSvg(): string {
  const rings = 3;
  const days = 10;
  const r0 = 70;
  const r1 = 150;
  const w = (r1 - r0) / rings;
  const step = WHEEL.sweepDeg / days;
  const red = new Set(["0-3", "1-6", "2-1", "0-8"]);
  let cells = "";
  for (let ring = 0; ring < rings; ring++) {
    for (let d = 0; d < days; d++) {
      const outer = r1 - ring * w;
      const a0 = WHEEL.startDeg + d * step;
      const fill = red.has(`${ring}-${d}`) ? "#e0475a" : "#2f9e5a";
      cells += `<path d="${sectorPath(outer - w, outer, a0, a0 + step)}" fill="${fill}" stroke="#23272f" stroke-width="5"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#23272f"/><g transform="translate(18 18) scale(0.91)">${cells}<circle cx="200" cy="200" r="56" fill="#f4f2ec"/></g></svg>`;
}

export function iconDataUri(): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(iconSvg())}`;
}
