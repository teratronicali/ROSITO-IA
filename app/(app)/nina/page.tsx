import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchNina, type NinaData } from "@/lib/data/nina";
import { NinaView } from "@/components/nina/NinaView";

export const metadata: Metadata = { title: "Niña" };

export default async function Page() {
  const supabase = await createClient();
  let initial: NinaData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchNina(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <NinaView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
