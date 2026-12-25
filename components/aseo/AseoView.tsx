"use client";

import { useState } from "react";
import { BrushCleaning, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { HeroCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Ring } from "@/components/ui/Ring";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { ChoreCard } from "@/components/aseo/ChoreCard";
import { ChoreFormModal } from "@/components/aseo/ChoreFormModal";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useNow } from "@/lib/hooks/useNow";
import { useAseoActions } from "@/lib/actions/useAseoActions";
import { fetchAseo, type AseoData } from "@/lib/data/aseo";
import { choreStatus } from "@/lib/freshness";
import type { Chore } from "@/lib/data/types";

const TABLES = ["household_chores", "chore_logs"];
const GROUPS: { title: string; match: (c: Chore) => boolean }[] = [
  { title: "Diario", match: (c) => c.frequency === "daily" },
  { title: "Semanal", match: (c) => c.frequency === "weekly" },
  { title: "Quincenal y mensual", match: (c) => c.frequency === "biweekly" || c.frequency === "monthly" },
];

export function AseoView({ initial, initialError, nowIso }: { initial: AseoData | null; initialError: string | null; nowIso: string }) {
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, fetchAseo, TABLES, initialError);
  const now = useNow(nowIso);
  const actions = useAseoActions({ sb, update: (fn) => setData(fn), reload });
  const [editing, setEditing] = useState<Chore | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const header = (
    <PageHeader
      title="Aseo y frescura"
      subtitle="Qué está fresco y qué ya toca"
      actions={
        <Button variant="red" onClick={() => { setEditing(null); setFormOpen(true); }} icon={<Plus size={18} strokeWidth={3} aria-hidden="true" />}>
          Nueva tarea
        </Button>
      }
    />
  );

  let body;
  if (!data) {
    body = loading && !error ? <ScreenSkeleton rows={3} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />;
  } else if (data.chores.length === 0) {
    body = (
      <EmptyState
        icon={<BrushCleaning size={30} aria-hidden="true" />}
        title="Todavía no hay tareas de aseo"
        description="Crea la primera: barrer, trapear, cambiar sábanas…"
        action={<Button variant="red" onClick={() => { setEditing(null); setFormOpen(true); }} icon={<Plus size={18} strokeWidth={3} aria-hidden="true" />}>Nueva tarea</Button>}
      />
    );
  } else {
    const statuses = data.chores.map((c) => ({ c, s: choreStatus(c, now) }));
    const fresh = statuses.filter((x) => x.s.level !== "due").length;
    const due = statuses.filter((x) => x.s.level === "due");
    body = (
      <div className="grid gap-4 md:gap-5">
        <HeroCard className="flex items-center gap-5">
          <Ring value={(fresh / statuses.length) * 100} size={92} stroke={9} from="#FFFFFF" to="#86EFAC" track="rgba(255,255,255,.16)" label="Tareas al día">
            <span className="num text-[22px]">
              {fresh}/{statuses.length}
            </span>
          </Ring>
          <div className="min-w-0">
            <div className="title text-xl leading-tight md:text-2xl">{due.length === 0 ? "La casa está impecable" : fresh === 0 ? "Hay mucho por hacer" : "La casa está casi lista"}</div>
            <div className="mt-1.5 text-sm text-white/85">
              {due.length === 0 ? "Nada pendiente por hoy." : `Hoy toca: ${due.map((x) => x.c.name.toLowerCase()).join(", ")}.`}
            </div>
          </div>
        </HeroCard>

        {GROUPS.map((g) => {
          const list = data.chores.filter(g.match);
          if (list.length === 0) return null;
          return (
            <section key={g.title} aria-label={g.title}>
              <h2 className="title mx-1 mb-[11px] text-[17px] tracking-[-.02em]">{g.title}</h2>
              <div className="grid gap-3 md:grid-cols-3 md:gap-4">
                {list.map((c) => (
                  <ChoreCard key={c.id} chore={c} now={now} onDone={() => void actions.markDone(c)} onEdit={() => { setEditing(c); setFormOpen(true); }} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {header}
      {body}
      <ChoreFormModal open={formOpen} onClose={() => setFormOpen(false)} sb={sb} chore={editing} onSaved={() => void reload()} onDeactivate={(c) => void actions.setActive(c, false)} />
    </>
  );
}
