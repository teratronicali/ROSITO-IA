import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "red" | "blue" | "soft" | "ghost" | "ok";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

const VARIANTS: Record<ButtonVariant, string> = {
  red: "bg-[image:var(--brand-red-gradient)] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,.28),0_10px_22px_-8px_rgba(230,57,70,.62)]",
  blue: "bg-[image:var(--brand-blue-gradient)] text-white border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_22px_-8px_rgba(29,78,216,.55)]",
  soft: "bg-solid text-ink border-line",
  ghost: "bg-transparent text-ink border-transparent",
  ok: "bg-ok-soft text-ok border-transparent",
};

// Touch targets: 44 (secundarios), 48 (principales), 56–62 (acciones diarias).
const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-[13.5px]",
  md: "min-h-12 px-[18px] text-sm",
  lg: "min-h-14 px-6 text-[15px]",
  xl: "min-h-[62px] px-7 text-base",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  /** Botón cuadrado solo con icono: requiere aria-label. */
  iconOnly?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "soft", size = "md", loading, icon, iconOnly, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "press inline-flex shrink-0 items-center justify-center gap-2 rounded-full border font-bold whitespace-nowrap disabled:opacity-55",
        VARIANTS[variant],
        SIZES[size],
        iconOnly && "aspect-square px-0",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
});
