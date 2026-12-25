import type { Sb } from "@/lib/supabase/types";
import { must } from "@/lib/data/util";
import { fetchOpenShopping } from "@/lib/data/shopping";
import type { InventoryItem, ShoppingItem } from "@/lib/data/types";

export type MercadoData = { inventory: InventoryItem[]; shopping: ShoppingItem[] };

export async function fetchMercado(sb: Sb): Promise<MercadoData> {
  const [inventory, shopping] = await Promise.all([
    sb.from("inventory_items").select("*").order("name", { ascending: true }),
    fetchOpenShopping(sb),
  ]);
  return { inventory: must(inventory), shopping };
}
