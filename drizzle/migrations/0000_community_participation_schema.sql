create type public.app_role as enum ('admin', 'school');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own roles readable" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  username text not null unique,
  name text not null,
  stage text not null default '',
  school_type text not null default '',
  address text not null default '',
  principal_name text not null default '',
  phone text not null default '',
  officer_name text not null default '',
  officer_title text not null default '',
  officer_phone text not null default '',
  officer_address text not null default '',
  officer_national_id text not null default '',
  user_id uuid unique,
  active boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  progress integer not null default 0,
  submitted_at timestamptz,
  updated_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.schools to authenticated;
grant all on public.schools to service_role;
alter table public.schools enable row level security;

create or replace function public.my_school_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.schools where user_id = auth.uid() and active limit 1
$$;

create policy "admin all schools" on public.schools for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "school reads own" on public.schools for select to authenticated
  using (user_id = auth.uid() and active);
create policy "school updates own" on public.schools for update to authenticated
  using (user_id = auth.uid() and active) with check (user_id = auth.uid() and active);

-- prevent school users from changing protected columns
create or replace function public.protect_school_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') and auth.uid() is not null then
    new.code := old.code; new.username := old.username; new.user_id := old.user_id; new.active := old.active;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger schools_protect before update on public.schools for each row execute function public.protect_school_columns();

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  visit_date date not null default current_date,
  principal_name text not null default '',
  officer_name text not null default '',
  items jsonb not null default '{}'::jsonb,
  notes text not null default '',
  recommendations text not null default '',
  actions text not null default '',
  next_followup date,
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.visits to authenticated;
grant all on public.visits to service_role;
alter table public.visits enable row level security;
create policy "admin all visits" on public.visits for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "school reads own visits" on public.visits for select to authenticated
  using (school_id = public.my_school_id());

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  kind text not null default 'announcement',
  target_all boolean not null default true,
  target_school_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "admin all ann" on public.announcements for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "school reads targeted ann" on public.announcements for select to authenticated
  using (public.my_school_id() is not null and (target_all or public.my_school_id() = any(target_school_ids)));

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  body text not null,
  created_by_name text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.feedback to authenticated;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "admin all feedback" on public.feedback for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "school reads own feedback" on public.feedback for select to authenticated
  using (school_id = public.my_school_id());

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.schools(id) on delete cascade,
  action text not null,
  by_name text,
  created_at timestamptz not null default now()
);
grant select, insert on public.activity_log to authenticated;
grant all on public.activity_log to service_role;
alter table public.activity_log enable row level security;
create policy "admin reads log" on public.activity_log for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
create policy "insert own log" on public.activity_log for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') or school_id = public.my_school_id());

-- storage policies: bucket 'attachments', path <school_id>/...
create policy "attachments admin all" on storage.objects for all to authenticated
  using (bucket_id = 'attachments' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'attachments' and public.has_role(auth.uid(), 'admin'));
create policy "attachments school own" on storage.objects for all to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.my_school_id()::text)
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.my_school_id()::text);
