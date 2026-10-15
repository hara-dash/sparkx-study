-- Inline the owner check in the SELECT policy so INSERT ... RETURNING passes
-- (the security-definer circle_visible() call rejected the just-inserted row).
DROP POLICY IF EXISTS "groups read" ON public.groups;
CREATE POLICY "groups read" ON public.groups FOR SELECT TO authenticated
  USING (
    is_listed
    OR owner_id = auth.uid()
    OR public.is_member(id, auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );