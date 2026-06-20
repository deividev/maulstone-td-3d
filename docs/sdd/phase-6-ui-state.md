# SDD — Phase 6: UI & State Machine

> Right-sized SDD. Design from `docs/ROADMAP.md` (§3, menus/options). Concrete
> spec, tasks and validation for Phase 6.

## Objective
A state machine driving the app (MainMenu/Playing/Paused/Options), a main menu
(Start/Options/Exit), an Options screen (resolution, window mode, audio volumes,
controls rebinding), and persistent settings. Logic is pure/TDD; screens are a
thin DOM layer.

## Design
- **GameStateMachine** (pure): states + allowed transitions; Options overlays and
  returns to the screen it was opened from (MainMenu or Paused); change listeners.
- **Settings** (pure): `GameSettings { graphics, audio, bindings }` aggregating
  Phase 4 bindings + Phase 5 audio + graphics (resolution, window mode).
  `parseSettings` is **tolerant**: merges saved data over defaults (old/partial
  files never crash startup), clamps audio, validates bindings.
- **SettingsStore** (pure): load/save through an injectable `SettingsPersistence`
  (in-memory for tests; localStorage in browser; Electron userData in Phase 9).
- **UI** (thin DOM): MainMenu, Options (graphics/audio/controls), `captureNextInput`
  for live rebinding (keyboard/mouse + gamepad), `UIManager` shows the screen for
  the current state. Wired into `main.ts` so the boilerplate boots into the menu.

## Spec / Acceptance criteria
1. State machine: valid transitions succeed, invalid are rejected (state
   unchanged); openOptions/closeOptions remember & restore origin; listeners fire.
2. Settings: defaults when storage empty; partial/old data merges with defaults;
   audio volumes clamped; invalid bindings fall back to defaults; round-trips.
3. SettingsStore persists on every mutation; a fresh store on the same persistence
   reads the saved values.
4. UI screens render and emit the right events; rebinding captures the next input.
5. Pure units TDD-first; suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** state machine: `tests/state/game-state-machine.test.ts` →
  `src/state/game-state-machine.ts`.
- [x] T2. **TDD** settings + store: `tests/state/settings-store.test.ts` →
  `src/state/settings.ts` + `src/state/settings-store.ts`.
- [x] T3. `src/state/persistence.ts` (localStorage adapter, thin).
- [x] T4. UI screens: `main-menu.ts`, `options-menu.ts`, `pause-menu.ts`,
  `capture-input.ts`, `ui-manager.ts`, `dom.ts`, `ui.css` (thin DOM).
- [x] T5. Wire `src/main.ts` to boot into the menu via the state machine.
- [x] T6. Export barrels for `state` and `ui`.

## Validation result (2026-06-19)
- `pnpm test` → 97/97 passing (+18: state machine 8, settings 10).
- `pnpm typecheck`/`lint`/`build` → clean (bundle now ~126 kB gzip + CSS, includes UI).
- Live rebinding for keyboard/mouse + gamepad via `captureNextInput`.

## Validation steps
1. `pnpm test` → all green (incl. state suites).
2. `pnpm typecheck`/`lint`/`build` → clean.
3. (manual) `pnpm dev` → main menu shows; Start enters scene; Options edits
   volumes/resolution/controls; settings persist across reload.

## Status: DONE
