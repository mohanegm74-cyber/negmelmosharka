CREATE TABLE public.district_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL DEFAULT public.my_district_id() REFERENCES public.districts(id) ON DELETE CASCADE,
  month text NOT NULL,
  path text NOT NULL,
  title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.district_plans ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.district_plans TO authenticated;
CREATE POLICY "district plans own" ON public.district_plans FOR ALL TO authenticated
  USING (district_id = public.my_district_id()) WITH CHECK (district_id = public.my_district_id());
INSERT INTO public.district_plans (district_id, month, path)
  SELECT id, to_char(coalesce(updated_at, now()), 'YYYY-MM'), plan_image_path FROM public.districts WHERE coalesce(plan_image_path,'') <> '';