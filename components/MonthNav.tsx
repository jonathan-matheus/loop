"use client";

import { addMonths, monthLabel } from "@/lib/dates";
import { setViewKey } from "@/lib/store";

export default function MonthNav({ monthKey, todayKey }: { monthKey: string; todayKey: string }) {
  const btn = "grid h-10 w-10 place-items-center rounded-lg border border-grid/25 bg-surface text-lg hover:bg-future";
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} aria-label="Mês anterior" onClick={() => setViewKey(addMonths(monthKey, -1))}>
        ‹
      </button>
      <span className="min-w-36 text-center font-semibold">{monthLabel(monthKey)}</span>
      <button type="button" className={btn} aria-label="Próximo mês" onClick={() => setViewKey(addMonths(monthKey, 1))}>
        ›
      </button>
      {monthKey !== todayKey && (
        <button type="button" className="ml-1 rounded-lg px-2 py-2 text-sm font-semibold text-done" onClick={() => setViewKey(todayKey)}>
          Hoje
        </button>
      )}
    </div>
  );
}
