"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, IconBubble } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { EmptyState } from "@/components/ui/EmptyState";
import { CATEGORIES, categoryIcon, CATEGORY_LABEL } from "@/lib/icons";
import { STATUS_LABEL } from "@/lib/actions/useMercadoActions";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { InventoryItem, InvStatus, ShoppingItem } from "@/lib/data/types";

const TONE: Record<InvStatus, "ok" | "warn" | "red"> = { have: "ok", low: "warn", out: "red" };
const STATUS_TEXT: Record<InvStatus, string> = { have: "text-ok", low: "text-warn", out: "text-red-text" };

export function qtyText(i: InventoryItem): string {
  if (i.status === "out") return "Se acabó";
  if (i.quantity == null) return STATUS_LABEL[i.status as InvStatus];
  return `Quedan ${formatNumber(Number(i.quantity), 0)}${i.unit ? ` ${i.unit}` : ""}`;
}

export function InventoryTab({
  inventory,
  shopping,
  category,
  setCategory,
  onStatus,
  onAddToList,
  onEdit,
  onNew,
}: {
  inventory: InventoryItem[];
  shopping: ShoppingItem[];
  category: string;
  setCategory: (c: string) => void;
  onStatus: (i: InventoryItem, s: InvStatus) => void;
  onAddToList: (i: InventoryItem) => void;
  onEdit: (i: InventoryItem) => void;
  onNew: () => void;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inventory.filter((i) => (category === "todas" || i.category === category) && (!needle || i.name.toLowerCase().includes(needle)));
  }, [inventory, category, q]);
  const inList = (id: string) => shopping.some((s) => s.inventory_item_id === id);

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Buscar producto"
            placeholder="Buscar producto"
            className="min-h-[52px] w-full rounded-[16px] border border-line bg-card pr-4 pl-11 text-base text-ink placeholder:text-ink-3"
          />
        </div>
        <Button variant="red" onClick={onNew} icon={<Plus size={18} strokeWidth={3} aria-hidden="true" />}>
          Nuevo producto
        </Button>
      </div>

      <div className="noscroll -mx-1 flex gap-[7px] overflow-x-auto px-1" role="group" aria-label="Categorías">
        {[{ key: "todas", label: "Todas" }, ...CATEGORIES].map((c) => (
          <Button key={c.key} variant={category === c.key ? "blue" : "soft"} aria-pressed={category === c.key} onClick={() => setCategory(c.key)} className="px-[15px] shadow-none">
            {c.label}
          </Button>
        ))}
      </div>

      {list.length === 0 ? (
        inventory.length === 0 ? (
          <EmptyState icon={<Plus size={30} aria-hidden="true" />} title="El inventario está vacío" description="Agrega lo que normalmente hay en casa para saber cuándo se acaba." action={<Button variant="red" onClick={onNew}>Nuevo producto</Button>} />
        ) : (
          <Card className="text-sm text-ink-2">Ningún producto coincide con la búsqueda.</Card>
        )
      ) : (
        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          {list.map((i) => {
            const st = i.status as InvStatus;
            const Icon = categoryIcon(i.category);
            return (
              <div key={i.id} className="glass-card p-4">
                <div className="mb-3.5 flex items-center gap-3">
                  <IconBubble tone={TONE[st]} size={48}>
                    <Icon size={24} />
                  </IconBubble>
                  <div className="min-w-0 flex-1">
                    <p className="title truncate text-[15.5px] tracking-[-.02em]">{i.name}</p>
                    <p className="text-[12.5px] text-ink-2">
                      {CATEGORY_LABEL[i.category] ?? i.category} · {qtyText(i)}
                    </p>
                  </div>
                  <button type="button" onClick={() => onEdit(i)} aria-label={`Editar ${i.name}`} className="press inline-flex size-12 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-ink-3">
                    <Pencil size={17} aria-hidden="true" />
                  </button>
                </div>
                <div role="group" aria-label={`Estado de ${i.name}`} className="grid grid-cols-[1fr_1fr_1.25fr] gap-0.5 rounded-[14px] bg-track p-[3px]">
                  {(["have", "low", "out"] as InvStatus[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={st === s}
                      onClick={() => onStatus(i, s)}
                      className={cn("press min-h-12 rounded-[11px] border-0 px-1 text-[13px] font-bold", st === s ? cn("bg-solid shadow-[0_2px_8px_-2px_rgba(15,23,42,.24)]", STATUS_TEXT[s]) : "bg-transparent text-ink-2")}
                    >
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
                {st !== "have" ? (
                  <div className="mt-2.5">
                    {inList(i.id) ? (
                      <Pill tone="blue">En lista</Pill>
                    ) : (
                      <Button variant="red" className="w-full" onClick={() => onAddToList(i)} icon={<Plus size={16} strokeWidth={3} aria-hidden="true" />}>
                        Pasar a la lista
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
