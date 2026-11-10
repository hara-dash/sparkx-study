-- Migration 0005: Expose equipped Spark Avatar model IDs for Circle Study Hall members safely
-- Returns only (user_id, studyicon_model) so private focus_layout settings (orbs, keys, etc.) stay hidden.

CREATE OR REPLACE FUNCTION public.get_circle_studyicons(_user_ids UUID[])
RETURNS TABLE(user_id UUID, studyicon_model TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id AS user_id,
    COALESCE(
      NULLIF(p.focus_layout->>'studyicon_model', ''),
      NULLIF(p.focus_layout->'avatar_config'->>'model', ''),
      'mochi_cat'
    ) AS studyicon_model
  FROM public.profiles p
  WHERE p.id = ANY(_user_ids);
$$;

REVOKE ALL ON FUNCTION public.get_circle_studyicons(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_circle_studyicons(UUID[]) TO authenticated;
