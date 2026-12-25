import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";
import { addDays, today } from "@/lib/dates";
import { must } from "@/lib/data/util";
import type { CalEvent, CalMember } from "@/lib/calendar";

export type CalendarioData = {
  events: CalEvent[];
  appointments: Tables<"medical_appointments">[];
  bills: Tables<"recurring_bills">[];
  payments: Tables<"bill_payments">[];
  members: CalMember[];
  pets: { id: string; name: string }[];
};

export const CALENDARIO_TABLES = ["calendar_events", "medical_appointments", "recurring_bills", "bill_payments", "family_members", "pets"];

/**
 * Todo lo que necesita el calendario para cualquier mes: la vista `calendar_feed` solo trae el mes
 * actual, así que los pagos fijos y los cumpleaños anuales se calculan aquí desde sus tablas.
 */
export async function fetchCalendario(sb: Sb): Promise<CalendarioData> {
  const since = addDays(today(), -800).slice(0, 7) + "-01";
  const [events, appts, bills, payments, members, pets] = await Promise.all([
    sb.from("calendar_events").select("*"),
    sb.from("medical_appointments").select("*").neq("status", "cancelled"),
    sb.from("recurring_bills").select("*").eq("is_active", true),
    sb.from("bill_payments").select("*").gte("period_month", since),
    sb.from("family_members").select("id, display_name, birth_date").eq("is_active", true).order("sort_order"),
    sb.from("pets").select("id, name").eq("is_active", true),
  ]);
  return { events: must(events), appointments: must(appts), bills: must(bills), payments: must(payments), members: must(members), pets: must(pets) };
}
