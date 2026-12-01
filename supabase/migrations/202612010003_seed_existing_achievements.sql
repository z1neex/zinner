-- Award existing accounts the achievements they already qualify for.
do $$
declare r record;
begin
  for r in select id from public.profiles loop
    perform private.sync_user_achievements(r.id);
  end loop;
end;
$$;