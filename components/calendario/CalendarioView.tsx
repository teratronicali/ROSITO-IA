"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, CreditCard, Gift, HeartPulse, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, IconBubble } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Ring } from "@/components/ui/Ring";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { EventModal } from "@/components/calendario/EventModal";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useNow } from "@/lib/hooks/useNow";
import { CALENDARIO_TABLES, fetchCalendario, type CalendarioData } from "@/lib/data/calendario";
import { itemsForMonth, nextBirthdays, type CalEvent, type CalItem, type CalKind } from "@/lib/calendar";
import { addDays, dateFromIso, endOfMonth, isoWeekday, startOfMonth, today } from "@/lib/dates";
import { formatCOP, formatDateLong, formatMonthYear, formatRelativeDays } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND: Record<CalKind, { color: string; label: string; tone: "red" | "blue" | "warn" | "sky"; icon: typeof Gift }> = {
  birthday: { color: "#E63946", label: "Cumpleaños", tone: "red", icon: Gift },
  appointment: { color: "#3B82F6", label: "Citas", tone: "blue", icon: HeartPulse },
  payment: { color: "#F59E0B", label: "Pagos", tone: "warn", icon: CreditCard },
  event: { color: "#38BDF8", label: "Eventos", tone: "sky", icon: CalendarDays },
};
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function CalendarioView({ initial, initialError, nowIso }: { initial: CalendarioData | null; initialError: string | null; nowIso: string }) {
  useNow(nowIso);
  const { data, error, loading, reload, sb } = useLiveData(initial, fetchCalendario, CALENDARIO_TABLES, initialError);
  const todayIso = today();
  const [monthStart, setMonthStart] = useState(() => startOfMonth(todayIso));
  const [sel, setSel] = useState(todayIso);
  const [modal, setModal] = useState<{ open: boolean; event: CalEvent | null }>({ open: false, event: null });

  const input = useMemo(
    () =>
      data
        ? {
            events: data.events,
            appointments: data.appointments,
            bills: data.bills,
            payments: data.payments,
            members: data.members,
            petName: (id: string | null) => data.pets.find((p) => p.id === id)?.name ?? null,
            formatMoney: formatCOP,
          }
        : null,
    [data],
  );
  const items = useMemo(() => (input ? itemsForMonth(monthStart, input) : []), [input, monthStart]);
  const birthdays = useMemo(() => (input ? nextBirthdays(input, todayIso) : []), [input, todayIso]);

  const header = <PageHeader title="Calendario familiar" subtitle="Cumpleaños, citas y pagos" />;
  if (!data || !input) {
    return (
      <>
        {header}
        {loading && !error ? <ScreenSkeleton rows={2} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }

  const goMonth = (target: string) => {
    setMonthStart(target);
    setSel(startOfMonth(todayIso) === target ? todayIso : target);
  };
  const shiftMonth = (dir: -1 | 1) => goMonth(startOfMonth(dir < 0 ? addDays(monthStart, -1) : addDays(endOfMonth(monthStart), 1)));

  const lead = isoWeekday(monthStart) - 1;
  const lastDay = Number(endOfMonth(monthStart).slice(8));
  const byDay = new Map<string, CalItem[]>();
  for (const it of items) byDay.set(it.date, [...(byDay.get(it.date) ?? []), it]);
  const dayItems = byDay.get(sel) ?? [];
  const eventById = (id: string) => data.events.find((e) => e.id === id) ?? null;

  const itemAction = (it: CalItem) => {
    if (it.source === "event") {
      const ev = eventById(it.refId);
      return ev ? (
        <Button variant="soft" iconOnly aria-label={`Editar ${it.title}`} onClick={() => setModal({ open: true, event: ev })}>
          <Pencil size={17} aria-hidden="true" />
        </Button>
      ) : null;
    }
    const href = it.source === "bill" ? "/finanzas" : it.source === "member" ? "/ajustes" : data.appointments.find((a) => a.id === it.refId)?.pet_id ? "/perras" : "/nina";
    const label = it.source === "bill" ? "Ver en Finanzas" : it.source === "member" ? "Editar en Ajustes" : "Ver cita";
    return (
      <Link href={href} className="press inline-flex min-h-11 shrink-0 items-center rounded-full border border-line bg-solid px-3.5 text-[12.5px] font-bold text-ink no-underline">
        {label}
      </Link>
    );
  };

  return (
    <>
      {header}
      <div className="grid items-start gap-4 md:gap-[18px] lg:grid-cols-[1.6fr_1fr]">
        <Card className="md:!p-[22px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="soft" iconOnly aria-label="Mes anterior" onClick={() => shiftMonth(-1)}>
                <ChevronLeft size={20} aria-hidden="true" />
              </Button>
              <h2 className="title min-w-[7.5rem] px-1 text-center text-[17px]" aria-live="polite">
                {cap(formatMonthYear(monthStart))}
              </h2>
              <Button variant="soft" iconOnly aria-label="Mes siguiente" onClick={() => shiftMonth(1)}>
                <ChevronRight size={20} aria-hidden="true" />
              </Button>
              {startOfMonth(todayIso) !== monthStart ? (
                <Button variant="ghost" size="sm" onClick={() => goMonth(startOfMonth(todayIso))}>
                  Hoy
                </Button>
              ) : null}
            </div>
            <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] font-semibold text-ink-2" aria-label="Leyenda">
              {(Object.keys(KIND) as CalKind[]).map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5">
                  <i className="size-2 rounded-full" style={{ background: KIND[k].color }} aria-hidden="true" />
                  {KIND[k].label}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-7 gap-1 md:gap-[7px]">
            {WEEKDAYS.map((w, i) => (
              <div key={`${w}${i}`} className="pb-1 text-center text-xs font-bold text-ink-3" aria-hidden="true">
                {w}
              </div>
            ))}
            {Array.from({ length: lead }, (_, i) => (
              <div key={`o${i}`} />
            ))}
            {Array.from({ length: lastDay }, (_, i) => i + 1).map((n) => {
              const iso = `${monthStart.slice(0, 8)}${String(n).padStart(2, "0")}`;
              const list = byDay.get(iso) ?? [];
              const kinds = Array.from(new Set(list.map((x) => x.kind)));
              const on = iso === sel;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSel(iso)}
                  aria-pressed={on}
                  aria-label={`${formatDateLong(iso)}${list.length ? `, ${list.length} ${list.length === 1 ? "cosa" : "cosas"}` : ""}${isToday ? ", hoy" : ""}`}
                  className={cn(
                    "press tile flex h-12 min-w-0 flex-col items-center justify-between rounded-2xl p-1 md:h-[72px] md:items-start md:p-2",
                    on ? "!border-transparent !bg-[image:var(--brand-blue-gradient)] text-white" : isToday ? "!bg-blue-soft text-blue-text" : "text-ink",
                  )}
                >
                  <span className="tabular text-[14.5px] font-bold">{n}</span>
                  <span className="flex min-h-[7px] gap-[3px]" aria-hidden="true">
                    {kinds.map((k) => (
                      <i key={k} className="size-[7px] rounded-full" style={{ background: KIND[k].color, boxShadow: on ? "0 0 0 1.5px #fff" : "none" }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="grid gap-4 md:gap-[18px]">
          <Card>
            <CardHeader
              icon={<CalendarDays size={20} aria-hidden="true" />}
              title={cap(formatDateLong(sel))}
              subtitle={sel === todayIso ? "Hoy" : formatRelativeDays(sel, todayIso)}
              right={
                <Button variant="red" iconOnly aria-label="Agregar en este día" onClick={() => setModal({ open: true, event: null })}>
                  <Plus size={19} strokeWidth={3} aria-hidden="true" />
                </Button>
              }
            />
            {dayItems.length === 0 ? (
              <p className="tile px-3.5 py-4 text-sm text-ink-2">Día libre. Un buen día para descansar.</p>
            ) : (
              <ul className="grid gap-2.5">
                {dayItems.map((it) => {
                  const k = KIND[it.kind];
                  const Icon = k.icon;
                  return (
                    <li key={it.key} className="tile flex items-center gap-3 p-2.5">
                      <IconBubble tone={k.tone}>
                        <Icon size={19} aria-hidden="true" />
                      </IconBubble>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold break-words">{it.title}</div>
                        <div className="text-[12.5px] text-ink-2">
                          {it.time ? `${it.time} · ` : ""}
                          {it.note}
                        </div>
                      </div>
                      {itemAction(it)}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader icon={<Gift size={20} aria-hidden="true" />} tone="red" title="Próximos cumpleaños" subtitle="Con cuenta regresiva" />
            {birthdays.length === 0 ? (
              <p className="tile px-3.5 py-4 text-sm text-ink-2">Aún no hay cumpleaños. Agrégalos con el botón «+» del día, o la fecha de nacimiento en Ajustes.</p>
            ) : (
              <ul className="grid gap-3">
                {birthdays.map((b) => {
                  const ev = b.source === "event" ? eventById(b.refId) : null;
                  return (
                    <li key={b.key} className="flex items-center gap-3.5">
                      <Ring value={Math.max(4, 100 - (b.days / 365) * 100)} size={62} stroke={6} from="#FF8A93" to="#E63946" label={`Faltan ${b.days} días`}>
                        <span className="num text-[18px] leading-none text-ink">{b.days}</span>
                        <span className="text-[10.5px] text-ink-3">{b.days === 1 ? "día" : "días"}</span>
                      </Ring>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold break-words">{b.title}</div>
                        <div className="text-[12.5px] text-ink-2">
                          {b.days === 0 ? "¡Es hoy!" : formatRelativeDays(b.date, todayIso)} · {dateFromIso(b.date).getDate()} de {formatMonthYear(b.date).split(" de ")[0]}
                        </div>
                        <div className="text-[12.5px] text-ink-3">{b.gift ? `Regalo: ${b.gift}` : b.note}</div>
                      </div>
                      {ev ? (
                        <Button variant="soft" iconOnly aria-label={`Editar ${b.title}`} onClick={() => setModal({ open: true, event: ev })}>
                          <Pencil size={17} aria-hidden="true" />
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <EventModal open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} sb={sb} event={modal.event} defaultDate={sel} onSaved={() => void reload()} />
    </>
  );
}
