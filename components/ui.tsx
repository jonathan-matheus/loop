import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold tracking-[0.2em] text-ink-soft uppercase">Loop · planejamento mensal</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-ink-soft first-letter:uppercase">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Skeleton() {
  return (
    <div aria-busy="true" className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded bg-future" />
      <div className="aspect-square w-full max-w-md rounded-full bg-future" />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`overflow-hidden rounded-xl border border-grid/25 bg-surface ${className}`}>{children}</section>;
}
