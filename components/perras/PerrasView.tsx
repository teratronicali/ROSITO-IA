"use client";

import { useState } from "react";
import { Moon, Package, PawPrint, Plus, Sunrise, Utensils, CalendarDays, Check } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Ring } from "@/components/ui/Ring";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { PetAvatar } from "@/components/avatars/PetAvatar";
import { MemberBy } from "@/components/avatars/MemberAvatar";
import { DogCard, WeekStrip } from "@/components/perras/parts";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import type { Sb } from "@/lib/supabase/types";
import { useNow } from "@/lib/hooks/useNow";
import { usePerrasActions } from "@/lib/actions/usePerrasActions";
import { fetchPerras, type PerrasData } from "@/lib/data/perras";
import { today } from "@/lib/dates";
import { formatKg, formatTime } from "@/lib/format";
import { findFeeding, isFoodLow, petFoodDays } from "@/lib/perras";
import type { Feeding, Pet, Slot } from "@/lib/data/types";

const TABLES = ["pets", "pet_feedings", "shopping_list_items"];

export function PerrasView({ initial, initialError, nowIso }: { initial: PerrasData | null; initialError: string | null; nowIso: string }) {
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, fetchPerras, TABLES, initialError);
  useNow(nowIso);

  if (!data) {
    if (loading && !error) return <><PageHeader title="Perras" subtitle="Comidas, historial y alimento" /><ScreenSkeleton rows={2} /></>;
    return <><PageHeader title="Perras" subtitle="Comidas, historial y alimento" /><ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} /></>;
  }
  return <PerrasBody data={data} update={(fn) => setData(fn)} reload={reload} sb={sb} />;
}

function PerrasBody({
  data,
  update,
  reload,
  sb,
}: {
  data: PerrasData;
  update: (fn: (d: PerrasData) => PerrasData) => void;
  reload: () => Promise<PerrasData | null>;
  sb: Sb;
}) {
  const { active } = useActiveMember();
  const actions = usePerrasActions({ sb, data, update, reload });
  const day = today();
  const [removing, setRemoving] = useState<{ f: Feeding; pet: Pet } | null>(null);

  const feedAll = (slot: Slot) => void actions.feed(data.pets.map((p) => p.id), slot);

  if (data.pets.length === 0) {
    return (
      <>
        <PageHeader title="Perras" subtitle="Comidas, historial y alimento" />
        <EmptyState icon={<PawPrint size={30} aria-hidden="true" />} title="Aún no hay perritas registradas" description="Cuando se agreguen en la base de datos, aquí aparecerán sus comidas y su alimento." />
      </>
    );
  }

  const pendingSlot = (slot: Slot) => data.pets.some((p) => !findFeeding(data.feedings, p.id, day, slot));

  return (
    <>
      <PageHeader title="Perras" subtitle="Comidas, historial y alimento" />
      <div className="grid gap-4 md:gap-[18px]">
        <Card>
          <CardHeader icon={<Utensils size={20} aria-hidden="true" />} tone="red" title="Comidas de hoy" subtitle={`Se registran a nombre de ${active?.display_name ?? "quien actúa"}`} />
          <div className="grid gap-3 md:grid-cols-2">
            {data.pets.map((pet, i) => (
              <DogCard
                key={pet.id}
                pet={pet}
                index={i}
                day={day}
                feedings={data.feedings}
                big
                onFeed={(slot) => void actions.feed([pet.id], slot)}
                onDone={(f) => setRemoving({ f, pet })}
              />
            ))}
          </div>
          {data.pets.length > 1 ? (
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 max-[359px]:[&_svg]:hidden">
              <Button variant="soft" size="lg" className="w-full min-w-0 px-2" disabled={!pendingSlot("morning")} onClick={() => feedAll("morning")} icon={<Sunrise size={18} aria-hidden="true" />}>
                <span className="md:hidden">Desayunaron</span>
                <span className="hidden md:inline">Desayunaron las dos</span>
              </Button>
              <Button variant="red" size="lg" className="w-full min-w-0 px-2" disabled={!pendingSlot("night")} onClick={() => feedAll("night")} icon={<Moon size={18} aria-hidden="true" />}>
                <span className="md:hidden">Cenaron</span>
                <span className="hidden md:inline">Cenaron las dos</span>
              </Button>
            </div>
          ) : null}
        </Card>

        <div className="grid items-start gap-4 md:grid-cols-[1.35fr_1fr] md:gap-[18px]">
          <Card>
            <CardHeader icon={<CalendarDays size={20} aria-hidden="true" />} tone="blue" title="Últimos 7 días" subtitle="Primer avatar la mañana, segundo la noche" />
            <WeekStrip feedings={data.feedings} today={day} />
            <p className="mt-3.5 text-[12.5px] text-ink-3">Un círculo punteado es un turno sin registro.</p>
          </Card>

          <Card>
            <CardHeader icon={<Package size={20} aria-hidden="true" />} tone="warn" title="Alimento" subtitle="Cuánto queda del bulto" />
            <div className="grid gap-4">
              {data.pets.map((pet, i) => (
                <FoodBlock
                  key={pet.id}
                  pet={pet}
                  index={i}
                  inList={data.shopping.some((s) => s.source === "pet_food" && s.name.toLowerCase() === `alimento de ${pet.name}`.toLowerCase())}
                  onBag={() => void actions.openBag(pet)}
                  onShop={() => void actions.sendFoodToShopping(pet)}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="¿Quitar este registro?"
        description={
          removing
            ? `${removing.pet.name} · ${removing.f.slot === "morning" ? "mañana" : "noche"} · ${formatTime(removing.f.fed_at)}`
            : undefined
        }
      >
        {removing ? (
          <div className="grid gap-4">
            <p className="flex items-center gap-2 text-sm text-ink-2">
              Lo registró <MemberBy id={removing.f.fed_by} size={22} />. Si lo quitas, el alimento se devuelve al stock.
            </p>
            <div className="flex gap-2.5">
              <Button variant="soft" className="flex-1" onClick={() => setRemoving(null)}>
                Dejarlo
              </Button>
              <Button
                variant="red"
                className="flex-1"
                onClick={() => {
                  const r = removing;
                  setRemoving(null);
                  void actions.removeFeeding(r.f, r.pet.name);
                }}
              >
                Quitar
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function FoodBlock({ pet, index, inList, onBag, onShop }: { pet: Pet; index: number; inList: boolean; onBag: () => void; onShop: () => void }) {
  const low = isFoodLow(pet);
  const days = petFoodDays(pet);
  const pct = pet.food_bag_kg > 0 ? (pet.food_stock_kg / pet.food_bag_kg) * 100 : 0;
  return (
    <div className="tile rounded-[22px] p-3.5">
      <div className="flex items-center gap-4">
        <Ring value={pct} size={104} stroke={11} from={low ? "#FBBF24" : "#4ADE80"} to={low ? "#F97316" : "#16A34A"} label={`Alimento de ${pet.name}`}>
          <span className="num text-[22px] text-ink">{pet.food_stock_kg.toLocaleString("es-CO", { maximumFractionDigits: 1 })}</span>
          <span className="text-[11px] font-semibold text-ink-3">kg</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <PetAvatar pet={pet} index={index} size={28} />
            <p className="title text-[15.5px]">{pet.name}</p>
          </div>
          <p className="title text-[17px] tracking-[-.02em]">{days === null ? formatKg(pet.food_stock_kg) : `Unos ${days} ${days === 1 ? "día" : "días"}`}</p>
          <p className="mb-2 text-[12.5px] text-ink-2">
            {pet.daily_consumption_kg ? `al ritmo de ${Math.round(pet.daily_consumption_kg * 1000)} g diarios` : "sin consumo diario definido"} · bulto de {formatKg(pet.food_bag_kg)}
          </p>
          {low ? <Pill tone="warn">Queda poco: avisa desde {formatKg(pet.food_low_threshold_kg)}</Pill> : <Pill tone="ok">Bien surtido</Pill>}
        </div>
      </div>
      <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
        <Button variant="blue" onClick={onBag} icon={<Plus size={17} strokeWidth={3} aria-hidden="true" />}>
          Abrí bulto nuevo
        </Button>
        {low ? (
          inList ? (
            <Button variant="ok" disabled icon={<Check size={17} strokeWidth={3} aria-hidden="true" />}>
              Ya está en la lista
            </Button>
          ) : (
            <Button variant="red" onClick={onShop}>
              Pasar al mercado
            </Button>
          )
        ) : null}
      </div>
    </div>
  );
}
