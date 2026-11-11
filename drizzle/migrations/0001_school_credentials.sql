CREATE TABLE public.school_credentials (school_id uuid PRIMARY KEY REFERENCES public.schools(id) ON DELETE CASCADE, password text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.school_credentials TO authenticated;
GRANT ALL ON public.school_credentials TO service_role;
ALTER TABLE public.school_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read credentials" ON public.school_credentials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));