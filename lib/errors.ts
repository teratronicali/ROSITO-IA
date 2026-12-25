/** Traduce errores de Supabase (Auth y PostgREST) a español claro. */
type AnyError = { message?: string; code?: string; status?: number; name?: string } | null | undefined;

const AUTH_BY_CODE: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Aún no confirmas tu correo. Revisa tu bandeja de entrada.",
  user_already_exists: "Ya existe una cuenta con ese correo. Prueba entrando.",
  email_exists: "Ya existe una cuenta con ese correo. Prueba entrando.",
  weak_password: "La contraseña es muy débil. Usa al menos 8 caracteres.",
  same_password: "La nueva contraseña debe ser distinta a la actual.",
  over_email_send_rate_limit: "Se enviaron muchos correos. Espera unos minutos e inténtalo de nuevo.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
  email_address_invalid: "Ese correo no es válido.",
  validation_failed: "Revisa los datos e inténtalo de nuevo.",
  signup_disabled: "Crear cuentas está desactivado por ahora.",
  otp_expired: "El enlace venció. Pide uno nuevo.",
  flow_state_not_found: "El enlace ya no es válido. Pide uno nuevo.",
  session_not_found: "Tu sesión terminó. Entra de nuevo.",
  user_not_found: "No encontramos esa cuenta.",
};

export function authErrorMessage(error: AnyError): string {
  if (!error) return "Ocurrió un error inesperado.";
  if (error.code && AUTH_BY_CODE[error.code]) return AUTH_BY_CODE[error.code] as string;
  const m = (error.message ?? "").toLowerCase();
  if (m.includes("invalid login")) return AUTH_BY_CODE.invalid_credentials as string;
  if (m.includes("not confirmed")) return AUTH_BY_CODE.email_not_confirmed as string;
  if (m.includes("already registered")) return AUTH_BY_CODE.user_already_exists as string;
  if (m.includes("rate limit")) return AUTH_BY_CODE.over_email_send_rate_limit as string;
  if (m.includes("password")) return "La contraseña no cumple los requisitos (mínimo 8 caracteres).";
  if (m.includes("fetch") || m.includes("network")) return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
  return "No pudimos completar la acción. Inténtalo de nuevo.";
}

/** Errores de datos (PostgREST / RPC) para mostrar en un toast. */
export function dataErrorMessage(error: AnyError): string {
  if (!error) return "Ocurrió un error inesperado.";
  const m = error.message ?? "";
  switch (error.code) {
    case "42501":
      return "No tienes permiso para hacer esto.";
    case "23505":
      return "Eso ya está registrado.";
    case "23503":
      return "Falta un dato relacionado o aún se está usando.";
    case "23514":
    case "22003":
      return "Algún valor no es válido. Revísalo e inténtalo de nuevo.";
    case "PGRST301":
    case "PGRST303":
      return "Tu sesión terminó. Entra de nuevo.";
  }
  // Mensajes propios de la base (RAISE EXCEPTION) ya vienen en español.
  if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(m) && /[áéíóúñ ]/.test(m) && !/^(Failed|TypeError|Network|JWT)/.test(m)) return m;
  if (m.toLowerCase().includes("fetch")) return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
  return "No pudimos guardar el cambio. Inténtalo de nuevo.";
}
