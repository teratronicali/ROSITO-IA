"use client";

import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { formatCOP } from "@/lib/format";
import { parseCOP } from "@/lib/schemas";

/** Confirmación de «Finalizar mercado» (no se deshace fácil): total opcional que va a Finanzas. */
export function FinishModal({
  open,
  onClose,
  checked,
  total,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  checked: number;
  total: number;
  onConfirm: (amount: number | null) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setText("");
  }, [open]);

  const amount = parseCOP(text);
  const pending = total - checked;

  return (
    <Modal open={open} onClose={onClose} title="¿Finalizar el mercado?" description="Esto cierra la compra y no se puede deshacer fácilmente.">
      <div className="grid gap-4">
        <ul className="grid gap-2 text-sm text-ink-2">
          <li className="tile flex items-center justify-between px-3.5 py-3">
            <span>Productos marcados</span>
            <b className="num text-base text-ink">{checked}</b>
          </li>
          <li className="px-1">Los marcados que vienen del inventario pasan a <b>Hay</b> y salen de la lista.</li>
          {pending > 0 ? <li className="px-1">{pending} sin marcar se quedan en la lista.</li> : null}
        </ul>
        <Field label="Total pagado (opcional)" hint={amount > 0 ? `Se registrará como gasto de Mercado por ${formatCOP(amount)}.` : "Si lo escribes, se crea un gasto en Finanzas."}>
          {({ id, describedBy }) => (
            <Input id={id} data-autofocus aria-describedby={describedBy} inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,\s$]/g, ""))} placeholder="Ej.: 185000" />
          )}
        </Field>
        <div className="flex gap-2.5">
          <Button variant="soft" className="flex-1" onClick={onClose}>
            Todavía no
          </Button>
          <Button
            variant="red"
            className="flex-1"
            loading={saving}
            icon={<ShoppingCart size={17} aria-hidden="true" />}
            onClick={async () => {
              setSaving(true);
              const done = await onConfirm(amount > 0 ? amount : null);
              setSaving(false);
              if (done) onClose();
            }}
          >
            Finalizar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
