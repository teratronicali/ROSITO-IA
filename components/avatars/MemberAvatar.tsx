"use client";

import { Avatar } from "@/components/avatars/Avatar";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";

/** Mini-avatar de un integrante por id; si no existe (o se borró) muestra un círculo punteado. */
export function MemberAvatar({ id, size = 24 }: { id: string | null | undefined; size?: number }) {
  const { getMember } = useActiveMember();
  const m = getMember(id);
  if (!m) {
    return (
      <span
        aria-hidden="true"
        className="inline-block shrink-0 rounded-full border-2 border-dashed border-ink-3 bg-solid"
        style={{ width: size, height: size }}
      />
    );
  }
  return <Avatar src={m.src} name={m.display_name} initials={m.initials} ring={m.ring_color} size={size} ringWidth={size >= 40 ? 3 : 2} />;
}

/** Avatar + nombre ("quién lo hizo"). */
export function MemberBy({ id, size = 20, className }: { id: string | null | undefined; size?: number; className?: string }) {
  const { getMember } = useActiveMember();
  const m = getMember(id);
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${className ?? ""}`}>
      <MemberAvatar id={id} size={size} />
      {m?.display_name ?? "Alguien"}
    </span>
  );
}
