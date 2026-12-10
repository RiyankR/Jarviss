# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, Health page, Games center, Money page, and Kitchen page.
- Built on a vite-react starter; JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).
- User wants an Iron Man / JARVIS-flavored experience: cinematic boot sequence, voice greeting, "suit-up" audio, sci-fi personality woven into the opening.

## Brand personality & voice

- Errors and empty states must be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save or load didn't go through.
- Onboarding voice (JARVIS) is deep, calm, addresses the user by name, "All systems online" style — confident but never blocking or gimmicky to the point of trapping users.

## Visual design & UX direction

- Sidebar-based navigation with routing inside the authenticated workspace; sidebar and main content sit side-by-side.
- Aesthetic direction: vibrant, flowing, neon — magenta/violet/cyan waves, glowing gradients, pulsing glows; user explicitly rejected static "still frame" backgrounds in favor of continuous animated ambience.
- Animated background = three layered wave layers (drift/breathe/sway) behind the whole app; all animations respect `prefers-reduced-motion`.
- Dashboard is card-based (Wellness card, task lists) with a Focus Mode overlay; richness matters.
- Loading is a small in-page status message, never a full-screen blocker inside the workspace.
- Overlays/modals must never blur/lock their own close controls or trap the user; handle empty-data cases gracefully.
- Opening splash: "Initialize system" button → synthesized suit-up sound + JARVIS voice greeting (Web Speech API, British voice preferred) + Iron Man–style boot text ("Power core :: ONLINE", etc.); auto-dismisses after a few seconds if untapped — can never trap the user.
- Browser autoplay policy is why audio/voice requires a tap first.
- Resilient patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- JARVIS greeting implemented with Web Speech API + Web Audio synthesized "suit-up" sound; no extra packages installed (honors `.bolt/prompt` constraints).
- Splash auto-dismiss timer extended/ref-guarded so the boot sequence can finish before dismissal.
- Ambient background colors made more vibrant (brighter pink/cyan glows, richer gradients) per user request.
- Auth handoff must not hard-block on profile data: fallback profile created/restored; dashboard opens even if profile save fails.
- All create/edit/delete actions surface inline error messages with Dismiss on DB rejection (no silent data loss).
- Queries must target tables that actually exist; tables use row-level security so users only see their own entries.
- Games center: Sudoku puzzle/answer grids must be a valid matching pair; Wordle on-screen keyboard tracks best result per letter (a gold letter never downgrades to gray).
- Kitchen: pantry add/remove, recipe ranking, recipe popup close, YouTube links — verified.
- Money: save/delete, balance/income/spending totals, inline error handling — verified.
- Runtime error boundary/recovery screen guards against blank workspaces; "blank/plain dashboard" can stem from layout bugs — check render path before assuming DB issues.
- Data layer tolerance: profile table can be empty for new users; profile creation may be delayed.
- Verification bar: typecheck, clean production build, no runtime errors; harmless browser-support DB warning and bundle-size recommendations accepted.

## Open questions & assumptions

- Whether the animated neon waves perform well on lower-end devices (three animated layers) is unverified.
- Web Speech voice availability varies by browser/OS — JARVIS greeting quality may differ per device; no fallback voice confirmed.
- Needs user confirmation that the new splash/audio flow and vibrant palette match expectations.
- Root cause of the non-blocking browser-support database warning uninvestigated.
- Whether areas beyond dashboard/profile/Health/Money/Kitchen silently swallow errors is unverified.
- Real-usage behavior of wellness/health tables (filtering, per-user isolation) not yet user-verified.