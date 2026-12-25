import type { Sb } from "@/lib/supabase/types";
import { must } from "@/lib/data/util";
import type { Chore, FreqKey } from "@/lib/data/types";

export type AseoData = { chores: Chore[] };

const FREQS = new Set<string>(["daily", "weekly", "biweekly", "monthly"]);

export async function fetchAseo(sb: Sb): Promise<AseoData> {
  const rows = must(await sb.from("chore_freshness").select("*").order("name", { ascending: true }));
  const chores: Chore[] = [];
  for (const r of rows) {
    if (!r.id || !r.name || !r.frequency || !FREQS.has(r.frequency) || !r.interval_days) continue;
    chores.push({
      id: r.id,
      name: r.name,
      icon: r.icon,
      frequency: r.frequency as FreqKey,
      interval_days: r.interval_days,
      last_done_at: r.last_done_at,
      last_done_by: r.last_done_by,
      assigned_to: r.assigned_to,
    });
  }
  return { chores };
}
