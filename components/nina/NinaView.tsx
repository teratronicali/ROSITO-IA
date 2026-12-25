"use client";

import { useMemo, useState } from "react";
import { Baby, CalendarPlus, Check, Package, Pencil, StickyNote, Stethoscope, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, HeroCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Ring } from "@/components/ui/Ring";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Avatar } from "@/components/avatars/Avatar";
import { CitaModal, KIND_LABEL } from "@/components/nina/CitaModal";
import { ProfileModal } from "@/components/nina/ProfileModal";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useNow } from "@/lib/hooks/useNow";
import { useNinaActions } from "@/lib/actions/useNinaActions";
import { fetchNina, type NinaData } from "@/lib/data/nina";
import { diffDays, isoDayOf, today } from "@/lib/dates";
import { formatDateShort, formatRelativeDays, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Appointment } from "@/lib/data/types";

const TABLES = ["child_profiles", "diaper_inventory", "medical_appointments", "shopping_list_items", "family_members"];

function ageText(birth: string | null, from: string): string | null {
  if (!birth) return null;
  const days = diffDays(birth, from);
  if (days < 0) return null;
  const months = Math.floor(days / 30.44);
  if (months < 24) return `${months} ${months === 1 ? "mes" : "meses"}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} ${years === 1 ? "año" : "años"}${rest ? ` y ${rest} ${rest === 1 ? "mes" : "meses"}` : ""}`;
}

export function NinaView({ initial, initialError, nowIso }: { initial: NinaData | null; initialError: string | null; nowIso: string }) {
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, fetchNina, TABLES, initialError);
  useNow(nowIso);
  const { everyone } = useActiveMember();
  const actions = useNinaActions({ sb, update: (fn) => setData(fn), reload });
  const [citaOpen, setCitaOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const day = today();
  const { upcoming, past } = useMemo(() => {
    const list = data?.appointments ?? [];
    const up = list.filter((a) => a.status === "scheduled" && isoDayOf(a.scheduled_at) >= day).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    const rest = list.filter((a) => !up.includes(a)).sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at));
    return { upcoming: up, past: rest };
  }, [data?.appointments, day]);

  const header = <PageHeader title="Niña" subtitle="Pañales, citas y notas" />;
  if (!data) {
    return (
      <>
        {header}
        {loading && !error ? <ScreenSkeleton rows={2} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }

  const member = everyone.find((m) => m.id === data.childMemberId) ?? everyone.find((m) => m.role === "child") ?? null;
  const ring = member?.ring_color ?? "#38BDF8";
  const { profile, diaper } = data;
  const low = diaper ? diaper.quantity <= diaper.low_threshold : false;
  const inList = diaper ? data.shopping.some((s) => s.source === "diapers" && s.name.toLowerCase() === `pañales talla ${diaper.size}`.toLowerCase()) : false;
  const cap = diaper ? Math.max(diaper.quantity, diaper.units_per_pack + diaper.low_threshold, 1) : 1;
  const age = ageText(profile?.birth_date ?? null, day);

  const openCita = (a: Appointment | null) => {
    setEditing(a);
    setCitaOpen(true);
  };

  return (
    <>
      {header}
      <div className="grid gap-4 md:gap-[18px]">
        <HeroCard className="flex items-center gap-4 md:gap-5">
          <span className="anim-float inline-flex">
            <Avatar src={member?.src ?? null} name={profile?.name ?? member?.display_name ?? "Niña"} initials={member?.initials} ring={ring} size={84} ringWidth={4} glow />
          </span>
          <div className="min-w-0 flex-1">
            <div className="title text-[24px] leading-tight md:text-[30px]">{profile?.name ?? member?.display_name ?? "La niña"}</div>
            <div className="mt-1 text-sm text-white/85">
              {[age, profile?.diaper_size ? `Pañal talla ${profile.diaper_size}` : null, profile?.pediatrician ? `Pediatra: ${profile.pediatrician}` : null].filter(Boolean).join(" · ") || "Completa su perfil para ver más aquí."}
            </div>
          </div>
          <Button variant="soft" iconOnly aria-label="Editar perfil y notas" onClick={() => setProfileOpen(true)} className="!border-white/20 !bg-white/15 !text-white">
            <Pencil size={18} aria-hidden="true" />
          </Button>
        </HeroCard>

        <div className="grid items-start gap-4 md:grid-cols-[1.25fr_1fr] md:gap-[18px]">
          <Card className="md:!p-[26px]">
            <CardHeader
              icon={<Baby size={20} aria-hidden="true" />}
              tone="sky"
              title="Pañales"
              subtitle={diaper ? `Talla ${diaper.size} · aviso cuando queden ${diaper.low_threshold}` : "Sin inventario de pañales"}
              right={diaper ? <Pill tone={low ? "warn" : "ok"}>{low ? "Quedan pocos" : "Bien surtido"}</Pill> : undefined}
            />
            {diaper ? (
              <>
                <div className="flex justify-center pt-3 pb-5">
                  <Ring value={(diaper.quantity / cap) * 100} size={210} stroke={18} from={low ? "#FBBF24" : "#38BDF8"} to={low ? "#F97316" : "#1D4ED8"} label="Pañales">
                    <span key={diaper.quantity} className="num anim-pop text-[64px] leading-none text-ink">
                      {diaper.quantity}
                    </span>
                    <span className="mt-1.5 text-[13.5px] font-semibold text-ink-2">{diaper.quantity === 1 ? "pañal" : "pañales"}</span>
                  </Ring>
                </div>
                <div className="flex gap-2.5">
                  <Button variant="soft" size="xl" className="flex-1 text-[17px]" disabled={diaper.quantity <= 0} onClick={() => void actions.adjustDiapers(diaper, -1)} aria-label="Usar un pañal">
                    −1
                  </Button>
                  <Button variant="blue" size="xl" className="flex-[1.6]" onClick={() => void actions.adjustDiapers(diaper, diaper.units_per_pack)} icon={<Package size={19} aria-hidden="true" />}>
                    +Paquete
                  </Button>
                </div>
                {low ? (
                  <Button
                    variant={inList ? "ok" : "red"}
                    size="lg"
                    className="mt-2.5 w-full"
                    disabled={inList}
                    onClick={() => void actions.sendDiapersToShopping(diaper)}
                    icon={inList ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : undefined}
                  >
                    {inList ? "Ya están en la lista" : "Pasar a la lista de mercado"}
                  </Button>
                ) : null}
              </>
            ) : (
              <EmptyState className="!border-0 !bg-transparent !shadow-none" icon={<Package size={28} aria-hidden="true" />} title="Falta registrar los pañales" description="Indica la talla en el perfil para empezar a llevar el stock." action={<Button variant="blue" onClick={() => setProfileOpen(true)}>Abrir perfil</Button>} />
            )}
          </Card>

          <div className="grid gap-4 md:gap-[18px]">
            <Card>
              <CardHeader
                icon={<Stethoscope size={20} aria-hidden="true" />}
                tone="red"
                title="Citas y vacunas"
                subtitle={upcoming.length ? `${upcoming.length} ${upcoming.length === 1 ? "próxima" : "próximas"}` : "Sin citas próximas"}
                right={
                  <Button variant="red" onClick={() => openCita(null)} disabled={!data.childMemberId} icon={<CalendarPlus size={17} aria-hidden="true" />}>
                    Nueva
                  </Button>
                }
              />
              {!data.childMemberId ? <p className="mb-3 text-sm text-ink-2">Falta el integrante «niña» en la familia para guardar citas.</p> : null}
              {upcoming.length === 0 ? (
                <p className="tile px-3.5 py-4 text-sm text-ink-2">No hay citas programadas. Toca «Nueva» para agregar una.</p>
              ) : (
                <ul className="grid gap-2.5">
                  {upcoming.map((a) => (
                    <AppointmentRow key={a.id} a={a} day={day} onEdit={() => openCita(a)} onDone={() => void actions.setAppointmentStatus(a, "done")} onCancel={() => void actions.setAppointmentStatus(a, "cancelled")} />
                  ))}
                </ul>
              )}
              {past.length > 0 ? (
                <>
                  <div className="micro mt-5 mb-2">Anteriores</div>
                  <ul className="grid gap-2">
                    {past.slice(0, 8).map((a) => (
                      <li key={a.id} className="tile flex items-center gap-3 px-3.5 py-2.5 text-sm">
                        <div className="min-w-0 flex-1">
                          <div className={cn("truncate font-bold", a.status === "cancelled" && "line-through opacity-70")}>{a.title}</div>
                          <div className="text-xs text-ink-2">
                            {formatDateShort(isoDayOf(a.scheduled_at))} · {KIND_LABEL[a.kind] ?? a.kind}
                          </div>
                        </div>
                        {a.status === "done" ? <Pill tone="ok">Hecha</Pill> : a.status === "cancelled" ? <Pill tone="neutral">Cancelada</Pill> : (
                          <Button variant="soft" onClick={() => void actions.setAppointmentStatus(a, "done")}>Marcar hecha</Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Card>

            <Card>
              <CardHeader icon={<StickyNote size={20} aria-hidden="true" />} tone="warn" title="Notas rápidas" right={<Button variant="soft" iconOnly aria-label="Editar notas" onClick={() => setProfileOpen(true)}><Pencil size={17} aria-hidden="true" /></Button>} />
              {profile?.notes?.trim() ? (
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink-2">{profile.notes}</p>
              ) : (
                <p className="text-sm text-ink-3">Sin notas todavía: talla, pediatra, alergias u observaciones.</p>
              )}
            </Card>
          </div>
        </div>
      </div>

      <CitaModal open={citaOpen} onClose={() => setCitaOpen(false)} sb={sb} memberId={data.childMemberId} appointment={editing} onSaved={() => void reload()} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} sb={sb} profile={profile} diaper={diaper} childMemberId={data.childMemberId} onSaved={() => void reload()} />
    </>
  );
}

function AppointmentRow({ a, day, onEdit, onDone, onCancel }: { a: Appointment; day: string; onEdit: () => void; onDone: () => void; onCancel: () => void }) {
  const date = isoDayOf(a.scheduled_at);
  const soon = diffDays(day, date) <= a.reminder_days_before;
  return (
    <li className="tile p-3.5">
      <div className="flex items-start gap-3">
        <div className={cn("w-[50px] shrink-0 rounded-[14px] py-1.5 text-center", soon ? "bg-warn-soft text-warn" : "bg-blue-soft text-blue-text")}>
          <div className="num text-[17px] leading-tight">{formatDateShort(date).split(" ")[0]}</div>
          <div className="text-[11px] font-bold">{formatDateShort(date).split(" ")[1]}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-bold">{a.title}</div>
          <div className="text-[12.5px] text-ink-2">
            {formatRelativeDays(date, day)} · {formatTime(a.scheduled_at)} · {KIND_LABEL[a.kind] ?? a.kind}
          </div>
          {a.doctor || a.location ? <div className="text-xs text-ink-3">{[a.doctor, a.location].filter(Boolean).join(" · ")}</div> : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="ok" onClick={onDone} icon={<Check size={16} strokeWidth={3} aria-hidden="true" />}>
          Hecha
        </Button>
        <Button variant="soft" onClick={onEdit} icon={<Pencil size={15} aria-hidden="true" />}>
          Editar
        </Button>
        <Button variant="soft" onClick={onCancel} icon={<X size={16} aria-hidden="true" />}>
          Cancelar cita
        </Button>
      </div>
    </li>
  );
}
