import type { Sb } from "@/lib/supabase/types";
import { addDays, today, weekRange } from "@/lib/dates";
import { must } from "@/lib/data/util";
import { fetchOpenShopping } from "@/lib/data/shopping";
import type { InventoryItem, Meal, ShoppingItem, Workout } from "@/lib/data/types";

export type EntrenosData = {
  /** Lunes de la semana que muestran `workouts` y `meals`. */
  weekStart: string;
  workouts: Workout[];
  /** Cumplimiento de las últimas semanas (para la racha), siempre hasta la semana en curso. */
  history: Pick<Workout, "member_id" | "week_start" | "is_completed">[];
  meals: Meal[];
  inventory: InventoryItem[];
  shopping: ShoppingItem[];
};

export const ENTRENOS_TABLES = ["workout_plans", "meal_plans", "inventory_items", "shopping_list_items", "family_members"];

export async function fetchEntrenos(sb: Sb, weekStart: string): Promise<EntrenosData> {
  const current = weekRange(today()).start;
  const [workouts, history, meals, inventory, shopping] = await Promise.all([
    sb.from("workout_plans").select("*").eq("week_start", weekStart).order("day_of_week"),
    sb.from("workout_plans").select("member_id, week_start, is_completed").gte("week_start", addDays(current, -7 * 26)).lte("week_start", current),
    sb.from("meal_plans").select("*").eq("week_start", weekStart).order("day_of_week"),
    sb.from("inventory_items").select("*"),
    fetchOpenShopping(sb),
  ]);
  return { weekStart, workouts: must(workouts), history: must(history), meals: must(meals), inventory: must(inventory), shopping };
}
