import { WHEEL, cellPath, dayLabelPosition, dayWedgePath, habitLabelPosition } from "./geometry";
import {
  DEFAULT_STYLE,
  FORMATS,
  TEMPLATE_INFO,
  layoutFor,
  mix,
  paletteOf,
  photoRect,
  safeArea,
  type Box,
  type FontRole,
  type ImageStyle,
  type Palette,
  type Template,
} from "./imageStyle";
import { resolveMonth } from "./model";
import { loadPhoto } from "./photo";
import { percent } from "./stats";
import type { AppData, KeyGoal } from "./types";
import { isoWeekNumber, weekView, type WeekView } from "./week";
import { monthWheel, weekWheel, type WheelModel } from "./wheel";

/**
 * Draws the month or week board as a PNG to post on social networks, in the
 * look the user chose in Ajustes (lib/imageStyle.ts: template, format, colors,
 * what to show). The wheel is the same WheelModel the screen uses, drawn with
 * the SVG paths through Path2D.
 */

export type ExportView = { mode: "month"; key: string } | { mode: "week"; start: string };

type Fonts = Record<FontRole, string>;

type Ctx = {
  g: CanvasRenderingContext2D;
  p: Palette;
  t: Template;
  f: Fonts;
  style: ImageStyle;
  /** Over a photo: see-through wheel and text with a shadow. */
  glass: boolean;
};

const WEIGHT: Record<FontRole, string> = { marker: "400", sans: "800", condensed: "400", serif: "600", mono: "700" };

function cssFont(variable: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

function fontsNow(): Fonts {
  return {
    sans: cssFont("--font-geist-sans", "system-ui, sans-serif"),
    marker: cssFont("--font-marker", "cursive"),
    condensed: cssFont("--font-condensed", "Impact, sans-serif"),
    serif: cssFont("--font-serif", "Georgia, serif"),
    mono: cssFont("--font-geist-mono", "ui-monospace, monospace"),
  };
}

function font(c: Ctx, role: FontRole, size: number, opts: { weight?: string; italic?: boolean } = {}) {
  return `${opts.italic ? "italic " : ""}${opts.weight ?? WEIGHT[role]} ${size}px ${c.f[role]}`;
}

function spacing(g: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function wrap(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (g.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

/** Cuts `text` with "…" so it fits in `max` pixels. */
function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Largest font size (down to `min`) at which `text` fits in `max` pixels. */
function fitSize(c: Ctx, role: FontRole, text: string, start: number, min: number, max: number): number {
  let size = start;
  c.g.font = font(c, role, size);
  while (size > min && c.g.measureText(text).width > max) {
    size -= 2;
    c.g.font = font(c, role, size);
  }
  return size;
}

/** Text over a photo needs a soft shadow to stay readable on any part of it. */
function shadow(c: Ctx, on: boolean) {
  const g = c.g;
  g.shadowColor = on && c.glass ? "rgba(0,0,0,0.55)" : "transparent";
  g.shadowBlur = on && c.glass ? 18 : 0;
  g.shadowOffsetY = on && c.glass ? 2 : 0;
}

/** Font of the panel text: marker on the paper board, serif on Editorial, mono on Terminal. */
function bodyRole(t: Template): FontRole {
  return t.display === "marker" ? "marker" : t.panel === "rule" ? "serif" : t.panel === "term" ? "mono" : "sans";
}

function roundRect(g: CanvasRenderingContext2D, b: Box, r: number) {
  g.beginPath();
  g.roundRect(b.x, b.y, b.w, b.h, r);
}

/* ---------- numbers shown on the image ---------- */

export type Stats = {
  done: number;
  possible: number;
  fullDays: number;
  days: number;
  /** Longest run of complete days in a row. */
  streak: number;
};

/** Counted like the screen: only past days, only habits that existed that day. */
export function wheelStats(wheel: WheelModel): Stats {
  let done = 0;
  let possible = 0;
  let fullDays = 0;
  let days = 0;
  let run = 0;
  let streak = 0;
  for (const s of wheel.slices) {
    if (s.locked) continue;
    const ids = wheel.rings.map((r) => r.id).filter((id) => id in s.marks);
    if (!ids.length) continue;
    days++;
    possible += ids.length;
    const d = ids.filter((id) => s.marks[id] === "done").length;
    done += d;
    if (d === ids.length) {
      fullDays++;
      streak = Math.max(streak, ++run);
    } else run = 0;
  }
  return { done, possible, fullDays, days, streak };
}

/** Automatic title: "Dezembro 2026" or "Semana 50", with the subtitle for a week. */
export function defaultTitle(wheel: WheelModel, isWeek: boolean): { title: string; subtitle: string } {
  const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
  if (!isWeek) return { title: `${cap(wheel.center.line1)} ${wheel.center.line2}`, subtitle: "" };
  return { title: cap(wheel.center.title), subtitle: `${wheel.center.line1.toLowerCase()} ${wheel.center.line2}` };
}

/* ---------- blocks ---------- */

function drawBackground(c: Ctx, w: number, h: number) {
  const { g, p, t } = c;
  g.fillStyle = p.bg;
  g.fillRect(0, 0, w, h);
  if (t.panel === "rule") {
    // editorial: a thin double frame
    g.strokeStyle = p.ink;
    g.lineWidth = 2;
    g.strokeRect(28, 28, w - 56, h - 56);
    g.lineWidth = 1;
    g.strokeRect(38, 38, w - 76, h - 76);
  }
  if (t.panel === "card") {
    // noite: soft glow of the accent behind the wheel
    const glow = g.createRadialGradient(w / 2, h * 0.48, 40, w / 2, h * 0.48, w * 0.7);
    glow.addColorStop(0, `${p.accent}22`);
    glow.addColorStop(1, `${p.accent}00`);
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
  }
}

function drawHeader(c: Ctx, box: Box, kicker: string, title: string, subtitle: string, stats: Stats, withStat = true) {
  const { g, p, t, style } = c;
  const pct = stats.possible ? percent(stats.done / stats.possible) : "";
  const showStat = withStat && style.show.stat && pct !== "";
  const shown = t.uppercaseTitle ? title.toUpperCase() : title;
  if (t.panel === "term") kicker = `~/loop $ ${kicker.toLowerCase().replace(/\s+/g, "-")}`;
  const kickerFont = (size: number) => (t.panel === "term" ? font(c, "mono", size, { weight: "500" }) : font(c, "sans", size, { weight: "800" }));
  g.textBaseline = "alphabetic";
  shadow(c, true);

  if (t.align === "center") {
    const cx = box.x + box.w / 2;
    g.textAlign = "center";
    g.fillStyle = p.soft;
    g.font = font(c, "sans", 20, { weight: "700" });
    spacing(g, 6);
    g.fillText(kicker.toUpperCase(), cx, box.y + 26);
    spacing(g, 0);
    const size = fitSize(c, t.display, shown, 78, 40, box.w);
    g.fillStyle = p.ink;
    g.font = font(c, t.display, size, { italic: t.display === "serif" });
    g.fillText(shown, cx, box.y + 30 + size);
    const line = [subtitle, showStat ? `${pct} cumprido · ${stats.done} de ${stats.possible}` : ""].filter(Boolean).join(" · ");
    if (line) {
      g.font = font(c, "serif", 24, { weight: "400", italic: true });
      g.fillStyle = p.accentText;
      g.fillText(line, cx, box.y + box.h - 6);
    }
    shadow(c, false);
    return;
  }

  // left aligned: kicker, title and subtitle on the left, the big number on the right
  let statW = 0;
  if (showStat) {
    if (t.panel === "block") {
      const r = box.h * 0.56;
      const cx = box.x + box.w - r;
      const cy = box.y + box.h / 2;
      g.fillStyle = p.accent;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = p.accentInk;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = font(c, t.display, r * 0.78);
      g.fillText(pct, cx, cy - 6);
      g.font = font(c, "sans", 16, { weight: "800" });
      spacing(g, 3);
      g.fillText("CUMPRIDO", cx, cy + r * 0.45);
      spacing(g, 0);
      g.textBaseline = "alphabetic";
      statW = r * 2 + 24;
    } else {
      g.textAlign = "right";
      const size = t.display === "marker" ? 92 : 104;
      g.font = font(c, t.display, size);
      g.fillStyle = t.panel === "card" ? p.accent : p.done;
      g.fillText(pct, box.x + box.w, box.y + size * 0.95);
      statW = g.measureText(pct).width + 30;
      g.font = font(c, "sans", 20, { weight: "700" });
      g.fillStyle = p.soft;
      spacing(g, 2);
      g.fillText(`${stats.done} DE ${stats.possible}`, box.x + box.w, box.y + box.h - 8);
      spacing(g, 0);
    }
  }

  g.textAlign = "left";
  g.fillStyle = t.panel === "block" ? p.ink : t.panel === "term" ? p.accent : p.soft;
  g.font = kickerFont(22);
  spacing(g, t.panel === "term" ? 0 : 5);
  g.fillText(t.panel === "term" ? kicker : kicker.toUpperCase(), box.x, box.y + 26);
  spacing(g, 0);
  const max = box.w - statW;
  // the title fits between the kicker and the subtitle
  const tall = (box.h - 36 - (subtitle ? 34 : 4)) / 0.92;
  const start = Math.min(t.display === "condensed" ? 112 : t.display === "marker" ? 72 : 76, tall);
  const size = fitSize(c, t.display, shown, Math.floor(start), 36, max);
  g.fillStyle = p.ink;
  g.font = font(c, t.display, size);
  g.fillText(shown, box.x, box.y + 36 + size * 0.92);
  if (subtitle) {
    g.font = font(c, "sans", 24, { weight: "600" });
    g.fillStyle = p.soft;
    g.fillText(subtitle, box.x, box.y + box.h - 4);
  }
  shadow(c, false);
}

type WheelParts = { names: boolean; labels: boolean; center: boolean };

function drawWheel(c: Ctx, wheel: WheelModel, box: Box, parts: WheelParts = { names: true, labels: true, center: true }) {
  const { g, t } = c;
  // over a photo the empty cells are see-through glass
  const p: Palette = c.glass
    ? { ...c.p, cell: "#ffffff33", future: "#ffffff14", grid: "#ffffff59", soft: "#ffffffcc", bg: "#ffffff40" }
    : c.p;
  const { rings, slices, center } = wheel;
  const n = slices.length;
  const ringCount = Math.max(rings.length, 1);
  const scale = box.w / WHEEL.size;
  g.save();
  g.setTransform(scale, 0, 0, scale, box.x, box.y);

  // gaps between cells: thin grid on paper, background color on the other looks
  g.lineWidth = t.panel === "bar" ? 0.6 : c.glass ? 0.8 : 1.1;
  g.strokeStyle = t.panel === "bar" || c.glass ? p.grid : p.bg;
  rings.forEach((habit, ring) => {
    slices.forEach((s, i) => {
      const path = new Path2D(cellPath(ring, ringCount, i + 1, n));
      const exists = habit.id in s.marks;
      const mark = s.marks[habit.id];
      g.fillStyle = mark ? p[mark] : s.locked || !exists ? p.future : p.cell;
      g.fill(path);
      g.stroke(path);
    });
  });
  slices.forEach((s, i) => {
    if (!s.isToday) return;
    g.lineWidth = 2;
    g.strokeStyle = p.ink;
    g.stroke(new Path2D(dayWedgePath(i + 1, n)));
  });

  shadow(c, true);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (parts.labels) slices.forEach((s, i) => {
    const pos = dayLabelPosition(i + 1, n);
    if (s.sublabel) {
      g.fillStyle = p.soft;
      g.font = font(c, "sans", 7, { weight: "700" });
      g.fillText(s.sublabel, pos.x, pos.y - 6);
      g.fillStyle = p.ink;
      g.font = font(c, "sans", 11, { weight: "700" });
      g.fillText(s.label, pos.x, pos.y + 5);
    } else {
      g.fillStyle = p.ink;
      g.font = font(c, "sans", 10, { weight: "600" });
      g.fillText(s.label, pos.x, pos.y);
    }
  });

  const ringWidth = (WHEEL.rOuter - WHEEL.rInner) / ringCount;
  const labelSize = Math.min(ringWidth * 0.78, 15);
  g.textAlign = "right";
  if (parts.names) rings.forEach((habit, ring) => {
    const pos = habitLabelPosition(ring, ringCount);
    const name = (habit.name.length > 20 ? `${habit.name.slice(0, 19)}…` : habit.name).toUpperCase();
    g.font = font(c, t.names, labelSize, t.names === "sans" ? { weight: "800" } : {});
    g.fillStyle = p.ink;
    g.fillText(name, pos.x, pos.y);
    const w = g.measureText(name).width;
    g.font = font(c, "sans", labelSize * 0.8, { weight: "700" });
    g.fillStyle = p.soft;
    g.fillText(`${ring + 1}.`, pos.x - w - 3, pos.y);
  });

  if (parts.center) {
    g.textAlign = "center";
    g.fillStyle = p.soft;
    g.font = font(c, "sans", 8, { weight: "700" });
    g.fillText(center.title, WHEEL.cx, WHEEL.cy - 22);
    g.fillStyle = p.ink;
    const big = center.line1.length > 10 ? 12 : center.line1.length > 7 ? 14 : 17;
    g.font = font(c, t.display, t.display === "condensed" ? big * 1.15 : big);
    g.fillText(center.line1, WHEEL.cx, WHEEL.cy);
    g.font = font(c, t.display, 16);
    g.fillText(center.line2, WHEEL.cx, WHEEL.cy + 22);
  }
  shadow(c, false);
  g.restore();
}

/** Panel frame in the template's look; returns where the content goes and its text color. */
function panelFrame(c: Ctx, b: Box, title: string): { inner: Box; text: string; muted: string } {
  const { g, p, t } = c;
  g.textBaseline = "middle";
  switch (t.panel) {
    case "bar": {
      g.fillStyle = p.accent;
      g.fillRect(b.x, b.y, b.w, 52);
      g.strokeStyle = p.accent;
      g.lineWidth = 3;
      g.strokeRect(b.x, b.y, b.w, b.h);
      g.fillStyle = p.accentInk;
      g.font = font(c, "sans", 26, { weight: "700" });
      g.textAlign = "center";
      g.fillText(title, b.x + b.w / 2, b.y + 27);
      return { inner: { x: b.x + 20, y: b.y + 64, w: b.w - 40, h: b.h - 76 }, text: p.ink, muted: p.soft };
    }
    case "card": {
      g.fillStyle = p.surface;
      roundRect(g, b, 28);
      g.fill();
      g.fillStyle = p.accentText;
      g.font = font(c, "sans", 18, { weight: "800" });
      g.textAlign = "left";
      spacing(g, 4);
      g.fillText(title, b.x + 28, b.y + 36);
      spacing(g, 0);
      return { inner: { x: b.x + 28, y: b.y + 62, w: b.w - 56, h: b.h - 78 }, text: p.ink, muted: p.soft };
    }
    case "block": {
      g.fillStyle = p.accent;
      g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = p.accentInk;
      g.font = font(c, "condensed", 34);
      g.textAlign = "left";
      g.fillText(title, b.x + 24, b.y + 34);
      return { inner: { x: b.x + 24, y: b.y + 62, w: b.w - 48, h: b.h - 76 }, text: p.accentInk, muted: p.accentInk };
    }
    case "term": {
      g.strokeStyle = p.accent;
      g.lineWidth = 2;
      g.setLineDash([10, 8]);
      g.strokeRect(b.x, b.y, b.w, b.h);
      g.setLineDash([]);
      g.fillStyle = p.accent;
      g.font = font(c, "mono", 22, { weight: "700" });
      g.textAlign = "left";
      g.fillText(`> ${title.toLowerCase()}`, b.x + 22, b.y + 32);
      return { inner: { x: b.x + 22, y: b.y + 60, w: b.w - 44, h: b.h - 72 }, text: p.ink, muted: p.soft };
    }
    case "rule": {
      g.strokeStyle = p.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x + b.w, b.y);
      g.stroke();
      g.fillStyle = p.accent;
      g.font = font(c, "serif", 22, { italic: true });
      g.textAlign = "left";
      g.fillText(title.charAt(0) + title.slice(1).toLowerCase(), b.x, b.y + 30);
      return { inner: { x: b.x, y: b.y + 58, w: b.w, h: b.h - 62 }, text: p.ink, muted: p.soft };
    }
  }
}

function drawNotes(c: Ctx, box: Box, notes: string) {
  const { g, t } = c;
  const { inner, text } = panelFrame(c, box, "OBSERVAÇÕES");
  const marker = t.display === "marker";
  const size = marker ? 30 : 24;
  g.font = marker ? font(c, "marker", size) : font(c, bodyRole(t), size, { weight: t.panel === "term" ? "400" : "500" });
  g.fillStyle = marker ? c.p.done : text;
  g.textAlign = "left";
  g.textBaseline = "top";
  const lineH = size * 1.3;
  const lines = wrap(g, notes.trim(), inner.w);
  const fits = Math.max(1, Math.floor(inner.h / lineH));
  const shown = lines.slice(0, fits);
  // the last line takes the rest of the text and ends in a single "…"
  if (lines.length > fits) shown[fits - 1] = fit(g, lines.slice(fits - 1).join(" "), inner.w);
  shown.forEach((line, i) => g.fillText(line, inner.x, inner.y + i * lineH));
}

function drawGoals(c: Ctx, box: Box, goals: KeyGoal[]) {
  const { g, p, t } = c;
  const { inner, text, muted } = panelFrame(c, box, "METAS CHAVE");
  const rowH = 36;
  const fits = Math.max(1, Math.floor(inner.h / rowH));
  const shown = goals.length > fits ? goals.slice(0, fits - 1) : goals;
  g.textBaseline = "middle";
  shown.forEach((goal, i) => {
    const cy = inner.y + rowH / 2 + i * rowH;
    g.textAlign = "center";
    g.font = font(c, "sans", 26, { weight: "800" });
    g.fillStyle = t.panel === "block" ? text : goal.status === "done" ? p.done : goal.status === "fail" ? p.fail : muted;
    g.fillText(goal.status === "done" ? "✓" : goal.status === "fail" ? "✗" : "—", inner.x + 14, cy);
    g.textAlign = "left";
    g.font = font(c, bodyRole(t), 22, { weight: t.panel === "term" ? "400" : "500" });
    g.fillStyle = text;
    g.fillText(fit(g, goal.text.trim(), inner.w - 44), inner.x + 40, cy);
  });
  if (shown.length < goals.length) {
    g.font = font(c, "sans", 20, { weight: "700" });
    g.fillStyle = muted;
    g.textAlign = "left";
    g.fillText(`+ ${goals.length - shown.length} metas`, inner.x + 40, inner.y + rowH / 2 + shown.length * rowH);
  }
}

function drawWeekSummary(c: Ctx, box: Box, week: WeekView, stats: Stats) {
  const { g, p, t } = c;
  const title = `RESUMO DA SEMANA · ${stats.fullDays}/${stats.days} DIAS COMPLETOS`;
  const { inner, text, muted } = panelFrame(c, box, title);
  const rows = week.rows.slice(0, 8);
  const rowH = 34;
  const perCol = Math.max(1, Math.floor(inner.h / rowH));
  const cols = rows.length > perCol ? 2 : 1;
  const colW = (inner.w - (cols - 1) * 40) / cols;
  g.textBaseline = "middle";
  rows.slice(0, perCol * cols).forEach((r, i) => {
    const x = inner.x + Math.floor(i / perCol) * (colW + 40);
    const cy = inner.y + rowH / 2 + (i % perCol) * rowH;
    const rate = r.possible ? r.done / r.possible : 0;
    g.textAlign = "left";
    g.font = font(c, "sans", 18, { weight: "700" });
    g.fillStyle = muted;
    g.fillText(`${i + 1}.`, x, cy);
    g.font = font(c, t.names, t.names === "condensed" ? 26 : 22, t.names === "sans" ? { weight: "800" } : {});
    g.fillStyle = text;
    g.fillText(fit(g, r.name.toUpperCase(), colW - 190), x + 32, cy);
    g.textAlign = "right";
    g.font = font(c, "sans", 20, { weight: "600" });
    g.fillStyle = muted;
    g.fillText(`${r.done}/${r.possible}`, x + colW - 90, cy);
    g.font = font(c, "sans", 22, { weight: "800" });
    g.fillStyle = t.panel !== "block" && r.possible && rate >= 0.8 ? p.done : text;
    g.fillText(r.possible ? percent(rate) : "—", x + colW, cy);
  });
}

function drawMotto(c: Ctx, box: Box, motto: string) {
  const { g, p, t } = c;
  shadow(c, true);
  g.textBaseline = "top";
  const center = t.align === "center";
  const x = center ? box.x + box.w / 2 : t.panel === "bar" ? box.x + box.w : box.x;
  g.textAlign = center ? "center" : t.panel === "bar" ? "right" : "left";
  let y = box.y;
  if (t.panel === "bar") {
    g.font = font(c, "sans", 24, { weight: "800" });
    g.fillStyle = p.ink;
    g.fillText("DISCIPLINA:", x, y);
    y += 30;
  }
  g.font =
    t.panel === "rule"
      ? font(c, "serif", 22, { weight: "400", italic: true })
      : t.panel === "term"
        ? font(c, "mono", 18, { weight: "400" })
        : font(c, "sans", 19, { weight: "400", italic: true });
  g.fillStyle = t.panel === "block" ? p.ink : p.soft; // soft text is too faint on a saturated background
  const lineH = 24;
  const fits = Math.max(1, Math.floor((box.y + box.h - y) / lineH));
  wrap(g, t.panel === "term" ? `// ${motto.trim()}` : `“${motto.trim()}”`, box.w)
    .slice(0, fits)
    .forEach((line, i) => g.fillText(line, x, y + i * lineH));
  shadow(c, false);
}

function drawFooter(c: Ctx, box: Box, handle: string) {
  const { g, p, t } = c;
  g.textBaseline = "middle";
  g.textAlign = t.align === "center" ? "center" : "left";
  g.font = t.panel === "term" ? font(c, "mono", 24) : font(c, "sans", 24, { weight: "800" });
  g.fillStyle = t.panel === "block" || t.panel === "bar" ? p.ink : c.glass ? p.accent : p.accentText;
  shadow(c, true);
  spacing(g, 1);
  g.fillText(handle.trim(), t.align === "center" ? box.x + box.w / 2 : box.x, box.y + box.h / 2);
  spacing(g, 0);
  shadow(c, false);
}

/* ---------- templates with a photo ---------- */

type Info = {
  wheel: WheelModel;
  stats: Stats;
  title: string;
  subtitle: string;
  kicker: string;
  motto: string;
  handle: string;
};

/** The photo covering the image (or a gradient of the background color when there is none), then the dimming. */
function drawPhoto(c: Ctx, photo: ImageBitmap | null, w: number, h: number) {
  const { g, p, style } = c;
  if (photo) {
    const r = photoRect({ w: photo.width, h: photo.height }, { w, h }, style.photo);
    g.drawImage(photo, r.x, r.y, r.w, r.h);
  } else {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, mix(p.bg, "#ffffff", 0.15));
    grad.addColorStop(1, mix(p.bg, "#000000", 0.45));
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  if (style.photo.dim > 0) {
    g.fillStyle = `rgba(0,0,0,${style.photo.dim / 100})`;
    g.fillRect(0, 0, w, h);
  }
}

/** One big number with its label under it. Returns the width used. */
function bigNumber(
  c: Ctx,
  x: number,
  y: number,
  value: string,
  label: string,
  size: number,
  align: CanvasTextAlign,
  color = c.p.ink,
) {
  const { g, p } = c;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = color;
  g.font = font(c, c.t.display, size);
  g.fillText(value, x, y);
  const w = g.measureText(value).width;
  const labelSize = Math.min(24, Math.max(15, size * 0.22));
  g.font = font(c, "sans", labelSize, { weight: "800" });
  g.fillStyle = mix(p.ink, "#000000", 0.12);
  spacing(g, 3);
  g.fillText(label, x, y + labelSize + 10);
  spacing(g, 0);
  return w;
}

function threeNumbers(info: Info): [string, string][] {
  const { stats } = info;
  return [
    [String(stats.fullDays), stats.fullDays === 1 ? "DIA COMPLETO" : "DIAS COMPLETOS"],
    [String(stats.streak), "MELHOR SEQUÊNCIA"],
    [`${stats.done}/${stats.possible}`, "MARCAÇÕES"],
  ];
}

/** "Foto · Treino": the runner's post. Numbers big at the bottom over a dark gradient, small wheel beside the %. */
function drawTreino(c: Ctx, info: Info, w: number, h: number) {
  const { g, p, style } = c;
  const S = safeArea(style.format);
  const story = style.format === "story";
  const square = style.format === "square";

  const grad = g.createLinearGradient(0, h * 0.35, 0, h);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.82)");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const top = g.createLinearGradient(0, 0, 0, h * 0.22);
  top.addColorStop(0, "rgba(0,0,0,0.45)");
  top.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = top;
  g.fillRect(0, 0, w, h * 0.22);

  shadow(c, true);
  // top: kicker and motto
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = p.ink;
  g.font = font(c, "sans", 22, { weight: "800" });
  spacing(g, 5);
  g.fillText(`LOOP · ${info.kicker.toUpperCase()}`, S.x, S.y + 22);
  spacing(g, 0);
  if (info.motto) {
    g.font = font(c, "sans", 20, { weight: "500", italic: true });
    g.fillStyle = "#ffffffd9";
    wrap(g, `“${info.motto}”`, S.w * 0.8)
      .slice(0, 2)
      .forEach((line, i) => g.fillText(line, S.x, S.y + 58 + i * 26));
  }

  // bottom, from the last line up
  let y = S.y + S.h;
  if (info.handle) {
    g.font = font(c, "sans", 24, { weight: "800" });
    g.fillStyle = p.accent;
    g.fillText(info.handle, S.x, y);
    y -= 52;
  }
  const nums = threeNumbers(info);
  const colW = S.w / 3;
  const numSize = square ? 54 : 66;
  nums.forEach(([v, label], i) => bigNumber(c, S.x + i * colW, y - 28, v, label, numSize, "left"));
  y -= 28 + numSize + 34;

  // accent rule between the % and the numbers, like a race result
  g.fillStyle = p.accent;
  g.fillRect(S.x, y, 90, 8);
  y -= 34;

  const pct = info.stats.possible ? percent(info.stats.done / info.stats.possible) : "—";
  const pctSize = story ? 250 : square ? 170 : 210;
  const wheelSize = Math.min(S.w * (square ? 0.36 : 0.42), pctSize * 1.55);
  if (style.show.stat) {
    bigNumber(c, S.x - 4, y - 40, pct, "CUMPRIDO", pctSize, "left");
    y -= pctSize + 40;
  }
  shadow(c, true);
  g.textAlign = "left";
  g.fillStyle = p.ink;
  const titleSize = fitSize(c, c.t.display, info.title.toUpperCase(), square ? 64 : 84, 40, S.w - (style.show.stat ? 0 : wheelSize + 20));
  g.font = font(c, c.t.display, titleSize);
  g.fillText(info.title.toUpperCase(), S.x, y);
  if (info.subtitle) {
    g.font = font(c, "sans", 24, { weight: "600" });
    g.fillStyle = "#ffffffd9";
    g.fillText(info.subtitle, S.x, y + 32);
  }
  shadow(c, false);

  // the wheel, small, at the right of the % (the "map" of the post)
  const wy = style.show.stat ? y + 30 : y - wheelSize - 10;
  drawWheel(c, info.wheel, { x: S.x + S.w - wheelSize, y: wy, w: wheelSize, h: wheelSize }, { names: false, labels: false, center: false });
}

/** "Foto · Roda": darkened photo with the big glass wheel and a row of numbers. */
function drawRoda(c: Ctx, info: Info, w: number) {
  const { p, style } = c;
  const layout = layoutFor(style.format, { panels: 1, motto: Boolean(info.motto), footer: Boolean(info.handle) });
  drawHeader(c, layout.header, info.kicker, info.title, info.subtitle, info.stats, false);
  drawWheel(c, info.wheel, layout.wheel);

  const b = layout.panels!;
  const pct = info.stats.possible ? percent(info.stats.done / info.stats.possible) : "—";
  const cells: [string, string][] = [...(style.show.stat ? [[pct, "CUMPRIDO"] as [string, string]] : []), ...threeNumbers(info).slice(0, 2)];
  const colW = b.w / cells.length;
  shadow(c, true);
  cells.forEach(([v, label], i) => {
    const x = b.x + colW * i + colW / 2;
    const color = i === 0 && style.show.stat ? p.accent : p.ink;
    bigNumber(c, x, b.y + 74, v, label, style.format === "square" ? 56 : 72, "center", color);
  });
  shadow(c, false);
  if (layout.motto) drawMotto(c, layout.motto, info.motto);
  if (layout.footer) drawFooter(c, { ...layout.footer, x: 0, w }, info.handle);
}

/** "Foto · Adesivo": the photo almost untouched and a small transparent block in a corner (like Strava's sticker). */
function drawAdesivo(c: Ctx, info: Info) {
  const { g, p, style } = c;
  const S = safeArea(style.format);
  const corner = style.photo.corner;
  const right = corner.endsWith("r");
  const bottom = corner.startsWith("b");
  const bw = S.w * (style.format === "story" ? 0.5 : 0.44);
  const wheelSize = bw * 0.62;
  const pctSize = Math.round(bw * 0.36);
  const pct = info.stats.possible ? percent(info.stats.done / info.stats.possible) : "—";

  // height of the block, to place it in the corner
  const lines = [
    wheelSize + 18,
    style.show.stat ? pctSize + 34 : 0,
    48, // title
    34, // days and streak
    info.handle ? 40 : 0,
  ];
  const bh = lines.reduce((a, v) => a + v, 0);
  const x0 = right ? S.x + S.w - bw : S.x;
  let y = bottom ? S.y + S.h - bh : S.y;
  const ax = right ? x0 + bw : x0;
  const align: CanvasTextAlign = right ? "right" : "left";

  drawWheel(c, info.wheel, { x: right ? x0 + bw - wheelSize : x0, y, w: wheelSize, h: wheelSize }, { names: false, labels: false, center: false });
  y += wheelSize + 18;
  shadow(c, true);
  if (style.show.stat) {
    bigNumber(c, ax, y + pctSize * 0.86, pct, "CUMPRIDO", pctSize, align);
    y += pctSize + 34;
  }
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = p.ink;
  const t = info.title.toUpperCase();
  g.font = font(c, c.t.display, fitSize(c, c.t.display, t, 44, 26, bw));
  g.fillText(t, ax, y + 40);
  y += 48;
  g.font = font(c, "sans", 21, { weight: "700" });
  g.fillStyle = "#ffffffe6";
  const days = `${info.stats.fullDays} ${info.stats.fullDays === 1 ? "dia completo" : "dias completos"} · sequência de ${info.stats.streak}`;
  g.fillText(days, ax, y + 26);
  y += 34;
  if (info.handle) {
    g.font = font(c, "sans", 22, { weight: "800" });
    g.fillStyle = p.accent;
    g.fillText(info.handle, ax, y + 32);
  }
  shadow(c, false);
}

/* ---------- the image ---------- */

export async function renderBoardImage(
  data: AppData,
  view: ExportView,
  todayIso: string,
  style: ImageStyle = data.imageStyle ?? DEFAULT_STYLE,
  /** The photo for the "Foto · …" templates; left out = the one saved on this device. */
  options: { photo?: ImageBitmap | null } = {},
): Promise<Blob> {
  const isWeek = view.mode === "week";
  const wheel = isWeek ? weekWheel(data, view.start, todayIso) : monthWheel(data, view.key, todayIso);
  const stats = wheelStats(wheel);
  const t = TEMPLATE_INFO[style.template];
  const p = paletteOf(style);
  const f = fontsNow();
  // Only the first family: the "… Fallback" alias next/font adds never loads and
  // would end the wait before the real font arrives.
  const first = (r: FontRole) => f[r].split(",")[0];
  const roles: FontRole[] = ["sans", t.display, t.names, ...(t.panel === "term" ? (["mono"] as FontRole[]) : [])];
  const wanted = roles.map((r) => `${WEIGHT[r]} 40px ${first(r)}`);
  if (t.panel === "term") wanted.push(`400 24px ${first("mono")}`, `500 24px ${first("mono")}`);
  if (t.panel === "rule") wanted.push(`italic 400 24px ${first("serif")}`, `italic 600 24px ${first("serif")}`);
  await Promise.all(wanted.map((spec) => document.fonts.load(spec).catch(() => {})));
  if (t.photo) {
    const photo = options.photo !== undefined ? options.photo : await loadPhoto();
    return renderPhotoTemplate({ g: null!, p, t, f, style, glass: true }, photo, data, view, wheel, stats);
  }

  // what goes under the wheel
  const month = isWeek ? null : resolveMonth(data, view.key);
  const notes = month && style.show.notes ? month.notes.trim() : "";
  const goals = month && style.show.goals ? month.keyGoals.filter((g) => g.text.trim()) : [];
  const week = isWeek && style.show.summary ? weekView(data, view.start, todayIso) : null;
  const motto = style.show.motto ? data.motto.trim() : "";
  const handle = style.show.handle ? style.handle.trim() : "";
  const notesLines = notes ? Math.min(4, Math.ceil(notes.length / 45)) : 0;
  const layout = layoutFor(style.format, {
    panels: week ? Math.min(week.rows.length, 8) : Math.max(notesLines, goals.length),
    motto: Boolean(motto),
    footer: Boolean(handle),
  });

  const canvas = document.createElement("canvas");
  canvas.width = layout.w;
  canvas.height = layout.h;
  const c: Ctx = { g: canvas.getContext("2d")!, p, t, f, style, glass: false };

  drawBackground(c, layout.w, layout.h);
  const auto = defaultTitle(wheel, isWeek);
  const title = style.title.trim() || auto.title;
  const subtitle = style.title.trim() && isWeek ? `${auto.title} · ${auto.subtitle}` : auto.subtitle;
  drawHeader(c, layout.header, isWeek ? "Planejamento semanal" : "Planejamento mensal", title, subtitle, stats);
  drawWheel(c, wheel, layout.wheel);

  if (layout.panels) {
    const b = layout.panels;
    if (week) drawWeekSummary(c, b, week, stats);
    else if (notes && goals.length) {
      const gap = 24;
      const left = Math.round((b.w - gap) * 0.52);
      drawNotes(c, { ...b, w: left }, notes);
      drawGoals(c, { ...b, x: b.x + left + gap, w: b.w - left - gap }, goals);
    } else if (notes) drawNotes(c, b, notes);
    else drawGoals(c, b, goals);
  }
  if (layout.motto) drawMotto(c, layout.motto, motto);
  if (layout.footer) drawFooter(c, layout.footer, handle);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao gerar a imagem"))), "image/png"),
  );
}

function renderPhotoTemplate(
  base: Ctx,
  photo: ImageBitmap | null,
  data: AppData,
  view: ExportView,
  wheel: WheelModel,
  stats: Stats,
): Promise<Blob> {
  const { style, t } = base;
  const { w, h } = FORMATS[style.format];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c: Ctx = { ...base, g: canvas.getContext("2d")! };
  const isWeek = view.mode === "week";
  const auto = defaultTitle(wheel, isWeek);
  const info: Info = {
    wheel,
    stats,
    title: style.title.trim() || auto.title,
    subtitle: style.title.trim() && isWeek ? `${auto.title} · ${auto.subtitle}` : auto.subtitle,
    kicker: isWeek ? "Planejamento semanal" : "Planejamento mensal",
    motto: style.show.motto ? data.motto.trim() : "",
    handle: style.show.handle ? style.handle.trim() : "",
  };
  drawPhoto(c, photo, w, h);
  if (t.photo === "treino") drawTreino(c, info, w, h);
  else if (t.photo === "roda") drawRoda(c, info, w);
  else drawAdesivo(c, info);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao gerar a imagem"))), "image/png"),
  );
}

/** "loop-2026-12.png" or "loop-semana-2026-W50.png" (ISO week of the week's Thursday year). */
export function imageFileName(view: ExportView): string {
  if (view.mode === "month") return `loop-${view.key}.png`;
  const [y, m, d] = view.start.split("-").map(Number);
  const thursday = new Date(y, m - 1, d + 3, 12);
  return `loop-semana-${thursday.getFullYear()}-W${String(isoWeekNumber(view.start)).padStart(2, "0")}.png`;
}

export async function exportBoardImage(data: AppData, view: ExportView, todayIso: string) {
  const blob = await renderBoardImage(data, view, todayIso);
  const file = new File([blob], imageFileName(view), { type: "image/png" });

  // Phone: native share sheet (Instagram, WhatsApp…). Desktop: download.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Loop · ${file.name.replace(/^loop-|\.png$/g, "")}` });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(a.href);
}
