"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { MoneyInput, groupDigits } from "@/components/ui/MoneyInput";
import { fieldErrors, parseCOP, paymentSchema } from "@/lib/schemas";
import { today } from "@/lib/dates";
import { formatCOP } from "@/lib/format";

/** Registrar el valor real pagado y la fecha de un pago fijo (compara estimado vs. real). */
export function PaymentModal({
  open,
  onClose,
  name,
  estimated,
  actual,
  paidOn,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  estimated: number;
  actual: number | null;
  paidOn: string | null;
  onConfirm: (v: { actual_amount: number; paid_on: string }) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(groupDigits(String(Math.round(actual ?? estimated))));
    setDate(paidOn ?? today());
    setErrors({});
  }, [open, actual, estimated, paidOn]);

  const save = async () => {
    const parsed = paymentSchema.safeParse({ actual_amount: parseCOP(amount), paid_on: date });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    try {
      await onConfirm(parsed.data);
    } finally {
      setSaving(false);
    }
  };

  const diff = parseCOP(amount) - estimated;
  return (
    <Modal open={open} onClose={onClose} title={`${name}: valor real`} description={`Estimado ${formatCOP(estimated)}. Escribe lo que de verdad pagaste.`}>
      <div className="grid gap-4">
        <Field label="Valor real pagado (COP)" error={errors.actual_amount} hint={amount && diff !== 0 ? `${diff > 0 ? "+" : "−"}${formatCOP(Math.abs(diff))} frente al estimado` : undefined}>
          {({ id, describedBy, invalid }) => <MoneyInput id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={amount} onValueChange={setAmount} className="!text-lg font-bold" />}
        </Field>
        <Field label="Fecha de pago" error={errors.paid_on}>
          {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          Guardar como pagado
        </Button>
      </div>
    </Modal>
  );
}
