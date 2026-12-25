import type { Tables } from "@/types/database";
import type { Sb } from "@/lib/supabase/types";
import { isoWeekday, today, weekRange } from "@/lib/dates";
import { must } from "@/lib/data/util";
import { fetchPerras, type PerrasData } from "@/lib/data/perras";
import { fetchAseo, type AseoData } from "@/lib/data/aseo";
import { fetchMercado, type MercadoData } from "@/lib/data/mercado";
import { fetchNina, type NinaData } from "@/lib/data/nina";
import { fetchFinanzasMes, type FinanzasRaw } from "@/lib/data/finanzas";
import type { Meal, Workout } from "@/lib/data/types";

export type HoyData = {
  perras: PerrasData;
  aseo: AseoData;
  mercado: MercadoData;
  nina: NinaData;
  fin: FinanzasRaw;
  workouts: Workout[];
  meals: Meal[];
  events: Tables<"calendar_events">[];
  appointments: Tables<"medical_appointments">[];
};

export async function fetchHoy(sb: Sb): Promise<HoyData> {
  const day = today();
  const week = weekRange(day).start;
  const dow = isoWeekday(day);
  const [perras, aseo, mercado, nina, fin, workouts, meals, events, appts] = await Promise.all([
    fetchPerras(sb),
    fetchAseo(sb),
    fetchMercado(sb),
    fetchNina(sb),
    fetchFinanzasMes(sb, day),
    sb.from("workout_plans").select("*").eq("week_start", week).eq("day_of_week", dow),
    sb.from("meal_plans").select("*").eq("week_start", week).eq("day_of_week", dow),
    sb.from("calendar_events").select("*"),
    sb.from("medical_appointments").select("*").eq("status", "scheduled").gte("scheduled_at", new Date(Date.now() - 86_400_000).toISOString()).order("scheduled_at").limit(30),
  ]);
  return { perras, aseo, mercado, nina, fin, workouts: must(workouts), meals: must(meals), events: must(events), appointments: must(appts) };
}

export const HOY_TABLES = [
  "pets",
  "pet_feedings",
  "chore_logs",
  "household_chores",
  "inventory_items",
  "shopping_list_items",
  "diaper_inventory",
  "child_profiles",
  "bill_payments",
  "recurring_bills",
  "expenses",
  "income_entries",
  "workout_plans",
  "meal_plans",
  "calendar_events",
  "medical_appointments",
];
