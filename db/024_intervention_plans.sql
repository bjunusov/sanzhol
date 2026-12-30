-- Санжол: shared intervention plans (run after 022; does not need 023; safe to run again).
-- A teacher (or admin) saves a plan for one of their groups: chapter title, 1-8 skill ids, goal in percent, start and end date.
-- Everyone who may already see that group sees the plan: its teacher, the admin, the director, and the head of department who supervises the teacher.
-- NO student data is stored here: "at the start" and "now" are worked out from the reports the school already has.
-- Closing a plan keeps it, together with group averages only (no student ids). Nothing is deleted.

create table if not exists intervention_plans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  author_id uuid not null,
  chapter text not null check (char_length(chapter) between 1 and 160),
  targets text[] not null check (cardinality(targets) between 1 and 8),
  goal int not null check (goal between 10 and 100),
  start_d date not null,
  end_d date not null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  result jsonb,
  check (end_d > start_d and end_d <= start_d + 70)
);
create index if not exists intervention_plans_group_idx on intervention_plans(group_id, end_d desc);
alter table intervention_plans enable row level security; revoke all on intervention_plans from anon, authenticated;

-- admin / teacher: save a plan for a group they may use (a plan made earlier in the browser may be up to 100 days old)
create or replace function acct_plan_create(p_group uuid, p_chapter text, p_targets text[], p_goal int, p_start date, p_end date) returns json language plpgsql security definer set search_path = public as $$
declare sid uuid := acct_staff_school(); t text[]; new_id uuid;
begin
  if sid is null then raise exception 'not allowed'; end if;
  if p_group is null or not exists (select 1 from acct_scope() s where s = p_group) then raise exception 'group not found'; end if;
  if char_length(trim(coalesce(p_chapter, ''))) < 1 then raise exception 'chapter needed'; end if;
  select array_agg(v order by o) into t from (select v, min(o) as o from unnest(p_targets) with ordinality u(v, o) group by v) q;
  if t is null or cardinality(t) > 8 then raise exception 'choose 1 to 8 skills'; end if;
  if exists (select 1 from unnest(t) v where v is null or v !~ '^[a-z0-9][a-z0-9-]{1,30}$') then raise exception 'bad skill id'; end if;
  if p_goal is null or p_goal not between 10 and 100 then raise exception 'bad goal'; end if;
  if p_start is null or p_end is null or p_start > current_date + 1 or p_start < current_date - 100 or p_end <= p_start or p_end > p_start + 70 then raise exception 'bad dates'; end if;
  if (select count(*) from intervention_plans where group_id = p_group and closed_at is null) >= 20 then raise exception 'too many open plans'; end if;
  insert into intervention_plans(school_id, group_id, author_id, chapter, targets, goal, start_d, end_d)
    values (sid, p_group, auth.uid(), left(trim(p_chapter), 160), t, p_goal, p_start, p_end) returning id into new_id;
  return json_build_object('id', new_id);
end $$;

-- admin, teacher, director, head: open plans, and plans closed in the last year, of the groups they can see
create or replace function acct_plan_list() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if acct_read_school() is null then raise exception 'not allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', p.id, 'group_id', p.group_id, 'group', g.name, 'teacher', (select display_name from profiles where id = g.teacher_id),
      'chapter', p.chapter, 'targets', p.targets, 'goal', p.goal, 'start', p.start_d, 'end', p.end_d, 'closed', p.closed_at::date, 'result', p.result) order by p.end_d, p.created_at)
    from intervention_plans p join groups g on g.id = p.group_id
    where p.group_id in (select acct_scope()) and (p.closed_at is null or p.closed_at > now() - interval '365 days')), '[]'::json);
end $$;

-- the group's teacher or the admin closes a plan; the group result is kept as four numbers
create or replace function acct_plan_close(p_id uuid, p_n int, p_before numeric, p_after numeric, p_improved int) returns json language plpgsql security definer set search_path = public as $$
declare res jsonb;
begin
  if acct_staff_school() is null then raise exception 'not allowed'; end if;
  if p_n >= 3 and p_n <= 500 and p_before between 0 and 100 and p_after between 0 and 100 and p_improved between 0 and p_n then
    res := jsonb_build_object('n', p_n, 'before', round(p_before), 'after', round(p_after), 'improved', p_improved);
  end if;
  update intervention_plans set closed_at = now(), result = res where id = p_id and closed_at is null and group_id in (select acct_scope());
  if not found then raise exception 'not allowed'; end if;
  return json_build_object('ok', true);
end $$;

revoke all on function acct_plan_create(uuid, text, text[], int, date, date), acct_plan_list(), acct_plan_close(uuid, int, numeric, numeric, int) from public, anon;
grant execute on function acct_plan_create(uuid, text, text[], int, date, date), acct_plan_list(), acct_plan_close(uuid, int, numeric, numeric, int) to authenticated;
