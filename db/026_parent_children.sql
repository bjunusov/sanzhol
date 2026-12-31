-- Санжол: parents with several children (run after 025; safe to run again).
-- NOT NEEDED if 027_parent_analytics.sql is run: 027 contains all of this.
-- 1) a parent can remove ONE child from the account (only the link is removed: the child's results and the consent record stay; the teacher's link can add the child again)
-- 2) announcements and calendar entries say which of the parent's own children they are for ("kids" = ids of the linked children)

create or replace function parent_unlink(p_student uuid) returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then raise exception 'not a parent'; end if;
  delete from parent_children where user_id = auth.uid() and student_id = p_student;
  if not found then raise exception 'not your child'; end if;
  return json_build_object('ok', true);
end $$;

create or replace function parent_ann() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'title', a.title, 'body', a.body, 'created', a.created_at, 'whole', a.group_id is null, 'kids', a.kids) order by a.created_at desc)
    from (select n.id, n.title, n.body, n.created_at, n.group_id, array_agg(pc.student_id) as kids
          from announcements n join students s on s.school_id = n.school_id and (n.group_id is null or n.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid()
          where n.expires_at > now() group by n.id order by n.created_at desc limit 10) a), '[]'::json);
end $$;

create or replace function parent_cal() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'parent') then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', e.id, 'title', e.title, 'note', e.note, 'kind', e.kind, 'start', e.starts_on, 'end', e.ends_on, 'whole', e.group_id is null, 'kids', e.kids) order by e.starts_on)
    from (select c.id, c.title, c.note, c.kind, c.starts_on, c.ends_on, c.group_id, array_agg(pc.student_id) as kids
          from calendar_events c join students s on s.school_id = c.school_id and (c.group_id is null or c.group_id = s.group_id) join parent_children pc on pc.student_id = s.id and pc.user_id = auth.uid()
          where coalesce(c.ends_on, c.starts_on) >= current_date and c.starts_on <= current_date + 90 group by c.id order by c.starts_on limit 30) e), '[]'::json);
end $$;

revoke all on function parent_unlink(uuid), parent_ann(), parent_cal() from public, anon;
grant execute on function parent_unlink(uuid), parent_ann(), parent_cal() to authenticated;
