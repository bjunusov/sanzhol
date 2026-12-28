-- Санжол: live classroom rooms (PIN join, no student accounts needed).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Security model: students and the projector use the public (anon) key. Nobody can write to the tables directly;
-- everything goes through the functions below. The teacher's browser holds a secret host key that only it knows.

create extension if not exists pgcrypto;

create table if not exists live_hosts   (pin text primary key, host_key text not null);
create table if not exists live_rooms   (pin text primary key references live_hosts(pin) on delete cascade, state jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists live_players (id uuid primary key default gen_random_uuid(), pin text not null references live_rooms(pin) on delete cascade, name text not null check (char_length(name) between 1 and 30), token text not null, team text, score int not null default 0, joined_at timestamptz not null default now());
create table if not exists live_answers (pin text not null references live_rooms(pin) on delete cascade, player_id uuid not null references live_players(id) on delete cascade, qidx int not null, choice int not null, ms int not null default 0, created_at timestamptz not null default now(), primary key (pin, player_id, qidx));
create index if not exists live_players_pin on live_players(pin);

alter table live_hosts enable row level security;     -- no policies: unreadable from the browser
alter table live_rooms enable row level security;
alter table live_players enable row level security;
alter table live_answers enable row level security;

drop policy if exists room_read on live_rooms;     create policy room_read on live_rooms for select to anon, authenticated using (true);
drop policy if exists player_read on live_players; create policy player_read on live_players for select to anon, authenticated using (true);
drop policy if exists answer_read on live_answers; create policy answer_read on live_answers for select to anon, authenticated using (true);
-- the token column must never be readable: expose only safe columns
revoke all on live_players from anon, authenticated;
grant select (id, pin, name, team, score, joined_at) on live_players to anon, authenticated;
revoke all on live_rooms from anon, authenticated;   grant select on live_rooms to anon, authenticated;
revoke all on live_answers from anon, authenticated; grant select on live_answers to anon, authenticated;
revoke all on live_hosts from anon, authenticated;

-- housekeeping: forget rooms older than 1 day whenever a new room is opened
create or replace function live_create() returns json language plpgsql security definer set search_path = public as $$
declare p text; k text; tries int := 0;
begin
  delete from live_hosts where pin in (select pin from live_rooms where created_at < now() - interval '1 day');
  loop
    p := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0'); tries := tries + 1;
    exit when not exists (select 1 from live_hosts where pin = p) or tries > 20;
  end loop;
  k := encode(gen_random_bytes(16), 'hex');
  insert into live_hosts(pin, host_key) values (p, k);
  insert into live_rooms(pin, state) values (p, '{"phase":"lobby"}'::jsonb);
  return json_build_object('pin', p, 'host_key', k);
end $$;

create or replace function live_set_state(p_pin text, p_key text, p_state jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from live_hosts where pin = p_pin and host_key = p_key) then raise exception 'bad host key'; end if;
  update live_rooms set state = p_state, updated_at = now() where pin = p_pin;
end $$;

create or replace function live_join(p_pin text, p_name text, p_team text default null) returns json language plpgsql security definer set search_path = public as $$
declare pid uuid; tk text;
begin
  if not exists (select 1 from live_rooms where pin = p_pin) then raise exception 'room not found'; end if;
  if (select count(*) from live_players where pin = p_pin) >= 200 then raise exception 'room full'; end if;
  tk := encode(gen_random_bytes(12), 'hex');
  insert into live_players(pin, name, token, team) values (p_pin, left(trim(p_name), 30), tk, nullif(left(trim(coalesce(p_team, '')), 20), '')) returning id into pid;
  return json_build_object('id', pid, 'token', tk);
end $$;

create or replace function live_answer(p_pin text, p_player uuid, p_token text, p_qidx int, p_choice int, p_ms int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from live_players where id = p_player and pin = p_pin and token = p_token) then raise exception 'bad player'; end if;
  insert into live_answers(pin, player_id, qidx, choice, ms) values (p_pin, p_player, p_qidx, p_choice, greatest(0, least(p_ms, 600000))) on conflict do nothing;
end $$;

-- the host's browser knows the right answers, so it writes the scores
create or replace function live_set_scores(p_pin text, p_key text, p_scores jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from live_hosts where pin = p_pin and host_key = p_key) then raise exception 'bad host key'; end if;
  update live_players pl set score = (e.value)::int from jsonb_each_text(p_scores) e where pl.pin = p_pin and pl.id::text = e.key;
end $$;

revoke all on function live_create(), live_set_state(text, text, jsonb), live_join(text, text, text), live_answer(text, uuid, text, int, int, int), live_set_scores(text, text, jsonb) from public;
grant execute on function live_create(), live_set_state(text, text, jsonb), live_join(text, text, text), live_answer(text, uuid, text, int, int, int), live_set_scores(text, text, jsonb) to anon, authenticated;

-- realtime: let the browsers subscribe to changes
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table live_rooms; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table live_players; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table live_answers; exception when duplicate_object then null; end;
  end if;
end $$;
