DROP POLICY IF EXISTS "settings read" ON public.directorate_settings;
CREATE POLICY "settings read" ON public.directorate_settings FOR SELECT TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'directorate'::public.app_role)) OR ((SELECT public.my_district_id()) IS NOT NULL));