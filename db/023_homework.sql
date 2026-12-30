-- Санжол: homework per group (run after 022; safe to run again).
-- A teacher (or admin) sends a homework to one of their groups: title, a list of skill ids, "N right answers per skill" or "master the skill", a due date, a short note.
-- Students of that group see it on their home page; their parents see title and due date. Completion comes from the students' own reports (no new student data).
-- Skill ids only: no exercise text is stored. Archiving hides an assignment, nothing is deleted.

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  author_id uuid not null,
  title text not null check (char_length(title) between 1 and 80),
  skills text[] not null check (cardinality(skills) between 1 and 40),
  mode text not null default 'n' check (mode in ('n', 'm')),
  n int not null default 5 check (n between 1 and 30),
  due date not null,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index if not exists assignments_group_idx on assignments(group_id, due desc);
alter table assignments enable row level security; revoke all on assignments from anon, authenticated;

-- admin / teacher: send a homework to one of the groups they may use
create or replace function acct_hw_create(p_group uuid, p_title text, p_skills text[], p_mode text, p_n int, p_due date, p_note text default '') returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); gid uuid; x text; new_id uuid;
begin
  if sid is null or acct_staff_role() not in ('admin', 'teacher') then raise exception 'not allowed'; end if;
  select s into gid from acct_scope() s where s = p_group;
  if gid is null then raise exception 'group not found'; end if;
  if char_length(trim(coalesce(p_title, ''))) < 1 then raise exception 'title needed'; end if;
  if p_skills is null or cardinality(p_skills) not between 1 and 40 then raise exception 'choose 1 to 40 skills'; end if;
  foreach x in array p_skills loop if x !~ '^[a-z0-9][a-z0-9-]{1,30}$' then raise exception 'bad skill id'; end if; end loop;
  if p_due is null or p_due < current_date - 1 or p_due > current_date + 365 then raise exception 'bad due date'; end if;
  if (select count(*) from assignments where author_id = auth.uid() and archived_at is null) >= 80 then raise exception 'too many active assignments'; end if;
  insert into assignments(school_id, group_id, author_id, title, skills, mode, n, due, note)
    values (sid, gid, auth.uid(), left(trim(p_title), 80), (select array_agg(distinct v) from unnest(p_skills) v), case when p_mode = 'm' then 'm' else 'n' end,
            greatest(1, least(coalesce(p_n, 5), 30)), p_due, left(coalesce(p_note, ''), 300)) returning id into new_id;
  return json_build_object('id', new_id);
end $$;

-- staff (admin, teacher, director, head): the assignments of the groups they can see (archived ones for 60 days)
create or replace function acct_hw_list() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_read_school() is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'group_id', a.group_id, 'group', g.name, 'title', a.title, 'skills', a.skills, 'mode', a.mode, 'n', a.n,
      'due', a.due, 'note', a.note, 'created', a.created_at, 'archived', a.archived_at is not null, 'mine', a.author_id = auth.uid() or acct_staff_role() = 'admin') order by a.due desc, a.created_at desc)
    from assignments a join groups g on g.id = a.group_id
    where a.group_id in (select acct_scope()) and (a.archived_at is null or a.archived_at > now() - interval '60 days')), '[]'::json);
end $$;

-- the author or the admin hides an assignment
create or replace function acct_hw_archive(p_id uuid) returns json language plpgsql security definer set search_path = public as $$
begin
  if acct_staff_role() not in ('admin', 'teacher') then raise exception 'not allowed'; end if;
  update assignments set archived_at = now() where id = p_id and archived_at is null and group_id in (select acct_scope()) and (author_id = auth.uid() or acct_staff_role() = 'admin');
  if not found then raise exception 'not allowed'; end if;
  return json_build_object('ok', true);
end $$;

-- the signed-in student: active assignments of their group, in the same shape the homework page of the app uses
create or replace function stu_hw() returns json language plpgsql stable security definer set search_path = public as $$
declare st students%rowtype;
begin
  select * into st from students where auth_user_id = auth.uid();
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 't', a.title, 'g', g.name, 'd', a.due, 'm', a.mode, 'n', a.n, 'sk', a.skills, 'note', a.note) order by a.due, a.created_at)
    from assignments a join groups g on g.id = a.group_id
    where a.group_id = st.group_id and a.archived_at is null and a.due >= current_date - 14), '[]'::json);
end $$;

-- the signed-in parent: title, due date and size of the active assignments of each linked child's group (no progress)
create or replace function parent_hw() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('child', x.child, 'id', x.id, 'title', x.title, 'due', x.due, 'skills', x.skills, 'note', x.note) order by x.due)
    from (select pc.student_id as child, a.id, a.title, a.due, cardinality(a.skills) as skills, a.note
          from parent_children pc join students s on s.id = pc.student_id join assignments a on a.group_id = s.group_id
          where pc.user_id = auth.uid() and a.archived_at is null and a.due >= current_date - 14) x), '[]'::json);
end $$;

revoke all on function acct_hw_create(uuid, text, text[], text, int, date, text), acct_hw_list(), acct_hw_archive(uuid), stu_hw(), parent_hw() from public;
grant execute on function acct_hw_create(uuid, text, text[], text, int, date, text), acct_hw_list(), acct_hw_archive(uuid), stu_hw(), parent_hw() to authenticated;
