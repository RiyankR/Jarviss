# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, and a Health page.
- Built on a vite-react starter; JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).

## Brand personality & voice

- Errors and empty states should be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save or load didn't go through.

## Visual design & UX direction

- Sidebar-based navigation with routing inside the authenticated workspace; sidebar and main content must sit side-by-side — a missing horizontal layout rule on the workspace shell once made the sidebar fill the screen and push the dashboard underneath (fixed).
- Dashboard is card-based (Wellness card, task lists) with a Focus Mode overlay and styled sections/controls; user rejects a "plain" look — richness matters, not just function.
- Dashboard renders immediately with empty states; loading is a small in-page status message, never a full-screen blocker that hides the workspace. Avoid `h-screen`-style loading states nested in the workspace layout.
- Overlay/modal rule: an overlay must never blur/lock its own close controls or trap the user; overlays handle their empty-data case gracefully.
- Resilient UX patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- Auth handoff must not hard-block on profile data: app creates/restores a fallback profile and still opens the dashboard if profile save fails.
- All dashboard create/edit/delete actions surface an inline error message with Dismiss on DB rejection instead of silently closing the form (fixed silent data loss).
- Dashboard queries must target tables that actually exist; a missing `health_entries`-style table caused a persistent "data could not be loaded" warning — table was created with row-level security so users only see their own entries.
- Runtime error boundary/recovery screen guards against unhandled blank workspaces.
- "Blank/plain dashboard" can stem from layout bugs, not just data/crash issues: no recorded error doesn't mean nothing's wrong — check the render path and shell layout before assuming DB problems.
- Data layer tolerance: profile table can be empty for new users; profile creation may be delayed.
- Verification bar: typecheck, production build, and diagnostics pass; harmless browser-support DB warning and bundle-size recommendations are accepted.

## Open questions & assumptions

- User reported the dashboard still "plain/not fixed" — fixed the shell layout; needs user confirmation the visual result is now acceptable and rich enough.
- Profile-creation timing for brand-new users may still need monitoring.
- Root cause of the non-blocking browser-support database update warning uninvestigated.
- Whether other areas beyond dashboard/profile/Health silently swallow errors is unverified.
- Wellness table created recently — real-usage behavior (filtering, per-user isolation) not yet user-verified.