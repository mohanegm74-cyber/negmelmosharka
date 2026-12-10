create or replace function public.protect_district_columns() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null and coalesce(auth.role(),'') <> 'service_role' and not public.has_role(auth.uid(), 'directorate') then
    new.name := old.name; new.username := old.username; new.user_id := old.user_id; new.active := old.active;
  end if;
  new.updated_at := now();
  return new;
end $$;
update public.districts d set username = split_part(u.email,'@',1) from auth.users u where u.id = d.user_id and d.username <> split_part(u.email,'@',1);