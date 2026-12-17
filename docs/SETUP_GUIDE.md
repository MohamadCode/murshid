# Setup and usage guide

How to run Murshid on your own machine, connect it to Claude Haiku 4.5, add course materials, deploy your own copy and walk through a demo. The code is in the public repository [MohamadCode/murshid](https://github.com/MohamadCode/murshid), and a live demo runs at [murshid-rose.vercel.app](https://murshid-rose.vercel.app).

## 1. What Murshid includes

Murshid is built on Next.js, PostgreSQL and Claude. The interface is in Arabic and English and works on mobile screens.

| # | Feature | Page or location in the app |
|---|---|---|
| 1 | Academic advising | `/advising` for students and `/advisor` for the advisor's dashboard: a risk indicator with its reasons, course recommendations that explain why, a graduation plan and a "what if?" calculator |
| 2 | Wellbeing companion | `/wellbeing`, and `/health` for the health and counselling staff: early warning, support requests (named or anonymous), appointments and a fixed protocol for urgent cases |
| 3 | Clash-free timetable builder | `/schedule` (also available through the assistant): the three best timetables, an alert when a seat opens up and calendar export |
| 4 | Campus map | `/map`: search by building, room and office, a regular or step-free route, and study room occupancy |
| 5 | Student connections | `/connect`: study groups, peer tutors and roommates |
| 6 | Library | `/library` for students and `/library/admin` for staff (adding books with an AI-generated summary, bulk CSV import and demand forecasting) |
| 7 | Scholarship matcher | `/scholarships`: eligibility, what the student still lacks, a motivation letter and emergency aid |
| 8 | Career readiness | `/career`: a readiness score, a skills roadmap, an opportunity radar and mock interviews |
| 9 | Accessibility assistant | `/accessibility` and `/accessibility/admin`, plus accessibility and read-aloud buttons at the top of every page |
| 10 | IoT safety | `/safety` (the SOS button and the "Accompany me" feature), and `/security`, a control room with device simulators |
| 11 | Study companion (Claude) | `/study`: explanations at different levels, summaries, quizzes, flashcards and a Socratic tutor mode |
| 12 | Internship matcher | `/internships`, and `/partners`, the employer portal, with ready-made LinkedIn search links |
| 13 | CV builder | `/cv`: CV generation and gap analysis, cover letters, a LinkedIn bio and, if the student chooses to share it, a public CV page at `/portfolio/<id>` |
| 14 | Other features | The "My university journey" dashboard at `/dashboard`, an assistant at `/assistant` that carries out actions once the student approves them, a weekly summary, clubs and events at `/events`, points and badges, onboarding for new students and an impact dashboard at `/admin` |

People can sign in with a password or with a 6-digit code sent by email. Students and organisations can also create their own accounts at `/register`.

### Demo accounts

Every demo account uses the password `demo1234`.

| Account | Email |
|---|---|
| Struggling third-year student (Ali) | `ali@murshid.edu` |
| New student (Mohammed R.) | `mohammed.r@murshid.edu` |
| Average graduate looking for training (Mohammed M.) | `mohammed.m@murshid.edu` |
| High-achieving graduate (Amjad) | `amjad@murshid.edu` |
| General student (Sara) | `student@murshid.edu` |
| Academic advisor | `advisor@murshid.edu` |
| Counsellor | `counselor@murshid.edu` |
| Health center | `clinic@murshid.edu` |
| System administrator | `admin@murshid.edu` |
| Librarian | `library@murshid.edu` |
| Security center | `security@murshid.edu` |
| Disability services | `access@murshid.edu` |
| Employer | `company@horizon.example` |

## 2. Running it on your machine

1. Install Node.js 20 or later (the LTS release) from `nodejs.org`. To check the install, open a terminal and type:

   ```
   node -v
   npm -v
   ```

2. Clone the repository and install the dependencies:

   ```
   git clone https://github.com/MohamadCode/murshid.git
   cd murshid
   npm install
   ```

3. Create the settings file from the template:

   ```
   cp .env.example .env.local      # macOS and Linux
   copy .env.example .env.local    # Windows
   ```

   To use the AI features, open `.env.local` and add your Claude key (see section 3). You can leave `DATABASE_URL` empty, and the app will use an embedded database in the `.data` folder.

4. Start the app:

   ```
   npm run dev
   ```

   Open `http://localhost:3000` and sign in with any demo account. On the first run the app creates the tables and loads the demo data, which takes a few seconds.

Without a Claude key the app runs in demo mode. Timetables, the map, matching and course-material search all work, and the AI replies are simplified. Demo mode also keeps the app usable when the Claude API cannot be reached.

To reset the demo data, stop the server, delete the `.data` folder and start it again.

## 3. Connecting to Claude (Haiku 4.5)

1. Go to the Claude Console at `platform.claude.com` and create an account, or sign in.
2. Under Billing, add credit (a small amount is enough for testing). Under Limits, set a monthly spending cap to protect your budget.
3. Under API Keys, click Create Key, name it `murshid` and copy it right away, because it is not shown again.
4. Put it in `.env.local`:

   ```
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
   CLAUDE_MODEL=claude-haiku-4-5
   # Optional: a stronger model, used only for CVs
   CLAUDE_MODEL_ADVANCED=
   DAILY_AI_LIMIT=150
   ```

5. Test the connection, then restart the server:

   ```
   npm run check:claude
   npm run dev
   ```

   You should see the message `✅ Claude works (claude-haiku-4-5 …)`, and the demo-mode banner at the top of the page disappears.

### 3.1 Where Claude is used

| Feature | File | How it is used |
|---|---|---|
| Unified assistant | `src/lib/assistant.ts` | Tool use with 16 tools that work on university data. It carries out actions, such as a booking, after the student approves them |
| Study companion | `src/app/api/study` | Searches course-material pages (RAG) and cites the page numbers, or reads a PDF directly, figures included. It uses prompt caching |
| Wellbeing | `api/wellbeing/chat` | A supportive conversation. Fixed code catches crisis cases before anything reaches the model |
| Library | `api/library/*` | Turns a student's request into search keywords, generates the details for a new book and runs the research assistant |
| Career path and CV | `api/cv/*`, `api/career/*` | CV generation, gap analysis, cover letters and mock interviews |
| Scholarships, advising, accessibility, weekly summary | `api/scholarships/letter …` | Motivation letters, plan explanations, describing and simplifying images and slides, and the weekly summary |

### 3.2 Cost control and security

- The key is read only on the server and never reaches the browser. Do not commit `.env.local`; `.gitignore` already excludes it.
- `DAILY_AI_LIMIT` sets how many AI requests each student can make per day (150 by default).
- Haiku 4.5 is the cheapest and fastest model, at about $1 per million input tokens and $5 per million output tokens (check the pricing page before you deploy). A single question about course material costs roughly 1 to 2 cents.
- Prompt caching is on for the instructions and for student files, so repeated questions about the same file cost less.
- Every call is recorded in the `ai_usage` table, and the total appears on the admin dashboard at `/admin`.

## 4. Adding course materials

Whole textbooks are far too much to send to Claude with every question. For example, 36 books of 400 to 600 pages each come to about 18,000 pages. Murshid uses course-material search (RAG) instead: each page is indexed once, and for each question only the 6 to 8 most relevant pages go to Claude.

The pipeline has five steps:

1. PDF or PPTX files go in.
2. The text is extracted page by page.
3. The pages are saved and indexed in the database.
4. When a student asks a question, Claude extracts search keywords from it.
5. The most relevant pages come back, and the student gets a simplified explanation with the page number.

The demo data includes a short sample for course CS350 (databases), so you can try the study companion before adding anything.

### Method A: the indexing script (recommended for large files)

1. Put the files in a folder named after the course code:

   ```
   data/materials/CS350/Database-Textbook.pdf
   data/materials/CS350/Lectures-1-10.pptx
   data/materials/CS361/Algorithms.pdf
   ...
   ```

2. If you use the embedded local database, stop `npm run dev` first (only one process at a time can open it). Then run:

   ```
   npm run ingest
   # or, from another folder on your machine:
   npm run ingest -- --dir "D:\Courses"
   ```

3. The script shows its progress for each file and skips files it has already indexed, so you can add new files later and run it again. Add `-- --force` to re-index everything. In our test it indexed 120 pages in under a second, so 18,000 pages of text take only a few minutes.

4. For a cloud deployment, put the Supabase `DATABASE_URL` in `.env.local` and run the same command. The pages go straight into the cloud database.

### Method B: the admin page

Sign in as `admin@murshid.edu`, open Course materials at `/admin/materials` and upload the files. This method suits small files (up to about 4MB on Vercel). The same page has a "Test retrieval" tool for checking the indexing.

### Notes

- The script detects scanned files (images) and warns you about them. Extract their text first with a free OCR tool such as `ocrmypdf -l ara+eng in.pdf out.pdf`.
- Save Word files as PDF first.
- Only the text is stored in the database, about 200 to 300MB for 18,000 pages. That usually fits in the free Supabase plan (500MB). You can watch usage from the Supabase dashboard.
- The script runs on your own machine, so the files never leave it.
- In the study companion, under My file, Claude reads a student's own PDF directly, figures and equations included, if it is under 3MB and no more than 100 pages. Larger files are indexed automatically as course material for that student only.

## 5. Deploying your own copy (Vercel and Supabase)

1. Create a project at `supabase.com`. Choose the closest available region and save the database password. Click Connect, copy the connection string (Transaction pooler) and replace `[YOUR-PASSWORD]` with your password.

2. On your machine, put the connection string in `.env.local`, then create the tables and upload the course materials:

   ```
   DATABASE_URL=postgresql://postgres.xxxx:PASSWORD@aws-0-xx.pooler.supabase.com:6543/postgres

   npm run db:setup
   npm run ingest
   ```

3. Fork [MohamadCode/murshid](https://github.com/MohamadCode/murshid) on GitHub, or push your clone to a repository of your own. `.env.local` is excluded, so your keys stay on your machine.

4. At `vercel.com`, choose Add New, then Project, and import the repository. Add these variables under Environment Variables:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   CLAUDE_MODEL=claude-haiku-4-5
   DATABASE_URL=postgresql://...
   AUTH_SECRET=<a long random string>
   IOT_DEVICE_KEY=<a key for the devices>
   DAILY_AI_LIMIT=150
   ```

   `AUTH_SECRET` signs the login sessions. Always set your own value in production.

5. Click Deploy. Once it is deployed, open `https://your-project-name.vercel.app/api/health-check`. It should show `database: postgres` and `claude: configured`.

`vercel.json` already schedules a daily request to `/api/keepalive`, so a free Supabase project is not paused for inactivity. The [deployment and emergency guide](DEPLOYMENT.md) covers rollbacks and what to do when something breaks.

### Estimated cost

| Item | Testing and demos | Real-world use |
|---|---|---|
| Vercel | Free (Hobby) | Pro at $20 a month per developer |
| Supabase | Free (500MB) | Pro at $25 a month when needed |
| Claude Haiku 4.5 | About $5 to $20 | Depends on usage (about $10 to $20 per 1,000 course-material questions) |

These were the prices in September 2026, and they may change. Check the official pricing pages before you subscribe.

## 6. What to try with each role

| Account | What to try |
|---|---|
| Students | The "My university journey" dashboard, the AI assistant (try the suggested questions), the study companion (course CS350, or a private PDF), the timetable planner, the map, scholarships, the career path, the CV, wellbeing, the SOS button and accessibility |
| Academic advisor | Students sorted by risk score with the reasons behind it, sending a message and confirming appointments |
| Counsellor or clinic | Early-warning alerts, updating a case's status, confidential notes, appointments and aggregate figures that do not reveal who the students are |
| Librarian | Adding a book with the "Generate summary with AI" button, bulk CSV import, demand forecasting and inventory |
| Security center | The live incident map, the simulator buttons (emergency, fall detection, occupancy) and a general alert to all students |
| Disability services | Reviewing and answering accommodation requests, and auditing building accessibility |
| Employer | Posting an opportunity (matching students get a notification) and reviewing applicants by match percentage |
| Administrator | The impact dashboard and statistics, uploading course materials, adding scholarships and viewing every page |

### Suggested demo script (5 minutes)

1. Sign in as Mohammed M. (`mohammed.m@murshid.edu`). The journey dashboard shows his GPA, risk score, career readiness and upcoming deadlines.
2. In the internship list, open the data-analyst internship. He matches 74% and sees the skills he is missing.
3. Sign in as the employer (`company@horizon.example`) and compare him with Amjad, who matches 100% for the same internship.
4. Sign in as Sara (`student@murshid.edu`). In the assistant, tap the suggested question for a clash-free timetable of her recommended courses with no lectures on Thursday. The assistant plans only courses she still needs and returns the best options.
5. Ask "Where is the Admissions and Registration office?", open the map to see the route, then switch on the step-free route.
6. In the study companion, choose CS350 and ask "Explain normalization with an example". The answer cites the source page. Then ask for a quiz.
7. Sign in as the advisor. Ali is on the early-warning list with the reasons behind his risk score.
8. Press the SOS button on a student account. It shows up in the security console right away. Finish on the admin impact dashboard.

## 7. Internet of Things

Every device, real or simulated, sends its data to one endpoint, `/api/iot/ingest`, with the `x-device-key` header. The demo data includes panic buttons `PANIC-A1` and `PANIC-A2` and occupancy sensors `OCC-A1-S1` and `OCC-A1-S2`.

```
# Occupancy sensor simulator (every 5 seconds)
npm run iot:sim
# Press a panic button once
npm run iot:sim -- --panic PANIC-A1
# Against a deployed copy
npm run iot:sim -- --url https://your-app.vercel.app
```

For a real device, `hardware/esp32_panic_button.ino` is written for an ESP32 board, with a button on pin GPIO14 and a PIR motion sensor on GPIO27. Set your Wi-Fi network name, its password and the server address in the file, then upload it from the Arduino IDE. To try it without hardware, you can use the Wokwi simulator.

## 8. Using your own university's data

- Courses, sections, buildings, rooms, scholarships and opportunities are in `src/lib/seed.ts`. Edit them and delete `.data`, or import them directly into the tables (the schema is in `db/schema.sql`).
- Set the `UNI_*` variables for the university's name, city and support email. `UNI_EMAIL_DOMAINS` limits self sign-up to the university's email domains.
- Add books from the library page, either by bulk CSV import or one at a time.
- Add scholarships from the scholarships page while signed in as the administrator, and opportunities from the employer portal.
- For the campus map, building coordinates are in the `buildings` table and the walkways are in `src/lib/campus.ts`.
- Put the mental health support line number in the `CRISIS_LINE` variable so that it appears in messages for urgent cases.

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| The demo-mode banner still appears after adding the key | Make sure the file is named `.env.local` and sits in the project root, then restart `npm run dev` |
| `check:claude` returns 401 | The key is wrong or incomplete. Create a new key and copy all of it |
| A credit error or a 429 error | Add credit under Billing, raise the usage limits, or lower `DAILY_AI_LIMIT` |
| The script stops and says the database is locked | Stop `npm run dev` first (local database only) |
| A file was indexed but its pages are empty | The file is scanned. Run OCR on it, then index it again with the `--force` option |
| Data is not saved on Vercel | Set the Supabase `DATABASE_URL`. The embedded database on Vercel is temporary and only suitable for a demo |
| The IoT simulator says "unknown device" | Use one of the device IDs from the demo data (section 7) |
