export type MemberRole = "admin" | "adult" | "child" | "helper";

export type AvatarMember = {
  role: string;
  avatar_url: string | null;
};

/** Avatares 3D incluidos, por rol y orden (primero = más prioritario). */
const BY_ROLE: Record<MemberRole, string[]> = {
  admin: ["/avatars/jef.png"],
  adult: ["/avatars/kelly.png"],
  helper: ["/avatars/interna.png"],
  child: ["/avatars/nina.png"],
};

const PETS = ["/avatars/perra-1.png", "/avatars/perra-2.png"];

/**
 * Imagen de un integrante: avatar_url si existe; si no, según rol y orden dentro
 * de su rol. Devuelve null si no hay imagen disponible (se usan iniciales).
 */
export function memberAvatarSrc(member: AvatarMember, orderInRole = 0): string | null {
  if (member.avatar_url) return member.avatar_url;
  const list = BY_ROLE[member.role as MemberRole];
  return list?.[orderInRole] ?? null;
}

/** Imagen de una mascota: avatar_url si existe; si no, por orden. */
export function petAvatarSrc(pet: { avatar_url: string | null }, order = 0): string | null {
  return pet.avatar_url ?? PETS[order] ?? null;
}

/** Orden de cada integrante dentro de su rol, respetando el orden recibido. */
export function orderWithinRole<T extends { id: string; role: string }>(members: T[]): Map<string, number> {
  const counters = new Map<string, number>();
  const result = new Map<string, number>();
  for (const m of members) {
    const n = counters.get(m.role) ?? 0;
    result.set(m.id, n);
    counters.set(m.role, n + 1);
  }
  return result;
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}
