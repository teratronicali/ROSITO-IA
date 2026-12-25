"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { InventoryTab } from "@/components/mercado/InventoryTab";
import { ListTab } from "@/components/mercado/ListTab";
import { ProductFormModal } from "@/components/mercado/ProductFormModal";
import { FinishModal } from "@/components/mercado/FinishModal";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useMercadoActions } from "@/lib/actions/useMercadoActions";
import { fetchMercado, type MercadoData } from "@/lib/data/mercado";
import type { InventoryItem } from "@/lib/data/types";

const TABLES = ["inventory_items", "shopping_list_items"];
type TabKey = "inventario" | "lista";

export function MercadoView({
  initial,
  initialError,
  initialTab,
}: {
  initial: MercadoData | null;
  initialError: string | null;
  initialTab: TabKey;
}) {
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, fetchMercado, TABLES, initialError);
  const actions = useMercadoActions({ sb, update: (fn) => setData(fn), reload, shopping: data?.shopping ?? [] });
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [category, setCategory] = useState("todas");
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);

  const count = data?.shopping.length ?? 0;

  return (
    <>
      <PageHeader title="Mercado" subtitle="Lo que hay en casa y lo que falta" />
      <div className="grid gap-4 md:gap-[18px]">
        <Tabs
          label="Mercado"
          idPrefix="mercado"
          value={tab}
          onChange={setTab}
          options={[
            { value: "inventario", label: "Inventario" },
            {
              value: "lista",
              label: (
                <>
                  Lista
                  {count > 0 ? <span className="rounded-full bg-brand-red px-[7px] py-0.5 text-[11px] text-white">{count}</span> : null}
                </>
              ),
            },
          ]}
        />

        {!data ? (
          loading && !error ? (
            <ScreenSkeleton rows={3} />
          ) : (
            <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />
          )
        ) : tab === "inventario" ? (
          <InventoryTab
            inventory={data.inventory}
            shopping={data.shopping}
            category={category}
            setCategory={setCategory}
            onStatus={(i, s) => void actions.setStatus(i, s)}
            onAddToList={(i) => void actions.addToList(i)}
            onEdit={(i) => {
              setEditing(i);
              setFormOpen(true);
            }}
            onNew={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          />
        ) : (
          <ListTab
            shopping={data.shopping}
            onToggle={(s) => void actions.toggleChecked(s)}
            onQty={(s, q) => void actions.setQuantity(s, q)}
            onRemove={(s) => void actions.removeItem(s)}
            onAdd={actions.addManual}
            onFinish={() => setFinishOpen(true)}
          />
        )}
      </div>

      <ProductFormModal open={formOpen} onClose={() => setFormOpen(false)} sb={sb} item={editing} defaultCategory={category} onSaved={() => void reload()} />
      <FinishModal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        checked={data?.shopping.filter((s) => s.is_checked).length ?? 0}
        total={count}
        onConfirm={actions.finish}
      />
    </>
  );
}
