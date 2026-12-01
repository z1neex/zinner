-- Ежедневные награды VORTEX
-- Дата рассчитывается по UTC на сервере, клиент не может выбрать день или сумму.

alter table public.profiles
  add column if not exists login_streak integer not null default 0
    check (login_streak between 0 and 7),
  add column if not exists last_daily_reward_date date;

create or replace function public.claim_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  me uuid := auth.uid();
  p public.profiles;
  utc_today date := (now() at time zone 'UTC')::date;
  next_streak integer;
  reward_amount integer;
begin
  if me is null then
    raise exception 'Нужно войти в аккаунт';
  end if;

  select * into p
  from public.profiles
  where id = me
  for update;

  if p.id is null or p.banned then
    raise exception 'Доступ запрещён';
  end if;

  if p.last_daily_reward_date = utc_today then
    raise exception 'Ежедневная награда уже получена';
  end if;

  if p.last_daily_reward_date = utc_today - 1 then
    next_streak := case when p.login_streak >= 7 then 1 else p.login_streak + 1 end;
  else
    next_streak := 1;
  end if;

  reward_amount := case next_streak
    when 1 then 5
    when 2 then 8
    when 3 then 10
    when 4 then 12
    when 5 then 15
    when 6 then 20
    else 30
  end;

  update public.profiles
  set coins = coins + reward_amount,
      login_streak = next_streak,
      last_daily_reward_date = utc_today
  where id = me;

  return jsonb_build_object(
    'streak', next_streak,
    'reward', reward_amount,
    'claimed_date', utc_today
  );
end;
$function$;

revoke all on function public.claim_daily_reward() from public;
revoke all on function public.claim_daily_reward() from anon;
grant execute on function public.claim_daily_reward() to authenticated;
