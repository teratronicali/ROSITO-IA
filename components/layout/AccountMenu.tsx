"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CircleUserRound, LogOut, Moon, Settings, Sun, SunMoon } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { Segmented } from "@/components/ui/Tabs";
import type { ThemeMode } from "@/lib/theme";

export function AccountMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { mode, setMode } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Menú de cuenta"
        className="press inline-flex size-11 items-center justify-center rounded-full border border-line bg-solid text-ink-2"
      >
        <CircleUserRound size={22} aria-hidden="true" />
      </button>

      {open ? (
        <div
          id={menuId}
          role="dialog"
          aria-label="Cuenta"
          className="anim-in absolute top-[calc(100%+10px)] right-0 z-50 w-[min(300px,calc(100vw-24px))] rounded-[22px] border border-line bg-solid p-3.5 shadow-[var(--shadow-up)]"
        >
          <p className="micro px-1">Sesión iniciada</p>
          <p className="truncate px-1 pb-3 text-sm font-semibold" title={email}>
            {email}
          </p>

          <p className="micro px-1 pb-1.5">Tema</p>
          <Segmented<ThemeMode>
            label="Tema"
            value={mode}
            onChange={setMode}
            className="w-full justify-between"
            options={[
              { value: "light", label: (<><Sun size={15} aria-hidden="true" />Día</>) },
              { value: "dark", label: (<><Moon size={15} aria-hidden="true" />Noche</>) },
              { value: "auto", label: (<><SunMoon size={15} aria-hidden="true" />Auto</>) },
            ]}
          />
          <p className="px-1 pt-1.5 pb-2 text-xs text-ink-3">Auto: noche de 8:00 p. m. a 6:00 a. m.</p>

          <div className="mt-1 grid gap-1 border-t border-line pt-2">
            <Link
              href="/ajustes"
              onClick={() => setOpen(false)}
              className="press flex min-h-11 items-center gap-3 rounded-[14px] px-3 text-sm font-semibold text-ink no-underline hover:bg-tile"
            >
              <Settings size={18} aria-hidden="true" /> Ajustes
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="press flex min-h-11 w-full items-center gap-3 rounded-[14px] border-0 bg-transparent px-3 text-left text-sm font-semibold text-red-text hover:bg-red-soft"
              >
                <LogOut size={18} aria-hidden="true" /> Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
