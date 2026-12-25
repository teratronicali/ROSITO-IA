"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { BOTTOM_TABS } from "@/components/layout/nav";
import { useQuickAdd } from "@/components/providers/QuickAddProvider";
import { cn } from "@/lib/utils";

/** Pantallas que ya traen su propio botón de agregar visible: ahí el FAB sobra (queda solo uno). */
const SIN_FAB = ["/mercado", "/finanzas", "/calendario", "/nina"];

export function BottomTabBar() {
  const pathname = usePathname();
  const { openQuick } = useQuickAdd();
  const showFab = !SIN_FAB.some((p) => pathname.startsWith(p));

  return (
    <>
      {showFab ? (
        <button
          type="button"
          onClick={openQuick}
          aria-label="Agregar rápido"
          className="press fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30 inline-flex size-[54px] items-center justify-center rounded-full border-0 bg-[image:var(--brand-red-gradient)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.28),0_10px_22px_-8px_rgba(230,57,70,.62)] md:hidden"
        >
          <Plus size={24} strokeWidth={2.8} aria-hidden="true" />
        </button>
      ) : null}

      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-solid px-1.5 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+8px)] md:hidden"
      >
        {BOTTOM_TABS.map(({ label, icon: Icon, href, matches }) => {
          const on = matches.some((m) => pathname === m || pathname.startsWith(`${m}/`));
          return (
            <Link
              key={label}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "press flex min-h-14 flex-col items-center justify-center gap-[3px] text-[11.5px] font-bold no-underline",
                on ? "text-blue-text" : "text-ink-3",
              )}
            >
              <span className={cn("rounded-full px-[15px] py-1", on ? "bg-blue-soft" : "bg-transparent")}>
                <Icon size={21} aria-hidden="true" />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
