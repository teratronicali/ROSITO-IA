"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { initialsOf, memberAvatarSrc, orderWithinRole } from "@/lib/avatars";
import { useToast, type ToastOptions } from "@/components/ui/Toast";

export type Member = {
  id: string;
  display_name: string;
  role: string;
  ring_color: string;
  avatar_url: string | null;
  sort_order: number;
  birth_date?: string | null;
};

/** Miembro con su imagen ya resuelta (null = usar iniciales). */
export type MemberView = Member & { src: string | null; initials: string };

const STORAGE_KEY = "rosito-active-member";

type Ctx = {
  /** Miembros que pueden actuar (admin, adult, helper), en orden. */
  members: MemberView[];
  /** Todos los miembros activos (incluye la niña) por si hace falta mostrarlos. */
  everyone: MemberView[];
  active: MemberView | null;
  sessionMemberId: string;
  setActiveId: (id: string) => void;
  getMember: (id: string | null | undefined) => MemberView | null;
  /** Toast con el avatar del miembro activo. */
  notify: (opts: Omit<ToastOptions, "actor">) => void;
};

const ActiveMemberContext = createContext<Ctx | null>(null);

export function useActiveMember() {
  const ctx = useContext(ActiveMemberContext);
  if (!ctx) throw new Error("useActiveMember debe usarse dentro de <ActiveMemberProvider>");
  return ctx;
}

const CAN_ACT = new Set(["admin", "adult", "helper"]);

export function ActiveMemberProvider({
  members: raw,
  sessionMemberId,
  children,
}: {
  members: Member[];
  sessionMemberId: string;
  children: ReactNode;
}) {
  const { showToast } = useToast();

  const everyone = useMemo<MemberView[]>(() => {
    const order = orderWithinRole(raw);
    return raw.map((m) => ({
      ...m,
      src: memberAvatarSrc(m, order.get(m.id) ?? 0),
      initials: initialsOf(m.display_name),
    }));
  }, [raw]);

  const members = useMemo(() => everyone.filter((m) => CAN_ACT.has(m.role)), [everyone]);

  const [activeId, setActiveIdState] = useState(sessionMemberId);

  // Restaura la elección guardada en este dispositivo (si sigue siendo válida).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && members.some((m) => m.id === saved)) setActiveIdState(saved);
    } catch {
      /* sin almacenamiento: se queda el miembro de la sesión */
    }
  }, [members]);

  const setActiveId = useCallback(
    (id: string) => {
      if (!members.some((m) => m.id === id)) return;
      setActiveIdState(id);
      try {
        localStorage.setItem(STORAGE_KEY, id);
      } catch {
        /* ignorar */
      }
    },
    [members],
  );

  const active = useMemo(
    () => members.find((m) => m.id === activeId) ?? everyone.find((m) => m.id === sessionMemberId) ?? members[0] ?? null,
    [members, everyone, activeId, sessionMemberId],
  );

  const getMember = useCallback((id: string | null | undefined) => everyone.find((m) => m.id === id) ?? null, [everyone]);

  const notify = useCallback(
    (opts: Omit<ToastOptions, "actor">) =>
      showToast({
        ...opts,
        actor: active ? { name: active.display_name, ring: active.ring_color, src: active.src } : null,
      }),
    [showToast, active],
  );

  const value = useMemo<Ctx>(
    () => ({ members, everyone, active, sessionMemberId, setActiveId, getMember, notify }),
    [members, everyone, active, sessionMemberId, setActiveId, getMember, notify],
  );

  return <ActiveMemberContext.Provider value={value}>{children}</ActiveMemberContext.Provider>;
}
