# SDD — Phase 8: Test Map

> Right-sized SDD. Design from `docs/ROADMAP.md` (§6 Phase 8). Concrete spec,
> tasks and validation.

## Objective
A real test map (primitives + lights) that exercises the whole pipeline end to
end: schema → factory → scene manager → editor serialize. Proves the boilerplate
is complete.

## Design
- **TEST_MAP** (`src/maps/test-map.ts`): a `MapData` with a floor plane and a
  handful of primitives (box/sphere/cylinder) at varied transforms and colors,
  including a `hero` box the runtime spins during play.
- **buildGameScene** (`src/runtime/game-scene.ts`): `loadMapInto(TEST_MAP)` plus
  standard lights (directional + ambient + hemisphere). Lights are not part of
  `MapData`, so they are added by the runtime, not serialized.
- `main.ts` builds the scene from the map instead of the single demo cube; the
  editor can now select/move/save every primitive.

## Spec / Acceptance criteria
1. TEST_MAP is a valid map: `deserializeMap(serializeMap(TEST_MAP)) === TEST_MAP`.
2. TEST_MAP has unique ids and the expected object count.
3. `loadMapInto(TEST_MAP)` populates the SceneManager (size + `hero` present).
4. Full round-trip: `serializeScene(loadMapInto(TEST_MAP)) === TEST_MAP`.
5. Suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. `src/maps/test-map.ts` (TEST_MAP: floor + hero + 2 pillars + ball + ramp).
- [x] T2. `src/runtime/game-scene.ts` (`buildGameScene`, `addStandardLights`).
- [x] T3. **TDD** end-to-end: `tests/maps/test-map.test.ts`.
- [x] T4. Wire `src/main.ts` to build the scene from the map (+ spin `hero`).
- [x] T5. Export barrels for `maps` and `runtime`.

## Validation result (2026-06-19)
- `pnpm test` → 107/107 passing (+5 test-map, incl. full-pipeline round-trip
  `serializeScene(loadMapInto(TEST_MAP)) === TEST_MAP`).
- `pnpm typecheck`/`lint`/`build` → clean (build warns chunk > 500 kB — expected,
  Three.js; ~126 kB gzip).

## Validation steps
1. `pnpm test` → all green (incl. test-map suite).
2. `pnpm typecheck`/`lint`/`build` → clean.
3. (manual) `pnpm dev` → Start shows the map (floor, pillars, ball, spinning
   hero); F2 lets you edit any primitive; Ctrl+S saves it back.

## Status: DONE
