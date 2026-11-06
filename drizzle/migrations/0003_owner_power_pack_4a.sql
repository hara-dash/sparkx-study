-- ===== A3: staff (moderator) role =====
CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator')
$$;
REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_feedback_inbox()
RETURNS TABLE(id uuid, kind text, body text, created_at timestamptz, status text, reply text, page text, anonymous boolean, sender_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT f.id, f.kind, f.body, f.created_at, f.status, f.reply, f.page, f.anonymous,
    CASE WHEN f.anonymous THEN NULL ELSE p.display_name END
    FROM public.feedback f LEFT JOIN public.profiles p ON p.id = f.user_id
    ORDER BY (f.status = 'new') DESC, f.created_at DESC LIMIT 200;
END $$;

CREATE OR REPLACE FUNCTION public.admin_reply_feedback(_id uuid, _text text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'not allowed'; END IF;
  UPDATE public.feedback f SET reply = left(trim(_text), 1000), replied_at = now(), status = 'done' WHERE f.id = _id;
END $$;

CREATE OR REPLACE FUNCTION public.admin_feedback_status(_id uuid, _status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF _status NOT IN ('new','read','done') THEN RAISE EXCEPTION 'bad status'; END IF;
  UPDATE public.feedback f SET status = _status WHERE f.id = _id;
END $$;

CREATE OR REPLACE FUNCTION public.admin_reports()
RETURNS TABLE(id uuid, reason text, status text, created_at timestamptz, post_id uuid, comment_id uuid, message_id uuid, target_user uuid, target_body text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT r.id, r.reason, r.status, r.created_at, r.post_id, r.comment_id, r.message_id,
    coalesce(p.user_id, c.user_id, m.user_id), coalesce(p.body, c.body, m.body)
  FROM public.content_reports r
  LEFT JOIN public.posts p ON p.id = r.post_id
  LEFT JOIN public.post_comments c ON c.id = r.comment_id
  LEFT JOIN public.messages m ON m.id = r.message_id
  ORDER BY (r.status = 'open') DESC, r.created_at DESC LIMIT 200;
END $$;

CREATE OR REPLACE FUNCTION public.admin_resolve_report(_report uuid, _remove boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'not allowed'; END IF;
  SELECT post_id, comment_id, message_id INTO r FROM public.content_reports WHERE id = _report;
  IF NOT FOUND THEN RETURN; END IF;
  IF _remove THEN
    IF r.post_id IS NOT NULL THEN DELETE FROM public.posts WHERE id = r.post_id;
    ELSIF r.comment_id IS NOT NULL THEN DELETE FROM public.post_comments WHERE id = r.comment_id;
    ELSIF r.message_id IS NOT NULL THEN DELETE FROM public.messages WHERE id = r.message_id; END IF;
    DELETE FROM public.content_reports WHERE id = _report;
  ELSE DELETE FROM public.content_reports WHERE id = _report; END IF;
  INSERT INTO public.admin_audit(actor, action, detail) VALUES (auth.uid(), 'report', jsonb_build_object('report', _report, 'removed', _remove));
END $$;

DROP POLICY IF EXISTS reports_staff_read ON public.content_reports;
CREATE POLICY reports_staff_read ON public.content_reports FOR SELECT TO authenticated USING (public.is_staff());

-- ===== A2: team inbox, targeted announcements, student detail, growth =====
CREATE TABLE public.inbox_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX inbox_messages_user_idx ON public.inbox_messages(user_id, created_at DESC);
GRANT SELECT ON public.inbox_messages TO authenticated;
GRANT UPDATE (read_at) ON public.inbox_messages TO authenticated;
GRANT ALL ON public.inbox_messages TO service_role;
ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY inbox_own_read ON public.inbox_messages FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY inbox_own_mark ON public.inbox_messages FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public._audience_ids(_audience text) RETURNS SETOF uuid
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT p.id FROM public.profiles p WHERE NOT p.banned AND (
    _audience = 'all'
    OR (_audience = 'new7' AND p.created_at >= now() - interval '7 days')
    OR (_audience = 'inactive7' AND NOT EXISTS (SELECT 1 FROM public.study_sessions s WHERE s.user_id = p.id AND NOT s.is_active AND s.ended_at >= now() - interval '7 days'))
    OR (_audience LIKE 'exam:%' AND p.exam_choice = substr(_audience, 6))
  )
$$;
REVOKE ALL ON FUNCTION public._audience_ids(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_audience_count(_audience text) RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN (SELECT count(*)::int FROM public._audience_ids(_audience));
END $$;

CREATE OR REPLACE FUNCTION public.admin_broadcast(_audience text, _text text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF char_length(trim(coalesce(_text, ''))) NOT BETWEEN 1 AND 600 THEN RAISE EXCEPTION 'Message must be 1-600 characters'; END IF;
  IF (SELECT count(*) FROM public._audience_ids(_audience)) > 20000 THEN RAISE EXCEPTION 'Audience too large'; END IF;
  INSERT INTO public.inbox_messages(user_id, body) SELECT i, trim(_text) FROM public._audience_ids(_audience) i;
  GET DIAGNOSTICS n = ROW_COUNT;
  INSERT INTO public.admin_audit(actor, action, detail) VALUES (auth.uid(), 'broadcast', jsonb_build_object('audience', _audience, 'count', n));
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.admin_send_message(_user uuid, _text text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF char_length(trim(coalesce(_text, ''))) NOT BETWEEN 1 AND 600 THEN RAISE EXCEPTION 'Message must be 1-600 characters'; END IF;
  INSERT INTO public.inbox_messages(user_id, body) VALUES (_user, trim(_text));
  INSERT INTO public.admin_audit(actor, action, detail) VALUES (auth.uid(), 'message', jsonb_build_object('user', _user));
END $$;

CREATE OR REPLACE FUNCTION public.admin_user_detail(_user uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  SELECT jsonb_build_object(
    'name', p.display_name, 'exam', p.exam_choice, 'joined', p.created_at, 'banned', p.banned,
    'circles', (SELECT count(*) FROM public.group_members gm WHERE gm.user_id = p.id),
    'last14', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'seconds', coalesce(x.s, 0)) ORDER BY d), '[]'::jsonb)
               FROM generate_series(current_date - 13, current_date, interval '1 day') d
               LEFT JOIN (SELECT s.ended_at::date AS day, sum(s.seconds) AS s FROM public.study_sessions s
                          WHERE s.user_id = _user AND NOT s.is_active AND s.ended_at >= current_date - 13 GROUP BY 1) x ON x.day = d::date),
    'fields', (SELECT coalesce(jsonb_object_agg(f.label, v.value), '{}'::jsonb) FROM public.profile_field_values v
               JOIN public.profile_fields f ON f.key = v.field_key WHERE v.user_id = _user)
  ) INTO r FROM public.profiles p WHERE p.id = _user;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.admin_daily_active(_days integer DEFAULT 30)
RETURNS TABLE(day date, active bigint, hours numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY
    SELECT d::date,
      (SELECT count(DISTINCT s.user_id) FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at::date = d::date),
      (SELECT coalesce(sum(s.seconds), 0) / 3600.0 FROM public.study_sessions s WHERE NOT s.is_active AND s.ended_at::date = d::date)
    FROM generate_series(current_date - (least(greatest(_days, 1), 90) - 1), current_date, interval '1 day') d ORDER BY 1;
END $$;

REVOKE ALL ON FUNCTION public.admin_audience_count(text), public.admin_broadcast(text, text), public.admin_send_message(uuid, text),
  public.admin_user_detail(uuid), public.admin_daily_active(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_audience_count(text), public.admin_broadcast(text, text), public.admin_send_message(uuid, text),
  public.admin_user_detail(uuid), public.admin_daily_active(integer) TO authenticated;

-- ===== A1: owner-managed materials library =====
CREATE TABLE public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 200),
  category text NOT NULL DEFAULT 'Notes' CHECK (category IN ('Notes','Books','Practice','Revision','Other')),
  exam_id text,
  subject text CHECK (subject IS NULL OR char_length(subject) <= 40),
  tags text NOT NULL DEFAULT '' CHECK (char_length(tags) <= 120),
  link_url text CHECK (link_url IS NULL OR link_url ~ '^https://'),
  file_path text CHECK (file_path IS NULL OR file_path ~ '^[A-Za-z0-9._/-]{1,150}$'),
  visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  opens integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (link_url IS NOT NULL OR file_path IS NOT NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY materials_read ON public.materials FOR SELECT TO authenticated USING (visible OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY materials_admin ON public.materials FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.track_material_open(_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.materials SET opens = opens + 1 WHERE id = _id AND visible;
$$;
REVOKE ALL ON FUNCTION public.track_material_open(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.track_material_open(uuid) TO authenticated;

DROP POLICY IF EXISTS materials_file_read ON storage.objects;
CREATE POLICY materials_file_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'materials');
DROP POLICY IF EXISTS materials_file_insert ON storage.objects;
CREATE POLICY materials_file_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'materials' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS materials_file_delete ON storage.objects;
CREATE POLICY materials_file_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'materials' AND public.has_role(auth.uid(), 'admin'));

COMMENT ON TABLE public.resources IS 'DEPRECATED: replaced by public.materials (never had UI, no rows)';

-- ===== A4: owner-tunable spark rate (default unchanged: 10 per hour) =====
CREATE OR REPLACE FUNCTION public.award_study_rewards(_user uuid, _seconds integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _per_hour numeric := 10; _mult numeric := 1; _until date; _cfg jsonb; _add int;
BEGIN
  SELECT value INTO _cfg FROM public.app_config WHERE key = 'rewards';
  IF _cfg IS NOT NULL AND jsonb_typeof(_cfg) = 'object' THEN
    IF jsonb_typeof(_cfg->'sparksPerHour') = 'number' THEN _per_hour := least(100, greatest(1, (_cfg->>'sparksPerHour')::numeric)); END IF;
    IF jsonb_typeof(_cfg->'multiplier') = 'number' THEN _mult := least(5, greatest(1, (_cfg->>'multiplier')::numeric)); END IF;
    IF (_cfg->>'multiplierUntil') ~ '^\d{4}-\d{2}-\d{2}$' THEN _until := (_cfg->>'multiplierUntil')::date; END IF;
  END IF;
  IF _until IS NULL OR current_date > _until THEN _mult := 1; END IF;
  _add := greatest(0, floor(_seconds / 3600.0 * _per_hour * _mult)::int);
  IF _add = 0 THEN RETURN; END IF;
  INSERT INTO public.user_levels (user_id, sparks) VALUES (_user, _add)
  ON CONFLICT (user_id) DO UPDATE SET sparks = public.user_levels.sparks + _add, updated_at = now();
END $$;