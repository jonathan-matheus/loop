"use client";

import { useEffect } from "react";
import { isoDate } from "@/lib/dates";
import { isExpected } from "@/lib/model";
import { dispatch } from "@/lib/store";
import type { Habit, Mark, MonthData } from "@/lib/types";
import MarkToggle from "./MarkToggle";

/** Bottom sheet to mark every habit of one day (the wheel cells are small on a phone). */
export default function DaySheet({
  monthKey,
  month,
  day,
  isToday,
  title,
  onClose,
}: {
  monthKey: string;
  month: MonthData;
  day: number;
  isToday: boolean;
  title: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Unselecting a mark on a day that is over means ✗: past days are never blank.
  const markToSave = (habit: Habit, mark: Mark | null) =>
    mark ?? (!isToday && isExpected(habit, isoDate(monthKey, day), undefined) ? "fail" : null);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold first-letter:uppercase">{title}</h2>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Fechar
          </button>
        </div>
        <ul className="divide-y divide-grid/20">
          {month.habits.map((h, i) => (
            <li key={h.id} className="flex items-center justify-between gap-3 py-2">
              <span className="truncate font-medium">
                <span className="mr-1.5 text-sm font-normal text-ink-soft">{i + 1}.</span>
                {h.name}
              </span>
              <MarkToggle
                label={h.name}
                value={month.marks[h.id]?.[day]}
                onChange={(mark) => dispatch({ type: "setMark", key: monthKey, habitId: h.id, day, mark: markToSave(h, mark) })}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
