# Piko (repo: learno)

A free 10-minute Year 7 maths check, then short practice on each pupil's weakest topics.
Built for tutoring clubs and charities. No pupil names, no adverts, no tracking.

- Spec: [`docs/PRD.md`](docs/PRD.md). Rules, stack and conventions: [`CLAUDE.md`](CLAUDE.md).
- Sample questions for review: [`docs/template-review.md`](docs/template-review.md).
- Screenshots (from the end-to-end run): [`docs/screenshots/`](docs/screenshots).

## What it does

**Pupils** (phone first, no account): type the 6-character code from their teacher.
- **Starting check**: 20 questions, about 10 minutes. One easy question on each of the 12 topics,
  then 8 follow-ups: a second easy question where they slipped (two wrong in a row stops that topic),
  a harder one where they were right. No marks shown, and an "I don't know yet" button.
- **Practice**: 8 questions, 6 on their two weakest topics and 2 review. Up to 2 hints per question.
  A wrong answer shows the correct answer and a worked explanation. Streak and topic progress on the home screen.
- **Final check**: the same templates in the same order as the starting check, with new numbers.
- **Read aloud** button on every question (the browser's own speech, nothing sent anywhere).

**Facilitators** (magic-link sign-in):
- Create a group with N pupils: codes are generated, pupils are labelled "Pupil 1…N". Print the code slips.
- Red/amber/green grid per pupil and topic, practice sessions this week.
- Optional focus topic for the whole group. Open the final check when the programme ends.
- Results: for each pupil's 3 weakest starting-check topics, % correct before and after, and the gain.
- CSV export. Delete a group and all its data.

**How marking works**: every question comes from a code template (`src/lib/questions`) with an
exact answer. The server stores the template and its numbers, rebuilds the question and marks the
typed answer in code (`src/lib/checker`). The browser never gets the answer and is never trusted.
Claude (Haiku) writes hints and explanations only, is always given the code-verified answer, and
every reply is checked (length, no links, hints never contain the answer, explanations never claim
a different answer). If it fails a check, times out, or no API key is set, the template's own
human-reviewed method note and worked solution are shown instead.

## Run it locally

Needs Node 22+ and Docker (for the local Supabase stack).

```
npm install
npx supabase start            # local Postgres, auth and a test mailbox (Mailpit on :54324)
npx supabase db reset         # applies supabase/migrations, seed.sql and seed_templates.sql
cp .env.example .env.local    # fill in the URL and keys printed by `npx supabase status`
                              # and a PUPIL_SESSION_SECRET (openssl rand -base64 32)
npm run dev                   # http://localhost:3000
```

Facilitator magic-link emails arrive in the local mailbox at http://127.0.0.1:54324.
`OPENAI_API_KEY` (or `ANTHROPIC_API_KEY`) is optional: without one, hints and explanations use the stored fallbacks.

## Checks

```
npm test            # 376 unit tests: every template regenerated hundreds of times against independent oracles,
                    # the answer checker, mastery, planning, AI reply validation
npm run lint
npm run typecheck
npm run build
npm run db:check    # migrations + seeds on a throwaway Postgres, then row-level security assertions
npm run e2e         # full browser run (needs `npm run build && npm start` and the local Supabase stack)
```

The end-to-end run covers: magic-link sign-in, group and codes, a pupil on an iPhone-sized screen
doing the starting check, practice with hints and an explanation, the focus topic, the final check,
results and CSV, a second facilitator seeing nothing of the first, deleting a group, and page weight
(a cold load of the question page is about 155 KB, target under 200 KB).

## Deploy

1. **Supabase**: create a project in an **EU region** (e.g. London). Either `npx supabase link` then
   `npx supabase db push`, or run each file in `supabase/migrations/` in order in the SQL editor, then
   `supabase/seed.sql` and `supabase/seed_templates.sql`.
   Auth → URL configuration: set the Site URL to your production URL and add
   `https://<your-domain>/auth/callback` as a redirect URL. Set up custom SMTP for real email volume.
2. **Vercel**: import this repository, add the variables from `.env.example` (and optionally
   `NEXT_PUBLIC_SITE_URL`), deploy. If the app lives in a subfolder of a bigger repo, set Root Directory to it.
3. Recommended: a Vercel Firewall rate-limit rule on `POST /start` (the app also limits wrong codes per instance).

## Privacy

- Pupils are a random code and a "Pupil N" label, enforced by database checks. No names, emails or birthdays.
- No analytics, cookies other than the sign-in ones, adverts or third-party scripts. IP addresses are not stored.
- Pupils never type free text to the AI: prompts are built on the server from the question, the
  correct answer and the pupil's answer reduced to maths characters.
- Model-written hints and explanations are logged (without any pupil identity) for spot checks.
- Deleting a group deletes every code, answer and result in it.
