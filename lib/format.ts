import { format } from "date-fns";
import { es } from "date-fns/locale";
import { dateFromIso, diffDays, toBogotaLocal } from "@/lib/dates";

const NBSP = " ";
const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** COP sin decimales y con espacio duro: "$ 1.250.000". */
export function formatCOP(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return `${safe < 0 ? "-" : ""}$${NBSP}${nf.format(Math.abs(safe))}`;
}

export function formatNumber(value: number, decimals: 0 | 1 = 0): string {
  return (decimals === 1 ? nf1 : nf).format(value);
}

export function formatKg(value: number): string {
  return `${nf1.format(value)}${NBSP}kg`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function asLocal(input: string | Date): Date {
  return typeof input === "string" && input.length === 10 ? dateFromIso(input) : toBogotaLocal(input);
}

/** "Viernes, 25 de diciembre" desde una fecha ISO o un instante. */
export function formatDateLong(input: string | Date): string {
  return cap(format(asLocal(input), "EEEE, d 'de' MMMM", { locale: es }));
}

/** "25 dic". */
export function formatDateShort(input: string | Date): string {
  return format(asLocal(input), "d MMM", { locale: es }).replace(".", "");
}

/** "diciembre de 2026". */
export function formatMonthYear(input: string | Date): string {
  return format(asLocal(input), "MMMM 'de' yyyy", { locale: es });
}

/** "5:48 p. m." en Bogotá a partir de un instante. */
export function formatTime(instant: string | Date): string {
  const d = toBogotaLocal(instant);
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, "0")}${NBSP}${h < 12 ? "a." : "p."}${NBSP}m.`;
}

/** "Hoy", "Mañana", "En 5 días" o "Hace 2 días" entre dos fechas ISO. */
export function formatRelativeDays(iso: string, from: string): string {
  const n = diffDays(from, iso);
  if (n === 0) return "Hoy";
  if (n === 1) return "Mañana";
  if (n === -1) return "Ayer";
  return n > 0 ? `En ${n} días` : `Hace ${-n} días`;
}
