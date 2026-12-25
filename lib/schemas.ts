import { z } from "zod";

/** Primer mensaje de error por campo de un resultado de zod. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Interpreta "1.250.000", "$ 45000" o "45,000" como un entero en COP. */
export function parseCOP(text: string): number {
  const digits = text.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha");

export const EXPENSE_CATEGORIES = [
  "mercado",
  "hogar",
  "nina",
  "mascotas",
  "salud",
  "transporte",
  "entretenimiento",
  "regalos",
  "compras_extra",
  "otros",
] as const;

export const expenseSchema = z.object({
  amount: z.number().int("Escribe un monto válido").positive("Escribe el monto").max(999_999_999, "El monto es demasiado grande"),
  category: z.enum(EXPENSE_CATEGORIES),
  description: z.string().trim().max(120, "Máximo 120 caracteres"),
  paid_by: z.string().min(1, "¿Quién pagó?"),
  spent_on: isoDate,
  notes: z.string().trim().max(300).optional(),
});

export const choreSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre de la tarea").max(60, "Máximo 60 caracteres"),
  icon: z.string(),
  frequency: z.enum(["daily", "weekly", "biweekly", "monthly"]),
  interval_days: z.number().int("Usa un número entero").min(1, "Mínimo 1 día").max(365, "Máximo 365 días"),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del producto").max(80, "Máximo 80 caracteres"),
  category: z.enum(["nevera", "despensa", "aseo", "bebe", "mascotas", "otros"]),
  unit: z.string().trim().max(20, "Máximo 20 caracteres"),
  quantity: z.number().min(0, "No puede ser negativa").max(100000).nullable(),
  notes: z.string().trim().max(200).optional(),
});

export const appointmentSchema = z.object({
  title: z.string().trim().min(1, "Escribe de qué es la cita").max(100, "Máximo 100 caracteres"),
  kind: z.enum(["consulta", "control", "vacuna", "odontologia", "veterinaria", "otro"]),
  date: isoDate,
  time: z.string().regex(/^\d{2}:\d{2}$/, "Elige la hora"),
  location: z.string().trim().max(120),
  doctor: z.string().trim().max(120),
  notes: z.string().trim().max(300),
  reminder_days_before: z.number().int().min(0, "Mínimo 0").max(60, "Máximo 60"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(80),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida").or(z.literal("")),
  diaper_size: z.string().trim().max(10),
  pediatrician: z.string().trim().max(120),
  notes: z.string().trim().max(1000),
  units_per_pack: z.number().int("Usa un número entero").min(1, "Mínimo 1").max(500),
  low_threshold: z.number().int("Usa un número entero").min(0, "Mínimo 0").max(500),
});

const optionalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida").or(z.literal(""));

export const incomeSchema = z.object({
  source: z.string().trim().min(1, "¿De qué es el ingreso?").max(80, "Máximo 80 caracteres"),
  amount: z.number().int("Escribe un monto válido").positive("Escribe el monto").max(999_999_999, "El monto es demasiado grande"),
  received_on: isoDate,
  period: z.enum(["first_half", "second_half", "monthly", "other"]),
  member_id: z.string(),
  notes: z.string().trim().max(300),
});

export const BILL_CATEGORIES = ["vivienda", "administracion", "servicios", "credito", "suscripcion", "otros"] as const;
export const billSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del pago").max(80, "Máximo 80 caracteres"),
  category: z.enum(BILL_CATEGORIES),
  estimated_amount: z.number().int("Escribe un monto válido").min(0, "No puede ser negativo").max(999_999_999, "El monto es demasiado grande"),
  due_day: z.number().int("Usa un número entero").min(1, "Del 1 al 31").max(31, "Del 1 al 31"),
  notes: z.string().trim().max(200),
});

export const paymentSchema = z.object({
  actual_amount: z.number().int("Escribe un monto válido").min(0, "No puede ser negativo").max(999_999_999, "El monto es demasiado grande"),
  paid_on: isoDate,
});

export const eventSchema = z.object({
  title: z.string().trim().min(1, "Escribe el nombre").max(100, "Máximo 100 caracteres"),
  event_type: z.enum(["birthday", "appointment", "event"]),
  event_date: isoDate,
  event_time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida").or(z.literal("")),
  member_id: z.string(),
  gift_idea: z.string().trim().max(200),
  reminder_days_before: z.number().int().min(0, "Mínimo 0").max(60, "Máximo 60"),
  notes: z.string().trim().max(300),
});

export const workoutSchema = z.object({
  workout_type: z.string().trim().min(1, "¿Qué entreno es?").max(60, "Máximo 60 caracteres"),
  duration_minutes: z.number().int("Usa un número entero").min(1, "Mínimo 1 minuto").max(600, "Máximo 600 minutos").nullable(),
  details: z.string().trim().max(300),
});

export const mealSchema = z.object({
  title: z.string().trim().min(1, "¿Qué se come?").max(100, "Máximo 100 caracteres"),
  ingredients: z.string().max(600, "Máximo 600 caracteres"),
  notes: z.string().trim().max(300),
});

export const memberSchema = z.object({
  display_name: z.string().trim().min(1, "Escribe el nombre").max(40, "Máximo 40 caracteres"),
  ring_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color no válido"),
  birth_date: optionalDate,
});

export const newMemberSchema = memberSchema.extend({
  role: z.enum(["adult", "helper", "child"]),
  access_email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Correo no válido"),
});

export const petSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(40, "Máximo 40 caracteres"),
  portion_notes: z.string().trim().max(200),
  daily_consumption_kg: z.number().positive("Debe ser mayor que 0").max(20, "Máximo 20 kg").nullable(),
  food_bag_kg: z.number().positive("Debe ser mayor que 0").max(100, "Máximo 100 kg"),
  food_low_threshold_kg: z.number().min(0, "No puede ser negativo").max(100, "Máximo 100 kg"),
});

/** Interpreta "1,5" o "1.5" como número (para kilos). */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
