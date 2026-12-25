import {
  Baby,
  BrushCleaning,
  CalendarDays,
  Dumbbell,
  Ellipsis,
  House,
  PawPrint,
  Settings,
  ShoppingCart,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; title: string; subtitle: string; icon: LucideIcon };

export const NAV: Record<string, NavItem> = {
  hoy: { href: "/hoy", label: "Hoy", title: "Hoy", subtitle: "El pulso del día en casa", icon: House },
  perras: { href: "/perras", label: "Perras", title: "Perras", subtitle: "Comidas, historial y alimento", icon: PawPrint },
  aseo: { href: "/aseo", label: "Aseo", title: "Aseo y frescura", subtitle: "Qué está fresco y qué ya toca", icon: BrushCleaning },
  mercado: { href: "/mercado", label: "Mercado", title: "Mercado", subtitle: "Lo que hay en casa y lo que falta", icon: ShoppingCart },
  finanzas: { href: "/finanzas", label: "Finanzas", title: "Finanzas del hogar", subtitle: "Ingresos, pagos fijos y gastos", icon: Wallet },
  nina: { href: "/nina", label: "Niña", title: "Niña", subtitle: "Pañales, citas y notas", icon: Baby },
  entrenos: { href: "/entrenos", label: "Entrenos", title: "Entrenos y alimentación", subtitle: "La semana de la familia", icon: Dumbbell },
  calendario: { href: "/calendario", label: "Calendario", title: "Calendario familiar", subtitle: "Cumpleaños, citas y pagos", icon: CalendarDays },
  ajustes: { href: "/ajustes", label: "Ajustes", title: "Ajustes", subtitle: "Familia, accesos y preferencias", icon: Settings },
};

/** Sidebar tablet y escritorio: 2 bloques. */
export const SIDEBAR_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Día a día", items: [NAV.hoy!, NAV.perras!, NAV.aseo!, NAV.mercado!] },
  { title: "Familia y plan", items: [NAV.finanzas!, NAV.nina!, NAV.entrenos!, NAV.calendario!] },
];

/** Barra inferior del celular: 5 ítems, con sub-pestañas para Hogar y Más. */
export const BOTTOM_TABS: { label: string; icon: LucideIcon; href: string; matches: string[] }[] = [
  { label: "Hoy", icon: House, href: "/hoy", matches: ["/hoy"] },
  { label: "Mercado", icon: ShoppingCart, href: "/mercado", matches: ["/mercado"] },
  { label: "Hogar", icon: PawPrint, href: "/perras", matches: ["/perras", "/aseo", "/nina"] },
  { label: "Finanzas", icon: Wallet, href: "/finanzas", matches: ["/finanzas"] },
  { label: "Más", icon: Ellipsis, href: "/entrenos", matches: ["/entrenos", "/calendario", "/ajustes"] },
];

export function navForPath(pathname: string): NavItem | undefined {
  return Object.values(NAV).find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
}
