<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep exam selection in the existing user-owned profile row because each student's countdown must follow their account across devices.
- Store achievement post kind/value in posts while using a bundled shared illustration, because feed cards must survive reload without storing generated images per post.
- Keep the existing /board path as the Community URL because existing links should continue working after the label changes.
- Cross-user reads go through the public_profiles view and SECURITY DEFINER leaderboard()/subject_breakdown() RPCs, because profiles/study_sessions must never be opened to other users.
- Study sessions are saved only via start_study_timer()/log_study_session() RPCs, because the server must derive and clamp duration so study time can't be forged.
- The focus timer derives time from wall-clock timestamps and keeps one is_active study_sessions row per user (with heartbeats), because background tabs throttle intervals and sessions must survive reloads and crashes.
- Live focus and insight reads use narrow SECURITY DEFINER RPCs, because historical study sessions stay private while circle presence and personal aggregates remain available.
- vite.config.ts fallback backend URL/key must match the current project (.env), because publish builds lack .env and a stale fallback pointed the live site at the old database.
- Offline task/timer changes queue in localStorage (src/lib/offline-queue.ts) and replay on `online`, because the service worker only caches the app shell, not writes.
- Service worker registers only via src/lib/pwa.ts guard, because it must never run in dev/preview.

## Project rules
- Sparks, quest rewards and session time are only changed by database functions (log_study_session, progress_daily_quest), never by direct client writes — prevents cheating.
- Profile rows are created via the ensure_profile function called from the _authenticated gate — works for both email and Google sign-ups without auth-schema triggers.
- Syllabus chapters come from src/lib/syllabus.ts; user changes live in syllabus_progress/custom/hidden keyed by stable chapter_key — never rename keys.
- Owner-only actions check has_role('admin') server-side; AI summaries go through a createServerFn using the AI gateway.
- Achievement Community shares use posts.achievement_key with a partial unique index; the database, not UI state, enforces one share per user and achievement.
- Social pages share global social-page, social-card, and social-composer styles with semantic theme tokens so Circles, chat, and Community stay visually consistent in both themes.
- Private AI knowledge stays in admin-only app_settings; public feature flags, navigation, copy and defaults use app_config with admin-only writes, because UI configuration must never contain secrets.
- Persist Focus section order and visibility in profiles.focus_layout through the shared layout hook; keep timer and goal together outside optional sections so customization cannot hide session controls.
- Circle discovery is gated by groups.is_listed with owner-only publication triggers; private circle access uses membership and revocable circle_invites RPCs so guessing a circle ID cannot grant access.
- Generate invitation QR codes locally and return sign-in users to the public invitation page for explicit confirmation; never auto-join from opening a link.
- Restore Spark AI chat storage after hydration and scope it per user, because shared-device conversations must not leak between accounts.
- Timer background audio is managed by a dedicated hook with teardown, because navigating away must stop audio and release audio nodes.

- Session summaries reference the resolved saved timer session; session_notes ownership is verified server-side, and export/deletion discover user-owned tables automatically.
- Owner edit mode (StudioProvider) wraps the _authenticated layout and pages register sections in BLOCKS (src/lib/studio.tsx); Focus applies owner order/hidden on top of per-user focus_layout, because owner defaults must never override a student's saved layout or hide timer/settings controls.

- tsconfig keeps `strict` but disables noPropertyAccessFromIndexSignature, noUncheckedIndexedAccess and exactOptionalPropertyTypes, because imported feature code repeatedly broke the preview build on these style-only checks.
- Every route declares staticData.sitemap (true for public pages, "exclude-subtree" on _authenticated, false otherwise); /sitemap.xml derives from these, so private pages never get listed.
- Declare KaTeX as a direct dependency and pre-optimize it in Vite because loading the Exam Hub math renderer must not trigger late dependency discovery and invalidate module requests.
- Keep legacy optional owner-table request types separate from generated database types; the extension must not imply tables exist or bypass the generated client's access policies.
- Unread DM Realtime uses one ref-counted per-user channel shared by all hook instances, because navigation and Feed mount the badge hook concurrently.
