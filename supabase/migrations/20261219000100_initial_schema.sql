-- Learno MVP schema. See docs/PRD.md "Data model".
-- Privacy: pupils are a code and a "Pupil N" label only. No personal data columns, by design.

create extension if not exists pgcrypto;

create type public.attempt_context as enum ('diagnostic', 'practice', 'post_test');
create type public.session_type as enum ('diagnostic', 'practice', 'post_test');
create type public.ai_log_kind as enum ('hint', 'explanation');

-- Facilitators: one row per Supabase auth user (magic link).
create table public.facilitators (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text,
  organisation text,
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  facilitator_id uuid not null references public.facilitators (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index groups_facilitator_id_idx on public.groups (facilitator_id);

create table public.pupils (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  -- 6 characters from an alphabet without lookalikes (no 0/O, 1/I/L, 2/Z, 5/S, 8/B, U/V).
  code text not null unique check (code ~ '^[ACDEFGHJKMNPQRTWXY3479]{6}$'),
  -- Enforced format so nobody can type a child's name in here.
  display_label text not null check (display_label ~ '^Pupil [0-9]{1,3}$'),
  created_at timestamptz not null default now(),
  unique (group_id, display_label)
);
create index pupils_group_id_idx on public.pupils (group_id);

create table public.topics (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  sort_order smallint not null unique
);

-- Mirrors the question templates in src/lib/questions. Seeded from code.
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  topic_id smallint not null references public.topics (id),
  difficulty smallint not null check (difficulty between 1 and 3),
  generator_key text not null unique,
  explanation_style text,
  active boolean not null default true
);
create index templates_topic_id_idx on public.templates (topic_id);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  pupil_id uuid not null references public.pupils (id) on delete cascade,
  type public.session_type not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  score numeric(5, 4) check (score between 0 and 1)
);
create index sessions_pupil_id_idx on public.sessions (pupil_id, started_at desc);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  pupil_id uuid not null references public.pupils (id) on delete cascade,
  session_id uuid references public.sessions (id) on delete cascade,
  template_id uuid not null references public.templates (id),
  params jsonb not null,
  answer_given text not null check (char_length(answer_given) <= 40),
  correct boolean not null,
  hints_used smallint not null default 0 check (hints_used between 0 and 2),
  ms_taken integer check (ms_taken >= 0),
  context public.attempt_context not null,
  created_at timestamptz not null default now()
);
create index attempts_pupil_id_idx on public.attempts (pupil_id, created_at);
create index attempts_session_id_idx on public.attempts (session_id);

create table public.mastery (
  pupil_id uuid not null references public.pupils (id) on delete cascade,
  topic_id smallint not null references public.topics (id),
  score numeric(5, 4) not null default 0.5 check (score between 0 and 1),
  attempts_count integer not null default 0 check (attempts_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (pupil_id, topic_id)
);

create table public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid references public.attempts (id) on delete cascade,
  kind public.ai_log_kind not null,
  prompt text not null,
  output text not null,
  created_at timestamptz not null default now()
);
create index ai_logs_created_at_idx on public.ai_logs (created_at desc);

-- Create the facilitator row when someone signs up with a magic link.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.facilitators (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
