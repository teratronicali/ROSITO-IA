import type { Sb } from "@/lib/supabase/types";
import { dataErrorMessage } from "@/lib/errors";
import { must } from "@/lib/data/util";
import type { ShoppingItem } from "@/lib/data/types";

export async function fetchOpenShopping(sb: Sb): Promise<ShoppingItem[]> {
  return must(
    await sb.from("shopping_list_items").select("*").is("completed_trip_at", null).order("created_at", { ascending: true }),
  );
}

/**
 * Agrega a la lista abierta sin duplicar: revisa en la base (no solo en pantalla) si ya hay un
 * producto con el mismo nombre y categoría, para que dos personas tocando a la vez no lo dupliquen.
 */
export async function addShoppingOnce(
  sb: Sb,
  input: { name: string; category: string; source: ShoppingItem["source"]; memberId: string | null; quantity?: number },
): Promise<{ row: ShoppingItem; created: boolean }> {
  const escaped = input.name.replace(/[\\%_]/g, (c) => `\\${c}`);
  const existing = await sb
    .from("shopping_list_items")
    .select("*")
    .is("completed_trip_at", null)
    .eq("category", input.category)
    .ilike("name", escaped)
    .limit(1);
  if (existing.error) throw new Error(dataErrorMessage(existing.error));
  const found = existing.data?.[0];
  if (found) return { row: found, created: false };

  const res = await sb
    .from("shopping_list_items")
    .insert({
      name: input.name,
      category: input.category,
      quantity: input.quantity ?? 1,
      source: input.source,
      added_by: input.memberId,
    })
    .select()
    .single();
  if (res.error) throw new Error(dataErrorMessage(res.error));
  return { row: res.data, created: true };
}
