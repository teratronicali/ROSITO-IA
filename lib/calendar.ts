import type { Tables } from "@/types/database";
import { diffDays, endOfMonth, isoDayOf, isoFromParts, startOfMonth } from "@/lib/dates";

export type CalKind = "birthday" | "appointment" | "payment" | "event";
export type CalSource = "event" | "appointment" | "bill" | "member";

export type CalItem = {
  key: string;
  kind: CalKind;
  source: CalSource;
  date: string;
  time: string | null;
  title: string;
  note: string;
  /** id de la fila de origen (evento, cita, pago fijo o integrante). */
  refId: string;
  paid?: boolean;
  giftIdea?: string | null;
};

export type CalEvent = Tables<"calendar_events">;
type Appt = Pick<Tables<"medical_appointments">, "id" | "title" | "scheduled_at" | "status" | "member_id" | "pet_id" | "kind">;
type Bill = Pick<Tables<"recurring_bills">, "id" | "name" | "due_day" | "estimated_amount" | "is_active">;
type Pay = Pick<Tables<"bill_payments">, "bill_id" | "period_month" | "status" | "actual_amount">;
export type CalMember = { id: string; display_name: string; birth_date: string | null };

export type CalInput = {
  events: CalEvent[];
  appointments: Appt[];
  bills: Bill[];
  payments: Pay[];
  members: CalMember[];
  petName: (id: string | null) => string | null;
  formatMoney: (n: number) => string;
};

export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Fecha de un evento anual en el año `y` (29 de febrero → 28 en años no bisiestos). */
export function yearlyDate(original: string, y: number): string {
  const m = Number(original.slice(5, 7));
  const d = Number(original.slice(8, 10));
  return isoFromParts(y, m, m === 2 && d === 29 && !isLeap(y) ? 28 : d);
}

/** Día de vencimiento dentro de un mes (29–31 se ajusta al último día). */
export function billDate(monthStart: string, dueDay: number): string {
  const last = Number(endOfMonth(monthStart).slice(8, 10));
  return isoFromParts(Number(monthStart.slice(0, 4)), Number(monthStart.slice(5, 7)), Math.min(dueDay, last));
}

/** Cumpleaños definidos: los eventos tipo birthday + los de integrantes con fecha de nacimiento que no tengan evento propio. */
function birthdayDefs(input: CalInput): { key: string; title: string; original: string; yearly: boolean; gift: string | null; source: CalSource; refId: string }[] {
  const defs = input.events
    .filter((e) => e.event_type === "birthday")
    .map((e) => ({ key: `ev-${e.id}`, title: e.title, original: e.event_date, yearly: e.is_recurring_yearly, gift: e.gift_idea, source: "event" as CalSource, refId: e.id }));
  const covered = new Set(input.events.filter((e) => e.event_type === "birthday" && e.member_id).map((e) => e.member_id));
  for (const m of input.members) {
    if (!m.birth_date || covered.has(m.id)) continue;
    defs.push({ key: `mb-${m.id}`, title: `Cumpleaños de ${m.display_name}`, original: m.birth_date, yearly: true, gift: null, source: "member", refId: m.id });
  }
  return defs;
}

function birthdayNote(original: string, date: string, yearly: boolean, gift: string | null): string {
  const years = Number(date.slice(0, 4)) - Number(original.slice(0, 4));
  if (gift) return `Regalo: ${gift}`;
  return yearly && years > 0 ? `Cumple ${years} ${years === 1 ? "año" : "años"}` : "Cumpleaños";
}

/** Todo lo que cae en el mes que empieza en `monthStart`: sirve para cualquier mes, pasado o futuro. */
export function itemsForMonth(monthStart: string, input: CalInput): CalItem[] {
  const y = Number(monthStart.slice(0, 4));
  const end = endOfMonth(monthStart);
  const out: CalItem[] = [];

  for (const d of birthdayDefs(input)) {
    const date = d.yearly ? yearlyDate(d.original, y) : d.original;
    if (d.yearly && y < Number(d.original.slice(0, 4))) continue;
    if (date < monthStart || date > end) continue;
    out.push({ key: `${d.key}-${monthStart}`, kind: "birthday", source: d.source, date, time: null, title: d.title, note: birthdayNote(d.original, date, d.yearly, d.gift), refId: d.refId, giftIdea: d.gift });
  }

  for (const e of input.events) {
    if (e.event_type === "birthday") continue;
    const date = e.is_recurring_yearly ? yearlyDate(e.event_date, y) : e.event_date;
    if (e.is_recurring_yearly && y < Number(e.event_date.slice(0, 4))) continue;
    if (date < monthStart || date > end) continue;
    const kind: CalKind = e.event_type === "appointment" ? "appointment" : e.event_type === "payment" ? "payment" : "event";
    out.push({ key: `ev-${e.id}-${monthStart}`, kind, source: "event", date, time: e.event_time?.slice(0, 5) ?? null, title: e.title, note: e.notes ?? (kind === "appointment" ? "Cita" : kind === "payment" ? "Pago" : "Evento"), refId: e.id });
  }

  for (const a of input.appointments) {
    if (a.status === "cancelled") continue;
    const date = isoDayOf(a.scheduled_at);
    if (date < monthStart || date > end) continue;
    const who = a.member_id ? null : input.petName(a.pet_id);
    out.push({ key: `ap-${a.id}`, kind: "appointment", source: "appointment", date, time: null, title: a.title, note: `Cita médica${who ? ` · ${who}` : ""}${a.status === "done" ? " · hecha" : ""}`, refId: a.id });
  }

  for (const b of input.bills) {
    if (!b.is_active) continue;
    const date = billDate(monthStart, b.due_day);
    const pay = input.payments.find((p) => p.bill_id === b.id && p.period_month === monthStart);
    const paid = pay?.status === "paid";
    out.push({ key: `bill-${b.id}-${monthStart}`, kind: "payment", source: "bill", date, time: null, title: b.name, note: `${input.formatMoney(Number(paid ? (pay?.actual_amount ?? b.estimated_amount) : b.estimated_amount))}${paid ? " · pagado" : ""}`, refId: b.id, paid });
  }

  return out.sort((a, b) => (a.date === b.date ? (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title, "es") : a.date < b.date ? -1 : 1));
}

export type NextBirthday = { key: string; title: string; date: string; days: number; note: string; gift: string | null; source: CalSource; refId: string };

/** Próximos cumpleaños (hoy cuenta como 0 días) con cuenta regresiva; los anuales se repiten cada año. */
export function nextBirthdays(input: CalInput, from: string, limit = 6): NextBirthday[] {
  const y0 = Number(from.slice(0, 4));
  const out: NextBirthday[] = [];
  for (const d of birthdayDefs(input)) {
    let date: string | null = null;
    if (d.yearly) {
      for (const y of [y0, y0 + 1]) {
        if (y < Number(d.original.slice(0, 4))) continue;
        const candidate = yearlyDate(d.original, y);
        if (candidate >= from) {
          date = candidate;
          break;
        }
      }
    } else if (d.original >= from) date = d.original;
    if (!date) continue;
    out.push({ key: d.key, title: d.title, date, days: diffDays(from, date), note: birthdayNote(d.original, date, d.yearly, null), gift: d.gift, source: d.source, refId: d.refId });
  }
  return out.sort((a, b) => a.days - b.days || a.title.localeCompare(b.title, "es")).slice(0, limit);
}

export { startOfMonth };
