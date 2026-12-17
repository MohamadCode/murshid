<div align="center">

# مُرشد · Murshid

**An Arabic-first, AI-powered student-success platform that brings a university student's whole journey, from first semester to first job, into one place.**

[Live demo](https://murshid-rose.vercel.app) · [Case study](docs/CASE_STUDY.md) · [Arabic README](docs/ar/README.ar.md)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase%20%7C%20PGlite-336791?logo=postgresql&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude%20tool%20use-d97757)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000?logo=vercel)

<img src="docs/screenshots/dashboard-scroll.gif" alt="Scrolling through the Murshid student dashboard (Arabic, right-to-left)" width="900">

</div>

---

## The problem

Students at Saudi universities juggle a dozen disconnected systems: the registration portal, the advisor's spreadsheet, the library catalogue, the counselling office, the career center's job board, scholarship announcements and campus maps. Before building anything, our team surveyed **about 40 students** about their academic journey. The pattern was clear. The information exists, but it is scattered, and the people most at risk (students who are struggling, new students, students with disabilities) are the least likely to go and find it.

## The solution

Murshid ("guide" in Arabic) is a single bilingual (Arabic/English, right-to-left first) platform with three layers:

1. **One AI assistant that understands the student.** It answers in Arabic or English and acts on real university data: it recommends courses, builds timetables, finds rooms, reserves books, matches scholarships and books appointments.
2. **Deterministic engines underneath.** The risk scoring, scheduling, matching and routing are plain, testable TypeScript. The language model explains results; it never invents grades, prerequisites or seat counts.
3. **Workspaces for the staff around the student.** Advisors, faculty, counsellors and clinics, librarians, campus security, disability services, employers and administrators each get a dashboard, so an early-warning signal actually reaches someone who can act on it.

## Highlights

| Area | What it does |
|---|---|
| **AI assistant** | A Claude tool-use agent with **16 tools** backed by the database: profile, course recommendations, risk and graduation plan, what-if GPA, timetable builder, campus search, library search and reservation, scholarships, opportunities, career roadmap, course-material search (RAG), appointments, deadlines, study partners and accessibility requests. Streams progress to the UI and falls back to a deterministic answer if it runs past its deadline. |
| **Academic early warning** | An explainable 0–100 risk score built from GPA, GPA trend, failed courses, attendance, warnings and D grades. Each factor is shown to the student and to their advisor, along with a term-by-term graduation plan that respects prerequisites. |
| **Conflict-free timetables** | A depth-first constraint search over open sections that checks prerequisites, capacity and time preferences. It ranks results by idle gaps, days on campus and **walking time between buildings**, and returns the three best options plus an `.ics` export and seat-availability alerts. |
| **Career readiness** | Opportunity matching scored on major, GPA, credits and skills, with the missing skills listed. Includes CV builder, cover-letter generation, skill-gap analysis against a job posting, mock interviews and an employer portal that ranks applicants by fit. |
| **Study companion** | Course materials (PDF/PPTX) are indexed page by page in PostgreSQL full-text search. Answers cite page numbers. Arabic or colloquial questions are expanded into English technical search terms first, because most textbooks are in English. |
| **Wellbeing, handled carefully** | A supportive chat companion plus an opt-in distress signal. A crisis-language detector runs **before** the model is called; it alerts the counselling team and shows crisis resources without leaving that decision to the LLM. |
| **Campus and safety** | SVG campus map with Dijkstra shortest paths and a step-free (accessible) route mode. Includes an SOS flow with confirmation and failure states, a security console, and an **ESP32** panic-button and occupancy-sensor sketch that posts to an authenticated IoT endpoint. |
| **Accessibility** | AI alt-text for images and slides, plain-language and easy-read rewrites, and an accommodation request workflow with a disability-services dashboard. |
| **Bilingual by design** | Every string goes through `t(ar, en)`. The layout is RTL-first with Arabic typography (IBM Plex Sans Arabic and Noto Naskh Arabic), plus a light/dark theme that loads without a flash. |

## Screenshots

| Landing | Academic advising |
|---|---|
| <img src="docs/screenshots/landing.png" width="440"> | <img src="docs/screenshots/advising.png" width="440"> |
| **Employer portal: applicants ranked by match** | **Admin analytics and risk distribution** |
| <img src="docs/screenshots/partners.png" width="440"> | <img src="docs/screenshots/admin.png" width="440"> |
| **Advisor early-warning workspace** | **Mobile** |
| <img src="docs/screenshots/advisor.png" width="440"> | <img src="docs/screenshots/mobile-dashboard.png" width="200"> |

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser (React 19, RTL)"]
    UI[Student and staff pages]
  end
  subgraph Server["Next.js 16 App Router on Vercel"]
    RSC[Server components]
    API[57 API route handlers]
    AG[Assistant agent loop]
    ENG["Deterministic engines<br/>risk · scheduler · matching · campus graph"]
    AUTH["Auth and guards<br/>JWT sessions · CSRF · rate limits · audit log"]
  end
  subgraph Data
    PG[("PostgreSQL<br/>Supabase in production<br/>PGlite locally")]
  end
  CL["Claude API<br/>(Haiku 4.5 by default)"]
  IOT["ESP32 devices / simulator"]

  UI --> RSC
  UI --> API
  API --> AUTH
  API --> AG
  AG -- tool calls --> ENG
  AG <--> CL
  ENG --> PG
  RSC --> PG
  IOT -- x-device-key --> API
```

Some design decisions worth calling out:

- **The model never owns the facts.** Each assistant tool is a deterministic function over the database. The model chooses tools and explains their output; risk scores, schedules and eligibility are computed in code and are unit-testable.
- **Actions require confirmation.** Tools that change state (reserving a book, booking an appointment, requesting an accommodation) are marked `ACTION` and are only called after the student agrees.
- **Zero-setup local database.** Without `DATABASE_URL`, the app boots an embedded PostgreSQL (PGlite), applies the schema and idempotent migrations, and seeds a fictional university. With `DATABASE_URL` it uses a pooled `pg` connection (Supabase transaction pooler) with an advisory lock so concurrent serverless cold starts never seed twice.
- **Works without an API key.** If `ANTHROPIC_API_KEY` is missing, every non-AI feature still works and the assistant answers from the deterministic engines in demo mode.
- **Cost control.** Per-student daily AI quotas, prompt caching on the system prompt, a hard deadline on the agent loop, and a cheap default model with an optional advanced model for heavier tasks (CV, gap analysis).

## Security and privacy

- Stateless **JWT sessions** (HS256, httpOnly, SameSite=Lax) with a per-user session version, so "sign out everywhere" really revokes access.
- Password sign-in (bcrypt) or **one-time email codes**: 6 digits, 10-minute TTL, 5 attempts, stored only as a salted hash.
- **Same-origin checks** on every mutation, per-IP and per-account **rate limiting**, and temporary lockout after failed logins.
- Role-based access across 11 roles. Staff can "view as" a student, and every view is audited.
- An **audit log** that records *that* an action happened, never the content of counselling or medical notes.
- Strict security headers: CSP, HSTS, `X-Frame-Options: DENY`, a restrictive `Permissions-Policy`, and `noindex` while in prototype.
- Explicit consent switches for wellbeing monitoring and peer matching, written with Saudi PDPL principles in mind.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, server components, route handlers), React 19, TypeScript |
| Styling | Tailwind CSS v4 with CSS-variable design tokens, light/dark themes, self-hosted Arabic fonts |
| Data | PostgreSQL (Supabase) or PGlite with `pg_trgm`, 41 tables, full-text search indexes |
| AI | Anthropic SDK: Claude tool use, streaming, prompt caching, PDF input |
| Auth | `jose` (JWT), `bcryptjs`, Resend for transactional email (optional) |
| Documents | `unpdf` and `jszip` to extract PDF and PPTX text page by page |
| Hardware | ESP32 (Arduino), with a Node simulator for demos |
| Hosting | Vercel (Frankfurt region) with a daily cron keep-alive for the free Supabase tier |

## Getting started

Requirements: **Node.js 20+**.

```bash
git clone https://github.com/MohamadCode/murshid.git
cd murshid
npm install
cp .env.example .env.local   # all values are optional for a local demo
npm run dev                  # http://localhost:3000
```

With no database URL, an embedded PostgreSQL is created in `.data/` and seeded on first boot. Add `ANTHROPIC_API_KEY` to `.env.local` to turn on the live assistant, then run `npm run check:claude` to test it.

### Demo accounts

All demo accounts use the password **`demo1234`**.

| Persona | Email | Story |
|---|---|---|
| Struggling third-year student | `ali@murshid.edu` | GPA 1.95, two failed courses: triggers the early warning |
| New student | `mohammed.r@murshid.edu` | Level 1, no record yet: shows onboarding instead of false alarms |
| Average graduate looking for training | `mohammed.m@murshid.edu` | GPA 2.71, matched 74% to a data-analyst internship |
| High-achieving graduate | `amjad@murshid.edu` | GPA 3.94, matched 100% to the same internship |
| Employer | `company@horizon.example` | Sees both applicants ranked, and the exact skill gap between them |
| Academic advisor | `advisor@murshid.edu` | Advisees and early-warning list |
| Administrator | `admin@murshid.edu` | Analytics, users and roles, audit log, course materials |

Other staff roles: `counselor@`, `clinic@`, `library@`, `security@` and `access@murshid.edu`.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build |
| `npm run db:setup` | Create the schema and seed data in the database set by `DATABASE_URL` |
| `npm run ingest` | Index course materials placed in `data/materials/<COURSE>/` |
| `npm run check:claude` | Verify the Claude API key and model |
| `npm run iot:sim` | Simulate panic-button and occupancy-sensor events |

### Environment variables

See [`.env.example`](.env.example). The important ones:

| Variable | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | For live AI | Without it the app runs in demo mode |
| `CLAUDE_MODEL` / `CLAUDE_MODEL_ADVANCED` | No | Defaults to `claude-haiku-4-5` |
| `DATABASE_URL` | In production | Supabase transaction-pooler URL. Empty means embedded PGlite |
| `AUTH_SECRET` | In production | Long random string used to sign sessions |
| `RESEND_API_KEY` | No | Without it, sign-in codes are logged to the server console instead of emailed |
| `UNI_*` | No | University name, city and allowed email domains, so the app can be pointed at a real institution |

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
docs/                 case study, screenshots, Arabic guides, development plan
```

## Deployment

The repository is ready for Vercel: import it, optionally set `DATABASE_URL`, `AUTH_SECRET` and `ANTHROPIC_API_KEY`, and deploy. Without `DATABASE_URL`, each serverless instance uses a temporary PGlite database in `/tmp`. That is fine for a demo, but data resets on cold starts. Use Supabase for anything persistent. `vercel.json` schedules a daily request to `/api/keepalive` so a free Supabase project is not paused. A step-by-step Arabic guide is in [`docs/ar/`](docs/ar/).

## Roadmap

- Integrate with real university systems (SIS/Banner, LMS) instead of seeded data
- Automated test suite for the deterministic engines and the API (risk, scheduler, matching)
- Push notifications and a native mobile wrapper
- Formal PDPL data-protection assessment before any real-student pilot

## Background

Murshid was built for the **FARQ Hackathon 2026** (Al Yamamah University, Track 1: *"A difference in the student's journey"*), where the team qualified for the onsite final in Al Khobar. Feature priorities came from the student survey and the team's [development plan](docs/Murshid_Development_Plan.pdf). The full story, including design decisions, trade-offs and lessons learned, is in the **[case study](docs/CASE_STUDY.md)**.

All university data in this repository is **fictional** ("Future University"). No real student records are included.

## Team

Built by a team of four Computer Science students in Saudi Arabia.
