ALTER TABLE public.directorate_settings ADD COLUMN deputy_name text NOT NULL DEFAULT '', ADD COLUMN general_education_name text NOT NULL DEFAULT '', ADD COLUMN section_manager_name text NOT NULL DEFAULT '', ADD COLUMN academic_year text NOT NULL DEFAULT '';
ALTER TABLE public.districts ADD COLUMN directorate_name text NOT NULL DEFAULT '', ADD COLUMN undersecretary_name text NOT NULL DEFAULT '', ADD COLUMN deputy_name text NOT NULL DEFAULT '', ADD COLUMN general_education_name text NOT NULL DEFAULT '', ADD COLUMN section_manager_name text NOT NULL DEFAULT '', ADD COLUMN academic_year text NOT NULL DEFAULT '';
INSERT INTO public.directorate_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
CREATE OR REPLACE FUNCTION public.footer_settings() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE d public.districts; global_info jsonb; district_info jsonb := '{}'::jsonb; level_name text;
BEGIN
IF auth.uid() IS NULL THEN RETURN '{}'::jsonb; END IF;
IF public.has_role(auth.uid(), 'directorate') THEN level_name := 'directorate';
ELSIF public.my_district_id() IS NOT NULL THEN level_name := 'admin'; SELECT * INTO d FROM public.districts WHERE id = public.my_district_id();
ELSIF public.my_school_id() IS NOT NULL THEN level_name := 'school'; SELECT x.* INTO d FROM public.districts x JOIN public.schools s ON s.district_id = x.id WHERE s.id = public.my_school_id() AND x.active;
ELSE RETURN '{}'::jsonb; END IF;
SELECT jsonb_build_object('directorate_name', directorate_name, 'undersecretary_name', undersecretary_name, 'deputy_name', deputy_name, 'general_education_name', general_education_name, 'section_manager_name', section_manager_name, 'academic_year', academic_year, 'address', address, 'phone', phone) INTO global_info FROM public.directorate_settings WHERE id = 1;
IF d.id IS NOT NULL THEN district_info := jsonb_build_object('name', d.name, 'manager_name', d.manager_name, 'directorate_name', d.directorate_name, 'undersecretary_name', d.undersecretary_name, 'deputy_name', d.deputy_name, 'general_education_name', d.general_education_name, 'section_manager_name', d.section_manager_name, 'academic_year', d.academic_year, 'address', d.address, 'phone', d.phone); END IF;
RETURN jsonb_build_object('level', level_name, 'directorate', coalesce(global_info, '{}'::jsonb), 'district', district_info);
END $$;
REVOKE ALL ON FUNCTION public.footer_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.footer_settings() TO authenticated, service_role;