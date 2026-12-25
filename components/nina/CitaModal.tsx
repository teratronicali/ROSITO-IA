"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { appointmentSchema, fieldErrors } from "@/lib/schemas";
import { isoDayOf, today, toBogotaLocal } from "@/lib/dates";
import type { Sb } from "@/lib/supabase/types";
import type { Appointment } from "@/lib/data/types";

export const KIND_LABEL: Record<string, string> = {
  consulta: "Consulta",
  control: "Control",
  vacuna: "Vacuna",
  odontologia: "Odontología",
  veterinaria: "Veterinaria",
  otro: "Otro",
};
const KINDS = ["consulta", "control", "vacuna", "odontologia", "otro"] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** Crear o editar una cita de la niña (hora de Bogotá, UTC−5). */
export function CitaModal({
  open,
  onClose,
  sb,
  memberId,
  appointment,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  /** Integrante (la niña) a quien pertenece la cita. */
  memberId: string | null;
  appointment: Appointment | null;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const { active } = useActiveMember();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<string>("consulta");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [location, setLocation] = useState("");
  const [doctor, setDoctor] = useState("");
  const [notes, setNotes] = useState("");
  const [remind, setRemind] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(appointment?.title ?? "");
    setKind(appointment?.kind ?? "consulta");
    if (appointment) {
      const local = toBogotaLocal(appointment.scheduled_at);
      setDate(isoDayOf(appointment.scheduled_at));
      setTime(`${pad(local.getHours())}:${pad(local.getMinutes())}`);
    } else {
      setDate(today());
      setTime("09:00");
    }
    setLocation(appointment?.location ?? "");
    setDoctor(appointment?.doctor ?? "");
    setNotes(appointment?.notes ?? "");
    setRemind(String(appointment?.reminder_days_before ?? 1));
    setErrors({});
  }, [open, appointment]);

  const save = async () => {
    if (!memberId) {
      fail("No hay un perfil de la niña al que asignar la cita.");
      return;
    }
    const parsed = appointmentSchema.safeParse({ title, kind, date, time, location, doctor, notes, reminder_days_before: Number(remind) });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = {
      title: v.title,
      kind: v.kind,
      scheduled_at: `${v.date}T${v.time}:00-05:00`,
      location: v.location || null,
      doctor: v.doctor || null,
      notes: v.notes || null,
      reminder_days_before: v.reminder_days_before,
    };
    const res = appointment
      ? await sb.from("medical_appointments").update(row).eq("id", appointment.id)
      : await sb.from("medical_appointments").insert({ ...row, member_id: memberId, created_by: active?.id ?? null });
    setSaving(false);
    if (res.error) {
      fail(res.error);
      return;
    }
    ok(appointment ? `${row.title}: cita actualizada` : `Cita guardada: ${row.title}`);
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={appointment ? "Editar cita" : "Nueva cita"} description="Para la niña: consultas, controles y vacunas.">
      <div className="grid gap-4">
        <Field label="¿De qué es?" error={errors.title}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Control de crecimiento" maxLength={100} />
          )}
        </Field>
        <Field label="Tipo">
          {({ id }) => (
            <Select id={id} value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" error={errors.date}>
            {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          <Field label="Hora" error={errors.time}>
            {({ id, describedBy, invalid }) => <Input id={id} type="time" aria-describedby={describedBy} invalid={invalid} value={time} onChange={(e) => setTime(e.target.value)} />}
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Médico (opcional)">
            {({ id }) => <Input id={id} value={doctor} onChange={(e) => setDoctor(e.target.value)} maxLength={120} />}
          </Field>
          <Field label="Lugar (opcional)">
            {({ id }) => <Input id={id} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} />}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Recordar (días antes)" error={errors.reminder_days_before}>
            {({ id, describedBy, invalid }) => (
              <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={remind} onChange={(e) => setRemind(e.target.value.replace(/\D/g, ""))} />
            )}
          </Field>
          <Field label="Nota (opcional)">
            {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
          </Field>
        </div>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {appointment ? "Guardar cambios" : "Guardar cita"}
        </Button>
      </div>
    </Modal>
  );
}
