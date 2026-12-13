"use client";

import type { MouseEvent } from "react";
import {
  WHEEL,
  cellPath,
  dayLabelPosition,
  dayWedgePath,
  habitLabelPosition,
} from "@/lib/geometry";
import type { WheelModel, WheelSlice } from "@/lib/wheel";

type Props = {
  wheel: WheelModel;
  onCell?: (habitId: string, slice: WheelSlice) => void;
  onDay?: (slice: WheelSlice) => void;
};

const FILL = { done: "var(--done)", fail: "var(--fail)" } as const;

export function shortName(name: string, max = 20) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/**
 * The habit wheel: one ring per habit (habit 1 outside), one slice per day,
 * 270° clockwise from 12 o'clock. Draws a month (28–31 slices) or a week (7)
 * from the same WheelModel (lib/wheel.ts).
 */
export default function HabitWheel({ wheel, onCell, onDay }: Props) {
  const { rings, slices, center } = wheel;
  const n = slices.length;
  const ringCount = Math.max(rings.length, 1);
  const ringWidth = (WHEEL.rOuter - WHEEL.rInner) / ringCount;
  const labelSize = Math.min(ringWidth * 0.78, 15);
  const week = n <= 7;

  function handleClick(e: MouseEvent<SVGSVGElement>) {
    const target = (e.target as Element).closest<SVGElement>("[data-slice]");
    if (!target) return;
    const slice = slices[Number(target.dataset.slice)];
    if (!slice || slice.locked) return;
    const habitId = target.dataset.habit;
    if (habitId && onCell) onCell(habitId, slice);
    else onDay?.(slice);
  }

  return (
    <svg
      viewBox={`0 0 ${WHEEL.size} ${WHEEL.size}`}
      className="h-auto w-full touch-manipulation select-none"
      role="img"
      aria-label={wheel.ariaLabel}
      onClick={handleClick}
    >
      {/* cells: one ring per habit, one slice per day */}
      <g stroke="var(--grid)" strokeWidth={0.6} strokeOpacity={0.55}>
        {rings.map((habit, ring) =>
          slices.map((s, i) => {
            const exists = habit.id in s.marks;
            const mark = s.marks[habit.id];
            const clickable = exists && !s.locked;
            return (
              <path
                key={`${habit.id}-${s.iso}`}
                d={cellPath(ring, ringCount, i + 1, n)}
                data-habit={exists ? habit.id : undefined}
                data-slice={i}
                fill={mark ? FILL[mark] : s.locked || !exists ? "var(--future)" : "var(--surface)"}
                className={clickable ? "cursor-pointer" : ""}
              >
                <title>
                  {exists
                    ? `${habit.name} · dia ${s.day}${mark === "done" ? " · feito" : mark === "fail" ? " · falhou" : ""}`
                    : `${habit.name} ainda não existia no dia ${s.day}`}
                </title>
              </path>
            );
          }),
        )}
        {rings.length === 0 && <path d={dayWedgePath(1, 1)} fill="var(--future)" />}
      </g>

      {/* today's slice outlined */}
      {slices.map(
        (s, i) =>
          s.isToday && (
            <path key="today" d={dayWedgePath(i + 1, n)} fill="none" stroke="var(--ink)" strokeWidth={2.2} pointerEvents="none" />
          ),
      )}

      {/* day labels around the wheel (also tappable) */}
      {slices.map((s, i) => {
        const p = dayLabelPosition(i + 1, n);
        const color = s.locked ? "var(--ink-soft)" : "var(--ink)";
        return (
          <text
            key={s.iso}
            x={p.x}
            y={p.y}
            data-slice={i}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={s.isToday ? 12 : week ? 11 : 10}
            fontWeight={s.isToday ? 800 : 600}
            fill={color}
            className={s.locked ? "" : "cursor-pointer"}
          >
            {s.sublabel ? (
              <>
                <tspan x={p.x} dy={-6} fontSize={7} fontWeight={700} letterSpacing={0.6} fill="var(--ink-soft)">
                  {s.sublabel}
                </tspan>
                <tspan x={p.x} dy={11}>
                  {s.label}
                </tspan>
              </>
            ) : (
              s.label
            )}
          </text>
        );
      })}

      {/* habit names in the free top-left quadrant */}
      {rings.map((habit, ring) => {
        const p = habitLabelPosition(ring, ringCount);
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

      {/* period in the middle */}
      <g pointerEvents="none" textAnchor="middle" fill="var(--ink)">
        <text x={WHEEL.cx} y={WHEEL.cy - 22} fontSize={8} fontWeight={700} letterSpacing={1.5} fill="var(--ink-soft)">
          {center.title}
        </text>
        <text
          x={WHEEL.cx}
          y={WHEEL.cy}
          fontSize={center.line1.length > 10 ? 12 : center.line1.length > 7 ? 14 : 17}
          style={{ fontFamily: "var(--font-marker)" }}
          dominantBaseline="central"
        >
          {center.line1}
        </text>
        <text x={WHEEL.cx} y={WHEEL.cy + 22} fontSize={16} style={{ fontFamily: "var(--font-marker)" }} dominantBaseline="central">
          {center.line2}
        </text>
      </g>
    </svg>
  );
}
