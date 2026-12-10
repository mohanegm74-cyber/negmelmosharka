drop policy "admin all achievements" on public.school_achievements;
drop policy "school manages own achievements" on public.school_achievements;
create policy "achievements access" on public.school_achievements for all to authenticated
  using ((select public.has_role((select auth.uid()),'admin')) or school_id = (select public.my_school_id()))
  with check ((select public.has_role((select auth.uid()),'admin')) or school_id = (select public.my_school_id()));