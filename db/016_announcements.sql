-- Санжол: announcements. A teacher/admin posts a short message for one group (or, admin only, the whole school);
-- the students of that group and their parents see it on their home page until it expires. Run after 015 (safe to run again).
create table if not exists announcements (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, group_id uuid references groups(id) on delete cascade,
  author_id uuid not null, title text not null check (char_length(title) between 1 and 80), body text not null default '' check (char_length(body) <= 500),
  created_at timestamptz not null default now(), expires_at timestamptz not null);
alter table announcements enable row level security; revoke all on announcements from anon, authenticated;
create index if not exists announcements_school_idx on announcements(school_id, expires_at);

-- staff: post (teacher: only own groups; admin: any group or the whole school with p_group = null)
create or replace function acct_ann_post(p_group uuid, p_title text, p_body text, p_days int default 14) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); id uuid;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if p_group is null then if acct_staff_role() <> 'admin' then raise exception 'only the admin can write to the whole school'; end if;
  else if not exists (select 1 from acct_scope() s where s = p_group) then raise exception 'group not found'; end if; end if;
  if char_length(trim(coalesce(p_title, ''))) < 1 then raise exception 'title needed'; end if;
  if (select count(*) from announcements where school_id = sid and expires_at > now()) >= 60 then raise exception 'too many active announcements'; end if;
  insert into announcements(school_id, group_id, author_id, title, body, expires_at)
    values (sid, p_group, auth.uid(), left(trim(p_title), 80), left(coalesce(p_body, ''), 500), now() + make_interval(days => greatest(1, least(coalesce(p_days, 14), 60)))) returning announcements.id into id;
  return json_build_object('id', id);
end $$;

create or replace function acct_ann_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'title', a.title, 'body', a.body, 'group', g.name, 'created', a.created_at, 'expires', a.expires_at, 'mine', a.author_id = auth.uid(), 'active', a.expires_at > now()) order by a.created_at desc)
    from (select * from announcements where school_id = sid and created_at > now() - interval '120 days') a left join groups g on g.id = a.group_id
    where a.group_id is null or a.group_id in (select acct_scope())), '[]'::json);
end $$;

-- end an announcement now (it stays in the list as finished): its author or the admin
create or replace function acct_ann_end(p_id uuid) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  update announcements set expires_at = now() where id = p_id and school_id = sid and (author_id = auth.uid() or acct_staff_role() = 'admin');
  if not found then raise exception 'not found'; end if;
  return json_build_object('ok', true);
end $$;

-- student: own group + whole school, still active, newest first
create or replace function stu_ann() returns json language plpgsql stable security definer set search_path = public as $$
declare st students%rowtype;
begin
  select * into st from students where auth_user_id = auth.uid();
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'title', a.title, 'body', a.body, 'created', a.created_at, 'whole', a.group_id is null) order by a.created_at desc)
    from (select * from announcements where school_id = st.school_id and expires_at > now() and (group_id is null or group_id = st.group_id) order by created_at desc limit 10) a), '[]'::json);
end $$;

-- parent: announcements for the groups of the linked children (no child is named)
create or replace function parent_ann() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'title', a.title, 'body', a.body, 'created', a.created_at, 'whole', a.group_id is null) order by a.created_at desc)
    from (select distinct a.* from announcements a join students s on s.school_id = a.school_id and (a.group_id is null or a.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid() where a.expires_at > now() order by a.created_at desc limit 10) a), '[]'::json);
end $$;

revoke all on function acct_ann_post(uuid, text, text, int), acct_ann_list(), acct_ann_end(uuid), stu_ann(), parent_ann() from public;
grant execute on function acct_ann_post(uuid, text, text, int), acct_ann_list(), acct_ann_end(uuid), stu_ann(), parent_ann() to authenticated;
