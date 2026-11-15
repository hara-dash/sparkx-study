DROP POLICY IF EXISTS "media authenticated read" ON storage.objects;
CREATE POLICY "media authenticated read" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'media' AND (select auth.uid()) IS NOT NULL AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR public.has_role((select auth.uid()), 'admin')
    OR (NOT public.is_silenced((select auth.uid())) AND (
      ((storage.foldername(name))[2] = 'avatars' AND public.can_view_learner(((storage.foldername(name))[1])::uuid))
      OR EXISTS (SELECT 1 FROM public.posts p WHERE p.image_path = objects.name
           AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE b.blocker_id = (select auth.uid()) AND b.blocked_id = p.user_id))
      OR EXISTS (SELECT 1 FROM public.groups g WHERE g.avatar_path = objects.name AND public.circle_visible(g.id))
      OR EXISTS (SELECT 1 FROM public.notifications n WHERE n.image_path = objects.name)
    ))
  )
);
DROP POLICY IF EXISTS branding_public_read ON storage.objects;
CREATE POLICY branding_public_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'branding' AND (select auth.uid()) IS NOT NULL AND (
    public.has_role((select auth.uid()), 'admin')
    OR (NOT public.is_silenced((select auth.uid())) AND EXISTS (SELECT 1 FROM public.app_config c WHERE c.key = 'brand' AND c.value->>'logo' = objects.name))
  )
);