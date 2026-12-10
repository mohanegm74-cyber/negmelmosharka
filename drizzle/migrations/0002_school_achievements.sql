create table public.school_achievements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  supporter_name text not null default '',
  notice_number text not null default '',
  notice_date date,
  activity_name text not null default '',
  goal text not null default 'النهوض بالعملية التعليمية',
  ben_schools integer not null default 0,
  ben_teachers integer not null default 0,
  ben_students integer not null default 0,
  ben_parents integer not null default 0,
  funding_amount numeric not null default 0,
  funder text not null default '',
  place text not null default '',
  duration text not null default '',
  start_date date,
  end_date date,
  submitted_at timestamptz,
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.school_achievements(school_id);
alter table public.school_achievements enable row level security;
grant select, insert, update, delete on public.school_achievements to authenticated;
create policy "admin all achievements" on public.school_achievements for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "school manages own achievements" on public.school_achievements for all to authenticated
  using (school_id = public.my_school_id()) with check (school_id = public.my_school_id());