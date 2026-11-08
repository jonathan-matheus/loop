"use client";

import { useEffect } from "react";
import { dispatch } from "@/lib/store";
import type { MonthData } from "@/lib/types";
import MarkToggle from "./MarkToggle";

/** Bottom sheet to mark every habit of one day (the wheel cells are small on a phone). */
export default function DaySheet({
  monthKey,
  month,
  day,
  title,
  onClose,
}: {
  monthKey: string;
  month: MonthData;
  day: number;
  title: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold first-letter:uppercase">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-future">
            Fechar
          </button>
        </div>
        <ul className="space-y-2">
          {month.habits.map((h, i) => (
            <li key={h.id} className="flex items-center justify-between gap-3">
              <span className="truncate">
                <span className="mr-1.5 text-sm font-bold text-ink-soft">{i + 1}.</span>
                {h.name}
              </span>
              <MarkToggle
                label={h.name}
                value={month.marks[h.id]?.[day]}
                onChange={(mark) => dispatch({ type: "setMark", key: monthKey, habitId: h.id, day, mark })}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
