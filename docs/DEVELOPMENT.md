# Development guide

How to run, configure and deploy Murshid. For what the project does and why, see the [README](../README.md) and the [case study](CASE_STUDY.md).

## Local setup

You need Node.js 20 or later.

```bash
git clone https://github.com/MohamadCode/murshid.git
cd murshid
npm install
cp .env.example .env.local   # every value is optional for a local demo (on Windows: copy .env.example .env.local)
npm run dev                  # http://localhost:3000
```

With no database URL, the app creates an embedded PostgreSQL database in `.data/` and seeds it on first start. To turn on the live assistant, add `ANTHROPIC_API_KEY` to `.env.local` and run `npm run check:claude` to test the key.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build |
| `npm run db:setup` | Create the schema and seed data in the database set by `DATABASE_URL` |
| `npm run ingest` | Index course materials placed in `data/materials/<COURSE>/`. Files already indexed are skipped; add `-- --force` to re-index everything |
| `npm run check:claude` | Check the Claude API key and model |
| `npm run iot:sim` | Simulate panic-button and occupancy-sensor events |

When you use the embedded local database, stop `npm run dev` before running `npm run ingest`.

## Environment variables

The full list is in [`.env.example`](../.env.example). These are the ones that matter most:

| Variable | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | For live AI | Without it the assistant runs in demo mode |
| `CLAUDE_MODEL` / `CLAUDE_MODEL_ADVANCED` | No | Defaults to `claude-haiku-4-5` |
| `DATABASE_URL` | In production | Supabase transaction-pooler URL. If empty, the app uses embedded PGlite |
| `AUTH_SECRET` | In production | A long random string used to sign sessions |
| `RESEND_API_KEY` | No | Without it, sign-in codes are printed to the server console instead of emailed |
| `UNI_*` | No | University name, city and allowed email domains, for pointing the app at a real institution |

## Project structure

```
src/
  app/
    (app)/            student and staff pages (dashboard, advising, schedule, career, wellbeing, ...)
    api/              57 route handlers (assistant, auth, schedule, cv, iot, admin, ...)
    login/ register/  sign-in and self-service sign-up (students and organisations)
  components/         UI kit, app shell, streaming chat, schedule grid, icons
  lib/
    assistant.ts      the agent loop and its 16 tools
    claude.ts         Claude API client (the API key stays on the server)
    ingest.ts         page-by-page text extraction from PDF and PPTX
    academics.ts      risk score, course recommendations, graduation plan, what-if GPA
    scheduler.ts      constraint-search timetable builder and .ics export
    matching.ts       opportunities, scholarships, peers, tutors, roommates, career readiness
    campus.ts         walkway graph and Dijkstra routing (with step-free mode)
    services.ts       library, location search, wellbeing signals, course-material RAG
    auth.ts guard.ts audit.ts   sessions, codes, CSRF, rate limits, audit trail
    db.ts migrations.ts seed.ts database driver, idempotent migrations, demo university
db/schema.sql         PostgreSQL schema
hardware/             ESP32 panic button and PIR occupancy sensor
scripts/              setup, ingestion, IoT simulator, Claude check
docs/                 case study, development plan, setup, deployment and GitHub guides, screenshots
```

## Deployment

The repository deploys to Vercel as is. Import it, set `AUTH_SECRET`, and optionally set `DATABASE_URL` and `ANTHROPIC_API_KEY`.

Without `DATABASE_URL`, each serverless instance keeps its own temporary PGlite database in `/tmp`. That works for a demo, but the data resets whenever an instance restarts. Use Supabase for data that should persist. `vercel.json` schedules a daily request to `/api/keepalive` so that a free Supabase project is not paused after seven days without activity.

The [deployment and emergency guide](DEPLOYMENT.md) covers each step in detail, including Supabase setup and what to do when something breaks during a demo. The [setup guide](SETUP_GUIDE.md) walks through installing and using the app. The [GitHub guide](GITHUB_GUIDE.md) explains how the team shared the repository and connected it to Vercel.
