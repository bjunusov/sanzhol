-- Санжол: parent analytics (run after 025; safe to run again). It contains everything of 026_parent_children.sql, so 026 need not be run separately.
-- If 026 is run by mistake after this script, run this one again.
-- 1) from 026: a parent can remove one child; news and calendar say which child they are for
-- 2) a test in the calendar can have TOPICS (ids of curriculum sections); parents see how ready their child is
-- 3) the teacher sees on which days a child's parent page was opened (only student + date; not who opened it, no address, no device); kept 60 days

------------------------------------------------------------------ 1. several children
create or replace function parent_unlink(p_student uuid) returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then raise exception 'not a parent'; end if;
  delete from parent_children where user_id = auth.uid() and student_id = p_student;
  if not found then raise exception 'not your child'; end if;
  return json_build_object('ok', true);
end $$;

create or replace function parent_ann() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'title', a.title, 'body', a.body, 'created', a.created_at, 'whole', a.group_id is null, 'kids', a.kids) order by a.created_at desc)
    from (select n.id, n.title, n.body, n.created_at, n.group_id, array_agg(pc.student_id) as kids
          from announcements n join students s on s.school_id = n.school_id and (n.group_id is null or n.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid()
          where n.expires_at > now() group by n.id order by n.created_at desc limit 10) a), '[]'::json);
end $$;

------------------------------------------------------------------ 2. topics of a test
alter table calendar_events add column if not exists topics text[] not null default '{}';

create or replace function acct_cal_topics(p_id uuid, p_topics text[]) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); t text[] := coalesce(p_topics, '{}');
begin
  if sid is null then raise exception 'not allowed'; end if;
  if cardinality(t) > 20 or exists (select 1 from unnest(t) x where x is null or x !~ '^[a-z0-9-]{1,24}$') then raise exception 'bad topics'; end if;
  update calendar_events set topics = t where id = p_id and school_id = sid and (author_id = auth.uid() or acct_staff_role() = 'admin');
  if not found then raise exception 'not found'; end if;
  return json_build_object('ok', true);
end $$;

create or replace function acct_cal_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'topics', e.topics, 'group', g.name, 'mine', e.author_id = auth.uid()) order by e.starts_on, e.created_at)
    from calendar_events e left join groups g on g.id = e.group_id
    where e.school_id = sid and coalesce(e.ends_on, e.starts_on) >= current_date - 30 and (e.group_id is null or e.group_id in (select acct_scope()))), '[]'::json);
end $$;

create or replace function parent_cal() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'whole', e.group_id is null, 'topics', e.topics, 'kids', e.kids) order by e.starts_on)
    from (select c.id, c.title, c.note, c.kind, c.starts_on, c.ends_on, c.group_id, c.topics, array_agg(pc.student_id) as kids
          from calendar_events c join students s on s.school_id = c.school_id and (c.group_id is null or c.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid()
          where coalesce(c.ends_on, c.starts_on) >= current_date and c.starts_on <= current_date + 90 group by c.id order by c.starts_on limit 30) e), '[]'::json);
end $$;

-- the next tests of one child that have topics (used only inside the two functions below)
create or replace function child_tests(p_student uuid) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('title', e.title, 'start', e.starts_on, 'topics', e.topics) order by e.starts_on), '[]'::json)
  from (select c.title, c.starts_on, c.topics from calendar_events c join students s on s.id = p_student and s.school_id = c.school_id and (c.group_id is null or c.group_id = s.group_id)
        where c.kind in ('test', 'exam', 'olympiad') and cardinality(c.topics) > 0 and c.starts_on >= current_date and c.starts_on <= current_date + 30 order by c.starts_on limit 3) e
$$;

create or replace function parent_view(p_token text) returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  if p_token is null or length(p_token) <> 24 then return null; end if;
  select id into sid from students where parent_token = p_token and parent_token_at > now() - interval '365 days';
  if sid is null then return null; end if;
  return json_build_object('tests', child_tests(sid), 'reports', coalesce((select json_agg(json_build_object('d', r.d, 'p', r.payload) order by r.d)
    from progress_reports r where r.student_id = sid and r.d >= current_date - 60), '[]'::json));
end $$;

create or replace function parent_children() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then raise exception 'not a parent'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'group', g.name, 'tests', child_tests(s.id), 'reports', coalesce((select json_agg(json_build_object('d', r.d, 'p', r.payload) order by r.d) from progress_reports r where r.student_id = s.id and r.d >= current_date - 60), '[]'::json)) order by pc.added)
    from parent_children pc join students s on s.id = pc.student_id join groups g on g.id = s.group_id where pc.user_id = auth.uid()), '[]'::json);
end $$;

------------------------------------------------------------------ 3. on which days a parent page was opened
create table if not exists parent_seen (student_id uuid not null references students(id) on delete cascade, d date not null default current_date, primary key (student_id, d));
alter table parent_seen enable row level security; revoke all on parent_seen from anon, authenticated;
create table if not exists parent_seen_start (one boolean primary key default true check (one), d date not null default current_date);
alter table parent_seen_start enable row level security; revoke all on parent_seen_start from anon, authenticated;
insert into parent_seen_start default values on conflict do nothing;

-- called by the parent page. A signed-in teacher or student who opens the link is not counted
create or replace function parent_seen_mark(p_token text default null, p_student uuid default null) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if auth.uid() is not null and (exists (select 1 from profiles where id = auth.uid() and role <> 'parent') or exists (select 1 from students where auth_user_id = auth.uid())) then return json_build_object('ok', false); end if;
  if p_student is not null then select student_id into sid from parent_children where user_id = auth.uid() and student_id = p_student;
  elsif length(p_token) = 24 then select id into sid from students where parent_token = p_token and parent_token_at > now() - interval '365 days'; end if;
  if sid is null then return json_build_object('ok', false); end if;
  insert into parent_seen(student_id) values (sid) on conflict do nothing;
  delete from parent_seen where student_id = sid and d < current_date - 60;
  return json_build_object('ok', true);
end $$;

-- teacher/admin: for the students of their groups: last day and number of days in the last 7
create or replace function acct_parent_seen() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  return json_build_object('since', (select d from parent_seen_start), 'rows', coalesce((select json_agg(json_build_object('id', x.student_id, 'last', x.l, 'week', x.w))
    from (select p.student_id, max(p.d) as l, count(*) filter (where p.d > current_date - 7) as w from parent_seen p join students s on s.id = p.student_id where s.group_id in (select acct_scope()) and p.d >= current_date - 60 group by 1) x), '[]'::json));
end $$;

revoke all on function parent_unlink(uuid), parent_ann(), parent_cal(), acct_cal_topics(uuid, text[]), acct_cal_list(), child_tests(uuid), parent_view(text), parent_children(), parent_seen_mark(text, uuid), acct_parent_seen() from public, anon, authenticated;
grant execute on function parent_unlink(uuid), parent_ann(), parent_cal(), acct_cal_topics(uuid, text[]), acct_cal_list(), parent_children(), acct_parent_seen() to authenticated;
grant execute on function parent_view(text), parent_seen_mark(text, uuid) to anon, authenticated;
