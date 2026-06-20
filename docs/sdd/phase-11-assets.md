# SDD — Phase 11: Asset Loading (glTF models + disposal)

> New phase beyond the original 10. Enables real games: load glTF/GLB models +
> textures, manage GPU memory (disposal), and reference models from maps.

## Objective
Load glTF/GLB models with progress, cache + instantiate them, dispose GPU
resources to avoid leaks between scenes, and extend the map schema (v2) to
reference models alongside primitives — with v1 maps still loading via migration.

## Design
- **disposal.ts** (pure, real-three testable): `disposeObject3D(root)` traverses
  and disposes geometries, materials and their textures. Used on scene teardown
  and on resource templates.
- **resource-manager.ts** (TESTABLE via injected `ModelLoader`): `preload(urls,
  onProgress)` loads + caches model templates; `get`/`has`; `instantiate(url)`
  clones a template; `dispose()` frees all. Instances share template GPU
  resources (clones are not separately disposed).
- **gltf-loader.ts** (thin bridge, untested): wraps Three's `GLTFLoader` +
  `LoadingManager`, implements `ModelLoader`.
- **schema v2**: `MapObject.type` gains `'model'` with a required `asset` field
  (model id/url); `CURRENT_MAP_VERSION = 2`; `migrateMap` upgrades v1 → v2 (no
  field change). Primitives keep `color`.
- **factory**: `instantiateMapObject(object, resources)` builds primitives
  synchronously and model objects by cloning a preloaded template; `loadMapInto`
  accepts an optional `ResourceManager` for models. `meshToMapObject` handles the
  model case (asset stored in `userData`).
- **runtime**: `buildGameScene` preloads model assets, then builds; a teardown
  helper disposes the scene.

## Spec / Acceptance criteria
1. `disposeObject3D` disposes geometry, material(s) and textures of a subtree.
2. `ResourceManager` caches (no re-load), reports progress, `instantiate` returns
   a clone, `dispose` clears the cache.
3. schema: a `model` object requires `asset`; omitting it throws; v1 maps migrate
   to v2 and still load; v2 round-trips.
4. factory builds model objects from a ResourceManager; round-trips via userData.
5. Pure units TDD-first; suite green; typecheck/lint/build pass; electron compiles.

## Tasks
- [x] T1. **TDD** disposal: `tests/assets/disposal.test.ts` → `src/assets/disposal.ts`.
- [x] T2. **TDD** resources: `tests/assets/resource-manager.test.ts` →
  `src/assets/resource-manager.ts` (ModelLoader interface).
- [x] T3. `src/assets/gltf-loader.ts` (GLTFLoader + DRACOLoader bridge, thin).
- [x] T4. **TDD** schema v2: `model` type + `asset` + migration (v1→v2) + tests.
- [x] T5. **TDD** factory: `instantiateMapObject`/`modelAssets`, model round-trip +
  tests; `serialize-scene` exports models too.
- [x] T6. `buildGameScene`/`loadGameScene` take a ResourceManager; `src/assets/index.ts`;
  `public/models/`; README note.

## Validation result (2026-06-20)
- `pnpm test` → 133/133 passing (+17: disposal 4, resource-manager 6, schema-v2 3,
  factory-models 4).
- `pnpm typecheck`/`lint`/`build` → clean; `pnpm electron:build` compiles.
- Bundle unchanged (~132 kB gzip): GltfModelLoader is only pulled in when a map
  actually uses models (the primitive demo doesn't import it).
- Editor selection still primitive-only (Mesh); model-object selection needs a
  recursive raycast — noted as a follow-up.

## Validation steps
1. `pnpm test` → green (incl. asset + schema-v2 suites).
2. `pnpm typecheck`/`lint`/`build` → clean; `pnpm electron:build` compiles.
3. (manual) drop a `.glb` in `public/models/`, reference it from a map → loads.

## Status: DONE
