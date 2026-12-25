import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchFinanzasPage, type FinanzasPage } from "@/lib/data/finanzas";
import { today } from "@/lib/dates";
import { FinanzasView } from "@/components/finanzas/FinanzasView";

export const metadata: Metadata = { title: "Finanzas" };

export default async function Page() {
  const supabase = await createClient();
  let initial: FinanzasPage | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchFinanzasPage(supabase, today());
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <FinanzasView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
