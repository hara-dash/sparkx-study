ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'timer';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS flagged boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS muted_until timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS banned boolean NOT NULL DEFAULT false;
ALTER TABLE public.content_reports ADD COLUMN IF NOT EXISTS message_id uuid REFERENCES public.messages(id) ON DELETE CASCADE;
ALTER TABLE public.content_reports ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'open';
GRANT UPDATE ON public.content_reports TO authenticated;
CREATE POLICY "reports admin update" ON public.content_reports FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.validate_session() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
begin
  if new.source not in ('timer','manual','offline') then new.source := 'timer'; end if;
  if new.is_active then return new; end if;
  if new.seconds > 4 * 3600 then
    new.seconds := 4 * 3600;
    new.ended_at := coalesce(new.started_at, new.ended_at - interval '4 hours') + interval '4 hours';
    new.flagged := true;
  end if;
  if exists (select 1 from public.study_sessions s where s.user_id = new.user_id and s.id <> new.id and not s.is_active
      and tstzrange(coalesce(s.started_at, s.ended_at - make_interval(secs => s.seconds)), s.ended_at)
       && tstzrange(coalesce(new.started_at, new.ended_at - make_interval(secs => new.seconds)), new.ended_at)) then
    new.flagged := true;
  end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_validate_session ON public.study_sessions;
CREATE TRIGGER trg_validate_session BEFORE INSERT OR UPDATE ON public.study_sessions
  FOR EACH ROW EXECUTE FUNCTION public.validate_session();

CREATE OR REPLACE FUNCTION public.log_manual_study_session(_day date, _subject text, _seconds integer, _started_time time DEFAULT '12:00')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _id uuid; _start timestamptz; _secs int; tz text := public.user_tz(auth.uid());
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if coalesce(trim(_subject),'') = '' then raise exception 'Pick a subject'; end if;
  if _day > (now() at time zone tz)::date then raise exception 'Date cannot be in the future'; end if;
  if _day < (now() at time zone tz)::date - 60 then raise exception 'Only the last 60 days can be added'; end if;
  if coalesce(_seconds,0) > 10800 then raise exception 'Manual entries can be at most 3 hours'; end if;
  _secs := greatest(60, coalesce(_seconds,0));
  perform public.ensure_profile();
  _start := (_day + coalesce(_started_time,'12:00'::time)) at time zone tz;
  if _start + make_interval(secs => _secs) > now() then _start := now() - make_interval(secs => _secs); end if;
  insert into public.study_sessions (user_id, subject, mode, seconds, started_at, ended_at, last_seen_at, is_active, source)
  values (auth.uid(), left(trim(_subject),60), 'manual', _secs, _start, _start + make_interval(secs => _secs), _start + make_interval(secs => _secs), false, 'manual')
  returning id into _id;
  perform public.award_study_rewards(auth.uid(), _secs);
  return _id;
end $$;

CREATE OR REPLACE FUNCTION public.leaderboard(_period text, _user_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(user_id uuid, seconds bigint, sparks integer, flame integer, spark_days integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  with agg as (
    select s.user_id, sum(s.seconds)::bigint as seconds,
           count(distinct (s.ended_at at time zone public.user_tz(s.user_id))::date)::int as spark_days
      from public.study_sessions s
     where not s.is_active and not s.flagged and s.source = 'timer' and s.ended_at >= public.period_start(_period)
       and (_user_ids is null or s.user_id = any (_user_ids))
     group by s.user_id
  ), days as (
    select distinct s.user_id, (s.ended_at at time zone public.user_tz(s.user_id))::date as d
      from public.study_sessions s where not s.is_active and s.user_id in (select user_id from agg)
  ), grp as (
    select user_id, d, d - (row_number() over (partition by user_id order by d))::int as g from days
  ), runs as (
    select user_id, max(d) as e, count(*)::int as n from grp group by user_id, g
  ), flame as (
    select distinct on (user_id) user_id, case when e >= current_date - 1 then n else 0 end as flame
      from runs order by user_id, e desc
  )
  select a.user_id, a.seconds, coalesce(l.sparks, 0), coalesce(f.flame, 0), a.spark_days
    from agg a left join public.user_levels l on l.user_id = a.user_id left join flame f on f.user_id = a.user_id
   order by a.seconds desc
$function$;

CREATE OR REPLACE FUNCTION public.leaderboard_with_movement(_period text, _user_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(user_id uuid, seconds bigint, sparks integer, flame integer, spark_days integer, previous_rank integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  with cur as (select l.* from public.leaderboard(_period, _user_ids) l),
  prev as (
    select s.user_id, sum(s.seconds) as secs from public.study_sessions s
     where not s.is_active and not s.flagged and s.source = 'timer' and _period <> 'all'
       and s.ended_at >= public.period_start(_period) - (now() - public.period_start(_period))
       and s.ended_at < public.period_start(_period)
       and (_user_ids is null or s.user_id = any (_user_ids))
     group by s.user_id
  ), prev_ranked as (select p.user_id, rank() over (order by p.secs desc)::int as rnk from prev p)
  select c.user_id, c.seconds, c.sparks, c.flame, c.spark_days, pr.rnk
    from cur c left join prev_ranked pr on pr.user_id = c.user_id order by c.seconds desc
$function$;

-- Moderation columns may only be changed by the owner.
CREATE OR REPLACE FUNCTION public.protect_moderation_cols() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(),'admin') and auth.role() = 'authenticated' then
    new.muted_until := old.muted_until; new.banned := old.banned;
  end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_protect_moderation ON public.profiles;
CREATE TRIGGER trg_protect_moderation BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_moderation_cols();

CREATE OR REPLACE FUNCTION public.is_silenced(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.profiles where id = _user and (banned or muted_until > now()))
$$;

CREATE OR REPLACE FUNCTION public.limit_posts() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if public.is_silenced(new.user_id) then raise exception 'Posting is disabled for this account right now.'; end if;
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'You are posting too fast. Try again in a bit.'; end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_limit_posts ON public.posts;
CREATE TRIGGER trg_limit_posts BEFORE INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.limit_posts();

CREATE OR REPLACE FUNCTION public.limit_comments() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if public.is_silenced(new.user_id) then raise exception 'Commenting is disabled for this account right now.'; end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_limit_comments ON public.post_comments;
CREATE TRIGGER trg_limit_comments BEFORE INSERT ON public.post_comments FOR EACH ROW EXECUTE FUNCTION public.limit_comments();

CREATE OR REPLACE FUNCTION public.limit_messages() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if public.is_silenced(new.user_id) then raise exception 'Chat is disabled for this account right now.'; end if;
  if (select count(*) from public.messages where user_id = new.user_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Slow down a little — too many messages in a minute.'; end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_limit_messages ON public.messages;
CREATE TRIGGER trg_limit_messages BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.limit_messages();

CREATE OR REPLACE FUNCTION public.limit_joins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if exists (select 1 from public.groups g where g.id = new.group_id and g.owner_id = new.user_id) then return new; end if;
  if (select count(*) from public.group_members where user_id = new.user_id and joined_at > now() - interval '1 day') >= 5 then
    raise exception 'You can join up to 5 circles a day. Try again tomorrow.'; end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS trg_limit_joins ON public.group_members;
CREATE TRIGGER trg_limit_joins BEFORE INSERT ON public.group_members FOR EACH ROW EXECUTE FUNCTION public.limit_joins();

CREATE OR REPLACE FUNCTION public.moderate_user(_user uuid, _action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'not allowed'; end if;
  update public.profiles set
    muted_until = case _action when 'mute' then now() + interval '24 hours' when 'clear' then null else muted_until end,
    banned = case _action when 'ban' then true when 'clear' then false else banned end
  where id = _user;
end $$;

CREATE OR REPLACE FUNCTION public.admin_reports()
RETURNS TABLE(id uuid, reason text, status text, created_at timestamptz, post_id uuid, comment_id uuid, message_id uuid, target_user uuid, target_body text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'not allowed'; end if;
  return query select r.id, r.reason, r.status, r.created_at, r.post_id, r.comment_id, r.message_id,
    coalesce(p.user_id, c.user_id, m.user_id), coalesce(p.body, c.body, m.body)
  from public.content_reports r
  left join public.posts p on p.id = r.post_id
  left join public.post_comments c on c.id = r.comment_id
  left join public.messages m on m.id = r.message_id
  order by (r.status = 'open') desc, r.created_at desc limit 200;
end $$;