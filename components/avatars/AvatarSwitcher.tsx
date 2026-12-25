"use client";

import { Avatar } from "@/components/avatars/Avatar";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { cn } from "@/lib/utils";

/** «¿Quién actúa?»: avatares 3D de los miembros que pueden registrar acciones. */
export function AvatarSwitcher({ className }: { className?: string }) {
  const { members, active, setActiveId } = useActiveMember();
  if (members.length === 0) return null;

  return (
    <div role="group" aria-label="¿Quién actúa?" className={cn("inline-flex min-w-0 shrink items-center md:gap-[7px]", className)}>
      {members.map((m) => {
        const on = active?.id === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveId(m.id)}
            aria-label={`Actuar como ${m.display_name}`}
            aria-pressed={on}
            className={cn(
              "press inline-flex min-h-11 items-center gap-2 rounded-full border-0 p-1 text-sm font-bold text-ink",
              on ? "md:pr-[15px]" : "bg-transparent",
            )}
            style={on ? { background: `${m.ring_color}24` } : undefined}
          >
            <span className={cn("inline-flex", !on && "opacity-60")}>
              <Avatar src={m.src} initials={m.initials} name={m.display_name} ring={m.ring_color} size={36} ringWidth={on ? 3 : 2} glow={on} />
            </span>
            {on ? <span className="hidden md:inline">{m.display_name}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
