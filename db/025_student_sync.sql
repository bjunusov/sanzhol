-- Санжол: a student's own newest report, so that a second device (phone, school computer) continues where the first one stopped.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again. Needs 006_progress.sql.
create or replace function stu_report_last() returns jsonb language sql stable security definer set search_path = public as $$
  select r.payload from progress_reports r join students s on s.id = r.student_id where s.auth_user_id = auth.uid() order by r.updated_at desc limit 1
$$;
revoke all on function stu_report_last() from public, anon;
grant execute on function stu_report_last() to authenticated;
