import { z } from "zod";

/**
 * How the exported image looks: a ready-made template (Quadro, Noite, Vibrante,
 * Editorial), the Instagram format and what the user changed on top of it.
 * Saved on the server with the user, so it is the same on every device.
 * Pure (no DOM): the canvas drawing is in lib/exportImage.ts.
 */

export const TEMPLATES = ["quadro", "noite", "vibrante", "editorial", "pastel", "terminal", "treino", "roda", "adesivo"] as const;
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

export type FontRole = "marker" | "sans" | "condensed" | "serif" | "mono";

export type Template = {
  name: string;
  hint: string;
  colors: Colors;
  /** Title, big number and center of the wheel. */
  display: FontRole;
  /** Habit names next to the wheel. */
  names: FontRole;
  /** Panel look: dark title bar (paper board), rounded cards, flat color blocks, thin rules or a terminal box. */
  panel: "bar" | "card" | "block" | "rule" | "term";
  /**
   * Photo templates (like a runner's post after a race): the user's photo fills the
   * image and the numbers go on top. `treino` = big numbers over a dark gradient at
   * the bottom; `roda` = big see-through wheel in the middle; `adesivo` = a small
   * transparent block in one corner, like Strava's sticker.
   */
  photo?: "treino" | "roda" | "adesivo";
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
  pastel: {
    name: "Pastel",
    hint: "Lilás, menta e pêssego, cartões arredondados.",
    colors: { bg: "#f4effc", ink: "#2d2a4a", accent: "#ffb59e", done: "#5cbf94", fail: "#ee7d96" },
    display: "sans",
    names: "sans",
    panel: "card",
    uppercaseTitle: false,
    align: "center",
  },
  terminal: {
    name: "Terminal",
    hint: "Fundo preto, letra monoespaçada e verde de terminal.",
    colors: { bg: "#0a0e0b", ink: "#d8f5dc", accent: "#3dff7a", done: "#3dff7a", fail: "#ff5f56" },
    display: "mono",
    names: "mono",
    panel: "term",
    uppercaseTitle: false,
    align: "left",
  },
  treino: {
    name: "Foto · Treino",
    hint: "Sua foto com os números grandes embaixo, como post de corrida.",
    colors: { bg: "#243b55", ink: "#ffffff", accent: "#fc5200", done: "#39d98a", fail: "#ff4d6d" },
    display: "condensed",
    names: "sans",
    panel: "card",
    uppercaseTitle: true,
    align: "left",
    photo: "treino",
  },
  roda: {
    name: "Foto · Roda",
    hint: "Sua foto escurecida com a roda em vidro no meio.",
    colors: { bg: "#1f2b3a", ink: "#ffffff", accent: "#c6ff3d", done: "#39d98a", fail: "#ff4d6d" },
    display: "sans",
    names: "sans",
    panel: "card",
    uppercaseTitle: false,
    align: "center",
    photo: "roda",
  },
  adesivo: {
    name: "Foto · Adesivo",
    hint: "Foto limpa e um adesivo pequeno com a roda num canto.",
    colors: { bg: "#3a4a3f", ink: "#ffffff", accent: "#ffffff", done: "#39d98a", fail: "#ff4d6d" },
    display: "condensed",
    names: "sans",
    panel: "card",
    uppercaseTitle: true,
    align: "left",
    photo: "adesivo",
  },
};

export const isPhotoTemplate = (id: TemplateId) => Boolean(TEMPLATE_INFO[id].photo);

export const CORNERS = ["bl", "br", "tl", "tr"] as const;
export type Corner = (typeof CORNERS)[number];
export const CORNER_LABELS: Record<Corner, string> = {
  bl: "Embaixo à esquerda",
  br: "Embaixo à direita",
  tl: "Em cima à esquerda",
  tr: "Em cima à direita",
};

/** How the photo sits in the image. The photo itself stays on the device (lib/photo.ts). */
export type PhotoOptions = {
  /** 1 = fills the image (cover); up to 3. */
  zoom: number;
  /** Focus point, 0–100 % of the photo (50/50 = center). */
  x: number;
  y: number;
  /** How much to darken the photo, 0–80 %. */
  dim: number;
  /** Where the sticker goes (template Adesivo). */
  corner: Corner;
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
  photo: PhotoOptions;
};

export const IMAGE_LIMITS = { title: 40, handle: 30 };

export const DEFAULT_STYLE: ImageStyle = {
  template: "quadro",
  format: "feed",
  colors: null,
  title: "",
  handle: "",
  show: { stat: true, notes: true, goals: true, summary: true, motto: true, handle: true },
  photo: { zoom: 1, x: 50, y: 50, dim: 25, corner: "bl" },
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
  photo: z
    .object({
      zoom: z.number().min(1).max(3).catch(1),
      x: z.number().min(0).max(100).catch(50),
      y: z.number().min(0).max(100).catch(50),
      dim: z.number().min(0).max(80).catch(25),
      corner: z.enum(CORNERS).catch("bl"),
    })
    .catch(DEFAULT_STYLE.photo),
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
  /** The accent used as text color: darkened toward the ink when it is too faint on the background. */
  accentText: string;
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
    accentText: [0, 0.4, 0.6, 0.8].map((t) => mix(c.accent, c.ink, t)).find((x) => contrast(x, c.bg) >= 3) ?? c.ink,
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
/** Margins kept free in each format (Stories: Instagram's bars; feed: the 3:4 grid crop). */
export function safeArea(format: FormatId): Box {
  const { w, h } = FORMATS[format];
  const side = format === "feed" ? 70 : 60;
  const top = format === "story" ? 250 : 50;
  const bottom = format === "story" ? 250 : 40;
  return { x: side, y: top, w: w - side * 2, h: h - top - bottom };
}

/** Where the photo is drawn so it covers the image, with zoom and focus point. */
export function photoRect(
  photo: { w: number; h: number },
  canvas: { w: number; h: number },
  opts: Pick<PhotoOptions, "zoom" | "x" | "y">,
): Box {
  const scale = Math.max(canvas.w / photo.w, canvas.h / photo.h) * opts.zoom;
  const w = photo.w * scale;
  const h = photo.h * scale;
  return { x: (canvas.w - w) * (opts.x / 100), y: (canvas.h - h) * (opts.y / 100), w, h };
}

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
