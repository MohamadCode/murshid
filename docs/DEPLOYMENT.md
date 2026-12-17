# Deployment and emergency guide

How Murshid is deployed on Vercel, how to deploy your own copy, and what to do when the site breaks. If the site is down, start at section 4.

The public demo at [murshid-rose.vercel.app](https://murshid-rose.vercel.app) deploys automatically from the `main` branch of [MohamadCode/murshid](https://github.com/MohamadCode/murshid). It runs without `DATABASE_URL` and without a Claude key, so it uses the temporary embedded database and answers in demo mode.

## 0. Values to keep ready

Keep these somewhere safe, such as a password manager. Do not send them in a chat.

| Value | Where to get it | Does the site work without it? |
|---|---|---|
| `DATABASE_URL` | Supabase > Project Settings > Database > Connection string > Transaction pooler (port 6543) | Yes, but the data resets whenever the server restarts |
| `AUTH_SECRET` | Any long random string (40 characters or more) | It runs, but sessions are then signed with a default key that is public in the code. Always set it in production |
| `SETUP_KEY` | A random string you make up | Yes, but you cannot use `/api/setup` to initialize the database after deploying |
| `ANTHROPIC_API_KEY` | platform.claude.com > API Keys | Yes, in demo mode (answers come from the built-in engines) |
| Vercel token | vercel.com > Account Settings > Tokens | Only needed for the command-line method |
| `IOT_DEVICE_KEY` | A random string you make up | Yes (only devices and the simulator use it) |

You need Node.js 20 or newer from <https://nodejs.org>. Check the version with `node -v`.

## 1. Running the project locally

This is also the fallback if the hosted site is down and you need to show the project.

```
git clone https://github.com/MohamadCode/murshid.git
cd murshid
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

Leave `DATABASE_URL` empty in `.env.local`. The app then creates an embedded database in the `.data` folder and fills it with the demo data the first time a page opens. Every demo account uses the password `demo1234`.

If `npm install` fails because of the network, run `npm install --no-audit --no-fund` and try again.

## 2. Deploying to Vercel

### Method A: from GitHub (recommended)

1. Fork [MohamadCode/murshid](https://github.com/MohamadCode/murshid), or push your clone to a repository of your own.
2. On vercel.com, go to Add New > Project > Import, choose the repository and click Deploy.
3. From then on, every push to `main` deploys automatically.

### Method B: command line

From inside the project folder:

```
npm i -g vercel
vercel login
vercel link
vercel --prod
```

The last lines of the output print the production URL. If you prefer a token to `vercel login`, add `--token <your-token>` to each command.

### Right after deploying: variables, then initialization

Step 1, the variables. In vercel.com > your project > Settings > Environment Variables, add these for the Production environment:

```
AUTH_SECRET          = a long random string
DATABASE_URL         = Supabase URL (Transaction pooler, 6543)
SETUP_KEY            = a random string you make up
ANTHROPIC_API_KEY    = Claude key           (optional)
IOT_DEVICE_KEY       = a random string      (optional)
UNI_IS_DEMO          = true
```

Then go to Deployments > latest deployment > Redeploy. Variables do not apply to a deployment that already exists.

Step 2, initialization. Open this in a browser:

```
https://<your-site-url>/api/setup?key=<SETUP_KEY value>
```

A correct response looks like this:

```json
{"ok":true,"database":"postgres","counts":{"users":59,"students":47,"courses":28,...},"demo_password":"demo1234"}
```

- `"database":"postgres"` means Supabase is connected.
- `"database":"pglite"` means `DATABASE_URL` did not get through. Check the variables and redeploy.
- To wipe everything and start over (demo data only), add `&reset=1` to the end of the URL.

## 3. Keeping a free Supabase project awake

Supabase pauses a free project after seven days without activity. To prevent that, `vercel.json` schedules a daily request to `/api/keepalive` at 06:00 UTC. The route runs a simple query, which counts as activity. The job starts on its own after the first deployment.

To check it, open `https://<your-site-url>/api/keepalive`. It should return `{"ok":true,"database":"postgres",...}`. In Vercel, Settings > Cron Jobs shows the next run.

## 4. The site is down: what to do, in order

Start at the top, and only move to the next step if the one before it failed.

### A. Find out what kind of failure it is

Open `https://<your-site-url>/api/setup?key=<SETUP_KEY>`, or `/api/health-check` if you did not set a setup key.

| What you see | What it means | Fix |
|---|---|---|
| `{"ok":true, ...}` | The server and database are both fine | The problem is in a single page. Go to D |
| `{"ok":false,"error":"..."}` | The server is running but the database is not | Go to C |
| `unauthorized` | `SETUP_KEY` is wrong or not set | Correct it in Environment Variables and redeploy |
| A 404 or 500 error page from Vercel | The deployment itself failed | Go to B |
| Nothing loads at all | It may be your network | Try again over mobile data |

### B. Roll back to a version that worked

In vercel.com > your project > Deployments, pick an earlier deployment with the status Ready, open its `⋯` menu and choose Promote to Production. The site goes back to that version within seconds, without a new build. On the free Hobby plan you can only roll back to the production deployment right before the current one.

### C. The database is not responding

1. Sign in to supabase.com and check whether the project is Paused. If it is, click Restore project and wait until the status shows Healthy. Pausing does not delete any data.
2. Check that `DATABASE_URL` points to the Transaction pooler on port 6543, not 5432.
3. If you have lost the database URL or its password, go to Supabase > Database > Reset database password. Then update `DATABASE_URL` in Vercel, redeploy, and open `/api/setup?key=...` again.
4. As a quick fallback, delete `DATABASE_URL` from the Vercel variables and redeploy. The site then runs on the embedded database with the full demo data. Changes made in that mode disappear after a period of inactivity.

### D. One page shows an error and the rest work

Go to vercel.com > your project > Logs, open the broken page, and look for the red line. The cause is usually a missing variable. If only the AI assistant fails, delete `ANTHROPIC_API_KEY`. The site then runs in demo mode, and no other page breaks.

### E. Redeploying from scratch

Clone the repository (section 1), run `npm install`, then deploy with either method in section 2 and set the variables again.

### F. No internet, or Vercel itself is down

Run the project locally (section 1) and present from `http://localhost:3000`. After `npm install` it needs no internet connection, and it shows everything except live answers from Claude.

## 5. Quick check after a deployment

| # | Check | Expected result |
|---|---|---|
| 1 | `/api/health-check` | `"ok":true`, plus the database and Claude status |
| 2 | Sign in as `amjad@murshid.edu` / `demo1234` | The "My university journey" dashboard opens |
| 3 | Amjad's co-op and jobs page | The data analysis co-op at Horizon Tech at a 100% match |
| 4 | The same page for `mohammed.m@murshid.edu` | The same opportunity at 74%, with the missing skills listed |
| 5 | Sign in as `company@horizon.example` and open the employer portal | Amjad first (100%), then Mohammed (74%) |
| 6 | Sign in as `ali@murshid.edu` and open Academic advising | Risk score 100, rated High, with the reasons |
| 7 | Sign in as `advisor@murshid.edu` | Ali Alwosaibi at the top of the early-warning list |

The first visit after a quiet period is slow while the server starts up. Later visits load quickly.

## 6. Before using real data

1. Do not enter real student data in a demo deployment. Every demo account uses the password `demo1234`, and it is published in this repository.
2. Set `UNI_IS_DEMO=false`, and set `UNI_EMAIL_DOMAINS` to the university's email domain so only its students can sign up.
3. Use your own `AUTH_SECRET`, and rotate the Supabase password and the Claude key if they were ever shared.
4. If you used a Vercel token for the command-line method, delete it in vercel.com > Account Settings > Tokens when you no longer need it.

## 7. The four demo personas

All four use the password `demo1234`. They are named after the team members, with fictional records.

| Email | Name | Situation | What it shows |
|---|---|---|---|
| `ali@murshid.edu` | Ali Alwosaibi | Third year, GPA 1.95, failed CS242 and CS351, 81% attendance, one academic warning | Early warning: a risk score of 100 with its reasons, a remedial plan, and graduation moved back to 2028 |
| `mohammed.r@murshid.edu` | Mohammed Alrazihan | New student, level 1, no academic record | The new-student journey, the level 1 plan and the campus map. The risk score is low because his GPA is zero only because he has no grades yet |
| `mohammed.m@murshid.edu` | Mohammed Munla | Final semester, GPA 2.71, 57 credit hours | Applied for the co-op at a 74% match. The platform shows that SQL, Power BI and data visualization would raise it to 100% |
| `amjad@murshid.edu` | Amjad Alzahrani | Final semester, GPA 3.94, 63 credit hours | Applied for the same opportunity at a 100% match, and shortlisted for an interview in the employer portal |

How the match score works: it is out of 100 points across four criteria. Major is worth 30, GPA 20, completed credit hours 15 and skills 35. Both graduates meet the first three, so the whole difference comes from skills. Amjad has all four required skills (35 of 35) and Mohammed has one (9 of 35). The student sees the reason for the score and exactly what is missing.
