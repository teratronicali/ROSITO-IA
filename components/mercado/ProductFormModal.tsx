"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { fieldErrors, productSchema } from "@/lib/schemas";
import { CATEGORIES } from "@/lib/icons";
import type { Sb } from "@/lib/supabase/types";
import type { InventoryItem } from "@/lib/data/types";

/** Crear o editar un producto del inventario. */
export function ProductFormModal({
  open,
  onClose,
  sb,
  item,
  defaultCategory,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  item: InventoryItem | null;
  defaultCategory?: string;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const { active } = useActiveMember();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("despensa");
  const [unit, setUnit] = useState("");
  const [qty, setQty] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(item?.name ?? "");
    setCategory(item?.category ?? (defaultCategory && defaultCategory !== "todas" ? defaultCategory : "despensa"));
    setUnit(item?.unit ?? "");
    setQty(item?.quantity == null ? "" : String(item.quantity));
    setNotes(item?.notes ?? "");
    setErrors({});
  }, [open, item, defaultCategory]);

  const save = async () => {
    const q = qty.trim() === "" ? null : Number(qty.replace(",", "."));
    const parsed = productSchema.safeParse({ name, category, unit, quantity: q !== null && Number.isFinite(q) ? q : null, notes });
    if (!parsed.success || (q !== null && !Number.isFinite(q))) {
      setErrors(parsed.success ? { quantity: "Escribe un número" } : fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { name: v.name, category: v.category, unit: v.unit || null, quantity: v.quantity, notes: v.notes || null };
    const res = item
      ? await sb.from("inventory_items").update(row).eq("id", item.id)
      : await sb.from("inventory_items").insert({ ...row, status: "have", status_changed_by: active?.id ?? null });
    setSaving(false);
    if (res.error) {
      fail(res.error);
      return;
    }
    ok(item ? `${row.name}: cambios guardados` : `${row.name} quedó en el inventario`);
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? "Editar producto" : "Nuevo producto"}>
      <div className="grid gap-4">
        <Field label="Nombre" error={errors.name}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Arroz" maxLength={80} />
          )}
        </Field>
        <Field label="Categoría">
          {({ id }) => (
            <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cantidad (opcional)" error={errors.quantity}>
            {({ id, describedBy, invalid }) => (
              <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Ej.: 2" />
            )}
          </Field>
          <Field label="Unidad (opcional)" error={errors.unit}>
            {({ id, describedBy, invalid }) => (
              <Input id={id} aria-describedby={describedBy} invalid={invalid} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, und, paquetes…" maxLength={20} />
            )}
          </Field>
        </div>
        <Field label="Nota (opcional)">
          {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} />}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          {item ? "Guardar cambios" : "Crear producto"}
        </Button>
      </div>
    </Modal>
  );
}
