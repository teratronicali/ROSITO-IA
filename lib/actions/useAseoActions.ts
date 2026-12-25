"use client";

import { useCallback } from "react";
import type { Sb } from "@/lib/supabase/types";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import type { AseoData } from "@/lib/data/aseo";
import type { Chore } from "@/lib/data/types";

type Args = {
  sb: Sb;
  update: (fn: (d: AseoData) => AseoData) => void;
  reload: () => Promise<unknown>;
};

export function useAseoActions({ sb, update, reload }: Args) {
  const { active } = useActiveMember();
  const { ok, fail } = useFeedback();
  const me = active?.id ?? null;

  /** «¡Hecho hoy!»: un registro en chore_logs (el trigger actualiza la última vez). */
  const markDone = useCallback(
    async (chore: Chore) => {
      const prev = { at: chore.last_done_at, by: chore.last_done_by };
      const nowIso = new Date().toISOString();
      update((d) => ({ chores: d.chores.map((c) => (c.id === chore.id ? { ...c, last_done_at: nowIso, last_done_by: me } : c)) }));
      const { data: log, error } = await sb.from("chore_logs").insert({ chore_id: chore.id, done_by: me, done_at: nowIso }).select().single();
      if (error || !log) {
        update((d) => ({ chores: d.chores.map((c) => (c.id === chore.id ? { ...c, last_done_at: prev.at, last_done_by: prev.by } : c)) }));
        fail(error ?? "No pudimos registrarlo.");
        await reload();
        return;
      }
      ok(`${chore.name}: hecho`, async () => {
        update((d) => ({ chores: d.chores.map((c) => (c.id === chore.id ? { ...c, last_done_at: prev.at, last_done_by: prev.by } : c)) }));
        const res = await sb.from("chore_logs").delete().eq("id", log.id);
        if (res.error) fail(res.error);
        await reload();
      });
    },
    [sb, update, reload, me, ok, fail],
  );

  const setActive = useCallback(
    async (chore: Chore, is_active: boolean) => {
      if (!is_active) update((d) => ({ chores: d.chores.filter((c) => c.id !== chore.id) }));
      const res = await sb.from("household_chores").update({ is_active }).eq("id", chore.id);
      if (res.error) {
        fail(res.error);
        await reload();
        return;
      }
      if (!is_active) {
        ok(`${chore.name} quedó desactivada`, async () => {
          const back = await sb.from("household_chores").update({ is_active: true }).eq("id", chore.id);
          if (back.error) fail(back.error);
          await reload();
        });
      }
      await reload();
    },
    [sb, update, reload, ok, fail],
  );

  return { markDone, setActive };
}
