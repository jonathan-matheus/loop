"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Page width, leaving room for the menu: a sidebar on wide screens, the bottom bar on phones. */
export default function AppFrame({ children }: { children: ReactNode }) {
  const menu = usePathname() !== "/login";
  return (
    <div className={menu ? "lg:pl-60" : ""}>
      <div className="mx-auto w-full max-w-5xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28 sm:px-6 lg:px-8 lg:pt-12 lg:pb-16">
        {children}
      </div>
    </div>
  );
}
