-- Санжол: districts (аудан/округ) = a district officer sees ANONYMOUS totals of the schools that chose to join.
-- Run after 012_account_settings.sql (safe to run again). Consent: a school joins only when ITS admin enters the district code.
create table if not exists districts (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 2 and 80), code text not null unique, created_at timestamptz not null default now());
create table if not exists district_staff (user_id uuid primary key, district_id uuid not null references districts(id) on delete cascade, created_at timestamptz not null default now());
alter table schools add column if not exists district_id uuid references districts(id) on delete set null;
alter table schools add column if not exists district_since timestamptz;
alter table districts enable row level security; alter table district_staff enable row level security;
revoke all on districts, district_staff from anon, authenticated;

create or replace function dist_id() returns uuid language sql stable security definer set search_path = public as $$
  select district_id from district_staff where user_id = auth.uid()
$$;
create or replace function dist_newcode() returns text language plpgsql volatile as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  loop c := ''; for k in 1..8 loop c := c || substr(alpha, 1 + floor(random() * length(alpha))::int, 1); end loop; exit when not exists (select 1 from districts where code = c); end loop;
  return c;
end $$;

-- a district officer creates the district (only a plain account: not school staff, student or parent)
create or replace function district_setup(p_name text) returns json language plpgsql security definer set search_path = public as $$
declare d districts%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into d from districts where id = dist_id();
  if found then return json_build_object('name', d.name, 'code', d.code); end if;
  if exists (select 1 from profiles where id = auth.uid()) or exists (select 1 from students where auth_user_id = auth.uid()) then raise exception 'this account already belongs to a school'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'name too short'; end if;
  insert into districts(name, code) values (left(trim(p_name), 80), dist_newcode()) returning * into d;
  insert into district_staff(user_id, district_id) values (auth.uid(), d.id);
  return json_build_object('name', d.name, 'code', d.code);
end $$;

create or replace function district_me() returns json language plpgsql stable security definer set search_path = public as $$
declare d districts%rowtype;
begin
  select * into d from districts where id = dist_id();
  if not found then return 'null'::json; end if;
  return json_build_object('name', d.name, 'code', d.code, 'schools', (select count(*) from schools where district_id = d.id));
end $$;

create or replace function district_code_reset() returns json language plpgsql security definer set search_path = public as $$
declare d districts%rowtype;
begin
  if dist_id() is null then raise exception 'not allowed'; end if;
  update districts set code = dist_newcode() where id = dist_id() returning * into d;
  return json_build_object('code', d.code);
end $$;

-- anonymous numbers per school: no student ids, no names; a skill average is shown only when 5+ students practised it
create or replace function district_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare did uuid := dist_id();
begin
  if did is null then raise exception 'not allowed'; end if;
  return json_build_object('schools', coalesce((select json_agg(x order by x.name) from (
    select s.id, s.name, s.district_since as since,
      (select count(*) from students st where st.school_id = s.id) as students,
      (select count(*) from students st where st.school_id = s.id and st.auth_user_id is not null) as registered,
      (select count(distinct r.student_id) from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id and r.d >= current_date - 7) as a7,
      (select count(distinct r.student_id) from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id and r.d >= current_date - 30) as a30,
      (select count(*) from groups g where g.school_id = s.id and g.archived_at is null) as groups,
      coalesce((select json_agg(json_build_object('k', k.skill, 'p', k.p, 'n', k.n)) from (
        select e.value ->> 0 as skill, round(avg((e.value ->> 1)::numeric))::int as p, count(*)::int as n
        from (select distinct on (r.student_id) r.payload from progress_reports r join students st on st.id = r.student_id where st.school_id = s.id order by r.student_id, r.d desc) l,
             jsonb_array_elements(case when jsonb_typeof(l.payload -> 's') = 'array' then l.payload -> 's' else '[]'::jsonb end) e
        where jsonb_typeof(e.value) = 'array'
        group by e.value ->> 0 having count(*) >= 5) k), '[]'::json) as skills
    from schools s where s.district_id = did) x), '[]'::json));
end $$;

-- school admin: join / leave / look at the status (consent)
create or replace function acct_district_status() returns json language plpgsql stable security definer set search_path = public as $$
declare sid uuid := acct_read_school(); d districts%rowtype;
begin
  if sid is null then raise exception 'not allowed'; end if;
  select dd.* into d from districts dd join schools s on s.district_id = dd.id where s.id = sid;
  if not found then return 'null'::json; end if;
  return json_build_object('name', d.name, 'since', (select district_since from schools where id = sid));
end $$;
create or replace function acct_district_join(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); d districts%rowtype;
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  select * into d from districts where code = upper(trim(coalesce(p_code, '')));
  if not found then raise exception 'code not valid'; end if;
  update schools set district_id = d.id, district_since = now() where id = sid;
  return json_build_object('name', d.name);
end $$;
create or replace function acct_district_leave() returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school();
begin
  if sid is null or acct_staff_role() <> 'admin' then raise exception 'only the admin can do this'; end if;
  update schools set district_id = null, district_since = null where id = sid;
  return json_build_object('ok', true);
end $$;

revoke all on function dist_id(), dist_newcode(), district_setup(text), district_me(), district_code_reset(), district_overview(), acct_district_status(), acct_district_join(text), acct_district_leave() from public;
grant execute on function district_setup(text), district_me(), district_code_reset(), district_overview(), acct_district_status(), acct_district_join(text), acct_district_leave() to authenticated;
