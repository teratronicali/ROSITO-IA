import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchEntrenos, type EntrenosData } from "@/lib/data/entrenos";
import { today, weekRange } from "@/lib/dates";
import { EntrenosView } from "@/components/entrenos/EntrenosView";

export const metadata: Metadata = { title: "Entrenos" };

export default async function Page() {
  const supabase = await createClient();
  let initial: EntrenosData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchEntrenos(supabase, weekRange(today()).start);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <EntrenosView initial={initial} initialError={initialError} nowIso={new Date().toISOString()} />;
}
