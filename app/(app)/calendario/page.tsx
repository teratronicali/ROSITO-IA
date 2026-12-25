import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchCalendario, type CalendarioData } from "@/lib/data/calendario";
import { CalendarioView } from "@/components/calendario/CalendarioView";

export const metadata: Metadata = { title: "Calendario" };

export default async function Page() {
  const supabase = await createClient();
  let initial: CalendarioData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchCalendario(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <CalendarioView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
