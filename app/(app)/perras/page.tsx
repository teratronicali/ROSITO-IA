import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchPerras, type PerrasData } from "@/lib/data/perras";
import { PerrasView } from "@/components/perras/PerrasView";

export const metadata: Metadata = { title: "Perras" };

export default async function Page() {
  const supabase = await createClient();
  let initial: PerrasData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchPerras(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <PerrasView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
