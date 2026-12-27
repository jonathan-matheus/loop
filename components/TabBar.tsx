"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./ui";

const TABS = [
  { href: "/", label: "Hoje", icon: "M5 12l4 4L19 6" },
  { href: "/mes", label: "Mês", icon: "M12 3a9 9 0 1 0 9 9h-9z M12 3v9" },
  { href: "/historico", label: "Histórico", icon: "M4 19h16 M7 16V10 M12 16V6 M17 16v-4" },
  { href: "/ajustes", label: "Ajustes", icon: "M4 7h10 M18 7h2 M4 17h4 M12 17h8 M14 5v4 M8 15v4" },
];

/** Bottom bar on phones, sidebar on wide screens. */
export default function TabBar() {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return (
    <nav
      aria-label="Seções"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-grid/20 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:inset-y-0 lg:right-auto lg:w-60 lg:border-t-0 lg:border-r lg:bg-side lg:p-3 lg:backdrop-blur-none"
    >
      <div className="hidden px-2 pt-3 pb-6 lg:block">
        <Logo />
      </div>
      <ul className="mx-auto flex max-w-md lg:flex-col lg:gap-0.5">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1 lg:flex-none">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium lg:flex-row lg:gap-3 lg:rounded-lg lg:px-2.5 lg:py-2 lg:text-sm ${
                  active ? "text-accent lg:bg-accent-soft" : "text-ink-soft hover:text-ink lg:text-ink lg:hover:bg-future"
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
