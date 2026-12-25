"use client";

import { Check, Moon, Sunrise } from "lucide-react";
import { IconBubble } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { MemberAvatar } from "@/components/avatars/MemberAvatar";
import { PetAvatar } from "@/components/avatars/PetAvatar";
import { cn } from "@/lib/utils";
import { addDays } from "@/lib/dates";
import { formatTime } from "@/lib/format";
import { findFeeding } from "@/lib/perras";
import type { Feeding, Pet, Slot } from "@/lib/data/types";

const SLOT_TEXT: Record<Slot, string> = { morning: "Mañana", night: "Noche" };

/** Botón de turno: pendiente = ícono; hecho = verde con el avatar de quien dio la comida y la hora. */
export function FeedButton({
  pet,
  slot,
  feeding,
  busy,
  onFeed,
  onDone,
}: {
  pet: Pet;
  slot: Slot;
  feeding: Feeding | undefined;
  busy?: boolean;
  onFeed: () => void;
  onDone: (f: Feeding) => void;
}) {
  const done = Boolean(feeding);
  const Icon = slot === "morning" ? Sunrise : Moon;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => (feeding ? onDone(feeding) : onFeed())}
      aria-label={done ? `${SLOT_TEXT[slot]} de ${pet.name}: ya comió` : `${SLOT_TEXT[slot]} de ${pet.name}: dar comida`}
      className={cn(
        "press flex min-h-[62px] min-w-0 flex-1 items-center gap-2.5 rounded-[18px] border px-2.5 py-2 text-left",
        done ? "border-[rgba(34,197,94,.32)] bg-ok-soft text-ok" : "border-line bg-solid text-ink shadow-[0_6px_14px_-10px_rgba(15,23,42,.4)]",
      )}
    >
      {done ? (
        <span key={feeding?.id} className="anim-pop inline-flex">
          <MemberAvatar id={feeding?.fed_by} size={34} />
        </span>
      ) : (
        <IconBubble tone={slot === "morning" ? "warn" : "blue"} size={34}>
          <Icon size={17} />
        </IconBubble>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[13.5px] font-bold">
          {SLOT_TEXT[slot]}
          {done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}
        </span>
        <span className={cn("block text-[11.5px] font-semibold whitespace-nowrap", done ? "text-ok" : "text-ink-3")}>
          {feeding ? formatTime(feeding.fed_at) : "Pendiente"}
        </span>
      </span>
    </button>
  );
}

/** Tarjeta de una perrita: avatar, estado y los dos turnos. */
export function DogCard({
  pet,
  index,
  day,
  feedings,
  big,
  onFeed,
  onDone,
}: {
  pet: Pet;
  index: number;
  day: string;
  feedings: Feeding[];
  big?: boolean;
  onFeed: (slot: Slot) => void;
  onDone: (f: Feeding) => void;
}) {
  const am = findFeeding(feedings, pet.id, day, "morning");
  const pm = findFeeding(feedings, pet.id, day, "night");
  const n = (am ? 1 : 0) + (pm ? 1 : 0);
  return (
    <div className="tile rounded-[22px] p-3.5">
      <div className="mb-3 flex items-center gap-3.5">
        <PetAvatar pet={pet} index={index} size={big ? 104 : 84} floating={n === 2} />
        <div className="min-w-0">
          <p className={cn("title tracking-[-.02em]", big ? "text-xl" : "text-[17px]")}>{pet.name}</p>
          <p className="mt-0.5 mb-2 text-[12.5px] text-ink-2">{pet.portion_notes?.trim() || "2 comidas al día"}</p>
          <Pill tone={n === 2 ? "ok" : "warn"}>{n === 2 ? "Feliz y llenita" : n === 1 ? "Va 1 de 2" : "Con hambre"}</Pill>
        </div>
      </div>
      <div className="flex gap-2">
        <FeedButton pet={pet} slot="morning" feeding={am} onFeed={() => onFeed("morning")} onDone={onDone} />
        <FeedButton pet={pet} slot="night" feeding={pm} onFeed={() => onFeed("night")} onDone={onDone} />
      </div>
    </div>
  );
}

const DAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

/** Tira de los últimos 7 días: quién dio la mañana y la noche (primer avatar mañana, segundo noche). */
export function WeekStrip({ feedings, today, compact }: { feedings: Feeding[]; today: string; compact?: boolean }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const size = compact ? 21 : 26;
  return (
    <div className="grid grid-cols-7 gap-1.5 md:gap-2">
      {days.map((d) => {
        const isToday = d === today;
        const slotBy = (slot: Slot) => feedings.find((f) => f.fed_on === d && f.slot === slot);
        const wd = DAY_SHORT[new Date(`${d}T12:00:00Z`).getUTCDay()] ?? "";
        const two = [slotBy("morning"), slotBy("night")];
        return (
          <div key={d} className={cn("tile rounded-2xl px-0.5 py-2 text-center", isToday && "!bg-blue-soft")}>
            <div className={cn("mb-1.5 text-[11.5px] font-bold", isToday ? "text-blue-text" : "text-ink-3")}>{isToday ? "Hoy" : wd}</div>
            <div className="flex justify-center">
              {two.map((f, j) => (
                <span key={j} className={cn("inline-flex", j > 0 && "-ml-[5px]")}>
                  {f ? (
                    <MemberAvatar id={f.fed_by} size={size} />
                  ) : (
                    <span
                      aria-label={j === 0 ? "Mañana sin registro" : "Noche sin registro"}
                      className="inline-block rounded-full border-2 border-dashed border-ink-3 bg-solid"
                      style={{ width: size, height: size }}
                    />
                  )}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
