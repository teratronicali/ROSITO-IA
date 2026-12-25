import type { Tables } from "@/types/database";

export type Pet = Tables<"pets">;
export type Feeding = Tables<"pet_feedings">;
export type ShoppingItem = Tables<"shopping_list_items">;
export type InventoryItem = Tables<"inventory_items">;
export type Child = Tables<"child_profiles">;
export type Diaper = Tables<"diaper_inventory">;
export type Appointment = Tables<"medical_appointments">;
export type Workout = Tables<"workout_plans">;
export type Meal = Tables<"meal_plans">;

export type FreqKey = "daily" | "weekly" | "biweekly" | "monthly";
export type Chore = {
  id: string;
  name: string;
  icon: string | null;
  frequency: FreqKey;
  interval_days: number;
  last_done_at: string | null;
  last_done_by: string | null;
  assigned_to: string | null;
};

export type Slot = "morning" | "night";
export type InvStatus = "have" | "low" | "out";
