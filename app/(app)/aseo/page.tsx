import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchAseo, type AseoData } from "@/lib/data/aseo";
import { AseoView } from "@/components/aseo/AseoView";

export const metadata: Metadata = { title: "Aseo" };

export default async function Page() {
  const supabase = await createClient();
  let initial: AseoData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchAseo(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <AseoView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
