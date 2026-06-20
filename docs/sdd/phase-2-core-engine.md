# SDD — Phase 2: Core Engine

> Right-sized SDD. Design from `docs/ROADMAP.md` (§4, §5). Concrete spec, tasks
> and validation for Phase 2.

## Objective
Provide the deterministic heart of the engine: a fixed-timestep game loop
decoupled from rendering, plus a scene manager. Pure logic is TDD-first.

## Spec / Acceptance criteria
1. **FixedTimestep** (pure): accumulator that converts a variable frame delta into
   a whole number of fixed steps + an interpolation `alpha` in [0,1).
   - Configurable `stepSeconds` (default 1/60) and `maxSteps` (spiral-of-death guard).
   - Ignores negative deltas; clamps leftover time when `maxSteps` is hit.
2. **GameLoop**: drives `update(fixedDelta)` N times then `render(alpha)` once per
   frame. Frame source (`now`, `requestFrame`, `cancelFrame`) is **injectable** so
   the loop is unit-testable without a browser. `start`/`stop`/`isRunning`.
3. **SceneManager**: wraps a `THREE.Scene` with an id→Object3D registry.
   `add/remove/get/has/clear/size/ids`. Rejects duplicate ids. Testable in Node
   with real `three` objects (no WebGL context needed).
4. All pure/logic units have tests; suite stays green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** FixedTimestep: `tests/core/fixed-timestep.test.ts` (RED) →
  `src/core/time/fixed-timestep.ts` (GREEN).
- [x] T2. **TDD** GameLoop: `tests/core/game-loop.test.ts` with injected frame
  source (RED) → `src/core/loop/game-loop.ts` (GREEN).
- [x] T3. **TDD** SceneManager: `tests/core/scene-manager.test.ts` using real
  `three` (RED) → `src/core/scene/scene-manager.ts` (GREEN).
- [x] T4. Export new modules from `src/core/index.ts`.
- [x] T5. Wire `src/main.ts` bootstrap to use `SceneManager` + `GameLoop`
  (replaces the ad-hoc animation loop) to prove integration.

## Validation result (2026-06-19)
- `pnpm test` → 26/26 passing (math 7, fixed-timestep 7, game-loop 5, scene-manager 7).
- `pnpm typecheck` → no errors. `pnpm lint` → clean. `pnpm build` → 10 modules, ~118 kB gzip.
- `main.ts` now driven by GameLoop (fixed-step update) + SceneManager.

## Validation steps
1. `pnpm test` → all green (math + fixed-timestep + game-loop + scene-manager).
2. `pnpm typecheck` → no errors.
3. `pnpm lint` → clean.
4. `pnpm build` → bundle emitted.
5. (manual) `pnpm dev` → cube still rotates, now driven by the fixed-step loop.

## Status: DONE
