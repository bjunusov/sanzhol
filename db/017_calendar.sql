-- Санжол: school calendar (tests, olympiads, exams, holidays, deadlines). Teacher: own groups; admin: any group or the whole school.
-- Students and parents see what is coming. Run after 016_announcements.sql (safe to run again).
create table if not exists calendar_events (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, group_id uuid references groups(id) on delete cascade,
  author_id uuid not null, title text not null check (char_length(title) between 1 and 80), note text not null default '' check (char_length(note) <= 300),
  kind text not null default 'event' check (kind in ('test','olympiad','exam','holiday','deadline','event')), starts_on date not null, ends_on date check (ends_on is null or ends_on >= starts_on), created_at timestamptz not null default now());
alter table calendar_events enable row level security; revoke all on calendar_events from anon, authenticated;
create index if not exists calendar_events_idx on calendar_events(school_id, starts_on);

create or replace function acct_cal_add(p_group uuid, p_title text, p_kind text, p_start date, p_end date default null, p_note text default '') returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); id uuid;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if p_group is null then if acct_staff_role() <> 'admin' then raise exception 'only the admin can write to the whole school'; end if;
  else if not exists (select 1 from acct_scope() s where s = p_group) then raise exception 'group not found'; end if; end if;
  if char_length(trim(coalesce(p_title, ''))) < 1 then raise exception 'title needed'; end if;
  if p_start is null or p_start < current_date - 1 or p_start > current_date + 800 then raise exception 'bad date'; end if;
  if p_end is not null and (p_end < p_start or p_end > p_start + 60) then raise exception 'bad end date'; end if;
  if (select count(*) from calendar_events where school_id = sid and coalesce(ends_on, starts_on) >= current_date) >= 400 then raise exception 'too many events'; end if;
  insert into calendar_events(school_id, group_id, author_id, title, note, kind, starts_on, ends_on)
    values (sid, p_group, auth.uid(), left(trim(p_title), 80), left(coalesce(p_note, ''), 300), coalesce(nullif(p_kind, ''), 'event'), p_start, p_end) returning calendar_events.id into id;
  return json_build_object('id', id);
end $$;

create or replace function acct_cal_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'group', g.name, 'mine', e.author_id = auth.uid()) order by e.starts_on, e.created_at)
    from calendar_events e left join groups g on g.id = e.group_id
    where e.school_id = sid and coalesce(e.ends_on, e.starts_on) >= current_date - 30 and (e.group_id is null or e.group_id in (select acct_scope()))), '[]'::json);
end $$;

create or replace function acct_cal_delete(p_id uuid) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  delete from calendar_events where id = p_id and school_id = sid and (author_id = auth.uid() or acct_staff_role() = 'admin');
  if not found then raise exception 'not found'; end if;
  return json_build_object('ok', true);
end $$;

-- student: own group + whole school, not finished, next 90 days
create or replace function stu_cal() returns json language plpgsql stable security definer set search_path = public as $$
declare st students%rowtype;
begin
  select * into st from students where auth_user_id = auth.uid();
  if not found then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'whole', e.group_id is null) order by e.starts_on)
    from (select * from calendar_events where school_id = st.school_id and (group_id is null or group_id = st.group_id) and coalesce(ends_on, starts_on) >= current_date and starts_on <= current_date + 90 order by starts_on limit 30) e), '[]'::json);
end $$;

create or replace function parent_cal() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'whole', e.group_id is null) order by e.starts_on)
    from (select distinct e.* from calendar_events e join students s on s.school_id = e.school_id and (e.group_id is null or e.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid()
          where coalesce(e.ends_on, e.starts_on) >= current_date and e.starts_on <= current_date + 90 order by e.starts_on limit 30) e), '[]'::json);
end $$;

revoke all on function acct_cal_add(uuid, text, text, date, date, text), acct_cal_list(), acct_cal_delete(uuid), stu_cal(), parent_cal() from public;
grant execute on function acct_cal_add(uuid, text, text, date, date, text), acct_cal_list(), acct_cal_delete(uuid), stu_cal(), parent_cal() to authenticated;
