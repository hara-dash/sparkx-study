# Migration roadmap

## In progress
- [ ] Apply full database schema (base + drizzle 0000-0002) to Lovable Cloud
- [ ] Regenerate Supabase types, build, run tests, verify app in browser

## User requests (verify against migrated code; much already exists in source)
- [ ] Private circles end to end: invite link, QR, owner approval, join/leave notice (source has circle_invites, QR, guard_circle_publication — verify)
- [ ] Streak saver: 5+ day streak bridges one missed day; "i" instructions in streaks UI (source has saver logic in my_stats + streak_freezes.covers_date — verify UI copy)
- [ ] Streaks page better UI
- [ ] Focus page web layout: tasks & focus elements back to right of timer; timer widens when sections hidden (source has focus_layout — verify)
- [ ] Fix laggy/slow page loads
- [ ] Fix circle creation not working
- [ ] Correctness bugs: getSession in auth gate, offline queue userId/endedAt/tries + sync chip, one timezone rule, user-scoped timer localStorage keys, remove unused Focus streak query (check source — likely already done)
- [ ] my_stats + study_timeline RPCs, useMyStats hook, Vitest streak edge-case tests (RPCs exist in 0002; check tests)
- [ ] Unify level systems: 8 levels on lifetime sparks (Seed 0 … Celestial 10000); ring = daily progress; fix badges (night owl/early bird by start time, perfect week, 100 hours=1000 sparks); real streak freeze; remove leftover daily-quest hooks; server-side badge awards (mostly in 0002 — verify level unification)
