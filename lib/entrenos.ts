import type { InventoryItem, Meal, ShoppingItem, Workout } from "@/lib/data/types";
import { addDays, dateFromIso, weekRange } from "@/lib/dates";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export const DAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export const DAY_LONG = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const MEAL_LABEL: Record<MealType, string> = { breakfast: "Desayuno", lunch: "Almuerzo", dinner: "Cena", snack: "Snacks" };

/** "21 al 27 de diciembre" o "28 de dic al 3 de ene" si la semana cruza de mes. */
export function weekLabel(weekStart: string): string {
  const { days } = weekRange(weekStart);
  const a = dateFromIso(days[0]!);
  const b = dateFromIso(days[6]!);
  if (a.getMonth() === b.getMonth()) return `${format(a, "d", { locale: es })} al ${format(b, "d 'de' MMMM", { locale: es })}`;
  return `${format(a, "d 'de' MMM", { locale: es }).replace(".", "")} al ${format(b, "d 'de' MMM", { locale: es }).replace(".", "")}`;
}

export const prevWeek = (weekStart: string) => addDays(weekStart, -7);

type Row = Pick<Workout, "member_id" | "week_start" | "is_completed">;

/**
 * Racha semanal de un integrante: semanas seguidas con TODOS sus entrenos hechos.
 * La semana en curso suma si ya está completa; si aún no, no corta la racha (se empieza a contar desde la anterior).
 */
export function weeklyStreak(rows: Row[], memberId: string, currentWeekStart: string): number {
  const byWeek = new Map<string, { total: number; done: number }>();
  for (const r of rows) {
    if (r.member_id !== memberId) continue;
    const w = byWeek.get(r.week_start) ?? { total: 0, done: 0 };
    w.total++;
    if (r.is_completed) w.done++;
    byWeek.set(r.week_start, w);
  }
  const full = (ws: string) => {
    const w = byWeek.get(ws);
    return !!w && w.total > 0 && w.done === w.total;
  };
  let streak = 0;
  let ws = currentWeekStart;
  if (full(ws)) streak++;
  ws = prevWeek(ws);
  while (full(ws)) {
    streak++;
    ws = prevWeek(ws);
  }
  return streak;
}

/** Minúsculas, sin tildes ni signos; cada palabra en singular simple. */
function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t));
}
export const normalizeName = (text: string) => tokens(text).sort().join(" ");

/** ¿Es el mismo producto? Igual, o el ingrediente está contenido en el nombre ("leche" ⊂ "leche entera"). */
export function sameProduct(ingredient: string, product: string): boolean {
  const a = tokens(ingredient);
  const b = tokens(product);
  if (a.length === 0 || b.length === 0) return false;
  return a.every((t) => b.includes(t));
}

const FRIDGE = ["leche", "yogur", "queso", "huevo", "pollo", "carne", "res", "cerdo", "pescado", "jamon", "mantequilla", "crema", "verdura", "tomate", "cebolla", "lechuga", "fruta", "banano", "mango", "papaya", "zanahoria", "gallina", "salchicha", "pechuga", "atun", "aguacate", "limon", "fresa", "mora"];
export function guessCategory(name: string): "nevera" | "despensa" {
  const t = tokens(name);
  return FRIDGE.some((f) => t.includes(f)) ? "nevera" : "despensa";
}

export type MissingPlan = {
  /** Se van a agregar a la lista. */
  add: { name: string; inventory: InventoryItem | null }[];
  /** Ya hay en casa (inventario en «Hay»). */
  atHome: string[];
  /** Ya estaban en la lista de mercado. */
  inList: string[];
};

/** Compara los ingredientes de la semana contra el inventario y la lista abierta. */
export function planMissing(meals: Pick<Meal, "ingredients">[], inventory: InventoryItem[], shopping: ShoppingItem[]): MissingPlan {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const m of meals) {
    for (const raw of m.ingredients ?? []) {
      const name = raw.trim();
      const key = normalizeName(name);
      if (!name || !key || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
  }
  const out: MissingPlan = { add: [], atHome: [], inList: [] };
  for (const name of names) {
    const inv = inventory.find((i) => sameProduct(name, i.name)) ?? null;
    if (inv?.status === "have") {
      out.atHome.push(name);
      continue;
    }
    const listed = shopping.some((s) => (inv && s.inventory_item_id === inv.id) || sameProduct(name, s.name) || sameProduct(s.name, name));
    if (listed) out.inList.push(name);
    else out.add.push({ name, inventory: inv });
  }
  return out;
}
