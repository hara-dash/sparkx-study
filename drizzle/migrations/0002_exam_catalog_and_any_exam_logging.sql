-- 1) Seed the exam list (safe to re-run; never overwrites your edits)
INSERT INTO public.exams (id, name, category, subjects, sort_order) VALUES
 ('jee','JEE (Main & Advanced)','Engineering','{Physics,Chemistry,Mathematics}',1),
 ('neet','NEET UG','Medical','{Physics,Chemistry,Botany,Zoology}',2),
 ('cuet','CUET UG','University','{English,"General Test"}',3),
 ('boards-10','Class 10 Boards','School','{Maths,Science,"Social Science",English}',4),
 ('boards-12','Class 12 Boards','School','{Physics,Chemistry,Maths,English}',5),
 ('upsc','UPSC Civil Services','Government','{GS,CSAT,Optional}',6),
 ('ssc','SSC CGL / CHSL','Government','{Quant,Reasoning,English,GA}',7),
 ('banking','Banking (IBPS / SBI)','Government','{Quant,Reasoning,English,GA}',8),
 ('cat','CAT / MBA','Management','{QA,VARC,DILR}',9),
 ('gate','GATE','Engineering','{"Engineering Maths","General Aptitude","Core Subject"}',10),
 ('clat','CLAT / Law','Law','{English,"Legal Reasoning","Logical Reasoning",GK}',11),
 ('nda','NDA','Defence','{Maths,"General Ability"}',12)
ON CONFLICT (id) DO NOTHING;

-- 2) Custom subjects for student-built syllabi
ALTER TABLE public.syllabus_custom ADD COLUMN IF NOT EXISTS subject_name text;

-- 3) Session logging: allow ANY catalog exam (or 'custom' = student's own exam)
CREATE OR REPLACE FUNCTION public.log_study_session(_timer_id uuid,_subject text,_mode text,_seconds integer,_chapter_key text,_exam_key text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sess record; secs integer; cutoff timestamptz;
BEGIN
 SELECT * INTO sess FROM public.study_sessions WHERE id=_timer_id AND user_id=auth.uid() AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Session not found or already saved'; END IF;
 IF _chapter_key IS NOT NULL THEN
  IF _exam_key IS NULL OR (_exam_key <> 'custom' AND NOT EXISTS (SELECT 1 FROM public.exams e WHERE e.id=_exam_key)) THEN RAISE EXCEPTION 'Choose an exam for this chapter'; END IF;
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