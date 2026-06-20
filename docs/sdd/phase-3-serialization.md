# SDD — Phase 3: Serialization

> Right-sized SDD. Design from `docs/ROADMAP.md` (§4). Concrete spec, tasks and
> validation for Phase 3.

## Objective
Define the map as a versioned, validated JSON contract shared by the editor, the
runtime and disk. Plus a Three.js factory that turns map data into renderable
objects (and back), enabling the test map and the editor's save.

## Spec / Acceptance criteria
1. **Schema (`map-schema.ts`)** — pure types + helpers:
   - `MapData { version, name, objects: MapObject[] }`.
   - `MapObject { id, type, transform, color?, name? }` where `type` is a
     primitive (`box | sphere | plane | cylinder`) and `transform` is
     `{ position: Vec3, rotation: Vec3, scale: Vec3 }`.
   - `serializeMap(map): string` (pretty JSON).
   - `deserializeMap(json): MapData` — JSON.parse → migrate → **validate**, with
     descriptive `MapValidationError` on bad input (invalid JSON, missing/extra
     version, wrong types, malformed transform, unknown primitive).
   - `migrateMap(raw)` — version migration stub: upgrades older versions, throws
     on versions newer than `CURRENT_MAP_VERSION`.
   - `createTransform(partial?)` — identity transform with overrides.
2. **Factory (`map-factory.ts`)** — Three.js bridge (testable in Node with real
   `three`): `objectToMesh`, `applyTransform`, `loadMapInto(map, sceneManager)`,
   and reverse `meshToMapObject` for round-tripping the editor's save.
3. Pure logic and the factory are TDD-first; suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** schema: `tests/serialization/map-schema.test.ts` (RED) →
  `src/serialization/map-schema.ts` (GREEN). Round-trip, validation, migration.
- [x] T2. **TDD** factory: `tests/serialization/map-factory.test.ts` using real
  `three` (RED) → `src/serialization/map-factory.ts` (GREEN). map→mesh→map.
- [x] T3. Export from `src/serialization/index.ts`.

## Validation result (2026-06-19)
- `pnpm test` → 41/41 passing (+10 map-schema, +5 map-factory).
- `pnpm typecheck`/`lint`/`build` → clean.

## Validation steps
1. `pnpm test` → all green (incl. serialization suites).
2. `pnpm typecheck` → no errors. `pnpm lint` → clean. `pnpm build` → bundle emitted.

## Status: DONE
