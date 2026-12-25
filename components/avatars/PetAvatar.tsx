import { petAvatarSrc } from "@/lib/avatars";

export const PET_RINGS = ["#F59E9E", "#8DB4FF", "#86D9B0", "#FBC04A"];

/** Retrato 3D de una perrita en cuadrado redondeado con anillo de color. */
export function PetAvatar({ pet, index, size = 84, floating = false }: { pet: { name: string; avatar_url: string | null }; index: number; size?: number; floating?: boolean }) {
  const ring = PET_RINGS[index % PET_RINGS.length] as string;
  const src = petAvatarSrc(pet, index);
  const pad = size >= 90 ? 4 : 3;
  const inner = size - pad * 2;
  return (
    <span
      className={floating ? "anim-float inline-block shrink-0" : "inline-block shrink-0"}
      style={{ width: size, height: size, padding: pad, background: ring, borderRadius: size * 0.3, lineHeight: 0 }}
    >
      <span className="block overflow-hidden bg-solid" style={{ width: inner, height: inner, borderRadius: size * 0.3 - pad }}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={pet.name} width={inner} height={inner} className="size-full object-cover" draggable={false} />
        ) : (
          <span role="img" aria-label={pet.name} className="flex size-full items-center justify-center font-bold text-ink-2" style={{ fontSize: inner * 0.4 }}>
            {pet.name.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
    </span>
  );
}
