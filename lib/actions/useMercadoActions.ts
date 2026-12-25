"use client";

import { useCallback } from "react";
import type { Sb } from "@/lib/supabase/types";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useFeedback } from "@/lib/hooks/useFeedback";
import type { MercadoData } from "@/lib/data/mercado";
import type { InventoryItem, InvStatus, ShoppingItem } from "@/lib/data/types";

type Args = {
  sb: Sb;
  update: (fn: (d: MercadoData) => MercadoData) => void;
  reload: () => Promise<MercadoData | null>;
  /** Datos actuales (para saber si algo ya estaba en la lista). */
  shopping: ShoppingItem[];
};

export const STATUS_LABEL: Record<InvStatus, string> = { have: "Hay", low: "Poco", out: "Se acabó" };

export function useMercadoActions({ sb, update, reload, shopping }: Args) {
  const { active } = useActiveMember();
  const { ok, fail, info } = useFeedback();
  const me = active?.id ?? null;

  /** Pasa un producto del inventario a la lista (sin duplicar) con deshacer. */
  const addToList = useCallback(
    async (item: InventoryItem, opts?: { quiet?: boolean }): Promise<{ id: string; created: boolean } | null> => {
      const before = shopping.find((s) => s.inventory_item_id === item.id);
      if (before) {
        if (!opts?.quiet) info(`${item.name} ya está en la lista.`);
        return { id: before.id, created: false };
      }
      const temp: ShoppingItem = {
        id: `tmp-${item.id}`,
        name: item.name,
        category: item.category,
        quantity: 1,
        unit: item.unit,
        is_checked: false,
        checked_at: null,
        checked_by: null,
        added_by: me,
        inventory_item_id: item.id,
        source: "inventory",
        completed_trip_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      update((d) => ({ ...d, shopping: [...d.shopping, temp] }));
      const { data: row, error } = await sb.rpc("add_inventory_to_shopping", { p_inventory_item_id: item.id, p_member_id: me as string });
      if (error || !row) {
        update((d) => ({ ...d, shopping: d.shopping.filter((s) => s.id !== temp.id) }));
        fail(error ?? "No pudimos pasarlo a la lista.");
        return null;
      }
      update((d) => ({ ...d, shopping: d.shopping.map((s) => (s.id === temp.id ? row : s)) }));
      // La función de la base devuelve la fila existente si otra persona ya la había agregado
      // (en ese caso solo cambia updated_at). Solo si esta acción la creó se puede deshacer borrándola.
      const created = row.created_at === row.updated_at;
      if (!created) {
        if (!opts?.quiet) info(`${item.name} ya estaba en la lista.`);
        return { id: row.id, created: false };
      }
      if (!opts?.quiet) {
        ok(`${item.name} pasó a la lista de mercado`, async () => {
          update((d) => ({ ...d, shopping: d.shopping.filter((s) => s.id !== row.id) }));
          const res = await sb.from("shopping_list_items").delete().eq("id", row.id);
          if (res.error) fail(res.error);
          await reload();
        });
      }
      return { id: row.id, created: true };
    },
    [sb, update, reload, shopping, me, ok, fail, info],
  );

  /** Hay / Poco / Se acabó. Poco o Se acabó lo pasa solo a la lista, y un solo «Deshacer» revierte todo. */
  const setStatus = useCallback(
    async (item: InventoryItem, status: InvStatus) => {
      if (item.status === status) return;
      const prev = { status: item.status as InvStatus, at: item.status_changed_at, by: item.status_changed_by };
      const nowIso = new Date().toISOString();
      update((d) => ({ ...d, inventory: d.inventory.map((i) => (i.id === item.id ? { ...i, status, status_changed_at: nowIso, status_changed_by: me } : i)) }));
      const res = await sb.from("inventory_items").update({ status, status_changed_at: nowIso, status_changed_by: me }).eq("id", item.id);
      if (res.error) {
        fail(res.error);
        await reload();
        return;
      }
      let added: { id: string; created: boolean } | null = null;
      if (status !== "have") added = await addToList({ ...item, status }, { quiet: true });

      const text = added?.created
        ? `${item.name}: ${STATUS_LABEL[status].toLowerCase()} · pasó a la lista`
        : added
          ? `${item.name}: ${STATUS_LABEL[status].toLowerCase()} · ya estaba en la lista`
          : `${item.name}: ${STATUS_LABEL[status].toLowerCase()}`;
      ok(text, async () => {
        update((d) => ({
          ...d,
          inventory: d.inventory.map((i) => (i.id === item.id ? { ...i, status: prev.status, status_changed_at: prev.at, status_changed_by: prev.by } : i)),
          shopping: added?.created ? d.shopping.filter((s) => s.id !== added.id) : d.shopping,
        }));
        const back = await sb.from("inventory_items").update({ status: prev.status, status_changed_at: prev.at, status_changed_by: prev.by }).eq("id", item.id);
        if (back.error) fail(back.error);
        if (added?.created) {
          const del = await sb.from("shopping_list_items").delete().eq("id", added.id);
          if (del.error) fail(del.error);
        }
        await reload();
      });
    },
    [sb, update, reload, me, ok, fail, addToList],
  );

  const toggleChecked = useCallback(
    async (s: ShoppingItem) => {
      const is_checked = !s.is_checked;
      const patch = { is_checked, checked_at: is_checked ? new Date().toISOString() : null, checked_by: is_checked ? me : null };
      update((d) => ({ ...d, shopping: d.shopping.map((x) => (x.id === s.id ? { ...x, ...patch } : x)) }));
      const res = await sb.from("shopping_list_items").update(patch).eq("id", s.id);
      if (res.error) {
        fail(res.error);
        await reload();
      }
    },
    [sb, update, reload, me, fail],
  );

  const removeItem = useCallback(
    async (s: ShoppingItem) => {
      update((d) => ({ ...d, shopping: d.shopping.filter((x) => x.id !== s.id) }));
      const res = await sb.from("shopping_list_items").delete().eq("id", s.id);
      if (res.error) {
        fail(res.error);
        await reload();
        return;
      }
      ok(`Quité ${s.name} de la lista`, async () => {
        const { id: _id, created_at: _c, updated_at: _u, ...rest } = s;
        void _id; void _c; void _u;
        const back = await sb.from("shopping_list_items").insert(rest);
        if (back.error) fail(back.error);
        await reload();
      });
    },
    [sb, update, reload, ok, fail],
  );

  const setQuantity = useCallback(
    async (s: ShoppingItem, quantity: number) => {
      if (quantity < 1) return;
      update((d) => ({ ...d, shopping: d.shopping.map((x) => (x.id === s.id ? { ...x, quantity } : x)) }));
      const res = await sb.from("shopping_list_items").update({ quantity }).eq("id", s.id);
      if (res.error) {
        fail(res.error);
        await reload();
      }
    },
    [sb, update, reload, fail],
  );

  const addManual = useCallback(
    async (name: string, category: string) => {
      const clean = name.trim();
      if (!clean) return false;
      const dup = shopping.find((s) => s.name.trim().toLowerCase() === clean.toLowerCase() && s.category === category);
      if (dup) {
        info(`${dup.name} ya está en la lista.`);
        return false;
      }
      const { data: row, error } = await sb
        .from("shopping_list_items")
        .insert({ name: clean, category, quantity: 1, source: "manual", added_by: me })
        .select()
        .single();
      if (error || !row) {
        fail(error ?? "No pudimos agregarlo.");
        return false;
      }
      update((d) => ({ ...d, shopping: d.shopping.some((s) => s.id === row.id) ? d.shopping : [...d.shopping, row] }));
      ok(`${clean} quedó en la lista de mercado`, async () => {
        update((d) => ({ ...d, shopping: d.shopping.filter((s) => s.id !== row.id) }));
        const res = await sb.from("shopping_list_items").delete().eq("id", row.id);
        if (res.error) fail(res.error);
        await reload();
      });
      return true;
    },
    [sb, update, reload, shopping, me, ok, fail, info],
  );

  /** «Finalizar mercado»: lo marcado pasa a Hay y, si hay total, se crea el gasto. No tiene deshacer. */
  const finish = useCallback(
    async (total: number | null): Promise<boolean> => {
      const { data: count, error } = await sb.rpc("finish_shopping_trip", { p_member_id: me as string, p_total: total && total > 0 ? total : undefined });
      if (error) {
        fail(error);
        return false;
      }
      await reload();
      ok(`Mercado finalizado · ${count ?? 0} ${count === 1 ? "producto" : "productos"}${total && total > 0 ? " · gasto registrado" : ""}`);
      return true;
    },
    [sb, reload, me, ok, fail],
  );

  return { addToList, setStatus, toggleChecked, removeItem, setQuantity, addManual, finish };
}
