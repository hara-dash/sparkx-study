alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.messages enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.notifications enable row level security;
alter table public.feedback enable row level security;
alter table public.tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.user_levels enable row level security;
alter table public.quest_templates enable row level security;
alter table public.daily_quests enable row level security;
alter table public.streak_freezes enable row level security;
alter table public.syllabus_progress enable row level security;
alter table public.syllabus_hidden enable row level security;
alter table public.syllabus_custom enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid());

create policy "groups read" on public.groups for select to authenticated using (true);
create policy "groups create" on public.groups for insert to authenticated with check (owner_id = auth.uid());
create policy "groups owner update" on public.groups for update to authenticated using (owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "groups owner delete" on public.groups for delete to authenticated using (owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "members read" on public.group_members for select to authenticated using (true);
create policy "join self" on public.group_members for insert to authenticated with check (user_id = auth.uid());
create policy "leave self" on public.group_members for delete to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "messages read" on public.messages for select to authenticated using (public.is_member(group_id, auth.uid()));
create policy "messages write" on public.messages for insert to authenticated with check (user_id = auth.uid() and public.is_member(group_id, auth.uid()));
create policy "messages delete" on public.messages for delete to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "posts read" on public.posts for select to authenticated using (true);
create policy "posts write" on public.posts for insert to authenticated with check (user_id = auth.uid());
create policy "posts edit" on public.posts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "posts delete" on public.posts for delete to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "likes read" on public.post_likes for select to authenticated using (true);
create policy "likes add" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes remove" on public.post_likes for delete to authenticated using (user_id = auth.uid());

create policy "notifications read" on public.notifications for select to authenticated using (true);
create policy "notifications admin write" on public.notifications for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "feedback add" on public.feedback for insert to authenticated with check (user_id = auth.uid());
create policy "own tasks" on public.tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own sessions read" on public.study_sessions for select to authenticated using (user_id = auth.uid());
create policy "badges read" on public.badges for select to authenticated using (true);
create policy "own badges read" on public.user_badges for select to authenticated using (user_id = auth.uid());
create policy "own level read" on public.user_levels for select to authenticated using (user_id = auth.uid());
create policy "quest templates read" on public.quest_templates for select to authenticated using (true);
create policy "quest templates admin" on public.quest_templates for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "own quests" on public.daily_quests for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own freezes read" on public.streak_freezes for select to authenticated using (user_id = auth.uid());
create policy "own freezes add" on public.streak_freezes for insert to authenticated with check (user_id = auth.uid());
create policy "own syllabus progress" on public.syllabus_progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own syllabus hidden" on public.syllabus_hidden for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own syllabus custom" on public.syllabus_custom for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace view public.public_profiles
with (security_invoker = false) as
  select id, display_name, color, avatar_url from public.profiles;
grant select on public.public_profiles to authenticated;

create or replace function public.close_stale_study_sessions(_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.study_sessions
     set is_active = false,
         ended_at = last_seen_at,
         seconds = greatest(60, least(43200, extract(epoch from (last_seen_at - started_at))::int))
   where user_id = _user and is_active and last_seen_at < now() - interval '2 minutes';
end $$;

create or replace function public.active_study_session()
returns table(id uuid, started_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform public.close_stale_study_sessions(auth.uid());
  return query select s.id, s.started_at from public.study_sessions s
   where s.user_id = auth.uid() and s.is_active limit 1;
end $$;

create or replace function public.start_study_timer()
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  perform public.ensure_profile();
  perform public.close_stale_study_sessions(auth.uid());
  select s.id into _id from public.study_sessions s where s.user_id = auth.uid() and s.is_active limit 1;
  if _id is not null then return _id; end if;
  insert into public.study_sessions (user_id, started_at, ended_at, last_seen_at, is_active)
  values (auth.uid(), now(), now(), now(), true)
  returning id into _id;
  return _id;
end $$;

create or replace function public.heartbeat_study_session(_timer_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.study_sessions set last_seen_at = now()
   where id = _timer_id and user_id = auth.uid() and is_active
$$;

create or replace function public.discard_study_session(_timer_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from public.study_sessions where id = _timer_id and user_id = auth.uid() and is_active
$$;

create or replace function public.link_session_task(_timer_id uuid, _task_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.tasks where id = _task_id and user_id = auth.uid()) then
    raise exception 'Task not found';
  end if;
  update public.study_sessions set task_id = _task_id where id = _timer_id and user_id = auth.uid();
end $$;

create or replace function public.award_study_rewards(_user uuid, _seconds integer)
returns void language plpgsql security definer set search_path = public as $$
declare _add int := greatest(0, floor(_seconds / 360.0)::int);
begin
  if _add = 0 then return; end if;
  insert into public.user_levels (user_id, sparks) values (_user, _add)
  on conflict (user_id) do update set sparks = public.user_levels.sparks + _add, updated_at = now();
end $$;

create or replace function public.log_study_session(_timer_id uuid, _subject text, _mode text, _seconds integer)
returns integer language plpgsql security definer set search_path = public as $$
declare _sess record; _secs int;
begin
  select * into _sess from public.study_sessions
   where id = _timer_id and user_id = auth.uid() and is_active;
  if not found then raise exception 'Session not found or already saved'; end if;
  _secs := greatest(60, least(coalesce(_seconds, 0), 43200));
  if _sess.started_at is not null then
    _secs := least(_secs, greatest(60, extract(epoch from (now() - _sess.started_at))::int + 120));
  end if;
  update public.study_sessions
     set subject = left(coalesce(nullif(trim(_subject), ''), 'Study'), 60),
         mode = left(coalesce(nullif(trim(_mode), ''), 'focus'), 20),
         seconds = _secs, ended_at = now(), last_seen_at = now(), is_active = false
   where id = _timer_id;
  perform public.award_study_rewards(auth.uid(), _secs);
  return _secs;
end $$;

create or replace function public.delete_or_shorten_study_session(_id uuid, _new_seconds integer)
returns integer language plpgsql security definer set search_path = public as $$
declare _sess record; _old int; _new int; _refund int;
begin
  select * into _sess from public.study_sessions where id = _id and user_id = auth.uid() and not is_active;
  if not found then raise exception 'Session not found'; end if;
  _old := floor(_sess.seconds / 360.0)::int;
  if _new_seconds <= 0 then
    delete from public.study_sessions where id = _id;
    _new := 0;
  else
    update public.study_sessions
       set seconds = least(_new_seconds, _sess.seconds),
           ended_at = coalesce(started_at, ended_at - make_interval(secs => _sess.seconds)) + make_interval(secs => least(_new_seconds, _sess.seconds))
     where id = _id;
    _new := floor(least(_new_seconds, _sess.seconds) / 360.0)::int;
  end if;
  _refund := greatest(0, _old - _new);
  if _refund > 0 then
    update public.user_levels set sparks = greatest(0, sparks - _refund), updated_at = now() where user_id = auth.uid();
  end if;
  return _refund;
end $$;

create or replace function public.leaderboard(_period text, _user_ids uuid[] default null)
returns table(user_id uuid, seconds bigint, sparks integer, flame integer, spark_days integer)
language sql stable security definer set search_path = public as $$
  with agg as (
    select s.user_id,
           sum(s.seconds)::bigint as seconds,
           count(distinct (s.ended_at at time zone public.user_tz(s.user_id))::date)::int as spark_days
      from public.study_sessions s
     where not s.is_active and s.ended_at >= public.period_start(_period)
       and (_user_ids is null or s.user_id = any (_user_ids))
     group by s.user_id
  ), days as (
    select distinct s.user_id, (s.ended_at at time zone public.user_tz(s.user_id))::date as d
      from public.study_sessions s
     where not s.is_active and s.user_id in (select user_id from agg)
  ), grp as (
    select user_id, d, d - (row_number() over (partition by user_id order by d))::int as g from days
  ), runs as (
    select user_id, max(d) as e, count(*)::int as n from grp group by user_id, g
  ), flame as (
    select distinct on (user_id) user_id, case when e >= current_date - 1 then n else 0 end as flame
      from runs order by user_id, e desc
  )
  select a.user_id, a.seconds, coalesce(l.sparks, 0), coalesce(f.flame, 0), a.spark_days
    from agg a
    left join public.user_levels l on l.user_id = a.user_id
    left join flame f on f.user_id = a.user_id
   order by a.seconds desc
$$;

create or replace function public.leaderboard_with_movement(_period text, _user_ids uuid[] default null)
returns table(user_id uuid, seconds bigint, sparks integer, flame integer, spark_days integer, previous_rank integer)
language sql stable security definer set search_path = public as $$
  with cur as (
    select l.* from public.leaderboard(_period, _user_ids) l
  ), prev as (
    select s.user_id, sum(s.seconds) as secs
      from public.study_sessions s
     where not s.is_active and _period <> 'all'
       and s.ended_at >= public.period_start(_period) - (now() - public.period_start(_period))
       and s.ended_at < public.period_start(_period)
       and (_user_ids is null or s.user_id = any (_user_ids))
     group by s.user_id
  ), prev_ranked as (
    select p.user_id, rank() over (order by p.secs desc)::int as rnk from prev p
  )
  select c.user_id, c.seconds, c.sparks, c.flame, c.spark_days, pr.rnk
    from cur c left join prev_ranked pr on pr.user_id = c.user_id
   order by c.seconds desc
$$;

create or replace function public.subject_breakdown(_period text, _user_id uuid)
returns table(subject text, seconds bigint)
language sql stable security definer set search_path = public as $$
  select s.subject, sum(s.seconds)::bigint from public.study_sessions s
   where s.user_id = _user_id and not s.is_active and s.ended_at >= public.period_start(_period)
   group by s.subject order by 2 desc
$$;

create or replace function public.live_focus_sessions()
returns table(user_id uuid, subject text, started_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.subject, s.started_at from public.study_sessions s
   where s.is_active and s.last_seen_at > now() - interval '2 minutes'
     and (s.user_id = auth.uid() or exists (
       select 1 from public.group_members a
        join public.group_members b on b.group_id = a.group_id
       where a.user_id = auth.uid() and b.user_id = s.user_id))
$$;

create or replace function public.sync_daily_quests()
returns void language sql security definer set search_path = public as $$
  insert into public.daily_quests (user_id, template_id, title, quest_type, target, reward_sparks, quest_date)
  select auth.uid(), t.id, t.title, 'template', t.target, t.reward_sparks, current_date
    from public.quest_templates t
   where t.active and auth.uid() is not null
     and not exists (
       select 1 from public.daily_quests d
        where d.user_id = auth.uid() and d.quest_date = current_date and d.template_id = t.id)
$$;

create or replace function public.progress_daily_quest(_quest_id uuid, _amount integer default 1)
returns table(awarded integer, current integer, is_completed boolean, target integer)
language plpgsql security definer set search_path = public as $$
declare _q record; _cur int; _tgt int; _awarded int := 0;
begin
  select * into _q from public.daily_quests dq where dq.id = _quest_id and dq.user_id = auth.uid() for update;
  if not found then raise exception 'Quest not found'; end if;
  _tgt := _q.target;
  _cur := least(_tgt, _q.current + greatest(1, _amount));
  update public.daily_quests dq set current = _cur where dq.id = _quest_id;
  if _cur >= _tgt and not coalesce(_q.is_completed, false) then
    update public.daily_quests dq set is_completed = true, completed_at = now() where dq.id = _quest_id;
    _awarded := _q.reward_sparks;
    insert into public.user_levels (user_id, sparks) values (auth.uid(), _awarded)
    on conflict (user_id) do update set sparks = public.user_levels.sparks + _awarded, updated_at = now();
  end if;
  return query select _awarded, _cur, (_cur >= _tgt), _tgt;
end $$;

create or replace function public.delete_circle_as_admin(_circle_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'not allowed'; end if;
  delete from public.groups where id = _circle_id;
end $$;

revoke all on all functions in schema public from anon;
grant execute on all functions in schema public to authenticated;
grant all on all functions in schema public to service_role;

create policy "media own folder write" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media own folder update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media authenticated read" on storage.objects for select to authenticated
  using (bucket_id = 'media');