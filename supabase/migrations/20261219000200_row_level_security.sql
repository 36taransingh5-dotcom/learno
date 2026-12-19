-- Row-level security: a facilitator sees only their own groups and those groups' pupils.
-- Pupils have no Supabase account. Pupil reads and writes go through server routes using
-- the secret key (service_role), which bypasses RLS, after verifying the signed pupil cookie.

alter table public.facilitators enable row level security;
alter table public.groups enable row level security;
alter table public.pupils enable row level security;
alter table public.topics enable row level security;
alter table public.templates enable row level security;
alter table public.sessions enable row level security;
alter table public.attempts enable row level security;
alter table public.mastery enable row level security;
alter table public.ai_logs enable row level security;

-- True when the pupil belongs to a group owned by the signed-in facilitator.
create function public.is_my_pupil(p_pupil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pupils p
    join public.groups g on g.id = p.group_id
    where p.id = p_pupil_id
      and g.facilitator_id = (select auth.uid())
  );
$$;
revoke all on function public.is_my_pupil(uuid) from public;
grant execute on function public.is_my_pupil(uuid) to authenticated;

-- facilitators: read and edit your own row.
create policy "facilitators read own row" on public.facilitators
  for select to authenticated using (id = (select auth.uid()));
create policy "facilitators update own row" on public.facilitators
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- groups: full control of your own groups.
create policy "groups owner select" on public.groups
  for select to authenticated using (facilitator_id = (select auth.uid()));
create policy "groups owner insert" on public.groups
  for insert to authenticated with check (facilitator_id = (select auth.uid()));
create policy "groups owner update" on public.groups
  for update to authenticated
  using (facilitator_id = (select auth.uid())) with check (facilitator_id = (select auth.uid()));
create policy "groups owner delete" on public.groups
  for delete to authenticated using (facilitator_id = (select auth.uid()));

-- pupils: create and see pupils in your own groups.
create policy "pupils owner select" on public.pupils
  for select to authenticated
  using (exists (select 1 from public.groups g where g.id = group_id and g.facilitator_id = (select auth.uid())));
create policy "pupils owner insert" on public.pupils
  for insert to authenticated
  with check (exists (select 1 from public.groups g where g.id = group_id and g.facilitator_id = (select auth.uid())));
create policy "pupils owner delete" on public.pupils
  for delete to authenticated
  using (exists (select 1 from public.groups g where g.id = group_id and g.facilitator_id = (select auth.uid())));

-- topics and templates: reference data, readable by any signed-in facilitator.
create policy "topics readable" on public.topics for select to authenticated using (true);
create policy "templates readable" on public.templates for select to authenticated using (true);

-- Results: facilitators can read their own pupils' results. Only the server writes them.
create policy "sessions owner select" on public.sessions
  for select to authenticated using (public.is_my_pupil(pupil_id));
create policy "attempts owner select" on public.attempts
  for select to authenticated using (public.is_my_pupil(pupil_id));
create policy "mastery owner select" on public.mastery
  for select to authenticated using (public.is_my_pupil(pupil_id));

-- ai_logs: no policies. Only the service role (server and the founder's spot checks) can read.
