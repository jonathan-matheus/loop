"use client";

import type { Mark } from "@/lib/types";
import { Icon } from "./ui";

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
  const options: { mark: Mark | null; icon: "check" | "x"; on: string }[] = [
    { mark: "done", icon: "check", on: "bg-done text-mark-ink border-done" },
    { mark: "fail", icon: "x", on: "bg-fail text-mark-ink border-fail" },
  ];
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {options.map((o) => {
        const active = value === o.mark;
        return (
          <button
            key={o.icon}
            type="button"
            aria-pressed={active}
            aria-label={`${label}: ${o.mark === "done" ? "feito" : "falhou"}`}
            onClick={() => onChange(active ? null : o.mark)}
            className={`grid size-11 place-items-center rounded-full border-2 transition-colors ${
              active ? o.on : "border-grid/30 text-ink-soft hover:border-grid/60"
            }`}
          >
            <Icon name={o.icon} strokeWidth={2.5} />
          </button>
        );
      })}
    </div>
  );
}
