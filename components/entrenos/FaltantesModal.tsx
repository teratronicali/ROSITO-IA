"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { addShoppingOnce } from "@/lib/data/shopping";
import { guessCategory, type MissingPlan } from "@/lib/entrenos";
import type { Sb } from "@/lib/supabase/types";

function Group({ title, tone, items, empty }: { title: string; tone: "red" | "ok" | "blue"; items: string[]; empty: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-[13px] font-bold text-ink">{title}</span>
        <Pill tone={tone}>{items.length}</Pill>
      </div>
      {items.length === 0 ? (
        <p className="text-[12.5px] text-ink-3">{empty}</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((n) => (
            <li key={n} className="tile px-2.5 py-1 text-[12.5px] font-semibold text-ink-2">
              {n}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Vista previa de «Pasar faltantes a Mercado»: lo que ya hay en casa no se agrega, lo que ya está
 * en la lista tampoco, y solo se crean las filas nuevas (el «Deshacer» borra únicamente esas).
 */
export function FaltantesModal({ open, onClose, sb, plan, onDone }: { open: boolean; onClose: () => void; sb: Sb; plan: MissingPlan; onDone: () => void }) {
  const { ok, fail, info } = useFeedback();
  const { active } = useActiveMember();
  const [saving, setSaving] = useState(false);
  const me = active?.id ?? null;

  const confirm = async () => {
    setSaving(true);
    const created: string[] = [];
    try {
      for (const item of plan.add) {
        if (item.inventory) {
          const { data: row, error } = await sb.rpc("add_inventory_to_shopping", { p_inventory_item_id: item.inventory.id, p_member_id: me as string });
          if (error || !row) throw error ?? new Error("No pudimos pasar un ingrediente a la lista.");
          // La función devuelve la fila existente si otra persona ya la había agregado: solo cuenta lo creado ahora.
          if (row.created_at === row.updated_at) created.push(row.id);
        } else {
          const { row, created: isNew } = await addShoppingOnce(sb, { name: item.name, category: guessCategory(item.name), source: "meal_plan", memberId: me });
          if (isNew) created.push(row.id);
        }
      }
    } catch (e) {
      setSaving(false);
      fail(e as { message?: string; code?: string });
      onDone();
      return;
    }
    setSaving(false);
    onDone();
    onClose();
    if (created.length === 0) return info("Todo ya estaba en la lista de mercado.");
    ok(`${created.length} ${created.length === 1 ? "ingrediente pasó" : "ingredientes pasaron"} a la lista de mercado`, async () => {
      const del = await sb.from("shopping_list_items").delete().in("id", created);
      if (del.error) fail(del.error);
      onDone();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Faltantes de la semana" description="Se compara el plan con el inventario y con la lista de mercado." maxWidth="max-w-[520px]">
      <div className="grid gap-4">
        <Group title="Se agregarán a Mercado" tone="red" items={plan.add.map((a) => a.name)} empty="No falta nada por agregar." />
        <Group title="Ya hay en casa" tone="ok" items={plan.atHome} empty="Ningún ingrediente figura en «Hay»." />
        <Group title="Ya están en la lista" tone="blue" items={plan.inList} empty="Ninguno estaba en la lista todavía." />
        <Button variant="red" size="lg" loading={saving} disabled={plan.add.length === 0} onClick={() => void confirm()} icon={plan.add.length ? <ShoppingCart size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}>
          {plan.add.length ? `Pasar ${plan.add.length} a Mercado` : "No hay nada por pasar"}
        </Button>
      </div>
    </Modal>
  );
}
