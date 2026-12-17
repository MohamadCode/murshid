# Working on the repository

How the team works with the code on GitHub and how changes reach the live site. The repository is public at [MohamadCode/murshid](https://github.com/MohamadCode/murshid), and Vercel deploys the `main` branch to [murshid-rose.vercel.app](https://murshid-rose.vercel.app).

## How it fits together

- GitHub holds the code and its full history, so any earlier version can be restored.
- The Vercel project is linked to the repository. Every push to `main` triggers a new production deployment, which usually takes under a minute.
- Secrets (`AUTH_SECRET` and, when set, `DATABASE_URL` and `ANTHROPIC_API_KEY`) live in the Vercel project's Environment Variables. They are never in the repository.

## Getting access

Anyone can clone the public repository. To push changes, a team member needs to be a collaborator:

1. The owner opens the repository's Settings > Collaborators and clicks Add people.
2. They enter the teammate's GitHub username or email.
3. The teammate accepts the email invitation. Write access is enough to push, and it does not allow deleting the repository.

People outside the team can contribute by forking the repository and opening a pull request.

## Making a change

### 1. Get the code (once)

```
git clone https://github.com/MohamadCode/murshid.git
cd murshid
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
```

### 2. Run it and test your change

```
npm run dev
```

Open <http://localhost:3000>. A local database with the full demo data is created automatically, and every demo account uses the password `demo1234`.

### 3. Push

```
git pull
git add .
git commit -m "Short description of what you changed"
git push
```

Vercel builds and deploys the change by itself. You can follow it under Deployments on vercel.com.

### 4. If a change breaks the site

The fastest fix is a rollback in Vercel: open Deployments, pick the previous deployment with the status Ready, open its `⋯` menu and choose Promote to Production. On the free Hobby plan this only works for the production deployment right before the current one. The [deployment and emergency guide](DEPLOYMENT.md) covers other failures.

To undo the change in the code as well, revert the commit and push:

```
git revert <commit-hash>
git push
```

## Services besides GitHub

| Service | What it is used for | Who manages it |
|---|---|---|
| Vercel | Deployments, logs, rollbacks and environment variables | The owner of the Vercel project |
| Supabase (optional) | A persistent PostgreSQL database. The public demo does not use one | The owner of the Supabase project, who can invite members under Organization > Team |

## Rules that prevent most problems

1. Run `git pull` before you start work, so you build on your teammates' latest changes.
2. Never commit `.env.local`. It is listed in `.gitignore`, so if it shows up in `git status`, something is wrong.
3. Write commit messages that describe the change. "update" tells you nothing a week later, when you are looking for the cause of a bug.
4. Run `npm run build` before you push. If it builds locally, it builds on Vercel.
5. Only edit files directly on the GitHub website for small text fixes, because an untested edit goes live immediately.
