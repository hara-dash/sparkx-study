-- Replace the BEFORE INSERT/UPDATE guard trigger (it caused RLS 42501 on member inserts)
-- with equivalent enforcement inside the RLS policies themselves.
DROP TRIGGER IF EXISTS guard_circle_publication ON public.groups;
DROP FUNCTION IF EXISTS public.guard_circle_publication();

DROP POLICY IF EXISTS "groups create" ON public.groups;
CREATE POLICY "groups create" ON public.groups FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND (public.has_role(auth.uid(), 'admin') OR (NOT is_official AND NOT is_listed))
  );

DROP POLICY IF EXISTS "groups owner update" ON public.groups;
CREATE POLICY "groups owner update" ON public.groups FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR (NOT is_official AND NOT is_listed)
  );