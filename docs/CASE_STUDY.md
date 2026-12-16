# Murshid: case study

> An Arabic-first, AI-assisted student-success platform for Saudi universities.
> This document explains **why** Murshid exists, **what** was built, **how** the hard parts work, and **what we learned**. The [README](../README.md) covers setup.

---

## 1. Context

| | |
|---|---|
| **Setting** | FARQ Hackathon 2026, Al Yamamah University. Track 1: *"A difference in the student's journey"* (academic guidance and study plans, wellbeing and peer support, career path, training and CV) |
| **Team** | Four Computer Science students |
| **Outcome** | Qualified for the onsite final in Al Khobar. The prototype was rebuilt and polished after the event |
| **Status** | Working prototype with a fictional university dataset. Not yet piloted with real student records |

## 2. Discovery: starting from students, not features

We began with a short survey of roughly **40 students** about their academic journey, and asked which help they would actually use. Three themes came out:

1. **Fragmentation.** Registration, advising, library, counselling, career services and campus information each live in a different system, or in someone's inbox.
2. **Late discovery.** Students find out they are in academic trouble, missed a scholarship, or lack a skill for an internship only after it is too late to act.
3. **Hesitation to ask.** Struggling students and new students are the least likely to book an advisor or visit counselling.

These themes became the product principles:

- **One front door.** A single assistant and a single "my journey" dashboard instead of a menu of portals.
- **Proactive, not reactive.** Risk signals, deadlines and matched opportunities come to the student.
- **Low-friction help.** Ask in Arabic, in your own words, at 1 a.m. A human is looped in when it matters.

We used the survey and a scored feature list in the [development plan](Murshid_Development_Plan.pdf) to decide what to build and what to cut.

## 3. What we built

Murshid serves **11 roles** across **37 pages** and **57 API route handlers**, backed by a 41-table PostgreSQL schema.

**For students:** journey dashboard, AI assistant, course explainer (RAG over course materials), academic advising (risk score, course recommendations, graduation plan, what-if GPA), study plan and prerequisite map, conflict-free timetable builder, digital library, study peers and tutors, career readiness, co-op and jobs, CV builder, scholarships, wellbeing support, campus map, clubs and events, safety/SOS, accessibility requests, notifications, and profile and privacy controls.

**For staff:** faculty sections, an advisor early-warning workspace, health and counselling follow-up, library administration, a campus security console, disability services, an employer portal, and admin analytics with user management, an audit log and course-material ingestion.

## 4. Engineering deep-dives

### 4.1 An AI agent that is not allowed to make things up

The assistant is a Claude tool-use loop (`src/lib/assistant.ts`) with 16 tools. The key decision: **every tool is a deterministic function over the database.** The model chooses which tool to call and turns the result into a friendly answer in the student's language. It never computes a GPA, decides a prerequisite or claims a seat is free.

```
student message
   └─ crisis-language check (code, runs first)  ──► counsellor alert + resources
   └─ agent loop (max 3 steps, hard deadline)
        ├─ model picks tools  ──► academics / scheduler / matching / campus / library ...
        ├─ tool results (JSON) go back to the model
        └─ answer + UI "cards" streamed to the client
   └─ on timeout: deterministic fallback answer
```

Other details:

- **State-changing tools** (`reserve_book`, `book_appointment`, `request_accommodation`) are labelled `ACTION`, and the prompt requires the student's confirmation first.
- The **system prompt is cached**, and history is trimmed to the last 12 turns to keep latency and cost predictable.
- A **per-student daily quota** and a configurable deadline (`ASSISTANT_DEADLINE_MS`) stop runaway costs and hosting timeouts.
- Without an API key the whole product still works: answers come straight from the engines, and the UI shows a demo-mode banner.

### 4.2 Explainable academic risk

`computeRisk` in `src/lib/academics.ts` builds a 0–100 score from named factors. Each factor carries a weight and an Arabic/English explanation:

| Signal | Weight |
|---|---|
| GPA below 2.0 / below 2.5 | 35 / 20 |
| GPA dropped ≥ 0.3 since last term | 15 |
| Each failed course not yet passed | 10 (cap 30) |
| Attendance below 75% / below 85% | 25 / 15 |
| Each academic warning | 10 |
| Each D grade | 5 |

A score of 60 or more is *high* and 30 or more is *medium*. Two lessons shaped it:

- **Explainability beats sophistication.** Advisors trust a score when they can see "attendance 72%" and "failed CS230" behind it. A black-box model would have been harder to defend in a university setting.
- **Avoid false alarms.** A new student has a GPA of 0 because they have no grades yet, not because they are failing. Treating that as risk flooded the advisor dashboard, so ungraded students are excluded from the GPA factors.

The same module recommends next-term courses (respecting prerequisites and a lower credit cap for at-risk students), builds a term-by-term graduation plan, and runs what-if GPA projections.

### 4.3 Timetables as constraint search

`src/lib/scheduler.ts` turns a list of course codes into the three best conflict-free timetables:

1. For each course, collect sections. Explain why a course drops out: not offered, missing prerequisite, all sections full (offer a seat alert), or nothing matches the student's time preferences.
2. Run a **depth-first search** across section choices, pruning any overlapping pick, with a 20,000-node exploration cap.
3. **Score** each complete timetable: idle gaps between classes, days on campus, nearly-full sections, and a heavy penalty when the break between consecutive classes is shorter than the **walking time between buildings** (from the campus graph).
4. Deduplicate and return the top three, with notes such as *"Mon: only 10 min to walk from A1 to B4 (≈ 8 min)"*. Each can be exported as `.ics`.

### 4.4 Campus routing with an accessible mode

`src/lib/campus.ts` models walkways as a weighted graph whose coordinates match the SVG map (1 unit ≈ 0.8 m). Each edge is flagged as step-free or not. Dijkstra's algorithm finds the shortest path, and **accessible mode drops every edge with stairs**, so a wheelchair user gets a real route rather than the shortest one. The same distances feed the scheduler's walking-time check.

### 4.5 Matching that shows its working

`matchOpportunity` scores an internship 0–100: major fit 30, GPA 20 (partial credit within 0.2), credit hours 15, and required skills 35, proportional to skills held. It returns the **missing skills**, so the student sees *why* they scored 74% and what to learn next. The employer sees the same breakdown in their portal. The demo story is built on this: two graduates apply to the same data-analyst internship and score 100% and 74%, and the whole difference is Python, SQL, Power BI and data visualisation.

Similar engines cover scholarship eligibility (eligible, partial or ineligible, with missing documents), study partners, peer tutors, roommates and an overall career-readiness percentage.

### 4.6 Course-material search for Arabic speakers

Textbooks are mostly in English, while students ask in Arabic, often in dialect. The study companion:

1. extracts PDF/PPTX text **page by page** (`unpdf`, `jszip`) into a `material_pages` table with a PostgreSQL full-text index;
2. asks the model to turn the Arabic question into English technical search terms;
3. retrieves the best pages and answers with **page citations**, so the student can open the source.

Students can also upload their own PDF. Small files go straight to the model, so diagrams and equations can be read. Large ones are indexed as a private course.

### 4.7 Wellbeing: where we chose *not* to trust the model

Mental-health features carry the highest risk. So:

- **Crisis detection is plain code.** It runs on normalised Arabic and English text *before* any model call. A match creates a level-3 alert for the counselling team and returns fixed crisis resources.
- Softer distress signals are recorded only if the student has turned on wellbeing consent.
- The audit log records that a counselling action happened, never what was said.

### 4.8 One codebase, two databases

`src/lib/db.ts` picks a driver at boot:

- **No `DATABASE_URL`:** embedded PostgreSQL via **PGlite** (WASM) with `pg_trgm`. Clone, `npm install`, `npm run dev`, done. No Docker, no account.
- **`DATABASE_URL` set:** a small `pg` pool tuned for serverless (3 connections, statement and query timeouts) against the Supabase transaction pooler.

On every boot the schema is applied if missing, then **idempotent migrations** run, then the demo university is seeded only if the users table is empty. On Postgres, seeding is guarded by `pg_try_advisory_lock`, so two cold-starting serverless instances can't seed twice.

### 4.9 Security as a feature

University data is sensitive, so security work was part of the core build: JWT sessions with a per-user version for instant revocation; bcrypt passwords and hashed one-time email codes with TTL and attempt limits; same-origin checks on mutations; rate limiting and lockouts; role-based access across 11 roles with an audited "view as student"; and strict security headers (CSP, HSTS, frame denial, permissions policy). Consent is explicit and separate for wellbeing monitoring and for peer matching.

### 4.10 Arabic-first UI

The interface is designed right-to-left first rather than mirrored afterwards. It uses self-hosted IBM Plex Sans Arabic for body text and Noto Naskh Arabic for display headings, a token-based light/dark theme applied by an inline script before first paint (saved choice, cookie or system preference, so there is no flash), a mobile tab bar, and clear demo-mode labelling so nobody mistakes seeded data for real records.

## 5. Trade-offs and limitations

- **Seeded data.** All records belong to a fictional "Future University". Real deployment needs SIS/LMS integration and a data-sharing agreement.
- **Demo database on Vercel.** Without Supabase, each serverless instance has its own temporary PGlite copy, so demo changes do not persist or sync between instances.
- **No automated test suite yet.** The engines are pure functions and should be the first thing covered.
- **Heuristic weights.** The risk and matching weights are hand-tuned for clarity. A pilot would let them be calibrated against real outcomes.
- **Privacy review.** The consent model follows PDPL principles, but a formal assessment is needed before real students use it.

## 6. What I would do next

1. Unit tests for `academics`, `scheduler`, `matching` and `campus`, plus API contract tests.
2. A pilot with one department, measuring advisor response time to early warnings and internship application rates.
3. SIS/LMS connectors and SSO with the university identity provider.
4. Push notifications and an installable mobile app.

## 7. Repository map

| Path | What to look at |
|---|---|
| `src/lib/assistant.ts` | Agent loop, tool definitions, crisis guard, fallback |
| `src/lib/academics.ts` | Risk score, recommendations, graduation plan, what-if |
| `src/lib/scheduler.ts` | Constraint search and timetable scoring |
| `src/lib/campus.ts` | Graph and Dijkstra with accessible mode |
| `src/lib/matching.ts` | Opportunity, scholarship and peer matching |
| `src/lib/db.ts`, `migrations.ts` | Dual database driver and idempotent migrations |
| `src/lib/auth.ts`, `guard.ts`, `audit.ts` | Sessions, codes, CSRF, rate limits, audit |
| `src/app/api/` | Route handlers |
| `hardware/esp32_panic_button.ino` | IoT panic button and occupancy sensor |
