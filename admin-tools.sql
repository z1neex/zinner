-- VORTEX admin panel: timed bans and balance grants
alter table public.profiles
  add column if not exists ban_until timestamptz,
  add column if not exists ban_reason text;

create schema if not exists private;

create or replace function private.assert_vortex_admin()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin is true
  ) then raise exception 'Нет прав администратора' using errcode = '42501'; end if;
end;
$$;
revoke all on function private.assert_vortex_admin() from public, anon, authenticated;

create or replace function public.admin_list_users()
returns table(id uuid,nick text,coins integer,is_admin boolean,banned boolean,ban_until timestamptz,ban_reason text)
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.assert_vortex_admin();
  return query select p.id,p.nick,p.coins,p.is_admin,p.banned,p.ban_until,p.ban_reason
    from public.profiles p order by lower(p.nick);
end;
$$;

create or replace function public.admin_give_v(p_user_id uuid,p_amount integer)
returns integer language plpgsql security definer set search_path = ''
as $$
declare new_balance integer;
begin
  perform private.assert_vortex_admin();
  if p_amount is null or p_amount < 1 or p_amount > 100000 then raise exception 'Можно выдать от 1 до 100000 V за раз'; end if;
  update public.profiles set coins=coins+p_amount where id=p_user_id returning coins into new_balance;
  if not found then raise exception 'Аккаунт не найден'; end if;
  return new_balance;
end;
$$;

create or replace function public.admin_ban_user(p_user_id uuid,p_minutes integer,p_reason text)
returns void language plpgsql security definer set search_path = ''
as $$
declare target_is_admin boolean;
begin
  perform private.assert_vortex_admin();
  if p_reason is null or length(btrim(p_reason)) < 2 or length(p_reason) > 300 then raise exception 'Укажи причину бана (2–300 символов)'; end if;
  if p_minutes is not null and (p_minutes < 1 or p_minutes > 525600) then raise exception 'Срок должен быть от 1 минуты до 365 дней'; end if;
  select p.is_admin into target_is_admin from public.profiles p where p.id=p_user_id;
  if not found then raise exception 'Аккаунт не найден'; end if;
  if target_is_admin then raise exception 'Нельзя забанить администратора'; end if;
  if p_user_id=auth.uid() then raise exception 'Нельзя забанить самого себя'; end if;
  update public.profiles set banned=true,
    ban_until=case when p_minutes is null then null else now()+make_interval(mins=>p_minutes) end,
    ban_reason=btrim(p_reason) where id=p_user_id;
end;
$$;

create or replace function public.admin_unban_user(p_user_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.assert_vortex_admin();
  update public.profiles set banned=false,ban_until=null,ban_reason=null
    where id=p_user_id and is_admin is not true;
  if not found then raise exception 'Аккаунт не найден или это администратор'; end if;
end;
$$;

create or replace function public.clear_expired_ban()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Требуется вход'; end if;
  update public.profiles set banned=false,ban_until=null,ban_reason=null
    where id=auth.uid() and banned is true and ban_until is not null and ban_until<=now();
end;
$$;

revoke all on function public.admin_list_users() from public,anon;
revoke all on function public.admin_give_v(uuid,integer) from public,anon;
revoke all on function public.admin_ban_user(uuid,integer,text) from public,anon;
revoke all on function public.admin_unban_user(uuid) from public,anon;
revoke all on function public.clear_expired_ban() from public,anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_give_v(uuid,integer) to authenticated;
grant execute on function public.admin_ban_user(uuid,integer,text) to authenticated;
grant execute on function public.admin_unban_user(uuid) to authenticated;
grant execute on function public.clear_expired_ban() to authenticated;

-- Only the exact account named by the owner receives admin privileges.
update public.profiles set is_admin=true where lower(nick)='z1nee';
