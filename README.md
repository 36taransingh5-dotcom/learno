# Learno

Free 10-minute Year 7 maths diagnostic, then short practice on each pupil's weakest topics.
See [`docs/PRD.md`](docs/PRD.md) for the spec and [`CLAUDE.md`](CLAUDE.md) for stack, rules and commands.

## Quick start

```
npm install
cp .env.example .env.local
npm run dev
npm test
```

## Setting up Supabase

1. Create a Supabase project in an **EU region** (e.g. London, eu-west-2).
2. In the SQL editor, run each file in `supabase/migrations/` in order, then `supabase/seed.sql`, then `supabase/seed_templates.sql`.
3. Copy the project URL, publishable key and secret key into `.env.local`.
4. Auth > Providers: enable Email with magic links. Add `http://localhost:3000` and your Vercel URL as redirect URLs.

## Deploying to Vercel

Import the GitHub repo in Vercel, set **Root Directory** to `learno`, add the variables from `.env.example`, deploy.
