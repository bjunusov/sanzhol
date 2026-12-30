-- Санжол: accounts step 8 = a teacher can give a student a NEW login card (lost card or forgotten password). Run after 010 (safe to run again).
-- The student row (and all progress reports) stay; the card gets a new username and a new first code, the old login stops working.

create or replace function acct_student_reissue(p_student uuid) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype; u text; a text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  select * into s from students where id = p_student and group_id in (select acct_scope());
  if not found then raise exception 'not allowed'; end if;
  loop u := 's' || lpad((floor(random() * 90000) + 10000)::int::text, 5, '0'); exit when not exists (select 1 from students where username = u); end loop;
  a := ''; for k in 1..6 loop a := a || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop;
  if s.auth_user_id is not null then delete from profiles where id = s.auth_user_id and role = 'student'; end if;
  update students set username = u, activation = a, auth_user_id = null, tries = 0 where id = s.id;
  return json_build_object('id', s.id, 'num', s.num, 'username', u, 'activation', a);
end $$;

revoke all on function acct_student_reissue(uuid) from public;
grant execute on function acct_student_reissue(uuid) to authenticated;
