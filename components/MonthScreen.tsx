"use client";

import { useCallback, useState } from "react";
import { elapsedDays, splitIsoDate, weekdayLabel, monthKey as mk, parseMonthKey } from "@/lib/dates";
import { exportMonthImage } from "@/lib/exportImage";
import { resolveMonth } from "@/lib/model";
import { monthStats, percent } from "@/lib/stats";
import { dispatch, useData, useToday, useViewKey } from "@/lib/store";
import { KeyGoals, Motto, Notes } from "./BoardPanels";
import DaySheet from "./DaySheet";
import HabitWheel from "./HabitWheel";
import MonthNav from "./MonthNav";
import { PageHeader, Skeleton } from "./ui";

export default function MonthScreen() {
  const data = useData();
  const todayIso = useToday();
  const key = useViewKey();
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const closeSheet = useCallback(() => setOpenDay(null), []);

  if (!data || !todayIso || !key) return <Skeleton />;

  const month = resolveMonth(data, key);
  const today = splitIsoDate(todayIso);
  const elapsed = elapsedDays(key, todayIso);
  const stats = monthStats(data, month, key, todayIso);

  // Mouse: click a cell to toggle it. Touch: cells are too small, open the day sheet.
  const onCell = (habitId: string, day: number) => {
    if (window.matchMedia("(pointer: fine)").matches) dispatch({ type: "cycleMark", key, habitId, day });
    else setOpenDay(day);
  };

  async function share() {
    setSharing(true);
    try {
      await exportMonthImage(data!, key!, todayIso);
    } finally {
      setSharing(false);
    }
  }

  const { year, month: m } = parseMonthKey(key);
  const dayIso = (d: number) => `${mk(year, m)}-${String(d).padStart(2, "0")}`;

  return (
    <main>
      <PageHeader
        title="Planejamento mensal"
        subtitle={elapsed ? `${percent(stats.rate)} cumprido · ${stats.done} de ${stats.possible} marcações` : "Mês ainda não começou"}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <MonthNav monthKey={key} todayKey={today.key} />
        <button
          type="button"
          onClick={share}
          disabled={sharing || month.habits.length === 0}
          className="rounded-lg bg-bar px-4 py-2.5 text-sm font-semibold text-bar-ink disabled:opacity-40"
        >
          {sharing ? "Gerando…" : "Exportar imagem"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Hábitos" className="rounded-2xl border border-grid/25 bg-surface p-2 sm:p-4">
          <HabitWheel
            monthKey={key}
            month={month}
            elapsed={elapsed}
            today={key === today.key ? today.day : 0}
            onCell={onCell}
            onDay={setOpenDay}
          />
          <p className="px-2 pb-1 text-center text-xs text-ink-soft">
            Toque num dia para marcar <span className="text-done">✓ feito</span> ou{" "}
            <span className="text-fail">✗ falhou</span>.
          </p>
        </section>

        <div className="space-y-5">
          <Notes monthKey={key} month={month} />
          <KeyGoals monthKey={key} month={month} />
          <Motto motto={data.motto} />
        </div>
      </div>

      {openDay !== null && month.habits.length > 0 && (
        <DaySheet monthKey={key} month={month} day={openDay} title={weekdayLabel(dayIso(openDay))} onClose={closeSheet} />
      )}
    </main>
  );
}
