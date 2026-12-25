"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Moon, Package, Plus, Sunrise } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { DogCard } from "@/components/perras/parts";
import { ChoreRow } from "@/components/aseo/ChoreCard";
import { GastoModal } from "@/components/quick/GastoModal";
import { CitaModal } from "@/components/nina/CitaModal";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useQuickAdd, type QuickKind } from "@/components/providers/QuickAddProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useSupabase } from "@/lib/hooks/useSupabase";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { usePerrasActions } from "@/lib/actions/usePerrasActions";
import { useAseoActions } from "@/lib/actions/useAseoActions";
import { useNinaActions } from "@/lib/actions/useNinaActions";
import { fetchPerras } from "@/lib/data/perras";
import { fetchAseo } from "@/lib/data/aseo";
import { fetchNina } from "@/lib/data/nina";
import { addShoppingOnce } from "@/lib/data/shopping";
import { choreStatus } from "@/lib/freshness";
import { findFeeding } from "@/lib/perras";
import { today } from "@/lib/dates";
import { CATEGORIES } from "@/lib/icons";
import { cn } from "@/lib/utils";

const KINDS: QuickKind[] = ["gasto", "mercado", "aseo", "cita", "panal", "comida"];

/**
 * Las acciones del botón «+ Rápido»: cada una abre su formulario real desde cualquier pantalla.
 * Se registran con `registerHandler`; el contenido pesado solo se carga mientras el modal está abierto.
 */
export function QuickActions() {
  const { registerHandler } = useQuickAdd();
  const [open, setOpen] = useState<QuickKind | null>(null);
  const sb = useSupabase();
  const { everyone } = useActiveMember();

  useEffect(() => {
    const offs = KINDS.map((k) => registerHandler(k, () => setOpen(k)));
    return () => offs.forEach((off) => off());
  }, [registerHandler]);

  const close = () => setOpen(null);
  const childId = everyone.find((m) => m.role === "child")?.id ?? null;

  return (
    <>
      <GastoModal open={open === "gasto"} onClose={close} />
      <MercadoQuick open={open === "mercado"} onClose={close} />
      <CitaModal open={open === "cita"} onClose={close} sb={sb} memberId={childId} appointment={null} onSaved={() => undefined} />
      {open === "aseo" ? <AseoQuick onClose={close} /> : null}
      {open === "panal" ? <PanalQuick onClose={close} /> : null}
      {open === "comida" ? <ComidaQuick onClose={close} /> : null}
    </>
  );
}

function MercadoQuick({ open, onClose }: { open: boolean; onClose: () => void }) {
  const sb = useSupabase();
  const { active } = useActiveMember();
  const { ok, fail, info } = useFeedback();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("despensa");
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCategory("despensa");
      setQty(1);
    }
  }, [open]);

  const save = async () => {
    const clean = name.trim();
    if (!clean) {
      fail("Escribe qué hay que comprar.");
      return;
    }
    setSaving(true);
    try {
      const { row, created } = await addShoppingOnce(sb, { name: clean, category, source: "manual", memberId: active?.id ?? null, quantity: qty });
      onClose();
      if (!created) {
        info(`${row.name} ya está en la lista.`);
        return;
      }
      ok(`${row.name} quedó en la lista de mercado`, async () => {
        const res = await sb.from("shopping_list_items").delete().eq("id", row.id);
        if (res.error) fail(res.error);
      });
    } catch (e) {
      fail(e instanceof Error ? e.message : "No pudimos agregarlo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Agregar al mercado">
      <div className="grid gap-4">
        <Field label="¿Qué falta?">
          {({ id }) => (
            <Input id={id} data-autofocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void save()} placeholder="Ej.: Leche" maxLength={80} />
          )}
        </Field>
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Field label="Categoría">
            {({ id }) => (
              <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex items-center gap-1.5" role="group" aria-label="Cantidad">
            <Button variant="soft" iconOnly aria-label="Menos" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus size={17} aria-hidden="true" />
            </Button>
            <span className="num min-w-7 text-center text-lg">{qty}</span>
            <Button variant="soft" iconOnly aria-label="Más" onClick={() => setQty((q) => q + 1)}>
              <Plus size={17} aria-hidden="true" />
            </Button>
          </div>
        </div>
        <Button variant="red" size="lg" loading={saving} onClick={() => void save()} icon={<Plus size={18} strokeWidth={3} aria-hidden="true" />}>
          Agregar a la lista
        </Button>
      </div>
    </Modal>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Cargando" className="grid gap-3">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );
}

function AseoQuick({ onClose }: { onClose: () => void }) {
  const { data, setData, error, reload, sb } = useLiveData(null, fetchAseo, ["household_chores", "chore_logs"]);
  const actions = useAseoActions({ sb, update: (fn) => setData(fn), reload });
  const now = new Date();
  const chores = data ? [...data.chores].sort((a, b) => choreStatus(b, now).pct - choreStatus(a, now).pct) : [];
  return (
    <Modal open onClose={onClose} title="Marcar aseo" description="Toca «¡Hecho!» en lo que ya hiciste." maxWidth="max-w-[500px]">
      {!data ? (
        error ? <ErrorState message={error} onRetry={() => void reload()} /> : <Loading />
      ) : chores.length === 0 ? (
        <p className="text-sm text-ink-2">Todavía no hay tareas de aseo. Créalas en la sección Aseo.</p>
      ) : (
        <div className="grid gap-2.5">
          {chores.map((c) => (
            <ChoreRow
              key={c.id}
              chore={c}
              now={now}
              onDone={() => {
                void actions.markDone(c);
              }}
            />
          ))}
        </div>
      )}
    </Modal>
  );
}

function PanalQuick({ onClose }: { onClose: () => void }) {
  const { data, setData, error, reload, sb } = useLiveData(null, fetchNina, ["diaper_inventory", "child_profiles"]);
  const actions = useNinaActions({ sb, update: (fn) => setData(fn), reload });
  const diaper = data?.diaper ?? null;
  return (
    <Modal open onClose={onClose} title="Pañales" description={diaper ? `Talla ${diaper.size}` : undefined}>
      {!data ? (
        error ? <ErrorState message={error} onRetry={() => void reload()} /> : <Loading />
      ) : !diaper ? (
        <p className="text-sm text-ink-2">Aún no hay pañales registrados. Indica la talla en la sección Niña.</p>
      ) : (
        <div className="grid gap-4">
          <div className="tile flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-semibold text-ink-2">Quedan</span>
            <span className="num text-[34px] leading-none">{diaper.quantity}</span>
          </div>
          <div className="flex gap-2.5">
            <Button
              variant="soft"
              size="xl"
              className="flex-1 text-[17px]"
              disabled={diaper.quantity <= 0}
              onClick={() => {
                void actions.adjustDiapers(diaper, -1);
                onClose();
              }}
            >
              −1
            </Button>
            <Button
              variant="blue"
              size="xl"
              className="flex-[1.6]"
              icon={<Package size={19} aria-hidden="true" />}
              onClick={() => {
                void actions.adjustDiapers(diaper, diaper.units_per_pack);
                onClose();
              }}
            >
              +Paquete
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ComidaQuick({ onClose }: { onClose: () => void }) {
  const { data, setData, error, reload, sb } = useLiveData(null, fetchPerras, ["pets", "pet_feedings"]);
  const actions = usePerrasActions({
    sb,
    data: data ?? { pets: [], feedings: [], shopping: [] },
    update: (fn) => setData(fn),
    reload,
  });
  const day = today();
  const all = (slot: "morning" | "night") => {
    if (!data) return;
    void actions.feed(data.pets.map((p) => p.id), slot);
    onClose();
  };
  const pending = (slot: "morning" | "night") => (data ? data.pets.some((p) => !findFeeding(data.feedings, p.id, day, slot)) : false);
  return (
    <Modal open onClose={onClose} title="Dar comida" description="Queda a nombre de quien actúa." maxWidth="max-w-[520px]">
      {!data ? (
        error ? <ErrorState message={error} onRetry={() => void reload()} /> : <Loading />
      ) : data.pets.length === 0 ? (
        <p className="text-sm text-ink-2">Aún no hay perritas registradas.</p>
      ) : (
        <div className="grid gap-3">
          {data.pets.length > 1 ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="soft" size="lg" disabled={!pending("morning")} onClick={() => all("morning")} icon={<Sunrise size={18} aria-hidden="true" />}>
                Mañana, las dos
              </Button>
              <Button variant="red" size="lg" disabled={!pending("night")} onClick={() => all("night")} icon={<Moon size={18} aria-hidden="true" />}>
                Noche, las dos
              </Button>
            </div>
          ) : null}
          <div className={cn("grid gap-3")}>
            {data.pets.map((p, i) => (
              <DogCard
                key={p.id}
                pet={p}
                index={i}
                day={day}
                feedings={data.feedings}
                onFeed={(slot) => void actions.feed([p.id], slot)}
                onDone={() => undefined}
              />
            ))}
          </div>
          <Button variant="ok" onClick={onClose} icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
            Listo
          </Button>
        </div>
      )}
    </Modal>
  );
}
