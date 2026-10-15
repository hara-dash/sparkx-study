# Migration roadmap

## Done
- [x] App code, config, assets migrated from archive; deps installed
- [x] Lovable Cloud: auth (email + Google), private media bucket (5MB)
- [x] Full database schema applied (base + owner dashboard + private circles + streaks/timezone)
- [x] Badges and quest templates seeded
- [x] Typecheck clean, 12/12 tests pass, build OK
- [x] Sign-in, Focus, Circles pages verified in browser
- [x] Circle creation fixed (RLS read-back policy + duplicate owner membership)

## Open
- [ ] User data import — waiting on record exports from the old app (CSV/JSON per table)
- [ ] End-to-end check of invite link / QR join flow with a second account
