"use client";

import { useEffect, useState } from "react";
import { Check, Mail, Plus, UserPlus, Users } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Field, Input, Select } from "@/components/ui/Field";
import { Avatar } from "@/components/avatars/Avatar";
import { initialsOf, memberAvatarSrc, orderWithinRole } from "@/lib/avatars";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { fieldErrors, memberSchema, newMemberSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { MemberRowData } from "@/lib/data/ajustes";
import type { Sb } from "@/lib/supabase/types";

const ROLE_LABEL: Record<string, string> = { admin: "Administrador", adult: "Adulto", child: "Menor", helper: "Apoyo en casa" };
const SWATCHES = ["#1D4ED8", "#E63946", "#10B981", "#38BDF8", "#F59E0B", "#8B5CF6"];

type Patch = { display_name: string; ring_color: string; birth_date: string | null; access_email?: string | null; is_active?: boolean };

function ColorField({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="color" value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#1D4ED8"} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label="Color del anillo" className="h-12 w-14 shrink-0 cursor-pointer rounded-[14px] border border-line bg-tile p-1" />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Colores sugeridos">
        {SWATCHES.map((c) => (
          <button key={c} type="button" onClick={() => onChange(c)} aria-label={`Color ${c}`} aria-pressed={value.toUpperCase() === c} className={cn("press size-7 rounded-full border-2", value.toUpperCase() === c ? "border-ink" : "border-transparent")} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}

function MemberRow({ m, avatarSrc, isAdmin, onSave }: { m: MemberRowData; avatarSrc: string | null; isAdmin: boolean; onSave: (m: MemberRowData, p: Patch) => Promise<boolean> }) {
  const [name, setName] = useState(m.display_name);
  const [color, setColor] = useState(m.ring_color);
  const [birth, setBirth] = useState(m.birth_date ?? "");
  const [email, setEmail] = useState(m.access_email ?? "");
  const [active, setActive] = useState(m.is_active);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(m.display_name);
    setColor(m.ring_color);
    setBirth(m.birth_date ?? "");
    setEmail(m.access_email ?? "");
    setActive(m.is_active);
  }, [m]);

  const dirty = name.trim() !== m.display_name || color.toUpperCase() !== m.ring_color.toUpperCase() || birth !== (m.birth_date ?? "") || (isAdmin && (email.trim().toLowerCase() !== (m.access_email ?? "").toLowerCase() || active !== m.is_active));

  const save = async () => {
    const parsed = memberSchema.safeParse({ display_name: name, ring_color: color, birth_date: birth });
    const errs = parsed.success ? {} : fieldErrors(parsed.error);
    if (isAdmin && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.access_email = "Correo no válido";
    if (!parsed.success || Object.keys(errs).length) return setErrors(errs);
    setErrors({});
    setSaving(true);
    const patch: Patch = { display_name: parsed.data.display_name, ring_color: parsed.data.ring_color.toUpperCase(), birth_date: parsed.data.birth_date || null };
    if (isAdmin) {
      patch.access_email = email.trim() ? email.trim().toLowerCase() : null;
      patch.is_active = active;
    }
    const done = await onSave(m, patch);
    setSaving(false);
    if (!done) setActive(m.is_active);
  };

  const idBase = `m-${m.id}`;
  return (
    <li className={cn("tile p-3.5", !m.is_active && "opacity-75")}>
      <div className="flex items-center gap-3">
        <Avatar src={avatarSrc} name={m.display_name} initials={initialsOf(m.display_name)} ring={color} size={52} ringWidth={3} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[15px] font-bold">{m.display_name}</span>
            <Pill tone="neutral">{ROLE_LABEL[m.role] ?? m.role}</Pill>
            {!m.is_active ? <Pill tone="warn">Desactivado</Pill> : null}
            {isAdmin && m.auth_user_id ? <Pill tone="ok">Cuenta vinculada</Pill> : null}
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Nombre" error={errors.display_name} hint={m.role === "child" ? "También se actualiza en el perfil de la niña." : undefined}>
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />}
        </Field>
        <Field label="Fecha de nacimiento" error={errors.birth_date}>
          {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={birth} onChange={(e) => setBirth(e.target.value)} />}
        </Field>
        <Field label="Color del anillo" error={errors.ring_color} className="sm:col-span-2">
          {() => <ColorField id={`${idBase}-color`} value={color} onChange={setColor} />}
        </Field>
        {isAdmin ? (
          <>
            <Field label="Correo autorizado para entrar" error={errors.access_email} hint="Quien tenga este correo podrá crear su cuenta." className="sm:col-span-2">
              {({ id, describedBy, invalid }) => <Input id={id} type="email" inputMode="email" autoCapitalize="none" aria-describedby={describedBy} invalid={invalid} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@correo.com" maxLength={120} />}
            </Field>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-semibold text-ink sm:col-span-2">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5 accent-[var(--brand-blue)]" />
              Activo en el hogar (si lo desactivas, pierde el acceso)
            </label>
          </>
        ) : null}
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant={dirty ? "blue" : "soft"} disabled={!dirty} loading={saving} onClick={() => void save()} icon={<Check size={16} strokeWidth={3} aria-hidden="true" />}>
          Guardar
        </Button>
      </div>
    </li>
  );
}

/** Integrantes: editar nombre, color y nacimiento; el administrador además autoriza correos y activa/desactiva. */
export function FamiliaCard({ sb, members, isAdmin, sessionMemberId, onChanged }: { sb: Sb; members: MemberRowData[]; isAdmin: boolean; sessionMemberId: string; onChanged: () => void }) {
  const { ok, fail } = useFeedback();
  const order = orderWithinRole(members.filter((x) => x.is_active));
  const [adding, setAdding] = useState(false);
  const [nm, setNm] = useState({ display_name: "", role: "adult", ring_color: "#1D4ED8", birth_date: "", access_email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  /** Guarda un integrante; si es la niña, mantiene sincronizado child_profiles (nombre y nacimiento). */
  const saveMember = async (m: MemberRowData, patch: Patch): Promise<boolean> => {
    if (patch.is_active === false && m.is_active) {
      if (m.id === sessionMemberId) {
        fail("No puedes desactivar tu propio usuario.");
        return false;
      }
      if (m.role === "admin" && members.filter((x) => x.role === "admin" && x.is_active).length <= 1) {
        fail("Debe quedar al menos un administrador activo.");
        return false;
      }
    }
    const prev: Patch = { display_name: m.display_name, ring_color: m.ring_color, birth_date: m.birth_date, ...(patch.access_email !== undefined ? { access_email: m.access_email } : {}), ...(patch.is_active !== undefined ? { is_active: m.is_active } : {}) };
    const res = await sb.from("family_members").update(patch).eq("id", m.id);
    if (res.error) {
      fail(res.error);
      return false;
    }
    let childId: string | null = null;
    let childPrev: { name: string; birth_date: string | null } | null = null;
    if (m.role === "child") {
      const link = await sb.from("child_profiles").select("id, name, birth_date, member_id").eq("member_id", m.id).maybeSingle();
      let profile = link.data;
      if (!profile) {
        const free = await sb.from("child_profiles").select("id, name, birth_date, member_id").is("member_id", null).order("created_at").limit(1);
        profile = free.data?.[0] ?? null;
      }
      if (profile) {
        childId = profile.id;
        childPrev = { name: profile.name, birth_date: profile.birth_date };
        const sync = await sb.from("child_profiles").update({ name: patch.display_name, birth_date: patch.birth_date, member_id: m.id }).eq("id", profile.id);
        if (sync.error) fail(`Se guardó el integrante, pero no pudimos actualizar el perfil de la niña: ${sync.error.message}`);
      }
    }
    onChanged();
    ok(`${patch.display_name}: datos guardados`, async () => {
      const back = await sb.from("family_members").update(prev).eq("id", m.id);
      if (back.error) fail(back.error);
      if (childId && childPrev) {
        const b2 = await sb.from("child_profiles").update(childPrev).eq("id", childId);
        if (b2.error) fail(b2.error);
      }
      onChanged();
    });
    return true;
  };

  const addMember = async () => {
    const parsed = newMemberSchema.safeParse(nm);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setSaving(true);
    const v = parsed.data;
    const res = await sb
      .from("family_members")
      .insert({
        display_name: v.display_name,
        role: v.role,
        ring_color: v.ring_color.toUpperCase(),
        birth_date: v.birth_date || null,
        access_email: v.access_email ? v.access_email.toLowerCase() : null,
        sort_order: Math.max(0, ...members.map((x) => x.sort_order)) + 1,
      })
      .select("id")
      .single();
    setSaving(false);
    if (res.error || !res.data) return fail(res.error ?? "No pudimos agregar al integrante.");
    const id = res.data.id;
    setNm({ display_name: "", role: "adult", ring_color: "#1D4ED8", birth_date: "", access_email: "" });
    setAdding(false);
    onChanged();
    ok(`${v.display_name} se agregó a la familia`, async () => {
      // No hay permiso de borrar integrantes: deshacer lo deja desactivado.
      const back = await sb.from("family_members").update({ is_active: false, access_email: null }).eq("id", id);
      if (back.error) fail(back.error);
      onChanged();
    });
  };

  return (
    <Card className="md:!p-[22px]">
      <CardHeader
        icon={<Users size={20} aria-hidden="true" />}
        title="Familia"
        subtitle={isAdmin ? "Nombres, colores y accesos" : "Nombres, colores y cumpleaños"}
        right={
          isAdmin ? (
            <Button variant="soft" onClick={() => setAdding((v) => !v)} aria-expanded={adding} icon={<UserPlus size={16} aria-hidden="true" />}>
              Agregar
            </Button>
          ) : undefined
        }
      />
      {isAdmin ? (
        <p className="tile mb-4 flex items-start gap-2.5 px-3.5 py-3 text-[13px] text-ink-2">
          <Mail size={17} className="mt-0.5 shrink-0 text-blue-text" aria-hidden="true" />
          <span>
            Para dar acceso, escribe el correo del integrante. La persona autorizada crea su cuenta en <b className="text-ink">/login</b> (pestaña «Crear cuenta») con ese mismo correo y queda vinculada sola.
          </span>
        </p>
      ) : null}
      {adding && isAdmin ? (
        <div className="tile mb-4 grid gap-3 p-3.5 sm:grid-cols-2">
          <Field label="Nombre" error={errors.display_name}>
            {({ id, describedBy, invalid }) => <Input id={id} data-autofocus aria-describedby={describedBy} invalid={invalid} value={nm.display_name} onChange={(e) => setNm({ ...nm, display_name: e.target.value })} maxLength={40} />}
          </Field>
          <Field label="Rol" error={errors.role}>
            {({ id }) => (
              <Select id={id} value={nm.role} onChange={(e) => setNm({ ...nm, role: e.target.value })}>
                <option value="adult">Adulto</option>
                <option value="helper">Apoyo en casa</option>
                <option value="child">Menor</option>
              </Select>
            )}
          </Field>
          <Field label="Fecha de nacimiento (opcional)" error={errors.birth_date}>
            {({ id, describedBy, invalid }) => <Input id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={nm.birth_date} onChange={(e) => setNm({ ...nm, birth_date: e.target.value })} />}
          </Field>
          <Field label="Correo autorizado (opcional)" error={errors.access_email}>
            {({ id, describedBy, invalid }) => <Input id={id} type="email" inputMode="email" autoCapitalize="none" aria-describedby={describedBy} invalid={invalid} value={nm.access_email} onChange={(e) => setNm({ ...nm, access_email: e.target.value })} maxLength={120} />}
          </Field>
          <Field label="Color del anillo" error={errors.ring_color} className="sm:col-span-2">
            {() => <ColorField id="nm-color" value={nm.ring_color} onChange={(c) => setNm({ ...nm, ring_color: c })} />}
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="soft" onClick={() => setAdding(false)}>Cancelar</Button>
            <Button variant="blue" loading={saving} onClick={() => void addMember()} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
              Agregar integrante
            </Button>
          </div>
        </div>
      ) : null}
      <ul className="grid gap-3">
        {members.map((m) => (
          <MemberRow key={m.id} m={m} avatarSrc={memberAvatarSrc(m, order.get(m.id) ?? 99)} isAdmin={isAdmin} onSave={saveMember} />
        ))}
      </ul>
    </Card>
  );
}
