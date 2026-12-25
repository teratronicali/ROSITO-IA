import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchAjustes, type AjustesData } from "@/lib/data/ajustes";
import { AjustesView } from "@/components/ajustes/AjustesView";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Page() {
  const supabase = await createClient();
  let initial: AjustesData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchAjustes(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <AjustesView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
