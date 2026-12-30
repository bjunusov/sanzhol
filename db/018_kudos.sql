-- Санжол: praise from the teacher ("Мақтау"). A teacher/admin gives a short praise (effort, progress, help, accuracy, idea, star) to students of their groups;
-- the student sees it on the home page, the parent sees it for the child. Run after 017_calendar.sql (safe to run again).
create table if not exists kudos (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, student_id uuid not null references students(id) on delete cascade,
  author_id uuid not null, kind text not null check (kind in ('effort','progress','help','accuracy','idea','star')), note text not null default '' check (char_length(note) <= 140), created_at timestamptz not null default now());
alter table kudos enable row level security; revoke all on kudos from anon, authenticated;
create index if not exists kudos_student_idx on kudos(student_id, created_at desc);

create or replace function acct_kudos_give(p_students uuid[], p_kind text, p_note text default '') returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); n int := 0;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if p_students is null or coalesce(array_length(p_students, 1), 0) = 0 or array_length(p_students, 1) > 60 then raise exception 'choose 1 to 60 students'; end if;
  if (select count(*) from kudos where author_id = auth.uid() and created_at > now() - interval '1 day') + array_length(p_students, 1) > 300 then raise exception 'daily limit reached'; end if;
  if exists (select 1 from unnest(p_students) x where not exists (select 1 from students s where s.id = x and s.school_id = sid and s.group_id in (select acct_scope()))) then raise exception 'student not found'; end if;
  insert into kudos(school_id, student_id, author_id, kind, note) select sid, x, auth.uid(), p_kind, left(trim(coalesce(p_note, '')), 140) from unnest(p_students) x;
  get diagnostics n = row_count;
  return json_build_object('given', n);
end $$;

-- staff: recent praise for students in their scope (no names: the id and the number only)
create or replace function acct_kudos_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', k.id, 'student', s.id, 'num', s.num, 'group', g.name, 'kind', k.kind, 'note', k.note, 'created', k.created_at, 'mine', k.author_id = auth.uid()) order by k.created_at desc)
    from (select * from kudos where school_id = sid and created_at > now() - interval '60 days' order by created_at desc limit 200) k join students s on s.id = k.student_id join groups g on g.id = s.group_id where s.group_id in (select acct_scope())), '[]'::json);
end $$;

create or replace function stu_kudos() returns json language plpgsql stable security definer set search_path = public as $$
declare st uuid;
begin
  select id into st from students where auth_user_id = auth.uid();
  if st is null then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', k.id, 'kind', k.kind, 'note', k.note, 'created', k.created_at) order by k.created_at desc) from (select * from kudos where student_id = st order by created_at desc limit 20) k), '[]'::json);
end $$;

create or replace function parent_kudos() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', k.id, 'child', k.student_id, 'kind', k.kind, 'note', k.note, 'created', k.created_at) order by k.created_at desc)
    from (select k.* from kudos k join parent_children pc on pc.student_id = k.student_id and pc.user_id = auth.uid() order by k.created_at desc limit 30) k), '[]'::json);
end $$;

revoke all on function acct_kudos_give(uuid[], text, text), acct_kudos_list(), stu_kudos(), parent_kudos() from public;
grant execute on function acct_kudos_give(uuid[], text, text), acct_kudos_list(), stu_kudos(), parent_kudos() to authenticated;
