import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";
import { endOfMonth, startOfMonth } from "@/lib/dates";
import { must } from "@/lib/data/util";

export type FinanzasRaw = {
  incomes: Tables<"income_entries">[];
  bills: Tables<"recurring_bills">[];
  payments: Tables<"bill_payments">[];
  expenses: Tables<"expenses">[];
};

/** Todo lo financiero del mes que contiene `iso` (lo comparten Hoy y, en la pasada 3, Finanzas). */
export async function fetchFinanzasMes(sb: Sb, iso: string): Promise<FinanzasRaw> {
  const start = startOfMonth(iso);
  const end = endOfMonth(iso);
  const [incomes, bills, payments, expenses] = await Promise.all([
    sb.from("income_entries").select("*").gte("received_on", start).lte("received_on", end),
    sb.from("recurring_bills").select("*").eq("is_active", true),
    sb.from("bill_payments").select("*").eq("period_month", start),
    sb.from("expenses").select("*").gte("spent_on", start).lte("spent_on", end).order("created_at", { ascending: false }),
  ]);
  return { incomes: must(incomes), bills: must(bills), payments: must(payments), expenses: must(expenses) };
}

export type FinanzasPage = FinanzasRaw & {
  /** Primer día del mes que cubren estos datos. */
  month: string;
  /** Pagos fijos activos y pausados (Finanzas permite reactivar). */
  allBills: Tables<"recurring_bills">[];
};

/** Datos de la pantalla Finanzas para el mes que contiene `iso` (una quincena cabe en un solo mes). */
export async function fetchFinanzasPage(sb: Sb, iso: string): Promise<FinanzasPage> {
  const start = startOfMonth(iso);
  const end = endOfMonth(iso);
  const [incomes, bills, payments, expenses] = await Promise.all([
    sb.from("income_entries").select("*").gte("received_on", start).lte("received_on", end).order("received_on", { ascending: false }),
    sb.from("recurring_bills").select("*").order("due_day", { ascending: true }),
    sb.from("bill_payments").select("*").eq("period_month", start),
    sb.from("expenses").select("*").gte("spent_on", start).lte("spent_on", end).order("spent_on", { ascending: false }).order("created_at", { ascending: false }),
  ]);
  const allBills = must(bills);
  return { month: start, incomes: must(incomes), bills: allBills.filter((b) => b.is_active), allBills, payments: must(payments), expenses: must(expenses) };
}

export const FINANZAS_TABLES = ["income_entries", "recurring_bills", "bill_payments", "expenses", "family_members"];
