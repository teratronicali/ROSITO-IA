import { useId } from "react";

/** Isotipo: casita rojo/azul. */
export function Logo({ size = 40 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" role="img" aria-label="ROSITO-IA" className="block shrink-0">
      <defs>
        <linearGradient id={`lb-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`lr-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF6470" />
          <stop offset="1" stopColor="#D92B3A" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="14" fill={`url(#lb-${uid})`} />
      <path d="M22 9 8.5 20.4c-.9.8-.4 2.2.8 2.2H12v10.2c0 1.2 1 2.2 2.2 2.2H22z" fill="#FFFFFF" />
      <path d="M22 9l13.5 11.4c.9.8.4 2.2-.8 2.2H32v10.2c0 1.2-1 2.2-2.2 2.2H22z" fill={`url(#lr-${uid})`} />
      <rect x="18.4" y="24.5" width="7.2" height="10.5" rx="3.6" fill="#1E3A8A" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      ROSITO<span className="text-brand-red">-IA</span>
    </span>
  );
}
