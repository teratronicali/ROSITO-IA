"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { QuickAddSheet } from "@/components/layout/QuickAddSheet";
import { QuickActions } from "@/components/quick/QuickActions";
import { SegmentedLinks } from "@/components/ui/Tabs";
import { NAV } from "@/components/layout/nav";

/** Sub-pestañas del celular para los ítems agrupados de la barra inferior. */
const MOBILE_SUBS: string[][] = [
  ["/perras", "/aseo", "/nina"],
  ["/entrenos", "/calendario", "/ajustes"],
];

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const group = MOBILE_SUBS.find((g) => g.some((h) => pathname === h || pathname.startsWith(`${h}/`)));
  const active = group?.find((h) => pathname === h || pathname.startsWith(`${h}/`)) ?? pathname;

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader email={email} />
      <div className="flex flex-1">
        <Sidebar />
        <main id="contenido" className="min-w-0 flex-1 px-3.5 pt-3.5 pb-[calc(env(safe-area-inset-bottom)+176px)] md:px-6 md:pt-[22px] md:pb-24">
          {group ? (
            <SegmentedLinks
              className="mb-3.5 md:hidden"
              activeHref={active}
              items={group.map((h) => ({ href: h, label: Object.values(NAV).find((n) => n.href === h)?.label ?? h }))}
            />
          ) : null}
          {children}
        </main>
      </div>
      <BottomTabBar />
      <QuickAddSheet />
      <QuickActions />
    </div>
  );
}
