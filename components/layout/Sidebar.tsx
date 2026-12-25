"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SIDEBAR_GROUPS } from "@/components/layout/nav";
import { cn } from "@/lib/utils";

/** Tablet: 96 px, icono + nombre corto. Escritorio (≥1280): 240 px expandida. */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Navegación principal"
      className="glass-bar sticky top-[var(--header-h)] hidden h-[calc(100dvh-var(--header-h))] w-24 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line px-[9px] py-3.5 noscroll md:flex xl:w-60 xl:px-4"
    >
      <nav className="flex flex-col gap-1">
        {SIDEBAR_GROUPS.map((group, gi) => (
          <div key={group.title} className={cn("flex flex-col gap-1", gi > 0 && "mt-3")}>
            <p className="micro hidden px-3 pt-1 pb-1.5 xl:block">{group.title}</p>
            {group.items.map(({ href, label, icon: Icon }) => {
              const on = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "press flex min-h-[66px] flex-col items-center justify-center gap-[5px] rounded-[20px] text-[11.5px] font-bold no-underline xl:min-h-12 xl:flex-row xl:justify-start xl:gap-3 xl:px-4 xl:text-sm",
                    on
                      ? "bg-[image:var(--brand-blue-gradient)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_12px_24px_-10px_rgba(29,78,216,.7)]"
                      : "text-ink-2 hover:bg-tile",
                  )}
                >
                  <Icon size={22} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
