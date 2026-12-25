import {
  Baby,
  Bath,
  BedDouble,
  BrushCleaning,
  Droplets,
  Egg,
  PawPrint,
  Package,
  Refrigerator,
  ShoppingBasket,
  Shirt,
  Sparkles,
  SprayCan,
  Trash2,
  Utensils,
  WashingMachine,
  Wind,
  type LucideIcon,
} from "lucide-react";

/** Íconos disponibles para tareas de aseo (se guarda la clave en `household_chores.icon`). */
export const CHORE_ICONS: Record<string, LucideIcon> = {
  "brush-cleaning": BrushCleaning,
  broom: BrushCleaning,
  sparkles: Sparkles,
  wind: Wind,
  "bed-double": BedDouble,
  bath: Bath,
  "trash-2": Trash2,
  utensils: Utensils,
  "spray-can": SprayCan,
  droplets: Droplets,
  shirt: Shirt,
  "washing-machine": WashingMachine,
  "paw-print": PawPrint,
};
export const CHORE_ICON_KEYS = [
  "brush-cleaning",
  "wind",
  "sparkles",
  "bed-double",
  "bath",
  "trash-2",
  "utensils",
  "spray-can",
  "droplets",
  "shirt",
  "washing-machine",
  "paw-print",
] as const;

export function choreIcon(key: string | null | undefined): LucideIcon {
  if (!key) return Sparkles;
  return CHORE_ICONS[key] ?? CHORE_ICONS[key.toLowerCase()] ?? Sparkles;
}

export type CategoryKey = "nevera" | "despensa" | "aseo" | "bebe" | "mascotas" | "otros";
export const CATEGORIES: { key: CategoryKey; label: string; icon: LucideIcon }[] = [
  { key: "nevera", label: "Nevera", icon: Refrigerator },
  { key: "despensa", label: "Despensa", icon: Egg },
  { key: "aseo", label: "Aseo", icon: SprayCan },
  { key: "bebe", label: "Bebé", icon: Baby },
  { key: "mascotas", label: "Mascotas", icon: PawPrint },
  { key: "otros", label: "Otros", icon: Package },
];
export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label]));
export function categoryIcon(key: string): LucideIcon {
  return CATEGORIES.find((c) => c.key === key)?.icon ?? ShoppingBasket;
}

import {
  Building2,
  Car,
  CreditCard,
  Droplet,
  Flame,
  GraduationCap,
  HeartPulse,
  House,
  Receipt,
  ShieldCheck,
  Smartphone,
  Tv,
  Wifi,
  Zap,
} from "lucide-react";

/** Íconos de pagos fijos (se guarda la clave en `recurring_bills.icon`). */
export const BILL_ICONS: Record<string, LucideIcon> = {
  home: House,
  building: Building2,
  zap: Zap,
  droplet: Droplet,
  flame: Flame,
  wifi: Wifi,
  tv: Tv,
  phone: Smartphone,
  "credit-card": CreditCard,
  car: Car,
  shield: ShieldCheck,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  receipt: Receipt,
};
export const BILL_ICON_KEYS = Object.keys(BILL_ICONS);

/** Ícono de un pago fijo; si la clave no existe usa uno según la categoría. */
export function billIcon(key: string | null | undefined, category?: string): LucideIcon {
  if (key && BILL_ICONS[key]) return BILL_ICONS[key] as LucideIcon;
  const byCategory: Record<string, string> = { vivienda: "home", administracion: "building", servicios: "zap", credito: "credit-card", suscripcion: "tv" };
  return BILL_ICONS[byCategory[category ?? ""] ?? "receipt"] as LucideIcon;
}
