-- Санжол: "report a problem with this question". Students, parents and teachers (anyone signed in) can flag a question;
-- only the platform owner reads and closes the reports. Run after 014_owner.sql (safe to run again).
-- Stored: the skill id, the kind of problem and a short sample of the generated question (so the mistake can be found). No names, no school.
create table if not exists question_reports (
  id uuid primary key default gen_random_uuid(),
  skill_id text not null check (length(skill_id) between 2 and 60),
  kind text not null check (kind in ('wrong', 'unclear', 'typo', 'level')),
  sample text check (sample is null or length(sample) <= 700),
  reporter uuid not null,
  status text not null default 'new' check (status in ('new', 'fixed', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists question_reports_skill on question_reports (skill_id, status);
alter table question_reports enable row level security; revoke all on question_reports from anon, authenticated;

-- send a report: signed in only, at most 30 a day per person, the same person reporting the same skill and kind again within a day is ignored
create or replace function question_report(p_skill text, p_kind text, p_sample text) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_skill is null or length(p_skill) < 2 or length(p_skill) > 60 or p_skill !~ '^[a-z0-9-]+$' then raise exception 'bad skill'; end if;
  if p_kind not in ('wrong', 'unclear', 'typo', 'level') then raise exception 'bad kind'; end if;
  if (select count(*) from question_reports where reporter = me and created_at > now() - interval '1 day') >= 30 then raise exception 'too many reports today'; end if;
  if exists (select 1 from question_reports where reporter = me and skill_id = p_skill and kind = p_kind and created_at > now() - interval '1 day') then return json_build_object('ok', true, 'dup', true); end if;
  insert into question_reports(skill_id, kind, sample, reporter) values (p_skill, p_kind, left(p_sample, 700), me);
  return json_build_object('ok', true);
end $$;

-- owner only: open reports grouped by skill (how many, which kinds, the 3 latest samples)
create or replace function owner_question_reports() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not owner_ok() then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(x order by x.n desc, x.last desc) from (
    select r.skill_id as skill, count(*) as n, count(distinct r.reporter) as people, max(r.created_at) as last,
      count(*) filter (where r.kind = 'wrong') as wrong, count(*) filter (where r.kind = 'unclear') as unclear,
      count(*) filter (where r.kind = 'typo') as typo, count(*) filter (where r.kind = 'level') as level,
      (select coalesce(json_agg(s.sample), '[]'::json) from (select q.sample from question_reports q where q.skill_id = r.skill_id and q.status = 'new' and q.sample is not null order by q.created_at desc limit 3) s) as samples
    from question_reports r where r.status = 'new' group by r.skill_id) x), '[]'::json);
end $$;

-- owner only: close all open reports of one skill as fixed or rejected
create or replace function owner_question_resolve(p_skill text, p_status text) returns json language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not owner_ok() then raise exception 'not allowed'; end if;
  if p_status not in ('fixed', 'rejected') then raise exception 'bad status'; end if;
  update question_reports set status = p_status, resolved_at = now() where skill_id = p_skill and status = 'new';
  get diagnostics n = row_count;
  return json_build_object('ok', true, 'closed', n);
end $$;

revoke all on function question_report(text, text, text), owner_question_reports(), owner_question_resolve(text, text) from public;
grant execute on function question_report(text, text, text) to authenticated;
grant execute on function owner_question_reports(), owner_question_resolve(text, text) to authenticated;
