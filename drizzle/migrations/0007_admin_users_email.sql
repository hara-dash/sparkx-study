-- Migration 0007: Admin user email access for owner communications
-- Provides a secure SECURITY DEFINER RPC for admins to list user emails directly from auth.users

CREATE OR REPLACE FUNCTION public.admin_get_user_emails()
RETURNS TABLE(user_id uuid, email text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  RETURN QUERY
  SELECT u.id AS user_id, u.email::text AS email
  FROM auth.users u;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_get_user_emails() TO authenticated;
