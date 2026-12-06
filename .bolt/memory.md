# Project memory

## Product intent & audience

- App with user authentication and a post-login dashboard/workspace experience.
- Built on a vite-react starter (Node.js/V8 runtime); JSX + Tailwind + lucide-react per `.bolt/prompt`.

## Brand personality & voice

- Error and warning states should feel reassuring and actionable (e.g., "Retry" buttons), not alarming or blank.

## Visual design & UX direction

- Sidebar-based navigation with page routing inside the authenticated workspace.
- Resilient UX patterns established: visible loading/error states, retry affordances for failed data loads, and a full recovery/error screen instead of blank rendering.
- Empty or failing data must never render as a blank screen; fallback content is preferred.

## Decisions, constraints & rationale

- Auth handoff must not hard-block on profile data: app creates/restores a fallback profile and still opens the dashboard if profile save fails (fixes silent blank-screen after login).
- Dashboard query failures surface as a visible warning with Retry rather than being swallowed.
- A runtime error boundary/recovery screen replaced unhandled blank workspaces.
- Typecheck, production build, and diagnostics pass as the verification bar; remaining non-blocking browser-support DB update warning is accepted.
- Data layer: profile table can be empty for new users; profile creation may be delayed — app must tolerate this.

## Open questions & assumptions

- Assumed the profile table's emptiness was the root cause of the blank screen; profile-creation timing may still need monitoring.
- Root cause of the non-blocking browser-support database update warning uninvestigated.
- Whether silent error swallowing exists in other app areas beyond dashboard/profile is unverified.