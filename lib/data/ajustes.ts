import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";
import { must } from "@/lib/data/util";

export type MemberRowData = Pick<
  Tables<"family_members">,
  "id" | "display_name" | "role" | "ring_color" | "birth_date" | "is_active" | "access_email" | "auth_user_id" | "sort_order" | "avatar_url"
>;
export type AjustesData = { members: MemberRowData[]; pets: Tables<"pets">[] };
export const AJUSTES_TABLES = ["family_members", "pets", "child_profiles"];

export async function fetchAjustes(sb: Sb): Promise<AjustesData> {
  const [members, pets] = await Promise.all([
    sb
      .from("family_members")
      .select("id, display_name, role, ring_color, birth_date, is_active, access_email, auth_user_id, sort_order, avatar_url")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    sb.from("pets").select("*").eq("is_active", true).order("created_at", { ascending: true }),
  ]);
  return { members: must(members), pets: must(pets) };
}
