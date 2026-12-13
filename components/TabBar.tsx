"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Hoje", icon: "M5 12l4 4L19 6" },
  { href: "/semana", label: "Semana", icon: "M4 6h16v14H4z M4 10h16 M8 4v4 M16 4v4 M8 14h.01 M12 14h.01 M16 14h.01" },
  { href: "/mes", label: "Mês", icon: "M12 3a9 9 0 1 0 9 9h-9z M12 3v9" },
  { href: "/historico", label: "Histórico", icon: "M4 19h16 M7 16V10 M12 16V6 M17 16v-4" },
  { href: "/ajustes", label: "Ajustes", icon: "M4 7h10 M18 7h2 M4 17h4 M12 17h8 M14 5v4 M8 15v4" },
];

export default function TabBar() {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return (
    <nav
      aria-label="Seções"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-grid/20 bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${
                  active ? "text-done" : "text-ink-soft"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={t.icon} />
                </svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
