
CREATE TABLE public.districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  username text NOT NULL UNIQUE,
  user_id uuid UNIQUE,
  manager_name text NOT NULL DEFAULT '',
  head_name text NOT NULL DEFAULT '',
  followup_manager_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.my_district_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select id from public.districts where user_id = auth.uid() and active limit 1
$$;
REVOKE EXECUTE ON FUNCTION public.my_district_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_district_id() TO authenticated, service_role;

-- existing admin account becomes the first district
INSERT INTO public.districts (name, username, user_id, manager_name, head_name, followup_manager_name)
SELECT 'إدارة أبو حماد التعليمية', 'admin', r.user_id, 'الأستاذ / محمد العباسي', '', 'الدكتورة / أمل'
FROM public.user_roles r WHERE r.role = 'admin' ORDER BY r.id LIMIT 1;

ALTER TABLE public.schools ADD COLUMN district_id uuid REFERENCES public.districts(id);
UPDATE public.schools SET district_id = (SELECT id FROM public.districts ORDER BY created_at LIMIT 1) WHERE district_id IS NULL;
CREATE INDEX schools_district_idx ON public.schools(district_id);

ALTER TABLE public.announcements ADD COLUMN district_id uuid REFERENCES public.districts(id);
UPDATE public.announcements SET district_id = (SELECT id FROM public.districts ORDER BY created_at LIMIT 1) WHERE district_id IS NULL;
CREATE INDEX announcements_district_idx ON public.announcements(district_id);

CREATE TABLE public.district_credentials (
  district_id uuid PRIMARY KEY REFERENCES public.districts(id) ON DELETE CASCADE,
  password text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.district_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "directorate reads district creds" ON public.district_credentials FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate')));

CREATE TABLE public.district_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  sent_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.district_reports ENABLE ROW LEVEL SECURITY;
CREATE INDEX district_reports_district_idx ON public.district_reports(district_id, created_at desc);
CREATE POLICY "reports read" ON public.district_reports FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate')) OR district_id = (select public.my_district_id()));
CREATE POLICY "district sends report" ON public.district_reports FOR INSERT TO authenticated
  WITH CHECK (district_id = (select public.my_district_id()));

CREATE TABLE public.directorate_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'announcement',
  target_all boolean NOT NULL DEFAULT true,
  target_district_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.directorate_announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dir ann read" ON public.directorate_announcements FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate'))
    OR ((select public.my_district_id()) IS NOT NULL AND (target_all OR (select public.my_district_id()) = ANY(target_district_ids))));
CREATE POLICY "dir ann insert" ON public.directorate_announcements FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'directorate')));
CREATE POLICY "dir ann update" ON public.directorate_announcements FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'directorate'))) WITH CHECK ((select public.has_role((select auth.uid()), 'directorate')));
CREATE POLICY "dir ann delete" ON public.directorate_announcements FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'directorate')));

CREATE TABLE public.directorate_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  directorate_name text NOT NULL DEFAULT 'مديرية التربية والتعليم بالشرقية',
  undersecretary_name text NOT NULL DEFAULT '',
  general_manager_name text NOT NULL DEFAULT '',
  department_head_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.directorate_settings (id) VALUES (1);
ALTER TABLE public.directorate_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings read" ON public.directorate_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "settings update" ON public.directorate_settings FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate'))) WITH CHECK ((select public.has_role((select auth.uid()), 'directorate')));

-- districts: directorate manages all; district reads & edits its own job data
CREATE POLICY "districts read" ON public.districts FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate')) OR user_id = (select auth.uid()));
CREATE POLICY "districts insert" ON public.districts FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'directorate')));
CREATE POLICY "districts update" ON public.districts FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'directorate')) OR (user_id = (select auth.uid()) AND active))
  WITH CHECK ((select public.has_role((select auth.uid()), 'directorate')) OR (user_id = (select auth.uid()) AND active));
CREATE POLICY "districts delete" ON public.districts FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'directorate')));

CREATE OR REPLACE FUNCTION public.protect_district_columns() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'directorate') then
    new.name := old.name; new.username := old.username; new.user_id := old.user_id; new.active := old.active;
  end if;
  new.updated_at := now();
  return new;
end $$;
CREATE TRIGGER districts_protect BEFORE UPDATE ON public.districts FOR EACH ROW EXECUTE FUNCTION public.protect_district_columns();

-- keep a school's district fixed when a school edits itself; new schools default to the creator's district
CREATE OR REPLACE FUNCTION public.protect_school_columns() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(), 'admin') and auth.uid() is not null then
    new.code := old.code; new.username := old.username; new.user_id := old.user_id; new.active := old.active;
  end if;
  if auth.uid() is not null then new.district_id := old.district_id; end if;
  new.updated_at := now();
  return new;
end $$;

-- restrict each district admin to its own schools
DROP POLICY "admin all schools" ON public.schools;
CREATE POLICY "district admin schools" ON public.schools FOR ALL TO authenticated
  USING (district_id = (select public.my_district_id())) WITH CHECK (district_id = (select public.my_district_id()));

DROP POLICY "admin all visits" ON public.visits;
CREATE POLICY "district admin visits" ON public.visits FOR ALL TO authenticated
  USING (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())))
  WITH CHECK (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())));

DROP POLICY "admin all feedback" ON public.feedback;
CREATE POLICY "district admin feedback" ON public.feedback FOR ALL TO authenticated
  USING (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())))
  WITH CHECK (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())));

DROP POLICY "achievements access" ON public.school_achievements;
CREATE POLICY "achievements access" ON public.school_achievements FOR ALL TO authenticated
  USING (school_id = (select public.my_school_id()) OR school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())))
  WITH CHECK (school_id = (select public.my_school_id()) OR school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())));

DROP POLICY "Admins read credentials" ON public.school_credentials;
CREATE POLICY "district admin reads credentials" ON public.school_credentials FOR SELECT TO authenticated
  USING (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())));

DROP POLICY "admin all ann" ON public.announcements;
CREATE POLICY "district admin ann" ON public.announcements FOR ALL TO authenticated
  USING (district_id = (select public.my_district_id())) WITH CHECK (district_id = (select public.my_district_id()));
DROP POLICY "school reads targeted ann" ON public.announcements;
CREATE POLICY "school reads targeted ann" ON public.announcements FOR SELECT TO authenticated
  USING ((select public.my_school_id()) IS NOT NULL
    AND district_id = (select s.district_id from public.schools s where s.id = (select public.my_school_id()))
    AND (target_all OR (select public.my_school_id()) = ANY(target_school_ids)));

DROP POLICY "admin reads log" ON public.activity_log;
CREATE POLICY "district admin reads log" ON public.activity_log FOR SELECT TO authenticated
  USING (school_id IN (select s.id from public.schools s where s.district_id = (select public.my_district_id())));
DROP POLICY "insert own log" ON public.activity_log;
CREATE POLICY "insert own log" ON public.activity_log FOR INSERT TO authenticated
  WITH CHECK ((select public.my_district_id()) IS NOT NULL OR school_id = (select public.my_school_id()));
