"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { fieldErrors, workoutSchema } from "@/lib/schemas";
import { DAY_LONG } from "@/lib/entrenos";
import { cn } from "@/lib/utils";
import type { Sb } from "@/lib/supabase/types";
import type { Workout } from "@/lib/data/types";

const SUGGESTIONS = ["Fuerza", "Cardio", "Piernas", "Yoga", "Caminata", "HIIT", "Natación", "Ciclismo"];

/** Crear, editar o borrar el entreno de un integrante en un día de la semana. */
export function WorkoutModal({
  open,
  onClose,
  sb,
  memberId,
  memberName,
  weekStart,
  day,
  workout,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  memberId: string;
  memberName: string;
  weekStart: string;
  /** 1 = lunes … 7 = domingo. */
  day: number;
  workout: Workout | null;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const [type, setType] = useState("");
  const [duration, setDuration] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(workout?.workout_type ?? "");
    setDuration(workout?.duration_minutes ? String(workout.duration_minutes) : "");
    setDetails(workout?.details ?? "");
    setErrors({});
    setConfirmDelete(false);
  }, [open, workout]);

  const save = async () => {
    const parsed = workoutSchema.safeParse({ workout_type: type, duration_minutes: duration ? Number(duration) : null, details });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { workout_type: v.workout_type, duration_minutes: v.duration_minutes, details: v.details || null };
    if (workout) {
      const prev = { workout_type: workout.workout_type, duration_minutes: workout.duration_minutes, details: workout.details };
      const res = await sb.from("workout_plans").update(row).eq("id", workout.id);
      setSaving(false);
      if (res.error) return fail(res.error);
      onSaved();
      onClose();
      ok(`${memberName}: entreno actualizado`, async () => {
        const back = await sb.from("workout_plans").update(prev).eq("id", workout.id);
        if (back.error) fail(back.error);
        onSaved();
      });
      return;
    }
    const res = await sb.from("workout_plans").insert({ ...row, member_id: memberId, week_start: weekStart, day_of_week: day }).select().single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos guardar el entreno.");
    const id = res.data.id;
    onSaved();
    onClose();
    ok(`${memberName}: ${v.workout_type} el ${DAY_LONG[day - 1]}`, async () => {
      const back = await sb.from("workout_plans").delete().eq("id", id);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const remove = async () => {
    if (!workout) return;
    setSaving(true);
    const res = await sb.from("workout_plans").delete().eq("id", workout.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onSaved();
    onClose();
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = workout;
    void _id; void _c; void _u;
    ok(`${memberName}: entreno borrado`, async () => {
      const back = await sb.from("workout_plans").insert(rest);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={workout ? "Editar entreno" : "Nuevo entreno"} description={`${memberName} · ${DAY_LONG[day - 1]}`}>
      <div className="grid gap-4">
        <Field label="¿Qué entreno es?" error={errors.workout_type}>
          {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={type} onChange={(e) => setType(e.target.value)} maxLength={60} placeholder="Ej.: Fuerza tren superior" />}
        </Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sugerencias">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => setType(s)} aria-pressed={type === s} className={cn("press min-h-11 rounded-full border px-3.5 text-[13px] font-bold", type === s ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}>
              {s}
            </button>
          ))}
        </div>
        <Field label="Duración (minutos)" error={errors.duration_minutes}>
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="45" />}
        </Field>
        <Field label="Detalles (opcional)" error={errors.details}>
          {({ id }) => <Input id={id} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={300} placeholder="Series, ruta, notas…" />}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {workout ? "Guardar cambios" : "Guardar entreno"}
        </Button>
        {workout ? (
          confirmDelete ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
              <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar entreno</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
