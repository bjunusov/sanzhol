-- Санжол: accounts step 1 = teacher sign-in, school, groups, class lists (students are created here, they sign in in step 2).
-- Run once in Supabase SQL Editor (safe to run again). Needs Supabase Auth (built in).
-- Security: tables have row-level security ON and NO direct access for the public key. Everything goes through the
-- functions below, which look at who is signed in (auth.uid()) and which school they belong to.

create table if not exists schools  (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table if not exists profiles (id uuid primary key, school_id uuid not null references schools(id) on delete cascade, role text not null check (role in ('admin','teacher','parent','student')), display_name text not null default '', created_at timestamptz not null default now());
create table if not exists groups   (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, name text not null check (char_length(name) between 1 and 40), teacher_id uuid not null, created_at timestamptz not null default now());
create table if not exists students (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, group_id uuid not null references groups(id) on delete cascade,
  num int not null, username text not null unique, activation text, auth_user_id uuid unique, display_name text, created_at timestamptz not null default now());
create index if not exists students_group on students(group_id);
alter table schools enable row level security; alter table profiles enable row level security; alter table groups enable row level security; alter table students enable row level security;
revoke all on schools, profiles, groups, students from anon, authenticated;

create or replace function acct_staff_school() returns uuid language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid() and role in ('admin','teacher')
$$;

-- first sign-in: create the school; this person becomes its admin (and can teach)
create or replace function acct_setup(p_school text, p_name text) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from profiles where id = auth.uid()) then return acct_me(); end if;
  insert into schools(name) values (left(trim(coalesce(nullif(p_school, ''), 'Санжол')), 80)) returning id into sid;
  insert into profiles(id, school_id, role, display_name) values (auth.uid(), sid, 'admin', left(trim(coalesce(p_name, '')), 60));
  return acct_me();
end $$;

create or replace function acct_me() returns json language sql stable security definer set search_path = public as $$
  select coalesce((select json_build_object('role', p.role, 'name', p.display_name, 'school_id', p.school_id, 'school', s.name) from profiles p join schools s on s.id = p.school_id where p.id = auth.uid()), 'null'::json)
$$;

create or replace function acct_group_add(p_name text) returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); gid uuid;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if (select count(*) from groups where school_id = sid) >= 100 then raise exception 'too many groups'; end if;
  insert into groups(school_id, name, teacher_id) values (sid, left(trim(p_name), 40), auth.uid()) returning id into gid;
  return gid;
end $$;

-- add students to a group; names are NOT sent here (privacy): only how many. Optional names are stored only if the teacher chose to.
create or replace function acct_roster_add(p_group uuid, p_count int, p_names jsonb default null) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); n int; i int; u text; a text; nm text; out json[] := '{}'; sid2 uuid; stid uuid; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if sid is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from groups where id = p_group and school_id = sid) then raise exception 'group not found'; end if;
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

create or replace function acct_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null then return 'null'::json; end if;
  return (select json_build_object('me', acct_me(), 'groups', coalesce((select json_agg(json_build_object('id', g.id, 'name', g.name,
    'students', coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'activation', s.activation, 'claimed', s.auth_user_id is not null, 'name', s.display_name) order by s.num) from students s where s.group_id = g.id), '[]'::json)) order by g.created_at) from groups g where g.school_id = sid), '[]'::json)));
end $$;

revoke all on function acct_staff_school(), acct_setup(text, text), acct_me(), acct_group_add(text), acct_roster_add(uuid, int, jsonb), acct_overview() from public;
grant execute on function acct_setup(text, text), acct_me(), acct_group_add(text), acct_roster_add(uuid, int, jsonb), acct_overview() to authenticated;
