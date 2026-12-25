"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, SquarePen, Wallet } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { MemberAvatar } from "@/components/avatars/MemberAvatar";
import { IncomeModal, PERIOD_LABEL } from "@/components/finanzas/IncomeModal";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { addDays, endOfMonth, startOfMonth, today } from "@/lib/dates";
import { formatCOP, formatDateShort, formatMonthYear } from "@/lib/format";
import { must } from "@/lib/data/util";
import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";

type Income = Tables<"income_entries">;

/** Sueldos y quincenas del mes (income_entries): los mismos que cuentan en Finanzas. */
export function SueldosCard() {
  const [month, setMonth] = useState(() => startOfMonth(today()));
  const [modal, setModal] = useState<{ open: boolean; income: Income | null }>({ open: false, income: null });
  const fetcher = async (sb: Sb): Promise<{ month: string; rows: Income[] }> => ({
    month,
    rows: must(await sb.from("income_entries").select("*").gte("received_on", month).lte("received_on", endOfMonth(month)).order("received_on", { ascending: false })),
  });
  const { data, error, reload, sb } = useLiveData<{ month: string; rows: Income[] }>(null, fetcher, ["income_entries"]);
  const go = (dir: -1 | 1) => setMonth(startOfMonth(dir < 0 ? addDays(month, -1) : addDays(endOfMonth(month), 1)));
  useEffect(() => {
    if (data && data.month !== month) void reload();
    // solo cuando cambia el mes navegado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);
  const stale = !data || data.month !== month;
  const total = !stale ? data.rows.reduce((a, r) => a + Number(r.amount), 0) : 0;

  return (
    <Card className="md:!p-[22px]">
      <CardHeader
        icon={<Wallet size={20} aria-hidden="true" />}
        tone="ok"
        title="Sueldos y quincenas"
        subtitle={!stale ? `${formatCOP(total)} en el mes` : "Cargando…"}
        right={
          <Button variant="soft" onClick={() => setModal({ open: true, income: null })} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
            Ingreso
          </Button>
        }
      />
      <div className="mb-3 inline-flex items-center gap-1.5">
        <Button variant="soft" iconOnly aria-label="Mes anterior" onClick={() => go(-1)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </Button>
        <span className="min-w-[10rem] px-1 text-center text-[13.5px] font-bold capitalize">{formatMonthYear(month)}</span>
        <Button variant="soft" iconOnly aria-label="Mes siguiente" onClick={() => go(1)}>
          <ChevronRight size={20} aria-hidden="true" />
        </Button>
      </div>
      {error && !data ? (
        <p role="alert" className="tile px-3.5 py-4 text-sm text-red-text">{error}</p>
      ) : stale ? (
        <Skeleton className="h-24 w-full rounded-[18px]" />
      ) : data.rows.length === 0 ? (
        <p className="tile px-3.5 py-4 text-sm text-ink-2">No hay ingresos este mes. Registra el sueldo o la quincena con el botón «Ingreso».</p>
      ) : (
        <ul className="grid grid-cols-1 gap-1.5">
          {data.rows.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => setModal({ open: true, income: i })}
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
      <p className="mt-3 text-[12.5px] text-ink-3">
        Estos ingresos son los mismos de <Link href="/finanzas" className="font-semibold text-blue-text">Finanzas</Link>.
      </p>
      <IncomeModal open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} sb={sb} income={modal.income} defaultDate={startOfMonth(today()) === month ? today() : month} onSaved={() => void reload()} />
    </Card>
  );
}
