"use client";

import { useEffect, useState } from "react";
import { Check, Trash2, Gift, HeartPulse, Home, Baby, Bus, PartyPopper, PawPrint, Receipt, ShoppingBasket, ShoppingBag, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { MoneyInput, groupDigits } from "@/components/ui/MoneyInput";
import type { Tables } from "@/types/database";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useSupabase } from "@/lib/hooks/useSupabase";
import { EXPENSE_CATEGORIES, expenseSchema, fieldErrors, parseCOP } from "@/lib/schemas";
import { today } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import { cn } from "@/lib/utils";

export const EXPENSE_META: Record<(typeof EXPENSE_CATEGORIES)[number], { label: string; icon: LucideIcon }> = {
  mercado: { label: "Mercado", icon: ShoppingBasket },
  hogar: { label: "Hogar", icon: Home },
  nina: { label: "Niña", icon: Baby },
  mascotas: { label: "Mascotas", icon: PawPrint },
  salud: { label: "Salud", icon: HeartPulse },
  transporte: { label: "Transporte", icon: Bus },
  entretenimiento: { label: "Ocio", icon: PartyPopper },
  regalos: { label: "Regalos", icon: Gift },
  compras_extra: { label: "Compra extra", icon: ShoppingBag },
  otros: { label: "Otros", icon: Receipt },
};

/** Registrar o editar un gasto (tabla `expenses`) con avatar de quien pagó. */
export function GastoModal({
  open,
  onClose,
  expense = null,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** Si viene, se edita ese gasto (y se puede borrar). */
  expense?: Tables<"expenses"> | null;
  onSaved?: () => void;
}) {
  const sb = useSupabase();
  const { members, active } = useActiveMember();
  const { ok, fail } = useFeedback();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<(typeof EXPENSE_CATEGORIES)[number]>("mercado");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(expense ? groupDigits(String(Math.round(Number(expense.amount)))) : "");
    setCategory(((EXPENSE_CATEGORIES as readonly string[]).includes(expense?.category ?? "") ? expense?.category : "mercado") as (typeof EXPENSE_CATEGORIES)[number]);
    setDescription(expense && expense.description !== EXPENSE_META[(expense.category as (typeof EXPENSE_CATEGORIES)[number]) ?? "otros"]?.label ? expense.description : "");
    setNotes(expense?.notes ?? "");
    setPaidBy(expense?.paid_by ?? active?.id ?? "");
    setDate(expense?.spent_on ?? today());
    setErrors({});
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const value = parseCOP(amount);

  const save = async () => {
    const parsed = expenseSchema.safeParse({ amount: value, category, description, paid_by: paidBy, spent_on: date, notes });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const label = v.description || EXPENSE_META[v.category].label;
    if (expense) {
      const prev = { description: expense.description, amount: expense.amount, category: expense.category, paid_by: expense.paid_by, spent_on: expense.spent_on, is_extra: expense.is_extra, notes: expense.notes };
      const res = await sb
        .from("expenses")
        .update({ description: label, amount: v.amount, category: v.category, paid_by: v.paid_by, spent_on: v.spent_on, is_extra: v.category === "compras_extra", notes: v.notes || null })
        .eq("id", expense.id);
      setSaving(false);
      if (res.error) {
        fail(res.error);
        return;
      }
      onClose();
      onSaved?.();
      ok(`Gasto actualizado · ${formatCOP(v.amount)}`, async () => {
        const back = await sb.from("expenses").update(prev).eq("id", expense.id);
        if (back.error) fail(back.error);
        onSaved?.();
      });
      return;
    }
    const { data, error } = await sb
      .from("expenses")
      .insert({ description: label, amount: v.amount, category: v.category, paid_by: v.paid_by, spent_on: v.spent_on, is_extra: v.category === "compras_extra", notes: v.notes || null })
      .select()
      .single();
    setSaving(false);
    if (error || !data) {
      fail(error ?? "No pudimos guardar el gasto.");
      return;
    }
    onClose();
    onSaved?.();
    ok(`Gasto de ${formatCOP(v.amount)} · ${label}`, async () => {
      const res = await sb.from("expenses").delete().eq("id", data.id);
      if (res.error) fail(res.error);
      onSaved?.();
    });
  };

  const remove = async () => {
    if (!expense) return;
    setSaving(true);
    const res = await sb.from("expenses").delete().eq("id", expense.id);
    setSaving(false);
    if (res.error) {
      fail(res.error);
      return;
    }
    onClose();
    onSaved?.();
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = expense;
    void _id; void _c; void _u;
    ok(`Gasto borrado · ${formatCOP(expense.amount)}`, async () => {
      const back = await sb.from("expenses").insert(rest);
      if (back.error) fail(back.error);
      onSaved?.();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={expense ? "Editar gasto" : "Registrar gasto"}>
      <div className="grid gap-4">
        <Field label="Monto (COP)" error={errors.amount} hint={value > 0 ? formatCOP(value) : undefined}>
          {({ id, describedBy, invalid }) => (
            <MoneyInput id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={amount} onValueChange={setAmount} placeholder="Ej.: 45.000" className="!text-lg font-bold" />
          )}
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Categoría</span>
          <div className="grid grid-cols-5 gap-2" role="group" aria-label="Categoría">
            {EXPENSE_CATEGORIES.map((c) => {
              const { icon: Icon, label } = EXPENSE_META[c];
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={cn("press flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border px-0.5 text-[11px] font-bold", category === c ? "border-brand-blue bg-blue-soft text-blue-text" : "border-line bg-tile text-ink-2")}
                >
                  <Icon size={19} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <Field label="¿En qué? (opcional)">
          {({ id }) => <Input id={id} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={EXPENSE_META[category].label} maxLength={120} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pagó" error={errors.paid_by}>
            {({ id }) => (
              <Select id={id} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Fecha" error={errors.spent_on}>
            {({ id }) => <Input id={id} type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />}
          </Field>
        </div>
        <Field label="Nota (opcional)">
          {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
        </Field>
        <Button variant="red" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={18} strokeWidth={3} aria-hidden="true" />}>
          {expense ? "Guardar cambios" : "Guardar gasto"}
        </Button>
        {expense ? (
          confirmDelete ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
              <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar gasto</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
