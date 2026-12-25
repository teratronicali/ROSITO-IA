import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Entrar" };

const NOTICES: Record<string, string> = {
  enlace: "El enlace no es válido o ya venció. Pide uno nuevo o entra con tu contraseña.",
  enlace_otro:
    "No pudimos terminar la verificación aquí. Si abriste el enlace en otro navegador o dispositivo, probablemente tu correo ya quedó confirmado: entra con tu contraseña.",
  confirmado: "Tu correo quedó confirmado. Ya puedes entrar.",
  clave: "Tu contraseña quedó actualizada. Entra con la nueva.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; aviso?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, "/hoy");
  const notice = sp.aviso ? (NOTICES[sp.aviso] ?? null) : null;
  return <LoginForm next={next} notice={notice} noticeIsError={sp.aviso === "enlace" || sp.aviso === "enlace_otro"} />;
}
