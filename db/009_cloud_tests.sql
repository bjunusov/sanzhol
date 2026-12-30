-- Санжол: accounts step 6 = cloud tests. Run after 008_parent_links.sql (safe to run again).
-- The teacher publishes a test (questions + answer key). Students who are logged in with their card open test.html#c=<code>, answer, and the
-- database grades it. The answer key never leaves the database except to teachers. No names are stored: results are tied to the student card.

create table if not exists cloud_tests (code text primary key, school_id uuid not null references schools(id) on delete cascade, created_by uuid not null,
  title text not null, payload jsonb not null, key text not null, skills jsonb, created_at timestamptz not null default now());
create table if not exists test_submissions (code text not null references cloud_tests(code) on delete cascade, student_id uuid not null references students(id) on delete cascade,
  answers text not null, score int not null, total int not null, d date not null default current_date, primary key (code, student_id));
alter table cloud_tests enable row level security; alter table test_submissions enable row level security;
revoke all on cloud_tests, test_submissions from anon, authenticated;

-- teacher/admin: publish a test; returns its 8-character code
create or replace function acct_test_publish(p_title text, p_payload jsonb, p_key text, p_skills jsonb default null) returns text language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); c text; n int;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if octet_length(p_payload::text) > 400000 then raise exception 'too big'; end if;
  n := jsonb_array_length(p_payload -> 'q');
  if n < 1 or n > 200 or length(p_key) <> n then raise exception 'key does not match questions'; end if;
  c := upper(substr(md5(random()::text || clock_timestamp()::text || coalesce(p_title, '')), 1, 8));
  insert into cloud_tests(code, school_id, created_by, title, payload, key, skills) values (c, sid, auth.uid(), left(coalesce(p_title, 'Тест'), 120), p_payload, upper(p_key), p_skills);
  return c;
end $$;

-- anyone with the code: title and questions (never the key)
create or replace function test_get(p_code text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('i', t.code, 'n', t.title, 'q', t.payload -> 'q') from cloud_tests t where t.code = upper(p_code)
$$;

-- logged-in student: one attempt; the database grades it and returns only right/wrong per question
create or replace function test_submit(p_code text, p_answers text) returns json language plpgsql security definer set search_path = public as $$
declare st uuid; t cloud_tests%rowtype; i int; sc int := 0; ok text := '';
begin
  select id into st from students where auth_user_id = auth.uid();
  if st is null then raise exception 'not a student'; end if;
  select * into t from cloud_tests where code = upper(p_code);
  if not found then raise exception 'no such test'; end if;
  if exists (select 1 from students s where s.id = st and s.school_id <> t.school_id) then raise exception 'not your school'; end if;
  if exists (select 1 from test_submissions where code = t.code and student_id = st) then raise exception 'already submitted'; end if;
  p_answers := upper(left(coalesce(p_answers, ''), length(t.key)));
  for i in 1..length(t.key) loop
    if substr(p_answers, i, 1) = substr(t.key, i, 1) then sc := sc + 1; ok := ok || '1'; else ok := ok || '0'; end if;
  end loop;
  insert into test_submissions(code, student_id, answers, score, total) values (t.code, st, p_answers, sc, length(t.key));
  return json_build_object('score', sc, 'total', length(t.key), 'ok', ok);
end $$;

-- teacher/admin: all tests of the school with the number of submissions
create or replace function acct_test_list() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('code', t.code, 'title', t.title, 'created', t.created_at, 'n', jsonb_array_length(t.payload -> 'q'),
    'subs', (select count(*) from test_submissions s join students st on st.id = s.student_id where s.code = t.code and st.group_id in (select acct_scope()))) order by t.created_at desc)
    from cloud_tests t where t.school_id = sid), '[]'::json);
end $$;

-- teacher/admin: results of one test for the students in their groups (admin: all)
create or replace function acct_test_results(p_code text) returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); t cloud_tests%rowtype;
begin
  if sid is null then raise exception 'not allowed'; end if;
  select * into t from cloud_tests where code = upper(p_code) and school_id = sid;
  if not found then raise exception 'no such test'; end if;
  return json_build_object('title', t.title, 'key', t.key, 'skills', t.skills, 'subs', coalesce((select json_agg(json_build_object('id', st.id, 'num', st.num, 'group', g.name, 'answers', s.answers, 'score', s.score, 'd', s.d) order by g.name, st.num)
    from test_submissions s join students st on st.id = s.student_id join groups g on g.id = st.group_id where s.code = t.code and st.group_id in (select acct_scope())), '[]'::json));
end $$;

revoke all on function acct_test_publish(text, jsonb, text, jsonb), test_get(text), test_submit(text, text), acct_test_list(), acct_test_results(text) from public;
grant execute on function acct_test_publish(text, jsonb, text, jsonb), acct_test_list(), acct_test_results(text) to authenticated;
grant execute on function test_submit(text, text) to authenticated;
grant execute on function test_get(text) to anon, authenticated;
