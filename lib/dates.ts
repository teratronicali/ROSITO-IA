/**
 * Fechas en America/Bogota. Bogotá no usa horario de verano (UTC−5 fijo),
 * así que se trabaja con "reloj de pared" sin depender de la zona horaria
 * del proceso (servidor en UTC, navegador en la zona del usuario).
 */
export const TZ = "America/Bogota";
const OFFSET_MS = 5 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Date cuyos campos UTC equivalen al reloj de pared de Bogotá. */
function wall(d: Date): Date {
  return new Date(d.getTime() - OFFSET_MS);
}

export function isoFromParts(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

function partsFromIso(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y ?? 1970, m ?? 1, d ?? 1];
}

/** Día actual en Bogotá como "YYYY-MM-DD". */
export function today(now: Date = new Date()): string {
  const w = wall(now);
  return isoFromParts(w.getUTCFullYear(), w.getUTCMonth() + 1, w.getUTCDate());
}

/** Hora (0-23) y minuto actuales en Bogotá. */
export function bogotaHour(now: Date = new Date()): { hour: number; minute: number } {
  const w = wall(now);
  return { hour: w.getUTCHours(), minute: w.getUTCMinutes() };
}

/** Día ISO (Bogotá) de un instante timestamptz. */
export function isoDayOf(instant: string | Date): string {
  return today(typeof instant === "string" ? new Date(instant) : instant);
}

/** Date local (00:00) para una fecha ISO; útil para date-fns format(). */
export function dateFromIso(iso: string): Date {
  const [y, m, d] = partsFromIso(iso);
  return new Date(y, m - 1, d);
}

/** Date local con el reloj de pared de Bogotá de un instante; para date-fns format(). */
export function toBogotaLocal(instant: string | Date): Date {
  const w = wall(typeof instant === "string" ? new Date(instant) : instant);
  return new Date(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), w.getUTCHours(), w.getUTCMinutes(), w.getUTCSeconds());
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = partsFromIso(iso);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return isoFromParts(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function diffDays(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = partsFromIso(fromIso);
  const [ty, tm, td] = partsFromIso(toIso);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** 1 = lunes … 7 = domingo. */
export function isoWeekday(iso: string): number {
  const [y, m, d] = partsFromIso(iso);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

export function startOfMonth(iso: string): string {
  const [y, m] = partsFromIso(iso);
  return isoFromParts(y, m, 1);
}

export function endOfMonth(iso: string): string {
  const [y, m] = partsFromIso(iso);
  return isoFromParts(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
}

/** Semana Lunes–Domingo que contiene la fecha. */
export function weekRange(iso: string = today()): { start: string; end: string; days: string[] } {
  const start = addDays(iso, -(isoWeekday(iso) - 1));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return { start, end: days[6] ?? start, days };
}

/** Quincena: 1–15 o 16–fin de mes. */
export function quincena(iso: string = today()): {
  start: string;
  end: string;
  half: "first_half" | "second_half";
} {
  const [y, m, d] = partsFromIso(iso);
  if (d <= 15) return { start: isoFromParts(y, m, 1), end: isoFromParts(y, m, 15), half: "first_half" };
  return { start: isoFromParts(y, m, 16), end: endOfMonth(iso), half: "second_half" };
}

/** Rango [from, to) en instantes UTC para un día de Bogotá (filtrar timestamptz). */
export function dayBoundsUtc(iso: string): { from: string; to: string } {
  const [y, m, d] = partsFromIso(iso);
  const from = new Date(Date.UTC(y, m - 1, d) + OFFSET_MS);
  const to = new Date(from.getTime() + 86_400_000);
  return { from: from.toISOString(), to: to.toISOString() };
}
