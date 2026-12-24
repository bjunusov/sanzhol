-- Sanzhol core tables. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Contains no secrets. Every table carries school_id so more schools can be added later.
create table if not exists schools (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz default now());

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references schools(id),
  role text not null check (role in ('student','teacher','admin')),
  display_name text not null,
  created_at timestamptz default now());

create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  name text not null,
  teacher_id uuid references profiles(id));

create table if not exists students (
  id uuid primary key references profiles(id) on delete cascade,
  school_id uuid not null references schools(id),
  group_id uuid references groups(id),
  code text unique not null);

create table if not exists progress (
  student_id uuid not null references students(id) on delete cascade,
  school_id uuid not null references schools(id),
  skill_id text not null,
  score int default 0, mastered boolean default false, last_at timestamptz, box int default 0,
  right_n int default 0, asked_n int default 0,
  primary key (student_id, skill_id));

create table if not exists daily (
  student_id uuid not null references students(id) on delete cascade,
  school_id uuid not null references schools(id),
  day date not null, secs int default 0, asked int default 0, right_n int default 0, xp int default 0,
  primary key (student_id, day));

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  group_id uuid references groups(id),
  title text not null, due date, rule jsonb, skills text[] not null, weekly_min int,
  created_at timestamptz default now());

create table if not exists parent_links (
  token text primary key,
  student_id uuid not null references students(id) on delete cascade,
  school_id uuid not null references schools(id),
  revoked boolean default false, created_at timestamptz default now());

-- helper functions used by the access rules
create or replace function my_school() returns uuid language sql stable security definer set search_path = public as $$ select school_id from profiles where id = auth.uid() $$;
create or replace function my_role() returns text language sql stable security definer set search_path = public as $$ select role from profiles where id = auth.uid() $$;

alter table schools enable row level security; alter table profiles enable row level security; alter table groups enable row level security;
alter table students enable row level security; alter table progress enable row level security; alter table daily enable row level security;
alter table assignments enable row level security; alter table parent_links enable row level security;

create policy sch_read on schools for select using (id = my_school());
create policy prof_read on profiles for select using (id = auth.uid() or (school_id = my_school() and my_role() in ('teacher','admin')));
create policy grp_read on groups for select using (school_id = my_school());
create policy grp_write on groups for all using (school_id = my_school() and my_role() in ('teacher','admin')) with check (school_id = my_school());
create policy stu_read on students for select using (id = auth.uid() or (school_id = my_school() and my_role() in ('teacher','admin')));
create policy prg_own on progress for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy prg_staff on progress for select using (school_id = my_school() and my_role() in ('teacher','admin'));
create policy day_own on daily for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy day_staff on daily for select using (school_id = my_school() and my_role() in ('teacher','admin'));
create policy asg_read on assignments for select using (school_id = my_school());
create policy asg_write on assignments for all using (school_id = my_school() and my_role() in ('teacher','admin')) with check (school_id = my_school());
create policy plk_staff on parent_links for all using (school_id = my_school() and my_role() in ('teacher','admin')) with check (school_id = my_school());
