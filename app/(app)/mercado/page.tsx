import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { fetchMercado, type MercadoData } from "@/lib/data/mercado";
import { MercadoView } from "@/components/mercado/MercadoView";

export const metadata: Metadata = { title: "Mercado" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const supabase = await createClient();
  let initial: MercadoData | null = null;
  let initialError: string | null = null;
  try {
    initial = await fetchMercado(supabase);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "No pudimos cargar los datos.";
  }
  return <MercadoView initial={initial} initialError={initialError} initialTab={tab === "lista" ? "lista" : "inventario"} />;
}
