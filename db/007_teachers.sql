-- Санжол: several teachers in one school. Run after 006_progress.sql (safe to run again).
-- The admin makes an invite code; a new teacher signs up, enters the code and joins the school.
-- A teacher sees only the groups they created; the admin sees every group and every teacher.

create table if not exists invites (code text primary key, school_id uuid not null references schools(id) on delete cascade, created_by uuid not null, expires_at timestamptz not null default now() + interval '7 days', used_by uuid, created_at timestamptz not null default now());
alter table invites enable row level security; revoke all on invites from anon, authenticated;

create or replace function acct_staff_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and role in ('admin','teacher')
$$;

-- groups the signed-in staff member may see: all for the admin, only own for a teacher
create or replace function acct_scope() returns setof uuid language sql stable security definer set search_path = public as $$
  select g.id from groups g join profiles p on p.school_id = g.school_id and p.id = auth.uid()
  where p.role = 'admin' or (p.role = 'teacher' and g.teacher_id = auth.uid())
$$;

create or replace function acct_invite_create() returns text language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can invite'; end if;
  if (select count(*) from invites where school_id = sid and used_by is null and expires_at > now()) >= 20 then raise exception 'too many open invites'; end if;
  loop c := ''; for k in 1..8 loop c := c || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop; exit when not exists (select 1 from invites where code = c); end loop;
  insert into invites(code, school_id, created_by) values (c, sid, auth.uid());
  return c;
end $$;

create or replace function acct_join(p_code text, p_name text) returns json language plpgsql security definer set search_path = public as $$
declare i invites%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from profiles where id = auth.uid()) then return acct_me(); end if;
  select * into i from invites where code = upper(trim(p_code)) and used_by is null and expires_at > now() for update;
  if not found then raise exception 'invite not valid'; end if;
  insert into profiles(id, school_id, role, display_name) values (auth.uid(), i.school_id, 'teacher', left(trim(coalesce(p_name, '')), 60));
  update invites set used_by = auth.uid() where code = i.code;
  return acct_me();
end $$;

create or replace function acct_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); r text := acct_staff_role();
begin
  if sid is null then return 'null'::json; end if;
  return json_build_object('me', acct_me(),
    'groups', coalesce((select json_agg(json_build_object('id', g.id, 'name', g.name, 'teacher', (select display_name from profiles where id = g.teacher_id),
      'students', coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'activation', s.activation, 'claimed', s.auth_user_id is not null, 'name', s.display_name) order by s.num) from students s where s.group_id = g.id), '[]'::json)) order by g.created_at)
      from groups g where g.id in (select acct_scope())), '[]'::json),
    'teachers', case when r = 'admin' then coalesce((select json_agg(json_build_object('name', p.display_name, 'role', p.role, 'groups', (select count(*) from groups g where g.teacher_id = p.id)) order by p.created_at) from profiles p where p.school_id = sid and p.role in ('admin','teacher')), '[]'::json) else null end);
end $$;

create or replace function acct_reports() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'group', g.name, 'name', s.display_name, 'd', r.d, 'p', r.payload) order by r.d)
    from progress_reports r join students s on s.id = r.student_id join groups g on g.id = s.group_id where g.id in (select acct_scope()) and r.d >= current_date - 150), '[]'::json);
end $$;

-- a teacher may only add students to their own groups (the admin to any group of the school)
create or replace function acct_roster_add(p_group uuid, p_count int, p_names jsonb default null) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); n int; i int; u text; a text; nm text; out json[] := '{}'; stid uuid; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if sid is null then raise exception 'not allowed'; end if;
  if p_group not in (select acct_scope()) then raise exception 'group not found'; end if;
  if p_count < 1 or p_count > 60 then raise exception 'count 1-60'; end if;
  select coalesce(max(num), 0) into n from students where group_id = p_group;
  for i in 1..p_count loop
    loop u := 's' || lpad((floor(random() * 90000) + 10000)::int::text, 5, '0'); exit when not exists (select 1 from students where username = u); end loop;
    a := ''; for k in 1..6 loop a := a || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop;
    nm := nullif(left(trim(coalesce(p_names ->> (i - 1), '')), 60), '');
    insert into students(school_id, group_id, num, username, activation, display_name) values (sid, p_group, n + i, u, a, nm) returning id into stid;
    out := out || json_build_object('id', stid, 'num', n + i, 'username', u, 'activation', a)::json;
  end loop;
  return to_json(out);
end $$;

revoke all on function acct_staff_role(), acct_scope(), acct_invite_create(), acct_join(text, text) from public;
grant execute on function acct_invite_create(), acct_join(text, text) to authenticated;
