import { WHEEL, cellPath, dayLabelPosition, dayWedgePath, habitLabelPosition } from "./geometry";
import { resolveMonth } from "./model";
import { percent } from "./stats";
import type { AppData } from "./types";
import { isoWeekNumber, weekView, type WeekView } from "./week";
import { monthWheel, weekWheel, type WheelModel } from "./wheel";

/**
 * Draws the board on a 1080×1350 canvas (Instagram portrait) and shares or
 * downloads it as PNG. The wheel comes from the same WheelModel the screen
 * uses (lib/wheel.ts), so the month and the week look the same:
 * - month: wheel + Observações + Metas chave + motto;
 * - week: wheel + Resumo da semana + motto.
 * Paths are the SVG ones, through Path2D. Always light "paper" colors.
 */

export type ExportView = { mode: "month"; key: string } | { mode: "week"; start: string };

const W = 1080;
const H = 1350;
const C = {
  paper: "#ffffff",
  ink: "#1d2230",
  soft: "#5d6372",
  grid: "#8a8f9a",
  done: "#2f9e5a",
  fail: "#e0475a",
  future: "#f1efe9",
  bar: "#23272f",
};

function cssFont(variable: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, label: string, sans: string) {
  ctx.fillStyle = C.bar;
  ctx.fillRect(x, y, w, 52);
  ctx.fillStyle = "#fff";
  ctx.font = `700 28px ${sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + 27);
}

/** The wheel, in SVG coordinates scaled into place. */
function drawWheel(ctx: CanvasRenderingContext2D, wheel: WheelModel, sans: string, marker: string) {
  const { rings, slices, center } = wheel;
  const n = slices.length;
  const ringCount = Math.max(rings.length, 1);
  const scale = 2.25;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, (W - WHEEL.size * scale) / 2, 120);

  ctx.lineWidth = 0.6;
  ctx.strokeStyle = C.grid;
  rings.forEach((habit, ring) => {
    slices.forEach((s, i) => {
      const p = new Path2D(cellPath(ring, ringCount, i + 1, n));
      const exists = habit.id in s.marks;
      const mark = s.marks[habit.id];
      ctx.fillStyle = mark ? C[mark] : s.locked || !exists ? C.future : C.paper;
      ctx.fill(p);
      ctx.stroke(p);
    });
  });
  slices.forEach((s, i) => {
    if (!s.isToday) return;
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.ink;
    ctx.stroke(new Path2D(dayWedgePath(i + 1, n)));
  });

  // day labels (the week wheel has the weekday above the number)
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  slices.forEach((s, i) => {
    const p = dayLabelPosition(i + 1, n);
    if (s.sublabel) {
      ctx.fillStyle = C.soft;
      ctx.font = `700 7px ${sans}`;
      ctx.fillText(s.sublabel, p.x, p.y - 6);
      ctx.fillStyle = C.ink;
      ctx.font = `600 11px ${sans}`;
      ctx.fillText(s.label, p.x, p.y + 5);
    } else {
      ctx.fillStyle = C.ink;
      ctx.font = `600 10px ${sans}`;
      ctx.fillText(s.label, p.x, p.y);
    }
  });

  // habit names in the free quadrant
  const ringWidth = (WHEEL.rOuter - WHEEL.rInner) / ringCount;
  const labelSize = Math.min(ringWidth * 0.78, 15);
  ctx.textAlign = "right";
  rings.forEach((habit, ring) => {
    const p = habitLabelPosition(ring, ringCount);
    const name = (habit.name.length > 20 ? `${habit.name.slice(0, 19)}…` : habit.name).toUpperCase();
    ctx.font = `${labelSize}px ${marker}`;
    ctx.fillStyle = C.ink;
    ctx.fillText(name, p.x, p.y);
    const w = ctx.measureText(name).width;
    ctx.font = `700 ${labelSize * 0.8}px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText(`${ring + 1}.`, p.x - w - 3, p.y);
  });

  // period in the middle
  ctx.textAlign = "center";
  ctx.fillStyle = C.soft;
  ctx.font = `700 8px ${sans}`;
  ctx.fillText(center.title, WHEEL.cx, WHEEL.cy - 22);
  ctx.fillStyle = C.ink;
  ctx.font = `${center.line1.length > 10 ? 12 : center.line1.length > 7 ? 14 : 17}px ${marker}`;
  ctx.fillText(center.line1, WHEEL.cx, WHEEL.cy);
  ctx.font = `16px ${marker}`;
  ctx.fillText(center.line2, WHEEL.cx, WHEEL.cy + 22);
  ctx.restore();
}

const TOP = 1050; // panels under the wheel
const PANEL_H = 190;

function drawMonthPanels(ctx: CanvasRenderingContext2D, data: AppData, key: string, sans: string, marker: string) {
  const month = resolveMonth(data, key);
  const notesW = 560;
  bar(ctx, 60, TOP, notesW, "OBSERVAÇÕES", sans);
  ctx.strokeStyle = C.bar;
  ctx.lineWidth = 3;
  ctx.strokeRect(60, TOP, notesW, PANEL_H);
  ctx.font = `34px ${marker}`;
  ctx.fillStyle = C.done;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  wrap(ctx, month.notes.trim(), notesW - 40)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 80, TOP + 100 + i * 42));

  const goalsX = 660;
  const goalsW = W - 60 - goalsX;
  bar(ctx, goalsX, TOP, goalsW, "METAS CHAVE", sans);
  ctx.strokeRect(goalsX, TOP, goalsW, PANEL_H);
  drawGoalList(ctx, month.keyGoals, goalsX, goalsW, sans, marker);
}

/** One goal per line (✓, ✗ or — and the text); past 5, the last line says how many more. */
function drawGoalList(
  ctx: CanvasRenderingContext2D,
  goals: { text: string; status: "none" | "done" | "fail" }[],
  x: number,
  w: number,
  sans: string,
  marker: string,
) {
  const list = goals.filter((g) => g.text.trim() || g.status !== "none");
  ctx.textBaseline = "middle";
  if (!list.length) {
    ctx.textAlign = "center";
    ctx.font = `500 16px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText("Sem metas neste mês", x + w / 2, TOP + 52 + (PANEL_H - 52) / 2);
    return;
  }
  const rowH = 26;
  const fits = 5;
  const shown = list.length > fits ? list.slice(0, fits - 1) : list;
  shown.forEach((g, i) => {
    const cy = TOP + 52 + 17 + i * rowH;
    ctx.textAlign = "center";
    ctx.font = `26px ${marker}`;
    ctx.fillStyle = g.status === "done" ? C.done : g.status === "fail" ? C.fail : C.soft;
    ctx.fillText(g.status === "done" ? "✓" : g.status === "fail" ? "✗" : "—", x + 24, cy);
    ctx.textAlign = "left";
    ctx.font = `500 16px ${sans}`;
    ctx.fillStyle = C.ink;
    ctx.fillText(fit(ctx, g.text.trim(), w - 64), x + 46, cy);
  });
  if (shown.length < list.length) {
    ctx.textAlign = "left";
    ctx.font = `600 15px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText(`+ ${list.length - shown.length} metas`, x + 46, TOP + 52 + 17 + shown.length * rowH);
  }
}

/** Cuts `text` with "…" so it fits in `max` pixels. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Week: one panel with every habit (two columns of up to 4); totals in the title bar. */
function drawWeekPanel(ctx: CanvasRenderingContext2D, week: WeekView, sans: string, marker: string) {
  const x = 60;
  const w = W - 120;
  const total = week.possible ? percent(week.done / week.possible) : "—";
  const full = week.days.filter((d) => d.possible > 0 && d.done === d.possible).length;
  const counted = week.days.filter((d) => d.possible > 0).length;
  bar(ctx, x, TOP, w, `RESUMO DA SEMANA · ${total} CUMPRIDO · ${full}/${counted} DIAS COMPLETOS`, sans);
  ctx.strokeStyle = C.bar;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, TOP, w, PANEL_H);

  const colW = w / 2;
  const rowH = 30; // 4 rows between the bar and the bottom edge
  week.rows.slice(0, 8).forEach((r, i) => {
    const cx = x + (i < 4 ? 0 : colW) + 24;
    const cy = TOP + 82 + (i % 4) * rowH;
    const rate = r.possible ? r.done / r.possible : 0;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = `700 18px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText(`${i + 1}.`, cx, cy);
    ctx.font = `24px ${marker}`;
    ctx.fillStyle = C.ink;
    const name = r.name.length > 16 ? `${r.name.slice(0, 15)}…` : r.name;
    ctx.fillText(name.toUpperCase(), cx + 30, cy);
    ctx.textAlign = "right";
    ctx.font = `600 20px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText(`${r.done}/${r.possible}`, cx + colW - 130, cy);
    ctx.font = `800 22px ${sans}`;
    ctx.fillStyle = r.possible && rate >= 0.8 ? C.done : C.ink;
    ctx.fillText(r.possible ? percent(rate) : "—", cx + colW - 50, cy);
  });
}

export async function renderBoardImage(data: AppData, view: ExportView, todayIso: string): Promise<Blob> {
  const isWeek = view.mode === "week";
  const wheel = isWeek ? weekWheel(data, view.start, todayIso) : monthWheel(data, view.key, todayIso);

  const sans = cssFont("--font-geist-sans", "system-ui, sans-serif");
  const marker = cssFont("--font-marker", "cursive");
  await document.fonts.load(`40px ${marker}`).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // header
  ctx.fillStyle = C.ink;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `800 34px ${sans}`;
  ctx.fillText("HÁBITOS:", 60, 84);
  ctx.textAlign = "right";
  ctx.font = `600 24px ${sans}`;
  ctx.fillStyle = C.soft;
  ctx.fillText("PLANEJAMENTO", W - 60, 60);
  ctx.font = `800 46px ${sans}`;
  ctx.fillStyle = C.ink;
  ctx.fillText(isWeek ? "SEMANAL" : "MENSAL", W - 60, 104);

  drawWheel(ctx, wheel, sans, marker);
  if (isWeek) drawWeekPanel(ctx, weekView(data, view.start, todayIso), sans, marker);
  else drawMonthPanels(ctx, data, view.key, sans, marker);

  // motto
  if (data.motto.trim()) {
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.font = `800 26px ${sans}`;
    ctx.fillText("DISCIPLINA:", W - 60, 1282);
    ctx.font = `italic 19px ${sans}`;
    ctx.fillStyle = C.soft;
    wrap(ctx, `“${data.motto.trim()}”`, W - 160)
      .slice(0, 2)
      .forEach((line, i) => ctx.fillText(line, W - 60, 1310 + i * 24));
  }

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
