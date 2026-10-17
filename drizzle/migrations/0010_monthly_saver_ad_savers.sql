CREATE TABLE IF NOT EXISTS public.ad_savers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  covers_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, covers_date)
);
GRANT SELECT ON public.ad_savers TO authenticated;
GRANT ALL ON public.ad_savers TO service_role;
ALTER TABLE public.ad_savers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ad savers read" ON public.ad_savers FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.claim_ad_saver(_day date DEFAULT NULL)
RETURNS date LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare tz text := public.user_tz(auth.uid()); today date := (now() at time zone tz)::date; d date := coalesce(_day, today - 1);
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if d >= today or d < today - 7 then raise exception 'Pick a missed day from the last week'; end if;
  if exists (select 1 from public.study_sessions s where s.user_id = auth.uid() and not s.is_active and (s.ended_at at time zone tz)::date = d) then
    raise exception 'You already studied that day — no saver needed'; end if;
  if (select count(*) from public.ad_savers where user_id = auth.uid() and created_at > now() - interval '30 days') >= 4 then
    raise exception 'You can earn up to 4 extra savers a month'; end if;
  insert into public.ad_savers(user_id, covers_date) values (auth.uid(), d) on conflict do nothing;
  return d;
end $$;
GRANT EXECUTE ON FUNCTION public.claim_ad_saver(date) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_stats(_tz text DEFAULT NULL::text)
 RETURNS TABLE(current_streak integer, best_streak integer, total_seconds bigint, today_seconds bigint, week_seconds bigint, month_seconds bigint, study_days integer, saver_ready boolean, saved_days integer)
 LANGUAGE plpgsql STABLE SET search_path TO 'public'
AS $function$
declare tz text := coalesce(nullif(_tz,''), public.user_tz(auth.uid()));
  today date := (now() at time zone tz)::date;
  d date; prev date; run int := 0; since int := 0; best int := 0; saves int := 0; cnt int := 0;
  used text[] := '{}';
begin
  for d in
    select x.day from (
      select distinct (s.ended_at at time zone tz)::date as day from public.study_sessions s
       where s.user_id = auth.uid() and not s.is_active
      union
      select f.covers_date from public.streak_freezes f where f.user_id = auth.uid() and f.covers_date is not null
      union
      select a.covers_date from public.ad_savers a where a.user_id = auth.uid()
    ) x where x.day is not null order by x.day
  loop
    cnt := cnt + 1;
    if prev is null then run := 1; since := 1;
    elsif d = prev + 1 then run := run + 1; since := since + 1;
    elsif d = prev + 2 and since >= 5 and not (to_char(prev + 1,'YYYY-MM') = any(used)) then
      run := run + 1; since := 1; saves := saves + 1; used := used || to_char(prev + 1,'YYYY-MM');
    else run := 1; since := 1; end if;
    best := greatest(best, run);
    prev := d;
  end loop;
  current_streak := case when prev is null then 0
    when prev >= today - 1 then run
    when prev = today - 2 and since >= 5 and not (to_char(today - 1,'YYYY-MM') = any(used)) then run else 0 end;
  best_streak := best;
  saver_ready := current_streak > 0 and since >= 5 and not (to_char(today,'YYYY-MM') = any(used));
  saved_days := saves;
  study_days := cnt;
  select coalesce(sum(s.seconds),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date = today),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date > today - 7),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date > today - 30),0)
    into total_seconds, today_seconds, week_seconds, month_seconds
    from public.study_sessions s where s.user_id = auth.uid() and not s.is_active;
  return next;
end $function$;