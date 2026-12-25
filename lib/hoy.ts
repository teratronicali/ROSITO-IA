import { isoDayOf, today } from "@/lib/dates";
import { choreStatus } from "@/lib/freshness";
import { findFeeding } from "@/lib/perras";
import type { Chore, Feeding, Pet, Workout } from "@/lib/data/types";

/**
 * Progreso del día: 2 turnos de comida por perra + tareas de aseo que tocan hoy
 * (las que ya vencieron o las que se hicieron hoy) + entrenos asignados.
 */
export function dayProgress(input: { pets: Pet[]; feedings: Feeding[]; chores: Chore[]; workouts: Workout[]; now: Date }) {
  const day = today(input.now);
  let total = 0;
  let done = 0;

  for (const p of input.pets) {
    for (const slot of ["morning", "night"] as const) {
      total++;
      if (findFeeding(input.feedings, p.id, day, slot)) done++;
    }
  }
  for (const c of input.chores) {
    const s = choreStatus(c, input.now);
    const doneToday = c.last_done_at ? isoDayOf(c.last_done_at) === day : false;
    if (doneToday || s.level === "due") {
      total++;
      if (doneToday) done++;
    }
  }
  for (const w of input.workouts) {
    total++;
    if (w.is_completed) done++;
  }
  return { total, done, pending: total - done, pct: total === 0 ? 100 : Math.round((done / total) * 100) };
}
