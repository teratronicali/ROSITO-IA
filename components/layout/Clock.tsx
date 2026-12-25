"use client";

import { useEffect, useState } from "react";
import { formatDateLong, formatTime } from "@/lib/format";

/** Hora y fecha de Bogotá. Se pinta tras montar para no desajustar la hidratación. */
export function Clock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="min-w-[150px]" aria-live="off">
      <div className="num text-lg tracking-[-.02em] tabular-nums">{now ? formatTime(now) : " "}</div>
      <div className="text-xs font-medium text-ink-3">{now ? formatDateLong(now) : " "}</div>
    </div>
  );
}
