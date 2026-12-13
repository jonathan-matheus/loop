"use client";

import { useEffect, useState } from "react";
import { dispatch } from "@/lib/store";
import { LIMITS } from "@/lib/validation";
import { MAX_GOALS, type GoalStatus, type MonthData } from "@/lib/types";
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
 * "Metas chave": the month's goals, as many as wanted (up to MAX_GOALS). Each row
 * is the text, the result button (—, ✓, ✗) and a remove button; a goal that has
 * text asks "Remover?" first. Month only.
 */
export function KeyGoals({ monthKey, month }: { monthKey: string; month: MonthData }) {
  const goals = month.keyGoals;
  const [justAdded, setJustAdded] = useState(false);
  // "Remover?" is tied to the month, so it does not follow you to another one
  const [asked, setAsked] = useState<{ key: string; index: number } | null>(null);
  const confirming = asked?.key === monthKey ? asked.index : null;

  // the question goes away by itself
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => setAsked(null), 6000);
    return () => clearTimeout(t);
  }, [asked]);

  const add = () => {
    dispatch({ type: "addGoal", key: monthKey });
    setJustAdded(true);
  };
  const remove = (i: number) => {
    if (goals[i].text.trim() && confirming !== i) {
      setAsked({ key: monthKey, index: i });
      return;
    }
    setAsked(null);
    dispatch({ type: "removeGoal", key: monthKey, index: i });
  };
  const done = goals.filter((g) => g.status === "done").length;

  return (
    <Card>
      <h2 className="board-bar">Metas chave</h2>
      {goals.length > 0 && (
        <ol className="divide-y divide-grid/25">
          {goals.map((g, i) => {
            const look = GOAL_LOOK[g.status];
            const asking = confirming === i;
            return (
              <li key={i} className="flex items-center gap-1.5 px-3 py-1.5">
                <span className="w-5 shrink-0 text-xs font-bold text-ink-soft">{i + 1}.</span>
                <input
                  value={g.text}
                  maxLength={LIMITS.goalText}
                  autoFocus={justAdded && i === goals.length - 1}
                  onChange={(e) => dispatch({ type: "setGoalText", key: monthKey, index: i, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && g.text.trim() && i === goals.length - 1 && goals.length < MAX_GOALS) add();
                  }}
                  placeholder="Escreva a meta…"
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
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={asking ? `Confirmar: remover a meta ${i + 1}` : `Remover a meta ${i + 1}`}
                  title={asking ? "Toque de novo para remover" : "Remover meta"}
                  className={
                    asking
                      ? "h-10 shrink-0 rounded-md bg-fail px-2 text-xs font-bold text-white"
                      : "grid size-8 shrink-0 place-items-center rounded-md text-lg text-ink-soft hover:bg-fail/15 hover:text-fail"
                  }
                >
                  {asking ? "Remover?" : "×"}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <p className="text-xs text-ink-soft">
          {goals.length === 0
            ? "Nenhuma meta neste mês ainda."
            : `${done} de ${goals.length} ${goals.length === 1 ? "meta cumprida" : "metas cumpridas"}`}
        </p>
        {goals.length < MAX_GOALS ? (
          <button
            type="button"
            onClick={add}
            className="shrink-0 rounded-md border border-grid/40 px-3 py-1.5 text-sm font-semibold text-done hover:bg-future/60"
          >
            + Adicionar meta
          </button>
        ) : (
          <p className="text-xs text-ink-soft">Limite de {MAX_GOALS} metas.</p>
        )}
      </div>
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
