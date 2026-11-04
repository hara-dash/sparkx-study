-- Remote config: readable by everyone (it drives the UI), writable only by admins. NEVER store secrets here.
CREATE TABLE public.app_config (
  key text PRIMARY KEY CHECK (length(key) <= 60),
  value jsonb NOT NULL DEFAULT 'null'::jsonb,
  updated_by uuid DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_config TO authenticated;
GRANT ALL ON public.app_config TO service_role;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY config_read ON public.app_config FOR SELECT USING (true);
CREATE POLICY config_admin ON public.app_config FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
-- Audit log: who changed what
CREATE TABLE public.admin_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor uuid DEFAULT auth.uid(),
  action text NOT NULL,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_audit TO authenticated;
GRANT ALL ON public.admin_audit TO service_role;
ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_admin_read ON public.admin_audit FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.log_config_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.admin_audit(actor, action, detail) VALUES (auth.uid(), 'config:' || new.key, jsonb_build_object('value', new.value));
  RETURN new;
END $$;
CREATE TRIGGER app_config_audit AFTER INSERT OR UPDATE ON public.app_config FOR EACH ROW EXECUTE FUNCTION public.log_config_change();
-- Owner stats
CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS TABLE(users_total bigint, new_7d bigint, new_30d bigint, active_today bigint, active_7d bigint, active_30d bigint, hours_7d numeric, hours_total numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT
    (SELECT count(*) FROM public.profiles),
    (SELECT count(*) FROM public.profiles WHERE created_at >= now() - interval '7 days'),
    (SELECT count(*) FROM public.profiles WHERE created_at >= now() - interval '30 days'),
    (SELECT count(DISTINCT s.user_id) FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at >= date_trunc('day', now())),
    (SELECT count(DISTINCT s.user_id) FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at >= now() - interval '7 days'),
    (SELECT count(DISTINCT s.user_id) FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at >= now() - interval '30 days'),
    (SELECT coalesce(sum(s.seconds), 0) / 3600.0 FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at >= now() - interval '7 days'),
    (SELECT coalesce(sum(s.seconds), 0) / 3600.0 FROM public.study_sessions s WHERE NOT s.is_active);
END $$;
REVOKE ALL ON FUNCTION public.admin_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
-- Roles
CREATE OR REPLACE FUNCTION public.admin_set_role(_user uuid, _role public.app_role, _on boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF _user = auth.uid() AND _role = 'admin' AND NOT _on THEN RAISE EXCEPTION 'You cannot remove your own admin role'; END IF;
  IF _on THEN INSERT INTO public.user_roles(user_id, role) VALUES (_user, _role) ON CONFLICT DO NOTHING;
  ELSE DELETE FROM public.user_roles WHERE user_id = _user AND role = _role; END IF;
  INSERT INTO public.admin_audit(action, detail) VALUES ('role', jsonb_build_object('user', _user, 'role', _role, 'on', _on));
END $$;
REVOKE ALL ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) TO authenticated;
-- Moderation: dismiss a report, or remove the reported post/comment
CREATE OR REPLACE FUNCTION public.admin_resolve_report(_report uuid, _remove boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  SELECT post_id, comment_id INTO r FROM public.content_reports WHERE id = _report;
  IF NOT FOUND THEN RETURN; END IF;
  IF _remove THEN
    IF r.post_id IS NOT NULL THEN DELETE FROM public.posts WHERE id = r.post_id;
    ELSE DELETE FROM public.post_comments WHERE id = r.comment_id; END IF;
  ELSE DELETE FROM public.content_reports WHERE id = _report; END IF;
  INSERT INTO public.admin_audit(action, detail) VALUES ('report', jsonb_build_object('report', _report, 'removed', _remove));
END $$;
REVOKE ALL ON FUNCTION public.admin_resolve_report(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_resolve_report(uuid, boolean) TO authenticated;