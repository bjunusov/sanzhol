-- Санжол: accounts step 3 = student progress reports saved in the cloud, read by the teacher. Run after 005_student_login.sql (safe to run again).
-- No names are stored here. A report is the same data as the SP1 code (skills, scores, minutes, streak...), one row per student per day.

create table if not exists progress_reports (student_id uuid not null references students(id) on delete cascade, d date not null, payload jsonb not null, updated_at timestamptz not null default now(), primary key (student_id, d));
alter table progress_reports enable row level security; revoke all on progress_reports from anon, authenticated;

create or replace function stu_report_save(p_payload jsonb) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid; dd date;
begin
  select id into sid from students where auth_user_id = auth.uid();
  if sid is null then raise exception 'not a student'; end if;
  if octet_length(p_payload::text) > 200000 then raise exception 'too big'; end if;
  dd := coalesce(nullif(p_payload ->> 'd', '')::date, current_date);
  if dd > current_date + 1 or dd < current_date - 3 then dd := current_date; end if;
  insert into progress_reports(student_id, d, payload) values (sid, dd, p_payload) on conflict (student_id, d) do update set payload = excluded.payload, updated_at = now();
  delete from progress_reports where student_id = sid and d < current_date - 150;
  return json_build_object('ok', true, 'd', dd);
end $$;

-- teacher/admin: every student's reports of the last 150 days for the whole school (the browser maps ids to names kept locally)
create or replace function acct_reports() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'username', s.username, 'group', g.name, 'name', s.display_name, 'd', r.d, 'p', r.payload) order by r.d)
    from progress_reports r join students s on s.id = r.student_id join groups g on g.id = s.group_id where s.school_id = sid and r.d >= current_date - 150), '[]'::json);
end $$;

revoke all on function stu_report_save(jsonb), acct_reports() from public;
grant execute on function stu_report_save(jsonb), acct_reports() to authenticated;
