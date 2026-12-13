"use client";

import Link from "next/link";
import { splitIsoDate, weekdayLabel } from "@/lib/dates";
import { resolveMonth } from "@/lib/model";
import { streak } from "@/lib/stats";
import { dispatch, setViewWeek, setWheelMode, useData, useToday } from "@/lib/store";
import { PageHeader, Skeleton } from "./ui";

const LOOK = {
  none: { badge: "—", cls: "border-grid/25 bg-surface", hint: "toque para marcar" },
  done: { badge: "✓", cls: "border-done bg-done text-white", hint: "feito" },
  fail: { badge: "✗", cls: "border-fail bg-fail text-white", hint: "falhou" },
} as const;

/** Daily use: one big button per habit, tap cycles — → ✓ → ✗ → —. */
export default function TodayScreen() {
  const data = useData();
  const todayIso = useToday();
  if (!data || !todayIso) return <Skeleton />;

  const { key, day } = splitIsoDate(todayIso);
  const month = resolveMonth(data, key);
  const done = month.habits.filter((h) => month.marks[h.id]?.[day] === "done").length;

  return (
    <main className="mx-auto max-w-md">
      <PageHeader
        title="Hoje"
        subtitle={weekdayLabel(todayIso)}
        right={
          month.habits.length > 0 && (
            <p className="text-right">
              <span className="text-3xl font-bold text-done">{done}</span>
              <span className="text-ink-soft">/{month.habits.length}</span>
            </p>
          )
        }
      />

      {month.habits.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-grid/30 p-6 text-center">
          <p className="mb-4 text-ink-soft">Nenhum hábito neste mês ainda. Escreva a lista, como no quadro.</p>
          <Link href="/ajustes" className="inline-block rounded-lg bg-done px-4 py-2.5 font-semibold text-white">
            Adicionar hábitos
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {month.habits.map((h, i) => {
            const mark = month.marks[h.id]?.[day] ?? "none";
            const look = LOOK[mark];
            const s = streak(data, h.id, todayIso);
            return (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "cycleMark", key, habitId: h.id, day })}
                  className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition active:scale-[0.98] ${look.cls}`}
                >
                  <span className="w-5 text-sm font-bold opacity-70">{i + 1}.</span>
                  <span className="flex-1">
                    <span className="block font-marker text-xl leading-tight">{h.name}</span>
                    <span className="text-xs opacity-80">
                      {look.hint}
                      {s > 1 && ` · ${s} dias seguidos`}
                    </span>
                  </span>
                  <span className="text-3xl font-bold" aria-hidden>
                    {look.badge}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 flex justify-center gap-6 text-sm">
        <Link
          href="/mes"
          onClick={() => {
            setViewWeek(null);
            setWheelMode("week");
          }}
          className="font-semibold text-done underline-offset-4 hover:underline"
        >
          Roda da semana →
        </Link>
        <Link
          href="/mes"
          onClick={() => setWheelMode("month")}
          className="font-semibold text-done underline-offset-4 hover:underline"
        >
          Roda do mês →
        </Link>
      </p>
    </main>
  );
}
