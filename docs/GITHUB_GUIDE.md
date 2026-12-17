# Publishing the project to GitHub

> The team wrote this guide during the FARQ Hackathon, when the repository lived under Ali's GitHub account and the Vercel project sat in a team called SEU. The steps still apply, but the account names in them are placeholders.

The goal is for any team member to be able to fix the site and redeploy it without you. Once you have gone through this guide one time, every `git push` deploys to Vercel automatically.

## Why GitHub instead of uploading from your computer?

| Today (without GitHub) | With GitHub |
|---|---|
| Only you have the code, on your desktop | Everyone has the code, and a copy is saved in the cloud |
| Deploying needs your computer and your account | Any member can make changes and push them, and deployment happens on its own |
| There is no history of changes | Every change is recorded, and you can go back to any earlier version |
| If the site goes down while you're away, it stays down | Any member can fix it within minutes |

## Part 1: Create the repository (you do this once)

### 1. Create an empty repository

1. Open <https://github.com/new>.
2. Set the repository name to `murshid`.
3. Choose Private. The project has settings that don't need to be public.
4. Leave `Add a README`, `.gitignore` and `license` unticked. The project already has all three.
5. Click Create repository.

### 2. Push the project

Open PowerShell inside the project folder and paste these lines one at a time:

```powershell
git init
git add .
git commit -m "Murshid V8"
git branch -M main
git remote add origin https://github.com/<your-account>/murshid.git
git push -u origin main
```

> The first `git push` asks you to sign in. A browser window opens, where you sign in to GitHub and allow access.
> If `git` isn't installed, download it from <https://git-scm.com/download/win> and then reopen PowerShell.

To check that it worked, open the repository page on GitHub. You should see the `src` folder and the `package.json` file.

> The `.env.local` file that holds your keys is not uploaded. Its name is listed in `.gitignore`, so Git skips it automatically. Never delete that line.

## Part 2: Add the team as collaborators

1. On the repository page, go to Settings > Collaborators (in the left sidebar).
2. Click Add people.
3. Type each member's GitHub username or email address and select them from the list.
4. Repeat this for all three: Mohammed Alrazihan, Mohammed Munla and Amjad Alzahrani.
5. Each of them gets an invitation by email and has to accept it before the repository appears in their account.

> The default permission is Write, which is enough. It lets them change the code and push, but not delete the repository.

## Part 3: Connect Vercel to the repository

This is the most important step, because it is what makes deployment automatic.

1. Open the murshid project on vercel.com.
2. Go to Settings > Git > Connect Git Repository.
3. Choose GitHub, give Vercel permission, then select the `murshid` repository.
4. Set Production Branch to `main`.

From now on, every `git push` to `main` deploys the site automatically within 40 seconds, and you won't need to run any vercel commands.

> Environment variables (`DATABASE_URL` and the others) stay in the Vercel dashboard as they are. Connecting the repository doesn't change them.

## Part 4: What a teammate does if the site breaks while you're away

Send them these steps as written.

### Step 1: Download the project (only once)

```powershell
git clone https://github.com/<ali-account>/murshid.git
cd murshid
npm install
```

### Step 2: Run it on your computer to test the fix

```powershell
copy .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. A local database is created automatically with the full demo data. The password for every account is `demo1234`.

### Step 3: Make your changes, then push

```powershell
git pull
git add .
git commit -m "Short description of what you changed"
git push
```

Vercel deploys the change by itself within 40 seconds. You can follow the progress under Deployments on vercel.com.

### Step 4: If you break something, roll back right away

On vercel.com, open Deployments, pick the latest deployment with the status Ready, open the `···` menu and choose Promote to Production.

It takes less than a minute, and the site returns to its last working state without anyone touching the code.

## Give your team these permissions too

GitHub alone isn't enough if they need to fix something outside the code.

| Service | What they can do | How to add them |
|---|---|---|
| Vercel | Review error logs, roll back to an earlier version, edit environment variables | vercel.com > SEU team > Settings > Members > Invite |
| Supabase | Wake the database if it has been paused, read the Postgres logs | supabase.com > Organization > Team > Invite member |

> Add at least one member other than yourself to each service. If you are the only person who can act, the whole project depends on you being available.

## Short rules that prevent most problems

1. Run `git pull` before you start any work. It prevents conflicts with a teammate's changes.
2. Never push `.env.local`. If you see it in `git status`, something is wrong with `.gitignore`.
3. Write commit messages that describe the change. A message like "update" tells you nothing a week later, when you are looking for the cause of a bug.
4. Test locally before you push by running `npm run build`. If it builds locally, it builds on Vercel.
5. Don't edit files directly on the GitHub website, except to fix a small piece of text. An untested edit puts the mistake live immediately.
