"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { MoneyInput, groupDigits } from "@/components/ui/MoneyInput";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { fieldErrors, incomeSchema, parseCOP } from "@/lib/schemas";
import { today } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";

type Income = Tables<"income_entries">;
export const PERIOD_LABEL: Record<string, string> = { first_half: "Primera quincena", second_half: "Segunda quincena", monthly: "Mensual", other: "Otro" };
const guessPeriod = (iso: string): "first_half" | "second_half" => (Number(iso.slice(8, 10)) <= 15 ? "first_half" : "second_half");

/** Crear, editar o borrar un ingreso (sueldo / quincena). Lo usan Finanzas y Ajustes. */
export function IncomeModal({
  open,
  onClose,
  sb,
  income,
  defaultDate,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  income: Income | null;
  defaultDate?: string;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const { members, active } = useActiveMember();
  const adults = members.filter((m) => m.role === "admin" || m.role === "adult");
  const [source, setSource] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [period, setPeriod] = useState<string>("first_half");
  const [memberId, setMemberId] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    const d = income?.received_on ?? defaultDate ?? today();
    setSource(income?.source ?? "Sueldo");
    setAmount(income ? groupDigits(String(Math.round(Number(income.amount)))) : "");
    setDate(d);
    setPeriod(income?.period ?? guessPeriod(d));
    setMemberId(income?.member_id ?? active?.id ?? "");
    setNotes(income?.notes ?? "");
    setErrors({});
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, income]);

  const save = async () => {
    const parsed = incomeSchema.safeParse({ source, amount: parseCOP(amount), received_on: date, period, member_id: memberId, notes });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { source: v.source, amount: v.amount, received_on: v.received_on, period: v.period, member_id: v.member_id || null, notes: v.notes || null };
    if (income) {
      const prev = { source: income.source, amount: income.amount, received_on: income.received_on, period: income.period, member_id: income.member_id, notes: income.notes };
      const res = await sb.from("income_entries").update(row).eq("id", income.id);
      setSaving(false);
      if (res.error) return fail(res.error);
      onSaved();
      onClose();
      ok(`Ingreso actualizado · ${formatCOP(v.amount)}`, async () => {
        const back = await sb.from("income_entries").update(prev).eq("id", income.id);
        if (back.error) fail(back.error);
        onSaved();
      });
      return;
    }
    const res = await sb.from("income_entries").insert({ ...row, created_by: active?.id ?? null }).select().single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos guardar el ingreso.");
    const id = res.data.id;
    onSaved();
    onClose();
    ok(`Ingreso de ${formatCOP(v.amount)} · ${v.source}`, async () => {
      const back = await sb.from("income_entries").delete().eq("id", id);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  const remove = async () => {
    if (!income) return;
    setSaving(true);
    const res = await sb.from("income_entries").delete().eq("id", income.id);
    setSaving(false);
    if (res.error) return fail(res.error);
    onSaved();
    onClose();
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = income;
    void _id; void _c; void _u;
    ok(`Ingreso borrado · ${formatCOP(income.amount)}`, async () => {
      const back = await sb.from("income_entries").insert(rest);
      if (back.error) fail(back.error);
      onSaved();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={income ? "Editar ingreso" : "Nuevo ingreso"} description="Sueldos, quincenas y otros ingresos del hogar.">
      <div className="grid gap-4">
        <Field label="Monto (COP)" error={errors.amount} hint={parseCOP(amount) > 0 ? formatCOP(parseCOP(amount)) : undefined}>
          {({ id, describedBy, invalid }) => <MoneyInput id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={amount} onValueChange={setAmount} placeholder="Ej.: 2.500.000" className="!text-lg font-bold" />}
        </Field>
        <Field label="¿De qué es?" error={errors.source}>
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} value={source} onChange={(e) => setSource(e.target.value)} maxLength={80} placeholder="Sueldo, extra, venta…" />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Recibido el" error={errors.received_on}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="date"
                aria-describedby={describedBy}
                invalid={invalid}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (!income && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) && (period === "first_half" || period === "second_half")) setPeriod(guessPeriod(e.target.value));
                }}
              />
            )}
          </Field>
          <Field label="Periodo">
            {({ id }) => (
              <Select id={id} value={period} onChange={(e) => setPeriod(e.target.value)}>
                {Object.entries(PERIOD_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="¿De quién?">
          {({ id }) => (
            <Select id={id} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              <option value="">Del hogar</option>
              {adults.map((m) => (
                <option key={m.id} value={m.id}>{m.display_name}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Nota (opcional)">
          {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {income ? "Guardar cambios" : "Guardar ingreso"}
        </Button>
        {income ? (
          confirmDelete ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" onClick={() => setConfirmDelete(false)}>Conservar</Button>
              <Button variant="red" loading={saving} onClick={() => void remove()} icon={<Trash2 size={16} aria-hidden="true" />}>Sí, borrar</Button>
            </div>
          ) : (
            <Button variant="soft" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden="true" />}>Borrar ingreso</Button>
          )
        ) : null}
      </div>
    </Modal>
  );
}
