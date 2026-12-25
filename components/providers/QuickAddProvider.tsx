"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export type QuickKind = "gasto" | "mercado" | "aseo" | "cita" | "panal" | "comida";

export const QUICK_ROUTES: Record<QuickKind, string> = {
  gasto: "/finanzas",
  mercado: "/mercado",
  aseo: "/aseo",
  cita: "/calendario",
  panal: "/nina",
  comida: "/perras",
};

type Ctx = {
  open: boolean;
  openQuick: () => void;
  closeQuick: () => void;
  /** Ejecuta la acción registrada por la pantalla; si no hay, navega a su módulo. */
  run: (kind: QuickKind) => void;
  /** Las pasadas siguientes registran aquí su formulario. Devuelve la función de limpieza. */
  registerHandler: (kind: QuickKind, handler: () => void) => () => void;
};

const QuickAddContext = createContext<Ctx | null>(null);

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error("useQuickAdd debe usarse dentro de <QuickAddProvider>");
  return ctx;
}

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const handlers = useRef(new Map<QuickKind, () => void>());

  const openQuick = useCallback(() => setOpen(true), []);
  const closeQuick = useCallback(() => setOpen(false), []);

  const run = useCallback(
    (kind: QuickKind) => {
      setOpen(false);
      const handler = handlers.current.get(kind);
      if (handler) handler();
      else router.push(QUICK_ROUTES[kind]);
    },
    [router],
  );

  const registerHandler = useCallback((kind: QuickKind, handler: () => void) => {
    handlers.current.set(kind, handler);
    return () => {
      if (handlers.current.get(kind) === handler) handlers.current.delete(kind);
    };
  }, []);

  const value = useMemo(
    () => ({ open, openQuick, closeQuick, run, registerHandler }),
    [open, openQuick, closeQuick, run, registerHandler],
  );
  return <QuickAddContext.Provider value={value}>{children}</QuickAddContext.Provider>;
}
