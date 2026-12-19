-- Demo mode: throwaway accounts made by the "Try the demo" buttons.
-- Each demo (pupil or teacher) is a hidden auth user that owns a demo group. Deleting the auth user
-- cascades through facilitators -> groups -> pupils -> sessions, attempts and mastery.
-- The server deletes demo accounts older than 24 hours. RLS on, no policies: server only, so nobody
-- can mark or unmark their own account as a demo.
create table public.demo_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index demo_accounts_created_at_idx on public.demo_accounts (created_at);

alter table public.demo_accounts enable row level security;
