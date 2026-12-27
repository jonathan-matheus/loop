"use client";

import { usePathname } from "next/navigation";
import { useSyncState } from "@/lib/store";

/** Small badge at the top: saving, offline (read-only) or the last error. */
export default function SyncStatus() {
  const pathname = usePathname();
  const sync = useSyncState();
  if (pathname === "/login" || sync.status === "ready" || sync.status === "loading") return null;

  const text =
    sync.status === "saving"
      ? "Salvando…"
      : sync.status === "offline"
        ? "Sem conexão · só leitura"
        : sync.message;
  const tone = sync.status === "error" ? "bg-fail text-mark-ink" : "bg-ink text-paper";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-30 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold shadow ${tone}`}
    >
      {text}
    </div>
  );
}
