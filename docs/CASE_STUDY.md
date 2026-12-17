# Murshid: case study

Murshid is an Arabic-first student-success platform for Saudi universities. This case study covers why we built it, what it does, how the harder parts work and what we learned. Setup instructions are in the [README](../README.md) and the [development guide](DEVELOPMENT.md).

## 1. Context

| | |
|---|---|
| Setting | [FARQ Hackathon 2026](https://www.farq-hackathon-yu.com/), Al Yamamah University. Track 1: "A difference in the student's journey" (academic guidance and study plans, wellbeing and peer support, career path, training and CV) |
| Team | Two Computer Science students, a Data Science student and a Digital Media student |
| Outcome | Qualified for the onsite final in Al Khobar. We rebuilt and polished the prototype after the event |
| Status | Working prototype with a fictional university dataset. It has not been piloted with real student records |

## 2. Discovery

Before writing any code, we surveyed about 40 students about their academic journey and asked which kinds of help they would use. Three problems came up again and again:

1. Fragmentation. Registration, advising, the library, counselling, career services and campus information each live in a different system, or in someone's inbox.
2. Late discovery. Students find out that they are in academic trouble, missed a scholarship or lack a skill for an internship when it is already too late to act.
3. Hesitation to ask. Struggling students and new students are the least likely to book an advisor or visit counselling.

These became the product principles:

- One front door: a single assistant and a single "my journey" dashboard in place of a menu of portals.
- Information that comes to the student. Risk signals, deadlines and matched opportunities appear on the dashboard without the student having to look for them.
- Help that is easy to ask for. Students can ask in Arabic, in their own words, at 1 a.m., and the system alerts an advisor or counsellor when a risk or crisis signal appears.

We used the survey and a scored feature list in the [development plan](DEVELOPMENT_PLAN.md) to decide what to build and what to cut.

## 3. What we built

Murshid serves 11 roles across 37 pages and 57 API route handlers, backed by a PostgreSQL schema with 41 tables.

Students get a journey dashboard, the AI assistant, a course explainer (RAG over course materials), academic advising (risk score, course recommendations, graduation plan, what-if GPA), a study plan and prerequisite map, a clash-free timetable builder, a digital library, study peers and tutors, career readiness, co-op and jobs, a CV builder, scholarships, wellbeing support, a campus map, clubs and events, safety and SOS, accessibility requests, notifications, and profile and privacy controls.

Staff get faculty sections, an advisor early-warning workspace, health and counselling follow-up, library administration, a campus security console, disability services, an employer portal, and admin analytics with user management, an audit log and course-material ingestion.

## 4. How the main parts work

### 4.1 The assistant and its tools

The assistant is a Claude tool-use loop (`src/lib/assistant.ts`) with 16 tools. Every tool is a deterministic function over the database. The model decides which tool to call and turns the result into a friendly answer in the student's language. GPAs, prerequisite decisions and seat availability all come from the tools, and the model does not compute them itself.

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

- Tools that change state (`reserve_book`, `book_appointment`, `request_accommodation`) are labelled `ACTION`, and the prompt requires the student's confirmation first.
- The system prompt is cached, and the history is trimmed to the last 12 turns to keep latency and cost predictable.
- A per-student daily quota and a configurable deadline (`ASSISTANT_DEADLINE_MS`) prevent runaway costs and hosting timeouts.
- Without an API key the product still works. Answers come straight from the engines, and the UI shows a demo-mode banner.

### 4.2 Academic risk score

`computeRisk` in `src/lib/academics.ts` builds a score from 0 to 100 out of named factors. Each factor has a weight and an explanation in Arabic and English:

| Signal | Weight |
|---|---|
| GPA below 2.0 / below 2.5 | 35 / 20 |
| GPA dropped by 0.3 or more since last term | 15 |
| Each failed course not yet passed | 10 (cap 30) |
| Attendance below 75% / below 85% | 25 / 15 |
| Each academic warning | 10 |
| Each D grade | 5 |

A score of 60 or more is high, and 30 or more is medium. Two lessons shaped the design:

- Advisors trust a score when they can see the reasons behind it, such as "attendance 72%" and "failed CS230". A black-box model would have been harder to defend in a university.
- New students have a GPA of 0 because they have no grades yet. Counting that as risk flooded the advisor dashboard with false alarms, so students without grades are left out of the GPA factors.

The same module recommends next-term courses (respecting prerequisites, with a lower credit cap for at-risk students), builds a term-by-term graduation plan and runs what-if GPA projections.

### 4.3 Timetables as a constraint search

`src/lib/scheduler.ts` turns a list of course codes into the three best clash-free timetables:

1. For each course, it collects the sections and explains why a course drops out: not offered, a missing prerequisite, all sections full (with an offer of a seat alert), or no section that fits the student's time preferences.
2. It runs a depth-first search across section choices, pruning any overlapping pick, with a cap of 20,000 explored nodes.
3. It scores each complete timetable on idle gaps between classes, days on campus and nearly full sections. A heavy penalty applies when the break between two classes is shorter than the walking time between their buildings (taken from the campus graph).
4. It removes duplicates and returns the top three, with notes such as "Mon: only 10 min to walk from A1 to B4 (≈ 8 min)". Each one can be exported as `.ics`.

### 4.4 Campus routing with a step-free mode

`src/lib/campus.ts` models walkways as a weighted graph whose coordinates match the SVG map (1 unit ≈ 0.8 m), and each edge is marked as step-free or not. Dijkstra's algorithm finds the shortest path. In accessible mode it drops every edge with stairs, so a wheelchair user gets a route they can use even when it is longer. The scheduler's walking-time check uses the same distances.

### 4.5 Matching with a visible breakdown

`matchOpportunity` scores an internship from 0 to 100: major fit 30, GPA 20 (partial credit within 0.2), credit hours 15, and required skills 35 in proportion to the skills the student has. It also returns the missing skills, so a student can see why they scored 74% and what to learn next. The employer sees the same breakdown in their portal.

The demo is built around this. Two graduates apply for the same data-analyst internship and score 100% and 74%, and the gap comes down to Python, SQL, Power BI and data visualisation.

Similar engines cover scholarship eligibility (eligible, partly eligible or not eligible, with the missing documents), study partners, peer tutors, roommates and an overall career-readiness percentage.

### 4.6 Course-material search for Arabic speakers

Most textbooks are in English, while students ask in Arabic and often in dialect. The study companion:

1. extracts PDF and PPTX text page by page (`unpdf`, `jszip`) into a `material_pages` table with a PostgreSQL full-text index;
2. asks the model to turn the Arabic question into English technical search terms;
3. retrieves the best pages and answers with page citations, so the student can open the source.

Students can also upload their own PDF. Small files go straight to the model, which can then read diagrams and equations. Large files are indexed as a private course.

### 4.7 Wellbeing safeguards

Mental-health features carry the most risk, so we kept the critical decisions in code:

- Crisis detection runs on normalised Arabic and English text before any model call. A match creates a level-3 alert for the counselling team and returns fixed crisis resources.
- Softer distress signals are recorded only if the student has turned on wellbeing consent.
- The audit log records that a counselling action happened. It does not store what was said.

### 4.8 One codebase, two databases

`src/lib/db.ts` picks a driver when the app starts:

- Without `DATABASE_URL`, it runs an embedded PostgreSQL through PGlite (WASM) with `pg_trgm`. Running it locally takes `git clone`, `npm install` and `npm run dev`, with no Docker and no account.
- With `DATABASE_URL`, it uses a small `pg` pool tuned for serverless (3 connections, statement and query timeouts) against the Supabase transaction pooler.

On every start the app applies the schema if it is missing, runs idempotent migrations, and seeds the demo university only if the users table is empty. On Postgres, `pg_try_advisory_lock` guards the seeding, so two serverless instances starting at once can't seed twice.

### 4.9 Security

University data is sensitive, so we built security in from the start: JWT sessions with a per-user version for instant revocation, bcrypt passwords, hashed one-time email codes with an expiry and attempt limits, same-origin checks on every change request, rate limits and lockouts, role-based access across 11 roles with a logged "view as student" mode, and security headers (CSP, HSTS, frame denial, permissions policy). Consent is separate for wellbeing monitoring and for peer matching.

### 4.10 Arabic-first interface

We designed the interface right-to-left from the start. It uses self-hosted IBM Plex Sans Arabic for body text and Noto Naskh Arabic for headings. The light/dark theme is applied by an inline script before the first paint, from the saved choice, a cookie or the system setting, so the page never flashes the wrong theme. There is a tab bar on mobile, and a demo-mode label so nobody mistakes the seeded data for real records.

## 5. Trade-offs and limitations

- All records belong to a fictional "Future University". A real deployment needs SIS/LMS integration and a data-sharing agreement.
- Without Supabase, each serverless instance on Vercel has its own temporary PGlite copy, so changes made in the demo do not persist or sync between instances.
- There is no automated test suite yet. The engines are pure functions and should be the first thing covered.
- The risk and matching weights were tuned by hand to be easy to explain. A pilot would let us calibrate them against real outcomes.
- The consent model follows PDPL principles, but a formal assessment is needed before real students use it.

## 6. Next steps

1. Unit tests for `academics`, `scheduler`, `matching` and `campus`, plus API contract tests.
2. A pilot with one department, measuring how quickly advisors respond to early warnings and how many students apply for internships.
3. SIS/LMS connectors and single sign-on with the university's identity provider.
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
