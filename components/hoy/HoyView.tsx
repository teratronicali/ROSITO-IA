"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BellRing, Baby, Check, Dumbbell, CalendarDays, Moon, PawPrint, Package, Plus, Receipt, ShoppingCart, Sparkles, Sunrise, Wallet, CreditCard, Cake, Stethoscope, Star, Egg, Soup, Utensils, Cookie } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, HeroCard, IconBubble } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { Ring } from "@/components/ui/Ring";
import { Bar, FOOD_LOW_GRADIENT, FOOD_OK_GRADIENT } from "@/components/ui/Bar";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Avatar } from "@/components/avatars/Avatar";
import { MemberAvatar } from "@/components/avatars/MemberAvatar";
import { DogCard, WeekStrip } from "@/components/perras/parts";
import { ChoreRow } from "@/components/aseo/ChoreCard";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useQuickAdd } from "@/components/providers/QuickAddProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import type { Sb } from "@/lib/supabase/types";
import { useNow } from "@/lib/hooks/useNow";
import { useFeedback } from "@/lib/hooks/useFeedback";
import { usePerrasActions } from "@/lib/actions/usePerrasActions";
import { useAseoActions } from "@/lib/actions/useAseoActions";
import { useMercadoActions } from "@/lib/actions/useMercadoActions";
import { useNinaActions } from "@/lib/actions/useNinaActions";
import { fetchHoy, HOY_TABLES, type HoyData } from "@/lib/data/hoy";
import { computeFinance, currentQuincena } from "@/lib/finance";
import { buildUpcoming, type UpcomingKind } from "@/lib/upcoming";
import { dayProgress } from "@/lib/hoy";
import { choreStatus } from "@/lib/freshness";
import { currentSlot, findFeeding, foodSummary } from "@/lib/perras";
import { petAvatarSrc } from "@/lib/avatars";
import { PET_RINGS } from "@/components/avatars/PetAvatar";
import { addDays, today } from "@/lib/dates";
import { formatCOP, formatDateShort, formatNumber, formatRelativeDays } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Feeding, Meal, Workout } from "@/lib/data/types";

const MEAL_ORDER: Record<string, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };
const MEAL_ICON = { breakfast: Egg, lunch: Soup, dinner: Utensils, snack: Cookie } as const;
const KIND_STYLE: Record<UpcomingKind, { box: string; icon: typeof Cake }> = {
  birthday: { box: "bg-red-soft text-red-text", icon: Cake },
  appointment: { box: "bg-blue-soft text-blue-text", icon: Stethoscope },
  payment: { box: "bg-warn-soft text-warn", icon: CreditCard },
  event: { box: "bg-sky-soft text-sky-text", icon: Star },
};

export function HoyView({ initial, initialError, nowIso }: { initial: HoyData | null; initialError: string | null; nowIso: string }) {
  const { data, setData, error, loading, reload, sb } = useLiveData(initial, fetchHoy, HOY_TABLES, initialError);
  const now = useNow(nowIso);

  if (!data) {
    return (
      <>
        <PageHeader title="Hoy" subtitle="El pulso del día en casa" />
        {loading && !error ? <ScreenSkeleton rows={4} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }
  return <HoyBody data={data} setData={setData} reload={reload} sb={sb} now={now} />;
}

function HoyBody({
  data,
  setData,
  reload,
  sb,
  now,
}: {
  data: HoyData;
  setData: (u: (d: HoyData) => HoyData) => void;
  reload: () => Promise<HoyData | null>;
  sb: Sb;
  now: Date;
}) {
  const router = useRouter();
  const { active, everyone, getMember } = useActiveMember();
  const { run } = useQuickAdd();
  const { ok, fail, info } = useFeedback();
  const day = today(now);

  // Cada módulo trabaja sobre su "porción" de los datos de Hoy.
  const upPerras = useCallback((fn: (d: HoyData["perras"]) => HoyData["perras"]) => setData((d) => ({ ...d, perras: fn(d.perras) })), [setData]);
  const upAseo = useCallback((fn: (d: HoyData["aseo"]) => HoyData["aseo"]) => setData((d) => ({ ...d, aseo: fn(d.aseo) })), [setData]);
  const upMercado = useCallback((fn: (d: HoyData["mercado"]) => HoyData["mercado"]) => setData((d) => ({ ...d, mercado: fn(d.mercado) })), [setData]);
  const upNina = useCallback((fn: (d: HoyData["nina"]) => HoyData["nina"]) => setData((d) => ({ ...d, nina: fn(d.nina) })), [setData]);

  const perras = usePerrasActions({ sb, data: data.perras, update: upPerras, reload: async () => (await reload())?.perras ?? null });
  const aseo = useAseoActions({ sb, update: upAseo, reload });
  const mercado = useMercadoActions({ sb, update: upMercado, reload: async () => (await reload())?.mercado ?? null, shopping: data.mercado.shopping });
  const nina = useNinaActions({ sb, update: upNina, reload: async () => (await reload())?.nina ?? null });

  const { pets, feedings } = data.perras;
  const chores = data.aseo.chores;
  const progress = useMemo(() => dayProgress({ pets, feedings, chores, workouts: data.workouts, now }), [pets, feedings, chores, data.workouts, now]);

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(now));
  const greet = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const slot = currentSlot(now);
  const slotDone = pets.length > 0 && pets.every((p) => findFeeding(feedings, p.id, day, slot));
  const nightDone = pets.length > 0 && pets.every((p) => findFeeding(feedings, p.id, day, "night"));

  const low = data.mercado.inventory.filter((i) => i.status !== "have");
  const shopping = data.mercado.shopping;

  // ---- Quincena (función pura compartida con Finanzas) ----
  const fin = useMemo(() => computeFinance({ range: currentQuincena(day), ...data.fin }), [data.fin, day]);
  const finRange = `${formatDateShort(fin.range.start)} al ${formatDateShort(fin.range.end)}`;

  // ---- Perritas ----
  const food = foodSummary(pets);
  const unfedSlot = (s: "morning" | "night") => pets.some((p) => !findFeeding(feedings, p.id, day, s));
  const openRemove = (f: Feeding) => {
    const pet = pets.find((p) => p.id === f.pet_id);
    void perras.removeFeeding(f, pet?.name ?? "la perrita");
  };

  // ---- Aseo: las 3 más urgentes ----
  const urgent = useMemo(
    () =>
      chores
        .map((c) => ({ c, s: choreStatus(c, now) }))
        .sort((a, b) => b.s.pct - a.s.pct || a.c.name.localeCompare(b.c.name, "es"))
        .slice(0, 3),
    [chores, now],
  );

  // ---- Entrenos y menú ----
  const meals = [...data.meals].sort((a, b) => (MEAL_ORDER[a.meal_type] ?? 9) - (MEAL_ORDER[b.meal_type] ?? 9));
  const toggleWorkout = async (w: Workout) => {
    const is_completed = !w.is_completed;
    const patch = { is_completed, completed_at: is_completed ? new Date().toISOString() : null };
    setData((d) => ({ ...d, workouts: d.workouts.map((x) => (x.id === w.id ? { ...x, ...patch } : x)) }));
    const res = await sb.from("workout_plans").update(patch).eq("id", w.id);
    if (res.error) {
      fail(res.error);
      await reload();
      return;
    }
    const who = getMember(w.member_id)?.display_name ?? "Entreno";
    ok(is_completed ? `${who}: entreno hecho` : `${who}: entreno pendiente`, async () => {
      const back = { is_completed: w.is_completed, completed_at: w.completed_at };
      setData((d) => ({ ...d, workouts: d.workouts.map((x) => (x.id === w.id ? { ...x, ...back } : x)) }));
      const r = await sb.from("workout_plans").update(back).eq("id", w.id);
      if (r.error) fail(r.error);
      await reload();
    });
  };

  // ---- Lo que viene ----
  const upcoming = useMemo(
    () =>
      buildUpcoming({
        events: data.events,
        appointments: data.appointments,
        bills: data.fin.bills,
        payments: data.fin.payments,
        today: day,
        formatMoney: formatCOP,
        memberName: (id) => getMember(id)?.display_name ?? null,
        petName: (id) => pets.find((p) => p.id === id)?.name ?? null,
        members: everyone,
      }).slice(0, 5),
    [data.events, data.appointments, data.fin.bills, data.fin.payments, day, getMember, pets, everyone],
  );

  const child = everyone.find((m) => m.role === "child");
  const pendText = progress.pending === 0 ? "Todo al día en casa" : progress.pending === 1 ? "Falta 1 cosa hoy" : `Faltan ${progress.pending} cosas hoy`;
  const subtitle = [
    pets.length ? (nightDone ? "Las perritas ya cenaron." : "Las perritas todavía no cenan.") : null,
    low.length ? `${low.length} ${low.length === 1 ? "producto está" : "productos están"} por acabarse.` : "La despensa está completa.",
  ]
    .filter(Boolean)
    .join(" ");

  const diaper = data.nina.diaper;
  const accesses: { key: string; label: string; icon: typeof PawPrint; onClick?: () => void; href?: string }[] = [
    {
      key: "comida",
      label: pets.length === 0 ? "Dar comida" : slotDone ? (slot === "morning" ? "Ya desayunaron" : "Ya cenaron") : slot === "morning" ? "Dar el desayuno" : "Dar la cena",
      icon: slot === "morning" ? Sunrise : Moon,
      onClick: () => {
        if (pets.length === 0) return router.push("/perras");
        if (slotDone) return info("Ya está registrado. Puedes verlo en Perras.");
        void perras.feed(pets.map((p) => p.id), slot);
      },
    },
    { key: "mercado", label: "Al mercado", icon: ShoppingCart, href: "/mercado?tab=lista" },
    { key: "gasto", label: "Registrar gasto", icon: Receipt, onClick: () => run("gasto") },
    {
      key: "panal",
      label: "Usar pañal",
      icon: Baby,
      onClick: () => (diaper ? void nina.adjustDiapers(diaper, -1) : router.push("/nina")),
    },
  ];

  return (
    <>
      <PageHeader title="Hoy" subtitle="El pulso del día en casa" />
      <div className="grid gap-3.5 md:grid-cols-2 md:gap-[18px] lg:grid-cols-12">
        {/* ---------- Hero ---------- */}
        <HeroCard className="relative flex flex-col justify-between gap-5 overflow-hidden !p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_28px_60px_-26px_rgba(29,78,216,.75)] md:col-span-2 md:!p-[26px] lg:col-span-8">
          <div className="flex items-center gap-[18px]">
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/12 px-3 py-1.5 text-[12.5px] font-semibold">
                <span className={cn("anim-live size-2 rounded-full", progress.pending ? "bg-[#FBBF24]" : "bg-[#4ADE80]")} aria-hidden="true" />
                {pendText}
              </div>
              <h2 className="title mt-4 mb-2 text-[27px] leading-[1.1] tracking-[-.03em] md:text-[34px]">{greet}, familia</h2>
              <p className="max-w-[400px] text-[14.5px] leading-[1.45] text-white/85">{subtitle}</p>
            </div>
            {([["md:hidden", 92, 9, "text-[22px]"], ["hidden md:block", 122, 11, "text-[29px]"]] as const).map(([cls, size, stroke, txt]) => (
              <div key={size} className={cls}>
                <Ring value={progress.pct} size={size} stroke={stroke} from="#FFFFFF" to="#93C5FD" track="rgba(255,255,255,.16)" label="Progreso del día">
                  <span className={`num ${txt}`}>{progress.pct}%</span>
                  <span className="text-[11px] font-semibold text-white/80">del día</span>
                </Ring>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 items-center gap-[9px] md:flex md:flex-wrap">
            {accesses.map((a, i) => {
              const cls = cn(
                "press flex min-h-[52px] items-center gap-2 [&_svg]:shrink-0 rounded-2xl border border-white/20 px-[15px] text-[13.5px] font-bold whitespace-nowrap text-white no-underline",
                i === 0 ? "border-transparent bg-[image:var(--brand-red-gradient)] shadow-[0_12px_24px_-10px_rgba(230,57,70,.8)]" : "bg-white/13",
              );
              const inner = (
                <>
                  <a.icon size={18} aria-hidden="true" />
                  {a.label}
                </>
              );
              return a.href ? (
                <Link key={a.key} href={a.href} className={cls}>
                  {inner}
                </Link>
              ) : (
                <button key={a.key} type="button" onClick={a.onClick} className={cls}>
                  {inner}
                </button>
              );
            })}
            <div className="ml-auto hidden shrink-0 min-[1400px]:flex" aria-hidden="true">
              {child ? <Avatar src={child.src} name={child.display_name} initials={child.initials} ring={child.ring_color} size={42} /> : null}
              {pets.slice(0, 2).map((p, i) => (
                <span key={p.id} className="-ml-2.5 inline-flex">
                  <Avatar src={petAvatarSrc(p, i)} name={p.name} ring={PET_RINGS[i % PET_RINGS.length] as string} size={42} />
                </span>
              ))}
            </div>
          </div>
        </HeroCard>

        {/* ---------- Quincena ---------- */}
        <Card className="flex flex-col lg:col-span-4">
          <CardHeader
            icon={<Wallet size={20} aria-hidden="true" />}
            title="Quincena"
            subtitle={finRange}
            right={
              <Link href="/finanzas" aria-label="Abrir Finanzas" className="press inline-flex size-12 items-center justify-center rounded-full border border-line bg-solid text-ink">
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            }
          />
          <div className="flex flex-1 items-center gap-[18px]">
            <Ring value={fin.freePct ?? 0} size={118} stroke={12} label="Balance libre de la quincena">
              <span className="num text-[25px] text-ink">{fin.freePct === null ? "—" : `${fin.freePct}%`}</span>
              <span className="text-[11px] font-semibold text-ink-3">libre</span>
            </Ring>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-ink-3">Disponible</div>
              <div className="num text-[23px] whitespace-nowrap text-ink">{formatCOP(fin.balance)}</div>
              <div className="mt-1 text-[12.5px] whitespace-nowrap text-ink-2">{fin.income > 0 ? `de ${formatCOP(fin.income)}` : "Sin ingresos registrados"}</div>
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-[7px] flex justify-between text-[12.5px] font-semibold text-ink-2">
              <span>Pagos fijos de la quincena</span>
              <span className="font-bold text-ink">{fin.billsCount === 0 ? "Sin pagos" : `${fin.billsPaidCount} de ${fin.billsCount}`}</span>
            </div>
            <div className="flex gap-[5px]" role="img" aria-label={`${fin.billsPaidCount} de ${fin.billsCount} pagos fijos cubiertos`}>
              {fin.bills.map((b) => (
                <span key={b.bill.id} className={cn("h-2 flex-1 rounded-full transition-colors duration-300", b.paid ? "bg-[image:var(--brand-blue-gradient)]" : "bg-track")} />
              ))}
            </div>
          </div>
        </Card>

        {/* ---------- Perritas ---------- */}
        <Card className="md:col-span-2 lg:col-span-7">
          <CardHeader
            icon={<PawPrint size={20} aria-hidden="true" />}
            tone="red"
            title="Las perritas"
            subtitle={`Toca un turno y queda a nombre de ${active?.display_name ?? "quien actúa"}`}
            right={
              pets.length > 1 ? (
                <Button
                  variant="red"
                  className="hidden md:inline-flex"
                  disabled={!unfedSlot(slot)}
                  onClick={() => void perras.feed(pets.map((p) => p.id), slot)}
                  icon={slot === "morning" ? <Sunrise size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                >
                  {slot === "morning" ? "Desayunaron las dos" : "Cenaron las dos"}
                </Button>
              ) : undefined
            }
          />
          {pets.length === 0 ? (
            <p className="tile px-4 py-5 text-sm text-ink-2">Aún no hay perritas registradas.</p>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {pets.map((p, i) => (
                  <DogCard key={p.id} pet={p} index={i} day={day} feedings={feedings} onFeed={(s) => void perras.feed([p.id], s)} onDone={openRemove} />
                ))}
              </div>
              {pets.length > 1 ? (
                <Button variant="red" size="lg" className="mt-3 w-full md:hidden" disabled={!unfedSlot(slot)} onClick={() => void perras.feed(pets.map((p) => p.id), slot)}>
                  {slot === "morning" ? "Desayunaron las dos" : "Cenaron las dos"}
                </Button>
              ) : null}
              <div className="micro mt-[18px] mb-[9px]">Quién les dio esta semana</div>
              <WeekStrip feedings={feedings} today={day} compact />
              <div className="mt-4 flex items-center gap-3">
                <Package size={18} className="text-ink-3" aria-hidden="true" />
                <div className="flex-1">
                  <Bar pct={food.cap > 0 ? (food.kg / food.cap) * 100 : 0} gradient={food.low ? FOOD_LOW_GRADIENT : FOOD_OK_GRADIENT} height={9} label="Alimento restante" />
                </div>
                <span className="text-[12.5px] font-bold whitespace-nowrap text-ink">
                  {formatNumber(Math.round(food.kg * 10) / 10, 1)} kg{" "}
                  {food.days !== null ? <span className="font-semibold text-ink-3">· unos {food.days} días</span> : null}
                </span>
              </div>
            </>
          )}
        </Card>

        {/* ---------- Aseo ---------- */}
        <Card className="md:col-span-2 lg:col-span-5">
          <CardHeader
            icon={<Sparkles size={20} aria-hidden="true" />}
            tone="sky"
            title="Aseo y frescura"
            subtitle="Verde es fresco, rojo ya toca"
            right={
              <Link href="/aseo" aria-label="Abrir Aseo" className="press inline-flex size-12 items-center justify-center rounded-full border border-line bg-solid text-ink">
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            }
          />
          {urgent.length === 0 ? (
            <p className="tile px-4 py-5 text-sm text-ink-2">Todavía no hay tareas de aseo. Créalas en Aseo.</p>
          ) : (
            <div className="grid gap-[11px]">
              {urgent.map(({ c }) => (
                <ChoreRow key={c.id} chore={c} now={now} onDone={() => void aseo.markDone(c)} />
              ))}
            </div>
          )}
        </Card>

        {/* ---------- Por acabarse ---------- */}
        <Card className="lg:col-span-4">
          <CardHeader icon={<BellRing size={20} aria-hidden="true" />} tone="red" title="Por acabarse" right={low.length ? <Pill tone="red">{low.length}</Pill> : undefined} />
          <div className="grid gap-[9px]">
            {low.length === 0 ? <div className="tile px-4 py-4 text-sm font-bold text-ok">La despensa está completa</div> : null}
            {low.slice(0, 4).map((i) => {
              const inList = shopping.some((s) => s.inventory_item_id === i.id);
              const out = i.status === "out";
              return (
                <div key={i.id} className="tile flex items-center gap-2.5 py-[9px] pr-[9px] pl-[11px]">
                  <IconBubble tone={out ? "red" : "warn"} size={38}>
                    <Package size={19} />
                  </IconBubble>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-bold">{i.name}</div>
                    <div className={cn("text-xs font-semibold", out ? "text-red-text" : "text-warn")}>
                      {out ? "Se acabó" : i.quantity != null ? `Quedan ${formatNumber(Number(i.quantity))}${i.unit ? ` ${i.unit}` : ""}` : "Queda poco"}
                    </div>
                  </div>
                  {inList ? (
                    <span className="anim-pop">
                      <Pill tone="ok">
                        <Check size={13} strokeWidth={3} aria-hidden="true" />
                        En lista
                      </Pill>
                    </span>
                  ) : (
                    <Button variant="red" className="px-3.5" onClick={() => void mercado.addToList(i)} icon={<Plus size={15} strokeWidth={3} aria-hidden="true" />}>
                      Lista
                    </Button>
                  )}
                </div>
              );
            })}
            {low.length > 4 ? (
              <Link href="/mercado" className="press inline-flex min-h-12 items-center justify-center text-[13px] font-bold text-blue-text no-underline">
                Ver los {low.length} en Mercado
              </Link>
            ) : null}
          </div>
        </Card>

        {/* ---------- Entrenos + menú ---------- */}
        <Card className="lg:col-span-4">
          <CardHeader icon={<Dumbbell size={20} aria-hidden="true" />} title="Entrenos de hoy" subtitle={new Intl.DateTimeFormat("es-CO", { weekday: "long", timeZone: "America/Bogota" }).format(now).replace(/^./, (c) => c.toUpperCase())} />
          <div className="grid gap-2.5">
            {data.workouts.length === 0 ? <p className="tile px-4 py-4 text-sm text-ink-2">Sin entreno asignado hoy.</p> : null}
            {data.workouts.map((w) => {
              const m = getMember(w.member_id);
              return (
                <div key={w.id} className="tile flex items-center gap-3 p-[11px]">
                  <MemberAvatar id={w.member_id} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14.5px] font-bold">{w.workout_type}</div>
                    <div className="text-[12.5px] text-ink-2">
                      {m?.display_name ?? "—"}
                      {w.duration_minutes ? ` · ${w.duration_minutes} min` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleWorkout(w)}
                    aria-pressed={w.is_completed}
                    aria-label={`Entreno de ${m?.display_name ?? "integrante"}`}
                    className={cn(
                      "press inline-flex size-12 shrink-0 items-center justify-center rounded-full",
                      w.is_completed ? "border-0 bg-[linear-gradient(135deg,#34D399,#16A34A)] text-white" : "border-2 border-line bg-solid text-ink-3",
                    )}
                  >
                    <Check size={21} strokeWidth={3} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="micro mt-4 mb-2">Menú de hoy</div>
          {meals.length === 0 ? (
            <p className="text-[13.5px] text-ink-3">Sin plan de comidas para hoy.</p>
          ) : (
            meals.map((m: Meal) => {
              const Icon = MEAL_ICON[m.meal_type as keyof typeof MEAL_ICON] ?? Utensils;
              return (
                <div key={m.id} className="flex items-center gap-2.5 px-0.5 py-[5px] text-[13.5px] text-ink-2">
                  <Icon size={17} className="shrink-0 text-ink-3" aria-hidden="true" />
                  {m.title}
                </div>
              );
            })
          )}
        </Card>

        {/* ---------- Lo que viene ---------- */}
        <Card className="lg:col-span-4">
          <CardHeader
            icon={<CalendarDays size={20} aria-hidden="true" />}
            title="Lo que viene"
            right={
              <Link href="/calendario" aria-label="Abrir Calendario" className="press inline-flex size-12 items-center justify-center rounded-full border border-line bg-solid text-ink">
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            }
          />
          {upcoming.length === 0 ? (
            <p className="tile px-4 py-4 text-sm text-ink-2">No hay nada programado en los próximos días.</p>
          ) : (
            <ul className="grid gap-1">
              {upcoming.map((e) => {
                const [dd, mm] = formatDateShort(e.date).split(" ");
                const st = KIND_STYLE[e.kind];
                return (
                  <li key={e.id} className="flex items-center gap-3 py-1.5">
                    <div className={cn("w-[46px] shrink-0 rounded-[14px] py-[5px] text-center", e.overdue ? "bg-red-soft text-red-text" : st.box)}>
                      <div className="num text-[17px] leading-[1.1]">{dd}</div>
                      <div className="text-[11px] font-bold">{mm}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] leading-snug font-bold">{e.title}</div>
                      <div className={cn("text-xs", e.overdue ? "font-semibold text-red-text" : "text-ink-2")}>
                        {e.overdue ? "Vencido" : formatRelativeDays(e.date, addDays(day, 0))} · {e.note}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
