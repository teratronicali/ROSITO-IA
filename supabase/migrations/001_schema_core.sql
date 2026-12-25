-- ============================================================
-- ROSITO-IA · Esquema inicial
-- Proyecto Supabase: biwjokxfrhcneqdbjlgi
-- ============================================================

create extension if not exists pgcrypto with schema extensions; -- gen_random_uuid() ya viene en Postgres 13+

-- ---------- Utilidades ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.today_bogota()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Bogota')::date;
$$;

-- ---------- 1. family_members ----------
create table public.family_members (
  id            uuid primary key default gen_random_uuid(),
  auth_user_id  uuid unique references auth.users (id) on delete set null,
  display_name  text not null,
  role          text not null check (role in ('admin', 'adult', 'child', 'helper')),
  ring_color    text not null default '#1D4ED8' check (ring_color ~ '^#[0-9A-Fa-f]{6}$'),
  avatar_url    text,
  photo_url     text,
  pin_hash      text,
  birth_date    date,
  sort_order    smallint not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.family_members is 'Integrantes del hogar: Jef, Kelly, la niña e interna. auth_user_id vincula a quien inicia sesión.';
comment on column public.family_members.pin_hash is 'Hash bcrypt (crypt) de un PIN opcional de 4 dígitos. Nunca guardar el PIN en texto plano.';
create index family_members_auth_user_id_idx on public.family_members (auth_user_id);

-- ---------- 2. pets ----------
create table public.pets (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  species            text not null default 'perro',
  portion_notes      text,
  avatar_url         text,
  food_stock_kg      numeric(6,2) not null default 0 check (food_stock_kg >= 0),
  food_bag_kg        numeric(6,2) not null default 15 check (food_bag_kg > 0),
  food_low_threshold_kg numeric(6,2) not null default 3 check (food_low_threshold_kg >= 0),
  daily_consumption_kg  numeric(5,3) check (daily_consumption_kg > 0),
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
comment on table public.pets is 'Las 2 perras. El stock de alimento se lleva por perra o compartido (usar la primera fila como stock compartido si comen del mismo bulto).';

-- ---------- 3. pet_feedings ----------
create table public.pet_feedings (
  id          uuid primary key default gen_random_uuid(),
  pet_id      uuid not null references public.pets (id) on delete cascade,
  slot        text not null check (slot in ('morning', 'night')),
  fed_on      date not null default public.today_bogota(),
  fed_at      timestamptz not null default now(),
  fed_by      uuid references public.family_members (id) on delete set null,
  notes       text,
  created_at  timestamptz not null default now(),
  constraint pet_feedings_one_per_slot unique (pet_id, fed_on, slot)
);
comment on table public.pet_feedings is 'Registro de comida de cada perra por día y turno (mañana/noche), con quién le dio y a qué hora.';
create index pet_feedings_pet_id_idx on public.pet_feedings (pet_id);
create index pet_feedings_fed_by_idx on public.pet_feedings (fed_by);
create index pet_feedings_fed_on_idx on public.pet_feedings (fed_on desc);

-- ---------- 4. household_chores ----------
create table public.household_chores (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  icon             text,
  frequency        text not null check (frequency in ('daily', 'weekly', 'biweekly', 'monthly')),
  interval_days    smallint not null check (interval_days > 0),
  last_done_at     timestamptz,
  last_done_by     uuid references public.family_members (id) on delete set null,
  assigned_to      uuid references public.family_members (id) on delete set null,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
comment on table public.household_chores is 'Tareas de aseo y mantenimiento con su frecuencia. last_done_* se mantiene al día desde chore_logs.';
create index household_chores_last_done_by_idx on public.household_chores (last_done_by);
create index household_chores_assigned_to_idx on public.household_chores (assigned_to);

-- ---------- 5. chore_logs ----------
create table public.chore_logs (
  id          uuid primary key default gen_random_uuid(),
  chore_id    uuid not null references public.household_chores (id) on delete cascade,
  done_at     timestamptz not null default now(),
  done_by     uuid references public.family_members (id) on delete set null,
  notes       text,
  created_at  timestamptz not null default now()
);
comment on table public.chore_logs is 'Historial de cada vez que se hizo una tarea de aseo.';
create index chore_logs_chore_done_idx on public.chore_logs (chore_id, done_at desc);
create index chore_logs_done_by_idx on public.chore_logs (done_by);

-- Mantiene last_done_at / last_done_by en household_chores
create or replace function public.sync_chore_last_done()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_chore uuid := coalesce(new.chore_id, old.chore_id);
begin
  update public.household_chores c
     set last_done_at = l.done_at,
         last_done_by = l.done_by,
         updated_at   = now()
    from (
      select done_at, done_by
        from public.chore_logs
       where chore_id = v_chore
       order by done_at desc
       limit 1
    ) l
   where c.id = v_chore;

  if not found then
    update public.household_chores
       set last_done_at = null, last_done_by = null, updated_at = now()
     where id = v_chore;
  end if;
  return null;
end;
$$;

create trigger chore_logs_sync_last_done
after insert or update or delete on public.chore_logs
for each row execute function public.sync_chore_last_done();

-- Vista con semáforo de frescura
create or replace view public.chore_freshness
with (security_invoker = true)
as
select
  c.*,
  case
    when c.last_done_at is null then null
    else floor(extract(epoch from (now() - c.last_done_at)) / 86400)::int
  end as days_since,
  case
    when c.last_done_at is null then 'red'
    when now() - c.last_done_at <= make_interval(days => c.interval_days) * 0.75 then 'green'
    when now() - c.last_done_at <= make_interval(days => c.interval_days) then 'amber'
    else 'red'
  end as freshness
from public.household_chores c
where c.is_active;
comment on view public.chore_freshness is 'Tareas de aseo con días desde la última vez y color del semáforo (green/amber/red).';

-- ---------- 6. inventory_items ----------
create table public.inventory_items (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  category       text not null check (category in ('nevera', 'despensa', 'aseo', 'bebe', 'mascotas', 'otros')),
  status         text not null default 'have' check (status in ('have', 'low', 'out')),
  quantity       numeric(8,2) check (quantity >= 0),
  unit           text,
  status_changed_at timestamptz not null default now(),
  status_changed_by uuid references public.family_members (id) on delete set null,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.inventory_items is 'Inventario del hogar. status: have = Hay, low = Poco, out = Se acabó.';
create unique index inventory_items_name_category_uidx on public.inventory_items (lower(name), category);
create index inventory_items_category_idx on public.inventory_items (category);
create index inventory_items_status_changed_by_idx on public.inventory_items (status_changed_by);
create index inventory_items_needs_idx on public.inventory_items (category) where status in ('low', 'out');

-- ---------- 7. shopping_list_items ----------
create table public.shopping_list_items (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  category           text not null default 'despensa' check (category in ('nevera', 'despensa', 'aseo', 'bebe', 'mascotas', 'otros')),
  quantity           numeric(8,2) not null default 1 check (quantity > 0),
  unit               text,
  is_checked         boolean not null default false,
  checked_at         timestamptz,
  checked_by         uuid references public.family_members (id) on delete set null,
  added_by           uuid references public.family_members (id) on delete set null,
  inventory_item_id  uuid references public.inventory_items (id) on delete set null,
  source             text not null default 'manual' check (source in ('manual', 'inventory', 'diapers', 'pet_food', 'meal_plan')),
  completed_trip_at  timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
comment on table public.shopping_list_items is 'Lista de mercado. completed_trip_at se llena al "Finalizar mercado".';
create index shopping_list_items_checked_by_idx on public.shopping_list_items (checked_by);
create index shopping_list_items_added_by_idx on public.shopping_list_items (added_by);
create index shopping_list_items_inventory_item_id_idx on public.shopping_list_items (inventory_item_id);
-- Evita agregar dos veces el mismo producto de inventario a la lista abierta
create unique index shopping_list_items_open_inventory_uidx
  on public.shopping_list_items (inventory_item_id)
  where inventory_item_id is not null and completed_trip_at is null;

-- ---------- 8. income_entries ----------
create table public.income_entries (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid references public.family_members (id) on delete set null,
  source       text not null,
  amount       numeric(12,2) not null check (amount > 0),
  received_on  date not null default public.today_bogota(),
  period       text not null default 'other' check (period in ('first_half', 'second_half', 'monthly', 'other')),
  notes        text,
  created_by   uuid references public.family_members (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
comment on table public.income_entries is 'Ingresos del hogar (sueldos, quincenas) en COP.';
create index income_entries_member_id_idx on public.income_entries (member_id);
create index income_entries_created_by_idx on public.income_entries (created_by);
create index income_entries_received_on_idx on public.income_entries (received_on desc);

-- ---------- 9. recurring_bills ----------
create table public.recurring_bills (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  category          text not null default 'otros' check (category in ('vivienda', 'administracion', 'servicios', 'credito', 'suscripcion', 'otros')),
  estimated_amount  numeric(12,2) not null check (estimated_amount >= 0),
  due_day           smallint not null check (due_day between 1 and 31),
  icon              text,
  is_active         boolean not null default true,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.recurring_bills is 'Pagos mensuales fijos: cuota del apartamento, administración, servicios.';

-- ---------- 10. bill_payments ----------
create table public.bill_payments (
  id            uuid primary key default gen_random_uuid(),
  bill_id       uuid not null references public.recurring_bills (id) on delete cascade,
  period_month  date not null check (period_month = date_trunc('month', period_month)::date),
  status        text not null default 'pending' check (status in ('pending', 'paid')),
  actual_amount numeric(12,2) check (actual_amount >= 0),
  paid_on       date,
  paid_by       uuid references public.family_members (id) on delete set null,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint bill_payments_one_per_month unique (bill_id, period_month),
  constraint bill_payments_paid_consistency check (status = 'pending' or paid_on is not null)
);
comment on table public.bill_payments is 'Estado de cada pago fijo por mes (period_month = primer día del mes). Compara estimado vs. real.';
create index bill_payments_bill_id_idx on public.bill_payments (bill_id);
create index bill_payments_paid_by_idx on public.bill_payments (paid_by);
create index bill_payments_pending_idx on public.bill_payments (period_month) where status = 'pending';

-- ---------- 11. expenses ----------
create table public.expenses (
  id            uuid primary key default gen_random_uuid(),
  description   text not null,
  amount        numeric(12,2) not null check (amount > 0),
  category      text not null default 'otros' check (category in ('mercado', 'hogar', 'nina', 'mascotas', 'salud', 'transporte', 'entretenimiento', 'regalos', 'compras_extra', 'otros')),
  spent_on      date not null default public.today_bogota(),
  paid_by       uuid references public.family_members (id) on delete set null,
  is_extra      boolean not null default false,
  bill_payment_id uuid references public.bill_payments (id) on delete set null,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.expenses is 'Gastos diarios y compras extras en COP. "Finalizar mercado" puede crear un gasto category = mercado.';
create index expenses_paid_by_idx on public.expenses (paid_by);
create index expenses_bill_payment_id_idx on public.expenses (bill_payment_id);
create index expenses_spent_on_idx on public.expenses (spent_on desc);
create index expenses_category_spent_on_idx on public.expenses (category, spent_on desc);

-- ---------- 12. child_profiles ----------
create table public.child_profiles (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid unique references public.family_members (id) on delete set null,
  name           text not null,
  birth_date     date,
  diaper_size    text,
  pediatrician   text,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.child_profiles is 'Perfil de la niña: talla de pañal, pediatra y notas rápidas.';

-- ---------- 13. diaper_inventory ----------
create table public.diaper_inventory (
  id               uuid primary key default gen_random_uuid(),
  child_id         uuid not null references public.child_profiles (id) on delete cascade,
  size             text not null,
  quantity         integer not null default 0 check (quantity >= 0),
  units_per_pack   integer not null default 30 check (units_per_pack > 0),
  low_threshold    integer not null default 10 check (low_threshold >= 0),
  updated_by       uuid references public.family_members (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint diaper_inventory_one_per_size unique (child_id, size)
);
comment on table public.diaper_inventory is 'Stock de pañales por talla. -1 resta una unidad; +Paquete suma units_per_pack.';
create index diaper_inventory_child_id_idx on public.diaper_inventory (child_id);
create index diaper_inventory_updated_by_idx on public.diaper_inventory (updated_by);

-- ---------- 14. medical_appointments ----------
create table public.medical_appointments (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid references public.family_members (id) on delete cascade,
  pet_id         uuid references public.pets (id) on delete cascade,
  kind           text not null default 'consulta' check (kind in ('consulta', 'control', 'vacuna', 'odontologia', 'veterinaria', 'otro')),
  title          text not null,
  scheduled_at   timestamptz not null,
  location       text,
  doctor         text,
  status         text not null default 'scheduled' check (status in ('scheduled', 'done', 'cancelled')),
  reminder_days_before smallint not null default 1 check (reminder_days_before >= 0),
  notes          text,
  created_by     uuid references public.family_members (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint medical_appointments_subject check (member_id is not null or pet_id is not null)
);
comment on table public.medical_appointments is 'Citas médicas, controles y vacunas de la familia (principalmente la niña) y de las perras.';
create index medical_appointments_member_id_idx on public.medical_appointments (member_id);
create index medical_appointments_pet_id_idx on public.medical_appointments (pet_id);
create index medical_appointments_created_by_idx on public.medical_appointments (created_by);
create index medical_appointments_scheduled_idx on public.medical_appointments (scheduled_at) where status = 'scheduled';

-- ---------- 15. workout_plans ----------
create table public.workout_plans (
  id                uuid primary key default gen_random_uuid(),
  member_id         uuid not null references public.family_members (id) on delete cascade,
  week_start        date not null check (extract(isodow from week_start) = 1),
  day_of_week       smallint not null check (day_of_week between 1 and 7),
  workout_type      text not null,
  duration_minutes  smallint check (duration_minutes > 0),
  details           text,
  is_completed      boolean not null default false,
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint workout_plans_one_per_day unique (member_id, week_start, day_of_week)
);
comment on table public.workout_plans is 'Planeador semanal de entrenos físicos. week_start = lunes; day_of_week 1 = lunes ... 7 = domingo.';
create index workout_plans_member_week_idx on public.workout_plans (member_id, week_start);

-- ---------- 16. meal_plans ----------
create table public.meal_plans (
  id            uuid primary key default gen_random_uuid(),
  week_start    date not null check (extract(isodow from week_start) = 1),
  day_of_week   smallint not null check (day_of_week between 1 and 7),
  meal_type     text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  title         text not null,
  ingredients   text[] not null default '{}',
  notes         text,
  created_by    uuid references public.family_members (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint meal_plans_one_per_slot unique (week_start, day_of_week, meal_type)
);
comment on table public.meal_plans is 'Plan de alimentación semanal familiar: desayuno, almuerzo, cena y snacks.';
create index meal_plans_created_by_idx on public.meal_plans (created_by);

-- ---------- 17. calendar_events ----------
create table public.calendar_events (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  event_type     text not null default 'event' check (event_type in ('birthday', 'appointment', 'payment', 'event')),
  event_date     date not null,
  event_time     time,
  is_recurring_yearly boolean not null default false,
  member_id      uuid references public.family_members (id) on delete set null,
  gift_idea      text,
  reminder_days_before smallint not null default 3 check (reminder_days_before >= 0),
  notes          text,
  created_by     uuid references public.family_members (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.calendar_events is 'Cumpleaños (rojo), citas (azul), pagos (ámbar) y eventos. Las citas y pagos también se leen de medical_appointments y recurring_bills en la vista calendar_feed.';
create index calendar_events_member_id_idx on public.calendar_events (member_id);
create index calendar_events_created_by_idx on public.calendar_events (created_by);
create index calendar_events_event_date_idx on public.calendar_events (event_date);

-- Vista unificada del calendario
create or replace view public.calendar_feed
with (security_invoker = true)
as
select e.id, e.title, e.event_type, e.event_date, e.event_time, e.member_id, e.is_recurring_yearly
  from public.calendar_events e
union all
select a.id, a.title, 'appointment',
       (a.scheduled_at at time zone 'America/Bogota')::date,
       (a.scheduled_at at time zone 'America/Bogota')::time,
       a.member_id, false
  from public.medical_appointments a
 where a.status = 'scheduled'
union all
select b.id, b.name, 'payment',
       make_date(
         extract(year from public.today_bogota())::int,
         extract(month from public.today_bogota())::int,
         least(b.due_day, extract(day from (date_trunc('month', public.today_bogota()) + interval '1 month - 1 day'))::int)
       ),
       null::time, null::uuid, true
  from public.recurring_bills b
 where b.is_active;
comment on view public.calendar_feed is 'Eventos + citas programadas + vencimientos de pagos fijos del mes actual, para el calendario.';

-- ---------- Triggers updated_at ----------
do $$
declare t text;
begin
  foreach t in array array[
    'family_members','pets','household_chores','inventory_items','shopping_list_items',
    'income_entries','recurring_bills','bill_payments','expenses','child_profiles',
    'diaper_inventory','medical_appointments','workout_plans','meal_plans','calendar_events'
  ]
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;
end $$;
