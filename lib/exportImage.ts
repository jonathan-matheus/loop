import { daysInMonth, elapsedDays, monthName, parseMonthKey, splitIsoDate } from "./dates";
import { WHEEL, cellPath, dayLabelPosition, dayWedgePath, habitLabelPosition } from "./geometry";
import { resolveMonth } from "./model";
import type { AppData } from "./types";

/**
 * Draws the month board (wheel + Observações + Metas chave + motto) on a
 * 1080×1350 canvas (Instagram portrait) and shares or downloads it as PNG.
 * The wheel reuses the same SVG paths through Path2D. Always light "paper" colors.
 */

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

export async function renderMonthImage(data: AppData, key: string, todayIso: string): Promise<Blob> {
  const month = resolveMonth(data, key);
  const days = daysInMonth(key);
  const rings = Math.max(month.habits.length, 1);
  const elapsed = elapsedDays(key, todayIso);
  const today = splitIsoDate(todayIso);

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
  ctx.fillText("MENSAL", W - 60, 104);

  // wheel, in SVG coordinates scaled into place
  const scale = 2.25;
  const ox = (W - WHEEL.size * scale) / 2;
  const oy = 120;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = C.grid;
  month.habits.forEach((habit, ring) => {
    for (let day = 1; day <= days; day++) {
      const p = new Path2D(cellPath(ring, rings, day, days));
      const mark = month.marks[habit.id]?.[day];
      ctx.fillStyle = mark ? C[mark] : day > elapsed ? C.future : C.paper;
      ctx.fill(p);
      ctx.stroke(p);
    }
  });
  if (key === today.key) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.ink;
    ctx.stroke(new Path2D(dayWedgePath(today.day, days)));
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let day = 1; day <= days; day++) {
    const p = dayLabelPosition(day, days);
    ctx.fillStyle = C.ink;
    ctx.font = `600 10px ${sans}`;
    ctx.fillText(String(day), p.x, p.y);
  }

  const ringWidth = (WHEEL.rOuter - WHEEL.rInner) / rings;
  const labelSize = Math.min(ringWidth * 0.78, 15);
  ctx.textAlign = "right";
  month.habits.forEach((habit, ring) => {
    const p = habitLabelPosition(ring, rings);
    const name = habit.name.length > 20 ? `${habit.name.slice(0, 19)}…` : habit.name;
    ctx.font = `${labelSize}px ${marker}`;
    ctx.fillStyle = C.ink;
    ctx.fillText(name.toUpperCase(), p.x, p.y);
    const w = ctx.measureText(name.toUpperCase()).width;
    ctx.font = `700 ${labelSize * 0.8}px ${sans}`;
    ctx.fillStyle = C.soft;
    ctx.fillText(`${ring + 1}.`, p.x - w - 3, p.y);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = C.soft;
  ctx.font = `700 8px ${sans}`;
  ctx.fillText("MÊS/ANO", WHEEL.cx, WHEEL.cy - 22);
  ctx.fillStyle = C.ink;
  const mName = monthName(key).toUpperCase();
  ctx.font = `${mName.length > 7 ? 14 : 17}px ${marker}`;
  ctx.fillText(mName, WHEEL.cx, WHEEL.cy);
  ctx.font = `16px ${marker}`;
  ctx.fillText(String(parseMonthKey(key).year), WHEEL.cx, WHEEL.cy + 22);
  ctx.restore();

  // Observações (left) and Metas chave (right)
  const top = 1050;
  const notesW = 560;
  bar(ctx, 60, top, notesW, "OBSERVAÇÕES", sans);
  ctx.strokeStyle = C.bar;
  ctx.lineWidth = 3;
  ctx.strokeRect(60, top, notesW, 190);
  ctx.font = `34px ${marker}`;
  ctx.fillStyle = C.done;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  wrap(ctx, month.notes.trim(), notesW - 40)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 80, top + 100 + i * 42));

  const goalsX = 660;
  const goalsW = W - 60 - goalsX;
  bar(ctx, goalsX, top, goalsW, "METAS CHAVE", sans);
  ctx.strokeRect(goalsX, top, goalsW, 190);
  const cell = goalsW / month.keyGoals.length;
  month.keyGoals.forEach((g, i) => {
    const x = goalsX + i * cell;
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(x, top + 52);
      ctx.lineTo(x, top + 190);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `54px ${marker}`;
    ctx.fillStyle = g.status === "done" ? C.done : g.status === "fail" ? C.fail : C.soft;
    ctx.fillText(g.status === "done" ? "✓" : g.status === "fail" ? "✗" : "—", x + cell / 2, top + 112);
    if (g.text) {
      ctx.font = `500 15px ${sans}`;
      ctx.fillStyle = C.soft;
      ctx.fillText(g.text.length > 9 ? `${g.text.slice(0, 8)}…` : g.text, x + cell / 2, top + 168);
    }
  });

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

export async function exportMonthImage(data: AppData, key: string, todayIso: string) {
  const blob = await renderMonthImage(data, key, todayIso);
  const file = new File([blob], `loop-${key}.png`, { type: "image/png" });

  // Phone: native share sheet (Instagram, WhatsApp…). Desktop: download.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Loop · ${key}` });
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
