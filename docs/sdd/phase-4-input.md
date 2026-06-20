# SDD — Phase 4: Input System

> Right-sized SDD. Design from `docs/ROADMAP.md` (§4, input system). Concrete
> spec, tasks and validation for Phase 4.

## Objective
Action-based input so the game queries semantic actions, never raw keys. Two
binding profiles (keyboard-mouse, gamepad), remappable at runtime with conflict
detection, serializable, with automatic profile switching. All decision logic is
pure and TDD-first; only the device sources touch the DOM/Gamepad API.

## Key idea
A `Binding` maps to a canonical **input id string** (e.g. `key:KeyW`,
`gpb:0`, `gpa:1:-`). Device sources emit sets of active input ids in the SAME
format, so action resolution is just set membership — pure and trivially testable.

## Spec / Acceptance criteria
1. **bindings.ts** (pure): `Binding` discriminated union (`key | mouse |
   gamepad-button | gamepad-axis`), `bindingToInputId`, `bindingsEqual`,
   `DEFAULT_ACTIONS`, `DEFAULT_BINDINGS`, `serializeBindings`/`deserializeBindings`
   with validation.
2. **bindings-manager.ts** (pure): holds a `BindingsConfig`, `get(profile,action)`,
   `findConflict(profile,action,binding)`, `rebind(...)` rejecting conflicts unless
   `allowReplace` (which unbinds the conflicting action), `toConfig`/`serialize`.
3. **action-state.ts** (pure): `update(activeInputIds)` then `isActive`,
   `justPressed`, `justReleased` per action (edge detection across frames).
4. **sources.ts** (DOM adapters): `KeyboardMouseSource` (event-driven) and
   `GamepadSource` (poll `navigator.getGamepads`), both exposing
   `getActiveInputs()` in canonical id format.
5. **input-manager.ts**: wires sources + action-state + a `BindingsManager`,
   auto-switches the active profile on device activity. Sources are injectable so
   the manager is unit-testable without a browser.
6. Pure units TDD-first; suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** bindings: `tests/input/bindings.test.ts` → `src/input/bindings.ts`.
- [x] T2. **TDD** manager: `tests/input/bindings-manager.test.ts` →
  `src/input/bindings-manager.ts`.
- [x] T3. **TDD** action-state: `tests/input/action-state.test.ts` →
  `src/input/action-state.ts`.
- [x] T4. `src/input/sources.ts` (DOM adapters, thin).
- [x] T5. **TDD** manager wiring: `tests/input/input-manager.test.ts` with injected
  sources → `src/input/input-manager.ts` (profile auto-switch).
- [x] T6. Export from `src/input/index.ts`.

## Validation result (2026-06-19)
- `pnpm test` → 67/67 passing (+26 input: bindings 8, manager 8, action-state 5, input-manager 5).
- `pnpm typecheck`/`lint`/`build` → clean.

## Validation steps
1. `pnpm test` → all green (incl. input suites).
2. `pnpm typecheck`/`lint`/`build` → clean.

## Status: DONE
