"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, Check, ChevronLeft, ChevronRight, CircleDollarSign, CreditCard, Pause, Pencil, Plus, Receipt, ShoppingCart, SquarePen, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, HeroCard, IconBubble } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Ring } from "@/components/ui/Ring";
import { Bar, BLUE_GRADIENT } from "@/components/ui/Bar";
import { Segmented } from "@/components/ui/Tabs";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { MemberAvatar } from "@/components/avatars/MemberAvatar";
import { GastoModal, EXPENSE_META } from "@/components/quick/GastoModal";
import { IncomeModal, PERIOD_LABEL } from "@/components/finanzas/IncomeModal";
import { BillModal } from "@/components/finanzas/BillModal";
import { PaymentModal } from "@/components/finanzas/PaymentModal";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useNow } from "@/lib/hooks/useNow";
import { FINANZAS_TABLES, fetchFinanzasPage, type FinanzasPage } from "@/lib/data/finanzas";
import { computeFinance, currentQuincena, financeRange, rangeLabel, shiftRange, type BillStatus, type FinanceRange } from "@/lib/finance";
import { startOfMonth, today } from "@/lib/dates";
import { formatCOP, formatDateShort } from "@/lib/format";
import { billIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/database";

type Bill = Tables<"recurring_bills">;
type Payment = Tables<"bill_payments">;
type Expense = Tables<"expenses">;
type Income = Tables<"income_entries">;

export function FinanzasView({ initial, initialError, nowIso }: { initial: FinanzasPage | null; initialError: string | null; nowIso: string }) {
  useNow(nowIso);
  const { active } = useActiveMember();
  const { ok, fail } = useFeedback();
  const [range, setRange] = useState<FinanceRange>(() => currentQuincena(today()));
  const month = startOfMonth(range.start);
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, (c) => fetchFinanzasPage(c, range.start), FINANZAS_TABLES, initialError);

  useEffect(() => {
    if (data && data.month !== month) void reload();
    // solo cuando cambia el mes navegado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const [expenseModal, setExpenseModal] = useState<{ open: boolean; expense: Expense | null }>({ open: false, expense: null });
  const [incomeModal, setIncomeModal] = useState<{ open: boolean; income: Income | null }>({ open: false, income: null });
  const [billModal, setBillModal] = useState<{ open: boolean; bill: Bill | null }>({ open: false, bill: null });
  const [payModal, setPayModal] = useState<BillStatus<Bill> | null>(null);
  const [showAllExpenses, setShowAllExpenses] = useState(false);

  const stale = !data || data.month !== month;
  const summary = useMemo(
    () => (data && !stale ? computeFinance({ range, incomes: data.incomes, bills: data.bills, payments: data.payments, expenses: data.expenses }) : null),
    [data, stale, range],
  );

  const header = <PageHeader title="Finanzas del hogar" subtitle={rangeLabel(range)} />;
  if (!data) {
    return (
      <>
        {header}
        {loading && !error ? <ScreenSkeleton rows={2} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }

  const setKind = (kind: "quincena" | "month") => {
    if ((kind === "month") === (range.kind === "month")) return;
    if (kind === "month") return setRange(financeRange("month", range.start));
    setRange(startOfMonth(today()) === month ? currentQuincena(today()) : financeRange("first_half", range.start));
  };

  const inRange = (d: string) => d >= range.start && d <= range.end;
  const periodExpenses = data.expenses.filter((e) => inRange(e.spent_on) && !e.bill_payment_id);
  const periodIncomes = data.incomes.filter((i) => inRange(i.received_on));
  const byCategory = Object.entries(
    periodExpenses.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.category]: (acc[e.category] ?? 0) + Number(e.amount) }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...byCategory.map((c) => c[1]));
  const pausedBills = data.allBills.filter((b) => !b.is_active);
  const kindLabel = range.kind === "month" ? "mes" : "quincena";
  const me = active?.id ?? null;

  // ---- Pagos fijos: marcar pagado / pendiente (upsert por bill_id + period_month) ----
  const setPaid = async (s: BillStatus<Bill>, paid: boolean, extra?: { actual_amount: number; paid_on: string }) => {
    const before = data.payments.find((p) => p.bill_id === s.bill.id && p.period_month === month) ?? null;
    const row = {
      bill_id: s.bill.id,
      period_month: month,
      status: paid ? "paid" : "pending",
      paid_on: paid ? (extra?.paid_on ?? before?.paid_on ?? today()) : null,
      paid_by: paid ? me : null,
      actual_amount: extra ? extra.actual_amount : (before?.actual_amount ?? null),
    };
    const temp = { ...(before ?? { id: `tmp-${s.bill.id}`, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), notes: null }), ...row } as Payment;
    setData((d) => ({ ...d, payments: [...d.payments.filter((p) => !(p.bill_id === s.bill.id && p.period_month === month)), temp] }));
    const res = await sb.from("bill_payments").upsert(row, { onConflict: "bill_id,period_month" }).select().single();
    if (res.error || !res.data) {
      fail(res.error ?? "No pudimos guardar el pago.");
      await reload();
      return;
    }
    const saved = res.data;
    setData((d) => ({ ...d, payments: [...d.payments.filter((p) => !(p.bill_id === s.bill.id && p.period_month === month)), saved] }));
    ok(`${s.bill.name}: ${paid ? "pagado" : "pendiente"}`, async () => {
      const back = before
        ? await sb.from("bill_payments").upsert({ bill_id: before.bill_id, period_month: before.period_month, status: before.status, paid_on: before.paid_on, paid_by: before.paid_by, actual_amount: before.actual_amount, notes: before.notes }, { onConflict: "bill_id,period_month" })
        : await sb.from("bill_payments").delete().eq("id", saved.id);
      if (back.error) fail(back.error);
      await reload();
    });
  };

  const reactivate = async (b: Bill) => {
    const res = await sb.from("recurring_bills").update({ is_active: true }).eq("id", b.id);
    if (res.error) return fail(res.error);
    ok(`${b.name}: vuelve a contar`, async () => {
      const back = await sb.from("recurring_bills").update({ is_active: false }).eq("id", b.id);
      if (back.error) fail(back.error);
      await reload();
    });
    await reload();
  };

  const balanceText = summary ? formatCOP(summary.balance) : "—";
  const pctFree = summary?.freePct;

  return (
    <>
      {header}
      <div className="grid gap-4 md:gap-[18px]">
        {/* ---------- Periodo ---------- */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented<"quincena" | "month">
            label="Tipo de periodo"
            value={range.kind === "month" ? "month" : "quincena"}
            onChange={(v) => setKind(v)}
            options={[
              { value: "quincena", label: "Quincena" },
              { value: "month", label: "Mes completo" },
            ]}
          />
          <div className="inline-flex items-center gap-1.5">
            <Button variant="soft" iconOnly aria-label={`Ver ${kindLabel} anterior`} onClick={() => setRange(shiftRange(range, -1))}>
              <ChevronLeft size={20} aria-hidden="true" />
            </Button>
            <span className="min-w-[8.5rem] px-1 text-center text-[13.5px] font-bold text-ink md:min-w-[12rem]" aria-live="polite">
              {rangeLabel(range)}
            </span>
            <Button variant="soft" iconOnly aria-label={`Ver ${kindLabel} siguiente`} onClick={() => setRange(shiftRange(range, 1))}>
              <ChevronRight size={20} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {stale || !summary ? (
          <ScreenSkeleton rows={2} />
        ) : (
          <>
            {/* ---------- 3 KPIs ---------- */}
            <div className="grid gap-4 md:grid-cols-2 md:gap-[18px] lg:grid-cols-[1.55fr_1fr_1fr]">
              <HeroCard className="flex items-center gap-4 md:col-span-2 md:gap-5 lg:col-span-1">
                <Ring value={pctFree ?? 0} size={92} stroke={11} from="#FFFFFF" to="#93C5FD" track="rgba(255,255,255,.16)" label="Parte libre del ingreso">
                  <span className="num text-[22px]">{pctFree == null ? "—" : `${pctFree}%`}</span>
                  <span className="text-[11px] text-white/80">libre</span>
                </Ring>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-white/85">Balance disponible</div>
                  <div className={cn("num text-[22px] whitespace-nowrap sm:text-[26px] xl:text-[32px]", summary.balance < 0 && "text-[#FFB3B9]")}>{balanceText}</div>
                  <div className="mt-1 text-[12.5px] text-white/80">ingresos − pagos fijos pagados − gastos</div>
                </div>
              </HeroCard>
              <Card>
                <IconBubble tone="ok"><Wallet size={20} aria-hidden="true" /></IconBubble>
                <div className="mt-3.5 text-[13px] font-semibold text-ink-2">Ingresos</div>
                <div className="num text-[25px] text-ink">{formatCOP(summary.income)}</div>
                <div className="mt-0.5 text-[12.5px] text-ink-3">
                  {periodIncomes.length === 0 ? "Sin ingresos registrados" : `${periodIncomes.length} ${periodIncomes.length === 1 ? "ingreso" : "ingresos"}`}
                </div>
              </Card>
              <Card>
                <IconBubble tone="blue"><CreditCard size={20} aria-hidden="true" /></IconBubble>
                <div className="mt-3.5 text-[13px] font-semibold text-ink-2">Pagos fijos cubiertos</div>
                <div className="num text-[25px] text-ink">
                  {summary.billsPaidCount}/{summary.billsCount}
                </div>
                <div className="mt-2.5">
                  <Bar pct={summary.billsCount ? (summary.billsPaidCount / summary.billsCount) * 100 : 0} gradient={BLUE_GRADIENT} label={`${summary.billsPaidCount} de ${summary.billsCount} pagos cubiertos`} />
                </div>
              </Card>
            </div>

            <div className="grid items-start gap-4 md:gap-[18px] lg:grid-cols-[1.25fr_1fr]">
              {/* ---------- Pagos fijos ---------- */}
              <Card>
                <CardHeader
                  icon={<Receipt size={20} aria-hidden="true" />}
                  title="Pagos fijos"
                  subtitle="Por fecha de vencimiento"
                  right={
                    <Button variant="soft" onClick={() => setBillModal({ open: true, bill: null })} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
                      Pago
                    </Button>
                  }
                />
                {summary.bills.length === 0 ? (
                  <p className="tile px-3.5 py-4 text-sm text-ink-2">No hay pagos fijos en este periodo. Toca «Pago» para agregar uno.</p>
                ) : (
                  <ul className="grid gap-2.5">
                    {summary.bills.map((s) => {
                      const Icon = billIcon(s.bill.icon, s.bill.category);
                      const differs = s.paid && s.actual != null && s.actual !== s.estimated;
                      return (
                        <li key={s.bill.id} className="tile p-2.5">
                          <div className="flex items-center gap-3">
                            <IconBubble tone={s.paid ? "ok" : "warn"} size={42}><Icon size={20} aria-hidden="true" /></IconBubble>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-bold">{s.bill.name}</div>
                              <div className="tabular text-[12px] text-ink-2">
                                {differs ? `Estimado ${formatCOP(s.estimated)} · real ${formatCOP(s.actual)}` : `${formatCOP(s.paid ? s.amount : s.estimated)} · vence el ${s.bill.due_day}`}
                              </div>
                              {s.paid && s.paidOn ? <div className="text-[11.5px] text-ink-3">Pagado el {formatDateShort(s.paidOn)}</div> : null}
                            </div>
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <Button
                              variant={s.paid ? "ok" : "soft"}
                              aria-pressed={s.paid}
                              onClick={() => void setPaid(s, !s.paid)}
                              icon={s.paid ? <Check size={15} strokeWidth={3} aria-hidden="true" /> : undefined}
                              className="flex-1"
                            >
                              {s.paid ? "Pagado" : "Marcar pagado"}
                            </Button>
                            <Button variant="soft" iconOnly aria-label={`Valor real de ${s.bill.name}`} title="Valor real pagado" onClick={() => setPayModal(s)}>
                              <CircleDollarSign size={18} aria-hidden="true" />
                            </Button>
                            <Button variant="soft" iconOnly aria-label={`Editar ${s.bill.name}`} title="Editar pago fijo" onClick={() => setBillModal({ open: true, bill: s.bill })}>
                              <Pencil size={17} aria-hidden="true" />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {pausedBills.length > 0 ? (
                  <div className="mt-4">
                    <div className="micro mb-2">Pausados</div>
                    <ul className="grid gap-2">
                      {pausedBills.map((b) => (
                        <li key={b.id} className="tile flex items-center gap-3 px-3 py-2 text-sm">
                          <Pause size={16} className="shrink-0 text-ink-3" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate font-semibold text-ink-2">{b.name}</span>
                          <Button variant="soft" size="sm" onClick={() => void reactivate(b)}>Reactivar</Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Card>

              <div className="grid gap-4 md:gap-[18px]">
                {/* ---------- Gastos y compras extras ---------- */}
                <Card>
                  <CardHeader
                    icon={<ShoppingCart size={20} aria-hidden="true" />}
                    tone="red"
                    title="Gastos y compras extras"
                    subtitle={`${formatCOP(summary.expensesTotal)} en total`}
                    right={
                      <Button variant="red" onClick={() => setExpenseModal({ open: true, expense: null })} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
                        Gasto
                      </Button>
                    }
                  />
                  {byCategory.length === 0 ? (
                    <p className="tile px-3.5 py-4 text-sm text-ink-2">Sin gastos en este periodo.</p>
                  ) : (
                    <>
                      <ul className="grid gap-3.5">
                        {byCategory.map(([c, amount]) => {
                          const meta = EXPENSE_META[c as keyof typeof EXPENSE_META] ?? EXPENSE_META.otros;
                          const Icon = meta.icon;
                          return (
                            <li key={c} className="flex items-center gap-3">
                              <IconBubble tone="blue" size={38}><Icon size={18} aria-hidden="true" /></IconBubble>
                              <div className="min-w-0 flex-1">
                                <div className="mb-1.5 flex justify-between gap-2 text-[13.5px]">
                                  <span className="truncate font-semibold">{meta.label}</span>
                                  <b className="tabular shrink-0">{formatCOP(amount)}</b>
                                </div>
                                <Bar pct={(amount / maxCat) * 100} gradient={BLUE_GRADIENT} height={7} label={`${meta.label}: ${formatCOP(amount)}`} />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="micro mt-5 mb-2 border-t border-line pt-4">Movimientos</div>
                      <ul className="grid grid-cols-1 gap-1.5">
                        {(showAllExpenses ? periodExpenses : periodExpenses.slice(0, 5)).map((e) => (
                          <li key={e.id}>
                            <button
                              type="button"
                              onClick={() => setExpenseModal({ open: true, expense: e })}
                              aria-label={`Editar gasto: ${e.description}, ${formatCOP(e.amount)}`}
                              className="press tile flex min-h-12 w-full items-center gap-2.5 px-2.5 py-1.5 text-left text-[13.5px] text-ink"
                            >
                              <MemberAvatar id={e.paid_by} size={28} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold">{e.description}</span>
                                <span className="block text-[11.5px] text-ink-3">{formatDateShort(e.spent_on)}</span>
                              </span>
                              <b className="tabular shrink-0">{formatCOP(e.amount)}</b>
                              <SquarePen size={15} className="shrink-0 text-ink-3" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      {periodExpenses.length > 5 ? (
                        <Button variant="ghost" size="sm" className="mt-1.5 w-full" onClick={() => setShowAllExpenses((v) => !v)}>
                          {showAllExpenses ? "Ver menos" : `Ver los ${periodExpenses.length}`}
                        </Button>
                      ) : null}
                    </>
                  )}
                </Card>

                {/* ---------- Ingresos ---------- */}
                <Card>
                  <CardHeader
                    icon={<ArrowDownRight size={20} aria-hidden="true" />}
                    tone="ok"
                    title="Ingresos"
                    subtitle="Sueldos y quincenas"
                    right={
                      <Button variant="soft" onClick={() => setIncomeModal({ open: true, income: null })} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
                        Ingreso
                      </Button>
                    }
                  />
                  {periodIncomes.length === 0 ? (
                    <p className="tile px-3.5 py-4 text-sm text-ink-2">No hay ingresos en este periodo. Registra el sueldo o la quincena para ver el balance.</p>
                  ) : (
                    <ul className="grid grid-cols-1 gap-1.5">
                      {periodIncomes.map((i) => (
                        <li key={i.id}>
                          <button
                            type="button"
                            onClick={() => setIncomeModal({ open: true, income: i })}
                            aria-label={`Editar ingreso: ${i.source}, ${formatCOP(i.amount)}`}
                            className="press tile flex min-h-12 w-full items-center gap-2.5 px-2.5 py-1.5 text-left text-[13.5px] text-ink"
                          >
                            <MemberAvatar id={i.member_id} size={28} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">{i.source}</span>
                              <span className="block text-[11.5px] text-ink-3">
                                {formatDateShort(i.received_on)} · {PERIOD_LABEL[i.period] ?? i.period}
                              </span>
                            </span>
                            <b className="tabular shrink-0">{formatCOP(i.amount)}</b>
                            <SquarePen size={15} className="shrink-0 text-ink-3" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {pctFree != null && pctFree < 10 ? <Pill tone="warn" className="mt-3">Queda poco del ingreso</Pill> : null}
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      <GastoModal open={expenseModal.open} onClose={() => setExpenseModal((m) => ({ ...m, open: false }))} expense={expenseModal.expense} onSaved={() => void reload()} />
      <IncomeModal open={incomeModal.open} onClose={() => setIncomeModal((m) => ({ ...m, open: false }))} sb={sb} income={incomeModal.income} defaultDate={inRange(today()) ? today() : range.start} onSaved={() => void reload()} />
      <BillModal open={billModal.open} onClose={() => setBillModal((m) => ({ ...m, open: false }))} sb={sb} bill={billModal.bill} onSaved={() => void reload()} />
      <PaymentModal
        open={payModal !== null}
        onClose={() => setPayModal(null)}
        name={payModal?.bill.name ?? ""}
        estimated={payModal?.estimated ?? 0}
        actual={payModal?.actual ?? null}
        paidOn={payModal?.paidOn ?? null}
        onConfirm={async (v) => {
          if (payModal) await setPaid(payModal, true, v);
          setPayModal(null);
        }}
      />
    </>
  );
}
