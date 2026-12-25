-- ¿Quién llama es integrante activo del hogar?
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_household_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.family_members fm
    where fm.auth_user_id = (select auth.uid())
      and fm.is_active
  );
$$;
revoke execute on function private.is_household_member() from public, anon;
grant execute on function private.is_household_member() to authenticated;

-- Pasar un producto del inventario a la lista de mercado (sin duplicar)
create or replace function public.add_inventory_to_shopping(p_inventory_item_id uuid, p_member_id uuid)
returns public.shopping_list_items
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_item public.inventory_items;
  v_row  public.shopping_list_items;
begin
  select * into v_item from public.inventory_items where id = p_inventory_item_id;
  if not found then
    raise exception 'Producto de inventario no encontrado';
  end if;

  insert into public.shopping_list_items (name, category, inventory_item_id, added_by, source)
  values (v_item.name, v_item.category, v_item.id, p_member_id, 'inventory')
  on conflict (inventory_item_id) where inventory_item_id is not null and completed_trip_at is null
  do update set updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

-- Finalizar mercado: lo marcado pasa a "Hay" en inventario y se cierra la compra.
-- Si p_total > 0, crea un gasto de categoría mercado.
create or replace function public.finish_shopping_trip(p_member_id uuid, p_total numeric default null)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.inventory_items i
     set status = 'have', status_changed_at = now(), status_changed_by = p_member_id, updated_at = now()
   where i.id in (
     select s.inventory_item_id from public.shopping_list_items s
      where s.is_checked and s.completed_trip_at is null and s.inventory_item_id is not null
   );

  update public.shopping_list_items
     set completed_trip_at = now(), updated_at = now()
   where is_checked and completed_trip_at is null;
  get diagnostics v_count = row_count;

  if p_total is not null and p_total > 0 then
    insert into public.expenses (description, amount, category, paid_by)
    values ('Mercado', p_total, 'mercado', p_member_id);
  end if;

  return v_count;
end;
$$;

-- Ajustar pañales: delta = -1 (uso) o +units_per_pack (+Paquete)
create or replace function public.adjust_diapers(p_diaper_id uuid, p_delta integer, p_member_id uuid)
returns public.diaper_inventory
language sql
security invoker
set search_path = ''
as $$
  update public.diaper_inventory
     set quantity = greatest(0, quantity + p_delta),
         updated_by = p_member_id,
         updated_at = now()
   where id = p_diaper_id
  returning *;
$$;

-- "Abrí bulto nuevo": suma el peso del bulto al stock
create or replace function public.open_new_food_bag(p_pet_id uuid)
returns public.pets
language sql
security invoker
set search_path = ''
as $$
  update public.pets
     set food_stock_kg = food_stock_kg + food_bag_kg, updated_at = now()
   where id = p_pet_id
  returning *;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'family_members','pets','pet_feedings','household_chores','chore_logs',
    'inventory_items','shopping_list_items','income_entries','recurring_bills',
    'bill_payments','expenses','child_profiles','diaper_inventory',
    'medical_appointments','workout_plans','meal_plans','calendar_events'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_household_member())) with check ((select private.is_household_member()))',
      t || '_household_all', t
    );
  end loop;
end $$;

-- family_members: además, cualquier usuario autenticado puede ver su propia fila
-- (necesario para el primer vínculo antes de ser reconocido como integrante).
create policy family_members_self_read on public.family_members
  for select to authenticated
  using (auth_user_id = (select auth.uid()));

-- Privilegios: RLS decide qué filas se ven, pero el rol necesita permiso sobre la tabla.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.family_members, public.pets, public.pet_feedings, public.household_chores, public.chore_logs,
  public.inventory_items, public.shopping_list_items, public.income_entries, public.recurring_bills,
  public.bill_payments, public.expenses, public.child_profiles, public.diaper_inventory,
  public.medical_appointments, public.workout_plans, public.meal_plans, public.calendar_events
to authenticated;
grant execute on function public.today_bogota() to authenticated;
grant execute on function public.add_inventory_to_shopping(uuid, uuid) to authenticated;
grant execute on function public.finish_shopping_trip(uuid, numeric) to authenticated;
grant execute on function public.adjust_diapers(uuid, integer, uuid) to authenticated;
grant execute on function public.open_new_food_bag(uuid) to authenticated;
revoke execute on function public.add_inventory_to_shopping(uuid, uuid) from public, anon;
revoke execute on function public.finish_shopping_trip(uuid, numeric) from public, anon;
revoke execute on function public.adjust_diapers(uuid, integer, uuid) from public, anon;
revoke execute on function public.open_new_food_bag(uuid) from public, anon;

grant select on public.chore_freshness to authenticated;
grant select on public.calendar_feed to authenticated;
revoke all on public.chore_freshness from anon;
revoke all on public.calendar_feed from anon;

alter publication supabase_realtime add table
  public.pet_feedings,
  public.chore_logs,
  public.household_chores,
  public.inventory_items,
  public.shopping_list_items,
  public.diaper_inventory,
  public.bill_payments,
  public.expenses,
  public.income_entries,
  public.workout_plans,
  public.meal_plans,
  public.calendar_events,
  public.medical_appointments;
