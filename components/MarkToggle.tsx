"use client";

import type { Mark } from "@/lib/types";

/** Three-state control used for a habit on a given day: —, ✓ feito, ✗ falhou. */
export default function MarkToggle({
  value,
  onChange,
  label,
}: {
  value: Mark | undefined;
  onChange: (mark: Mark | null) => void;
  label: string;
}) {
  const options: { mark: Mark | null; text: string; on: string }[] = [
    { mark: "done", text: "✓", on: "bg-done text-white border-done" },
    { mark: "fail", text: "✗", on: "bg-fail text-white border-fail" },
  ];
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {options.map((o) => {
        const active = value === o.mark;
        return (
          <button
            key={o.text}
            type="button"
            aria-pressed={active}
            aria-label={`${label}: ${o.mark === "done" ? "feito" : "falhou"}`}
            onClick={() => onChange(active ? null : o.mark)}
            className={`h-11 w-11 rounded-lg border-2 text-xl font-bold transition ${
              active ? o.on : "border-grid/30 text-ink-soft hover:border-grid/60"
            }`}
          >
            {o.text}
          </button>
        );
      })}
    </div>
  );
}
