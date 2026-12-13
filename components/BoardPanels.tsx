"use client";

import { dispatch } from "@/lib/store";
import { LIMITS } from "@/lib/validation";
import type { GoalStatus, MonthData } from "@/lib/types";
import { Card } from "./ui";

const GOAL_LOOK: Record<GoalStatus, { text: string; cls: string; label: string }> = {
  none: { text: "—", cls: "text-ink-soft", label: "sem resultado" },
  done: { text: "✓", cls: "text-done", label: "cumprida" },
  fail: { text: "✗", cls: "text-fail", label: "não cumprida" },
};

/** "Observações": the month's results, free text. */
export function Notes({ monthKey, month }: { monthKey: string; month: MonthData }) {
  return (
    <Card>
      <h2 className="board-bar">Observações</h2>
      <textarea
        value={month.notes}
        maxLength={LIMITS.notes}
        onChange={(e) => dispatch({ type: "setNotes", key: monthKey, notes: e.target.value })}
        placeholder={"Resultados do mês…\nEx.: emagreci 3 kg, terminei o curso de HTML"}
        rows={4}
        className="block w-full resize-y bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_2.2rem,color-mix(in_srgb,var(--grid)_25%,transparent)_2.2rem,color-mix(in_srgb,var(--grid)_25%,transparent)_calc(2.2rem+1px))] bg-surface px-3 py-1.5 font-marker text-xl leading-[2.2rem] text-done outline-none placeholder:font-sans placeholder:text-sm placeholder:text-ink-soft/70"
      />
    </Card>
  );
}

/** "Metas chave": five boxes, each one —, ✓ or ✗ (tap to change). */
export function KeyGoals({ monthKey, month }: { monthKey: string; month: MonthData }) {
  return (
    <Card>
      <h2 className="board-bar">Metas chave</h2>
      <ul className="grid grid-cols-5 divide-x divide-grid/25">
        {month.keyGoals.map((g, i) => {
          const look = GOAL_LOOK[g.status];
          return (
            <li key={i} className="flex flex-col">
              <button
                type="button"
                onClick={() => dispatch({ type: "cycleGoal", key: monthKey, index: i })}
                aria-label={`Meta ${i + 1}${g.text ? ` (${g.text})` : ""}: ${look.label}. Toque para mudar.`}
                className={`grid h-16 place-items-center font-marker text-4xl hover:bg-future/60 ${look.cls}`}
              >
                {look.text}
              </button>
              <input
                value={g.text}
                maxLength={LIMITS.goalText}
                onChange={(e) => dispatch({ type: "setGoalText", key: monthKey, index: i, text: e.target.value })}
                placeholder={`Meta ${i + 1}`}
                aria-label={`Texto da meta ${i + 1}`}
                className="w-full min-w-0 border-t border-grid/25 bg-transparent px-1.5 py-1.5 text-center text-xs outline-none placeholder:text-ink-soft/60"
              />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function Motto({ motto }: { motto: string }) {
  if (!motto.trim()) return null;
  return (
    <figure className="text-right">
      <figcaption className="text-sm font-extrabold tracking-wide uppercase">Disciplina:</figcaption>
      <blockquote className="text-sm text-ink-soft italic">“{motto}”</blockquote>
    </figure>
  );
}
