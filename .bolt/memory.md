# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, Health page, Games center, Money page, and Kitchen page.
- Built on a vite-react starter; JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).

## Brand personality & voice

- Errors and empty states must be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save or load didn't go through.

## Visual design & UX direction

- Sidebar-based navigation with routing inside the authenticated workspace; sidebar and main content must sit side-by-side — a missing horizontal layout rule once made the sidebar fill the screen (fixed).
- Dashboard is card-based (Wellness card, task lists) with a Focus Mode overlay; user rejects a "plain" look — richness matters.
- Loading is a small in-page status message, never a full-screen `h-screen` blocker inside the workspace.
- Overlays/modals must never blur/lock their own close controls or trap the user; handle empty-data cases gracefully.
- Opening/intro animation auto-dismisses (~1.5s) and cannot trap the user.
- Resilient patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- Auth handoff must not hard-block on profile data: fallback profile created/restored; dashboard opens even if profile save fails.
- All create/edit/delete actions surface inline error messages with Dismiss on DB rejection (no silent data loss).
- Queries must target tables that actually exist; tables created with row-level security so users only see their own entries (health_entries-style incident).
- Games center: Sudoku puzzle and answer grids must be a valid matching pair (invalid puzzle once made "Check board" unwinnable); Wordle on-screen keyboard must track best result per letter — a wrong-spot (gold) letter must never downgrade to gray.
- Kitchen: pantry add/remove, recipe ranking by pantry contents, recipe popup with working close, YouTube suggestion links — all verified.
- Money: save/delete, balance/income/spending totals, inline error handling — verified.
- Runtime error boundary/recovery screen guards against blank workspaces.
- "Blank/plain dashboard" can stem from layout bugs, not just data/crash issues — check the render path and shell layout before assuming DB problems.
- Data layer tolerance: profile table can be empty for new users; profile creation may be delayed.
- Verification bar: typecheck, clean production build, no runtime errors; harmless browser-support DB warning and bundle-size recommendations accepted.

## Open questions & assumptions

- Needs user confirmation that the dashboard visually reads as "fixed" and rich enough.
- Profile-creation timing for brand-new users may need monitoring.
- Root cause of the non-blocking browser-support database update warning uninvestigated.
- Whether areas beyond dashboard/profile/Health/Money/Kitchen silently swallow errors is unverified.
- Real-usage behavior of recently created tables (wellness/health) — filtering, per-user isolation — not yet user-verified.