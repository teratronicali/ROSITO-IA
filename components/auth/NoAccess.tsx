import { LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

const COPY = {
  unauthorized: {
    title: "Tu correo todavía no está autorizado",
    body: "Pídele al administrador del hogar que autorice este correo en Ajustes. Cuando lo haga, vuelve a entrar.",
  },
  unconfirmed: {
    title: "Falta confirmar tu correo",
    body: "Abre el enlace que te enviamos por correo y luego vuelve a entrar.",
  },
  error: {
    title: "No pudimos verificar tu acceso",
    body: "Revisa tu conexión e inténtalo de nuevo. Si sigue igual, cierra sesión y vuelve a entrar.",
  },
} as const;

/**
 * Pantalla final para quien inició sesión pero no está vinculado al hogar.
 * No redirige a ningún lado (evita bucles): solo permite reintentar o cerrar sesión.
 */
export function NoAccess({ kind, email }: { kind: keyof typeof COPY; email: string }) {
  const c = COPY[kind];
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-4 py-8">
      <div className="mb-6 flex justify-center">
        <Logo size={48} />
      </div>
      <div className="glass-card p-6 text-center md:p-8">
        <span className="mx-auto mb-4 inline-flex size-16 items-center justify-center rounded-[22px] bg-warn-soft text-warn">
          <ShieldAlert size={30} aria-hidden="true" />
        </span>
        <h1 className="title text-2xl">{c.title}</h1>
        <p className="mt-2 text-sm text-ink-2">{c.body}</p>
        {email ? (
          <p className="mt-3 text-[13px] text-ink-3">
            Sesión: <strong className="text-ink-2">{email}</strong>
          </p>
        ) : null}
        <div className="mt-6 grid gap-2.5">
          {kind !== "unauthorized" ? (
            <a
              href="/hoy"
              className="press inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-transparent bg-[image:var(--brand-blue-gradient)] px-6 text-[15px] font-bold text-white no-underline"
            >
              <RefreshCw size={18} aria-hidden="true" /> Reintentar
            </a>
          ) : null}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="press inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-line bg-solid px-6 text-[15px] font-bold text-ink"
            >
              <LogOut size={18} aria-hidden="true" /> Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
