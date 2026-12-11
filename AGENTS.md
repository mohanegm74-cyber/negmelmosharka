<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Official footer data is returned by the authenticated `footer_settings` RPC as an allowlisted projection; district overrides apply only to its own district and schools — why: shared official information must not expose school files or widen settings-table access.
- Official field keys and footer scope logic live in `src/lib/official-settings.ts` — why: both settings forms and all footers use consistent labels and level rules.
- Logins are username-based: usernames map to synthetic emails via `usernameToEmail` in src/lib/domain.ts; public signup is disabled and accounts are created only by admin server functions (src/lib/admin.functions.ts) — why: schools get admin-controlled credentials.
- Roles live in `user_roles` (admin/school); RLS restricts schools to their own row via `my_school_id()` — why: no school may see another school's data.
- School checklist answers are stored in `schools.data` jsonb keyed by tab keys from `TABS`; completion % is computed by `computeStats` — why: one source of truth for progress on both sides.
- Browser code imports `supabase` from `@/lib/sb`, which keeps separate admin/school sessions (chosen by URL path) — why: admin and school member can be signed in at once in one browser.
- School passwords are generated server-side and mirrored in admin-only `school_credentials` — why: admins must always see each school's current password.
- School achievements (بيان إنجازات المشاركة) are rows in `school_achievements` (one per activity), fields defined once in src/lib/achievements.ts `ACH_FIELDS` — why: admin sheets, Excel and print all share one column definition; they are excluded from checklist completion %.
- Three levels: school -> district (role `admin`, row in `districts`, scoped by `my_district_id()`) -> directorate (role `directorate`) — why: each district sees only its schools.
- The directorate never reads school tables; it sees only `district_reports` snapshots (built by `buildDistrictReport` in src/lib/hierarchy.ts), including allowlisted detailed achievement rows that districts send; achievement aggregation uses the latest snapshot per district and treats older snapshots as missing detail — why: data flows school → district → directorate without double counting.
- School settings reuse SchoolFile's existing basic fields and autosave; academic year is a separate schools column excluded from checklist scoring — why: settings and school files stay consistent without changing completion rules.
- District accounts are created by directorate server functions (src/lib/directorate.functions.ts) and passwords mirrored in directorate-only `district_credentials` — why: the directorate manages district logins.
- Department members live in `department_members` (scoped by `my_district_id()`); district plan images (many, tagged by month) are rows in `district_plans` with files in private bucket `district-plans/<district_id>/` (legacy `districts.plan_image_path` kept); both reach the directorate only via report payload (`members`, `plans`) — why: keep school → district → directorate flow.
- Deleting a district (directorate `deleteDistricts`) refuses districts that still own schools — why: never lose school data.
- School staff extras (principal_phone, deputy_name, deputy_phone) are schools columns outside BASIC_FIELDS — why: not counted in completion %.
- The school portal has no separate file view: AppShell sidebar items are the SchoolFile tabs (`SCHOOL_TABS`, selected by `?tab=`) — why: one dashboard with tabs on the right.
