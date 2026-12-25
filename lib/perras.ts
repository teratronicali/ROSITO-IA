import { bogotaHour } from "@/lib/dates";
import type { Feeding, Pet, Slot } from "@/lib/data/types";

export function findFeeding(fs: Feeding[], petId: string, day: string, slot: Slot): Feeding | undefined {
  return fs.find((f) => f.pet_id === petId && f.fed_on === day && f.slot === slot);
}

/** Turno "en curso": antes de las 2 p. m. es la mañana; después, la noche. */
export function currentSlot(now: Date): Slot {
  return bogotaHour(now).hour < 14 ? "morning" : "night";
}

/** Días estimados que alcanza el alimento de una perra (null si no hay consumo definido). */
export function petFoodDays(p: Pet): number | null {
  if (!p.daily_consumption_kg || p.daily_consumption_kg <= 0) return null;
  return Math.floor(p.food_stock_kg / p.daily_consumption_kg);
}

export function isFoodLow(p: Pet): boolean {
  return p.food_stock_kg <= p.food_low_threshold_kg;
}

/** Resumen del alimento de todas las perras (para la barra de Hoy). */
export function foodSummary(pets: Pet[]) {
  const kg = pets.reduce((a, p) => a + p.food_stock_kg, 0);
  const cap = pets.reduce((a, p) => a + p.food_bag_kg, 0);
  const use = pets.reduce((a, p) => a + (p.daily_consumption_kg ?? 0), 0);
  const days = use > 0 ? Math.floor(kg / use) : null;
  return { kg, cap, days, low: pets.some(isFoodLow) };
}

export const feedingVerb = (slot: Slot, plural: boolean) =>
  slot === "morning" ? (plural ? "Desayunaron las dos" : "Desayunó") : plural ? "Cenaron las dos" : "Cenó";
