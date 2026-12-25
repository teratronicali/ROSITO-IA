"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";

type Mode = "signin" | "signup" | "forgot" | "check";
const MIN_PASSWORD = 8;
const RESEND_SECONDS = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({ next, notice, noticeIsError }: { next: string; notice: string | null; noticeIsError: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [checkKind, setCheckKind] = useState<"signup" | "recovery">("signup");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const confirmUrl = (nextPath?: string) =>
    `${window.location.origin}/auth/confirm${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;

  function validate(needPassword: boolean): boolean {
    const e: { email?: string; password?: string } = {};
    if (!EMAIL_RE.test(email.trim())) e.email = "Escribe un correo válido.";
    if (needPassword) {
      if (mode === "signup" && password.length < MIN_PASSWORD) e.password = `Mínimo ${MIN_PASSWORD} caracteres.`;
      if (mode === "signin" && password.length === 0) e.password = "Escribe tu contraseña.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setFormError(null);
    if (!validate(mode !== "forgot")) return;
    setLoading(true);
    const supabase = createClient();
    const mail = email.trim();

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) {
          if (error.code === "email_not_confirmed") {
            setCheckKind("signup");
            setMode("check");
          } else setFormError(authErrorMessage(error));
          return;
        }
        router.replace(next);
        router.refresh();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { emailRedirectTo: confirmUrl(next) },
        });
        if (error) {
          setFormError(authErrorMessage(error));
          return;
        }
        if (data.session) {
          router.replace(next);
          router.refresh();
          return;
        }
        setCheckKind("signup");
        setCooldown(RESEND_SECONDS);
        setMode("check");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: confirmUrl("/nueva-contrasena"),
        });
        if (error) {
          setFormError(authErrorMessage(error));
          return;
        }
        setCheckKind("recovery");
        setCooldown(RESEND_SECONDS);
        setMode("check");
      }
    } catch (err) {
      setFormError(authErrorMessage(err as Error));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (cooldown > 0) return;
    setLoading(true);
    const supabase = createClient();
    const mail = email.trim();
    const { error } =
      checkKind === "signup"
        ? await supabase.auth.resend({ type: "signup", email: mail, options: { emailRedirectTo: confirmUrl(next) } })
        : await supabase.auth.resetPasswordForEmail(mail, { redirectTo: confirmUrl("/nueva-contrasena") });
    setLoading(false);
    if (error) {
      showToast({ message: authErrorMessage(error), tone: "error" });
      return;
    }
    setCooldown(RESEND_SECONDS);
    showToast({ message: "Te enviamos el correo de nuevo.", tone: "success" });
  }

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
  };

  if (mode === "check") {
    return (
      <div className="glass-card anim-in p-6 text-center md:p-8">
        <span className="mx-auto mb-4 inline-flex size-16 items-center justify-center rounded-[22px] bg-blue-soft text-blue-text">
          <MailCheck size={30} aria-hidden="true" />
        </span>
        <h1 className="title text-2xl">Revisa tu correo</h1>
        <p className="mt-2 text-sm text-ink-2">
          {checkKind === "signup" ? "Enviamos un enlace para confirmar tu cuenta a" : "Enviamos un enlace para cambiar tu contraseña a"}{" "}
          <strong className="text-ink">{email.trim()}</strong>. Ábrelo desde este mismo dispositivo. Si no lo ves, mira en correo no deseado.
        </p>
        <div className="mt-6 grid gap-2.5">
          <Button variant="blue" size="lg" onClick={resend} disabled={cooldown > 0} loading={loading}>
            {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar correo"}
          </Button>
          <Button variant="ghost" onClick={() => switchMode("signin")} icon={<ArrowLeft size={16} aria-hidden="true" />}>
            Volver a entrar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card anim-in p-6 md:p-8">
      {mode === "forgot" ? (
        <>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="press mb-3 -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border-0 bg-transparent px-2 text-sm font-semibold text-ink-2"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Volver
          </button>
          <h1 className="title text-2xl">¿Olvidaste tu contraseña?</h1>
          <p className="mt-2 mb-6 text-sm text-ink-2">Escribe tu correo y te enviamos un enlace para crear una nueva.</p>
        </>
      ) : (
        <>
          <h1 className="title mb-2 text-2xl">{mode === "signin" ? "Bienvenido de vuelta" : "Crea tu cuenta"}</h1>
          <p className="mb-6 text-sm text-ink-2">
            {mode === "signin" ? "Entra para ver cómo va el día en casa." : "Usa el correo que el administrador autorizó para tu acceso."}
          </p>
          <Tabs<"signin" | "signup">
            label="Acceso"
            idPrefix="acceso"
            value={mode}
            onChange={(v) => switchMode(v)}
            className="mb-5 w-full [&>button]:flex-1 [&>button]:justify-center"
            options={[
              { value: "signin", label: "Entrar" },
              { value: "signup", label: "Crear cuenta" },
            ]}
          />
        </>
      )}

      {notice ? (
        <p
          role={noticeIsError ? "alert" : "status"}
          className={`mb-4 rounded-[14px] px-3.5 py-2.5 text-[13.5px] font-medium ${noticeIsError ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok"}`}
        >
          {notice}
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="grid gap-4" id={`acceso-panel-${mode === "forgot" ? "signin" : mode}`} role={mode === "forgot" ? undefined : "tabpanel"}>
        <Field label="Correo" error={errors.email}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              placeholder="tu@correo.com"
              value={email}
              invalid={invalid}
              aria-describedby={describedBy}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>

        {mode !== "forgot" ? (
          <Field
            label="Contraseña"
            error={errors.password}
            hint={mode === "signup" ? `Mínimo ${MIN_PASSWORD} caracteres.` : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder="••••••••"
                value={password}
                invalid={invalid}
                aria-describedby={describedBy}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
        ) : null}

        {formError ? (
          <p role="alert" className="rounded-[14px] bg-red-soft px-3.5 py-2.5 text-[13.5px] font-medium text-red-text">
            {formError}
          </p>
        ) : null}

        <Button type="submit" variant="red" size="lg" loading={loading} icon={mode === "forgot" ? <Mail size={18} aria-hidden="true" /> : undefined}>
          {mode === "signin" ? "Entrar" : mode === "signup" ? "Crear cuenta" : "Enviar enlace"}
        </Button>

        {mode === "signin" ? (
          <button
            type="button"
            onClick={() => switchMode("forgot")}
            className="press min-h-11 rounded-full border-0 bg-transparent text-sm font-semibold text-blue-text"
          >
            Olvidé mi contraseña
          </button>
        ) : null}
      </form>
    </div>
  );
}
