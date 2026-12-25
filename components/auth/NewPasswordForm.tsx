"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";

export function NewPasswordForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setFormError(null);
    const e: { password?: string; confirm?: string } = {};
    if (password.length < 8) e.password = "Mínimo 8 caracteres.";
    if (confirm !== password) e.confirm = "Las contraseñas no coinciden.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) {
        setFormError(authErrorMessage(error));
        return;
      }
      showToast({ message: "Contraseña actualizada.", tone: "success" });
      router.replace("/hoy");
      router.refresh();
    } catch (err) {
      setFormError(authErrorMessage(err as Error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-card anim-in p-6 md:p-8">
      <span className="mb-4 inline-flex size-14 items-center justify-center rounded-[20px] bg-blue-soft text-blue-text">
        <KeyRound size={26} aria-hidden="true" />
      </span>
      <h1 className="title text-2xl">Crea tu nueva contraseña</h1>
      <p className="mt-1.5 mb-5 text-sm text-ink-2">Elige una contraseña de al menos 8 caracteres.</p>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <Field label="Nueva contraseña" error={errors.password}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} type="password" autoComplete="new-password" value={password} invalid={invalid} aria-describedby={describedBy} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        <Field label="Repite la contraseña" error={errors.confirm}>
          {({ id, describedBy, invalid }) => (
            <Input id={id} type="password" autoComplete="new-password" value={confirm} invalid={invalid} aria-describedby={describedBy} onChange={(e) => setConfirm(e.target.value)} />
          )}
        </Field>
        {formError ? (
          <p role="alert" className="rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[13.5px] font-medium text-red-text">
            {formError}
          </p>
        ) : null}
        <Button type="submit" variant="red" size="lg" loading={loading}>
          Guardar contraseña
        </Button>
      </form>
    </div>
  );
}
