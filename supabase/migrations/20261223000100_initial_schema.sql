-- EasyFlow initial production schema.
--
-- Every user-owned table is protected with Row-Level Security keyed on auth.uid().
-- Calendar dates (due_date, planned_for) are DATE values with local-calendar meaning;
-- timestamps are timestamptz. Clients send uuid ids and updated_at values; server-side
-- operations (complete_task, replace_workspace) run transactionally.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  timezone text not null default 'UTC' check (char_length(timezone) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 45),
  description text not null default '' check (char_length(description) <= 240),
  color text not null default 'violet' check (color in ('violet', 'green', 'orange', 'blue')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  details text not null default '' check (char_length(details) <= 2000),
  due_date date,
  planned_for date,
  is_important boolean not null default false,
  urgency_override boolean,
  estimate_minutes integer check (
    estimate_minutes is null or (estimate_minutes between 1 and 1440)
  ),
  repeat_rule text not null default 'none' check (repeat_rule in ('none', 'weekly', 'monthly')),
  repeats_from uuid unique references public.tasks (id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_not_self_recurring check (repeats_from is null or repeats_from <> id)
);

create table public.notes (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 90),
  body text not null default '' check (char_length(body) <= 10000),
  tag text not null default 'Quick note' check (
    tag in ('Quick note', 'Project idea', 'Personal', 'Study note')
  ),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.focus_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint focus_sessions_ends_after_start check (
    ended_at is null or ended_at >= started_at
  )
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index projects_user_id_idx on public.projects (user_id);
create index projects_user_archived_idx on public.projects (user_id, archived_at);

create index tasks_user_id_idx on public.tasks (user_id);
create index tasks_user_due_date_idx on public.tasks (user_id, due_date);
create index tasks_user_planned_for_idx on public.tasks (user_id, planned_for);
create index tasks_user_completed_idx on public.tasks (user_id, completed_at);
create index tasks_user_project_idx on public.tasks (user_id, project_id);

create index notes_user_id_idx on public.notes (user_id);
create index notes_user_updated_idx on public.notes (user_id, updated_at desc);

create index focus_sessions_user_idx on public.focus_sessions (user_id, started_at desc);
create index focus_sessions_task_idx on public.focus_sessions (task_id);

-- ---------------------------------------------------------------------------
-- Integrity helpers
-- ---------------------------------------------------------------------------

-- Enforce that a task can only reference a project and a recurrence source that
-- belong to the same user. RLS alone protects row access but does not validate
-- cross-row ownership for foreign-key references.
create or replace function public.enforce_task_links()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.project_id is not null and not exists (
    select 1 from public.projects p
    where p.id = new.project_id and p.user_id = new.user_id
  ) then
    raise exception 'Project % does not belong to this user', new.project_id
      using errcode = '23503';
  end if;

  if new.repeats_from is not null and not exists (
    select 1 from public.tasks t
    where t.id = new.repeats_from and t.user_id = new.user_id
  ) then
    raise exception 'Recurring source task % does not belong to this user', new.repeats_from
      using errcode = '23503';
  end if;

  return new;
end;
$$;

create trigger tasks_enforce_links
before insert or update of user_id, project_id, repeats_from on public.tasks
for each row execute function public.enforce_task_links();

-- Create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, created_at, updated_at)
  values (
    new.id,
    left(
      coalesce(
        nullif(new.raw_user_meta_data ->> 'name', ''),
        split_part(coalesce(new.email, ''), '@', 1)
      ),
      80
    ),
    now(),
    now()
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.focus_sessions enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (auth.uid() = id);

create policy "projects_select_own" on public.projects
  for select to authenticated using (auth.uid() = user_id);
create policy "projects_insert_own" on public.projects
  for insert to authenticated with check (auth.uid() = user_id);
create policy "projects_update_own" on public.projects
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "projects_delete_own" on public.projects
  for delete to authenticated using (auth.uid() = user_id);

create policy "tasks_select_own" on public.tasks
  for select to authenticated using (auth.uid() = user_id);
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "tasks_update_own" on public.tasks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using (auth.uid() = user_id);

create policy "notes_select_own" on public.notes
  for select to authenticated using (auth.uid() = user_id);
create policy "notes_insert_own" on public.notes
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notes_update_own" on public.notes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notes_delete_own" on public.notes
  for delete to authenticated using (auth.uid() = user_id);

create policy "focus_sessions_select_own" on public.focus_sessions
  for select to authenticated using (auth.uid() = user_id);
create policy "focus_sessions_insert_own" on public.focus_sessions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "focus_sessions_update_own" on public.focus_sessions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "focus_sessions_delete_own" on public.focus_sessions
  for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Privileges (RLS still applies to authenticated and anon roles)
-- ---------------------------------------------------------------------------

revoke all on public.profiles from anon;
revoke all on public.projects from anon;
revoke all on public.tasks from anon;
revoke all on public.notes from anon;
revoke all on public.focus_sessions from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update, delete on public.focus_sessions to authenticated;

grant all on public.profiles to service_role;
grant all on public.projects to service_role;
grant all on public.tasks to service_role;
grant all on public.notes to service_role;
grant all on public.focus_sessions to service_role;

-- ---------------------------------------------------------------------------
-- complete_task: idempotent completion + recurring successor creation
-- ---------------------------------------------------------------------------

create or replace function public.complete_task(
  p_task_id uuid,
  p_successor_id uuid default null,
  p_today date default current_date
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  t public.tasks%rowtype;
  v_successor_id uuid;
  v_next date;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select * into t
  from public.tasks
  where id = p_task_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;

  if t.completed_at is not null then
    return;
  end if;

  update public.tasks
  set completed_at = now(), updated_at = now()
  where id = t.id;

  if t.repeat_rule <> 'none' then
    v_successor_id := coalesce(p_successor_id, gen_random_uuid());
    v_next := case
      when t.repeat_rule = 'weekly' then coalesce(t.due_date, p_today) + 7
      when t.repeat_rule = 'monthly' then (coalesce(t.due_date, p_today) + interval '1 month')::date
      else coalesce(t.due_date, p_today)
    end;

    insert into public.tasks (
      id, user_id, project_id, title, details, due_date, planned_for,
      is_important, urgency_override, estimate_minutes, repeat_rule, repeats_from,
      completed_at, created_at, updated_at
    )
    values (
      v_successor_id, auth.uid(), t.project_id, t.title, t.details, v_next, null,
      t.is_important, t.urgency_override, t.estimate_minutes, t.repeat_rule, t.id,
      null, now(), now()
    )
    on conflict (repeats_from) do nothing;
  end if;
end;
$$;

revoke all on function public.complete_task(uuid, uuid, date) from public;
revoke all on function public.complete_task(uuid, uuid, date) from anon;
grant execute on function public.complete_task(uuid, uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- replace_workspace: transactional backup import / erase
-- ---------------------------------------------------------------------------

create or replace function public.replace_workspace(p_payload jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  item jsonb;
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if p_payload is null
    or jsonb_typeof(p_payload -> 'tasks') is distinct from 'array'
    or jsonb_typeof(p_payload -> 'notes') is distinct from 'array'
    or jsonb_typeof(p_payload -> 'projects') is distinct from 'array'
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
end;
$$;

revoke all on function public.replace_workspace(jsonb) from public;
revoke all on function public.replace_workspace(jsonb) from anon;
grant execute on function public.replace_workspace(jsonb) to authenticated;
