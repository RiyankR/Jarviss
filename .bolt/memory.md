# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, and a Health page.
- Built on a vite-react starter; JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).

## Brand personality & voice

- Errors and empty states should be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save or load didn't go through.

## Visual design & UX direction

- Sidebar-based navigation with routing inside the authenticated workspace.
- Dashboard is card-based (Wellness card, task lists) with a Focus Mode overlay.
- Dashboard renders immediately with empty states; loading is a small in-page status message, never a full-screen blocker that hides the workspace.
- Full-viewport-height loading views inside the already-tall workspace shell push content off-screen — avoid `h-screen`-style loading states nested in the workspace layout.
- Overlay/modal rule: an overlay must never blur/lock its own close controls or trap the user; overlays handle their empty-data case gracefully.
- Resilient UX patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- Auth handoff must not hard-block on profile data: app creates/restores a fallback profile and still opens the dashboard if profile save fails.
- All dashboard create/edit/delete actions surface an inline error message with Dismiss on DB rejection instead of silently closing the form (fixed silent data loss).
- Dashboard queries must target tables that actually exist; a missing `health_entries`-style table caused a persistent "data could not be loaded" warning — table was created with row-level security so users only see their own entries.
- Runtime error boundary/recovery screen guards against unhandled blank workspaces.
- Fixed blank dashboard: dashboard used to wait for all data requests before rendering; now renders immediately with empty states and in-page loading status, so slow/failed requests can't hide content.
- Data layer tolerance: profile table can be empty for new users; profile creation may be delayed.
- Verification bar: typecheck, production build, and diagnostics pass; harmless browser-support DB warning and bundle-size recommendations are accepted.

## Open questions & assumptions

- Profile-creation timing for brand-new users may still need monitoring.
- Root cause of the non-blocking browser-support database update warning uninvestigated.
- Whether other areas beyond dashboard/profile/Health silently swallow errors is unverified.
- Wellness table created recently — real-usage behavior (filtering, per-user isolation) not yet user-verified.