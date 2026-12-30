-- Workspace backup format v3 includes focus sessions. Recreate replace_workspace
-- so backup import / erase handles focus_sessions transactionally as well.
-- The focusSessions field is optional for backwards compatibility with older
-- clients (treated as an empty list).

create or replace function public.replace_workspace(p_payload jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  item jsonb;
  sessions jsonb := coalesce(p_payload -> 'focusSessions', '[]'::jsonb);
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if p_payload is null
    or jsonb_typeof(p_payload -> 'tasks') is distinct from 'array'
    or jsonb_typeof(p_payload -> 'notes') is distinct from 'array'
    or jsonb_typeof(p_payload -> 'projects') is distinct from 'array'
    or jsonb_typeof(sessions) is distinct from 'array'
  then
    raise exception 'Invalid workspace payload' using errcode = '22023';
  end if;

  delete from public.focus_sessions where user_id = uid;
  delete from public.notes where user_id = uid;
  delete from public.tasks where user_id = uid;
  delete from public.projects where user_id = uid;

  for item in select value from jsonb_array_elements(p_payload -> 'projects') loop
    insert into public.projects (
      id, user_id, name, description, color, archived_at, created_at, updated_at
    )
    values (
      (item ->> 'id')::uuid,
      uid,
      btrim(coalesce(item ->> 'name', '')),
      coalesce(item ->> 'description', ''),
      coalesce(item ->> 'color', 'violet'),
      nullif(item ->> 'archivedAt', '')::timestamptz,
      coalesce(nullif(item ->> 'createdAt', '')::timestamptz, now()),
      coalesce(nullif(item ->> 'updatedAt', '')::timestamptz, now())
    );
  end loop;

  -- First pass inserts every task with repeats_from unset so a successor may
  -- appear before its source in the payload.
  for item in select value from jsonb_array_elements(p_payload -> 'tasks') loop
    insert into public.tasks (
      id, user_id, project_id, title, details, due_date, planned_for,
      is_important, urgency_override, estimate_minutes, repeat_rule, repeats_from,
      completed_at, created_at, updated_at
    )
    values (
      (item ->> 'id')::uuid,
      uid,
      nullif(item ->> 'projectId', '')::uuid,
      btrim(coalesce(item ->> 'title', '')),
      coalesce(item ->> 'details', ''),
      nullif(item ->> 'dueDate', '')::date,
      nullif(item ->> 'plannedFor', '')::date,
      coalesce((item ->> 'isImportant')::boolean, false),
      (item ->> 'urgencyOverride')::boolean,
      (item ->> 'estimateMinutes')::integer,
      coalesce(item ->> 'repeatRule', 'none'),
      null,
      nullif(item ->> 'completedAt', '')::timestamptz,
      coalesce(nullif(item ->> 'createdAt', '')::timestamptz, now()),
      coalesce(nullif(item ->> 'updatedAt', '')::timestamptz, now())
    );
  end loop;

  for item in select value from jsonb_array_elements(p_payload -> 'tasks') loop
    if item ->> 'repeatsFrom' is not null then
      update public.tasks
      set repeats_from = (item ->> 'repeatsFrom')::uuid
      where id = (item ->> 'id')::uuid and user_id = uid;
    end if;
  end loop;

  for item in select value from jsonb_array_elements(p_payload -> 'notes') loop
    insert into public.notes (
      id, user_id, title, body, tag, pinned, created_at, updated_at
    )
    values (
      (item ->> 'id')::uuid,
      uid,
      btrim(coalesce(item ->> 'title', '')),
      coalesce(item ->> 'body', ''),
      coalesce(item ->> 'tag', 'Quick note'),
      coalesce((item ->> 'pinned')::boolean, false),
      coalesce(nullif(item ->> 'createdAt', '')::timestamptz, now()),
      coalesce(nullif(item ->> 'updatedAt', '')::timestamptz, now())
    );
  end loop;

  for item in select value from jsonb_array_elements(sessions) loop
    insert into public.focus_sessions (
      id, user_id, task_id, started_at, ended_at, duration_seconds,
      created_at, updated_at
    )
    values (
      (item ->> 'id')::uuid,
      uid,
      nullif(item ->> 'taskId', '')::uuid,
      (item ->> 'startedAt')::timestamptz,
      (item ->> 'endedAt')::timestamptz,
      (item ->> 'durationSeconds')::integer,
      coalesce(nullif(item ->> 'createdAt', '')::timestamptz, now()),
      coalesce(nullif(item ->> 'updatedAt', '')::timestamptz, now())
    );
  end loop;
end;
$$;

revoke all on function public.replace_workspace(jsonb) from public;
revoke all on function public.replace_workspace(jsonb) from anon;
grant execute on function public.replace_workspace(jsonb) to authenticated;
