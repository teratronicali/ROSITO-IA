"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { eventSchema, fieldErrors } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { Sb } from "@/lib/supabase/types";
import type { CalEvent } from "@/lib/calendar";

const TYPES = [
  { value: "birthday", label: "Cumpleaños" },
  { value: "appointment", label: "Cita" },
  { value: "event", label: "Evento" },
] as const;
type EvType = (typeof TYPES)[number]["value"];

/** Crear, editar o borrar un cumpleaños, una cita o un evento familiar (tabla `calendar_events`). */
export function EventModal({
  open,
  onClose,
  sb,
  event,
  defaultDate,
  defaultType = "event",
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  event: CalEvent | null;
  defaultDate: string;
  defaultType?: EvType;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const { everyone, active } = useActiveMember();
  const [type, setType] = useState<EvType>("event");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [memberId, setMemberId] = useState("");
  const [gift, setGift] = useState("");
  const [yearly, setYearly] = useState(false);
  const [remind, setRemind] = useState("3");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t: EvType = event ? (event.event_type === "birthday" || event.event_type === "appointment" ? event.event_type : "event") : defaultType;
    setType(t);
    setTitle(event?.title ?? "");
    setDate(event?.event_date ?? defaultDate);
    setTime(event?.event_time?.slice(0, 5) ?? "");
    setMemberId(event?.member_id ?? "");
    setGift(event?.gift_idea ?? "");
    setYearly(event ? event.is_recurring_yearly : t === "birthday");
    setRemind(String(event?.reminder_days_before ?? 3));
    setNotes(event?.notes ?? "");
    setErrors({});
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, event]);

  const chooseType = (t: EvType) => {
    setType(t);
    if (!event) setYearly(t === "birthday");
    if (t === "birthday") setTime("");
  };

  const save = async () => {
    const parsed = eventSchema.safeParse({ title, event_type: type, event_date: date, event_time: type === "birthday" ? "" : time, member_id: memberId, gift_idea: gift, reminder_days_before: Number(remind), notes });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = {
      title: v.title,
      event_type: v.event_type,
      event_date: v.event_date,
      event_time: v.event_time || null,
      member_id: v.member_id || null,
      gift_idea: v.event_type === "birthday" ? v.gift_idea || null : null,
      is_recurring_yearly: yearly,
      reminder_days_before: v.reminder_days_before,
      notes: v.notes || null,
    };
    if (event) {
      const prev = { title: event.title, event_type: event.event_type, event_date: event.event_date, event_time: event.event_time, member_id: event.member_id, gift_idea: event.gift_idea, is_recurring_yearly: event.is_recurring_yearly, reminder_days_before: event.reminder_days_before, notes: event.notes };
      const res = await sb.from("calendar_events").update(row).eq("id", event.id);
      setSaving(false);
      if (res.error) return fail(res.error);
      onSaved();
      onClose();
      ok(`${v.title}: actualizado`, async () => {
        const back = await sb.from("calendar_events").update(prev).eq("id", event.id);
        if (back.error) fail(back.error);
        onSaved();
      });
      return;
    }
    const res = await sb.from("calendar_events").insert({ ...row, created_by: active?.id ?? null }).select().single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos guardar el evento.");
    const id = res.data.id;
    onSaved();
    onClose();
    ok(`Guardado: ${v.title}`, async () => {
      const back = await sb.from("calendar_events").delete().eq("id", id);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const remove = async () => {
    if (!event) return;
    setSaving(true);
    const res = await sb.from("calendar_events").delete().eq("id", event.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onSaved();
    onClose();
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = event;
    void _id; void _c; void _u;
    ok(`${event.title}: borrado`, async () => {
      const back = await sb.from("calendar_events").insert(rest);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const placeholder = type === "birthday" ? "Ej.: Cumpleaños de la abuela" : type === "appointment" ? "Ej.: Cita con el dentista" : "Ej.: Paseo familiar";

  return (
    <Modal open={open} onClose={onClose} title={event ? "Editar" : "Nuevo en el calendario"} maxWidth="max-w-[500px]">
      <div className="grid gap-4">
        <div role="group" aria-label="Tipo" className="grid grid-cols-3 gap-2">
          {TYPES.map((t) => (
            <button key={t.value} type="button" aria-pressed={type === t.value} onClick={() => chooseType(t.value)} className={cn("press min-h-12 rounded-2xl border text-[13.5px] font-bold", type === t.value ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}>
              {t.label}
            </button>
          ))}
        </div>
        <Field label="Nombre" error={errors.title}>
          {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder={placeholder} />}
        </Field>
        <div className={cn("grid gap-3", type !== "birthday" && "sm:grid-cols-2")}>
          <Field label={type === "birthday" ? "Fecha de nacimiento o primer cumpleaños" : "Fecha"} error={errors.event_date}>
            {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          {type !== "birthday" ? (
            <Field label="Hora (opcional)" error={errors.event_time}>
              {({ id, describedBy, invalid }) => <Input id={id} type="time" aria-describedby={describedBy} invalid={invalid} value={time} onChange={(e) => setTime(e.target.value)} />}
            </Field>
          ) : null}
        </div>
        <Field label={type === "birthday" ? "¿De quién de la familia? (opcional)" : "¿Con quién? (opcional)"}>
          {({ id }) => (
            <Select id={id} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              <option value="">Nadie en particular</option>
              {everyone.map((m) => (
                <option key={m.id} value={m.id}>{m.display_name}</option>
              ))}
            </Select>
          )}
        </Field>
        {type === "birthday" ? (
          <Field label="Idea de regalo (opcional)">
            {({ id }) => <Input id={id} value={gift} onChange={(e) => setGift(e.target.value)} maxLength={200} placeholder="Ej.: libro de cocina" />}
          </Field>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Recordar (días antes)" error={errors.reminder_days_before}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={remind} onChange={(e) => setRemind(e.target.value.replace(/\D/g, "").slice(0, 2))} />}
          </Field>
          <Field label="Nota (opcional)">
            {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
          </Field>
        </div>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="size-5 accent-[var(--brand-blue)]" />
          Se repite cada año
        </label>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {event ? "Guardar cambios" : "Guardar"}
        </Button>
        {event ? (
          confirmDelete ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
              <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
