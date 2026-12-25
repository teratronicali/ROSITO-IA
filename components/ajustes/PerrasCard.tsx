"use client";

import { useEffect, useState } from "react";
import { Check, PawPrint } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { PetAvatar } from "@/components/avatars/PetAvatar";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { fieldErrors, parseDecimal, petSchema } from "@/lib/schemas";
import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";

type Pet = Tables<"pets">;
const txt = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));

function PetRow({ pet, index, sb, onChanged }: { pet: Pet; index: number; sb: Sb; onChanged: () => void }) {
  const { ok, fail } = useFeedback();
  const [f, setF] = useState({ name: pet.name, portion: pet.portion_notes ?? "", daily: txt(pet.daily_consumption_kg), bag: txt(pet.food_bag_kg), low: txt(pet.food_low_threshold_kg) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    setF({ name: pet.name, portion: pet.portion_notes ?? "", daily: txt(pet.daily_consumption_kg), bag: txt(pet.food_bag_kg), low: txt(pet.food_low_threshold_kg) });
  }, [pet]);

  const dirty = f.name.trim() !== pet.name || f.portion.trim() !== (pet.portion_notes ?? "") || parseDecimal(f.daily) !== pet.daily_consumption_kg || parseDecimal(f.bag) !== Number(pet.food_bag_kg) || parseDecimal(f.low) !== Number(pet.food_low_threshold_kg);

  const save = async () => {
    const parsed = petSchema.safeParse({ name: f.name, portion_notes: f.portion, daily_consumption_kg: parseDecimal(f.daily), food_bag_kg: parseDecimal(f.bag) ?? 0, food_low_threshold_kg: parseDecimal(f.low) ?? 0 });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { name: v.name, portion_notes: v.portion_notes || null, daily_consumption_kg: v.daily_consumption_kg, food_bag_kg: v.food_bag_kg, food_low_threshold_kg: v.food_low_threshold_kg };
    const prev = { name: pet.name, portion_notes: pet.portion_notes, daily_consumption_kg: pet.daily_consumption_kg, food_bag_kg: pet.food_bag_kg, food_low_threshold_kg: pet.food_low_threshold_kg };
    const res = await sb.from("pets").update(row).eq("id", pet.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onChanged();
    ok(`${v.name}: datos guardados`, async () => {
      const back = await sb.from("pets").update(prev).eq("id", pet.id);
      if (back.error) fail(back.error);
      onChanged();
    });
  };

  return (
    <li className="tile p-3.5">
      <div className="flex items-center gap-3">
        <PetAvatar pet={pet} index={index} size={52} />
        <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{pet.name}</span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Nombre" error={errors.name}>
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} value={f.name} onChange={(e) => set("name")(e.target.value)} maxLength={40} />}
        </Field>
        <Field label="Porción" hint="Ej.: 1 taza (120 g) por comida">
          {({ id }) => <Input id={id} value={f.portion} onChange={(e) => set("portion")(e.target.value)} maxLength={200} />}
        </Field>
        <Field label="Consumo diario (kg)" error={errors.daily_consumption_kg} hint="Entre las dos comidas. Sirve para descontar el alimento.">
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" value={f.daily} onChange={(e) => set("daily")(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0,4" />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bulto (kg)" error={errors.food_bag_kg}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" value={f.bag} onChange={(e) => set("bag")(e.target.value.replace(/[^\d.,]/g, ""))} />}
          </Field>
          <Field label="Avisar con (kg)" error={errors.food_low_threshold_kg}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" value={f.low} onChange={(e) => set("low")(e.target.value.replace(/[^\d.,]/g, ""))} />}
          </Field>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant={dirty ? "blue" : "soft"} disabled={!dirty} loading={saving} onClick={() => void save()} icon={<Check size={16} strokeWidth={3} aria-hidden="true" />}>
          Guardar
        </Button>
      </div>
    </li>
  );
}

/** Las perras: nombre, porción, consumo diario, bulto y umbral de aviso de alimento. */
export function PerrasCard({ sb, pets, onChanged }: { sb: Sb; pets: Pet[]; onChanged: () => void }) {
  return (
    <Card className="md:!p-[22px]">
      <CardHeader icon={<PawPrint size={20} aria-hidden="true" />} tone="red" title="Perras" subtitle="Porción, bulto y aviso de alimento" />
      {pets.length === 0 ? (
        <p className="tile px-3.5 py-4 text-sm text-ink-2">No hay mascotas registradas.</p>
      ) : (
        <ul className="grid gap-3">
          {pets.map((p, i) => (
            <PetRow key={p.id} pet={p} index={i} sb={sb} onChanged={onChanged} />
          ))}
        </ul>
      )}
    </Card>
  );
}
