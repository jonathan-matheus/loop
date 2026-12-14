"use client";

import { useEffect, useState } from "react";
import { exportBoardImage, renderBoardImage, type ExportView } from "@/lib/exportImage";
import {
  COLOR_KEYS,
  COLOR_LABELS,
  DEFAULT_STYLE,
  FORMATS,
  IMAGE_LIMITS,
  TEMPLATES,
  TEMPLATE_INFO,
  type FormatId,
  type ImageStyle,
  type ShowOptions,
} from "@/lib/imageStyle";
import { dispatch } from "@/lib/store";
import type { AppData } from "@/lib/types";
import { weekStart } from "@/lib/week";
import { Card } from "./ui";

const SHOW_LABELS: { key: keyof ShowOptions; label: string; only?: "month" | "week" }[] = [
  { key: "stat", label: "% cumprido em destaque" },
  { key: "notes", label: "Observações", only: "month" },
  { key: "goals", label: "Metas chave", only: "month" },
  { key: "summary", label: "Resumo da semana", only: "week" },
  { key: "motto", label: "Frase do rodapé" },
  { key: "handle", label: "Assinatura (@perfil)" },
];

/**
 * Ajustes → "Imagem para redes sociais": pick a ready-made template, the
 * Instagram format, the colors, the title and what shows, with a live preview
 * of the real month or week. Saved on the server (setImageStyle).
 */
export default function ImageStyleSettings({ data, monthKey, todayIso }: { data: AppData; monthKey: string; todayIso: string }) {
  const style = data.imageStyle ?? DEFAULT_STYLE;
  const [mode, setMode] = useState<"month" | "week">("month");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const view: ExportView = mode === "week" ? { mode: "week", start: weekStart(todayIso) } : { mode: "month", key: monthKey };
  const viewKey = mode === "week" ? `w:${weekStart(todayIso)}` : `m:${monthKey}`;

  // redraw the preview a moment after the last change
  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const blob = await renderBoardImage(data, view, todayIso, style).catch(() => null);
      if (cancelled || !blob) return;
      url = URL.createObjectURL(blob);
      setPreview(url);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
    // `view` is rebuilt every render; viewKey says when it really changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, style, viewKey, todayIso]);

  const set = (change: Partial<ImageStyle>) => dispatch({ type: "setImageStyle", style: { ...style, ...change } });
  const colors = style.colors ?? TEMPLATE_INFO[style.template].colors;
  const { w, h } = FORMATS[style.format];

  async function exportNow() {
    setBusy(true);
    try {
      await exportBoardImage({ ...data, imageStyle: style }, view, todayIso);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="board-bar">Imagem para redes sociais</h2>
      <div className="space-y-5 p-4">
        <p className="text-sm text-ink-soft">
          É a imagem do botão <strong>Exportar imagem</strong> da tela Mês. Escolha um modelo e ajuste do seu jeito; a prévia
          usa os seus dados de verdade.
        </p>

        {/* preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div role="radiogroup" aria-label="Prévia de" className="inline-flex rounded-lg border border-grid/40 p-0.5 text-sm">
              {(["month", "week"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  onClick={() => setMode(m)}
                  className={`rounded-md px-3 py-1.5 font-semibold ${mode === m ? "bg-bar text-bar-ink" : "text-ink-soft hover:text-ink"}`}
                >
                  {m === "month" ? "Mês" : "Semana"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportNow}
              disabled={busy}
              className="rounded-lg bg-bar px-3 py-2 text-sm font-semibold text-bar-ink disabled:opacity-40"
            >
              {busy ? "Gerando…" : "Exportar agora"}
            </button>
          </div>
          <div
            className="mx-auto overflow-hidden rounded-lg border border-grid/30 bg-future"
            style={{ aspectRatio: `${w} / ${h}`, maxHeight: "34rem", maxWidth: "100%" }}
          >
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element -- a blob: URL made in the browser
              <img src={preview} alt={`Prévia da imagem (${FORMATS[style.format].label})`} className="size-full object-contain" />
            )}
          </div>
        </div>

        {/* templates */}
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Modelo</legend>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((id) => {
              const info = TEMPLATE_INFO[id];
              const on = style.template === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ template: id, colors: null })}
                  className={`rounded-lg border p-2.5 text-left ${on ? "border-done ring-2 ring-done/40" : "border-grid/40 hover:bg-future/60"}`}
                >
                  <span className="mb-2 flex h-7 overflow-hidden rounded" aria-hidden>
                    <span className="flex-[3]" style={{ background: info.colors.bg }} />
                    <span className="flex-1" style={{ background: info.colors.accent }} />
                    <span className="flex-1" style={{ background: info.colors.done }} />
                    <span className="flex-1" style={{ background: info.colors.fail }} />
                  </span>
                  <span className="block text-sm font-bold">{info.name}</span>
                  <span className="block text-xs text-ink-soft">{info.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* format */}
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Formato</legend>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(FORMATS) as FormatId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={style.format === id}
                onClick={() => set({ format: id })}
                className={`rounded-lg border px-2 py-2 text-sm font-semibold ${
                  style.format === id ? "border-done ring-2 ring-done/40" : "border-grid/40 hover:bg-future/60"
                }`}
              >
                {FORMATS[id].label}
                <span className="block text-xs font-normal text-ink-soft">
                  {FORMATS[id].w}×{FORMATS[id].h}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {/* colors */}
        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between text-sm font-bold">
            Cores
            {style.colors && (
              <button type="button" onClick={() => set({ colors: null })} className="text-xs font-semibold text-done hover:underline">
                Voltar às cores do modelo
              </button>
            )}
          </legend>
          <div className="grid grid-cols-5 gap-2">
            {COLOR_KEYS.map((k) => (
              <label key={k} className="flex flex-col items-center gap-1 text-xs text-ink-soft">
                <input
                  type="color"
                  value={colors[k]}
                  onChange={(e) => set({ colors: { ...colors, [k]: e.target.value } })}
                  className="h-10 w-full cursor-pointer rounded-md border border-grid/40 bg-transparent"
                />
                {COLOR_LABELS[k]}
              </label>
            ))}
          </div>
        </fieldset>

        {/* texts */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold">
            Título
            <input
              value={style.title}
              maxLength={IMAGE_LIMITS.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="Automático (Dezembro 2026)"
              className="mt-1 w-full rounded-md border border-grid/40 bg-transparent px-2.5 py-2 text-sm font-normal outline-none focus:border-done"
            />
          </label>
          <label className="block text-sm font-bold">
            Assinatura
            <input
              value={style.handle}
              maxLength={IMAGE_LIMITS.handle}
              onChange={(e) => set({ handle: e.target.value })}
              placeholder="@seu.perfil"
              className="mt-1 w-full rounded-md border border-grid/40 bg-transparent px-2.5 py-2 text-sm font-normal outline-none focus:border-done"
            />
          </label>
        </div>

        {/* what shows */}
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Mostrar na imagem</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {SHOW_LABELS.map(({ key, label, only }) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={style.show[key]}
                  onChange={(e) => set({ show: { ...style.show, [key]: e.target.checked } })}
                  className="size-4 accent-[var(--color-done)]"
                />
                {label}
                {only && <span className="text-xs text-ink-soft">({only === "month" ? "mês" : "semana"})</span>}
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="button"
          onClick={() => dispatch({ type: "setImageStyle", style: DEFAULT_STYLE })}
          className="text-xs font-semibold text-ink-soft hover:text-fail hover:underline"
        >
          Restaurar o padrão (modelo Quadro, feed, tudo visível)
        </button>
      </div>
    </Card>
  );
}
