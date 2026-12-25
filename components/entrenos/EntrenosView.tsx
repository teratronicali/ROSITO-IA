"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Flame, Plus, ShoppingCart, Soup, Utensils } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, IconBubble } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Ring } from "@/components/ui/Ring";
import { Segmented, Tabs } from "@/components/ui/Tabs";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Avatar } from "@/components/avatars/Avatar";
import { WorkoutModal } from "@/components/entrenos/WorkoutModal";
import { MealModal } from "@/components/entrenos/MealModal";
import { FaltantesModal } from "@/components/entrenos/FaltantesModal";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { useNow } from "@/lib/hooks/useNow";
import { ENTRENOS_TABLES, fetchEntrenos, type EntrenosData } from "@/lib/data/entrenos";
import { DAY_LONG, DAY_SHORT, MEAL_LABEL, MEAL_TYPES, planMissing, prevWeek, weekLabel, weeklyStreak, type MealType } from "@/lib/entrenos";
import { addDays, isoWeekday, today, weekRange } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Meal, Workout } from "@/lib/data/types";

const MEAL_ICON: Record<MealType, { icon: typeof Soup; tone: "warn" | "red" | "blue" | "ok" }> = {
  breakfast: { icon: Utensils, tone: "warn" },
  lunch: { icon: Soup, tone: "red" },
  dinner: { icon: Utensils, tone: "blue" },
  snack: { icon: Utensils, tone: "ok" },
};

export function EntrenosView({ initial, initialError, nowIso }: { initial: EntrenosData | null; initialError: string | null; nowIso: string }) {
  useNow(nowIso);
  const { everyone } = useActiveMember();
  const { ok, fail, info } = useFeedback();
  const thisWeek = weekRange(today()).start;
  const [weekStart, setWeekStart] = useState(thisWeek);
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, (c) => fetchEntrenos(c, weekStart), ENTRENOS_TABLES, initialError);
  useEffect(() => {
    if (data && data.weekStart !== weekStart) void reload();
    // solo cuando cambia la semana navegada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);

  const [tab, setTab] = useState<"entrenos" | "comida">("entrenos");
  const [who, setWho] = useState<string>("ambos");
  const [mealDay, setMealDay] = useState(() => isoWeekday(today()));
  const [workoutModal, setWorkoutModal] = useState<{ open: boolean; memberId: string; day: number; workout: Workout | null }>({ open: false, memberId: "", day: 1, workout: null });
  const [mealModal, setMealModal] = useState<{ open: boolean; day: number; type: MealType; meal: Meal | null }>({ open: false, day: 1, type: "breakfast", meal: null });
  const [missingOpen, setMissingOpen] = useState(false);
  const [copying, setCopying] = useState(false);

  const adults = useMemo(() => everyone.filter((m) => m.role === "admin" || m.role === "adult"), [everyone]);
  const shown = who === "ambos" ? adults : adults.filter((m) => m.id === who);
  const stale = !data || data.weekStart !== weekStart;
  const days = weekRange(weekStart).days;
  const todayIso = today();

  const missing = useMemo(() => (data && !stale ? planMissing(data.meals, data.inventory, data.shopping) : null), [data, stale]);

  const header = <PageHeader title="Entrenos y alimentación" subtitle={`Semana del ${weekLabel(weekStart)}`} />;
  if (!data) {
    return (
      <>
        {header}
        {loading && !error ? <ScreenSkeleton rows={2} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }

  const memberById = (id: string) => adults.find((m) => m.id === id);

  const toggleDone = async (w: Workout) => {
    const is_completed = !w.is_completed;
    const patch = { is_completed, completed_at: is_completed ? new Date().toISOString() : null };
    setData((d) => ({ ...d, workouts: d.workouts.map((x) => (x.id === w.id ? { ...x, ...patch } : x)) }));
    const res = await sb.from("workout_plans").update(patch).eq("id", w.id);
    if (res.error) {
      fail(res.error);
      await reload();
      return;
    }
    await reload();
    if (is_completed) {
      ok(`${memberById(w.member_id)?.display_name ?? "Entreno"}: ${w.workout_type} hecho`, async () => {
        const back = await sb.from("workout_plans").update({ is_completed: false, completed_at: null }).eq("id", w.id);
        if (back.error) fail(back.error);
        await reload();
      });
    }
  };

  /** Copia a esta semana lo de la anterior solo en los espacios vacíos (nunca pisa nada). */
  const copyPrevious = async () => {
    setCopying(true);
    try {
      const prev = prevWeek(weekStart);
      if (tab === "entrenos") {
        const ids = shown.map((m) => m.id);
        const res = await sb.from("workout_plans").select("*").eq("week_start", prev).in("member_id", ids);
        if (res.error) return fail(res.error);
        const taken = new Set(data.workouts.map((w) => `${w.member_id}:${w.day_of_week}`));
        const rows = (res.data ?? [])
          .filter((w) => !taken.has(`${w.member_id}:${w.day_of_week}`))
          .map((w) => ({ member_id: w.member_id, week_start: weekStart, day_of_week: w.day_of_week, workout_type: w.workout_type, duration_minutes: w.duration_minutes, details: w.details }));
        if (rows.length === 0) return info("No hay nada que copiar: la semana anterior está vacía o esta ya tiene todo.");
        const ins = await sb.from("workout_plans").upsert(rows, { onConflict: "member_id,week_start,day_of_week", ignoreDuplicates: true }).select("id");
        if (ins.error) return fail(ins.error);
        const created = (ins.data ?? []).map((r) => r.id);
        await reload();
        if (created.length === 0) return info("Esos días ya tenían entreno.");
        ok(`${created.length} ${created.length === 1 ? "entreno copiado" : "entrenos copiados"} de la semana anterior`, async () => {
          const del = await sb.from("workout_plans").delete().in("id", created);
          if (del.error) fail(del.error);
          await reload();
        });
      } else {
        const res = await sb.from("meal_plans").select("*").eq("week_start", prev);
        if (res.error) return fail(res.error);
        const taken = new Set(data.meals.map((m) => `${m.day_of_week}:${m.meal_type}`));
        const rows = (res.data ?? [])
          .filter((m) => !taken.has(`${m.day_of_week}:${m.meal_type}`))
          .map((m) => ({ week_start: weekStart, day_of_week: m.day_of_week, meal_type: m.meal_type, title: m.title, ingredients: m.ingredients, notes: m.notes }));
        if (rows.length === 0) return info("No hay nada que copiar: la semana anterior está vacía o esta ya tiene todo.");
        const ins = await sb.from("meal_plans").upsert(rows, { onConflict: "week_start,day_of_week,meal_type", ignoreDuplicates: true }).select("id");
        if (ins.error) return fail(ins.error);
        const created = (ins.data ?? []).map((r) => r.id);
        await reload();
        if (created.length === 0) return info("Esos espacios ya tenían comida.");
        ok(`${created.length} ${created.length === 1 ? "comida copiada" : "comidas copiadas"} de la semana anterior`, async () => {
          const del = await sb.from("meal_plans").delete().in("id", created);
          if (del.error) fail(del.error);
          await reload();
        });
      }
    } finally {
      setCopying(false);
    }
  };

  const wk = workoutModal.memberId ? memberById(workoutModal.memberId) : null;

  return (
    <>
      {header}
      <div className="grid gap-4 md:gap-[18px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs<"entrenos" | "comida">
            label="Sección"
            idPrefix="entrenos"
            value={tab}
            onChange={setTab}
            options={[
              { value: "entrenos", label: "Entrenos" },
              { value: "comida", label: "Alimentación" },
            ]}
          />
          <div className="inline-flex items-center gap-1.5">
            <Button variant="soft" iconOnly aria-label="Semana anterior" onClick={() => setWeekStart(addDays(weekStart, -7))}>
              <ChevronLeft size={20} aria-hidden="true" />
            </Button>
            <button
              type="button"
              onClick={() => setWeekStart(thisWeek)}
              disabled={weekStart === thisWeek}
              aria-label="Volver a esta semana"
              className="press min-h-12 min-w-[8rem] rounded-full border-0 bg-transparent px-2 text-center text-[13.5px] font-bold text-ink disabled:cursor-default"
            >
              {weekStart === thisWeek ? "Esta semana" : weekLabel(weekStart)}
            </button>
            <Button variant="soft" iconOnly aria-label="Semana siguiente" onClick={() => setWeekStart(addDays(weekStart, 7))}>
              <ChevronRight size={20} aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {tab === "entrenos" ? (
            <Segmented<string>
              label="Filtrar por persona"
              value={who}
              onChange={setWho}
              options={[
                { value: "ambos", label: "Ambos" },
                ...adults.map((m) => ({
                  value: m.id,
                  label: (
                    <>
                      <Avatar src={m.src} name={m.display_name} initials={m.initials} ring={m.ring_color} size={26} />
                      {m.display_name}
                    </>
                  ),
                })),
              ]}
            />
          ) : (
            <span />
          )}
          <Button variant="soft" loading={copying} onClick={() => void copyPrevious()} icon={<Copy size={16} aria-hidden="true" />}>
            Copiar semana anterior
          </Button>
        </div>

        {stale ? (
          <ScreenSkeleton rows={2} />
        ) : tab === "entrenos" ? (
          adults.length === 0 ? (
            <p className="tile px-4 py-5 text-sm text-ink-2">Aún no hay adultos en la familia. Agrégalos en Ajustes.</p>
          ) : (
            shown.map((m) => {
              const mine = data.workouts.filter((w) => w.member_id === m.id);
              const done = mine.filter((w) => w.is_completed).length;
              const streak = weeklyStreak(data.history, m.id, thisWeek);
              return (
                <Card key={m.id} className="md:!p-[22px]">
                  <div className="mb-4 flex items-center gap-3.5 md:gap-4">
                    <Avatar src={m.src} name={m.display_name} initials={m.initials} ring={m.ring_color} size={64} ringWidth={3} glow />
                    <div className="min-w-0 flex-1">
                      <h2 className="title truncate text-[21px]">{m.display_name}</h2>
                      <p className="text-[13px] text-ink-2">
                        {mine.length === 0 ? "Sin entrenos esta semana" : done === mine.length ? "Semana completa" : `Le ${mine.length - done === 1 ? "falta" : "faltan"} ${mine.length - done} esta semana`}
                      </p>
                      <Pill tone={streak > 0 ? "warn" : "neutral"} className="mt-1.5">
                        <Flame size={14} aria-hidden="true" />
                        {streak > 0 ? `Racha: ${streak} ${streak === 1 ? "semana" : "semanas"}` : "Sin racha todavía"}
                      </Pill>
                    </div>
                    <Ring value={mine.length ? (done / mine.length) * 100 : 0} size={78} stroke={9} from={m.role === "admin" ? "#60A5FA" : "#FF8A93"} to={m.role === "admin" ? "#1D4ED8" : "#E63946"} label={`Entrenos de ${m.display_name}`}>
                      <span className="num text-[19px] text-ink">
                        {done}/{mine.length}
                      </span>
                    </Ring>
                  </div>
                  <div className="grid gap-2 md:grid-cols-4 md:gap-2.5 lg:grid-cols-7">
                    {days.map((iso, i) => {
                      const w = mine.find((x) => x.day_of_week === i + 1) ?? null;
                      const isToday = iso === todayIso;
                      return (
                        <div
                          key={iso}
                          className={cn(
                            "tile flex min-h-[64px] items-stretch gap-2 p-2.5 md:min-h-[132px] md:flex-col",
                            w?.is_completed && "!border-[rgba(34,197,94,.3)] !bg-ok-soft",
                            !w?.is_completed && isToday && "!border-[rgba(59,130,246,.35)] !bg-blue-soft",
                          )}
                        >
                          <span className={cn("w-[3.4rem] shrink-0 text-[12px] font-bold md:w-auto", isToday ? "text-blue-text" : "text-ink-3")}>
                            {isToday ? "Hoy" : DAY_SHORT[i]} {Number(iso.slice(8))}
                          </span>
                          <button
                            type="button"
                            onClick={() => setWorkoutModal({ open: true, memberId: m.id, day: i + 1, workout: w })}
                            aria-label={w ? `Editar entreno del ${DAY_LONG[i]} de ${m.display_name}` : `Agregar entreno el ${DAY_LONG[i]} para ${m.display_name}`}
                            className="press min-w-0 flex-1 rounded-xl border-0 bg-transparent p-0 text-left text-ink"
                          >
                            {w ? (
                              <>
                                <span className="block text-[13.5px] leading-tight font-bold break-words">{w.workout_type}</span>
                                {w.duration_minutes ? <span className="block text-[12px] text-ink-2">{w.duration_minutes} min</span> : null}
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-3">
                                <Plus size={14} aria-hidden="true" /> Descanso
                              </span>
                            )}
                          </button>
                          {w ? (
                            <button
                              type="button"
                              onClick={() => void toggleDone(w)}
                              aria-pressed={w.is_completed}
                              aria-label={`${w.is_completed ? "Desmarcar" : "Marcar como hecho"}: ${w.workout_type}`}
                              className={cn(
                                "press inline-flex size-11 shrink-0 items-center justify-center self-center rounded-full border-2 text-white md:self-start",
                                w.is_completed ? "border-transparent bg-[linear-gradient(135deg,#34D399,#16A34A)]" : "border-line bg-solid",
                              )}
                            >
                              {w.is_completed ? <Check size={17} strokeWidth={3.4} aria-hidden="true" /> : null}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })
          )
        ) : (
          <Card className="md:!p-[22px]">
            <CardHeader icon={<Utensils size={20} aria-hidden="true" />} tone="red" title={`Menú del ${DAY_LONG[mealDay - 1]}`} subtitle="El mismo plan para toda la familia" />
            <div className="noscroll mb-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Día de la semana">
              {days.map((iso, i) => (
                <Button
                  key={iso}
                  variant={mealDay === i + 1 ? "blue" : "soft"}
                  aria-pressed={mealDay === i + 1}
                  onClick={() => setMealDay(i + 1)}
                  className="min-w-[4.2rem] flex-1 !px-3 !shadow-none"
                >
                  {iso === todayIso ? "Hoy" : DAY_SHORT[i]}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {MEAL_TYPES.map((type) => {
                const meal = data.meals.find((x) => x.day_of_week === mealDay && x.meal_type === type) ?? null;
                const { icon: Icon, tone } = MEAL_ICON[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMealModal({ open: true, day: mealDay, type, meal })}
                    aria-label={meal ? `Editar ${MEAL_LABEL[type].toLowerCase()}: ${meal.title}` : `Agregar ${MEAL_LABEL[type].toLowerCase()}`}
                    className="press tile flex min-h-[142px] flex-col p-4 text-left text-ink"
                  >
                    <IconBubble tone={tone} size={44}>
                      <Icon size={20} aria-hidden="true" />
                    </IconBubble>
                    <span className="mt-3 text-[12.5px] font-semibold text-ink-3">{MEAL_LABEL[type]}</span>
                    {meal ? (
                      <>
                        <span className="title mt-0.5 text-[15px] leading-snug break-words">{meal.title}</span>
                        {meal.ingredients.length ? <span className="mt-1.5 line-clamp-2 text-[12px] text-ink-2">{meal.ingredients.join(", ")}</span> : null}
                      </>
                    ) : (
                      <span className="mt-1 inline-flex items-center gap-1 text-[13.5px] font-semibold text-ink-3">
                        <Plus size={15} aria-hidden="true" /> Agregar
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p className="min-w-[200px] flex-1 text-[13.5px] text-ink-2">
                {!missing
                  ? ""
                  : data.meals.every((m) => m.ingredients.length === 0)
                    ? "Agrega ingredientes a las comidas para saber qué falta."
                    : missing.add.length === 0
                      ? "Con lo que hay en casa y en la lista, la semana está cubierta."
                      : `Falta para la semana: ${missing.add.map((a) => a.name.toLowerCase()).slice(0, 6).join(", ")}${missing.add.length > 6 ? ` y ${missing.add.length - 6} más` : ""}.`}
              </p>
              <Button variant="red" size="lg" onClick={() => setMissingOpen(true)} icon={<ShoppingCart size={18} aria-hidden="true" />} disabled={!missing || data.meals.every((m) => m.ingredients.length === 0)}>
                Pasar faltantes a Mercado
              </Button>
            </div>
          </Card>
        )}
      </div>

      <WorkoutModal
        open={workoutModal.open}
        onClose={() => setWorkoutModal((s) => ({ ...s, open: false }))}
        sb={sb}
        memberId={workoutModal.memberId}
        memberName={wk?.display_name ?? ""}
        weekStart={weekStart}
        day={workoutModal.day}
        workout={workoutModal.workout}
        onSaved={() => void reload()}
      />
      <MealModal open={mealModal.open} onClose={() => setMealModal((s) => ({ ...s, open: false }))} sb={sb} weekStart={weekStart} day={mealModal.day} mealType={mealModal.type} meal={mealModal.meal} onSaved={() => void reload()} />
      {missing ? <FaltantesModal open={missingOpen} onClose={() => setMissingOpen(false)} sb={sb} plan={missing} onDone={() => void reload()} /> : null}
    </>
  );
}
