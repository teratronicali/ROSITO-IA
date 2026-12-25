"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { choreSchema, fieldErrors } from "@/lib/schemas";
import { CHORE_ICONS, CHORE_ICON_KEYS } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { Sb } from "@/lib/supabase/types";
import type { Chore, FreqKey } from "@/lib/data/types";

const FREQS: { key: FreqKey; label: string; days: number }[] = [
  { key: "daily", label: "Diario", days: 1 },
  { key: "weekly", label: "Semanal", days: 7 },
  { key: "biweekly", label: "Quincenal", days: 15 },
  { key: "monthly", label: "Mensual", days: 30 },
];

/** Crear o editar una tarea de aseo (editar permite desactivarla). */
export function ChoreFormModal({
  open,
  onClose,
  sb,
  chore,
  onSaved,
  onDeactivate,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  chore: Chore | null;
  onSaved: () => void;
  onDeactivate: (c: Chore) => void;
}) {
  const { members } = useActiveMember();
  const { ok, fail } = useFeedback();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>("brush-cleaning");
  const [freq, setFreq] = useState<FreqKey>("weekly");
  const [days, setDays] = useState("7");
  const [assigned, setAssigned] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(chore?.name ?? "");
    setIcon(chore?.icon && CHORE_ICONS[chore.icon] ? chore.icon : "brush-cleaning");
    setFreq(chore?.frequency ?? "weekly");
    setDays(String(chore?.interval_days ?? 7));
    setAssigned(chore?.assigned_to ?? "");
    setErrors({});
  }, [open, chore]);

  const save = async () => {
    const parsed = choreSchema.safeParse({ name, icon, frequency: freq, interval_days: Number(days) });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const row = { ...parsed.data, assigned_to: assigned || null };
    const res = chore
      ? await sb.from("household_chores").update(row).eq("id", chore.id)
      : await sb.from("household_chores").insert(row);
    setSaving(false);
    if (res.error) {
      fail(res.error);
      return;
    }
    ok(chore ? `${row.name}: cambios guardados` : `${row.name} quedó creada`);
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={chore ? "Editar tarea" : "Nueva tarea de aseo"}>
      <div className="grid gap-4">
        <Field label="Nombre" error={errors.name}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Limpiar el balcón" maxLength={60} />
          )}
        </Field>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Ícono</span>
          <div className="grid grid-cols-6 gap-2">
            {CHORE_ICON_KEYS.map((k) => {
              const Icon = CHORE_ICONS[k]!;
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={k}
                  aria-pressed={icon === k}
                  onClick={() => setIcon(k)}
                  className={cn("press inline-flex min-h-12 items-center justify-center rounded-2xl border", icon === k ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}
                >
                  <Icon size={20} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Cada cuánto</span>
          <div className="grid grid-cols-4 gap-2">
            {FREQS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={freq === f.key}
                onClick={() => {
                  setFreq(f.key);
                  setDays(String(f.days));
                }}
                className={cn("press min-h-12 rounded-2xl border px-1 text-[13px] font-bold", freq === f.key ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Toca cada (días)" error={errors.interval_days}>
            {({ id, describedBy, invalid }) => (
              <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} />
            )}
          </Field>
          <Field label="Responsable (opcional)">
            {({ id }) => (
              <Select id={id} value={assigned} onChange={(e) => setAssigned(e.target.value)}>
                <option value="">Cualquiera</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {chore ? (
            <Button
              variant="soft"
              className="text-red-text"
              onClick={() => {
                onDeactivate(chore);
                onClose();
              }}
            >
              Desactivar
            </Button>
          ) : null}
          <Button variant="blue" className="min-w-[160px] flex-1" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
            {chore ? "Guardar cambios" : "Crear tarea"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
