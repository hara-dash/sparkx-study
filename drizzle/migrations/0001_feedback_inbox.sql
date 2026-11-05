ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS anonymous boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','done')),
  ADD COLUMN IF NOT EXISTS reply text,
  ADD COLUMN IF NOT EXISTS replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS page text;

-- students may read only their own messages (to see replies); sending goes through the function below
GRANT SELECT ON public.feedback TO authenticated;
DROP POLICY IF EXISTS feedback_own_read ON public.feedback;
CREATE POLICY feedback_own_read ON public.feedback FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "feedback add" ON public.feedback;
REVOKE INSERT ON public.feedback FROM authenticated;

CREATE OR REPLACE FUNCTION public.send_feedback(_kind text, _body text, _anonymous boolean DEFAULT false, _page text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF char_length(trim(coalesce(_body, ''))) < 3 THEN RAISE EXCEPTION 'Write a few more words'; END IF;
  IF (SELECT count(*) FROM public.feedback f WHERE f.user_id = auth.uid() AND f.created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'You have sent enough messages for today — thank you!';
  END IF;
  INSERT INTO public.feedback(user_id, kind, body, anonymous, page)
  VALUES (auth.uid(), CASE WHEN _kind IN ('idea','bug','praise','other') THEN _kind ELSE 'other' END,
          left(trim(_body), 2000), coalesce(_anonymous, false), left(_page, 80))
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.send_feedback(text, text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_feedback(text, text, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_feedback_inbox()
RETURNS TABLE(id uuid, kind text, body text, created_at timestamptz, status text, reply text, page text, anonymous boolean, sender_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY
    SELECT f.id, f.kind, f.body, f.created_at, f.status, f.reply, f.page, f.anonymous,
           CASE WHEN f.anonymous THEN NULL ELSE p.display_name END
    FROM public.feedback f LEFT JOIN public.profiles p ON p.id = f.user_id
    ORDER BY (f.status = 'new') DESC, f.created_at DESC LIMIT 200;
END $$;

CREATE OR REPLACE FUNCTION public.admin_reply_feedback(_id uuid, _text text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  UPDATE public.feedback f SET reply = left(trim(_text), 1000), replied_at = now(), status = 'done' WHERE f.id = _id;
END $$;

CREATE OR REPLACE FUNCTION public.admin_feedback_status(_id uuid, _status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF _status NOT IN ('new','read','done') THEN RAISE EXCEPTION 'bad status'; END IF;
  UPDATE public.feedback f SET status = _status WHERE f.id = _id;
END $$;

REVOKE ALL ON FUNCTION public.admin_feedback_inbox() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_reply_feedback(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_feedback_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_feedback_inbox() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reply_feedback(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_feedback_status(uuid, text) TO authenticated;