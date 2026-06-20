# Apply Progress — Maulstone TD, Phase 1 (Skeleton)

- **Batch:** PR1 (Groups A, B, C)
- **Date:** 2026-06-20
- **VCS note:** NO git repository was used. User manages version control; files were written directly. No commits, no branches, no pushes.

---

## Completed (PR1)

### Group A — Data layer
- [x] A1 `src/data/balance.json` — created with all 6 economy fields + nexus.startingIntegrity
- [x] A2 `src/data/entities.json` — minimal stub `{ "version": 1, "enemies": [] }`
- [x] A3 `src/data/models.json` — minimal stub `{ "version": 1, "models": {} }`
- [x] A4 `src/data/types.ts` — EconomyConfig, NexusConfig, BalanceData, EntitiesData, ModelsData, GameData
- [x] A5 `src/utils/grid.ts` — TILE_SIZE, BOARD_TILES, BOARD_HALF, gridToWorld, worldToGrid

### Group B — Systems layer
- [x] B1 `src/systems/GameState.ts` — module singleton, gold/lives/wave, init/addGold/spendGold/loseLife/nextWave
- [x] B2 `src/systems/EconomySystem.ts` — waveCompletionBonus, interest, sellRefund (all read cfg, no hardcoded values)
- [x] B3 `src/data/DataLoader.ts` — DataValidationError, isRecord, num helpers, validateBalance/validateEntities/validateModels, readJson, DataLoader.loadAll()

### Group C — Tests
- [x] C1 `tests/economy.test.ts` — 17 tests: 12 EconomySystem cases + 5 GameState cases
- [x] C2 vitest.config.ts confirmed — `environment: 'node'` and `@ -> ./src` alias already present; no edit needed

---

## Test Results

Command: `pnpm test` (`pnpm vitest run`)

```
Test Files  22 passed (22)
      Tests 150 passed (150)
   Duration  9.79s
```

- Baseline (pre-PR1): 21 test files, 133 tests
- After PR1: 22 test files, 150 tests
- New tests: 17 (all economy.test.ts)
- All green. No `three` / WebGL errors in output.

---

## Typecheck Results

Command: `pnpm typecheck` (`tsc --noEmit && tsc --noEmit -p tsconfig.node.json`)

Result: **clean — zero errors**

---

## Deviations from Design

None. All implemented exactly as specified:
- `utils/lerp.ts` was NOT created (D5 honored — using `@/core` clamp/lerp)
- `DataLoader` uses `fetch` at runtime, not Vite JSON import (D6 honored)
- `DataValidationError` pattern ported from `MapValidationError` in map-schema.ts (D4 honored)
- No `three` import in any systems/, data/, or utils/ file

---

## Remaining for PR2

**Group D — Render layer** (depends on A5)
- D1: `src/render/Lighting.ts` — HemisphereLight + DirectionalLight + PCFSoft shadow frustum
- D2: `src/render/CameraRig.ts` — OrthographicCamera, 55° tilt, zoom-only (no OrbitControls)
- D3: `src/render/SceneRoot.ts` — WebGLRenderer + SceneManager + ground plane (30×30)

---

## Remaining for PR3

**Group E — UI layer** (depends on B1)
- E1: `src/ui/BootErrorPanel.ts` — DOM error panel (mountBootError)
- E2: `src/ui/DebugHUD.ts` — gold/lives/wave overlay
- E3: `src/ui/hud.css` — minimal HUD + error panel styles

**Group F — Entry point and wiring** (depends on D3, E1, E2, B3)
- F1: `src/scenes/GameScene.ts` — boot orchestrator
- F2: `src/maulstone-main.ts` — new entry point
- F3: `index.html` — repoint script to maulstone-main.ts
- F4: `public/data/` — copy JSON assets for Vite fetch serving

**Group G — Smoke test** (manual, after all F tasks complete)
