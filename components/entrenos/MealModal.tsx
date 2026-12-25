"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { fieldErrors, mealSchema } from "@/lib/schemas";
import { DAY_LONG, MEAL_LABEL, type MealType } from "@/lib/entrenos";
import type { Sb } from "@/lib/supabase/types";
import type { Meal } from "@/lib/data/types";

/** Ingredientes: uno por línea o separados por coma. */
const parseIngredients = (text: string) =>
  Array.from(new Set(text.split(/[\n,]/).map((s) => s.trim()).filter(Boolean))).slice(0, 40);

/** Crear, editar o borrar una comida del plan semanal. */
export function MealModal({
  open,
  onClose,
  sb,
  weekStart,
  day,
  mealType,
  meal,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  weekStart: string;
  day: number;
  mealType: MealType;
  meal: Meal | null;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const { active } = useActiveMember();
  const [title, setTitle] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(meal?.title ?? "");
    setIngredients((meal?.ingredients ?? []).join("\n"));
    setNotes(meal?.notes ?? "");
    setErrors({});
    setConfirmDelete(false);
  }, [open, meal]);

  const save = async () => {
    const parsed = mealSchema.safeParse({ title, ingredients, notes });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { title: v.title, ingredients: parseIngredients(v.ingredients), notes: v.notes || null };
    if (meal) {
      const prev = { title: meal.title, ingredients: meal.ingredients, notes: meal.notes };
      const res = await sb.from("meal_plans").update(row).eq("id", meal.id);
      setSaving(false);
      if (res.error) return fail(res.error);
      onSaved();
      onClose();
      ok(`${MEAL_LABEL[mealType]}: ${v.title}`, async () => {
        const back = await sb.from("meal_plans").update(prev).eq("id", meal.id);
        if (back.error) fail(back.error);
        onSaved();
      });
      return;
    }
    const res = await sb.from("meal_plans").insert({ ...row, week_start: weekStart, day_of_week: day, meal_type: mealType, created_by: active?.id ?? null }).select().single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos guardar la comida.");
    const id = res.data.id;
    onSaved();
    onClose();
    ok(`${MEAL_LABEL[mealType]} del ${DAY_LONG[day - 1]}: ${v.title}`, async () => {
      const back = await sb.from("meal_plans").delete().eq("id", id);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const remove = async () => {
    if (!meal) return;
    setSaving(true);
    const res = await sb.from("meal_plans").delete().eq("id", meal.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onSaved();
    onClose();
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = meal;
    void _id; void _c; void _u;
    ok(`${MEAL_LABEL[mealType]} borrado`, async () => {
      const back = await sb.from("meal_plans").insert(rest);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={meal ? `Editar ${MEAL_LABEL[mealType].toLowerCase()}` : `Nuevo ${MEAL_LABEL[mealType].toLowerCase()}`} description={`Para toda la familia · ${DAY_LONG[day - 1]}`}>
      <div className="grid gap-4">
        <Field label="¿Qué se come?" error={errors.title}>
          {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Ej.: Sancocho de gallina" />}
        </Field>
        <Field label="Ingredientes" hint="Uno por línea o separados por coma. Sirven para pasar los faltantes a Mercado." error={errors.ingredients}>
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              rows={5}
              maxLength={600}
              className="w-full rounded-[16px] border border-line bg-tile px-4 py-3 text-[15px] text-ink placeholder:text-ink-3"
              placeholder={"Gallina\nYuca\nPlátano"}
            />
          )}
        </Field>
        <Field label="Nota (opcional)">
          {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {meal ? "Guardar cambios" : "Guardar"}
        </Button>
        {meal ? (
          confirmDelete ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
              <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar comida</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
