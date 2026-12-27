"use client";

import { addMonths, monthLabel } from "@/lib/dates";
import { setViewKey } from "@/lib/store";
import { PeriodNav } from "./ui";

export default function MonthNav({ monthKey, todayKey }: { monthKey: string; todayKey: string }) {
  return (
    <PeriodNav
      label={monthLabel(monthKey)}
      prevLabel="Mês anterior"
      nextLabel="Próximo mês"
      onPrev={() => setViewKey(addMonths(monthKey, -1))}
      onNext={() => setViewKey(addMonths(monthKey, 1))}
      onToday={monthKey !== todayKey ? () => setViewKey(todayKey) : undefined}
    />
  );
}
