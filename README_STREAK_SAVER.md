Streak Saver integration notes

Files added on branch: feat/streak-saver-monetag-ads

- db/migrations/20261017_create_streak_savers.sql
- src/server/db.ts (simple pg helper)
- src/server/routes/streakSaver.ts (Express router for /api/streak-saver/*)
- src/components/StreakSaver.tsx (React component + uses window.Monetag)
- src/components/StreakSaver.module.css
- public/assets/shield-filled.svg
- public/assets/shield-empty.svg

Environment variables (set in production):
- DATABASE_URL - Postgres connection string
- MONETAG_SECRET - Monetag server secret for verifying receipts
- MONETAG_VERIFY_URL - (optional) Monetag verify URL. If not set, code uses a placeholder and must be replaced.

Server integration:
- Mount the router exported by src/server/routes/streakSaver.ts in your Express app, e.g.:
  import streakSaverRouter from './routes/streakSaver';
  app.use(streakSaverRouter);

Auth note:
- The Express routes expect authentication middleware that sets req.user = { id }
  before these routes run. Adapt to your project's auth system.

DB privileges:
- After running the migration, revoke public execute on grant_streak_saver and grant it to your backend DB role only. The SQL comments include suggested commands.

Monetag:
- The server calls a Monetag verify endpoint (placeholder). Replace monetagVerifyUrl or set MONETAG_VERIFY_URL to Monetag's real verification endpoint and ensure the server-side verification logic matches Monetag's response format.

Anti-cheat & security:
- Receipts are verified server-side before awarding credits.
- The grant_streak_saver RPC enforces max one free monthly grant.
- All award attempts are logged in streak_saver_receipts.

Next steps:
- Run the migration on your DB.
- Install dependencies: `npm install pg` (or adjust to your project's DB client).
- Wire the Express router into your server.
- Import and render the React component in the streaks area of your frontend.
- Replace Monetag verification placeholders with the real API and secret.

If you want, I will open a PR now with these changes and create the pull request description; tell me to proceed and I will create the PR on the branch feat/streak-saver-monetag-ads (already created).