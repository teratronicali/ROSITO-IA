"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconBubble } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Bar, FRESH_GRADIENT } from "@/components/ui/Bar";
import { MemberBy } from "@/components/avatars/MemberAvatar";
import { choreStatus, everyLabel, sinceLabel } from "@/lib/freshness";
import { choreIcon } from "@/lib/icons";
import type { Chore } from "@/lib/data/types";

/** Fila compacta (tablero de Hoy): ícono, última vez, quién, barra y «¡Hecho!». */
export function ChoreRow({ chore, now, onDone }: { chore: Chore; now: Date; onDone: () => void }) {
  const s = choreStatus(chore, now);
  const Icon = choreIcon(chore.icon);
  return (
    <div className="tile p-3.5">
      <div className="mb-2.5 flex items-center gap-[11px]">
        <IconBubble tone={s.tone === "red" ? "red" : s.tone} size={40}>
          <Icon size={20} />
        </IconBubble>
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-bold">{chore.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs whitespace-nowrap text-ink-2">
            {sinceLabel(s)}
            {chore.last_done_by ? (
              <>
                · <MemberBy id={chore.last_done_by} size={18} />
              </>
            ) : null}
          </div>
        </div>
        {s.doneToday ? (
          <span className="anim-pop">
            <Pill tone="ok">
              <Check size={14} strokeWidth={3} aria-hidden="true" />
              Hecho
            </Pill>
          </span>
        ) : (
          <Button variant={s.level === "due" ? "blue" : "soft"} onClick={onDone} className="px-[15px]">
            ¡Hecho!
          </Button>
        )}
      </div>
      <Bar pct={s.pct} gradient={FRESH_GRADIENT} height={7} label={`Frescura: ${s.label}`} />
    </div>
  );
}

/** Tarjeta de la pantalla Aseo: semáforo, barra de frescura y «¡Hecho hoy!». */
export function ChoreCard({ chore, now, onDone, onEdit }: { chore: Chore; now: Date; onDone: () => void; onEdit: () => void }) {
  const s = choreStatus(chore, now);
  const Icon = choreIcon(chore.icon);
  return (
    <div className="glass-card p-[18px]">
      <div className="flex items-start justify-between">
        <IconBubble tone={s.tone} size={46}>
          <Icon size={23} />
        </IconBubble>
        <Pill tone={s.tone === "red" ? "red" : s.tone}>{s.label}</Pill>
      </div>
      <p className="title mt-3.5 mb-1.5 text-[17px] tracking-[-.02em]">{chore.name}</p>
      <div className="mb-3.5 flex items-center gap-1.5 text-[13px] text-ink-2">
        {sinceLabel(s)}
        {chore.last_done_by ? (
          <>
            · <MemberBy id={chore.last_done_by} size={20} />
          </>
        ) : null}
      </div>
      <Bar pct={s.pct} gradient={FRESH_GRADIENT} label={`Frescura: ${s.label}`} />
      <div className="mt-[7px] mb-3.5 flex items-center justify-between text-xs text-ink-3">
        <span>{everyLabel(chore.interval_days)}</span>
        <button type="button" onClick={onEdit} className="press min-h-12 rounded-full border-0 bg-transparent px-3 text-[12.5px] font-bold text-blue-text">
          Editar
        </button>
      </div>
      <Button variant={s.doneToday ? "ok" : s.level === "due" ? "blue" : "soft"} size="lg" className="w-full" onClick={onDone} disabled={s.doneToday}>
        {s.doneToday ? (
          <>
            <Check size={17} strokeWidth={3} aria-hidden="true" />
            Hecho
          </>
        ) : (
          "¡Hecho hoy!"
        )}
      </Button>
    </div>
  );
}
