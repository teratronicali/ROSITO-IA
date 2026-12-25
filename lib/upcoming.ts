import type { Tables } from "@/types/database";
import { addDays, endOfMonth, isoDayOf, isoFromParts, startOfMonth } from "@/lib/dates";

export type UpcomingKind = "birthday" | "appointment" | "payment" | "event";
export type UpcomingItem = {
  id: string;
  kind: UpcomingKind;
  title: string;
  date: string;
  note: string;
  overdue?: boolean;
};

type Ev = Pick<Tables<"calendar_events">, "id" | "title" | "event_type" | "event_date" | "is_recurring_yearly" | "gift_idea" | "member_id">;
type Appt = Pick<Tables<"medical_appointments">, "id" | "title" | "scheduled_at" | "kind" | "status" | "member_id" | "pet_id">;
type Bill = Pick<Tables<"recurring_bills">, "id" | "name" | "due_day" | "estimated_amount">;
type Pay = Pick<Tables<"bill_payments">, "bill_id" | "period_month" | "status">;

/** Próxima vez que cae un evento (los anuales se repiten cada año). */
function nextOccurrence(date: string, yearly: boolean, from: string): string {
  if (!yearly) return date;
  const [, m, d] = date.split("-").map(Number) as [number, number, number];
  const y0 = Number(from.slice(0, 4));
  for (const y of [y0, y0 + 1]) {
    const day = m === 2 && d === 29 && !isLeap(y) ? 28 : d;
    const iso = isoFromParts(y, m, day);
    if (iso >= from) return iso;
  }
  return date;
}
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Lo que viene: cumpleaños, citas, eventos y pagos fijos pendientes, ordenado por fecha. */
export function buildUpcoming(input: {
  events: Ev[];
  appointments: Appt[];
  bills: Bill[];
  payments: Pay[];
  today: string;
  windowDays?: number;
  formatMoney: (n: number) => string;
  memberName?: (id: string | null) => string | null;
  petName?: (id: string | null) => string | null;
  /** Integrantes con fecha de nacimiento: su cumpleaños aparece aunque no tengan un evento propio. */
  members?: { id: string; display_name: string; birth_date?: string | null }[];
}): UpcomingItem[] {
  const { events, appointments, bills, payments, today: from, formatMoney } = input;
  const limit = addDays(from, input.windowDays ?? 60);
  const out: UpcomingItem[] = [];

  for (const e of events) {
    if (e.event_type === "payment") continue;
    const date = nextOccurrence(e.event_date, e.is_recurring_yearly, from);
    if (date < from || date > limit) continue;
    const kind: UpcomingKind = e.event_type === "birthday" ? "birthday" : e.event_type === "appointment" ? "appointment" : "event";
    let note = e.gift_idea ? `Regalo: ${e.gift_idea}` : kind === "birthday" ? "Cumpleaños" : "Evento";
    if (kind === "birthday" && e.is_recurring_yearly) {
      const years = Number(date.slice(0, 4)) - Number(e.event_date.slice(0, 4));
      if (years > 0 && !e.gift_idea) note = `Cumple ${years} ${years === 1 ? "año" : "años"}`;
    }
    out.push({ id: `ev-${e.id}`, kind, title: e.title, date, note });
  }

  const covered = new Set(events.filter((e) => e.event_type === "birthday" && e.member_id).map((e) => e.member_id));
  for (const m of input.members ?? []) {
    if (!m.birth_date || covered.has(m.id)) continue;
    const date = nextOccurrence(m.birth_date, true, from);
    if (date < from || date > limit) continue;
    const years = Number(date.slice(0, 4)) - Number(m.birth_date.slice(0, 4));
    out.push({ id: `mb-${m.id}`, kind: "birthday", title: `Cumpleaños de ${m.display_name}`, date, note: years > 0 ? `Cumple ${years} ${years === 1 ? "año" : "años"}` : "Cumpleaños" });
  }

  for (const a of appointments) {
    if (a.status !== "scheduled") continue;
    const date = isoDayOf(a.scheduled_at);
    if (date < from || date > limit) continue;
    const who = a.member_id ? input.memberName?.(a.member_id) : a.pet_id ? input.petName?.(a.pet_id) : null;
    out.push({ id: `ap-${a.id}`, kind: "appointment", title: a.title, date, note: who ? `Cita · ${who}` : "Cita" });
  }

  const months = [startOfMonth(from), startOfMonth(addDays(endOfMonth(from), 1))];
  for (const b of bills) {
    for (const [i, m] of months.entries()) {
      const [y, mo] = m.split("-").map(Number) as [number, number];
      const last = Number(endOfMonth(m).slice(8, 10));
      const date = isoFromParts(y, mo, Math.min(b.due_day, last));
      const paid = payments.some((p) => p.bill_id === b.id && p.period_month === m && p.status === "paid");
      if (paid) continue;
      const overdue = date < from;
      // Los vencidos del mes en curso se muestran en rojo; los del mes pasado no se rastrean aquí.
      if (overdue && i !== 0) continue;
      if (date > limit) continue;
      out.push({ id: `bill-${b.id}-${m}`, kind: "payment", title: b.name, date, note: formatMoney(Number(b.estimated_amount)), overdue });
    }
  }

  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title, "es")));
}
