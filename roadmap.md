# Migration roadmap

## Current request
- [x] Name back to Study Spark everywhere; three saved-setting keys renamed
- [x] Circle weekly goal, tabbed circle page, Community feed button on Circles
- [x] Feedback to the maker with owner inbox (Community + Owner tab)
- [x] 12-exam catalog, exam picker, any-exam Exam Hub/countdown, owner Exams editor
- [x] First-run onboarding dialog; owner Stats, Moderation and moderator buttons wired
- [ ] Signed-in check of these flows — blocked: this copy of the app has no accounts yet
- [ ] Connect Owner stats/moderation/roles, grouped tabs, branding, Studio layout/text editing, custom pages and profile fields; verify on desktop/mobile
- [x] Remove Focus chapter picker and move background sound to collapsed profile settings
- [ ] Session notes migration, summary after qualifying sessions, weekly share card
- [ ] Remote configuration migration, owner Control tab, shared flags/navigation/text/defaults/banner/maintenance
- [ ] Verify session notes export/deletion and changed rules; Stats/Moderation UI awaits next supplied prompt
- [x] Latest scoped update: removed Focus revision cards; added phase alerts, auto-start/skip, ambient audio, fullscreen today total, Spark AI usage/weak context/user-scoped saved chat, visible branding; 14 tests passed and signed-in desktop/mobile timer and AI flows verified
- [ ] Privacy controls, complete data export, anonymizing account deletion
- [x] Skippable onboarding for new accounts only
- [x] Database exam and chapter catalog with owner editing
- [ ] English/Hindi controls and Spark AI language
- [x] Remove Focus revision cards; verified Focus and Spark AI flows (older privacy/onboarding flows remain pending)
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
- Subjects in database; post-session note/rating sheet; goal ring in fullscreen Focus mode (auto-start and fullscreen today total complete)
- Circles: weekly goal, cheers, chat replies/reactions/delete/unread, member roles, presence-based Focus Room
- [x] Community: comments, reactions, report/block, infinite scroll, server-side Top/Hot
- Spark AI remaining: token-by-token UI streaming, photo, expanded quick actions, feedback (local user-scoped saved chat, new chat, daily usage checks, weak-chapter context complete)
- Personal notifications + web push, single bell/streak chip, PWA shortcuts/install button
- Avatars to storage, rename to Study Champ, replace confirm() dialogs, real Materials resources, Telegram URL in settings
- [x] One 8-level lifetime-spark system (Seed→Celestial); rename to Study Champ; PWA shortcuts
