"use client";

import Link from "next/link";
import { useState } from "react";
import { percent } from "@/lib/stats";
import { dispatch, useData, useToday } from "@/lib/store";
import { addDays, isoWeekNumber, weekLabel, weekStart, weekView, type WeekCell } from "@/lib/week";
import { Card, PageHeader, Skeleton } from "./ui";

const CELL = {
  done: { text: "✓", cls: "border-done bg-done text-white", label: "feito" },
  fail: { text: "✗", cls: "border-fail bg-fail text-white", label: "falhou" },
  none: { text: "", cls: "border-grid/25 bg-paper hover:border-grid/60", label: "sem marcação" },
} as const;

/** Monday-to-Sunday grid: habits in rows, days in columns. Tap a cell: — → ✓ → ✗ → —. */
export default function WeekScreen() {
  const data = useData();
  const todayIso = useToday();
  const [chosen, setChosen] = useState<string | null>(null); // Monday of the week shown
  if (!data || !todayIso) return <Skeleton />;

  const thisWeek = weekStart(todayIso);
  const start = chosen ?? thisWeek;
  const week = weekView(data, start, todayIso);
  const started = start <= todayIso;

  const nav = "grid h-10 w-10 place-items-center rounded-lg border border-grid/25 bg-surface text-lg hover:bg-future";
  // Fits a 320 px phone (5 rem + 7 × 2 rem + gaps) and grows up to the card width.
  const cols = "grid grid-cols-[minmax(5rem,11rem)_repeat(7,minmax(2rem,1fr))] gap-0.5 sm:gap-1.5";

  return (
    <main className="mx-auto max-w-2xl">
      <PageHeader
        title="Visão semanal"
        subtitle={
          !started
            ? "Semana ainda não começou"
            : week.possible
              ? `${percent(week.done / week.possible)} cumprido · ${week.done} de ${week.possible} marcações`
              : "Sem hábitos nesta semana"
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <button type="button" className={nav} aria-label="Semana anterior" onClick={() => setChosen(addDays(start, -7))}>
          ‹
        </button>
        <span className="min-w-44 text-center font-semibold">{weekLabel(start)}</span>
        <button type="button" className={nav} aria-label="Próxima semana" onClick={() => setChosen(addDays(start, 7))}>
          ›
        </button>
        {start !== thisWeek && (
          <button type="button" className="ml-1 rounded-lg px-2 py-2 text-sm font-semibold text-done" onClick={() => setChosen(null)}>
            Esta semana
          </button>
        )}
      </div>

      {week.rows.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-grid/30 p-6 text-center">
          <p className="mb-4 text-ink-soft">Nenhum hábito nesta semana ainda.</p>
          <Link href="/ajustes" className="inline-block rounded-lg bg-done px-4 py-2.5 font-semibold text-white">
            Adicionar hábitos
          </Link>
        </div>
      ) : (
        <Card>
          <h2 className="board-bar">Semana {isoWeekNumber(start)}</h2>
          <div className="space-y-1.5 p-2 sm:p-4" role="grid" aria-label={`Semana de ${weekLabel(start)}`}>
            {/* days */}
            <div className={cols} role="row">
              <span role="columnheader" />
              {week.days.map((d) => (
                <span
                  key={d.iso}
                  role="columnheader"
                  className={`rounded-md py-1 text-center leading-tight ${d.isToday ? "bg-bar text-bar-ink" : d.future ? "text-ink-soft/60" : "text-ink-soft"}`}
                >
                  <span className="block text-[0.65rem] font-bold tracking-wide uppercase">{d.weekday}</span>
                  <span className="block text-sm font-semibold">{d.day}</span>
                </span>
              ))}
            </div>

            {/* habits */}
            {week.rows.map((row, i) => (
              <div key={row.id} className={cols} role="row">
                <span role="rowheader" className="flex min-w-0 flex-col justify-center pr-1">
                  <span className="truncate font-marker text-base leading-tight sm:text-lg" title={row.name}>
                    <span className="mr-1 font-sans text-xs font-bold text-ink-soft">{i + 1}.</span>
                    {row.name}
                  </span>
                  <span className="text-xs text-ink-soft">
                    {row.done}/{row.possible}
                    {row.possible > 0 && ` · ${percent(row.done / row.possible)}`}
                  </span>
                </span>
                {row.cells.map((c) => (
                  <Cell key={c.iso} cell={c} habitId={row.id} habitName={row.name} />
                ))}
              </div>
            ))}

            {/* per day */}
            <div className={`${cols} border-t border-grid/20 pt-1.5`} role="row">
              <span role="rowheader" className="self-center text-xs font-semibold text-ink-soft">
                Feitos no dia
              </span>
              {week.days.map((d) => (
                <span
                  key={d.iso}
                  role="gridcell"
                  className={`text-center text-xs font-semibold ${
                    d.possible && d.done === d.possible ? "text-done" : "text-ink-soft"
                  }`}
                >
                  {d.possible ? `${d.done}/${d.possible}` : "·"}
                </span>
              ))}
            </div>
          </div>
        </Card>
      )}

      <p className="mt-4 text-center text-xs text-ink-soft">
        Toque numa casa para marcar <span className="text-done">✓ feito</span> ou <span className="text-fail">✗ falhou</span>. Dias
        futuros ficam bloqueados.
      </p>
    </main>
  );
}

function Cell({ cell, habitId, habitName }: { cell: WeekCell; habitId: string; habitName: string }) {
  if (!cell.available) {
    return <span role="gridcell" aria-label={`${habitName} não existia neste dia`} className="rounded-lg" />;
  }
  const look = CELL[cell.mark ?? "none"];
  return (
    <button
      type="button"
      role="gridcell"
      disabled={cell.future}
      aria-label={`${habitName}, dia ${cell.day}: ${look.label}`}
      onClick={() => dispatch({ type: "cycleMark", key: cell.key, habitId, day: cell.day })}
      className={`grid aspect-square min-h-8 place-items-center rounded-md border-2 text-base font-bold sm:rounded-lg sm:text-lg transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 ${look.cls}`}
    >
      {look.text}
    </button>
  );
}
