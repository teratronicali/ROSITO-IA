import { diffDays, isoDayOf, today } from "@/lib/dates";

export type FreshLevel = "fresh" | "soon" | "due";

export type ChoreLike = { interval_days: number; last_done_at: string | null };

export type ChoreStatus = {
  level: FreshLevel;
  label: "Fresco" | "Pronto" | "Toca hoy";
  tone: "ok" | "warn" | "red";
  /** 0–100, lo que "se llena" la barra de frescura. */
  pct: number;
  /** Días desde la última vez (por día calendario en Bogotá); null si nunca se hizo. */
  daysSince: number | null;
  doneToday: boolean;
};

/** Semáforo por frecuencia: Fresco < 55 %, Pronto 55–99 %, Toca hoy ≥ 100 % del intervalo. */
export function choreStatus(c: ChoreLike, now: Date = new Date()): ChoreStatus {
  const day = today(now);
  if (!c.last_done_at) {
    return { level: "due", label: "Toca hoy", tone: "red", pct: 100, daysSince: null, doneToday: false };
  }
  const daysSince = Math.max(0, diffDays(isoDayOf(c.last_done_at), day));
  const ratio = daysSince / Math.max(1, c.interval_days);
  const level: FreshLevel = ratio < 0.55 ? "fresh" : ratio < 1 ? "soon" : "due";
  return {
    level,
    label: level === "fresh" ? "Fresco" : level === "soon" ? "Pronto" : "Toca hoy",
    tone: level === "fresh" ? "ok" : level === "soon" ? "warn" : "red",
    pct: Math.min(100, Math.round(ratio * 100)),
    daysSince,
    doneToday: daysSince === 0,
  };
}

/** "Hoy", "Hace 1 día", "Hace 4 días" o "Sin registro". */
export function sinceLabel(s: ChoreStatus): string {
  if (s.daysSince === null) return "Sin registro";
  if (s.daysSince === 0) return "Hoy";
  return `Hace ${s.daysSince} ${s.daysSince === 1 ? "día" : "días"}`;
}

export function everyLabel(days: number): string {
  if (days === 1) return "Todos los días";
  if (days === 7) return "Cada semana";
  return `Cada ${days} días`;
}
