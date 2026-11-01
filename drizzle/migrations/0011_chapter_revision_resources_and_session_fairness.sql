ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS chapter_key text;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS exam_key text;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'timer';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS flagged boolean NOT NULL DEFAULT false;
ALTER TABLE public.syllabus_progress ADD COLUMN IF NOT EXISTS next_revision_at timestamptz;
ALTER TABLE public.syllabus_progress ADD COLUMN IF NOT EXISTS revision_stage integer NOT NULL DEFAULT 0;
ALTER TABLE public.syllabus_progress ADD COLUMN IF NOT EXISTS last_revision_at timestamptz;
CREATE OR REPLACE FUNCTION public.schedule_chapter_revision() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE stage integer; days integer;
BEGIN
 IF TG_OP='UPDATE' AND new.updated_at IS NOT DISTINCT FROM old.updated_at THEN RETURN new; END IF;
 stage := CASE WHEN TG_OP='INSERT' THEN 0 ELSE least(old.revision_stage+1,3) END;
 IF TG_OP='UPDATE' AND old.last_revision_at IS NOT NULL AND (old.last_revision_at AT TIME ZONE public.user_tz(new.user_id))::date=(now() AT TIME ZONE public.user_tz(new.user_id))::date THEN stage:=old.revision_stage; END IF;
 days := (ARRAY[1,3,7,21])[stage+1];
 new.revision_stage:=stage; new.last_revision_at:=now(); new.next_revision_at:=now()+make_interval(days=>days);
 RETURN new;
END $$;
CREATE TRIGGER schedule_chapter_revision BEFORE INSERT OR UPDATE ON public.syllabus_progress FOR EACH ROW EXECUTE FUNCTION public.schedule_chapter_revision();
CREATE OR REPLACE FUNCTION public.my_chapter_totals(_exam text) RETURNS TABLE(chapter_key text, seconds bigint) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT s.chapter_key, sum(s.seconds)::bigint FROM public.study_sessions s WHERE s.user_id=auth.uid() AND NOT s.is_active AND s.exam_key=_exam AND s.chapter_key IS NOT NULL GROUP BY s.chapter_key
$$;
GRANT EXECUTE ON FUNCTION public.my_chapter_totals(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.record_study_activity(_timer_id uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 UPDATE public.study_sessions SET last_activity_at=now() WHERE id=_timer_id AND user_id=auth.uid() AND is_active
$$;
GRANT EXECUTE ON FUNCTION public.record_study_activity(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.validate_session() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF new.source NOT IN ('timer','manual','offline') THEN RAISE EXCEPTION 'Invalid study source'; END IF;
 IF new.is_active THEN RETURN new; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 IF new.source='manual' AND (new.seconds>10800 OR trim(new.subject)='') THEN RAISE EXCEPTION 'Manual study needs a subject and must be at most 3 hours'; END IF;
 IF new.seconds>14400 THEN new.seconds:=14400; new.ended_at:=coalesce(new.started_at,new.ended_at-interval '4 hours')+interval '4 hours'; new.flagged:=true; END IF;
 IF new.seconds<0 OR new.ended_at<new.started_at THEN RAISE EXCEPTION 'Invalid session interval'; END IF;
 IF EXISTS(SELECT 1 FROM public.study_sessions s WHERE s.user_id=new.user_id AND s.id<>new.id AND NOT s.is_active AND tstzrange(coalesce(s.started_at,s.ended_at-make_interval(secs=>s.seconds)),s.ended_at,'[)') && tstzrange(coalesce(new.started_at,new.ended_at-make_interval(secs=>new.seconds)),new.ended_at,'[)')) THEN new.flagged:=true; END IF;
 RETURN new;
END $$;
CREATE OR REPLACE FUNCTION public.log_study_session(_timer_id uuid,_subject text,_mode text,_seconds integer,_chapter_key text,_exam_key text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sess record; secs integer; cutoff timestamptz;
BEGIN
 SELECT * INTO sess FROM public.study_sessions WHERE id=_timer_id AND user_id=auth.uid() AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Session not found or already saved'; END IF;
 IF _chapter_key IS NOT NULL THEN
  IF _exam_key NOT IN ('jee','neet') OR _exam_key IS NULL THEN RAISE EXCEPTION 'Choose an exam for this chapter'; END IF;
  IF _chapter_key LIKE 'custom.%' THEN
   IF NOT EXISTS(SELECT 1 FROM public.syllabus_custom c WHERE 'custom.'||c.id::text=_chapter_key AND c.user_id=auth.uid() AND c.exam_key=_exam_key) THEN RAISE EXCEPTION 'Chapter not found'; END IF;
  ELSIF _chapter_key NOT LIKE _exam_key||'.%' THEN RAISE EXCEPTION 'Chapter does not belong to this exam'; END IF;
 END IF;
 cutoff:=CASE WHEN now()>sess.last_activity_at+interval '95 minutes' THEN sess.last_activity_at+interval '90 minutes' ELSE now() END;
 secs:=greatest(0,least(coalesce(_seconds,0),greatest(0,extract(epoch FROM cutoff-sess.started_at)::integer)));
 UPDATE public.study_sessions SET subject=left(coalesce(nullif(trim(_subject),''),'Study'),60),mode=left(coalesce(nullif(trim(_mode),''),'focus'),20),seconds=secs,ended_at=cutoff,last_seen_at=cutoff,is_active=false,chapter_key=_chapter_key,exam_key=_exam_key WHERE id=_timer_id RETURNING seconds INTO secs;
 IF _chapter_key IS NOT NULL AND secs>0 THEN
  INSERT INTO public.syllabus_progress(user_id,exam_key,chapter_key,stars,updated_at) VALUES(auth.uid(),_exam_key,_chapter_key,0,now()) ON CONFLICT(user_id,exam_key,chapter_key) DO UPDATE SET updated_at=now();
 END IF;
 PERFORM public.award_study_rewards(auth.uid(),secs);
 RETURN secs;
END $$;
GRANT EXECUTE ON FUNCTION public.log_study_session(uuid,text,text,integer,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.log_study_session(_timer_id uuid,_subject text,_mode text,_seconds integer) RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT public.log_study_session(_timer_id,_subject,_mode,_seconds,NULL,NULL) $$;
CREATE OR REPLACE FUNCTION public.live_focus_sessions() RETURNS TABLE(user_id uuid,subject text,started_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT s.user_id,s.subject,s.started_at FROM public.study_sessions s WHERE s.is_active AND NOT s.flagged AND s.source='timer' AND s.last_seen_at>now()-interval '2 minutes' AND s.last_activity_at>now()-interval '95 minutes' AND s.started_at>now()-interval '4 hours' AND (s.user_id=auth.uid() OR EXISTS(SELECT 1 FROM public.group_members a JOIN public.group_members b ON b.group_id=a.group_id WHERE a.user_id=auth.uid() AND b.user_id=s.user_id))
$$;
CREATE TABLE public.resources(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,category text NOT NULL DEFAULT 'Notes',subject text NOT NULL DEFAULT '',link text NOT NULL,added_by uuid,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.resources TO authenticated;
GRANT ALL ON public.resources TO service_role;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
CREATE POLICY resources_read ON public.resources FOR SELECT TO authenticated USING(true);
CREATE POLICY resources_owner ON public.resources FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE OR REPLACE FUNCTION public.validate_resource() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF trim(new.title)='' OR new.link !~ '^https://[^[:space:]]+$' OR new.category NOT IN ('Notes','Books','Practice','Revision') THEN RAISE EXCEPTION 'Add a title, category and valid HTTPS link'; END IF; RETURN new; END $$;
CREATE TRIGGER validate_resource BEFORE INSERT OR UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.validate_resource();
CREATE OR REPLACE FUNCTION public.telegram_url() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT value FROM public.app_settings WHERE key='telegram_url' AND auth.uid() IS NOT NULL $$;
GRANT EXECUTE ON FUNCTION public.telegram_url() TO authenticated;