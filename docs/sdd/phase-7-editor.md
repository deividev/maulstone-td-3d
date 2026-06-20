# SDD — Phase 7: Editor (dev-only)

> Right-sized SDD. Design from `docs/ROADMAP.md` (§4 editor). Concrete spec, tasks
> and validation for Phase 7.

## Objective
An in-app editor to move/rotate/scale map objects with `TransformControls`,
select by raycast, and save the edited scene back to a map JSON. **Excluded from
the production (Steam) build** via `import.meta.env.DEV` + dynamic import.

## Design
- **SelectionManager** (pure, real-three testable): `pickAt(ndc, camera, objects)`
  raycasts and returns the hit object; tracks current selection.
- **serializeScene** (pure, real-three testable): SceneManager → `MapData` by
  reversing `loadMapInto` (only objects tagged by the factory, via `meshToMapObject`).
- **EditorController** (thin THREE/DOM bridge, untested): `OrbitControls` for the
  camera, `TransformControls` gizmo (translate/rotate/scale via keys), click-to-
  select using SelectionManager, `Ctrl+S` to save (serializeScene → download JSON).
  Gizmo dragging disables orbit so they don't fight.
- **Exclusion**: `main.ts` loads the editor only under `if (import.meta.env.DEV)`
  with `await import(...)`, so Vite drops it from the prod bundle (no chunk emitted).

## Spec / Acceptance criteria
1. SelectionManager picks the object under NDC coords, null when nothing hit;
   select/deselect/selected.
2. serializeScene round-trips a map: `loadMapInto(map) → serializeScene === map`;
   untagged objects are ignored.
3. EditorController wires gizmo + orbit + selection + save; modes switch by key.
4. Production build does NOT include the editor (size unchanged; no editor chunk).
5. Pure units TDD-first; suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** selection: `tests/editor/selection-manager.test.ts` →
  `src/editor/selection-manager.ts`.
- [x] T2. **TDD** serialize scene: `tests/editor/serialize-scene.test.ts` →
  `src/editor/serialize-scene.ts`.
- [x] T3. `src/editor/editor-controller.ts` (TransformControls/OrbitControls, thin).
- [x] T4. Export from `src/editor/index.ts`; wire dev-only load + F2 toggle in
  `src/main.ts`.

## Validation result (2026-06-19)
- `pnpm test` → 102/102 passing (+5 editor: selection 3, serialize-scene 2).
- `pnpm typecheck`/`lint` → clean.
- `pnpm build` → 126.28 kB gzip, IDENTICAL to Phase 6; grep of the emitted JS finds
  **0** occurrences of TransformControls/EditorController/OrbitControls → editor
  fully excluded from the production bundle (DEV branch tree-shaken).

## Validation steps
1. `pnpm test` → all green (incl. editor suites).
2. `pnpm typecheck`/`lint` → clean.
3. `pnpm build` → editor NOT in bundle (size ~unchanged, no editor chunk).
4. (manual) `pnpm dev` → F2 toggles editor; select the cube, move/rotate/scale,
   Ctrl+S downloads a map JSON.

## Status: DONE
