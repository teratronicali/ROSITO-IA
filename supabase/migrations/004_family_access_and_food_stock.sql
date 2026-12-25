-- Acceso familiar: primera cuenta confirmada = admin; las siguientes solo si su correo fue autorizado.
alter table public.family_members add column access_email text;
comment on column public.family_members.access_email is 'Correo autorizado por el admin para vincular una cuenta a este integrante.';
create unique index family_members_access_email_key on public.family_members (lower(access_email)) where access_email is not null;

create or replace function private.is_household_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.family_members
    where auth_user_id = (select auth.uid()) and is_active and role = 'admin');
$$;
revoke execute on function private.is_household_admin() from public, anon;
grant execute on function private.is_household_admin() to authenticated;

create or replace function private.claim_family_member()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;
  perform pg_advisory_xact_lock(hashtext('rosito_claim_family_member'));

  select id into v_id from public.family_members where auth_user_id = v_uid and is_active;
  if found then return v_id; end if;

  select email into v_email from auth.users where id = v_uid and email_confirmed_at is not null;
  if v_email is null then raise exception 'Confirma tu correo antes de entrar'; end if;

  update public.family_members set auth_user_id = v_uid
   where lower(access_email) = lower(v_email) and auth_user_id is null and is_active
  returning id into v_id;
  if v_id is not null then return v_id; end if;

  if not exists (select 1 from public.family_members where auth_user_id is not null) then
    update public.family_members set auth_user_id = v_uid, access_email = v_email
     where id = (select id from public.family_members where role = 'admin' and is_active order by sort_order limit 1)
    returning id into v_id;
    if v_id is not null then return v_id; end if;
  end if;

  raise exception 'Tu correo no está autorizado en este hogar';
end; $$;
revoke execute on function private.claim_family_member() from public, anon;
grant execute on function private.claim_family_member() to authenticated;

create or replace function public.claim_family_member()
returns uuid language sql security invoker set search_path = '' as $$ select private.claim_family_member(); $$;
revoke execute on function public.claim_family_member() from public, anon;
grant execute on function public.claim_family_member() to authenticated;

-- Solo el admin cambia rol, correo de acceso o estado; nadie toca auth_user_id desde la app.
create or replace function public.guard_family_members()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if tg_op = 'INSERT' then
    if new.auth_user_id is not null or not private.is_household_admin() then
      raise exception 'Solo el administrador puede agregar integrantes';
    end if;
    return new;
  end if;
  if new.auth_user_id is distinct from old.auth_user_id then
    raise exception 'La cuenta vinculada no se puede cambiar desde la app';
  end if;
  if (new.role, new.access_email, new.is_active) is distinct from (old.role, old.access_email, old.is_active)
     and not private.is_household_admin() then
    raise exception 'Solo el administrador puede cambiar accesos';
  end if;
  return new;
end; $$;
create trigger family_members_guard before insert or update on public.family_members
for each row execute function public.guard_family_members();
revoke delete on public.family_members from authenticated;

-- Cada comida descuenta media ración diaria del stock; deshacerla la devuelve.
create or replace function public.sync_pet_food_stock()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.pets set food_stock_kg = greatest(0, food_stock_kg - coalesce(daily_consumption_kg, 0) / 2) where id = new.pet_id;
  else
    update public.pets set food_stock_kg = food_stock_kg + coalesce(daily_consumption_kg, 0) / 2 where id = old.pet_id;
  end if;
  return null;
end; $$;
create trigger pet_feedings_food_stock after insert or delete on public.pet_feedings
for each row execute function public.sync_pet_food_stock();

revoke execute on function public.today_bogota() from public, anon;
alter publication supabase_realtime add table public.pets, public.family_members, public.child_profiles, public.recurring_bills;

