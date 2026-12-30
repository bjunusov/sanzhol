-- Санжол: consent records (run after 021; safe to run again).
-- Who agreed to what and when, per student. No names are stored: only the student reference, the kind of consent, the form version and the date.
--  student_ack   : the student ticked "my parent / legal guardian agreed" when registering with the card
--  parent_online : the parent ticked the agreement when adding the child to the parent account
--  parent_paper  : the teacher/admin recorded a signed paper (or message) consent from the parent
-- Withdrawing marks all active records of the student as withdrawn (the records stay as history). It does NOT delete data by itself.

create table if not exists consent_records (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  kind text not null check (kind in ('student_ack', 'parent_online', 'parent_paper')),
  version text not null check (char_length(version) between 1 and 40),
  recorded_by uuid,
  note text not null default '' check (char_length(note) <= 100),
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index if not exists consent_records_student on consent_records(student_id, created_at desc);
alter table consent_records enable row level security; revoke all on consent_records from anon, authenticated;

-- a signed-in student confirms for themselves (called right after the card is activated)
create or replace function consent_student_ack(p_version text) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into s from students where auth_user_id = auth.uid();
  if not found then raise exception 'not a student'; end if;
  if not exists (select 1 from consent_records where student_id = s.id and kind = 'student_ack' and version = p_version and withdrawn_at is null) then
    insert into consent_records(school_id, student_id, kind, version, recorded_by) values (s.school_id, s.id, 'student_ack', left(p_version, 40), auth.uid());
  end if;
  return json_build_object('ok', true);
end $$;

-- a signed-in parent confirms for a child that is linked to their account
create or replace function consent_parent_ack(p_student uuid, p_version text) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select st.* into s from students st join parent_children pc on pc.student_id = st.id where st.id = p_student and pc.user_id = auth.uid();
  if not found then raise exception 'not your child'; end if;
  if not exists (select 1 from consent_records where student_id = s.id and kind = 'parent_online' and version = p_version and withdrawn_at is null) then
    insert into consent_records(school_id, student_id, kind, version, recorded_by) values (s.school_id, s.id, 'parent_online', left(p_version, 40), auth.uid());
  end if;
  return json_build_object('ok', true);
end $$;

-- staff (admin, teacher, director, head) see the state of every student in their groups, no names
create or replace function acct_consent_list() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_read_school() is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'group', g.name,
      'status', case
        when exists (select 1 from consent_records c where c.student_id = s.id and c.withdrawn_at is null and c.kind in ('parent_online', 'parent_paper')) then 'parent'
        when exists (select 1 from consent_records c where c.student_id = s.id and c.withdrawn_at is null and c.kind = 'student_ack') then 'student'
        when exists (select 1 from consent_records c where c.student_id = s.id and c.withdrawn_at is not null) then 'withdrawn'
        else 'none' end,
      'how', (select string_agg(distinct c.kind, ',') from consent_records c where c.student_id = s.id and c.withdrawn_at is null),
      'since', (select min(c.created_at) from consent_records c where c.student_id = s.id and c.withdrawn_at is null and c.kind in ('parent_online', 'parent_paper')),
      'version', (select c.version from consent_records c where c.student_id = s.id and c.withdrawn_at is null and c.kind in ('parent_online', 'parent_paper') order by c.created_at desc limit 1)
    ) order by g.name, s.num)
    from students s join groups g on g.id = s.group_id where s.group_id in (select acct_scope())), '[]'::json);
end $$;

-- admin / teacher: a signed paper (or message) consent has been received for these students
create or replace function acct_consent_paper(p_students uuid[], p_version text, p_note text default '') returns json language plpgsql security definer set search_path = public as $$
declare n int := 0; s students%rowtype; v uuid;
begin
  if acct_staff_role() not in ('admin', 'teacher') then raise exception 'not allowed'; end if;
  if coalesce(array_length(p_students, 1), 0) = 0 or array_length(p_students, 1) > 200 then raise exception 'bad selection'; end if;
  if p_version is null or char_length(trim(p_version)) = 0 then raise exception 'version needed'; end if;
  foreach v in array p_students loop
    select * into s from students where id = v and group_id in (select acct_scope());
    if found and not exists (select 1 from consent_records where student_id = s.id and kind = 'parent_paper' and version = trim(p_version) and withdrawn_at is null) then
      insert into consent_records(school_id, student_id, kind, version, recorded_by, note) values (s.school_id, s.id, 'parent_paper', left(trim(p_version), 40), auth.uid(), left(coalesce(p_note, ''), 100));
      n := n + 1;
    end if;
  end loop;
  return json_build_object('recorded', n);
end $$;

-- admin / teacher: the parent withdrew consent; all active records of the student become "withdrawn"
create or replace function acct_consent_withdraw(p_student uuid, p_note text default '') returns json language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if acct_staff_role() not in ('admin', 'teacher') then raise exception 'not allowed'; end if;
  if not exists (select 1 from students where id = p_student and group_id in (select acct_scope())) then raise exception 'not allowed'; end if;
  update consent_records set withdrawn_at = now(), note = left(coalesce(nullif(trim(p_note), ''), note), 100) where student_id = p_student and withdrawn_at is null;
  get diagnostics n = row_count;
  return json_build_object('withdrawn', n);
end $$;

revoke all on function consent_student_ack(text), consent_parent_ack(uuid, text), acct_consent_list(), acct_consent_paper(uuid[], text, text), acct_consent_withdraw(uuid, text) from public;
grant execute on function consent_student_ack(text), consent_parent_ack(uuid, text), acct_consent_list(), acct_consent_paper(uuid[], text, text), acct_consent_withdraw(uuid, text) to authenticated;
