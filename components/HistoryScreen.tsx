"use client";

import { useRouter } from "next/navigation";
import { monthLabel, splitIsoDate } from "@/lib/dates";
import { resolveMonth } from "@/lib/model";
import { monthStats, percent } from "@/lib/stats";
import { setViewKey, useData, useToday } from "@/lib/store";
import { PageHeader, Skeleton } from "./ui";

export default function HistoryScreen() {
  const data = useData();
  const todayIso = useToday();
  const router = useRouter();
  if (!data || !todayIso) return <Skeleton />;

  const todayKey = splitIsoDate(todayIso).key;
  const keys = Array.from(new Set([todayKey, ...Object.keys(data.months)]))
    .filter((k) => k <= todayKey)
    .sort()
    .reverse();

  return (
    <main className="mx-auto max-w-2xl">
      <PageHeader title="Histórico" subtitle="Cumprimento = dias feitos ÷ dias já passados" />
      <ul className="space-y-4">
        {keys.map((key) => {
          const month = resolveMonth(data, key);
          const s = monthStats(data, month, key, todayIso);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => {
                  setViewKey(key);
                  router.push("/mes");
                }}
                className="w-full rounded-xl border border-grid/25 bg-surface p-5 text-left shadow-[0_1px_3px_rgb(37_34_30/0.05)] transition hover:border-grid/60"
              >
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-base font-semibold">{monthLabel(key)}</h2>
                  <span className="text-xl font-bold tabular-nums">{percent(s.rate)}</span>
                </div>
                {s.habits.length === 0 ? (
                  <p className="text-sm text-ink-soft">Sem hábitos.</p>
                ) : (
                  <ul className="space-y-3 sm:space-y-2">
                    {s.habits.map((h) => (
                      <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,9rem)_1fr_auto]">
                        <span className="truncate">{h.name}</span>
                        <span className="order-last col-span-2 h-1.5 sm:order-none sm:col-span-1 overflow-hidden rounded-full bg-future">
                          <span className="block h-full rounded-full bg-done" style={{ width: percent(h.rate) }} />
                        </span>
                        <span className="whitespace-nowrap text-right tabular-nums text-ink-soft sm:w-32">
                          {percent(h.rate)}
                          {key === todayKey && h.streak > 1 && <span className="text-done"> · {h.streak} seguidos</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
