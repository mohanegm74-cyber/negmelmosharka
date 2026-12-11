ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS principal_phone text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS deputy_name text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS deputy_phone text NOT NULL DEFAULT '';
ALTER TABLE public.districts ADD COLUMN IF NOT EXISTS plan_image_path text NOT NULL DEFAULT '';
CREATE TABLE public.department_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL DEFAULT public.my_district_id() REFERENCES public.districts(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '', code text NOT NULL DEFAULT '', specialty text NOT NULL DEFAULT '',
  hire_date date, phone text NOT NULL DEFAULT '', address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.department_members TO authenticated;
ALTER TABLE public.department_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "district manages members" ON public.department_members FOR ALL TO authenticated
  USING (district_id = public.my_district_id()) WITH CHECK (district_id = public.my_district_id());
CREATE POLICY "district plans write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'district-plans' AND (storage.foldername(name))[1] = public.my_district_id()::text);
CREATE POLICY "district plans delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'district-plans' AND (storage.foldername(name))[1] = public.my_district_id()::text);
CREATE POLICY "district plans read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'district-plans' AND ((storage.foldername(name))[1] = public.my_district_id()::text OR public.has_role(auth.uid(), 'directorate')));