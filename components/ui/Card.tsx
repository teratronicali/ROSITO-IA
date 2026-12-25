import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Pad = "none" | "sm" | "md";
const PAD: Record<Pad, string> = { none: "", sm: "p-4", md: "p-4 md:p-5" };

type Props = HTMLAttributes<HTMLDivElement> & { padding?: Pad; as?: "div" | "section" | "article" };

/** Tarjeta de vidrio (GlassCard). */
export function Card({ padding = "md", as: Tag = "div", className, ...rest }: Props) {
  return <Tag className={cn("glass-card", PAD[padding], className)} {...rest} />;
}

/** Tarjeta Hero: una por pantalla, degradado azul profundo con luz roja. */
export function HeroCard({ padding = "md", as: Tag = "section", className, ...rest }: Props) {
  return <Tag className={cn("hero-card", padding === "none" ? "" : "p-5 md:p-7", className)} {...rest} />;
}

/** Ítem interno de una tarjeta. */
export function Tile({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("tile", className)} {...rest} />;
}

type Tone = "blue" | "red" | "ok" | "warn" | "sky";
const BUBBLE: Record<Tone, string> = {
  blue: "bg-blue-soft text-blue-text",
  red: "bg-red-soft text-red-text",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  sky: "bg-sky-soft text-sky-text",
};

/** Icono dentro de un contenedor redondeado con fondo suave. */
export function IconBubble({ tone = "blue", size = 40, children }: { tone?: Tone; size?: number; children: ReactNode }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", BUBBLE[tone])}
      style={{ width: size, height: size, borderRadius: size * 0.34 }}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

/** Encabezado estándar de tarjeta: icono + título + subtítulo + acción. */
export function CardHeader({
  icon,
  tone = "blue",
  title,
  subtitle,
  right,
}: {
  icon?: ReactNode;
  tone?: Tone;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      {icon ? <IconBubble tone={tone}>{icon}</IconBubble> : null}
      <div className="min-w-0 flex-1">
        <h3 className="title text-[17px] leading-tight font-bold tracking-[-.02em]">{title}</h3>
        {subtitle ? <p className="text-[12.5px] text-ink-3">{subtitle}</p> : null}
      </div>
      {right}
    </div>
  );
}
