import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Destino de los enlaces de correo (confirmar cuenta, recuperar contraseña).
 * Soporta ?code= (PKCE) y ?token_hash=&type= (OTP). Solo redirige a rutas internas.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"), "/hoy");

  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const fail = (aviso = "enlace") => go(`/login?aviso=${aviso}`);

  const supabase = await createClient();

  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return fail();
    return go(type === "recovery" ? "/nueva-contrasena" : next);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Casi siempre falla porque el enlace se abrió en otro navegador (falta el código de verificación local).
    if (error) return fail("enlace_otro");
    return go(next);
  }

  return fail();
}
