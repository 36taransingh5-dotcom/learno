@AGENTS.md

# Learno

A free 10-minute Year 7 maths diagnostic, then short targeted practice. Full spec: `docs/PRD.md`.
Start every session by reading `docs/PRD.md` and this file. Plan before writing code in each phase.

## Hard rules

1. **Answers are checked in code, never by the LLM.** `src/lib/checker` decides right or wrong.
   The Claude API is only for hints and explanations, and it is always given the code-verified
   correct answer. The LLM never marks, never picks the next question, never chats freely.
2. **No pupil personal data, ever.** Pupils are a 6-character code plus a label like "Pupil 7".
   No names, emails, birthdays, schools-by-name-per-pupil, IPs in logs, analytics or tracking.
   The database enforces the label format; do not loosen it.
3. **Pupils never send free text to the LLM.** Prompts are built on the server from the question,
   the answers and the step only.
4. **Wrong maths shown to a child is the worst bug.** Every question template has tests that
   regenerate it many times and check the stored answer independently.

## Stack

- Next.js 16 (App Router, `src/` dir, Cache Components on) + TypeScript + Tailwind 4.
  This Next.js is newer than most training data: read `node_modules/next/dist/docs/` before
  using an API. `middleware` is now `proxy` (`src/proxy.ts`). `cookies()` is async.
- Supabase (Postgres, EU region) with row-level security. Facilitators use magic-link auth.
- Pupils have **no** Supabase account: they get a signed cookie from their code, and pupil
  routes use the admin client (`createAdminClient`) scoped to that pupil's id.
- KaTeX for maths display. Vitest for tests. Hosted on Vercel.
- Claude API (Haiku live, Sonnet offline for drafting templates), server routes only.

## Folders

```
docs/PRD.md                 the spec
supabase/migrations/        SQL migrations (schema + RLS), applied in filename order
supabase/seed.sql           topics seed, safe to re-run
scripts/                    seed and maintenance scripts
src/app/                    routes: (pupil) pages, /facilitator pages, /api routes
src/lib/supabase/           client.ts (browser), server.ts (server + admin), proxy.ts, types.ts
src/lib/topics.ts           the 12 topics (single source of truth, mirrored by seed.sql)
src/lib/questions/          question templates: generate(rng) -> { prompt, answer, workedSolution }
src/lib/checker/            exact answer checking (integers, decimals, fractions, %, linear expressions)
src/lib/mastery/            mastery score rule from the PRD
src/proxy.ts                refreshes facilitator Supabase session
```

## Commands

Run from this folder (`learno/`):

```
npm install
cp .env.example .env.local    # then fill in Supabase keys
npm run dev                   # http://localhost:3000
npm test                      # Vitest, once
npm run test:watch            # Vitest, watch mode
npm run lint
npm run typecheck
npm run build
npm run db:check              # apply migrations + seed to a throwaway local Postgres
```

Database: apply `supabase/migrations/*.sql` then `supabase/seed.sql` in the Supabase SQL editor,
or with the Supabase CLI (`supabase link` then `supabase db push`).

Deploy: Vercel project with Root Directory set to `learno`. Add the variables from `.env.example`
in Vercel project settings. Pushing to the main branch deploys production; other branches get previews.

## Conventions

- Commit after each PRD phase works. Tests before features in the checker, templates and mastery.
- Keep pages light (target under 200 KB) and mobile first: big tap targets, one question per screen.
- Friendly language for pupils: "check", "practice", never "test" or "exam" in pupil UI.
