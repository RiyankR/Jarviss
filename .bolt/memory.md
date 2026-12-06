# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, and a Health page.
- Built on a vite-react starter (Node.js/V8 runtime); JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).

## Brand personality & voice

- Errors and empty states should be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save didn't go through.

## Visual design & UX direction

- Sidebar-based navigation with routing inside the authenticated workspace.
- Dashboard is card-based (Wellness card, task lists) with a Focus Mode overlay.
- Overlay/modal rule: an overlay must never blur/lock its own close controls or the page behind it in a way that traps the user.
- Overlays must handle their empty-data case gracefully (explain what to do instead of freezing); single-item actions like "Next Task" disable appropriately.
- Resilient UX patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- Auth handoff must not hard-block on profile data: app creates/restores a fallback profile and still opens the dashboard if profile save fails.
- All dashboard create/edit/delete actions surface an inline error message with Dismiss on DB rejection instead of silently closing the form (fixed silent data loss).
- Dashboard queries must target tables that actually exist; a missing `health_entries`-style table caused a persistent "data could not be loaded" warning — table was created with row-level security so users only see their own entries.
- Runtime error boundary/recovery screen guards against unhandled blank workspaces.
- Data layer tolerance: profile table can be empty for new users; profile creation may be delayed.
- Verification bar: typecheck, production build, and diagnostics pass; a non-blocking browser-support DB update warning is accepted.

## Open questions & assumptions

- Profile-creation timing for brand-new users may still need monitoring.
- Root cause of the non-blocking browser-support database update warning uninvestigated.
- Whether other areas beyond dashboard/profile/Health silently swallow errors is unverified.
- Wellness table created recently — real-usage behavior (filtering, per-user isolation) not yet user-verified.