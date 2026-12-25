"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { HeroCard } from "@/components/ui/Card";
import { Ring } from "@/components/ui/Ring";
import { Select } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { MemberBy } from "@/components/avatars/MemberAvatar";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { ShoppingItem } from "@/lib/data/types";

export function ListTab({
  shopping,
  onToggle,
  onQty,
  onRemove,
  onAdd,
  onFinish,
}: {
  shopping: ShoppingItem[];
  onToggle: (s: ShoppingItem) => void;
  onQty: (s: ShoppingItem, q: number) => void;
  onRemove: (s: ShoppingItem) => void;
  onAdd: (name: string, category: string) => Promise<boolean>;
  onFinish: () => void;
}) {
  const [name, setName] = useState("");
  const [cat, setCat] = useState("despensa");
  const [filter, setFilter] = useState("todas");
  const [adding, setAdding] = useState(false);

  const checked = shopping.filter((s) => s.is_checked).length;
  const pct = shopping.length ? (checked / shopping.length) * 100 : 0;
  const present = useMemo(() => CATEGORIES.filter((c) => shopping.some((s) => s.category === c.key)), [shopping]);
  const visible = shopping.filter((s) => filter === "todas" || s.category === filter);
  const groups = CATEGORIES.map((c) => ({ ...c, items: visible.filter((s) => s.category === c.key) })).filter((g) => g.items.length > 0);

  const submit = async () => {
    if (!name.trim() || adding) return;
    setAdding(true);
    const done = await onAdd(name, cat);
    setAdding(false);
    if (done) setName("");
  };

  const progress = (
    <div className="flex items-center gap-4">
      <Ring value={pct} size={80} stroke={9} from="#FFFFFF" to="#93C5FD" track="rgba(255,255,255,.18)" label="En el carrito">
        <span className="num text-xl">
          {checked}/{shopping.length}
        </span>
      </Ring>
      <div className="min-w-0 flex-1">
        <div className="title text-lg tracking-[-.02em]">
          <span className="md:hidden">Modo Supermercado</span>
          <span className="hidden md:inline">En el carrito</span>
        </div>
        <div className="text-[13px] text-white/85">
          {shopping.length === 0 ? "La lista está vacía" : `${checked} de ${shopping.length} en el carrito`}
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid items-start gap-4 md:grid-cols-[1.7fr_1fr] md:gap-[18px]">
      {/* Progreso: en celular queda pegado arriba mientras se compra. */}
      <HeroCard className="sticky top-[calc(var(--header-h)+8px)] z-10 !p-4 md:order-2 md:top-[calc(var(--header-h)+16px)] md:!p-6">
        {progress}
        <Button variant="red" size="lg" className="mt-3.5 w-full" disabled={checked === 0} onClick={onFinish} icon={<ShoppingCart size={18} aria-hidden="true" />}>
          Finalizar mercado
        </Button>
        {checked === 0 && shopping.length > 0 ? <p className="mt-2 text-center text-xs text-white/75">Marca primero lo que ya está en el carrito.</p> : null}
      </HeroCard>

      <div className="glass-card p-4 md:p-5">
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void submit()}
            aria-label="Agregar producto"
            placeholder="Agregar producto"
            maxLength={80}
            className="min-h-[52px] min-w-0 flex-1 rounded-[16px] border border-line bg-tile px-4 text-base text-ink placeholder:text-ink-3"
          />
          <Select aria-label="Categoría del producto" value={cat} onChange={(e) => setCat(e.target.value)} className="!w-[118px] shrink-0 !px-3 !pr-8 text-sm">
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>
          <Button variant="red" iconOnly aria-label="Agregar a la lista" className="!size-[52px]" loading={adding} onClick={() => void submit()}>
            <Plus size={20} strokeWidth={3} aria-hidden="true" />
          </Button>
        </div>

        {present.length > 1 ? (
          <div className="noscroll mt-3 flex gap-1.5 overflow-x-auto" role="group" aria-label="Filtrar por categoría">
            {[{ key: "todas", label: "Todas" }, ...present].map((c) => (
              <Button key={c.key} variant={filter === c.key ? "blue" : "soft"} aria-pressed={filter === c.key} onClick={() => setFilter(c.key)} className="px-3.5 shadow-none">
                {c.label}
              </Button>
            ))}
          </div>
        ) : null}

        {shopping.length === 0 ? (
          <EmptyState className="mt-4 !border-0 !bg-transparent !shadow-none" icon={<ShoppingCart size={28} aria-hidden="true" />} title="La lista está vacía" description="Agrega productos arriba o pasa los que se acaben desde el inventario." />
        ) : (
          groups.map((g) => (
            <section key={g.key} aria-label={g.label}>
              <h3 className="mx-1 mt-4 mb-2 text-[13px] font-bold text-ink-2">{g.label}</h3>
              <ul className="grid gap-2">
                {g.items.map((s) => (
                  <li key={s.id} className={cn("tile flex min-h-16 items-center gap-1.5 py-1.5 pr-1.5 pl-2.5", s.is_checked && "!bg-ok-soft")}>
                    <button
                      type="button"
                      onClick={() => onToggle(s)}
                      aria-pressed={s.is_checked}
                      aria-label={`${s.is_checked ? "Desmarcar" : "Marcar"} ${s.name}`}
                      className="flex min-h-14 min-w-0 flex-1 items-center gap-3 border-0 bg-transparent p-0 text-left text-ink"
                    >
                      <span
                        className={cn(
                          "inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-white",
                          s.is_checked ? "bg-[linear-gradient(135deg,#34D399,#16A34A)]" : "border-2 border-ink-3 bg-solid",
                        )}
                      >
                        {s.is_checked ? <Check size={20} strokeWidth={3.4} aria-hidden="true" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span className={cn("block truncate text-[15px] font-bold", s.is_checked && "line-through opacity-70")}>{s.name}</span>
                        <span className="flex items-center gap-1 text-xs text-ink-2">
                          <MemberBy id={s.added_by} size={17} />
                        </span>
                      </span>
                    </button>
                    <Button
                      variant="soft"
                      iconOnly
                      aria-label={Number(s.quantity) <= 1 ? `Quitar ${s.name}` : `Menos ${s.name}`}
                      onClick={() => (Number(s.quantity) <= 1 ? onRemove(s) : onQty(s, Number(s.quantity) - 1))}
                    >
                      {Number(s.quantity) <= 1 ? <Trash2 size={17} aria-hidden="true" /> : <Minus size={17} aria-hidden="true" />}
                    </Button>
                    <span className="num min-w-6 text-center text-base" aria-label={`Cantidad: ${formatNumber(Number(s.quantity))}`}>
                      {formatNumber(Number(s.quantity))}
                    </span>
                    <Button variant="soft" iconOnly aria-label={`Más ${s.name}`} onClick={() => onQty(s, Number(s.quantity) + 1)}>
                      <Plus size={17} aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {filter !== "todas" && groups.length === 0 ? <p className="mt-4 text-sm text-ink-2">Nada en {CATEGORY_LABEL[filter]}.</p> : null}
      </div>
    </div>
  );
}
