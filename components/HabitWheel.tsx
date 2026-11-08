"use client";

import type { MouseEvent } from "react";
import { daysInMonth, monthName, parseMonthKey } from "@/lib/dates";
import {
  WHEEL,
  cellPath,
  dayLabelPosition,
  dayWedgePath,
  habitLabelPosition,
} from "@/lib/geometry";
import type { MonthData } from "@/lib/types";

type Props = {
  monthKey: string;
  month: MonthData;
  /** Days that can be marked (past + today). Later days are locked. */
  elapsed: number;
  /** Today's day number when this is the current month, otherwise 0. */
  today: number;
  onCell?: (habitId: string, day: number) => void;
  onDay?: (day: number) => void;
};

const FILL = { done: "var(--done)", fail: "var(--fail)" } as const;

export function shortName(name: string, max = 20) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

export default function HabitWheel({ monthKey, month, elapsed, today, onCell, onDay }: Props) {
  const days = daysInMonth(monthKey);
  const rings = Math.max(month.habits.length, 1);
  const ringWidth = (WHEEL.rOuter - WHEEL.rInner) / rings;
  const labelSize = Math.min(ringWidth * 0.78, 15);
  const dayList = Array.from({ length: days }, (_, i) => i + 1);

  function handleClick(e: MouseEvent<SVGSVGElement>) {
    const target = (e.target as Element).closest<SVGElement>("[data-day]");
    if (!target) return;
    const day = Number(target.dataset.day);
    if (day > elapsed) return;
    const habitId = target.dataset.habit;
    if (habitId && onCell) onCell(habitId, day);
    else onDay?.(day);
  }

  return (
    <svg
      viewBox={`0 0 ${WHEEL.size} ${WHEEL.size}`}
      className="h-auto w-full touch-manipulation select-none"
      role="img"
      aria-label={`Roda de hábitos de ${monthName(monthKey)}`}
      onClick={handleClick}
    >
      {/* cells: one ring per habit, one slice per day */}
      <g stroke="var(--grid)" strokeWidth={0.6} strokeOpacity={0.55}>
        {month.habits.map((habit, ring) =>
          dayList.map((day) => {
            const mark = month.marks[habit.id]?.[day];
            const locked = day > elapsed;
            return (
              <path
                key={`${habit.id}-${day}`}
                d={cellPath(ring, rings, day, days)}
                data-habit={habit.id}
                data-day={day}
                fill={mark ? FILL[mark] : locked ? "var(--future)" : "var(--surface)"}
                className={locked ? "" : "cursor-pointer"}
              >
                <title>{`${habit.name} · dia ${day}${mark === "done" ? " · feito" : mark === "fail" ? " · falhou" : ""}`}</title>
              </path>
            );
          }),
        )}
        {month.habits.length === 0 && (
          <path d={dayWedgePath(1, 1)} fill="var(--future)" />
        )}
      </g>

      {/* today's slice outlined */}
      {today > 0 && (
        <path d={dayWedgePath(today, days)} fill="none" stroke="var(--ink)" strokeWidth={2.2} pointerEvents="none" />
      )}

      {/* day numbers around the wheel (also tappable) */}
      {dayList.map((day) => {
        const p = dayLabelPosition(day, days);
        return (
          <text
            key={day}
            x={p.x}
            y={p.y}
            data-day={day}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={day === today ? 12 : 10}
            fontWeight={day === today ? 800 : 600}
            fill={day > elapsed ? "var(--ink-soft)" : "var(--ink)"}
            className={day > elapsed ? "" : "cursor-pointer"}
          >
            {day}
          </text>
        );
      })}

      {/* habit names in the free top-left quadrant */}
      {month.habits.map((habit, ring) => {
        const p = habitLabelPosition(ring, rings);
        return (
          <text
            key={habit.id}
            x={p.x}
            y={p.y}
            textAnchor="end"
            dominantBaseline="central"
            fontSize={labelSize}
            fill="var(--ink)"
            style={{ fontFamily: "var(--font-marker)" }}
            pointerEvents="none"
          >
            <tspan fill="var(--ink-soft)" fontFamily="var(--font-geist-sans)" fontWeight={700} fontSize={labelSize * 0.8}>
              {ring + 1}.{" "}
            </tspan>
            {shortName(habit.name).toUpperCase()}
          </text>
        );
      })}

      {/* month and year in the middle */}
      <g pointerEvents="none" textAnchor="middle" fill="var(--ink)">
        <text x={WHEEL.cx} y={WHEEL.cy - 22} fontSize={8} fontWeight={700} letterSpacing={1.5} fill="var(--ink-soft)">
          MÊS/ANO
        </text>
        <text x={WHEEL.cx} y={WHEEL.cy} fontSize={monthName(monthKey).length > 7 ? 14 : 17} style={{ fontFamily: "var(--font-marker)" }} dominantBaseline="central">
          {monthName(monthKey).toUpperCase()}
        </text>
        <text x={WHEEL.cx} y={WHEEL.cy + 22} fontSize={16} style={{ fontFamily: "var(--font-marker)" }} dominantBaseline="central">
          {parseMonthKey(monthKey).year}
        </text>
      </g>

    </svg>
  );
}
