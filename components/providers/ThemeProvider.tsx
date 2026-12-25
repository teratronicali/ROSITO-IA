"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { THEME_KEY, resolveDark, type ThemeMode } from "@/lib/theme";

type Ctx = { mode: ThemeMode; isDark: boolean; setMode: (m: ThemeMode) => void; toggle: () => void };
const ThemeContext = createContext<Ctx | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}

function apply(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0B1120" : "#F4F6FB");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("auto");
  const [isDark, setIsDark] = useState(false);

  // Lee la preferencia guardada (el script del <head> ya aplicó la clase).
  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    const m: ThemeMode = saved === "light" || saved === "dark" ? saved : "auto";
    setModeState(m);
    setIsDark(resolveDark(m));
  }, []);

  // En automático, reevalúa cada minuto (cambia a las 8 p. m. y a las 6 a. m.).
  useEffect(() => {
    if (mode !== "auto") return;
    const id = setInterval(() => {
      const dark = resolveDark("auto");
      setIsDark(dark);
      apply(dark);
    }, 60_000);
    return () => clearInterval(id);
  }, [mode]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    try {
      if (m === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, m);
    } catch {
      /* almacenamiento bloqueado: se aplica solo en esta sesión */
    }
    const dark = resolveDark(m);
    setIsDark(dark);
    apply(dark);
  }, []);

  const toggle = useCallback(() => setMode(isDark ? "light" : "dark"), [isDark, setMode]);

  const value = useMemo(() => ({ mode, isDark, setMode, toggle }), [mode, isDark, setMode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
