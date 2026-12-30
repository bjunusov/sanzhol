-- Санжол: accounts step 7 = parent accounts + read-only "director" role. Run after 009_cloud_tests.sql (safe to run again).
-- Parent: signs up with an e-mail, adds a child with the secret parent link/code the teacher gave (no names in the cloud), sees the child's progress.
-- Director: sees the whole school (dashboards, reports, tests) but cannot change anything. Created with an invite code like a teacher.

alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('admin','teacher','parent','student','director'));
alter table invites add column if not exists role text not null default 'teacher' check (role in ('teacher','director'));

-- who may READ school data: admin, teacher, director (writes keep using acct_staff_school = admin/teacher only)
create or replace function acct_read_school() returns uuid language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid() and role in ('admin','teacher','director')
$$;
create or replace function acct_staff_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and role in ('admin','teacher','director')
$$;
create or replace function acct_scope() returns setof uuid language sql stable security definer set search_path = public as $$
  select g.id from groups g join profiles p on p.school_id = g.school_id and p.id = auth.uid()
  where p.role in ('admin','director') or (p.role = 'teacher' and g.teacher_id = auth.uid())
$$;

drop function if exists acct_invite_create();
create or replace function acct_invite_create(p_role text default 'teacher') returns text language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can invite'; end if;
  if p_role not in ('teacher','director') then raise exception 'bad role'; end if;
  if (select count(*) from invites where school_id = sid and used_by is null and expires_at > now()) >= 20 then raise exception 'too many open invites'; end if;
  loop c := ''; for k in 1..8 loop c := c || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop; exit when not exists (select 1 from invites where code = c); end loop;
  insert into invites(code, school_id, created_by, role) values (c, sid, auth.uid(), p_role);
  return c;
end $$;

create or replace function acct_join(p_code text, p_name text) returns json language plpgsql security definer set search_path = public as $$
declare i invites%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from profiles where id = auth.uid()) then return acct_me(); end if;
  select * into i from invites where code = upper(trim(p_code)) and used_by is null and expires_at > now() for update;
  if not found then raise exception 'invite not valid'; end if;
  insert into profiles(id, school_id, role, display_name) values (auth.uid(), i.school_id, i.role, left(trim(coalesce(p_name, '')), 60));
  update invites set used_by = auth.uid() where code = i.code;
  return acct_me();
end $$;

create or replace function acct_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school(); r text := acct_staff_role();
begin
  if sid is null then return 'null'::json; end if;
  return json_build_object('me', acct_me(),
    'groups', coalesce((select json_agg(json_build_object('id', g.id, 'name', g.name, 'teacher', (select display_name from profiles where id = g.teacher_id),
      'students', coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'activation', case when r = 'director' then null else s.activation end, 'claimed', s.auth_user_id is not null, 'name', s.display_name) order by s.num) from students s where s.group_id = g.id), '[]'::json)) order by g.created_at)
      from groups g where g.id in (select acct_scope())), '[]'::json),
    'teachers', case when r in ('admin','director') then coalesce((select json_agg(json_build_object('name', p.display_name, 'role', p.role, 'groups', (select count(*) from groups g where g.teacher_id = p.id)) order by p.created_at) from profiles p where p.school_id = sid and p.role in ('admin','teacher','director')), '[]'::json) else null end);
end $$;

create or replace function acct_reports() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_read_school() is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'group', g.name, 'name', s.display_name, 'd', r.d, 'p', r.payload) order by r.d)
    from progress_reports r join students s on s.id = r.student_id join groups g on g.id = s.group_id where g.id in (select acct_scope()) and r.d >= current_date - 150), '[]'::json);
end $$;

create or replace function acct_test_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('code', t.code, 'title', t.title, 'created', t.created_at, 'n', jsonb_array_length(t.payload -> 'q'),
    'subs', (select count(*) from test_submissions s join students st on st.id = s.student_id where s.code = t.code and st.group_id in (select acct_scope()))) order by t.created_at desc)
    from cloud_tests t where t.school_id = sid), '[]'::json);
end $$;

create or replace function acct_test_results(p_code text) returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school(); t cloud_tests%rowtype;
begin
  if sid is null then raise exception 'not allowed'; end if;
  select * into t from cloud_tests where code = upper(p_code) and school_id = sid;
  if not found then raise exception 'no such test'; end if;
  return json_build_object('title', t.title, 'key', t.key, 'skills', t.skills, 'subs', coalesce((select json_agg(json_build_object('id', st.id, 'num', st.num, 'group', g.name, 'answers', s.answers, 'score', s.score, 'd', s.d) order by g.name, st.num)
    from test_submissions s join students st on st.id = s.student_id join groups g on g.id = st.group_id where s.code = t.code and st.group_id in (select acct_scope())), '[]'::json));
end $$;

-- ---- parents
create table if not exists parent_children (user_id uuid not null, student_id uuid not null references students(id) on delete cascade, added timestamptz not null default now(), primary key (user_id, student_id));
alter table parent_children enable row level security; revoke all on parent_children from anon, authenticated;

-- a signed-in person adds a child with the secret parent token (the 24 characters in the teacher's link after t=)
create or replace function parent_claim(p_token text) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype; r text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_token is null or length(trim(p_token)) <> 24 then raise exception 'bad code'; end if;
  select * into s from students where parent_token = trim(p_token);
  if not found then raise exception 'bad code'; end if;
  select role into r from profiles where id = auth.uid();
  if r is not null and r <> 'parent' then raise exception 'this account is not a parent account'; end if;
  if exists (select 1 from students where auth_user_id = auth.uid()) then raise exception 'this account is not a parent account'; end if;
  if r is null then insert into profiles(id, school_id, role, display_name) values (auth.uid(), s.school_id, 'parent', ''); end if;
  insert into parent_children(user_id, student_id) values (auth.uid(), s.id) on conflict do nothing;
  return json_build_object('id', s.id, 'num', s.num);
end $$;

-- the parent's children with their last 60 days of reports (no names)
create or replace function parent_children() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then raise exception 'not a parent'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'group', g.name, 'reports', coalesce((select json_agg(json_build_object('d', r.d, 'p', r.payload) order by r.d) from progress_reports r where r.student_id = s.id and r.d >= current_date - 60), '[]'::json)) order by pc.added)
    from parent_children pc join students s on s.id = pc.student_id join groups g on g.id = s.group_id where pc.user_id = auth.uid()), '[]'::json);
end $$;

-- teacher/admin: a new token for one student; the old link stops working AND parent accounts linked to that child are removed
create or replace function acct_parent_reset(p_student uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24);
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  update students set parent_token = t where id = p_student and group_id in (select acct_scope());
  if not found then raise exception 'not allowed'; end if;
  delete from parent_children where student_id = p_student;
  return t;
end $$;

revoke all on function acct_read_school(), acct_invite_create(text), parent_claim(text), parent_children(), acct_reports(), acct_test_list(), acct_test_results(text), acct_overview(), acct_join(text, text), acct_parent_reset(uuid) from public;
grant execute on function acct_invite_create(text), acct_reports(), acct_test_list(), acct_test_results(text), acct_overview(), acct_join(text, text), acct_parent_reset(uuid), parent_claim(text), parent_children() to authenticated;
