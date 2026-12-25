import { dataErrorMessage } from "@/lib/errors";

/** Devuelve los datos o lanza un Error con mensaje en español (para el estado de error de la pantalla). */
export function must<T>(res: { data: T | null; error: { message?: string; code?: string } | null }): T {
  if (res.error) throw new Error(dataErrorMessage(res.error));
  return (res.data ?? ([] as unknown)) as T;
}
