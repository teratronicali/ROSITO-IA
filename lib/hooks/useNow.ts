"use client";

import { useEffect, useState } from "react";

/** Hora actual que se refresca cada minuto. Arranca con la hora del servidor para no desajustar la hidratación. */
export function useNow(initialIso: string): Date {
  const [now, setNow] = useState(() => new Date(initialIso));
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}
