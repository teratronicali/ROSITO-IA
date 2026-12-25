import type { Tables } from "@/types/database";
import { addDays, dateFromIso, endOfMonth, quincena, startOfMonth } from "@/lib/dates";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export type PeriodKind = "first_half" | "second_half" | "month";
export type FinanceRange = { kind: PeriodKind; start: string; end: string };

type Income = Pick<Tables<"income_entries">, "amount" | "received_on">;
type Bill = Pick<Tables<"recurring_bills">, "id" | "name" | "estimated_amount" | "due_day" | "icon" | "category">;
type Payment = Pick<Tables<"bill_payments">, "bill_id" | "period_month" | "status" | "actual_amount" | "paid_on">;
type Expense = Pick<Tables<"expenses">, "amount" | "spent_on" | "bill_payment_id">;

export type BillStatus<B extends Bill = Bill> = {
  bill: B;
  paid: boolean;
  /** Real si ya se pagó (o el estimado); es lo que cuenta en el balance cuando está pagado. */
  amount: number;
  estimated: number;
  actual: number | null;
  paidOn: string | null;
};

export type FinanceSummary<B extends Bill = Bill> = {
  range: FinanceRange;
  income: number;
  billsPaidAmount: number;
  billsPaidCount: number;
  billsCount: number;
  bills: BillStatus<B>[];
  expensesTotal: number;
  /** ingresos − pagos fijos pagados − gastos. */
  balance: number;
  /** % del ingreso que queda libre (0–100); null si no hay ingresos. */
  freePct: number | null;
};

/** Rango de la quincena (1–15 / 16–fin) o del mes que contiene la fecha ISO. */
export function financeRange(kind: PeriodKind, iso: string): FinanceRange {
  if (kind === "month") return { kind, start: startOfMonth(iso), end: endOfMonth(iso) };
  const q = quincena(iso);
  return { kind: q.half, start: q.start, end: q.end };
}

/** Quincena a la que pertenece la fecha (para el tablero de Hoy). */
export function currentQuincena(iso: string): FinanceRange {
  const q = quincena(iso);
  return { kind: q.half, start: q.start, end: q.end };
}

const inRange = (d: string, r: FinanceRange) => d >= r.start && d <= r.end;
const num = (v: number | string | null | undefined) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Totales de un rango (función pura, sin acceso a la base). La comparten Hoy y Finanzas.
 *
 * - Ingresos: `received_on` dentro del rango.
 * - Pagos fijos del rango: por día de vencimiento (1–15 → primera quincena, 16+ → segunda; el mes, todos).
 *   Cuentan en el balance solo los pagados, con el valor real si se registró (si no, el estimado).
 * - Gastos: `spent_on` dentro del rango; se omiten los ligados a un pago fijo para no contarlos dos veces.
 */
export function computeFinance<B extends Bill>(input: {
  range: FinanceRange;
  incomes: Income[];
  bills: B[];
  payments: Payment[];
  expenses: Expense[];
}): FinanceSummary<B> {
  const { range, incomes, bills, payments, expenses } = input;
  const month = startOfMonth(range.start);

  const income = incomes.filter((i) => inRange(i.received_on, range)).reduce((a, i) => a + num(i.amount), 0);

  const inPeriodBills = bills
    .filter((b) => (range.kind === "month" ? true : range.kind === "first_half" ? b.due_day <= 15 : b.due_day > 15))
    .sort((a, b) => a.due_day - b.due_day || a.name.localeCompare(b.name, "es"));

  const statuses: BillStatus<B>[] = inPeriodBills.map((bill) => {
    const p = payments.find((x) => x.bill_id === bill.id && x.period_month === month);
    const paid = p?.status === "paid";
    const estimated = num(bill.estimated_amount);
    const actual = p?.actual_amount == null ? null : num(p.actual_amount);
    return { bill, paid, estimated, actual, amount: paid ? (actual ?? estimated) : estimated, paidOn: p?.paid_on ?? null };
  });

  const billsPaidAmount = statuses.filter((s) => s.paid).reduce((a, s) => a + s.amount, 0);
  const expensesTotal = expenses
    .filter((e) => inRange(e.spent_on, range) && !e.bill_payment_id)
    .reduce((a, e) => a + num(e.amount), 0);
  const balance = income - billsPaidAmount - expensesTotal;

  return {
    range,
    income,
    billsPaidAmount,
    billsPaidCount: statuses.filter((s) => s.paid).length,
    billsCount: statuses.length,
    bills: statuses,
    expensesTotal,
    balance,
    freePct: income > 0 ? Math.max(0, Math.min(100, Math.round((balance / income) * 100))) : null,
  };
}

/** Periodo anterior (-1) o siguiente (+1) del mismo tipo (quincena o mes). */
export function shiftRange(range: FinanceRange, dir: -1 | 1): FinanceRange {
  return financeRange(range.kind, dir < 0 ? addDays(range.start, -1) : addDays(range.end, 1));
}

/** "1 al 15 de diciembre" (quincena) o "Diciembre de 2026" (mes). */
export function rangeLabel(range: FinanceRange): string {
  const month = format(dateFromIso(range.start), "MMMM", { locale: es });
  const year = range.start.slice(0, 4);
  if (range.kind === "month") return `${month.charAt(0).toUpperCase()}${month.slice(1)} de ${year}`;
  return `${Number(range.start.slice(8))} al ${Number(range.end.slice(8))} de ${month} de ${year}`;
}
