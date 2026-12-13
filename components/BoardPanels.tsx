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

/**
 * "Metas chave": the month's five main goals. Each row is a text field to write
 * the goal and a button for the result (—, ✓ or ✗; tap to change). Month only.
 */
export function KeyGoals({ monthKey, month }: { monthKey: string; month: MonthData }) {
  const filled = month.keyGoals.filter((g) => g.text.trim()).length;
  return (
    <Card>
      <h2 className="board-bar">Metas chave</h2>
      <ol className="divide-y divide-grid/25">
        {month.keyGoals.map((g, i) => {
          const look = GOAL_LOOK[g.status];
          return (
            <li key={i} className="flex items-center gap-2 px-3 py-1.5">
              <span className="w-4 shrink-0 text-xs font-bold text-ink-soft">{i + 1}.</span>
              <input
                value={g.text}
                maxLength={LIMITS.goalText}
                onChange={(e) => dispatch({ type: "setGoalText", key: monthKey, index: i, text: e.target.value })}
                placeholder="Escreva uma meta do mês…"
                aria-label={`Texto da meta ${i + 1}`}
                className="min-w-0 flex-1 rounded-md border border-grid/40 bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-ink-soft/60 focus:border-done"
              />
              <button
                type="button"
                onClick={() => dispatch({ type: "cycleGoal", key: monthKey, index: i })}
                disabled={!g.text.trim() && g.status === "none"}
                title={g.text.trim() ? "Toque para mudar: — sem resultado, ✓ cumprida, ✗ não cumprida" : "Escreva a meta primeiro"}
                aria-label={`Meta ${i + 1}${g.text ? ` (${g.text})` : ""}: ${look.label}. Toque para mudar.`}
                className={`grid size-10 shrink-0 place-items-center rounded-md border border-grid/40 font-marker text-2xl hover:bg-future/60 disabled:opacity-30 disabled:hover:bg-transparent ${look.cls}`}
              >
                {look.text}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="px-3 pb-2 text-xs text-ink-soft">
        {filled === 0
          ? "Escreva até 5 metas para o mês. No fim do mês, marque ✓ cumprida ou ✗ não cumprida."
          : `${filled} de 5 metas escritas · toque no quadradinho para marcar ✓ ou ✗.`}
      </p>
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
