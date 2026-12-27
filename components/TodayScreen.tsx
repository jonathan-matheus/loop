"use client";

import Link from "next/link";
import { splitIsoDate, weekdayLabel } from "@/lib/dates";
import { resolveMonth } from "@/lib/model";
import { streak } from "@/lib/stats";
import { dispatch, setViewWeek, setWheelMode, useData, useToday } from "@/lib/store";
import { MAX_HABITS } from "@/lib/types";
import { Icon, MarkCircle, PageHeader, Skeleton } from "./ui";

const LOOK = {
  none: { name: "", hint: "text-ink-soft", text: "toque para marcar" },
  done: { name: "text-ink-soft line-through decoration-grid", hint: "text-done", text: "feito" },
  fail: { name: "text-ink-soft", hint: "text-fail", text: "falhou" },
} as const;

/** Daily use: a task list, the whole row is the button. Tap cycles — → ✓ → ✗ → —. */
export default function TodayScreen() {
  const data = useData();
  const todayIso = useToday();
  if (!data || !todayIso) return <Skeleton />;

  const { key, day } = splitIsoDate(todayIso);
  const month = resolveMonth(data, key);
  const done = month.habits.filter((h) => month.marks[h.id]?.[day] === "done").length;

  return (
    <main className="mx-auto max-w-2xl">
      <PageHeader
        title="Hoje"
        subtitle={weekdayLabel(todayIso)}
        right={
          month.habits.length > 0 && (
            <p className="text-sm text-ink-soft tabular-nums">
              <strong className="text-xl font-bold text-ink">{done}</strong> de {month.habits.length}
            </p>
          )
        }
      />

      {month.habits.length > 0 && (
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-future" aria-hidden>
          <div className="h-full rounded-full bg-done transition-[width] duration-300" style={{ width: `${(done / month.habits.length) * 100}%` }} />
        </div>
      )}

      {month.habits.length === 0 ? (
        <div className="rounded-xl bg-accent-soft p-8 text-center">
          <p className="mb-4">Nenhum hábito neste mês ainda. Comece pela sua lista.</p>
          <Link href="/ajustes" className="btn btn-primary">
            Adicionar hábitos
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-grid/20 border-b border-grid/20">
          {month.habits.map((h) => {
            const mark = month.marks[h.id]?.[day] ?? "none";
            const look = LOOK[mark];
            const s = streak(data, h.id, todayIso);
            return (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "cycleMark", key, habitId: h.id, day })}
                  className="flex w-full items-center gap-3.5 rounded-lg px-2 py-3.5 text-left transition-colors hover:bg-future/60 active:bg-future"
                >
                  <MarkCircle status={mark} />
                  <span className="min-w-0 flex-1">
                    <span className={`block leading-snug font-medium break-words ${look.name}`}>{h.name}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-soft">
                      <span className={look.hint}>{look.text}</span>
                      {s > 1 && (
                        <span className="inline-flex items-center gap-1">
                          <Icon name="repeat" className="size-3.5" />
                          {s} dias seguidos
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {month.habits.length > 0 && month.habits.length < MAX_HABITS && (
        <Link href="/ajustes" className="group flex items-center gap-3.5 rounded-lg px-2 py-3 text-sm text-ink-soft hover:text-accent">
          <span className="grid size-6 place-items-center rounded-full text-accent group-hover:bg-accent group-hover:text-accent-ink">
            <Icon name="plus" className="size-4.5" />
          </span>
          Adicionar hábito
        </Link>
      )}

      <p className="mt-6 flex gap-6 px-2 text-sm">
        <Link
          href="/mes"
          onClick={() => {
            setViewWeek(null);
            setWheelMode("week");
          }}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          Roda da semana
        </Link>
        <Link
          href="/mes"
          onClick={() => setWheelMode("month")}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          Roda do mês
        </Link>
      </p>
    </main>
  );
}
