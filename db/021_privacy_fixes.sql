-- Санжол: privacy fixes (run after 020; safe to run again).
-- 1) live game rooms: nobody can list rooms/players/answers any more; you must know the room PIN (functions below)
-- 2) teacher code: one code per teacher (was one for the whole platform); a code only reads its own saved games; games can be deleted; old games expire
-- 3) parent links expire after 365 days (a fresh link is made automatically when the teacher opens the links page)
-- 4) account deletion removes more (praise, supervision links, student name if stored) and the data export lists more

------------------------------------------------------------------ 1. live rooms
drop policy if exists room_read on live_rooms;
drop policy if exists player_read on live_players;
drop policy if exists answer_read on live_answers;
revoke all on live_rooms, live_players, live_answers from anon, authenticated;

create or replace function live_room(p_pin text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('state', state, 'updated_at', updated_at) from live_rooms where pin = p_pin
$$;
create or replace function live_players_of(p_pin text) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'name', name, 'score', score) order by score desc, joined_at asc), '[]'::json) from live_players where pin = p_pin
$$;
create or replace function live_answers_of(p_pin text, p_qidx int) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('player_id', player_id, 'choice', choice, 'ms', ms)), '[]'::json) from live_answers where pin = p_pin and qidx = p_qidx
$$;
revoke all on function live_room(text), live_players_of(text), live_answers_of(text, int) from public;
grant execute on function live_room(text), live_players_of(text), live_answers_of(text, int) to anon, authenticated;

------------------------------------------------------------------ 2. teacher codes, one per teacher
create table if not exists teacher_keys (code_hash text primary key, created_at timestamptz not null default now());
alter table teacher_keys enable row level security; revoke all on teacher_keys from anon, authenticated;
insert into teacher_keys(code_hash) select code_hash from teacher_codes on conflict do nothing;   -- the existing code keeps working
alter table live_games add column if not exists code_hash text;
update live_games set code_hash = (select code_hash from teacher_codes limit 1) where code_hash is null;   -- old games belong to the old code
create index if not exists live_games_owner on live_games(code_hash, played_at desc);

create or replace function t_hash(p_key text) returns text language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
$$;
create or replace function t_ok(p_key text) returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from teacher_keys where code_hash = t_hash(p_key));
$$;

-- every browser makes its own long random code; claiming only registers it ('exists' if that exact code is already registered)
create or replace function live_claim(p_key text) returns text language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_key, '')) < 12 then raise exception 'code too short'; end if;
  if exists (select 1 from teacher_keys where code_hash = t_hash(p_key)) then return 'exists'; end if;
  insert into teacher_keys(code_hash) values (t_hash(p_key)) on conflict do nothing;
  return 'new';
end $$;

create or replace function live_save(p_key text, p_group text, p_questions int, p_skills jsonb, p_rows jsonb) returns uuid language plpgsql security definer set search_path = public as $$
declare gid uuid; r jsonb; h text := t_hash(p_key);
begin
  if not t_ok(p_key) then raise exception 'bad teacher code'; end if;
  if jsonb_array_length(p_rows) > 300 then raise exception 'too many rows'; end if;
  delete from live_games where played_at < now() - interval '180 days';                 -- results expire after 180 days
  delete from live_games where code_hash = h and id not in (select id from live_games where code_hash = h order by played_at desc limit 499);
  insert into live_games(group_name, questions, players, skills, code_hash) values (left(coalesce(p_group, ''), 60), p_questions, jsonb_array_length(p_rows), coalesce(p_skills, '[]'::jsonb), h) returning id into gid;
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into live_results(game_id, name, score, rank, right_n, total_n, skills)
    values (gid, left(r->>'name', 30), coalesce((r->>'score')::int, 0), (r->>'rank')::int, coalesce((r->>'right')::int, 0), coalesce((r->>'total')::int, 0), coalesce(r->'skills', '{}'::jsonb));
  end loop;
  return gid;
end $$;

create or replace function live_read(p_key text) returns json language plpgsql security definer set search_path = public as $$
declare h text := t_hash(p_key);
begin
  if not t_ok(p_key) then raise exception 'bad teacher code'; end if;
  return (select coalesce(json_agg(g order by g.played_at desc), '[]'::json) from (
    select lg.id, lg.played_at, lg.group_name, lg.questions, lg.players, lg.skills,
      (select coalesce(json_agg(json_build_object('name', r.name, 'score', r.score, 'rank', r.rank, 'right', r.right_n, 'total', r.total_n, 'skills', r.skills) order by r.rank), '[]'::json) from live_results r where r.game_id = lg.id) as rows
    from live_games lg where lg.code_hash = h order by lg.played_at desc limit 300) g);
end $$;

-- delete one saved game (p_id) or all games of this code (p_id null)
create or replace function live_delete(p_key text, p_id uuid default null) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not t_ok(p_key) then raise exception 'bad teacher code'; end if;
  delete from live_games where code_hash = t_hash(p_key) and (p_id is null or id = p_id);
  get diagnostics n = row_count; return n;
end $$;

revoke all on function t_hash(text), t_ok(text), live_claim(text), live_save(text, text, int, jsonb, jsonb), live_read(text), live_delete(text, uuid) from public;
grant execute on function live_claim(text), live_save(text, text, int, jsonb, jsonb), live_read(text), live_delete(text, uuid) to anon, authenticated;

------------------------------------------------------------------ 3. parent links expire
alter table students add column if not exists parent_token_at timestamptz;
update students set parent_token_at = now() where parent_token is not null and parent_token_at is null;

create or replace function acct_parent_links() returns json language plpgsql security definer set search_path = public as $$
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  update students set parent_token = substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24), parent_token_at = now()
    where (parent_token is null or parent_token_at is null or parent_token_at < now() - interval '365 days') and group_id in (select acct_scope());
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'group', g.name, 'token', s.parent_token) order by g.name, s.num)
    from students s join groups g on g.id = s.group_id where s.group_id in (select acct_scope())), '[]'::json);
end $$;

create or replace function acct_parent_reset(p_student uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24);
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  update students set parent_token = t, parent_token_at = now() where id = p_student and group_id in (select acct_scope());
  if not found then raise exception 'not allowed'; end if;
  delete from parent_children where student_id = p_student;
  return t;
end $$;

create or replace function parent_view(p_token text) returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  if p_token is null or length(p_token) <> 24 then return null; end if;
  select id into sid from students where parent_token = p_token and parent_token_at > now() - interval '365 days';
  if sid is null then return null; end if;
  return json_build_object('reports', coalesce((select json_agg(json_build_object('d', r.d, 'p', r.payload) order by r.d)
    from progress_reports r where r.student_id = sid and r.d >= current_date - 60), '[]'::json));
end $$;

create or replace function parent_claim(p_token text) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype; r text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_token is null or length(trim(p_token)) <> 24 then raise exception 'bad code'; end if;
  select * into s from students where parent_token = trim(p_token) and parent_token_at > now() - interval '365 days';
  if not found then raise exception 'bad code'; end if;
  select role into r from profiles where id = auth.uid();
  if r is not null and r <> 'parent' then raise exception 'this account is not a parent account'; end if;
  if exists (select 1 from students where auth_user_id = auth.uid()) then raise exception 'this account is not a parent account'; end if;
  if r is null then insert into profiles(id, school_id, role, display_name) values (auth.uid(), s.school_id, 'parent', ''); end if;
  insert into parent_children(user_id, student_id) values (auth.uid(), s.id) on conflict do nothing;
  return json_build_object('id', s.id, 'num', s.num);
end $$;

revoke all on function acct_parent_links(), acct_parent_reset(uuid), parent_view(text), parent_claim(text) from public;
grant execute on function acct_parent_links(), acct_parent_reset(uuid), parent_claim(text) to authenticated;
grant execute on function parent_view(text) to anon, authenticated;

------------------------------------------------------------------ 4. deleting an account removes more; the export shows more
create or replace function acct_delete_me() returns json language plpgsql security definer set search_path = public as $$
declare r text; st uuid; gone boolean := true;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select role into r from profiles where id = auth.uid();
  if r = 'admin' then raise exception 'admin cannot delete'; end if;
  if r in ('teacher','director','head') and exists (select 1 from groups where teacher_id = auth.uid()) then raise exception 'has groups'; end if;
  if r = 'student' then
    select id into st from students where auth_user_id = auth.uid();
    if st is not null then
      delete from progress_reports where student_id = st;
      delete from test_submissions where student_id = st;
      delete from kudos where student_id = st;
      update students set auth_user_id = null, activation = null, tries = 0, display_name = null,
        parent_token = substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24), parent_token_at = now() where id = st;
      delete from parent_children where student_id = st;
    end if;
  elsif r = 'parent' then
    delete from parent_children where user_id = auth.uid();
  end if;
  update question_reports set reporter = '00000000-0000-0000-0000-000000000000' where reporter = auth.uid();
  delete from district_staff where user_id = auth.uid();
  delete from head_supervision where head_id = auth.uid() or teacher_id = auth.uid();
  delete from profiles where id = auth.uid();
  begin delete from auth.users where id = auth.uid(); exception when others then gone := false; end;
  return json_build_object('ok', true, 'login_removed', gone);
end $$;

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
      'tests', coalesce((select json_agg(json_build_object('test', code, 'score', score, 'total', total, 'd', d)) from test_submissions where student_id = st.id), '[]'::json),
      'praise', coalesce((select json_agg(json_build_object('kind', kind, 'note', note, 'd', created_at) order by created_at) from kudos where student_id = st.id), '[]'::json),
      'question_reports', coalesce((select json_agg(json_build_object('skill', skill_id, 'kind', kind, 'status', status, 'd', created_at)) from question_reports where reporter = auth.uid()), '[]'::json));
  elsif r = 'parent' then
    return json_build_object('role', r, 'children', coalesce((select json_agg(json_build_object('number', s.num, 'added', pc.added)) from parent_children pc join students s on s.id = pc.student_id where pc.user_id = auth.uid()), '[]'::json),
      'question_reports', coalesce((select json_agg(json_build_object('skill', skill_id, 'kind', kind, 'status', status, 'd', created_at)) from question_reports where reporter = auth.uid()), '[]'::json));
  else
    return json_build_object('role', r, 'profile', (select json_build_object('name', display_name, 'created', created_at) from profiles where id = auth.uid()),
      'groups', coalesce((select json_agg(json_build_object('name', name, 'students', (select count(*) from students where group_id = groups.id))) from groups where teacher_id = auth.uid()), '[]'::json),
      'announcements_written', (select count(*) from announcements where author_id = auth.uid()),
      'praise_given', (select count(*) from kudos where author_id = auth.uid()),
      'question_reports', coalesce((select json_agg(json_build_object('skill', skill_id, 'kind', kind, 'status', status, 'd', created_at)) from question_reports where reporter = auth.uid()), '[]'::json));
  end if;
end $$;

revoke all on function acct_delete_me(), acct_my_data() from public;
grant execute on function acct_delete_me(), acct_my_data() to authenticated;
