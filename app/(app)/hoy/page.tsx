import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchHoy, type HoyData } from "@/lib/data/hoy";
import { HoyView } from "@/components/hoy/HoyView";

export const metadata: Metadata = { title: "Hoy" };

export default async function Page() {
  const supabase = await createClient();
  let initial: HoyData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchHoy(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <HoyView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
