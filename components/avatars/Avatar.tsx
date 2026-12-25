import { cn } from "@/lib/utils";

type Props = {
  src: string | null;
  name: string;
  ring: string;
  size?: number;
  /** Grosor del anillo en px. */
  ringWidth?: number;
  glow?: boolean;
  initials?: string;
  className?: string;
};

/** Avatar 3D redondo con anillo de color; cae a iniciales si no hay imagen. */
export function Avatar({ src, name, ring, size = 40, ringWidth = 2, glow = false, initials, className }: Props) {
  const inner = size - ringWidth * 2;
  return (
    <span
      className={cn("inline-block shrink-0 rounded-full transition-shadow duration-300", className)}
      style={{
        width: size,
        height: size,
        padding: ringWidth,
        background: ring,
        boxShadow: glow ? `0 0 0 3px ${ring}33, 0 6px 18px -4px ${ring}99` : "none",
      }}
    >
      <span className="block overflow-hidden rounded-full bg-solid" style={{ width: inner, height: inner, lineHeight: 0 }}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} width={inner} height={inner} className="size-full object-cover" draggable={false} />
        ) : (
          <span
            role="img"
            aria-label={name}
            className="flex size-full items-center justify-center font-bold text-ink-2"
            style={{ fontSize: Math.max(10, inner * 0.38), lineHeight: 1 }}
          >
            {initials ?? name.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
    </span>
  );
}
