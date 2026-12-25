"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { fieldErrors, profileSchema } from "@/lib/schemas";
import type { Sb } from "@/lib/supabase/types";
import type { Child, Diaper } from "@/lib/data/types";

/** Perfil de la niña, notas rápidas y ajustes de pañales (talla, paquete y umbral de aviso). */
export function ProfileModal({
  open,
  onClose,
  sb,
  profile,
  diaper,
  childMemberId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  sb: Sb;
  profile: Child | null;
  diaper: Diaper | null;
  childMemberId: string | null;
  onSaved: () => void;
}) {
  const { ok, fail } = useFeedback();
  const router = useRouter();
  const [f, setF] = useState({ name: "", birth_date: "", diaper_size: "", pediatrician: "", notes: "", units_per_pack: "30", low_threshold: "10" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!open) return;
    setF({
      name: profile?.name ?? "",
      birth_date: profile?.birth_date ?? "",
      diaper_size: profile?.diaper_size ?? diaper?.size ?? "",
      pediatrician: profile?.pediatrician ?? "",
      notes: profile?.notes ?? "",
      units_per_pack: String(diaper?.units_per_pack ?? 30),
      low_threshold: String(diaper?.low_threshold ?? 10),
    });
    setErrors({});
  }, [open, profile, diaper]);

  const save = async () => {
    const parsed = profileSchema.safeParse({ ...f, units_per_pack: Number(f.units_per_pack), low_threshold: Number(f.low_threshold) });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const row = { name: v.name, birth_date: v.birth_date || null, diaper_size: v.diaper_size || null, pediatrician: v.pediatrician || null, notes: v.notes || null };
    const res = profile
      ? await sb.from("child_profiles").update(row).eq("id", profile.id).select().single()
      : await sb.from("child_profiles").insert({ ...row, member_id: childMemberId }).select().single();
    if (res.error || !res.data) {
      setSaving(false);
      fail(res.error ?? "No pudimos guardar el perfil.");
      return;
    }
    // Mantiene sincronizado el integrante «niña» de la familia (nombre y nacimiento).
    const memberId = res.data.member_id ?? childMemberId;
    if (memberId) {
      const m = await sb.from("family_members").update({ display_name: v.name, birth_date: v.birth_date || null }).eq("id", memberId);
      if (m.error) fail(m.error);
      else router.refresh();
    }
    // Pañales: solo si hay talla; el stock actual no se toca aquí (eso es -1 / +Paquete).
    if (v.diaper_size) {
      const d = await sb
        .from("diaper_inventory")
        .upsert({ child_id: res.data.id, size: v.diaper_size, units_per_pack: v.units_per_pack, low_threshold: v.low_threshold }, { onConflict: "child_id,size" });
      if (d.error) {
        setSaving(false);
        fail(d.error);
        onSaved();
        return;
      }
    }
    setSaving(false);
    ok("Perfil guardado");
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={profile ? "Perfil y notas" : "Crear perfil"} maxWidth="max-w-[520px]">
      <div className="grid gap-4">
        <Field label="Nombre" error={errors.name}>
          {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={f.name} onChange={(e) => set("name")(e.target.value)} maxLength={80} />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nacimiento" error={errors.birth_date}>
            {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={f.birth_date} onChange={(e) => set("birth_date")(e.target.value)} />}
          </Field>
          <Field label="Pediatra">
            {({ id }) => <Input id={id} value={f.pediatrician} onChange={(e) => set("pediatrician")(e.target.value)} maxLength={120} />}
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Talla pañal" error={errors.diaper_size}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} value={f.diaper_size} onChange={(e) => set("diaper_size")(e.target.value)} placeholder="M" maxLength={10} />}
          </Field>
          <Field label="Por paquete" error={errors.units_per_pack}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={f.units_per_pack} onChange={(e) => set("units_per_pack")(e.target.value.replace(/\D/g, ""))} />}
          </Field>
          <Field label="Avisar con" error={errors.low_threshold}>
            {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={f.low_threshold} onChange={(e) => set("low_threshold")(e.target.value.replace(/\D/g, ""))} />}
          </Field>
        </div>
        <Field label="Notas rápidas" hint="Talla, alergias, observaciones…" error={errors.notes}>
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              value={f.notes}
              onChange={(e) => set("notes")(e.target.value)}
              rows={4}
              maxLength={1000}
              className="w-full rounded-[16px] border border-line bg-tile px-4 py-3 text-[15px] text-ink placeholder:text-ink-3"
            />
          )}
        </Field>
        <Button variant="blue" size="lg" loading={saving} onClick={() => void save()} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
          Guardar
        </Button>
      </div>
    </Modal>
  );
}
