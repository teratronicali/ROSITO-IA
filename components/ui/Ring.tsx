import { useId, type CSSProperties, type ReactNode } from "react";

type Props = {
  /** 0–100. El valor siempre debe mostrarse también como texto (children). */
  value: number;
  size: number;
  stroke?: number;
  from?: string;
  to?: string;
  /** Color de la pista; por defecto el token `track`. */
  track?: string;
  label?: string;
  children?: ReactNode;
};

/** Anillo de progreso con degradado y punta redonda (animado al entrar y al cambiar). */
export function Ring({ value, size, stroke = 10, from = "#60A5FA", to = "#1D4ED8", track, label, children }: Props) {
  const gid = `ring-${useId().replace(/:/g, "")}`;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const style = { "--len": len, strokeDasharray: len, strokeDashoffset: len * (1 - p / 100) } as CSSProperties;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label ? `${label}: ${Math.round(p)}%` : undefined}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="block -rotate-90">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          style={{ stroke: track ?? "var(--track)" }}
        />
        {p > 0 ? (
          <circle
            className="ring-arc"
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={`url(#${gid})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            style={style}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
