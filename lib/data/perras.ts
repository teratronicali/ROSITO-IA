import type { Sb } from "@/lib/supabase/types";
import { addDays, today } from "@/lib/dates";
import { must } from "@/lib/data/util";
import { fetchOpenShopping } from "@/lib/data/shopping";
import type { Feeding, Pet, ShoppingItem } from "@/lib/data/types";

export type PerrasData = { pets: Pet[]; feedings: Feeding[]; shopping: ShoppingItem[] };

export async function fetchPerras(sb: Sb): Promise<PerrasData> {
  const from = addDays(today(), -6);
  const [pets, feedings, shopping] = await Promise.all([
    sb.from("pets").select("*").eq("is_active", true).order("created_at", { ascending: true }).order("name", { ascending: true }),
    sb.from("pet_feedings").select("*").gte("fed_on", from).order("fed_at", { ascending: true }),
    fetchOpenShopping(sb),
  ]);
  return { pets: must(pets), feedings: must(feedings), shopping };
}
