@AGENTS.md

# Learno (shown to users as "Piko")

A free 10-minute Year 7 maths diagnostic, then short targeted practice. Full spec: `docs/PRD.md`.
The app and its AI coach are both called **Piko** in the UI: the name lives only in `src/lib/brand.ts`.
The repo, Vercel project, database and the `learno_pupil` cookie keep the old name on purpose.
Live at https://pikomaths.vercel.app (printed on code slips, `APP_ADDRESS`) and https://learno-murex.vercel.app.
Teacher magic links only work from an address listed in Supabase Auth > URL Configuration > Redirect URLs.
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
- Hints/explanations model, server routes only: OpenAI (`OPENAI_API_KEY`, `OPENAI_MODEL`, default gpt-6-luna)
  if set, else Claude API (Haiku). `src/lib/ai/model.ts` picks. Sonnet offline for drafting templates.

## Folders

```
docs/PRD.md                 the spec
supabase/migrations/        SQL migrations (schema + RLS), applied in filename order
supabase/seed.sql           topics seed, safe to re-run
supabase/seed_templates.sql templates rows, GENERATED from code by `npm run content`
supabase/config.jsonc       local Supabase stack (`npx supabase start`)
supabase/tests/             local-only Supabase stub + RLS assertions used by `npm run db:check`
scripts/                    generate-content.ts (seed SQL + review sheet), db-check.sh
e2e/run.ts                  full browser run of both roles against the local stack (`npm run e2e`)
docs/template-review.md     GENERATED sample questions for a person to review
src/app/                    pupil: /start (code), /home, /session/[id] (player), /session/[id]/done
                            facilitator: /facilitator, /facilitator/groups/[id] (+ /codes, /export.csv)
                            /auth/callback (magic link), actions/ (server actions for both roles)
src/lib/pupil/              signed pupil cookie (auth.ts) and all pupil reads/writes (service.ts)
src/lib/facilitator/        facilitator reads/writes through the RLS client, CSV
src/lib/flow/               diagnostic plan (12 + 8 adaptive), practice plan (6 focus + 2 review),
                            London dates and streaks, pre/post results
src/lib/ai/                 prompt, model.ts (picks OpenAI or Claude), openai.ts / claude.ts (structured output), reply validation,
                            stored fallbacks, cache + log (service.ts)
src/lib/render/math.ts      text with $...$ -> escaped HTML + MathML (no KaTeX JS/CSS/fonts on the page)
src/lib/supabase/           client.ts (browser), server.ts (server + admin), proxy.ts, types.ts
src/lib/topics.ts           the 12 topics (single source of truth, mirrored by seed.sql)
src/lib/math/               exact Rational, linear expressions, seeded RNG
src/lib/questions/          36 templates (3 per topic, difficulty 1-3): params(rng) then generate(params)
                            -> { prompt, answer, workedSolution }. Store params; rebuild to mark.
src/lib/checker/            exact answer checking (integers, decimals, fractions, %, ratios, linear expressions)
src/lib/mastery/            mastery score rule from the PRD
src/lib/demo/               demo mode: simulated histories through the real planners (simulate.ts), throwaway
                            demo accounts listed in demo_accounts, deleted after 24 hours (service.ts)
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
npm run db:check              # migrations + seeds on a throwaway local Postgres, then RLS checks
npm run content               # regenerate supabase/seed_templates.sql and docs/template-review.md
npx supabase start            # local stack; then `npx supabase db reset` to apply migrations + seeds
npm run e2e                   # browser run of both roles (needs `npm run build && npm start` + local stack)
```

Database: apply `supabase/migrations/*.sql`, then `supabase/seed.sql`, then `supabase/seed_templates.sql`
in the Supabase SQL editor,
or with the Supabase CLI (`supabase link` then `supabase db push`).

Deploy: Vercel project at the repository root. Add the variables from `.env.example`
in Vercel project settings. Pushing to the main branch deploys production; other branches get previews.

## Conventions

- Commit after each PRD phase works. Tests before features in the checker, templates and mastery.
- Adding or changing a template: add an oracle in `templates.test.ts` (an independent way to get the
  answer, ideally by reading the question text), run `npm run content`, and review the new samples.
- Never rename a template key once pupils have attempts against it; add a new template instead.
- The server marks by rebuilding the question from (template key, params). Never trust an answer
  or correctness flag sent by the browser.
- Keep pages light (target under 200 KB) and mobile first: big tap targets, one question per screen.
- Friendly language for pupils: "check", "practice", never "test" or "exam" in pupil UI.
- Pages read cookies/params inside `<Suspense>` (Cache Components). Code that reads the clock in a
  server render calls `await io()` first (see `getPupilId`, `getFacilitator`).
- Session flow: `session_items` hold the planned questions (template + params). The browser sends only
  (item id, typed answer); the server checks ownership, order, rebuilds and marks. Hints are counted in
  `session_items.hints_served`, explanations only after a recorded wrong attempt.
- The diagnostic has no feedback or hints. Practice shows right/wrong, worked steps and the AI explanation.
