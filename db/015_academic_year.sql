-- Санжол: academic year switch. Run after 014_owner.sql (safe to run again).
-- Nothing is deleted: an archived group is only hidden from the daily lists; its students, cards and reports stay and it can be restored.
alter table groups add column if not exists archived_at timestamptz;
alter table groups add column if not exists year_label text;
create table if not exists school_years (id uuid primary key default gen_random_uuid(), school_id uuid not null references schools(id) on delete cascade, label text not null, created_at timestamptz not null default now(), summary jsonb not null default '{}'::jsonb);
alter table school_years enable row level security; revoke all on school_years from anon, authenticated;

-- archived groups drop out of every list and report that uses the scope
create or replace function acct_scope() returns setof uuid language sql stable security definer set search_path = public as $$
  select g.id from groups g join profiles p on p.school_id = g.school_id and p.id = auth.uid()
  where g.archived_at is null and (p.role in ('admin','director') or (p.role = 'teacher' and g.teacher_id = auth.uid()))
$$;
-- the 100-group limit counts only active groups
create or replace function acct_group_add(p_name text) returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); gid uuid;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if (select count(*) from groups where school_id = sid and archived_at is null) >= 100 then raise exception 'too many groups'; end if;
  insert into groups(school_id, name, teacher_id) values (sid, left(trim(p_name), 40), auth.uid()) returning id into gid;
  return gid;
end $$;

-- admin only. p_actions = [{"id": "<group>", "action": "up"|"keep"|"archive", "name": "<new name for up>"}]
create or replace function acct_year_rollover(p_label text, p_actions jsonb) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); a jsonb; gid uuid; act text; nm text; up int := 0; ar int := 0; kp int := 0; moved int := 0;
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  if char_length(trim(coalesce(p_label, ''))) < 3 then raise exception 'label too short'; end if;
  if jsonb_typeof(p_actions) <> 'array' or jsonb_array_length(p_actions) > 100 then raise exception 'bad actions'; end if;
  for a in select * from jsonb_array_elements(p_actions) loop
    gid := (a ->> 'id')::uuid; act := a ->> 'action';
    if not exists (select 1 from groups where id = gid and school_id = sid and archived_at is null) then raise exception 'group not found'; end if;
    if act = 'archive' then update groups set archived_at = now(), year_label = left(trim(p_label), 30) where id = gid; ar := ar + 1;
    elsif act = 'up' then nm := left(trim(coalesce(a ->> 'name', '')), 40); if nm = '' then raise exception 'name needed'; end if;
      update groups set name = nm where id = gid; up := up + 1; moved := moved + (select count(*) from students where group_id = gid);
    elsif act = 'keep' then kp := kp + 1;
    else raise exception 'bad action'; end if;
  end loop;
  insert into school_years(school_id, label, summary) values (sid, left(trim(p_label), 30), json_build_object('up', up, 'archived', ar, 'kept', kp, 'students_moved', moved)::jsonb);
  return json_build_object('up', up, 'archived', ar, 'kept', kp, 'students_moved', moved);
end $$;

-- the archive: names and sizes only; restoring is one click
create or replace function acct_archived() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'name', g.name, 'year', g.year_label, 'archived', g.archived_at, 'students', (select count(*) from students s where s.group_id = g.id)) order by g.archived_at desc)
    from groups g where g.school_id = sid and g.archived_at is not null and (acct_staff_role() in ('admin','director') or g.teacher_id = auth.uid())), '[]'::json);
end $$;
create or replace function acct_group_restore(p_group uuid) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  update groups set archived_at = null, year_label = null where id = p_group and school_id = sid and archived_at is not null;
  if not found then raise exception 'group not found'; end if;
  return json_build_object('ok', true);
end $$;

revoke all on function acct_year_rollover(text, jsonb), acct_archived(), acct_group_restore(uuid) from public;
grant execute on function acct_year_rollover(text, jsonb), acct_archived(), acct_group_restore(uuid) to authenticated;
