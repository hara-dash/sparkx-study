DROP POLICY IF EXISTS "likes read" ON public.post_likes;
CREATE POLICY "likes read" ON public.post_likes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_likes.post_id));

DROP POLICY IF EXISTS "reactions read" ON public.post_reactions;
CREATE POLICY "reactions read" ON public.post_reactions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_reactions.post_id));

DROP POLICY IF EXISTS "notifications read" ON public.notifications;
CREATE POLICY "notifications read" ON public.notifications FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL AND NOT public.is_silenced(auth.uid()) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "pf_read" ON public.profile_fields;
CREATE POLICY "pf_read" ON public.profile_fields FOR SELECT TO authenticated
  USING (visible OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "config_read" ON public.app_config;
CREATE POLICY "config_read" ON public.app_config FOR SELECT TO anon, authenticated
  USING (key !~* '^(private|secret)' OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "materials_file_read" ON storage.objects;
CREATE POLICY "materials_file_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'materials' AND (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.materials m WHERE m.file_path = storage.objects.name AND m.visible)));

DROP POLICY IF EXISTS "media authenticated read" ON storage.objects;
CREATE POLICY "media authenticated read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (storage.foldername(name))[2] = 'avatars'
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.posts p WHERE p.image_path = storage.objects.name)
    OR EXISTS (SELECT 1 FROM public.groups g WHERE g.avatar_path = storage.objects.name AND public.circle_visible(g.id))
    OR EXISTS (SELECT 1 FROM public.notifications n WHERE n.image_path = storage.objects.name)));

DROP POLICY IF EXISTS "branding_public_read" ON storage.objects;
CREATE POLICY "branding_public_read" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'branding' AND (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.app_config c WHERE c.key = 'brand' AND c.value->>'logo' = storage.objects.name)));