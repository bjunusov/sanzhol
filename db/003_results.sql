-- Санжол: permanent game results + teacher code. Run once in Supabase SQL Editor (safe to run again).
-- Also replaces two functions from 002 so they do not need the pgcrypto extension.
-- Security: results are NEVER readable with the public key alone. Reading and saving need the teacher code,
-- which the first teacher browser claims (only its hash is stored).

create table if not exists teacher_codes (id int primary key default 1 check (id = 1), code_hash text not null);
create table if not exists live_games   (id uuid primary key default gen_random_uuid(), played_at timestamptz not null default now(), group_name text, questions int not null default 0, players int not null default 0, skills jsonb not null default '[]'::jsonb);
create table if not exists live_results (id uuid primary key default gen_random_uuid(), game_id uuid not null references live_games(id) on delete cascade, name text not null, score int not null default 0, rank int, right_n int not null default 0, total_n int not null default 0, skills jsonb not null default '{}'::jsonb);
create index if not exists live_results_game on live_results(game_id);
alter table teacher_codes enable row level security; alter table live_games enable row level security; alter table live_results enable row level security;
revoke all on teacher_codes, live_games, live_results from anon, authenticated;   -- no direct access at all

create or replace function t_ok(p_key text) returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from teacher_codes where code_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'));
$$;

-- first browser to call this becomes the teacher; afterwards it answers 'exists'
create or replace function live_claim(p_key text) returns text language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_key, '')) < 12 then raise exception 'code too short'; end if;
  if exists (select 1 from teacher_codes) then return 'exists'; end if;
  insert into teacher_codes(code_hash) values (encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) on conflict do nothing;
  return 'new';
end $$;

create or replace function live_check(p_key text) returns boolean language sql security definer set search_path = public as $$ select t_ok(p_key) $$;

create or replace function live_save(p_key text, p_group text, p_questions int, p_skills jsonb, p_rows jsonb) returns uuid language plpgsql security definer set search_path = public as $$
declare gid uuid; r jsonb;
begin
  if not t_ok(p_key) then raise exception 'bad teacher code'; end if;
  if jsonb_array_length(p_rows) > 300 then raise exception 'too many rows'; end if;
  insert into live_games(group_name, questions, players, skills) values (left(coalesce(p_group, ''), 60), p_questions, jsonb_array_length(p_rows), coalesce(p_skills, '[]'::jsonb)) returning id into gid;
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into live_results(game_id, name, score, rank, right_n, total_n, skills)
    values (gid, left(r->>'name', 30), coalesce((r->>'score')::int, 0), (r->>'rank')::int, coalesce((r->>'right')::int, 0), coalesce((r->>'total')::int, 0), coalesce(r->'skills', '{}'::jsonb));
  end loop;
  return gid;
end $$;

create or replace function live_read(p_key text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not t_ok(p_key) then raise exception 'bad teacher code'; end if;
  return (select coalesce(json_agg(g order by g.played_at desc), '[]'::json) from (
    select lg.id, lg.played_at, lg.group_name, lg.questions, lg.players, lg.skills,
      (select coalesce(json_agg(json_build_object('name', r.name, 'score', r.score, 'rank', r.rank, 'right', r.right_n, 'total', r.total_n, 'skills', r.skills) order by r.rank), '[]'::json) from live_results r where r.game_id = lg.id) as rows
    from live_games lg order by lg.played_at desc limit 300) g);
end $$;

-- no pgcrypto needed (replaces the 002 versions)
create or replace function live_create() returns json language plpgsql security definer set search_path = public as $$
declare p text; k text; tries int := 0;
begin
  delete from live_hosts where pin in (select pin from live_rooms where created_at < now() - interval '1 day');
  loop
    p := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0'); tries := tries + 1;
    exit when not exists (select 1 from live_hosts where pin = p) or tries > 20;
  end loop;
  k := replace(gen_random_uuid()::text, '-', '');
  insert into live_hosts(pin, host_key) values (p, k);
  insert into live_rooms(pin, state) values (p, '{"phase":"lobby"}'::jsonb);
  return json_build_object('pin', p, 'host_key', k);
end $$;

create or replace function live_join(p_pin text, p_name text, p_team text default null) returns json language plpgsql security definer set search_path = public as $$
declare pid uuid; tk text;
begin
  if not exists (select 1 from live_rooms where pin = p_pin) then raise exception 'room not found'; end if;
  if (select count(*) from live_players where pin = p_pin) >= 200 then raise exception 'room full'; end if;
  tk := replace(gen_random_uuid()::text, '-', '');
  insert into live_players(pin, name, token, team) values (p_pin, left(trim(p_name), 30), tk, nullif(left(trim(coalesce(p_team, '')), 20), '')) returning id into pid;
  return json_build_object('id', pid, 'token', tk);
end $$;

revoke all on function t_ok(text), live_claim(text), live_check(text), live_save(text, text, int, jsonb, jsonb), live_read(text) from public;
revoke all on function live_create(), live_join(text, text, text) from public;
grant execute on function live_claim(text), live_check(text), live_save(text, text, int, jsonb, jsonb), live_read(text), live_create(), live_join(text, text, text) to anon, authenticated;
-- t_ok stays internal (not granted)
