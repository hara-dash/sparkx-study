ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS timezone text;
ALTER TABLE public.streak_freezes ADD COLUMN IF NOT EXISTS covers_date date;
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS listing_requested boolean NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "own freezes add" ON public.streak_freezes;
REVOKE INSERT ON public.streak_freezes FROM authenticated;

CREATE OR REPLACE FUNCTION public.user_tz(_user uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select coalesce((select nullif(timezone,'') from public.profiles where id = _user), 'Asia/Kolkata')
$$;

-- Streak rule (mirrored in src/lib/streak.ts): consecutive study days; once a run has 5+ days
-- since the last save, ONE missed day is bridged ("streak saver") and the counter restarts.
CREATE OR REPLACE FUNCTION public.my_stats(_tz text DEFAULT NULL)
RETURNS TABLE(current_streak int, best_streak int, total_seconds bigint, today_seconds bigint,
  week_seconds bigint, month_seconds bigint, study_days int, saver_ready boolean, saved_days int)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
declare tz text := coalesce(nullif(_tz,''), public.user_tz(auth.uid()));
  today date := (now() at time zone tz)::date;
  d date; prev date; run int := 0; since int := 0; best int := 0; saves int := 0; cnt int := 0;
begin
  for d in
    select x.day from (
      select distinct (s.ended_at at time zone tz)::date as day from public.study_sessions s
       where s.user_id = auth.uid() and not s.is_active
      union
      select f.covers_date from public.streak_freezes f where f.user_id = auth.uid() and f.covers_date is not null
    ) x where x.day is not null order by x.day
  loop
    cnt := cnt + 1;
    if prev is null then run := 1; since := 1;
    elsif d = prev + 1 then run := run + 1; since := since + 1;
    elsif d = prev + 2 and since >= 5 then run := run + 1; since := 1; saves := saves + 1;
    else run := 1; since := 1; end if;
    best := greatest(best, run);
    prev := d;
  end loop;
  current_streak := case when prev is null then 0
    when prev >= today - 1 then run
    when prev = today - 2 and since >= 5 then run else 0 end;
  best_streak := best;
  saver_ready := current_streak > 0 and since >= 5;
  saved_days := saves;
  study_days := cnt;
  select coalesce(sum(s.seconds),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date = today),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date > today - 7),0),
    coalesce(sum(s.seconds) filter (where (s.ended_at at time zone tz)::date > today - 30),0)
    into total_seconds, today_seconds, week_seconds, month_seconds
    from public.study_sessions s where s.user_id = auth.uid() and not s.is_active;
  return next;
end $$;

CREATE OR REPLACE FUNCTION public.my_daily_totals(_tz text DEFAULT NULL, _days int DEFAULT 7)
RETURNS TABLE(day date, seconds bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  with t as (select coalesce(nullif(_tz,''), public.user_tz(auth.uid())) as tz),
  g as (select generate_series((now() at time zone t.tz)::date - (least(greatest(_days,1),60) - 1), (now() at time zone t.tz)::date, '1 day')::date as day from t)
  select g.day, coalesce((select sum(s.seconds) from public.study_sessions s, t
     where s.user_id = auth.uid() and not s.is_active and (s.ended_at at time zone t.tz)::date = g.day),0)::bigint
  from g order by g.day
$$;

CREATE OR REPLACE FUNCTION public.study_timeline(_day date, _tz text DEFAULT NULL)
RETURNS TABLE(id uuid, started_at timestamptz, ended_at timestamptz, subject text, seconds int)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  select s.id, s.started_at, s.ended_at, s.subject, s.seconds from public.study_sessions s
   where s.user_id = auth.uid() and not s.is_active
     and (s.ended_at at time zone coalesce(nullif(_tz,''), public.user_tz(auth.uid())))::date = _day
   order by s.started_at
$$;

CREATE OR REPLACE FUNCTION public.use_streak_freeze(_day date DEFAULT NULL)
RETURNS date LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare tz text := public.user_tz(auth.uid()); today date := (now() at time zone tz)::date; d date := coalesce(_day, today - 1);
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if d >= today or d < today - 7 then raise exception 'Pick a missed day from the last week'; end if;
  if exists (select 1 from public.streak_freezes where user_id = auth.uid() and month = to_char(today,'YYYY-MM')) then
    raise exception 'You already used this month''s streak freeze'; end if;
  insert into public.streak_freezes(user_id, month, covers_date) values (auth.uid(), to_char(today,'YYYY-MM'), d);
  return d;
end $$;

CREATE OR REPLACE FUNCTION public.award_badges()
RETURNS SETOF text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare tz text := public.user_tz(auth.uid()); st record; night int; early int;
begin
  if auth.uid() is null then return; end if;
  select * into st from public.my_stats(tz);
  select count(*) filter (where extract(hour from (s.started_at at time zone tz)) < 4),
         count(*) filter (where extract(hour from (s.started_at at time zone tz)) between 4 and 5)
    into night, early from public.study_sessions s where s.user_id = auth.uid() and not s.is_active and s.seconds >= 600;
  return query
  insert into public.user_badges(user_id, badge_id)
  select auth.uid(), b.id from public.badges b where
    (b.id = 'first-hour' and st.total_seconds >= 3600) or
    (b.id = '100-hours' and st.total_seconds >= 360000) or
    (b.id = '7-day-streak' and st.best_streak >= 7) or
    (b.id = '30-day-streak' and st.best_streak >= 30) or
    (b.id = 'perfect-week' and st.best_streak >= 7) or
    (b.id = 'night-owl' and night >= 5) or
    (b.id = 'early-bird' and early >= 5)
  on conflict do nothing
  returning badge_id;
end $$;

CREATE UNIQUE INDEX IF NOT EXISTS user_badges_user_badge_key ON public.user_badges(user_id, badge_id);

CREATE OR REPLACE FUNCTION public.study_calendar(_month text)
RETURNS TABLE(day date, seconds bigint, session_count integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  with m as (select to_date(left(_month, 7) || '-01', 'YYYY-MM-DD') as first, public.user_tz(auth.uid()) as tz)
  select (s.ended_at at time zone m.tz)::date, sum(s.seconds)::bigint, count(*)::int
    from public.study_sessions s, m
   where s.user_id = auth.uid() and not s.is_active
     and (s.ended_at at time zone m.tz)::date >= m.first
     and (s.ended_at at time zone m.tz)::date < (m.first + interval '1 month')::date
   group by 1 order by 1
$$;

CREATE OR REPLACE FUNCTION public.study_day_detail(_day date)
RETURNS TABLE(subject text, seconds bigint, session_count integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select s.subject, sum(s.seconds)::bigint, count(*)::int from public.study_sessions s
   where s.user_id = auth.uid() and not s.is_active
     and (s.ended_at at time zone public.user_tz(auth.uid()))::date = _day
   group by s.subject order by 2 desc
$$;

CREATE OR REPLACE FUNCTION public.log_offline_study_session(_day date, _subject text, _seconds integer, _started_time time without time zone DEFAULT '12:00:00'::time)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _id uuid; _start timestamptz; _secs int; tz text := public.user_tz(auth.uid());
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if _day > (now() at time zone tz)::date then raise exception 'Date cannot be in the future'; end if;
  if _day < (now() at time zone tz)::date - 60 then raise exception 'Only the last 60 days can be added'; end if;
  _secs := greatest(60, least(coalesce(_seconds,0), 43200));
  perform public.ensure_profile();
  _start := (_day + coalesce(_started_time, '12:00'::time)) at time zone tz;
  if _start + make_interval(secs => _secs) > now() + interval '5 minutes' then _start := now() - make_interval(secs => _secs); end if;
  insert into public.study_sessions (user_id, subject, mode, seconds, started_at, ended_at, last_seen_at, is_active)
  values (auth.uid(), left(coalesce(nullif(trim(_subject),''),'Study'),60), 'offline', _secs, _start, _start + make_interval(secs => _secs), _start + make_interval(secs => _secs), false)
  returning id into _id;
  perform public.award_study_rewards(auth.uid(), _secs);
  return _id;
end $$;

-- Owner is added as a member as soon as a circle is created, in the same transaction.
CREATE OR REPLACE FUNCTION public.add_circle_owner_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if NEW.owner_id is not null then
    insert into public.group_members(group_id, user_id) values (NEW.id, NEW.owner_id) on conflict do nothing;
  end if;
  return NEW;
end $$;
DROP TRIGGER IF EXISTS add_circle_owner_member ON public.groups;
CREATE TRIGGER add_circle_owner_member AFTER INSERT ON public.groups FOR EACH ROW EXECUTE FUNCTION public.add_circle_owner_member();

REVOKE ALL ON FUNCTION public.my_stats(text), public.my_daily_totals(text,int), public.study_timeline(date,text),
  public.use_streak_freeze(date), public.award_badges(), public.user_tz(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_stats(text), public.my_daily_totals(text,int), public.study_timeline(date,text),
  public.use_streak_freeze(date), public.award_badges(), public.user_tz(uuid) TO authenticated;