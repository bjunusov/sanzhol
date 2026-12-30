-- Санжол: platform owner console (read-only overview of all schools and districts, no student data).
-- Run after 013_districts.sql (safe to run again). Then make YOURSELF the owner with ONE separate statement (see the end of this file).
create table if not exists platform_owners (user_id uuid primary key, created_at timestamptz not null default now());
alter table platform_owners enable row level security; revoke all on platform_owners from anon, authenticated;

create or replace function owner_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_owners where user_id = auth.uid())
$$;
create or replace function owner_me() returns json language plpgsql stable security definer set search_path = public as $$
begin if not owner_ok() then return 'null'::json; end if; return json_build_object('owner', true); end $$;

-- everything is counted, nothing is named: school names, district names and numbers only
create or replace function owner_overview() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not owner_ok() then raise exception 'not allowed'; end if;
  return json_build_object(
    'schools', coalesce((select json_agg(x order by x.created desc) from (
      select s.id, s.name, s.created_at as created, d.name as district,
        (select count(*) from groups g where g.school_id = s.id and g.archived_at is null) as groups,
        (select count(*) from profiles p where p.school_id = s.id and p.role in ('admin','teacher','director')) as staff,
        (select count(*) from students st where st.school_id = s.id) as students,
        (select count(*) from students st where st.school_id = s.id and st.auth_user_id is not null) as registered,
        (select count(*) from profiles p where p.school_id = s.id and p.role = 'parent') as parents,
        (select count(distinct r.student_id) from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id and r.d >= current_date - 7) as a7,
        (select count(distinct r.student_id) from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id and r.d >= current_date - 30) as a30,
        (select max(r.d) from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id) as last_d,
        (select count(*) from cloud_tests t where t.school_id = s.id) as tests
      from schools s left join districts d on d.id = s.district_id) x), '[]'::json),
    'districts', coalesce((select json_agg(y order by y.created desc) from (
      select d.id, d.name, d.created_at as created, (select count(*) from schools s where s.district_id = d.id) as schools,
        (select count(*) from district_staff f where f.district_id = d.id) as officers from districts d) y), '[]'::json),
    'weeks', coalesce((select json_agg(w order by w.wk) from (
      select g.wk, (select count(distinct r.student_id) from progress_reports r where r.d > current_date - g.wk * 7 - 7 and r.d <= current_date - g.wk * 7) as active
      from generate_series(0, 11) g(wk)) w), '[]'::json),
    'reports_total', (select count(*) from progress_reports));
end $$;

-- the only write: take a school out of a district (e.g. a district officer left); joining stays the school's own choice
create or replace function owner_school_detach(p_school uuid) returns json language plpgsql security definer set search_path = public as $$
begin
  if not owner_ok() then raise exception 'not allowed'; end if;
  update schools set district_id = null, district_since = null where id = p_school;
  return json_build_object('ok', true);
end $$;

revoke all on function owner_ok(), owner_me(), owner_overview(), owner_school_detach(uuid) from public;
grant execute on function owner_me(), owner_overview(), owner_school_detach(uuid) to authenticated;

-- MAKE YOURSELF OWNER (run this ONE line separately, after you signed up on owner.html; put your own e-mail in place of the words):
--   insert into platform_owners(user_id) select id from auth.users where email = 'PUT-YOUR-EMAIL-HERE' on conflict do nothing;
