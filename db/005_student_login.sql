-- Санжол: accounts step 2 = student sign-in with the printed card (username + first code), after 004_accounts.sql.
-- Run once in Supabase SQL Editor (safe to run again).
-- How it works: the site creates the sign-in (invented e-mail <username>@students.sanzhol.example + the password the student chooses),
-- then calls stu_claim with the card code. The code can be used once, and only 10 wrong guesses are allowed per card.

alter table students add column if not exists tries int not null default 0;

create or replace function stu_claim(p_username text, p_activation text) returns json language plpgsql security definer set search_path = public as $$
declare s students%rowtype; u uuid := auth.uid();
begin
  if u is null then raise exception 'not signed in'; end if;
  select * into s from students where username = lower(trim(p_username));
  if not found then return json_build_object('ok', false, 'why', 'card'); end if;
  if s.auth_user_id = u then return json_build_object('ok', true, 'again', true); end if;
  if s.auth_user_id is not null then return json_build_object('ok', false, 'why', 'used'); end if;
  if s.tries >= 10 then return json_build_object('ok', false, 'why', 'locked'); end if;
  if s.activation is null or s.activation <> upper(trim(p_activation)) then
    update students set tries = tries + 1 where id = s.id;
    return json_build_object('ok', false, 'why', 'code');
  end if;
  update students set auth_user_id = u, activation = null, tries = 0 where id = s.id;
  insert into profiles(id, school_id, role, display_name) values (u, s.school_id, 'student', coalesce(s.display_name, '')) on conflict (id) do nothing;
  return json_build_object('ok', true);
end $$;

create or replace function stu_me() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('num', s.num, 'username', s.username, 'name', s.display_name, 'group', g.name, 'school', sc.name)
  from students s join groups g on g.id = s.group_id join schools sc on sc.id = s.school_id where s.auth_user_id = auth.uid()
$$;

revoke all on function stu_claim(text, text), stu_me() from public;
grant execute on function stu_claim(text, text), stu_me() to authenticated;
