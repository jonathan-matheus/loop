import type { ReactNode } from "react";
import { LOGO_RINGS, LOGO_STROKE } from "@/lib/iconSvg";

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-3">
      <div>
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft first-letter:uppercase">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Skeleton() {
  return (
    <div aria-busy="true" className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded-lg bg-future" />
      <div className="aspect-square w-full max-w-md rounded-full bg-future" />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-grid/25 bg-surface shadow-[0_1px_3px_rgb(37_34_30/0.05)] ${className}`}>
      {children}
    </section>
  );
}

const ICONS = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M7 7l10 10 M17 7L7 17",
  plus: "M12 5v14 M5 12h14",
  left: "M14.5 6l-6 6 6 6",
  right: "M9.5 6l6 6-6 6",
  up: "M12 19V5 M6 11l6-6 6 6",
  down: "M12 5v14 M6 13l6 6 6-6",
  repeat: "M4 11V9a3 3 0 0 1 3-3h12 M16 3l3 3-3 3 M20 13v2a3 3 0 0 1-3 3H5 M8 21l-3-3 3-3",
} as const;

export function Icon({ name, className = "size-5", strokeWidth = 2 }: { name: keyof typeof ICONS; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

const CIRCLE = {
  none: "border-grid text-transparent",
  done: "border-done bg-done text-mark-ink",
  fail: "border-fail bg-fail text-mark-ink",
} as const;

/** Round checkbox of the lists: empty, ✓ (green) or ✗ (red). */
export function MarkCircle({ status, className = "size-6" }: { status: keyof typeof CIRCLE; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full border-2 transition-colors ${CIRCLE[status]} ${className}`} aria-hidden>
      <Icon name={status === "fail" ? "x" : "check"} className="size-[70%]" strokeWidth={3} />
    </span>
  );
}

/** The Loop mark: an open 270° ring, like the wheel. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-xl font-bold tracking-tight text-accent">
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={LOGO_STROKE} strokeLinecap="round" aria-hidden>
        {LOGO_RINGS.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      Loop
    </span>
  );
}

/** ‹ label › with a "Hoje" shortcut, used for months and weeks. */
export function PeriodNav({
  label,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  onToday,
}: {
  label: string;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onToday?: () => void;
}) {
  const btn = "grid size-10 place-items-center rounded-lg text-ink-soft hover:bg-future hover:text-ink";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={btn} aria-label={prevLabel} onClick={onPrev}>
        <Icon name="left" />
      </button>
      <span className="min-w-36 text-center font-semibold">{label}</span>
      <button type="button" className={btn} aria-label={nextLabel} onClick={onNext}>
        <Icon name="right" />
      </button>
      {onToday && (
        <button type="button" className="rounded-lg px-2 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" onClick={onToday}>
          Hoje
        </button>
      )}
    </div>
  );
}

/** Segmented control ("Mês | Semana"). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-future p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
            value === o.value ? "bg-surface text-ink shadow-sm dark:bg-grid/40" : "text-ink-soft hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
