import { z } from "zod";

/**
 * How the exported image looks: a ready-made template (Quadro, Noite, Vibrante,
 * Editorial), the Instagram format and what the user changed on top of it.
 * Saved on the server with the user, so it is the same on every device.
 * Pure (no DOM): the canvas drawing is in lib/exportImage.ts.
 */

export const TEMPLATES = ["quadro", "noite", "vibrante", "editorial"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

export const FORMATS = {
  feed: { w: 1080, h: 1350, label: "Feed 4:5" },
  story: { w: 1080, h: 1920, label: "Stories 9:16" },
  square: { w: 1080, h: 1080, label: "Quadrado 1:1" },
} as const;
export type FormatId = keyof typeof FORMATS;

/** The five colors the user can change; the rest is derived from them. */
export type Colors = { bg: string; ink: string; accent: string; done: string; fail: string };
export const COLOR_KEYS = ["bg", "ink", "accent", "done", "fail"] as const;
export const COLOR_LABELS: Record<keyof Colors, string> = {
  bg: "Fundo",
  ink: "Texto",
  accent: "Destaque",
  done: "Feito",
  fail: "Falhou",
};

export type FontRole = "marker" | "sans" | "condensed" | "serif";

export type Template = {
  name: string;
  hint: string;
  colors: Colors;
  /** Title, big number and center of the wheel. */
  display: FontRole;
  /** Habit names next to the wheel. */
  names: FontRole;
  /** Panel look: dark title bar (paper board), rounded cards, flat color blocks or thin rules. */
  panel: "bar" | "card" | "block" | "rule";
  uppercaseTitle: boolean;
  align: "left" | "center";
};

export const TEMPLATE_INFO: Record<TemplateId, Template> = {
  quadro: {
    name: "Quadro",
    hint: "O quadro branco de papel, com letra de marcador.",
    colors: { bg: "#ffffff", ink: "#1d2230", accent: "#23272f", done: "#2f9e5a", fail: "#e0475a" },
    display: "marker",
    names: "marker",
    panel: "bar",
    uppercaseTitle: true,
    align: "left",
  },
  noite: {
    name: "Noite",
    hint: "Fundo escuro e número grande, como um card de treino.",
    colors: { bg: "#0d1117", ink: "#f2f4f8", accent: "#c6ff3d", done: "#39d98a", fail: "#ff4d6d" },
    display: "sans",
    names: "sans",
    panel: "card",
    uppercaseTitle: false,
    align: "left",
  },
  vibrante: {
    name: "Vibrante",
    hint: "Cor chapada e letra condensada enorme, estilo retrospectiva.",
    colors: { bg: "#ff5a1f", ink: "#1a0f2e", accent: "#ffe14d", done: "#1a0f2e", fail: "#ffffff" },
    display: "condensed",
    names: "condensed",
    panel: "block",
    uppercaseTitle: true,
    align: "left",
  },
  editorial: {
    name: "Editorial",
    hint: "Papel creme, serifa e linhas finas, como uma revista.",
    colors: { bg: "#f3ede2", ink: "#2b2620", accent: "#b5522f", done: "#5f7a3a", fail: "#b5522f" },
    display: "serif",
    names: "serif",
    panel: "rule",
    uppercaseTitle: false,
    align: "center",
  },
};

export type ShowOptions = {
  /** Big "% cumprido" next to the title. */
  stat: boolean;
  notes: boolean;
  goals: boolean;
  /** Week image: the per-habit summary. */
  summary: boolean;
  motto: boolean;
  /** The handle (@perfil) at the bottom. */
  handle: boolean;
};

export type ImageStyle = {
  template: TemplateId;
  format: FormatId;
  /** null = the template's colors. */
  colors: Colors | null;
  /** Empty = automatic ("Dezembro 2026", "Semana 50"). */
  title: string;
  handle: string;
  show: ShowOptions;
};

export const IMAGE_LIMITS = { title: 40, handle: 30 };

export const DEFAULT_STYLE: ImageStyle = {
  template: "quadro",
  format: "feed",
  colors: null,
  title: "",
  handle: "",
  show: { stat: true, notes: true, goals: true, summary: true, motto: true, handle: true },
};

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);

export const imageStyleSchema = z.object({
  template: z.enum(TEMPLATES).catch(DEFAULT_STYLE.template),
  format: z.enum(["feed", "story", "square"]).catch(DEFAULT_STYLE.format),
  colors: z
    .object({ bg: hex, ink: hex, accent: hex, done: hex, fail: hex })
    .nullable()
    .catch(null),
  title: z.string().max(IMAGE_LIMITS.title).catch(""),
  handle: z.string().max(IMAGE_LIMITS.handle).catch(""),
  show: z
    .object({
      stat: z.boolean().catch(true),
      notes: z.boolean().catch(true),
      goals: z.boolean().catch(true),
      summary: z.boolean().catch(true),
      motto: z.boolean().catch(true),
      handle: z.boolean().catch(true),
    })
    .catch(DEFAULT_STYLE.show),
});

/** Anything stored or imported becomes a valid style (unknown or broken fields fall back to the default). */
export function readImageStyle(raw: unknown): ImageStyle {
  const r = imageStyleSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_STYLE;
}

/* ---------- colors ---------- */

function rgb(color: string): [number, number, number] {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` moved `t` (0–1) of the way to `b`. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

/** WCAG relative luminance. */
export function luminance(color: string): number {
  const [r, g, b] = rgb(color).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better on `bg`. */
export function readableOn(bg: string): string {
  return contrast(bg, "#ffffff") >= contrast(bg, "#111111") ? "#ffffff" : "#111111";
}

export type Palette = Colors & {
  soft: string;
  grid: string;
  /** Empty cell of a past day. */
  cell: string;
  /** Future day, or a habit that did not exist yet. */
  future: string;
  /** Panels in the "card" look. */
  surface: string;
  /** Text on the accent color. */
  accentInk: string;
};

export function paletteOf(style: ImageStyle): Palette {
  const c = style.colors ?? TEMPLATE_INFO[style.template].colors;
  return {
    ...c,
    soft: mix(c.ink, c.bg, 0.38),
    grid: mix(c.ink, c.bg, 0.62),
    cell: mix(c.bg, c.ink, 0.05),
    future: mix(c.bg, c.ink, 0.1),
    surface: mix(c.bg, c.ink, 0.07),
    accentInk: readableOn(c.accent),
  };
}

/* ---------- layout ---------- */

export type Box = { x: number; y: number; w: number; h: number };

export type Layout = {
  w: number;
  h: number;
  header: Box;
  wheel: Box;
  panels: Box | null;
  motto: Box | null;
  footer: Box | null;
};

/**
 * Where each block goes, top to bottom: header, wheel, panels, motto, footer.
 * The wheel gets whatever height is left. Stories keep 250 px free at the top and
 * bottom (Instagram draws its bars there); the feed keeps the side margins inside
 * the 3:4 crop of the profile grid.
 */
export function layoutFor(
  format: FormatId,
  /** `panels`: how many lines the panels need (0 = no panels); they never grow past the format's room. */
  has: { panels: number; motto: boolean; footer: boolean },
): Layout {
  const { w, h } = FORMATS[format];
  const side = format === "feed" ? 70 : 60;
  const top = format === "story" ? 250 : 50;
  const bottom = format === "story" ? 250 : 40;
  const gap = format === "square" ? 16 : 24;
  const inner = w - side * 2;

  const headerH = format === "square" ? 120 : 150;
  const room = format === "story" ? 400 : format === "square" ? 170 : 220;
  const panelsH = has.panels ? Math.min(room, 84 + has.panels * 36) : 0;
  const mottoH = has.motto ? (format === "square" ? 56 : 84) : 0;
  const footerH = has.footer ? 34 : 0;

  let y = top;
  const header = { x: side, y, w: inner, h: headerH };
  y += headerH + gap;

  const fixedBelow = [panelsH, mottoH, footerH].filter(Boolean);
  const below = fixedBelow.reduce((a, b) => a + b, 0) + fixedBelow.length * gap;
  const wheelSize = Math.max(200, Math.min(inner + side, h - bottom - y - below));
  const wheel = { x: (w - wheelSize) / 2, y, w: wheelSize, h: wheelSize };
  y += wheelSize + gap;

  const take = (height: number) => {
    if (!height) return null;
    const box = { x: side, y, w: inner, h: height };
    y += height + gap;
    return box;
  };
  const panels = take(panelsH);
  const motto = take(mottoH);
  const footer = take(footerH);
  return { w, h, header, wheel, panels, motto, footer };
}
