# Deployment and emergency guide

> The team wrote this guide during the FARQ Hackathon for version 7 of the project, as a checklist for keeping the live demo running in front of the judges. For a current overview of setup and deployment, see the [development guide](DEVELOPMENT.md).

Murshid V7 on Vercel. If the site goes down while you are away from your own computer, open this file on any laptop and start at section 4.

## 0. What to prepare first (now, not during an emergency)

Keep these values somewhere safe, such as a locked notes app or a password manager. Do not send them in a chat.

| Value | Where to get it | Does the site work without it? |
|---|---|---|
| `DATABASE_URL` | Supabase > Project Settings > Database > Connection string > Transaction pooler (port 6543) | Yes, but the data is wiped on every restart |
| `AUTH_SECRET` | Any long random string (40 characters or more) | No. Sign-in will not work |
| `SETUP_KEY` | You make it up (a random string) | Yes, but you will not be able to initialize the database after deploying |
| `ANTHROPIC_API_KEY` | platform.claude.com > API Keys | Yes, in demo mode (answers come from the built-in engine) |
| Vercel token | vercel.com > Account Settings > Tokens | Only needed for the command-line method |
| `IOT_DEVICE_KEY` | You make it up | Yes (it is only used by the device simulator) |

The laptop needs one thing installed: Node.js 20 or newer, from <https://nodejs.org>. Check the version with `node -v`.

## 1. What the backup contains

`murshid-v7.zip` holds the whole project without `node_modules`, `.next`, `.data` and `.env.local`. Those four are created automatically, so there is never a reason to copy them. The archive is about 3 MB, and everything can be rebuilt from it.

## 2. Running the project locally on a laptop (five minutes, almost no internet)

This is the fastest way to show the project if the site breaks during judging.

```powershell
# Unzip, then from inside the project folder:
npm install
copy .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

Leave `DATABASE_URL` empty in `.env.local`. The app then creates an embedded database inside the `.data` folder and fills it with all the demo data the first time a page opens. Every account uses the password `demo1234`.

> If `npm install` fails because of the network, run `npm install --no-audit --no-fund` and try again.

## 3. Deploying to Vercel

### Method A: command line (fastest, no GitHub)

Open PowerShell inside the project folder and paste this whole block in one go:

```powershell
$env:VERCEL_TOKEN = "your-token-here"
npm i -g vercel
vercel link --yes --token $env:VERCEL_TOKEN
vercel --prod --token $env:VERCEL_TOKEN
```

- The token only lasts for this PowerShell window. If you close it, run the first line again.
- Instead of a token, you can run `vercel login` once and then leave `--token` off the commands.
- The last lines of output print the production URL. Copy it.

### Method B: GitHub (better for long-term stability)

1. Create a new private repository on github.com.
2. From inside the project folder:
   ```powershell
   git init
   git add .
   git commit -m "Murshid V7"
   git branch -M main
   git remote add origin https://github.com/<your-account>/<repository>.git
   git push -u origin main
   ```
3. On vercel.com, go to Add New > Project > Import, choose the repository, then click Deploy.
4. From then on, every `git push` deploys automatically.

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
{"ok":true,"database":"postgres","counts":{"users":60,"students":47,"courses":28,...},"demo_password":"demo1234"}
```

- `"database":"postgres"` means Supabase is connected.
- `"database":"pglite"` means `DATABASE_URL` did not get through. Check the variables and redeploy.
- To wipe everything and start over (demo data only), add `&reset=1` to the end of the URL.

## 4. The site is down: what to do, in order

Start at the top, and only move to the next step if the one before it failed.

### A. Find out what kind of failure it is

Open `https://<your-site-url>/api/setup?key=<SETUP_KEY>`.

| What you see | What it means | Fix |
|---|---|---|
| `{"ok":true, ...}` | The server and database are both fine | The problem is in a single page. Go to D |
| `{"ok":false,"error":"..."}` | The server is running but the database is not | Go to C |
| `unauthorized` | `SETUP_KEY` is wrong or not set | Correct it in Environment Variables and redeploy |
| A 404 or 500 error page from Vercel | The deployment itself failed | Go to B |
| Nothing loads at all | It may be your network | Try again over mobile data |

### B. Roll back to a version that worked (the fastest fix, under a minute)

In vercel.com > your project > Deployments, pick the most recent deployment with the status Ready, open its `⋯` menu and choose Promote to Production. The site goes back to its last working state immediately, without uploading anything new.

### C. The database is not responding

1. Sign in to supabase.com and check that the project is not Paused. Free projects pause after a week of inactivity. If it is paused, click Restore and wait two minutes.
2. Check that `DATABASE_URL` points to the Transaction pooler on port 6543, not 5432.
3. If you have lost the database URL or its password, go to Supabase > Database > Reset database password. Then update `DATABASE_URL` in Vercel, redeploy, and open `/api/setup?key=...` again.
4. Emergency fix during the demo: delete `DATABASE_URL` from the Vercel variables and redeploy. The site will then run on an embedded database inside the server and fill in all the demo data automatically. The only drawback is that changes made during the demo may disappear after a period of inactivity, which is fine for a presentation to the judges.

### D. One page shows an error and the rest work

Go to vercel.com > your project > Logs (or Runtime Logs), open the broken page, and watch for the red line. The cause is usually a missing variable. If the error is only in the AI assistant, delete `ANTHROPIC_API_KEY`. The site will then run in demo mode, and no other page will break.

### E. Redeploying from scratch on any laptop

```powershell
# After unzipping murshid-v7.zip and opening its folder
npm install
$env:VERCEL_TOKEN = "your-token"
npm i -g vercel
vercel --prod --token $env:VERCEL_TOKEN
# Then set the variables again in the Vercel dashboard, redeploy, and open /api/setup?key=...
```

### F. No internet, or Vercel itself is down

Run the project locally (section 2) and present from `http://localhost:3000`. After `npm install`, this needs no internet connection, and it shows everything except live answers from Claude.

## 4.5. The database was paused (the most common failure in this project)

If you get an email from Supabase titled "Your Supabase Project has been paused", the free plan has frozen the database after seven days without activity. The site still opens, but every page that needs data shows an error.

The fix takes two minutes. Open the project dashboard on supabase.com, click Restore project, and wait until the status shows Healthy. Your data is still there, because pausing freezes the database without deleting anything.

To stop it happening again, the project now has a daily scheduled job in `vercel.json` that calls `/api/keepalive` every day at 6 a.m. The route runs a simple query, which counts as activity, so the database does not get paused. The job starts on its own after the first deployment and needs no setup.

To check that it is running, open `https://<your-site-url>/api/keepalive`. It should return `{"ok":true,"database":"postgres",...}`. In Vercel, Settings > Cron Jobs shows when it will run next.

## 5. Quick check before presenting to the judges (two minutes)

| # | Check | Expected result |
|---|---|---|
| 1 | `/api/setup?key=...` | `"ok":true` and `"database":"postgres"` |
| 2 | Sign in as `amjad@murshid.edu` / `demo1234` | The "My university journey" dashboard opens |
| 3 | Amjad's "Co-op training & jobs" page | "Data analyst intern" at a 100% match |
| 4 | The same page for `mohammed.m@murshid.edu` | The same opportunity at 74%, with the missing skills listed |
| 5 | Sign in as `company@horizon.example` and open the employer portal | Amjad first (100%), then Mohammed (74%) |
| 6 | Sign in as `ali@murshid.edu` and open Academic advising | Risk score 100, rated High, with the reasons |
| 7 | Sign in as `advisor@murshid.edu` | Ali Alwosaibi at the top of the early-warning list |

Open these seven pages ten minutes before the demo. The first visit after a quiet period is slow while the server starts up, and later visits load instantly.

## 6. After the hackathon (important for security)

1. In vercel.com > Account Settings > Tokens, delete the token used here.
2. In supabase.com > Database, choose Reset database password, then update `DATABASE_URL`.
3. In platform.claude.com > API Keys, revoke the key and create a new one.
4. Do not enter real student data in this deployment. Every demo account uses the password `demo1234`, and anyone who has the link knows it. Before any real use, turn off demo sign-in, set `UNI_IS_DEMO=false`, and set `UNI_EMAIL_DOMAINS` to the university's domain.

## 7. The four demo accounts

All four use the password `demo1234`.

| Email | Name | Situation | What it shows the judges |
|---|---|---|---|
| `ali@murshid.edu` | Ali Alwosaibi | Third year, GPA 1.95, failed CS242 and CS351, 81% attendance, one academic warning | Early warning: a risk score of 100 with its reasons, a remedial plan, and graduation moved back to 2028 |
| `mohammed.r@murshid.edu` | Mohammed Alrazihan | New student, level 1, no academic record | The new-student journey, the level 1 plan and the campus map. The risk score is low because the GPA is zero from not having studied yet, not from struggling |
| `mohammed.m@murshid.edu` | Mohammed Munla | Final semester, GPA 2.71, 57 credit hours | Applied for the internship at a 74% match. The platform shows that SQL, Power BI and Data visualization are what would raise it to 100% |
| `amjad@murshid.edu` | Amjad Alzahrani | Final semester, GPA 3.94, 63 credit hours | Applied for the same opportunity at a 100% match, and shortlisted for an interview in the employer portal |

How the ranking works, to explain to the judges: the match score is out of 100 points, split across four published criteria. Major is worth 30, GPA 20, completed credit hours 15 and skills 35. Both students meet the first three, so the whole difference comes from skills. Amjad has all four skills (35/35) and Mohammed has one (9/35). Every point is accounted for, and the student can see the reason for their score and exactly what they are missing.
