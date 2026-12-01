-- VORTEX: XP, activity, weekly quests, achievements and period leaderboards
alter table public.profiles
  add column if not exists xp_total integer not null default 0
    check (xp_total >= 0);

create table if not exists public.game_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null,
  xp_awarded integer not null default 20 check (xp_awarded >= 0),
  coins_awarded integer not null default 0 check (coins_awarded >= 0),
  created_at timestamptz not null default now()
);
create index if not exists game_activity_user_date_idx
  on public.game_activity(user_id, created_at desc);
alter table public.game_activity enable row level security;
drop policy if exists game_activity_select_own on public.game_activity;
create policy game_activity_select_own on public.game_activity
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.game_activity to authenticated;

create table if not exists public.weekly_quests (
  id text primary key,
  title text not null,
  game text not null default 'any',
  target integer not null check (target > 0),
  reward integer not null check (reward >= 0),
  active boolean not null default true
);
insert into public.weekly_quests(id,title,game,target,reward,active) values
 ('play_15','Сыграй 15 игр за неделю','any',15,100,true),
 ('math_5','Сыграй 5 раз в «Математику»','math',5,60,true),
 ('memory_5','Сыграй 5 раз в «Память»','memory',5,60,true)
on conflict (id) do update set title=excluded.title,game=excluded.game,target=excluded.target,reward=excluded.reward,active=excluded.active;

create table if not exists public.weekly_quest_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id text not null references public.weekly_quests(id) on delete cascade,
  week_start date not null,
  progress integer not null default 0 check (progress >= 0),
  claimed boolean not null default false,
  primary key(user_id,quest_id,week_start)
);
alter table public.weekly_quests enable row level security;
alter table public.weekly_quest_progress enable row level security;
drop policy if exists weekly_quests_read on public.weekly_quests;
create policy weekly_quests_read on public.weekly_quests for select to anon,authenticated using (active);
drop policy if exists weekly_progress_select_own on public.weekly_quest_progress;
create policy weekly_progress_select_own on public.weekly_quest_progress
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.weekly_quests to anon,authenticated;
grant select on public.weekly_quest_progress to authenticated;

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key(user_id,achievement_id)
);
alter table public.user_achievements enable row level security;
drop policy if exists achievements_select_own on public.user_achievements;
create policy achievements_select_own on public.user_achievements
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.user_achievements to authenticated;

create or replace function private.sync_user_achievements(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare p public.profiles; game_count integer;
begin
  select * into p from public.profiles where id=p_user;
  if p.id is null then return; end if;
  select count(*) into game_count from public.games where enabled;
  insert into public.user_achievements(user_id,achievement_id)
  select p.id, a.id
  from (values
    ('first_game', coalesce((p.stats->>'played')::int,0)>=1),
    ('games_10', coalesce((p.stats->>'played')::int,0)>=10),
    ('games_50', coalesce((p.stats->>'played')::int,0)>=50),
    ('games_100', coalesce((p.stats->>'played')::int,0)>=100),
    ('xp_100', p.xp_total>=100),
    ('xp_500', p.xp_total>=500),
    ('xp_1000', p.xp_total>=1000),
    ('xp_2500', p.xp_total>=2500),
    ('earned_100', coalesce((p.stats->>'earned')::int,0)>=100),
    ('earned_500', coalesce((p.stats->>'earned')::int,0)>=500),
    ('earned_1000', coalesce((p.stats->>'earned')::int,0)>=1000),
    ('records_3', (select count(*) from jsonb_object_keys(coalesce(p.stats->'best','{}'::jsonb)))>=3),
    ('all_games', (select count(*) from jsonb_object_keys(coalesce(p.stats->'best','{}'::jsonb)))>=game_count),
    ('collector_8', coalesce(cardinality(p.owned),0)>=8),
    ('collector_15', coalesce(cardinality(p.owned),0)>=15),
    ('streak_3', coalesce(p.login_streak,0)>=3),
    ('streak_7', coalesce(p.login_streak,0)>=7),
    ('first_purchase', coalesce(cardinality(p.owned),0)>4),
    ('first_daily', p.last_daily_reward_date is not null)
  ) as a(id,unlocked)
  where a.unlocked
  on conflict(user_id,achievement_id) do nothing;
end;
$$;
revoke all on function private.sync_user_achievements(uuid) from public,anon,authenticated;

create or replace function public.leaderboard_period(p_period text default 'all')
returns table(nick text, avatar text, frame text, badge text, coins integer, xp_total integer, stats jsonb, rank_score bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nick,p.avatar,p.frame,p.badge,p.coins,p.xp_total,p.stats,
    case
      when p_period='today' then coalesce(a.points,0)
      when p_period='week' then coalesce(a.points,0)
      else p.xp_total::bigint
    end as rank_score
  from public.profiles p
  left join lateral (
    select sum(ga.xp_awarded)::bigint as points
    from public.game_activity ga
    where ga.user_id=p.id
      and ((p_period='today' and ga.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')
        or (p_period='week' and ga.created_at >= date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'))
  ) a on true
  where not p.banned
  order by rank_score desc,p.nick asc
  limit 100;
$$;
revoke all on function public.leaderboard_period(text) from public,anon;
grant execute on function public.leaderboard_period(text) to authenticated;

create or replace function public.claim_weekly_quest(p_quest text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare me uuid:=auth.uid(); q public.weekly_quests; p public.profiles; pr public.weekly_quest_progress;
  wk date:=(date_trunc('week',now() at time zone 'UTC'))::date;
begin
  if me is null then raise exception 'Нужно войти в аккаунт'; end if;
  select * into p from public.profiles where id=me for update;
  if p.id is null or p.banned then raise exception 'Доступ запрещён'; end if;
  select * into q from public.weekly_quests where id=p_quest and active;
  select * into pr from public.weekly_quest_progress
    where user_id=me and quest_id=p_quest and week_start=wk for update;
  if q.id is null or pr.user_id is null or pr.claimed or pr.progress<q.target then
    raise exception 'Задание ещё не выполнено';
  end if;
  update public.weekly_quest_progress set claimed=true
    where user_id=me and quest_id=p_quest and week_start=wk;
  update public.profiles set coins=coins+q.reward where id=me;
  return q.reward;
end;
$$;
revoke all on function public.claim_weekly_quest(text) from public,anon;
grant execute on function public.claim_weekly_quest(text) to authenticated;

create or replace function public.submit_score(g text, score integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare p public.profiles; gm public.games; r int; bst int; wk date:=(date_trunc('week',now() at time zone 'UTC'))::date;
begin
  if g='clicker' then raise exception 'Для кликера используется отдельная проверка'; end if;
  select * into p from public.profiles where id=auth.uid() for update;
  if p.id is null or p.banned then raise exception 'Доступ запрещён'; end if;
  if not private.allow_game_request(p.id) then raise exception 'Слишком много игровых запросов. Подожди минуту'; end if;
  select * into gm from public.games where id=g and enabled;
  if gm.id is null then raise exception 'Игра отключена'; end if;
  score:=greatest(0,least(score,1000));
  r:=least(floor(score*gm.rate)::int,10);
  bst:=coalesce((p.stats->'best'->>g)::int,0);
  update public.profiles
  set coins=coins+r,xp_total=xp_total+20,
      stats=jsonb_set(jsonb_set(jsonb_set(stats,'{played}',to_jsonb(coalesce((stats->>'played')::int,0)+1)),'{earned}',to_jsonb(coalesce((stats->>'earned')::int,0)+r)),array['best',g],to_jsonb(greatest(bst,score)))
  where id=p.id;
  insert into public.game_activity(user_id,game_id,xp_awarded,coins_awarded) values(p.id,g,20,r);
  insert into public.quest_progress(user_id,quest_id,progress)
    select p.id,q.id,1 from public.quests q where q.active and (q.game='any' or q.game=g)
    on conflict(user_id,quest_id,day) do update set progress=public.quest_progress.progress+1;
  insert into public.weekly_quest_progress(user_id,quest_id,week_start,progress)
    select p.id,q.id,wk,1 from public.weekly_quests q where q.active and (q.game='any' or q.game=g)
    on conflict(user_id,quest_id,week_start) do update set progress=public.weekly_quest_progress.progress+1;
  perform private.sync_user_achievements(p.id);
  return r;
end;
$$;

create or replace function public.submit_clicker_result(intervals integer[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare p public.profiles; gm public.games; clicks int; r int; lo int; hi int; bst int;
  wk date:=(date_trunc('week',now() at time zone 'UTC'))::date;
begin
  select * into p from public.profiles where id=auth.uid() for update;
  if p.id is null or p.banned then raise exception 'Доступ запрещён'; end if;
  if not private.allow_game_request(p.id) then raise exception 'Слишком много игровых запросов. Подожди минуту'; end if;
  if p.clicker_banned_until is not null and p.clicker_banned_until>now() then
    raise exception 'Кликер временно заблокирован до %',to_char(p.clicker_banned_until,'DD.MM.YYYY HH24:MI');
  end if;
  if intervals is null or cardinality(intervals)<5 or cardinality(intervals)>500
     or exists(select 1 from unnest(intervals) x where x<20 or x>5000) then
    raise exception 'Некорректные данные кликов';
  end if;
  select min(x),max(x) into lo,hi from unnest(intervals) x;
  clicks:=cardinality(intervals)+1;
  if cardinality(intervals)>=12 and hi-lo<=2 then
    update public.profiles set clicker_banned_until=now()+interval '24 hours' where id=p.id;
    return -1;
  end if;
  select * into gm from public.games where id='clicker' and enabled;
  if gm.id is null then raise exception 'Игра отключена'; end if;
  r:=least(floor(clicks*gm.rate)::int,10);
  bst:=coalesce((p.stats->'best'->>'clicker')::int,0);
  update public.profiles
  set coins=coins+r,xp_total=xp_total+20,
      stats=jsonb_set(jsonb_set(jsonb_set(stats,'{played}',to_jsonb(coalesce((stats->>'played')::int,0)+1)),'{earned}',to_jsonb(coalesce((stats->>'earned')::int,0)+r)),array['best','clicker'],to_jsonb(greatest(bst,clicks)))
  where id=p.id;
  insert into public.game_activity(user_id,game_id,xp_awarded,coins_awarded) values(p.id,'clicker',20,r);
  insert into public.quest_progress(user_id,quest_id,progress)
    select p.id,q.id,1 from public.quests q where q.active and (q.game='any' or q.game='clicker')
    on conflict(user_id,quest_id,day) do update set progress=public.quest_progress.progress+1;
  insert into public.weekly_quest_progress(user_id,quest_id,week_start,progress)
    select p.id,q.id,wk,1 from public.weekly_quests q where q.active and (q.game='any' or q.game='clicker')
    on conflict(user_id,quest_id,week_start) do update set progress=public.weekly_quest_progress.progress+1;
  perform private.sync_user_achievements(p.id);
  return r;
end;
$$;

create or replace function public.buy_item(i text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare it public.items; p public.profiles;
begin
  select * into p from public.profiles where id=auth.uid() for update;
  select * into it from public.items where id=i;
  if p.id is null or p.banned or it.id is null then raise exception 'Ошибка покупки'; end if;
  if i=any(p.owned) then raise exception 'Уже куплено'; end if;
  if p.coins<it.price then raise exception 'Недостаточно V'; end if;
  update public.profiles set coins=coins-it.price,owned=owned||i where id=p.id;
  perform private.sync_user_achievements(p.id);
end;
$$;

create or replace function public.claim_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare me uuid:=auth.uid(); p public.profiles; utc_today date:=(now() at time zone 'UTC')::date;
  next_streak integer; reward_amount integer;
begin
  if me is null then raise exception 'Нужно войти в аккаунт'; end if;
  select * into p from public.profiles where id=me for update;
  if p.id is null or p.banned then raise exception 'Доступ запрещён'; end if;
  if p.last_daily_reward_date=utc_today then raise exception 'Ежедневная награда уже получена'; end if;
  if p.last_daily_reward_date=utc_today-1 then
    next_streak:=case when p.login_streak>=7 then 1 else p.login_streak+1 end;
  else next_streak:=1; end if;
  reward_amount:=case next_streak when 1 then 5 when 2 then 8 when 3 then 10 when 4 then 12 when 5 then 15 when 6 then 20 else 30 end;
  update public.profiles set coins=coins+reward_amount,login_streak=next_streak,last_daily_reward_date=utc_today where id=me;
  perform private.sync_user_achievements(me);
  return jsonb_build_object('streak',next_streak,'reward',reward_amount,'claimed_date',utc_today);
end;
$$;

revoke all on function public.submit_score(text,integer) from public,anon;
grant execute on function public.submit_score(text,integer) to authenticated;
revoke all on function public.submit_clicker_result(integer[]) from public,anon;
grant execute on function public.submit_clicker_result(integer[]) to authenticated;
revoke all on function public.buy_item(text) from public,anon;
grant execute on function public.buy_item(text) to authenticated;
revoke all on function public.claim_daily_reward() from public,anon;
grant execute on function public.claim_daily_reward() to authenticated;
