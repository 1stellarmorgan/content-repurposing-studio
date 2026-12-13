create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  category text not null default '',
  audience text not null default '',
  voice text not null default '',
  key_message text not null default '',
  guardrails text not null default '',
  channels text[] not null default '{}',
  color text not null default '#657c70',
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  brand_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  type text not null check (type in ('repurpose', 'footage')),
  status text not null default 'Draft' check (status in ('Draft', 'In review', 'Approved')),
  source_text text not null default '',
  drafts jsonb not null default '[]'::jsonb check (jsonb_typeof(drafts) = 'array'),
  media_object_path text,
  media_file_name text,
  media_size_bytes bigint check (media_size_bytes is null or media_size_bytes between 1 and 2147483648),
  created_at timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade,
  unique (id, workspace_id),
  check (
    (type = 'footage' or (media_object_path is null and media_file_name is null and media_size_bytes is null))
    and (media_object_path is null or media_object_path like workspace_id::text || '/' || id::text || '/%')
  )
);

create index workspace_members_user_id_idx on public.workspace_members (user_id);
create index brands_workspace_id_idx on public.brands (workspace_id);
create index projects_workspace_id_created_at_idx on public.projects (workspace_id, created_at desc);
create index projects_brand_workspace_idx on public.projects (brand_id, workspace_id);

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brands enable row level security;
alter table public.projects enable row level security;
alter table storage.objects enable row level security;

grant usage on schema public to authenticated;
revoke all on public.workspaces, public.workspace_members, public.brands, public.projects from anon, authenticated;
grant select, delete on public.workspaces to authenticated;
grant update (name) on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.brands, public.projects to authenticated;

create or replace function private.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members as wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_workspace_owner(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members as wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
      and wm.role = 'owner'
  );
$$;

create or replace function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  created_workspace_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if workspace_name is null or char_length(btrim(workspace_name)) not between 1 and 120 then
    raise exception 'Workspace name must be between 1 and 120 characters';
  end if;

  insert into public.workspaces (name, created_by)
  values (btrim(workspace_name), current_user_id)
  returning id into created_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (created_workspace_id, current_user_id, 'owner');

  return created_workspace_id;
end;
$$;

create or replace function private.can_access_project_media(target_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects as p
    join public.workspace_members as wm
      on wm.workspace_id = p.workspace_id
    where p.workspace_id::text = (storage.foldername(target_object_name))[1]
      and p.id::text = (storage.foldername(target_object_name))[2]
      and p.type = 'footage'
      and wm.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_workspace_member(uuid) from public, anon;
revoke all on function private.is_workspace_owner(uuid) from public, anon;
revoke all on function public.create_workspace(text) from public, anon;
revoke all on function private.can_access_project_media(text) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.is_workspace_owner(uuid) to authenticated;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function private.can_access_project_media(text) to authenticated;

create policy "Members can read their workspaces"
  on public.workspaces for select to authenticated
  using (private.is_workspace_member(id));
create policy "Owners can update their workspaces"
  on public.workspaces for update to authenticated
  using (private.is_workspace_owner(id))
  with check (private.is_workspace_owner(id));
create policy "Owners can delete their workspaces"
  on public.workspaces for delete to authenticated
  using (private.is_workspace_owner(id));

create policy "Members can read workspace membership"
  on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()) or private.is_workspace_member(workspace_id));
create policy "Owners can add workspace members"
  on public.workspace_members for insert to authenticated
  with check (private.is_workspace_owner(workspace_id));
create policy "Owners can update workspace members"
  on public.workspace_members for update to authenticated
  using (private.is_workspace_owner(workspace_id))
  with check (private.is_workspace_owner(workspace_id));
create policy "Owners can remove workspace members"
  on public.workspace_members for delete to authenticated
  using (private.is_workspace_owner(workspace_id));

create policy "Members can read brands"
  on public.brands for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can add brands"
  on public.brands for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Members can update brands"
  on public.brands for update to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));
create policy "Members can delete brands"
  on public.brands for delete to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Members can read projects"
  on public.projects for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can add projects"
  on public.projects for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Members can update projects"
  on public.projects for update to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));
create policy "Members can delete projects"
  on public.projects for delete to authenticated
  using (private.is_workspace_member(workspace_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'raw-footage',
  'raw-footage',
  false,
  2147483648,
  array['video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Workspace members can read project footage"
  on storage.objects for select to authenticated
  using (bucket_id = 'raw-footage' and private.can_access_project_media(name));
create policy "Workspace members can upload project footage"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'raw-footage' and private.can_access_project_media(name));
create policy "Workspace members can replace project footage"
  on storage.objects for update to authenticated
  using (bucket_id = 'raw-footage' and private.can_access_project_media(name))
  with check (bucket_id = 'raw-footage' and private.can_access_project_media(name));
create policy "Workspace members can delete project footage"
  on storage.objects for delete to authenticated
  using (bucket_id = 'raw-footage' and private.can_access_project_media(name));
