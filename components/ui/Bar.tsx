import { cn } from "@/lib/utils";

type Props = {
  /** 0–100 */
  pct: number;
  /** Fondo (CSS background-image) del relleno. */
  gradient: string;
  height?: number;
  className?: string;
  label?: string;
};

/**
 * Barra de progreso. El degradado ocupa la pista completa y el relleno solo lo "descubre"
 * (así la barra de frescura va de verde a rojo según avanza).
 */
export function Bar({ pct, gradient, height = 8, className, label }: Props) {
  const p = Math.max(3, Math.min(100, Number.isFinite(pct) ? pct : 0));
  return (
    <div
      className={cn("overflow-hidden rounded-full bg-track", className)}
      style={{ height }}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700"
        style={{ width: `${p}%`, backgroundImage: gradient, backgroundSize: `${(100 / p) * 100}% 100%` }}
      />
    </div>
  );
}

export const FRESH_GRADIENT = "linear-gradient(90deg, #22C55E 0%, #A3D93B 35%, #F59E0B 65%, #E63946 100%)";
export const BLUE_GRADIENT = "linear-gradient(90deg, #60A5FA, #1D4ED8)";
export const FOOD_OK_GRADIENT = "linear-gradient(90deg, #16A34A, #4ADE80)";
export const FOOD_LOW_GRADIENT = "linear-gradient(90deg, #F59E0B, #FBBF24)";
