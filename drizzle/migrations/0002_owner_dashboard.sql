CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_by uuid DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read settings" ON public.app_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin add settings" ON public.app_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin edit settings" ON public.app_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.admin_user_progress()
RETURNS TABLE(user_id uuid, display_name text, exam_choice text, joined_at timestamptz, today_seconds bigint, week_seconds bigint, total_seconds bigint, sparks integer, last_studied timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'not allowed'; end if;
  return query
  select p.id, p.display_name, p.exam_choice, p.created_at,
    coalesce(sum(s.seconds) filter (where s.ended_at >= public.period_start('today')),0)::bigint,
    coalesce(sum(s.seconds) filter (where s.ended_at >= public.period_start('week')),0)::bigint,
    coalesce(sum(s.seconds),0)::bigint,
    coalesce((select l.sparks from public.user_levels l where l.user_id = p.id),0),
    max(s.ended_at)
  from public.profiles p
  left join public.study_sessions s on s.user_id = p.id and not s.is_active
  group by p.id order by 6 desc, 7 desc;
end $$;
REVOKE EXECUTE ON FUNCTION public.admin_user_progress() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_user_progress() TO authenticated;