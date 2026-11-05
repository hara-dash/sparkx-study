DROP POLICY IF EXISTS branding_public_read ON storage.objects;
CREATE POLICY branding_public_read ON storage.objects FOR SELECT USING (bucket_id = 'branding');
DROP POLICY IF EXISTS branding_admin_insert ON storage.objects;
CREATE POLICY branding_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS branding_admin_update ON storage.objects;
CREATE POLICY branding_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin')) WITH CHECK (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS branding_admin_delete ON storage.objects;
CREATE POLICY branding_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin'));
CREATE TABLE public.custom_pages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,40}$'), title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 60), blocks jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(blocks) = 'array' AND jsonb_array_length(blocks) <= 60), published boolean NOT NULL DEFAULT false, in_nav boolean NOT NULL DEFAULT false, sort_order integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_pages TO authenticated;
GRANT ALL ON public.custom_pages TO service_role;
ALTER TABLE public.custom_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY pages_read ON public.custom_pages FOR SELECT TO authenticated USING (published OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY pages_admin ON public.custom_pages FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE public.profile_fields (
 key text PRIMARY KEY CHECK (key ~ '^[a-z0-9_]{2,30}$'), label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60), kind text NOT NULL DEFAULT 'text' CHECK (kind IN ('text','number','date','select')), options text[] NOT NULL DEFAULT '{}', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_fields TO authenticated;
GRANT ALL ON public.profile_fields TO service_role;
ALTER TABLE public.profile_fields ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.profile_field_values (
 user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE, field_key text NOT NULL REFERENCES public.profile_fields(key) ON DELETE CASCADE, value text NOT NULL CHECK (char_length(value) <= 200), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, field_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_field_values TO authenticated;
GRANT ALL ON public.profile_field_values TO service_role;
ALTER TABLE public.profile_field_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY pf_read ON public.profile_fields FOR SELECT TO authenticated USING (true);
CREATE POLICY pf_admin ON public.profile_fields FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY pfv_own ON public.profile_field_values FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.admin_field_export() RETURNS TABLE(display_name text, field_label text, value text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$ BEGIN IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF; RETURN QUERY SELECT p.display_name, f.label, v.value FROM public.profile_field_values v JOIN public.profile_fields f ON f.key = v.field_key JOIN public.profiles p ON p.id = v.user_id ORDER BY p.display_name, f.sort_order; END $$;
REVOKE ALL ON FUNCTION public.admin_field_export() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_field_export() TO authenticated;