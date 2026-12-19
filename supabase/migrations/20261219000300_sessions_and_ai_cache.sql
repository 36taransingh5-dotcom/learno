-- Phase 3-6: group settings, the planned questions of each session, and the AI output cache.

-- Group settings set by the facilitator (FR9 post-test, FR14 assign a topic).
alter table public.groups
  add column post_test_open boolean not null default false,
  add column assigned_topic_id smallint references public.topics (id);

-- The questions planned for a session, in order. The server stores the params it generated so it
-- can rebuild and mark each question; the browser only ever sends (item id, answer text).
create table public.session_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  position smallint not null check (position between 1 and 40),
  template_id uuid not null references public.templates (id),
  topic_id smallint not null references public.topics (id),
  difficulty smallint not null check (difficulty between 1 and 3),
  params jsonb not null,
  -- Hints actually served by the server for this item (never trusted from the browser).
  hints_served smallint not null default 0 check (hints_served between 0 and 2),
  shown_at timestamptz,
  created_at timestamptz not null default now(),
  unique (session_id, position)
);
create index session_items_session_id_idx on public.session_items (session_id, position);

-- One attempt per planned item.
alter table public.attempts
  add column session_item_id uuid unique references public.session_items (id) on delete cascade;

-- Validated hint and explanation texts, keyed by a hash of (kind, template, params, step or answer).
-- No pupil data: the key is built from the question, never from who asked.
create table public.ai_cache (
  cache_key text primary key check (char_length(cache_key) = 64),
  kind public.ai_log_kind not null,
  output jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.session_items enable row level security;
alter table public.ai_cache enable row level security;

-- session_items: facilitators may read their own pupils' planned items (results pages).
create policy "session_items owner select" on public.session_items
  for select to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and public.is_my_pupil(s.pupil_id)));

-- ai_cache: no policies. Server only.

-- At most one diagnostic and one post-test per pupil (guards against a double tap on "Start").
create unique index sessions_one_diagnostic_idx on public.sessions (pupil_id, type)
  where type in ('diagnostic', 'post_test');
