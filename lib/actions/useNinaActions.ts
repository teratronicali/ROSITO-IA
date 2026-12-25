"use client";

import { useCallback } from "react";
import type { Sb } from "@/lib/supabase/types";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { addShoppingOnce } from "@/lib/data/shopping";
import { dataErrorMessage } from "@/lib/errors";
import type { NinaData } from "@/lib/data/nina";
import type { Appointment, Diaper } from "@/lib/data/types";

type Args = {
  sb: Sb;
  update: (fn: (d: NinaData) => NinaData) => void;
  reload: () => Promise<NinaData | null>;
};

export function useNinaActions({ sb, update, reload }: Args) {
  const { active } = useActiveMember();
  const { ok, fail, info } = useFeedback();
  const me = active?.id ?? null;

  /** -1 (se usó un pañal) o +Paquete. La resta/suma es atómica en la base (RPC), con piso en 0. */
  const adjustDiapers = useCallback(
    async (diaper: Diaper, delta: number) => {
      if (delta < 0 && diaper.quantity <= 0) return;
      const optimistic = Math.max(0, diaper.quantity + delta);
      update((d) => ({ ...d, diaper: d.diaper && d.diaper.id === diaper.id ? { ...d.diaper, quantity: optimistic } : d.diaper }));
      const { data: row, error } = await sb.rpc("adjust_diapers", { p_diaper_id: diaper.id, p_delta: delta, p_member_id: me as string });
      if (error || !row) {
        fail(error ?? "No pudimos actualizar los pañales.");
        await reload();
        return;
      }
      update((d) => ({ ...d, diaper: d.diaper && d.diaper.id === row.id ? { ...d.diaper, ...row } : d.diaper }));
      const msg = delta < 0 ? `Se usó 1 pañal · quedan ${row.quantity}` : `Paquete nuevo · +${delta} pañales (${row.quantity})`;
      ok(msg, async () => {
        const back = await sb.rpc("adjust_diapers", { p_diaper_id: diaper.id, p_delta: -delta, p_member_id: me as string });
        if (back.error) fail(back.error);
        await reload();
      });
    },
    [sb, update, reload, me, ok, fail],
  );

  const sendDiapersToShopping = useCallback(
    async (diaper: Diaper) => {
      try {
        const { row, created } = await addShoppingOnce(sb, { name: `Pañales talla ${diaper.size}`, category: "bebe", source: "diapers", memberId: me });
        update((d) => ({ ...d, shopping: d.shopping.some((s) => s.id === row.id) ? d.shopping : [...d.shopping, row] }));
        if (!created) {
          info("Los pañales ya están en la lista.");
          return;
        }
        ok("Pañales pasaron a la lista de mercado", async () => {
          update((d) => ({ ...d, shopping: d.shopping.filter((s) => s.id !== row.id) }));
          const res = await sb.from("shopping_list_items").delete().eq("id", row.id);
          if (res.error) fail(res.error);
          await reload();
        });
      } catch (e) {
        fail(e instanceof Error ? e.message : dataErrorMessage(null));
      }
    },
    [sb, update, reload, me, ok, fail, info],
  );

  const setAppointmentStatus = useCallback(
    async (a: Appointment, status: "done" | "cancelled" | "scheduled") => {
      const prev = a.status;
      update((d) => ({ ...d, appointments: d.appointments.map((x) => (x.id === a.id ? { ...x, status } : x)) }));
      const res = await sb.from("medical_appointments").update({ status }).eq("id", a.id);
      if (res.error) {
        fail(res.error);
        await reload();
        return;
      }
      if (status === "scheduled") return;
      ok(status === "done" ? `${a.title}: marcada como hecha` : `${a.title}: cancelada`, async () => {
        update((d) => ({ ...d, appointments: d.appointments.map((x) => (x.id === a.id ? { ...x, status: prev } : x)) }));
        const back = await sb.from("medical_appointments").update({ status: prev }).eq("id", a.id);
        if (back.error) fail(back.error);
        await reload();
      });
    },
    [sb, update, reload, ok, fail],
  );

  return { adjustDiapers, sendDiapersToShopping, setAppointmentStatus };
}
