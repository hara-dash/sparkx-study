# Migration roadmap

## Current request
- [ ] Latest scoped update: remove Focus revision cards, phase alerts, auto-start/skip, ambient audio, fullscreen today total, Spark AI usage/weak context/saved chat, visible branding only
- [ ] Privacy controls, complete data export, anonymizing account deletion
- [ ] Skippable onboarding for new accounts only
- [ ] Database exam and chapter catalog with owner editing
- [ ] English/Hindi controls and Spark AI language
- [ ] Remove Focus revision cards; verify new flows
- [ ] Exam Hub chapter status counters, chapter study tracking, revision scheduling, suggestions, shared exam selection
- [ ] Avatar storage and background migration; Study Champ branding and settings-key migration
- [ ] Replace native confirmations; owner-managed Materials and configurable Telegram link
- [ ] Verify and complete server-side fairness protections, including the supplied session-validation SQL
- [ ] Test changed rules and verify authenticated desktop/mobile flows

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

## Later (from the big request; not done yet to save credits)
- Auto-start next phase setting; subjects in database; post-session note/rating sheet; today total + goal ring in fullscreen Focus mode
- Circles: weekly goal, cheers, chat replies/reactions/delete/unread, member roles, presence-based Focus Room
- [x] Community: comments, reactions, report/block, infinite scroll, server-side Top/Hot
- Spark AI 2.0 (streaming, saved chats, rate limit, photo, quick actions, feedback)
- Personal notifications + web push, single bell/streak chip, PWA shortcuts/install button
- Avatars to storage, rename to Study Champ, replace confirm() dialogs, real Materials resources, Telegram URL in settings
- [x] One 8-level lifetime-spark system (Seed→Celestial); rename to Study Champ; PWA shortcuts
