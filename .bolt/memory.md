# Project memory

## Product intent & audience

- Student productivity app: authenticated dashboard/workspace with tasks, exams, notes, events, classes, wellness logs, Health page, Games center, Money page, and Kitchen page.
- Built on a vite-react starter; JSX + Tailwind + lucide-react per `.bolt/prompt`.
- Backend is a database with per-user row security (profiles, wellness/health entries tables).
- Iron Man / JARVIS-flavored experience: cinematic boot sequence, voice greeting, "suit-up" audio, sci-fi personality woven into the opening.
- Personalization via Settings: custom greeting name, voice speed/tone with live preview, wallpaper upload/change/remove, alarms (create/toggle/delete, day picker).

## Brand personality & voice

- Errors and empty states must be reassuring and actionable ("Retry", "Dismiss"), never blank or alarming.
- Silent failures are unacceptable: users must always know when a save or load didn't go through.
- JARVIS voice is deep, calm, addresses the user by their configured name — confident but never blocking or trapping users.

## Visual design & UX direction

- Sidebar-based navigation inside the authenticated workspace; sidebar and main content side-by-side.
- Aesthetic: vibrant neon — magenta/violet/cyan waves, glowing gradients, pulsing glows; continuous animated ambience, never static backgrounds.
- Background stack (back to front): user wallpaper (if set) → rotating aurora glow → three neon wave layers. Aurora is a huge, softly blurred pink/purple/cyan ring that spins and breathes over ~60s, evoking northern lights.
- Wave layers were brightened/saturated further per user request ("flow neon lights animations"); mouse-reactive motion retained; all animations respect `prefers-reduced-motion`.
- Card-based dashboard (Wellness card, task lists) with a Focus Mode overlay.
- Loading is a small in-page status message, never a full-screen blocker inside the workspace.
- Overlays/modals must never blur/lock their own close controls or trap the user; empty-data cases handled gracefully.
- Opening splash: "Initialize system" button → synthesized suit-up sound + JARVIS voice greeting (Web Speech API, British voice preferred) + Iron Man–style boot text; auto-dismisses after a few seconds if untapped — can never trap the user.
- Resilient patterns: visible loading/error states, retry affordances, full recovery/error screen instead of blank rendering.

## Decisions, constraints & rationale

- JARVIS greeting via Web Speech API + Web Audio synthesized suit-up sound; no extra packages installed (honors `.bolt/prompt` constraints).
- Splash auto-dismiss timer extended/ref-guarded so the boot sequence finishes before dismissal.
- Background evolved per repeated user requests: brighter ambient glows → brighter wave flows → added rotating aurora glow layer behind waves. Wallpaper remains the rearmost layer so uploads still show.
- Auth handoff must not hard-block on profile data: fallback profile created/restored; dashboard opens even if profile save fails.
- All create/edit/delete actions surface inline error messages with Dismiss on DB rejection (no silent data loss).
- Queries target only tables that exist; tables use row-level security.
- Settings custom greeting name is the source of truth for the boot greeting (was falling back to account name — fixed).
- Wallpaper uploads apply immediately (no reload required) and refresh silently in the background so they never expire mid-session.
- Alarms ring with chime + notification (after permission) + on-screen banner with Dismiss while the app is open; only fire while the app is open in a tab (mobile browsers pause web apps when closed).
- Games center: Sudoku grids are valid puzzle/answer pairs; Wordle keyboard tracks best result per letter (gold never downgrades to gray).
- Kitchen: pantry add/remove, recipe ranking, recipe popup close, YouTube links — verified.
- Money: save/delete, balance/income/spending totals, inline errors — verified.
- Runtime error boundary/recovery screen guards against blank workspaces; "blank/plain dashboard" can stem from layout bugs — check render path before assuming DB issues.
- Verification bar: typecheck, clean production build, no runtime errors; harmless browser-support DB warning and bundle-size recommendations accepted.

## Open questions & assumptions

- Performance impact of the now four-layer animated background (aurora + three waves) on lower-end devices unverified.
- Web Speech voice availability varies by browser/OS — greeting quality may differ per device; no fallback voice confirmed.
- Root cause of the non-blocking browser-support database warning uninvestigated.
- Whether areas beyond dashboard/profile/Health/Money/Kitchen silently swallow errors is unverified.
- Real-usage behavior of wellness/health tables (filtering, per-user isolation) not yet user-verified.
- Alarm behavior during OS notification permission denial or background tabs beyond the open-tab limitation untested.