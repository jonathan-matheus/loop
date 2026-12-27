"use client";

import { useCallback, useState } from "react";
import { splitIsoDate, weekdayLabel } from "@/lib/dates";
import { exportBoardImage } from "@/lib/exportImage";
import { resolveMonth } from "@/lib/model";
import { monthStats, percent } from "@/lib/stats";
import {
  dispatch,
  setViewKey,
  setViewWeek,
  setWheelMode,
  useData,
  useToday,
  useViewKey,
  useViewWeek,
  useWheelMode,
  type WheelMode,
} from "@/lib/store";
import { addDays, weekLabel, weekStart, weekView, type WeekView } from "@/lib/week";
import { monthWheel, weekWheel, type WheelSlice } from "@/lib/wheel";
import { KeyGoals, Motto, Notes } from "./BoardPanels";
import DaySheet from "./DaySheet";
import HabitWheel from "./HabitWheel";
import MonthNav from "./MonthNav";
import { Card, PageHeader, PeriodNav, Segmented, Skeleton } from "./ui";

/** The wheel screen: the same board for a month or a week, switched by "Mês | Semana". */
export default function MonthScreen() {
  const data = useData();
  const todayIso = useToday();
  const key = useViewKey();
  const mode = useWheelMode();
  const chosenWeek = useViewWeek();
  const [sheet, setSheet] = useState<WheelSlice | null>(null);
  const [sharing, setSharing] = useState(false);
  const closeSheet = useCallback(() => setSheet(null), []);

  if (!data || !todayIso || !key) return <Skeleton />;

  const today = splitIsoDate(todayIso);
  const thisWeek = weekStart(todayIso);
  const start = chosenWeek ?? thisWeek;
  const isWeek = mode === "week";

  const wheel = isWeek ? weekWheel(data, start, todayIso) : monthWheel(data, key, todayIso);
  const month = resolveMonth(data, key);
  const stats = monthStats(data, month, key, todayIso);
  const week = isWeek ? weekView(data, start, todayIso) : null;

  const subtitle = isWeek
    ? start > todayIso
      ? "Semana ainda não começou"
      : `${percent(week!.possible ? week!.done / week!.possible : 0)} cumprido · ${week!.done} de ${week!.possible} marcações`
    : stats.elapsed
      ? `${percent(stats.rate)} cumprido · ${stats.done} de ${stats.possible} marcações`
      : "Mês ainda não começou";

  /** Switching keeps you near the same dates: this month ↔ this week, or the month's first week. */
  function switchTo(next: WheelMode) {
    if (next === mode) return;
    if (next === "week") setViewWeek(key === today.key ? null : weekStart(`${key}-01`));
    else setViewKey(addDays(start, 3).slice(0, 7)); // the month that holds most of the week
    setWheelMode(next);
  }

  // Mouse: click a cell to toggle it. Touch: cells can be small, open the day sheet.
  const onCell = (habitId: string, s: WheelSlice) => {
    if (!window.matchMedia("(pointer: fine)").matches) return setSheet(s);
    if (s.isToday) return dispatch({ type: "cycleMark", key: s.key, habitId, day: s.day });
    // a day that is over is never blank: only ✓ ↔ ✗
    dispatch({ type: "setMark", key: s.key, habitId, day: s.day, mark: s.marks[habitId] === "done" ? "fail" : "done" });
  };

  async function share() {
    setSharing(true);
    try {
      await exportBoardImage(data!, isWeek ? { mode: "week", start } : { mode: "month", key: key! }, todayIso);
    } finally {
      setSharing(false);
    }
  }

  const sheetMonth = sheet ? resolveMonth(data, sheet.key) : null;

  return (
    <main>
      <PageHeader title={isWeek ? "Planejamento semanal" : "Planejamento mensal"} subtitle={subtitle} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* phones: toggle and export on one line, the period below; wide: all on one line */}
        <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <Segmented
            label="Período da roda"
            value={mode}
            options={[
              { value: "month", label: "Mês" },
              { value: "week", label: "Semana" },
            ]}
            onChange={switchTo}
          />
          <div className="order-last flex w-full justify-center sm:order-none sm:w-auto">
            {isWeek ? (
              <WeekNav start={start} thisWeek={thisWeek} />
            ) : (
              <MonthNav monthKey={key} todayKey={today.key} />
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={share}
          disabled={sharing || wheel.rings.length === 0}
          className="btn btn-primary"
        >
          {sharing ? "Gerando…" : "Exportar imagem"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Hábitos" className="self-start rounded-xl border border-grid/25 bg-surface p-2 shadow-[0_1px_3px_rgb(37_34_30/0.05)] sm:p-4">
          <HabitWheel wheel={wheel} onCell={onCell} onDay={setSheet} />
          <p className="px-2 pb-1 text-center text-xs text-ink-soft">
            Toque num dia para marcar <span className="text-done">✓ feito</span> ou{" "}
            <span className="text-fail">✗ falhou</span>.
          </p>
        </section>

        <div className="space-y-5">
          {isWeek ? (
            <WeekSummary week={week!} />
          ) : (
            <>
              <Notes monthKey={key} month={month} />
              <KeyGoals monthKey={key} month={month} />
            </>
          )}
          <Motto motto={data.motto} />
        </div>
      </div>

      {sheet && sheetMonth && sheetMonth.habits.length > 0 && (
        <DaySheet monthKey={sheet.key} month={sheetMonth} day={sheet.day} isToday={sheet.isToday} title={weekdayLabel(sheet.iso)} onClose={closeSheet} />
      )}
    </main>
  );
}

function WeekNav({ start, thisWeek }: { start: string; thisWeek: string }) {
  return (
    <PeriodNav
      label={weekLabel(start)}
      prevLabel="Semana anterior"
      nextLabel="Próxima semana"
      onPrev={() => setViewWeek(addDays(start, -7))}
      onNext={() => setViewWeek(addDays(start, 7))}
      onToday={start !== thisWeek ? () => setViewWeek(null) : undefined}
    />
  );
}

/** Right column in the week wheel: how each habit went this week. */
function WeekSummary({ week }: { week: WeekView }) {
  const full = week.days.filter((d) => d.possible > 0 && d.done === d.possible).length;
  return (
    <Card>
      <h2 className="section-title">Resumo da semana</h2>
      {week.rows.length === 0 ? (
        <p className="p-4 text-sm text-ink-soft">Nenhum hábito nesta semana.</p>
      ) : (
        <ul className="divide-y divide-grid/15">
          {week.rows.map((r, i) => {
            const rate = r.possible ? r.done / r.possible : 0;
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-4 text-xs text-ink-soft">{i + 1}.</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{r.name}</span>
                <span className="text-xs text-ink-soft">
                  {r.done}/{r.possible}
                </span>
                <span className={`w-11 text-right text-sm font-bold ${r.possible && rate >= 0.8 ? "text-done" : ""}`}>
                  {r.possible ? percent(rate) : "—"}
                </span>
              </li>
            );
          })}
          <li className="px-4 py-2.5 text-xs text-ink-soft">
            Dias completos: <strong className="text-ink">{full}</strong> de {week.days.filter((d) => d.possible > 0).length}
          </li>
        </ul>
      )}
    </Card>
  );
}
