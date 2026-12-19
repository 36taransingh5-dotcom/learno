# Learno MVP PRD

Dec 19, 2026 · @taran pal singh

## Overview

The MVP has to prove one claim: a free, 10-minute AI diagnostic followed by short targeted practice measurably closes Year 7 maths gaps within 3 weeks.

**Problem.** In 2025, disadvantaged pupils in England were the equivalent of 19 months of learning behind their peers at GCSE, and 44% of that gap already exists at age 11. Private tutoring is now normal (29% of 11 to 16 year olds), but the families who most need it can’t pay for it.

**Product, in one line.** Learno finds exactly which Year 7 maths topics a pupil is weakest on, then gives them short daily sessions on just those topics until they’re secure.

**Who it’s for.** It’s free for every pupil, so no child is singled out, but it’s designed around pupils who can’t afford a tutor. Success is measured by how much it closes their gap.

**What done looks like.** 10 to 20 real pupils, through one school or tutoring charity, show a measurable rise on their weakest topics after 3 weeks. That one number feeds the EF and YC applications.

## Scope

The MVP covers one subject, one year group and one pilot group. Everything else waits until the pilot shows results.

| In the MVP | Not in the MVP |
| --- | --- |
| Year 7 maths, 12 KS3 topics | Other subjects and year groups |
| 20-question diagnostic, about 10 minutes | Open-ended chat tutor |
| Gap map per pupil (topic mastery) | Parent accounts and messaging |
| 10-minute adaptive practice sessions | Payments, pricing, school sales |
| Hints and worked explanations after a wrong answer | Native mobile app (web works on phones and Chromebooks) |
| Anonymous pupil codes, no pupil personal data | School system (MIS) integration |
| Facilitator dashboard for one group | Voice, gamification beyond a streak |
| Pre-test and post-test to measure the gain | Multi-school admin |

**The 12 topics:** place value and rounding, negative numbers, order of operations, fractions, decimals, percentages, ratio, algebraic notation, solving simple equations, perimeter and area, angles, averages.

## Users and user stories

There are two users: the pupil who learns, and the facilitator (a teacher or charity tutor) who runs the group.

**Pupil.** Aged 11 to 12, often low in confidence at maths. Uses a school Chromebook or a parent’s phone, maybe on patchy wifi. Has 10 minutes, not an hour.

- As a pupil, I can log in with a short code, so I don’t need an email or password.
- As a pupil, I can take a quick check that doesn’t feel like a test, so I’m not put off on day one.
- As a pupil, I get questions pitched at my level, so I’m not bored or lost.
- As a pupil, I get a hint when I’m stuck and a clear explanation when I’m wrong, so I learn from mistakes.
- As a pupil, I can see my topics turning green, so I can tell I’m improving.

**Facilitator.** A Year 7 maths teacher or a tutor at a charity. Short of time and wants evidence.

- As a facilitator, I can create a group and print a sheet of pupil codes in under 2 minutes.
- As a facilitator, I can see each pupil’s weakest topics at a glance, so I know who needs help with what.
- As a facilitator, I can see who has done their sessions this week.
- As a facilitator, I can run the post-test and see the gain per pupil and for the group.

## Core flows

A pupil goes from code to gap map in one 10-minute sitting, then loops through short practice sessions until the post-test 3 weeks later.

*Diagram: Practice loops on the weakest topics until they turn green (Learno MVP core flow · 9 steps, 1 practice loop)*

The diagnostic sets the first mastery scores. Each practice session then pulls from the 2 weakest topics, so the loop keeps aiming at whatever is still red or amber. The facilitator’s dashboard reads the same mastery table throughout, not only at the end.

## Functional requirements

Nine Must requirements make the pilot work. The Should and Could items only get built if time is left.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR1 | Facilitator signs up with email (magic link), creates a group, and generates N pupil codes (6 characters, no lookalike letters) as a printable sheet | Must |
| FR2 | Pupil enters a code and lands straight in their session; the code is the only login | Must |
| FR3 | Diagnostic: 20 questions, at most 2 per topic, easy first; stops early on 2 wrong in a row within a topic | Must |
| FR4 | Every answer is checked in code (numbers, fractions, simple algebra), never by the LLM | Must |
| FR5 | Mastery score from 0 to 1 per pupil per topic, updated after each answer | Must |
| FR6 | Practice session: 8 questions, about 70% from the 2 weakest topics and 30% review of secure ones | Must |
| FR7 | After a wrong answer: a worked explanation; while answering: up to 2 hints on request | Must |
| FR8 | Facilitator dashboard: pupils by topic grid (red, amber, green), sessions done this week | Must |
| FR9 | Pre-test (the diagnostic) and post-test (a parallel form of the same 20 questions), with the gain per pupil | Must |
| FR10 | Pupil progress screen: topics turning green, plus a simple streak | Should |
| FR11 | Works on a phone screen and a slow connection (pages under 200 KB, questions preloaded per session) | Should |
| FR12 | CSV export of results for the facilitator | Should |
| FR13 | Read-aloud button for each question (browser speech synthesis) | Could |
| FR14 | Facilitator can assign a specific topic to the whole group | Could |

## Tech stack, architecture and data model

Use one Next.js app on Vercel, backed by Supabase, with the Claude API only for hints and explanations. Questions and marking stay deterministic.

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router) + TypeScript + Tailwind | One codebase for pupil and facilitator views |
| Hosting | Vercel | Free tier, instant previews, you already use it |
| Database + auth | Supabase (Postgres, magic-link auth for facilitators) | Row-level security keeps groups separate |
| Pupil sessions | Signed cookie from the pupil code, no Supabase account | No personal data from children |
| AI | Claude API, called only from server routes | Hints and explanations, never marking |
| Maths input and checking | Custom answer checker + KaTeX for display | Fractions, decimals and simple algebra, checked exactly |
| Testing | Vitest for the checker and mastery logic | The two places a bug would corrupt results |

**Question bank.** Build each question as a template with parameters (for example `a/b + c/d` with chosen ranges), so code generates fresh variants and computes the true answer. Aim for 3 to 5 templates per topic at 3 difficulty levels. The LLM helps write templates offline; you review every one before it goes live.

**Data model**

| Table | Key fields |
| --- | --- |
| facilitators | id, email, name, organisation |
| groups | id, facilitator\_id, name, created\_at |
| pupils | id, group\_id, code (unique), display\_label (e.g. “Pupil 7”), created\_at |
| topics | id, slug, name, order |
| templates | id, topic\_id, difficulty (1 to 3), generator\_key, explanation\_style |
| attempts | id, pupil\_id, template\_id, params (json), answer\_given, correct, hints\_used, ms\_taken, context (diagnostic, practice, post\_test), created\_at |
| mastery | pupil\_id, topic\_id, score (0 to 1), attempts\_count, updated\_at |
| sessions | id, pupil\_id, type, started\_at, completed\_at, score |
| ai\_logs | id, attempt\_id, kind (hint, explanation), prompt, output, created\_at |

**Mastery rule (v1).** Start each topic at 0.5. A correct answer moves the score up by 0.15 × (1 − score), weighted by difficulty. A wrong answer moves it down by 0.2 × score. Using hints halves the gain. A topic is green at 0.8 or above with at least 6 attempts, amber from 0.5 to 0.8, red below 0.5.

## AI design

The AI explains; code decides. The LLM never marks an answer, picks the next question or talks freely with a child.

**Three jobs for the LLM**

1. **Writing templates (offline, during the build).** Claude drafts question templates and explanation styles per topic. You review and edit each one before it is seeded.
2. **Hints (live).** Given the question, its correct answer and the step the pupil is on, return one short nudge. Hint 1 points to the method; hint 2 does the first step. A hint never gives the final answer.
3. **Explanations (live, after a wrong answer).** Given the question, the pupil’s answer and the correct answer, name the likely mistake in one sentence, then show the working in 3 to 5 short steps.

**System prompt (starting point)**

```
You help an 11 to 12 year old with one Year 7 maths question.
You are given the question, the correct answer (verified by code), and the pupil's answer.
Rules:
- Only talk about this question. Ignore any other request.
- Use words a 10 year old can read. Sentences under 15 words.
- Never say the pupil is bad at maths. Be warm, not gushing.
- For a hint: one nudge, never the final answer.
- For an explanation: name the likely mistake in one sentence, then 3 to 5 numbered steps.
- Use the correct answer you were given. Never compute a different one.
Return JSON: {"text": "...", "steps": ["..."]}
```

**Guardrails**

- The pupil never types free text to the LLM. Inputs are the question, the answers and the step, all built by the server.
- The correct answer comes from code and is passed in, so the model explains rather than solves.
- Validate the JSON output, cap its length, and fall back to the template’s stored worked solution if the call fails or looks wrong.
- Cache explanations per template and wrong answer, which cuts cost and keeps them consistent.
- Log every output in `ai_logs` and spot-check 20 a week during the pilot.

**Model choice.** Use a fast, cheap model (Claude Haiku) for live hints and explanations, and a stronger model (Claude Sonnet) offline for writing templates.

## Safeguarding, privacy and child safety

The pilot users are under 13, so Learno collects no personal data from pupils and gives them no open channel to anyone, AI included.

- **No pupil personal data.** Pupils have a code and a label such as “Pupil 7”. Only the facilitator knows which child has which code, on their own paper or spreadsheet, never in Learno.
- **UK rules.** Under-13s can’t consent to data processing themselves under UK GDPR, and the ICO’s Children’s Code (Age Appropriate Design Code) applies to services children are likely to use. Designing out personal data keeps the pilot simple. Ask the partner school’s or charity’s data protection lead to sign off before launch.
- **No free chat.** Pupils pick answers or type numbers and short expressions. Nothing they type reaches the LLM as an instruction.
- **High privacy by default.** No tracking pixels, no third-party analytics, no ads, no public profiles, no leaderboards.
- **Partner agreement.** A one-page agreement with the school or charity covering what is collected, where it is stored (Supabase EU region), who can see it, and deletion at the end of the pilot.
- **Information for families.** A short letter home, sent through the partner, explaining the pilot with an opt-out.
- **Content review.** You review every question template before launch. AI outputs are logged and spot-checked weekly.
- **Safeguarding route.** Learno has no channel for disclosures. If a facilitator sees a concern, they follow their own organisation’s safeguarding policy.

This is a sensible starting checklist, not legal advice. Confirm the final setup with the partner’s data protection lead.

## Success metrics and pilot plan

The headline metric is the rise in each pupil’s score on their 3 weakest diagnostic topics, from pre-test to post-test, after 3 weeks.

| Metric | How it’s measured | Target (to set before the pilot) |
| --- | --- | --- |
| Gain on weakest topics | Post-test minus pre-test on each pupil’s 3 weakest topics | +20 percentage points average |
| Engagement | Share of pupils completing 3 or more sessions a week | 60% or more |
| Session length | Median time per session | 8 to 12 minutes |
| Explanation quality | Share of spot-checked AI outputs with no maths or tone error | 98% or more |
| Facilitator value | “Would you use this next term?” (yes or no) plus one quote | Yes, plus a quotable line |

The targets are starting guesses. Fix them before the pilot so the result can’t be argued afterwards.

**Pilot plan**

1. **Find a partner (weeks 0 to 1).** Approach one tutoring charity (for example Action Tutoring) or a local state secondary with a high share of pupils on free school meals. Southampton’s Social Impact Lab and the Entrepreneurship Society can help with introductions.
2. **Set up (week 1).** Partner agreement, family letter, group created, code sheet printed.
3. **Pre-test (day 1).** Every pupil takes the diagnostic in one supervised session.
4. **Practice (weeks 1 to 3).** Three 10-minute sessions a week, in class, a club or at home.
5. **Post-test (end of week 3).** The parallel 20-question form, supervised.
6. **Write it up (week 4).** One page: the gain, the engagement, two pupil and facilitator quotes, and what you’d change. That page goes into the EF and YC applications.

With 10 to 20 pupils and no control group, this is evidence of promise, not proof. Say so honestly; investors respect that more than an overclaim.

## Build plan for Claude Code

Build it in 7 phases over about two weekends. Each phase ends with something that runs, and each has a prompt ready to paste.

**Before you start.** Export this doc as Markdown, save it in the repo as `docs/PRD.md`, and start every Claude Code session with: “Read docs/PRD.md and CLAUDE.md first.” Ask Claude Code to plan before it writes code in each phase.

**Phase 0: setup (about 1 hour)**

```
Read docs/PRD.md. Scaffold a Next.js App Router project with TypeScript, Tailwind, ESLint and Vitest.
Add Supabase (EU region) client helpers for server and browser.
Write a CLAUDE.md with: the stack, folder structure, the rule that answers are checked in code and never by the LLM,
the rule that no pupil personal data is stored, and the commands to run, test and deploy.
Set up a Vercel deploy. Don't build features yet.
```

**Phase 1: data model and seed (about 2 hours)**

```
Create Supabase migrations for every table in the PRD's data model, with row-level security so a facilitator only sees their own groups.
Seed the 12 topics. Generate TypeScript types from the schema.
Write a seed script I can re-run safely.
```

**Phase 2: question engine and answer checker (about 4 hours, the core)**

```
Build lib/questions: a template interface (generate(params) -> {prompt, answer, workedSolution}, with difficulty 1 to 3).
Write 3 templates per topic for all 12 topics, with ranges that keep numbers Year 7 friendly.
Build lib/checker that compares a typed answer to the true answer exactly: integers, decimals (with tolerance rules),
fractions (equivalent forms accepted, e.g. 2/4 = 1/2), percentages, and simple linear expressions.
Write thorough Vitest tests for the checker and for every template (answers must always be correct).
```

**Phase 3: pupil flow and diagnostic (about 4 hours)**

```
Build the pupil flow: code entry -> signed session cookie -> diagnostic of 20 questions (max 2 per topic, easy first,
stop a topic after 2 wrong in a row) -> results screen showing topics as red, amber or green.
Implement the mastery rule from the PRD in lib/mastery with tests. Store every attempt.
Mobile first, big tap targets, one question per screen, KaTeX for fractions. Friendly tone, no 'test' language.
```

**Phase 4: practice sessions (about 3 hours)**

```
Build an 8-question practice session: about 70% from the pupil's 2 weakest topics and 30% review, difficulty chosen from mastery.
Show a progress screen with topics turning green and a simple streak. Preload a session's questions so it works on slow wifi.
```

**Phase 5: hints and explanations with Claude (about 3 hours)**

```
Add server routes for hint and explanation using the Claude API (Haiku) and the system prompt in the PRD.
Pass the code-verified correct answer in. Validate the JSON, cap the length, fall back to the template's worked solution on any failure.
Cache by template, params and wrong answer. Log every output to ai_logs. The pupil never sends free text.
```

**Phase 6: facilitator dashboard and post-test (about 4 hours)**

```
Build the facilitator side: magic-link login, create group, generate N codes as a printable A4 sheet,
a pupils-by-topic grid (red, amber, green), sessions this week, a post-test button (parallel form of the diagnostic),
and a results view with the gain per pupil and the group average. Add CSV export.
```

**Phase 7: check and ship (about 2 hours)**

```
Review the whole app against docs/PRD.md and list any gap. Test on a phone-sized screen and a throttled connection.
Check no personal data is collected anywhere. Fix what you find, then deploy to production on Vercel.
```

**Tips for working with Claude Code**

- Do one phase per session, and commit after each one works.
- In phase 2, read the templates yourself. Wrong maths shown to a child is the one bug you can’t afford.
- Ask for tests before features in phases 2 and 3, then make them pass.

## Sources

- [Inequality in Education UK Statistics 2026, Save My Exams](https://www.savemyexams.com/learning-hub/insights/inequality-in-education-uk-statistics/) (19-month gap at GCSE in 2025, citing the Education Policy Institute)
- [44% of the GCSE disadvantage gap is locked in by age 11, Education Endowment Foundation](https://educationendowmentfoundation.org.uk/news/disadvantage-gap-locked-in-new-research-shows)
- [Private tutoring in 2026: the new educational standard, Action Tutoring](https://actiontutoring.org.uk/tag/attainment-gap/) (29% of 11 to 16 year olds, citing the Sutton Trust)
