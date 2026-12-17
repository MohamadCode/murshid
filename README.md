<div align="center">

# مُرشد · Murshid

An Arabic-first student-success platform that brings a university student's whole journey, from first semester to first job, into one place.

[Live demo](https://murshid-rose.vercel.app) · [Case study](docs/CASE_STUDY.md) · [Development guide](docs/DEVELOPMENT.md) · [Development plan](docs/DEVELOPMENT_PLAN.md)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase%20%7C%20PGlite-336791?logo=postgresql&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude%20tool%20use-d97757)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000?logo=vercel)

<img src="docs/screenshots/dashboard-scroll.gif" alt="Scrolling through the Murshid student dashboard (Arabic, right-to-left)" width="900">

</div>

## Highlights

- An AI assistant with 16 tools that reads the student's records and acts on them in Arabic or English. Grades, risk scores and seat counts come from code, so the model has nothing to make up.
- An early-warning risk score from 0 to 100 that the student and their advisor both see, factor by factor.
- Clash-free timetables, ranked by idle gaps, days on campus and the walk between buildings.
- Career matching that lists the exact skills a student is missing, plus a CV builder and an employer portal.
- Workspaces for 11 roles, including advisors, counsellors, campus security and employers.

## Team

Murshid was built by four university students in Saudi Arabia.

| Name | Major | Role |
|---|---|---|
| [Ali Alwosaibi](https://github.com/AliWosaibi20) | Computer Science | Team lead, backend development |
| [Mohammed Manla](https://github.com/MohamadCode) | Computer Science | Frontend lead, backend development |
| Mohammed Alrazihan | Data Science | Database design and security |
| Amjad Alzahrani | Digital Media | Original idea and solution design |

## The problem

Students at Saudi universities move between a dozen separate systems: the registration portal, the advisor's spreadsheet, the library catalogue, the counselling office, the career center's job board, scholarship announcements and campus maps. Before building anything, we surveyed about 40 students about their academic journey. The information they need exists, but it is scattered, and the students most at risk (those who are struggling, new students, students with disabilities) are the least likely to go looking for it.

## The solution

Murshid ("guide" in Arabic) is one bilingual platform, designed right-to-left first, with three layers:

1. An AI assistant that knows the student. It answers in Arabic or English and works with university data: it recommends courses, builds timetables, finds rooms, reserves books, matches scholarships and books appointments.
2. Deterministic engines underneath. Risk scoring, scheduling, matching and routing are plain, testable TypeScript. The language model explains their results, and grades, prerequisites and seat counts always come from the engines.
3. Workspaces for the staff around the student. Advisors, faculty, counsellors and clinics, librarians, campus security, disability services, employers and administrators each get a dashboard, so an early warning reaches someone who can act on it.

## Features

| Area | What it does |
|---|---|
| AI assistant | A Claude tool-use agent with 16 tools backed by the database: profile, course recommendations, risk and graduation plan, what-if GPA, timetable builder, campus search, library search and reservation, scholarships, opportunities, career roadmap, course-material search (RAG), appointments, deadlines, study partners and accessibility requests. It streams progress to the UI and falls back to a deterministic answer if it runs past its deadline. |
| Academic early warning | A 0 to 100 risk score built from GPA, GPA trend, failed courses, attendance, warnings and D grades. The student and their advisor see each factor, along with a term-by-term graduation plan that respects prerequisites. |
| Timetables | A depth-first constraint search over open sections that checks prerequisites, capacity and time preferences. It ranks results by idle gaps, days on campus and walking time between buildings, then returns the three best options with an `.ics` export and seat-availability alerts. |
| Career readiness | Opportunity matching scored on major, GPA, credits and skills, with the missing skills listed. Also a CV builder, cover-letter generation, skill-gap analysis against a job posting, mock interviews and an employer portal that ranks applicants by fit. |
| Study companion | Course materials (PDF and PPTX) are indexed page by page with PostgreSQL full-text search, and answers cite page numbers. Questions in Arabic or dialect are first turned into English search terms, because most textbooks are in English. |
| Wellbeing support | A supportive chat companion and an opt-in distress signal. A crisis-language check runs in code before the model is called, alerts the counselling team and shows crisis resources. |
| Campus and safety | An SVG campus map with Dijkstra shortest paths and a step-free route mode. An SOS flow with confirmation and failure states, a security console, and an ESP32 panic-button and occupancy-sensor sketch that posts to an authenticated IoT endpoint. |
| Accessibility | AI alt text for images and slides, plain-language and easy-read rewrites, and an accommodation request workflow with a disability-services dashboard. |
| Bilingual | Every string goes through `t(ar, en)`. The layout is right-to-left first, with Arabic typography (IBM Plex Sans Arabic and Noto Naskh Arabic) and a light/dark theme that loads without a flash. |

## Screenshots

| Landing | Academic advising |
|---|---|
| <img src="docs/screenshots/landing.png" width="440"> | <img src="docs/screenshots/advising.png" width="440"> |
| Employer portal: applicants ranked by match | Admin analytics and risk distribution |
| <img src="docs/screenshots/partners.png" width="440"> | <img src="docs/screenshots/admin.png" width="440"> |
| Advisor early-warning workspace | Mobile |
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

### Design decisions

- Facts come from code. Each assistant tool is a deterministic function over the database. The model picks the tools and explains their output, while risk scores, schedules and eligibility are computed in TypeScript that can be unit-tested.
- Actions need the student's agreement. Tools that change state (reserving a book, booking an appointment, requesting an accommodation) are marked `ACTION` and run only after the student confirms.
- The local database needs no setup. Without `DATABASE_URL`, the app starts an embedded PostgreSQL (PGlite), applies the schema and migrations, and seeds a fictional university. With `DATABASE_URL` it uses a pooled `pg` connection to the Supabase transaction pooler, and an advisory lock stops two serverless cold starts from seeding at the same time.
- The app runs without an API key. If `ANTHROPIC_API_KEY` is missing, every non-AI feature still works and the assistant answers from the deterministic engines in demo mode.
- AI costs are capped with per-student daily quotas, prompt caching on the system prompt, a hard deadline on the agent loop, and a cheap default model with an optional stronger one for heavier tasks such as CV review.

## Security and privacy

- Stateless JWT sessions (HS256, httpOnly, SameSite=Lax) with a per-user session version, so "sign out everywhere" revokes every session.
- Password sign-in (bcrypt) or one-time email codes: 6 digits, a 10-minute lifetime, 5 attempts, stored only as a salted hash.
- Same-origin checks on every change request, rate limits per IP and per account, and a temporary lockout after failed logins.
- Role-based access across 11 roles. Staff can view the app as a student, and each such view is logged.
- An audit log that records when an action happened and who did it. It does not store the content of counselling or medical notes.
- Security headers: CSP, HSTS, `X-Frame-Options: DENY`, a restrictive `Permissions-Policy`, and `noindex` while the project is a prototype.
- Separate consent switches for wellbeing monitoring and peer matching, designed with Saudi PDPL principles in mind.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, server components, route handlers), React 19, TypeScript |
| Styling | Tailwind CSS v4 with CSS-variable design tokens, light and dark themes, self-hosted Arabic fonts |
| Data | PostgreSQL (Supabase) or PGlite with `pg_trgm`, 41 tables, full-text search indexes |
| AI | Anthropic SDK: Claude tool use, streaming, prompt caching, PDF input |
| Auth | `jose` (JWT), `bcryptjs`, Resend for email (optional) |
| Documents | `unpdf` and `jszip` to extract PDF and PPTX text page by page |
| Hardware | ESP32 (Arduino), with a Node simulator for demos |
| Hosting | Vercel (Frankfurt region) with a daily keep-alive request for the free Supabase tier |

## Try it

The quickest way is the [live demo](https://murshid-rose.vercel.app). To run it locally you need Node.js 20 or later:

```bash
git clone https://github.com/MohamadCode/murshid.git
cd murshid
npm install
npm run dev    # http://localhost:3000
```

No database or API key is needed for a local demo. Scripts, environment variables, the project layout and deployment steps are in the [development guide](docs/DEVELOPMENT.md).

### Demo accounts

All demo accounts use the password `demo1234`.

| Persona | Email | What it shows |
|---|---|---|
| Struggling third-year student | `ali@murshid.edu` | GPA 1.95 and two failed courses, which trigger the early warning |
| New student | `mohammed.r@murshid.edu` | Level 1 with no record yet, so onboarding appears instead of a risk alert |
| Average graduate looking for training | `mohammed.m@murshid.edu` | GPA 2.71, a 74% match for a data-analyst internship |
| High-achieving graduate | `amjad@murshid.edu` | GPA 3.94, a 100% match for the same internship |
| Employer | `company@horizon.example` | Both applicants ranked, with the exact skill gap between them |
| Academic advisor | `advisor@murshid.edu` | Advisees and the early-warning list |
| Administrator | `admin@murshid.edu` | Analytics, users and roles, audit log, course materials |

There is also a general student account, `student@murshid.edu`, and staff accounts for the other roles: `counselor@`, `clinic@`, `library@`, `security@` and `access@murshid.edu`.

## Roadmap

- Connect to real university systems (SIS/Banner, LMS) in place of seeded data
- Automated tests for the deterministic engines and the API (risk, scheduler, matching)
- Push notifications and a native mobile wrapper
- A formal PDPL data-protection assessment before any pilot with real students

## Background

We built Murshid for the [FARQ Hackathon 2026](https://www.farq-hackathon-yu.com/) at Al Yamamah University (Track 1: "A difference in the student's journey"), where the team qualified for the onsite final in Al Khobar. Feature priorities came from the student survey and the team's [development plan](docs/DEVELOPMENT_PLAN.md). The [case study](docs/CASE_STUDY.md) covers the design decisions, trade-offs and lessons learned.

All university data in this repository is fictional ("Future University"). It contains no real student records.

## Feedback

Bug reports, questions and ideas are welcome in [GitHub Issues](https://github.com/MohamadCode/murshid/issues).
