create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('admin', 'moderator', 'user');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Student',
  color text not null default 'brand',
  avatar_url text,
  exam_choice text not null default '',
  custom_exam_name text,
  custom_exam_date date,
  daily_target_hours numeric not null default 4,
  weekly_target_hours numeric not null default 25,
  notifications_seen_at timestamptz,
  timezone text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  emoji text not null default '✨',
  avatar_path text,
  owner_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  body text not null,
  flair text,
  image_path text,
  achievement_key text,
  achievement_kind text,
  achievement_value integer,
  created_at timestamptz not null default now()
);
create unique index if not exists posts_one_achievement_share
  on public.posts (user_id, achievement_key) where achievement_key is not null;

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  kind text not null default 'info',
  image_path text,
  link_url text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  kind text not null default 'feedback',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  title text not null,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null default 'Study',
  mode text not null default 'focus',
  seconds integer not null default 0,
  started_at timestamptz,
  ended_at timestamptz not null default now(),
  is_active boolean not null default false,
  last_seen_at timestamptz,
  task_id uuid references public.tasks(id) on delete set null
);
create index if not exists study_sessions_user_ended on public.study_sessions (user_id, ended_at);

create table if not exists public.badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  created_at timestamptz default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  badge_id text not null references public.badges(id) on delete cascade,
  unlocked_at timestamptz default now()
);

create table if not exists public.user_levels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  sparks integer not null default 0,
  level integer not null default 1,
  prestige integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.quest_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  target integer not null default 1,
  reward_sparks integer not null default 5,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  template_id uuid references public.quest_templates(id) on delete set null,
  title text,
  quest_type text not null default 'manual',
  target integer not null default 1,
  current integer not null default 0,
  is_completed boolean default false,
  reward_sparks integer not null default 5,
  quest_date date not null default current_date,
  completed_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.streak_freezes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  month text not null,
  used_at timestamptz
);

create table if not exists public.syllabus_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  exam_key text not null,
  chapter_key text not null,
  stars integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, exam_key, chapter_key)
);

create table if not exists public.syllabus_hidden (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  exam_key text not null,
  chapter_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, exam_key, chapter_key)
);

create table if not exists public.syllabus_custom (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  exam_key text not null,
  subject_key text not null,
  title text not null,
  class_level integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

grant select, insert, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.posts to authenticated;
grant select, insert, delete on public.post_likes to authenticated;
grant select, insert on public.notifications to authenticated;
grant insert on public.feedback to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select on public.study_sessions to authenticated;
grant select on public.badges to authenticated;
grant select on public.user_badges to authenticated;
grant select on public.user_levels to authenticated;
grant select, insert, update, delete on public.quest_templates to authenticated;
grant select, insert, update, delete on public.daily_quests to authenticated;
grant select, insert on public.streak_freezes to authenticated;
grant select, insert, update, delete on public.syllabus_progress to authenticated;
grant select, insert, update, delete on public.syllabus_hidden to authenticated;
grant select, insert, update, delete on public.syllabus_custom to authenticated;

grant all on public.profiles to service_role;
grant all on public.user_roles to service_role;
grant all on public.groups to service_role;
grant all on public.group_members to service_role;
grant all on public.messages to service_role;
grant all on public.posts to service_role;
grant all on public.post_likes to service_role;
grant all on public.notifications to service_role;
grant all on public.feedback to service_role;
grant all on public.tasks to service_role;
grant all on public.study_sessions to service_role;
grant all on public.badges to service_role;
grant all on public.user_badges to service_role;
grant all on public.user_levels to service_role;
grant all on public.quest_templates to service_role;
grant all on public.daily_quests to service_role;
grant all on public.streak_freezes to service_role;
grant all on public.syllabus_progress to service_role;
grant all on public.syllabus_hidden to service_role;
grant all on public.syllabus_custom to service_role;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.owner_ids()
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(user_id), '{}') from public.user_roles where role = 'admin'
$$;

create or replace function public.is_member(_group uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = _group and user_id = _user)
$$;

create or replace function public.period_start(_period text)
returns timestamptz language sql stable security definer set search_path = public as $$
  select case _period
    when 'today' then date_trunc('day', now())
    when 'week' then date_trunc('day', now()) - interval '6 days'
    when 'month' then date_trunc('day', now()) - interval '29 days'
    else '1970-01-01'::timestamptz end
$$;

create or replace function public.ensure_profile()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.profiles (id, display_name)
  select u.id,
         left(coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), nullif(u.raw_user_meta_data->>'full_name', ''), split_part(u.email, '@', 1), 'Student'), 40)
  from auth.users u where u.id = auth.uid()
  on conflict (id) do nothing;
  insert into public.user_levels (user_id) values (auth.uid()) on conflict (user_id) do nothing;
end $$;

create or replace function public.user_tz(_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(timezone,'') from public.profiles where id = _user), 'Asia/Kolkata')
$$;