-- Санжол: accounts step 9 = account settings: change my name, download my data, delete my account. Run after 011 (safe to run again).

-- staff/director: change the name shown in teacher lists
create or replace function acct_set_name(p_name text) returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update profiles set display_name = left(trim(coalesce(p_name, '')), 60) where id = auth.uid() and role in ('admin','teacher','director');
  if not found then raise exception 'not allowed'; end if;
  return acct_me();
end $$;

-- everything the system holds about the signed-in person (no other people's data)
create or replace function acct_my_data() returns json language plpgsql stable security definer set search_path = public as $$
declare r text; st students%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select role into r from profiles where id = auth.uid();
  if r is null then return json_build_object('role', null); end if;
  if r = 'student' then
    select * into st from students where auth_user_id = auth.uid();
    return json_build_object('role', r, 'number', st.num, 'username', st.username, 'created', st.created_at,
      'reports', coalesce((select json_agg(json_build_object('d', d, 'report', payload) order by d) from progress_reports where student_id = st.id), '[]'::json),
      'tests', coalesce((select json_agg(json_build_object('test', code, 'score', score, 'total', total, 'd', d)) from test_submissions where student_id = st.id), '[]'::json));
  elsif r = 'parent' then
    return json_build_object('role', r, 'children', coalesce((select json_agg(json_build_object('number', s.num, 'added', pc.added)) from parent_children pc join students s on s.id = pc.student_id where pc.user_id = auth.uid()), '[]'::json));
  else
    return json_build_object('role', r, 'profile', (select json_build_object('name', display_name, 'created', created_at) from profiles where id = auth.uid()),
      'groups', coalesce((select json_agg(json_build_object('name', name, 'students', (select count(*) from students where group_id = groups.id))) from groups where teacher_id = auth.uid()), '[]'::json));
  end if;
end $$;

-- delete my account and my data. Student: reports/test results deleted, the card is freed (teacher can issue a new one). Parent: links removed.
-- Teacher/director: only when they teach no groups. The school admin cannot delete themselves here.
create or replace function acct_delete_me() returns json language plpgsql security definer set search_path = public as $$
declare r text; st uuid; gone boolean := true;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select role into r from profiles where id = auth.uid();
  if r = 'admin' then raise exception 'admin cannot delete'; end if;
  if r in ('teacher','director') and exists (select 1 from groups where teacher_id = auth.uid()) then raise exception 'has groups'; end if;
  if r = 'student' then
    select id into st from students where auth_user_id = auth.uid();
    if st is not null then
      delete from progress_reports where student_id = st;
      delete from test_submissions where student_id = st;
      update students set auth_user_id = null, activation = null, tries = 0 where id = st;
    end if;
  elsif r = 'parent' then
    delete from parent_children where user_id = auth.uid();
  end if;
  delete from profiles where id = auth.uid();
  begin delete from auth.users where id = auth.uid(); exception when others then gone := false; end;
  return json_build_object('ok', true, 'login_removed', gone);
end $$;

revoke all on function acct_set_name(text), acct_my_data(), acct_delete_me() from public;
grant execute on function acct_set_name(text), acct_my_data(), acct_delete_me() to authenticated;
