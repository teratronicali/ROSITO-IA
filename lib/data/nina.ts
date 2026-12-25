import type { Sb } from "@/lib/supabase/types";
import { dataErrorMessage } from "@/lib/errors";
import { must } from "@/lib/data/util";
import { fetchOpenShopping } from "@/lib/data/shopping";
import type { Appointment, Child, Diaper, ShoppingItem } from "@/lib/data/types";

export type NinaData = {
  profile: Child | null;
  diaper: Diaper | null;
  appointments: Appointment[];
  shopping: ShoppingItem[];
  /** Integrante (rol niña) a quien pertenecen las citas. */
  childMemberId: string | null;
};

export async function fetchNina(sb: Sb): Promise<NinaData> {
  const profRes = await sb.from("child_profiles").select("*").order("created_at", { ascending: true }).limit(1);
  if (profRes.error) throw new Error(dataErrorMessage(profRes.error));
  const profile = profRes.data?.[0] ?? null;

  let childMemberId = profile?.member_id ?? null;
  if (!childMemberId) {
    const m = await sb.from("family_members").select("id").eq("role", "child").eq("is_active", true).order("sort_order").limit(1);
    if (m.error) throw new Error(dataErrorMessage(m.error));
    childMemberId = m.data?.[0]?.id ?? null;
  }

  const [diapers, appts, shopping] = await Promise.all([
    profile
      ? sb.from("diaper_inventory").select("*").eq("child_id", profile.id).order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as Diaper[], error: null }),
    childMemberId
      ? sb.from("medical_appointments").select("*").eq("member_id", childMemberId).order("scheduled_at", { ascending: false }).limit(80)
      : Promise.resolve({ data: [] as Appointment[], error: null }),
    fetchOpenShopping(sb),
  ]);
  const diaperRows = must(diapers);
  const diaper = diaperRows.find((d) => d.size === profile?.diaper_size) ?? diaperRows[0] ?? null;
  return { profile, diaper, appointments: must(appts), shopping, childMemberId };
}
