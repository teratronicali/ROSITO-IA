"use client";

import Link from "next/link";
import { Moon, Plus, Sun } from "lucide-react";
import { Logo, Wordmark } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { AvatarSwitcher } from "@/components/avatars/AvatarSwitcher";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { Clock } from "@/components/layout/Clock";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useQuickAdd } from "@/components/providers/QuickAddProvider";

export function AppHeader({ email }: { email: string }) {
  const { isDark, toggle } = useTheme();
  const { openQuick } = useQuickAdd();

  return (
    <header className="glass-bar sticky top-0 z-40 flex h-[var(--header-h)] items-center gap-1.5 border-b border-line px-3 sm:gap-2 md:gap-4 md:px-[22px]">
      <Link href="/hoy" className="flex min-w-0 items-center gap-2.5 text-ink no-underline" aria-label="ROSITO-IA, ir a Hoy">
        <Logo size={38} />
        <Wordmark className="title text-[15px] whitespace-nowrap tracking-[-.03em] max-[400px]:hidden md:text-lg" />
      </Link>

      <div className="ml-1.5 hidden min-w-0 flex-1 items-center border-l border-line pl-5 lg:flex">
        <Clock />
      </div>
      <div className="flex-1 lg:hidden" />

      <AvatarSwitcher />

      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? "Pasar a modo día" : "Pasar a modo noche"}
        aria-pressed={isDark}
        className="press relative hidden h-11 w-[78px] shrink-0 rounded-full border border-line bg-track p-0 sm:block"
      >
        <span
          className="absolute top-[3px] flex size-[36px] items-center justify-center rounded-full shadow-[0_3px_10px_-2px_rgba(15,23,42,.35)] transition-[left] duration-[280ms]"
          style={{
            left: isDark ? 38 : 3,
            background: isDark ? "var(--brand-blue-gradient)" : "#FFFFFF",
            color: isDark ? "#FFFFFF" : "#E08700",
          }}
        >
          {isDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
        </span>
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? "Pasar a modo día" : "Pasar a modo noche"}
        className="press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-track text-ink-2 sm:hidden"
      >
        {isDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
      </button>

      <AccountMenu email={email} />

      <div className="hidden md:block">
        <Button variant="red" onClick={openQuick} className="pr-5 pl-4" icon={<Plus size={18} strokeWidth={3} aria-hidden="true" />}>
          Rápido
        </Button>
      </div>
    </header>
  );
}
