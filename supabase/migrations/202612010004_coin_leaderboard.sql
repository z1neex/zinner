-- VORTEX: show earned V-Coins, not XP, in period leaderboards
create or replace function public.leaderboard_period(p_period text default 'all')
returns table(nick text, avatar text, frame text, badge text, coins integer, xp_total integer, stats jsonb, rank_score bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nick,p.avatar,p.frame,p.badge,p.coins,p.xp_total,p.stats,
    case
      when p_period='today' then coalesce(a.coins,0)
      when p_period='week' then coalesce(a.coins,0)
      else coalesce((p.stats->>'earned')::bigint,0)
    end as rank_score
  from public.profiles p
  left join lateral (
    select sum(ga.coins_awarded)::bigint as coins
    from public.game_activity ga
    where ga.user_id=p.id
      and ((p_period='today' and ga.created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')
        or (p_period='week' and ga.created_at >= date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'))
  ) a on true
  where not p.banned
  order by rank_score desc,p.nick asc
  limit 100;
$$;
