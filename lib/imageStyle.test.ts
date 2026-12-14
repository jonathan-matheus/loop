import { describe, expect, it } from "vitest";
import {
  DEFAULT_STYLE,
  FORMATS,
  TEMPLATES,
  TEMPLATE_INFO,
  contrast,
  layoutFor,
  mix,
  paletteOf,
  readImageStyle,
  type FormatId,
} from "./imageStyle";

describe("readImageStyle", () => {
  it("nada salvo vira o padrão", () => {
    expect(readImageStyle(null)).toEqual(DEFAULT_STYLE);
    expect(readImageStyle(undefined)).toEqual(DEFAULT_STYLE);
  });

  it("campo quebrado volta ao padrão sem perder o resto", () => {
    const s = readImageStyle({ template: "noite", format: "banner", colors: { bg: "vermelho" }, title: "Meu mês", show: { motto: false } });
    expect(s.template).toBe("noite");
    expect(s.format).toBe("feed");
    expect(s.colors).toBeNull();
    expect(s.title).toBe("Meu mês");
    expect(s.show.motto).toBe(false);
    expect(s.show.stat).toBe(true);
  });

  it("corta título grande demais", () => {
    expect(readImageStyle({ title: "x".repeat(80) }).title).toBe("");
  });
});

describe("cores", () => {
  it("mix vai de uma cor à outra", () => {
    expect(mix("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mix("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  });

  it.each(TEMPLATES)("modelo %s: texto legível no fundo e no destaque", (id) => {
    const p = paletteOf({ ...DEFAULT_STYLE, template: id });
    expect(contrast(p.ink, p.bg)).toBeGreaterThanOrEqual(4.5); // WCAG AA
    expect(contrast(p.accentInk, p.accent)).toBeGreaterThanOrEqual(4.5);
    if (!TEMPLATE_INFO[id].photo) expect(contrast(p.accentText, p.bg)).toBeGreaterThanOrEqual(3);
    // feito e falhou se distinguem da casa vazia
    expect(contrast(p.done, p.cell)).toBeGreaterThan(1.8);
    expect(contrast(p.fail, p.cell)).toBeGreaterThan(1.4);
  });

  it("cores do usuário substituem as do modelo", () => {
    const colors = { ...TEMPLATE_INFO.noite.colors, bg: "#123456" };
    expect(paletteOf({ ...DEFAULT_STYLE, template: "noite", colors }).bg).toBe("#123456");
  });
});

describe("layoutFor", () => {
  const all = { panels: 8, motto: true, footer: true };
  it.each(Object.keys(FORMATS) as FormatId[])("formato %s: blocos dentro da imagem, em ordem, sem sobrepor", (f) => {
    const l = layoutFor(f, all);
    const blocks = [l.header, l.wheel, l.panels!, l.motto!, l.footer!];
    for (const b of blocks) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(l.w);
      expect(b.y + b.h).toBeLessThanOrEqual(l.h);
    }
    for (let i = 1; i < blocks.length; i++) expect(blocks[i].y).toBeGreaterThanOrEqual(blocks[i - 1].y + blocks[i - 1].h);
    expect(l.wheel.w).toBe(l.wheel.h);
  });

  it("stories respeitam os 250 px de cima e de baixo", () => {
    const l = layoutFor("story", all);
    expect(l.header.y).toBeGreaterThanOrEqual(250);
    expect(l.footer!.y + l.footer!.h).toBeLessThanOrEqual(1920 - 250);
  });

  it("painel com poucas linhas fica baixo e devolve o espaço para a roda", () => {
    const few = layoutFor("story", { ...all, panels: 3 });
    expect(few.panels!.h).toBe(84 + 3 * 36);
    expect(few.wheel.w).toBeGreaterThan(layoutFor("story", all).wheel.w);
  });

  it("sem painéis, a roda cresce", () => {
    expect(layoutFor("feed", { panels: 0, motto: false, footer: false }).wheel.w).toBeGreaterThan(layoutFor("feed", all).wheel.w);
  });
});

describe("foto de fundo", () => {
  it("cobre a imagem inteira em qualquer proporção", async () => {
    const { photoRect } = await import("./imageStyle");
    for (const photo of [{ w: 4000, h: 3000 }, { w: 1080, h: 1920 }, { w: 500, h: 500 }]) {
      for (const canvas of [{ w: 1080, h: 1350 }, { w: 1080, h: 1920 }]) {
        const r = photoRect(photo, canvas, { zoom: 1, x: 50, y: 50 });
        expect(r.x).toBeLessThanOrEqual(0.001);
        expect(r.y).toBeLessThanOrEqual(0.001);
        expect(r.x + r.w).toBeGreaterThanOrEqual(canvas.w - 0.001);
        expect(r.y + r.h).toBeGreaterThanOrEqual(canvas.h - 0.001);
      }
    }
  });

  it("posição 0 encosta à esquerda/em cima; 100 à direita/embaixo; zoom aumenta", async () => {
    const { photoRect } = await import("./imageStyle");
    const photo = { w: 4000, h: 3000 };
    const canvas = { w: 1080, h: 1350 };
    expect(photoRect(photo, canvas, { zoom: 1, x: 0, y: 0 }).x).toBeCloseTo(0);
    const right = photoRect(photo, canvas, { zoom: 1, x: 100, y: 0 });
    expect(right.x + right.w).toBeCloseTo(canvas.w);
    expect(photoRect(photo, canvas, { zoom: 2, x: 50, y: 50 }).w).toBeCloseTo(photoRect(photo, canvas, { zoom: 1, x: 50, y: 50 }).w * 2);
  });

  it("ajustes da foto inválidos voltam ao padrão", () => {
    expect(readImageStyle({ photo: { zoom: 9, x: -5, dim: 99, corner: "meio" } }).photo).toEqual({
      zoom: 1,
      x: 50,
      y: 50,
      dim: 25,
      corner: "bl",
    });
  });
});
