"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { MoneyInput, groupDigits } from "@/components/ui/MoneyInput";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { BILL_CATEGORIES, billSchema, fieldErrors, parseCOP } from "@/lib/schemas";
import { BILL_ICON_KEYS, BILL_ICONS } from "@/lib/icons";
import { formatCOP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";

type Bill = Tables<"recurring_bills">;
export const BILL_CATEGORY_LABEL: Record<string, string> = {
  vivienda: "Vivienda",
  administracion: "Administración",
  servicios: "Servicios",
  credito: "Crédito",
  suscripcion: "Suscripción",
  otros: "Otros",
};

/** Crear, editar, pausar o borrar un pago fijo mensual. */
export function BillModal({ open, onClose, sb, bill, onSaved }: { open: boolean; onClose: () => void; sb: Sb; bill: Bill | null; onSaved: () => void }) {
  const { ok, fail } = useFeedback();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("servicios");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("1");
  const [icon, setIcon] = useState("receipt");
  const [notes, setNotes] = useState("");
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(bill?.name ?? "");
    setCategory(bill?.category ?? "servicios");
    setAmount(bill ? groupDigits(String(Math.round(Number(bill.estimated_amount)))) : "");
    setDay(String(bill?.due_day ?? 1));
    setIcon(bill?.icon && BILL_ICONS[bill.icon] ? bill.icon : "receipt");
    setNotes(bill?.notes ?? "");
    setActive(bill?.is_active ?? true);
    setErrors({});
    setConfirmDelete(false);
  }, [open, bill]);

  const save = async () => {
    const parsed = billSchema.safeParse({ name, category, estimated_amount: parseCOP(amount), due_day: Number(day), notes });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { name: v.name, category: v.category, estimated_amount: v.estimated_amount, due_day: v.due_day, icon, notes: v.notes || null, is_active: active };
    if (bill) {
      const prev = { name: bill.name, category: bill.category, estimated_amount: bill.estimated_amount, due_day: bill.due_day, icon: bill.icon, notes: bill.notes, is_active: bill.is_active };
      const res = await sb.from("recurring_bills").update(row).eq("id", bill.id);
      setSaving(false);
      if (res.error) return fail(res.error);
      onSaved();
      onClose();
      ok(`${v.name}: pago fijo actualizado`, async () => {
        const back = await sb.from("recurring_bills").update(prev).eq("id", bill.id);
        if (back.error) fail(back.error);
        onSaved();
      });
      return;
    }
    const res = await sb.from("recurring_bills").insert(row).select().single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos guardar el pago fijo.");
    const id = res.data.id;
    onSaved();
    onClose();
    ok(`Pago fijo agregado: ${v.name} · ${formatCOP(v.estimated_amount)}`, async () => {
      const back = await sb.from("recurring_bills").delete().eq("id", id);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const remove = async () => {
    if (!bill) return;
    setSaving(true);
    const res = await sb.from("recurring_bills").delete().eq("id", bill.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onSaved();
    onClose();
    // Los pagos registrados de este pago fijo se borran con él; no se pueden restaurar desde aquí.
    ok(`${bill.name}: pago fijo borrado junto con su historial de pagos`);
  };

  return (
    <Modal open={open} onClose={onClose} title={bill ? "Editar pago fijo" : "Nuevo pago fijo"} description="Se repite cada mes en su día de vencimiento." maxWidth="max-w-[500px]">
      <div className="grid gap-4">
        <Field label="Nombre" error={errors.name}>
          {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ej.: Energía" />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Valor estimado (COP)" error={errors.estimated_amount}>
            {({ id, describedBy, invalid }) => <MoneyInput id={id} aria-describedby={describedBy} invalid={invalid} value={amount} onValueChange={setAmount} placeholder="Ej.: 180.000" />}
          </Field>
          <Field label="Vence el día" error={errors.due_day} hint="En meses cortos se paga el último día.">
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, "").slice(0, 2))} />}
          </Field>
        </div>
        <Field label="Categoría">
          {({ id }) => (
            <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              {BILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{BILL_CATEGORY_LABEL[c]}</option>
              ))}
            </Select>
          )}
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Ícono</span>
          <div className="grid grid-cols-7 gap-2" role="group" aria-label="Ícono">
            {BILL_ICON_KEYS.map((k) => {
              const Icon = BILL_ICONS[k]!;
              return (
                <button key={k} type="button" aria-label={k} aria-pressed={icon === k} onClick={() => setIcon(k)} className={cn("press flex min-h-12 items-center justify-center rounded-2xl border", icon === k ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}>
                  <Icon size={19} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
        <Field label="Nota (opcional)">
          {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} />}
        </Field>
        {bill ? (
          <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5 accent-[var(--brand-blue)]" />
            Activo (si lo pausas, deja de contar en los totales)
          </label>
        ) : null}
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {bill ? "Guardar cambios" : "Guardar pago fijo"}
        </Button>
        {bill ? (
          confirmDelete ? (
            <div className="grid gap-2.5">
              <p className="text-[13px] text-ink-2">Borrarlo también elimina su historial de pagos. Si solo quieres dejar de contarlo, mejor pausa el pago fijo.</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
                <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
              </div>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar pago fijo</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
