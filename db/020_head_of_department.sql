-- Санжол: "head of department" (пән жетекшісі) = a read-only staff role that sees only the groups of the teachers the school admin assigns.
-- Like the director it cannot change anything and does not see students' first-login codes. Run after 019 (safe to run again).
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('admin','teacher','parent','student','director','head'));
alter table invites drop constraint if exists invites_role_check;
alter table invites add constraint invites_role_check check (role in ('teacher','director','head'));

create table if not exists head_supervision (
  head_id uuid not null, teacher_id uuid not null, school_id uuid not null references schools(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (head_id, teacher_id)
);
alter table head_supervision enable row level security; revoke all on head_supervision from anon, authenticated;

-- who may READ school data: admin, teacher, director, head (writes keep using acct_staff_school = admin/teacher only)
create or replace function acct_read_school() returns uuid language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid() and role in ('admin','teacher','director','head')
$$;
create or replace function acct_staff_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and role in ('admin','teacher','director','head')
$$;
-- the head sees the groups of the assigned teachers (and any group of their own)
create or replace function acct_scope() returns setof uuid language sql stable security definer set search_path = public as $$
  select g.id from groups g join profiles p on p.school_id = g.school_id and p.id = auth.uid()
  where g.archived_at is null and (p.role in ('admin','director') or (p.role = 'teacher' and g.teacher_id = auth.uid())
    or (p.role = 'head' and (g.teacher_id = auth.uid() or g.teacher_id in (select h.teacher_id from head_supervision h where h.head_id = auth.uid()))))
$$;

create or replace function acct_invite_create(p_role text default 'teacher') returns text language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can invite'; end if;
  if p_role not in ('teacher','director','head') then raise exception 'bad role'; end if;
  if (select count(*) from invites where school_id = sid and used_by is null and expires_at > now()) >= 20 then raise exception 'too many open invites'; end if;
  loop c := ''; for k in 1..8 loop c := c || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop; exit when not exists (select 1 from invites where code = c); end loop;
  insert into invites(code, school_id, created_by, role) values (c, sid, auth.uid(), p_role);
  return c;
end $$;

-- same as before, but the head is read-only like the director (no first-login codes) and sees only the assigned teachers in the staff list
create or replace function acct_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school(); r text := acct_staff_role();
begin
  if sid is null then return 'null'::json; end if;
  return json_build_object('me', acct_me(),
    'groups', coalesce((select json_agg(json_build_object('id', g.id, 'name', g.name, 'teacher', (select display_name from profiles where id = g.teacher_id),
      'students', coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'activation', case when r in ('director','head') then null else s.activation end, 'claimed', s.auth_user_id is not null, 'name', s.display_name) order by s.num) from students s where s.group_id = g.id), '[]'::json)) order by g.created_at)
      from groups g where g.id in (select acct_scope())), '[]'::json),
    'teachers', case when r in ('admin','director') then coalesce((select json_agg(json_build_object('name', p.display_name, 'role', p.role, 'groups', (select count(*) from groups g where g.teacher_id = p.id)) order by p.created_at) from profiles p where p.school_id = sid and p.role in ('admin','teacher','director','head')), '[]'::json)
      when r = 'head' then coalesce((select json_agg(json_build_object('name', p.display_name, 'role', p.role, 'groups', (select count(*) from groups g where g.teacher_id = p.id)) order by p.created_at) from profiles p where p.school_id = sid and p.id in (select h.teacher_id from head_supervision h where h.head_id = auth.uid())), '[]'::json)
      else null end);
end $$;

-- admin only: who is a head, which teachers each supervises, and the list of teachers to choose from
create or replace function acct_head_people() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  return json_build_object(
    'heads', coalesce((select json_agg(json_build_object('id', p.id, 'name', p.display_name, 'teachers', coalesce((select json_agg(h.teacher_id) from head_supervision h where h.head_id = p.id), '[]'::json)) order by p.created_at) from profiles p where p.school_id = sid and p.role = 'head'), '[]'::json),
    'teachers', coalesce((select json_agg(json_build_object('id', p.id, 'name', p.display_name, 'groups', (select count(*) from groups g where g.teacher_id = p.id and g.archived_at is null)) order by p.display_name) from profiles p where p.school_id = sid and p.role in ('teacher','admin')), '[]'::json));
end $$;

-- admin only: replace the list of teachers one head supervises
create or replace function acct_head_set(p_head uuid, p_teachers uuid[]) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); t uuid;
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  if not exists (select 1 from profiles where id = p_head and school_id = sid and role = 'head') then raise exception 'not a head of this school'; end if;
  if coalesce(array_length(p_teachers, 1), 0) > 60 then raise exception 'too many'; end if;
  foreach t in array coalesce(p_teachers, '{}') loop
    if not exists (select 1 from profiles where id = t and school_id = sid and role in ('teacher','admin')) then raise exception 'not a teacher of this school'; end if;
  end loop;
  delete from head_supervision where head_id = p_head;
  insert into head_supervision(head_id, teacher_id, school_id) select p_head, x, sid from (select distinct unnest(coalesce(p_teachers, '{}')) as x) q;
  return json_build_object('ok', true, 'teachers', (select count(*) from head_supervision where head_id = p_head));
end $$;

revoke all on function acct_invite_create(text), acct_head_people(), acct_head_set(uuid, uuid[]) from public;
grant execute on function acct_invite_create(text), acct_head_people(), acct_head_set(uuid, uuid[]) to authenticated;
