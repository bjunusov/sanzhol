-- Санжол: accounts step 5 = live parent links. Run after 007_teachers.sql (safe to run again).
-- Each student gets a secret random token. A parent opens parent.html#t=<token>&n=<name> (the name lives only in the link, never in the cloud)
-- and sees that one child's latest progress. The token alone is the key: 24 random characters, the teacher can reset it any time.

alter table students add column if not exists parent_token text unique;

-- teacher/admin: make sure every student of their groups has a token, return id + number + token (the browser adds the names it keeps locally)
create or replace function acct_parent_links() returns json language plpgsql security definer set search_path = public as $$
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  update students set parent_token = substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24)
    where parent_token is null and group_id in (select acct_scope());
  return coalesce((select json_agg(json_build_object('id', s.id, 'num', s.num, 'group', g.name, 'token', s.parent_token) order by g.name, s.num)
    from students s join groups g on g.id = s.group_id where s.group_id in (select acct_scope())), '[]'::json);
end $$;

-- teacher/admin: a new token for one student; the old link stops working
create or replace function acct_parent_reset(p_student uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 24);
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  update students set parent_token = t where id = p_student and group_id in (select acct_scope());
  if not found then raise exception 'not allowed'; end if;
  return t;
end $$;

-- anyone with the link: the last 60 days of ONE child's reports (no name, no username, no school data)
create or replace function parent_view(p_token text) returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  if p_token is null or length(p_token) <> 24 then return null; end if;
  select id into sid from students where parent_token = p_token;
  if sid is null then return null; end if;
  return json_build_object('reports', coalesce((select json_agg(json_build_object('d', r.d, 'p', r.payload) order by r.d)
    from progress_reports r where r.student_id = sid and r.d >= current_date - 60), '[]'::json));
end $$;

revoke all on function acct_parent_links(), acct_parent_reset(uuid), parent_view(text) from public;
grant execute on function acct_parent_links(), acct_parent_reset(uuid) to authenticated;
grant execute on function parent_view(text) to anon, authenticated;
