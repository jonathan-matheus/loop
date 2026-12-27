"use client";

import { useEffect, useState } from "react";
import { dispatch } from "@/lib/store";
import { LIMITS } from "@/lib/validation";
import { MAX_GOALS, type GoalStatus, type MonthData } from "@/lib/types";
import { Card, Icon, MarkCircle } from "./ui";

const GOAL_LABEL: Record<GoalStatus, string> = {
  none: "sem resultado",
  done: "cumprida",
  fail: "não cumprida",
};

/** "Observações": the month's results, free text. */
export function Notes({ monthKey, month }: { monthKey: string; month: MonthData }) {
  return (
    <Card>
      <h2 className="section-title">Observações</h2>
      <textarea
        value={month.notes}
        maxLength={LIMITS.notes}
        onChange={(e) => dispatch({ type: "setNotes", key: monthKey, notes: e.target.value })}
        placeholder={"Resultados do mês…\nEx.: emagreci 3 kg, terminei o curso de HTML"}
        rows={4}
        className="block w-full resize-y bg-surface px-4 pt-1 pb-4 text-sm leading-relaxed outline-none placeholder:text-ink-soft"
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
      <h2 className="section-title">Metas chave</h2>
      {goals.length > 0 && (
        <ol className="divide-y divide-grid/20">
          {goals.map((g, i) => {
            const label = GOAL_LABEL[g.status];
            const asking = confirming === i;
            return (
              <li key={i} className="flex items-center gap-1 px-2 py-1">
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
                  className="order-2 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-2 text-sm outline-none placeholder:text-ink-soft focus:border-grid/50"
                />
                <button
                  type="button"
                  onClick={() => dispatch({ type: "cycleGoal", key: monthKey, index: i })}
                  disabled={!g.text.trim() && g.status === "none"}
                  title={g.text.trim() ? "Toque para mudar: — sem resultado, ✓ cumprida, ✗ não cumprida" : "Escreva a meta primeiro"}
                  aria-label={`Meta ${i + 1}${g.text ? ` (${g.text})` : ""}: ${label}. Toque para mudar.`}
                  className="order-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-future disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <MarkCircle status={g.status} className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={asking ? `Confirmar: remover a meta ${i + 1}` : `Remover a meta ${i + 1}`}
                  title={asking ? "Toque de novo para remover" : "Remover meta"}
                  className={
                    asking
                      ? "order-3 h-10 shrink-0 rounded-md bg-fail px-2 text-xs font-bold text-mark-ink"
                      : "order-3 grid size-8 shrink-0 place-items-center rounded-md text-lg text-ink-soft hover:bg-fail/15 hover:text-fail"
                  }
                >
                  {asking ? "Remover?" : <Icon name="x" className="size-4" />}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <p className="text-xs text-ink-soft">
          {goals.length === 0
            ? "Nenhuma meta neste mês ainda."
            : `${done} de ${goals.length} ${goals.length === 1 ? "meta cumprida" : "metas cumpridas"}`}
        </p>
        {goals.length < MAX_GOALS ? (
          <button
            type="button"
            onClick={add}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-soft"
          >
            <Icon name="plus" className="size-4" />
            Adicionar meta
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
    <figure className="rounded-xl bg-accent-soft p-4">
      <figcaption className="text-sm font-semibold">Disciplina</figcaption>
      <blockquote className="mt-1 text-sm">“{motto}”</blockquote>
    </figure>
  );
}
