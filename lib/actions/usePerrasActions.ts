"use client";

import { useCallback } from "react";
import type { Sb } from "@/lib/supabase/types";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { today } from "@/lib/dates";
import { formatTime } from "@/lib/format";
import { dataErrorMessage } from "@/lib/errors";
import { addShoppingOnce } from "@/lib/data/shopping";
import type { PerrasData } from "@/lib/data/perras";
import type { Feeding, Pet, Slot } from "@/lib/data/types";

type Args = {
  sb: Sb;
  data: PerrasData;
  update: (fn: (d: PerrasData) => PerrasData) => void;
  reload: () => Promise<PerrasData | null>;
};

export const SLOT_LABEL: Record<Slot, string> = { morning: "Mañana", night: "Noche" };

export function usePerrasActions({ sb, data, update, reload }: Args) {
  const { active, getMember } = useActiveMember();
  const { ok, fail, info } = useFeedback();
  const me = active?.id ?? null;

  /** Da de comer a una o varias perras en un turno. Si alguien ya lo hizo, informa quién. */
  const feed = useCallback(
    async (petIds: string[], slot: Slot) => {
      const day = today();
      const already = (id: string) => data.feedings.some((f) => f.pet_id === id && f.fed_on === day && f.slot === slot);
      const todo = petIds.filter((id) => !already(id));
      if (todo.length === 0) {
        info("Ya estaba registrado.");
        return;
      }
      const nowIso = new Date().toISOString();
      const temp: Feeding[] = todo.map((id) => ({
        id: `tmp-${id}-${slot}`,
        pet_id: id,
        slot,
        fed_on: day,
        fed_at: nowIso,
        fed_by: me,
        notes: null,
        created_at: nowIso,
      }));
      update((d) => ({ ...d, feedings: [...d.feedings, ...temp] }));

      // upsert + ignoreDuplicates: si otra persona se adelantó, no falla; simplemente no inserta.
      const { data: rows, error } = await sb
        .from("pet_feedings")
        .upsert(
          todo.map((pet_id) => ({ pet_id, slot, fed_on: day, fed_by: me })),
          { onConflict: "pet_id,fed_on,slot", ignoreDuplicates: true },
        )
        .select();
      if (error) {
        fail(error);
        await reload();
        return;
      }
      const inserted = rows ?? [];
      const keys = new Set(temp.map((t) => t.id));
      update((d) => ({ ...d, feedings: [...d.feedings.filter((f) => !keys.has(f.id)), ...inserted] }));

      if (inserted.length < todo.length) {
        const fresh = await reload();
        const missed = todo.find((id) => !inserted.some((r) => r.pet_id === id));
        const prev = fresh?.feedings.find((f) => f.pet_id === missed && f.fed_on === day && f.slot === slot);
        if (prev) {
          const who = getMember(prev.fed_by)?.display_name ?? "Alguien";
          const pet = data.pets.find((p) => p.id === missed)?.name ?? "la perrita";
          info(`${who} ya le dio ${slot === "morning" ? "la mañana" : "la noche"} a ${pet} a las ${formatTime(prev.fed_at)}.`);
        }
      }
      if (inserted.length === 0) return;

      const all = inserted.length === data.pets.length && data.pets.length > 1;
      const pet = data.pets.find((p) => p.id === inserted[0]?.pet_id)?.name ?? "La perrita";
      const message = all ? (slot === "morning" ? "Desayunaron las dos" : "Cenaron las dos") : `${pet} ${slot === "morning" ? "desayunó" : "cenó"}`;
      const ids = inserted.map((r) => r.id);
      ok(message, async () => {
        update((d) => ({ ...d, feedings: d.feedings.filter((f) => !ids.includes(f.id)) }));
        const res = await sb.from("pet_feedings").delete().in("id", ids);
        if (res.error) {
          fail(res.error);
          await reload();
        }
      });
    },
    [sb, data, update, reload, me, getMember, ok, fail, info],
  );

  /** Quita un registro de comida (equivocación). El stock de alimento se devuelve solo (trigger). */
  const removeFeeding = useCallback(
    async (f: Feeding, petName: string) => {
      update((d) => ({ ...d, feedings: d.feedings.filter((x) => x.id !== f.id) }));
      const res = await sb.from("pet_feedings").delete().eq("id", f.id);
      if (res.error) {
        fail(res.error);
        await reload();
        return;
      }
      ok(`Quité la comida de ${petName}`, async () => {
        const back = await sb
          .from("pet_feedings")
          .upsert({ pet_id: f.pet_id, slot: f.slot as Slot, fed_on: f.fed_on, fed_at: f.fed_at, fed_by: f.fed_by }, { onConflict: "pet_id,fed_on,slot", ignoreDuplicates: true })
          .select();
        if (back.error) fail(back.error);
        await reload();
      });
    },
    [sb, update, reload, ok, fail],
  );

  const openBag = useCallback(
    async (pet: Pet) => {
      update((d) => ({ ...d, pets: d.pets.map((p) => (p.id === pet.id ? { ...p, food_stock_kg: p.food_stock_kg + p.food_bag_kg } : p)) }));
      const { data: row, error } = await sb.rpc("open_new_food_bag", { p_pet_id: pet.id });
      if (error || !row) {
        fail(error ?? "No pudimos abrir el bulto.");
        await reload();
        return;
      }
      update((d) => ({ ...d, pets: d.pets.map((p) => (p.id === pet.id ? { ...p, food_stock_kg: row.food_stock_kg } : p)) }));
      ok(`Bulto nuevo para ${pet.name}`, async () => {
        const res = await sb.from("pets").update({ food_stock_kg: Math.max(0, row.food_stock_kg - row.food_bag_kg) }).eq("id", pet.id);
        if (res.error) fail(res.error);
        await reload();
      });
    },
    [sb, update, reload, ok, fail],
  );

  const sendFoodToShopping = useCallback(
    async (pet: Pet) => {
      try {
        const { row, created } = await addShoppingOnce(sb, { name: `Alimento de ${pet.name}`, category: "mascotas", source: "pet_food", memberId: me });
        update((d) => ({ ...d, shopping: d.shopping.some((s) => s.id === row.id) ? d.shopping : [...d.shopping, row] }));
        if (!created) {
          info(`El alimento de ${pet.name} ya está en la lista.`);
          return;
        }
        ok(`Alimento de ${pet.name} pasó a la lista de mercado`, async () => {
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

  return { feed, removeFeeding, openBag, sendFoodToShopping };
}
