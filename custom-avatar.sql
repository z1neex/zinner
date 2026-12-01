-- VORTEX: покупка пользовательской аватарки за 1000 V и одноразовая установка.
alter table public.profiles
  add column if not exists custom_avatar_unlocked boolean not null default false,
  add column if not exists custom_avatar_used boolean not null default false;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vortex-avatars', 'vortex-avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "VORTEX avatar images are public" on storage.objects;
create policy "VORTEX avatar images are public"
on storage.objects for select to public using (bucket_id = 'vortex-avatars');

drop policy if exists "VORTEX users upload their own custom avatar" on storage.objects;
create policy "VORTEX users upload their own custom avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'vortex-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and storage.filename(name) = 'avatar.webp'
  and exists (select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.custom_avatar_unlocked = true and p.custom_avatar_used = false)
);

drop policy if exists "VORTEX users replace their own custom avatar after repurchase" on storage.objects;
create policy "VORTEX users replace their own custom avatar after repurchase"
on storage.objects for update to authenticated
using (
  bucket_id = 'vortex-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and storage.filename(name) = 'avatar.webp'
  and exists (select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.custom_avatar_unlocked = true and p.custom_avatar_used = false)
)
with check (
  bucket_id = 'vortex-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and storage.filename(name) = 'avatar.webp'
  and exists (select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.custom_avatar_unlocked = true and p.custom_avatar_used = false)
);

create or replace function public.buy_custom_avatar()
returns integer language plpgsql security definer set search_path = public
as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Сначала войди в аккаунт'; end if;
  update public.profiles
  set coins = coins - 1000, custom_avatar_unlocked = true, custom_avatar_used = false
  where id = v_user and coins >= 1000
    and (custom_avatar_unlocked = false or custom_avatar_used = true);
  if not found then
    if exists (select 1 from public.profiles where id = v_user and custom_avatar_unlocked and not custom_avatar_used) then
      raise exception 'Покупка уже доступна — зайди в профиль';
    end if;
    raise exception 'Недостаточно V или профиль не найден';
  end if;
  return 1000;
end;
$$;

create or replace function public.activate_custom_avatar(p_path text)
returns boolean language plpgsql security definer set search_path = public, storage
as $$
declare v_user uuid := auth.uid(); v_expected text;
begin
  if v_user is null then raise exception 'Сначала войди в аккаунт'; end if;
  v_expected := v_user::text || '/avatar.webp';
  if p_path is distinct from v_expected then raise exception 'Недопустимый путь аватара'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'vortex-avatars' and name = v_expected) then
    raise exception 'Файл аватара не найден';
  end if;
  update public.profiles set avatar = 'custom:' || v_expected, custom_avatar_used = true
  where id = v_user and custom_avatar_unlocked = true and custom_avatar_used = false;
  if not found then raise exception 'Сначала купи возможность загрузки аватара'; end if;
  return true;
end;
$$;

revoke all on function public.buy_custom_avatar() from public;
grant execute on function public.buy_custom_avatar() to authenticated;
revoke all on function public.activate_custom_avatar(text) from public;
grant execute on function public.activate_custom_avatar(text) to authenticated;
