# Tasks — Maulstone TD, Phase 1 (Skeleton)

- **Change name:** `phase-1-skeleton`
- **Status:** apply-in-progress (PR1 done, PR2/PR3 pending)
- **Artifact store:** openspec (file-based)
- **Reads:** spec.md + design.md

> Tasks are ordered by dependency. Groups that share no mutual dependency may run in parallel
> (noted per group). Do NOT start a group until all tasks it depends on are checked off.

---

## Group A — Data layer (parallel-safe, no dependencies)

These files have zero inward imports from the game tree. They can be authored in any order or
simultaneously. All run cleanly under `environment: 'node'`.

### [x] A1 — Author `data/balance.json`
**File:** `Three.js-boilerplate/src/data/balance.json`  
**Spec:** Data Loading (all files valid → boot proceeds), Economy Math (all formulas read config)  
**Work:** Create the JSON file with the exact values from design §4.4:
```json
{
  "economy": {
    "startingGold": 200,
    "waveBonusBase": 25,
    "waveBonusPerWave": 5,
    "interestRate": 0.03,
    "interestCap": 50,
    "sellRefundRate": 0.70
  },
  "nexus": { "startingIntegrity": 20 }
}
```
**Verify:** File parses as valid JSON; all six economy keys and `nexus.startingIntegrity` are present.

---

### [x] A2 — Author `data/entities.json`
**File:** `Three.js-boilerplate/src/data/entities.json`  
**Spec:** Data Loading (stub shapes valid), Logic/Render Separation (no three in data)  
**Work:** Create the minimal stub: `{ "version": 1, "enemies": [] }`.  
**Verify:** Parses as valid JSON; `version` is a number, `enemies` is an array.

---

### [x] A3 — Author `data/models.json`
**File:** `Three.js-boilerplate/src/data/models.json`  
**Spec:** Data Loading (stub shapes valid), Logic/Render Separation (no three in data)  
**Work:** Create the minimal stub: `{ "version": 1, "models": {} }`.  
**Verify:** Parses as valid JSON; `version` is a number, `models` is an object.

---

### [x] A4 — Create `data/types.ts` — data interfaces and guards
**File:** `Three.js-boilerplate/src/data/types.ts`  
**Spec:** Data Loading (schema contract), GameState Singleton (reads economy block), Economy Math (EconomyConfig shape)  
**Work:** Write the interfaces exactly as design §4.1:
- `EconomyConfig` (six fields)
- `NexusConfig` (`startingIntegrity`)
- `BalanceData` (`economy` + `nexus`)
- `EntitiesData` (`version: number`, `enemies: unknown[]`)
- `ModelsData` (`version: number`, `models: Record<string, unknown>`)
- `GameData` (`balance`, `entities`, `models`)

No imports from `three`, `render/`, or any game system.  
**Verify:** File compiles; no `three` import; all six EconomyConfig fields match `balance.json` keys.

---

### [x] A5 — Create `utils/grid.ts` — board constants and coordinate helpers
**File:** `Three.js-boilerplate/src/utils/grid.ts`  
**Spec:** App Boot to Empty Board (30×30 ground), Logic/Render Separation (pure utils)  
**Work:** Write the module exactly as design §7.3:
- `TILE_SIZE = 1`, `BOARD_TILES = 30`, `BOARD_HALF = 15`
- `gridToWorld(col, row): { x, z }`
- `worldToGrid(x, z): { col, row }`

No imports from `three` or any render module.  
**Verify:** File compiles; no `three` import; `BOARD_HALF === 15`.

---

## Group B — Systems layer (depends on A4)

Requires `data/types.ts` for the `EconomyConfig` import. A1–A3, A5 can still be in-flight.

### [x] B1 — Create `systems/GameState.ts` — singleton
**File:** `Three.js-boilerplate/src/systems/GameState.ts`  
**Spec:** GameState Singleton (initial values, no Three.js dependency), Logic/Render Separation  
**Work:** Implement `GameStateImpl` and export the module-singleton `GameState` as design §7.1:
- Fields: `gold`, `lives`, `wave` (all `number`, init to 0)
- Methods: `init(values)`, `addGold(amount)`, `spendGold(amount): boolean`, `loseLife(amount?)`, `nextWave()`

No imports from `three`, `render/`, or `ui/`.  
**Verify:** File compiles; zero `three`/render imports; TypeScript types are strict (no `any`).

---

### [x] B2 — Create `systems/EconomySystem.ts` — pure economy math
**File:** `Three.js-boilerplate/src/systems/EconomySystem.ts`  
**Spec:** Economy Math — Unit-Tested (all five formulas), Logic/Render Separation  
**Work:** Implement the class as design §7.2:
- Constructor: `(cfg: EconomyConfig)`
- `waveCompletionBonus(wave: number): number` → `cfg.waveBonusBase + cfg.waveBonusPerWave * wave`
- `interest(gold: number): number` → `Math.min(Math.floor(gold * cfg.interestRate), cfg.interestCap)`
- `sellRefund(invested: number): number` → `Math.floor(invested * cfg.sellRefundRate)`

No hardcoded numbers — all constants read from `cfg`. No `three` import.  
**Verify:** File compiles; zero `three`/render imports; all formulas match spec table exactly.

---

### [x] B3 — Create `data/DataLoader.ts` — fail-loud validation
**Files:** `Three.js-boilerplate/src/data/DataLoader.ts`  
**Spec:** Data Loading (all scenarios), App Boot to Empty Board (boot blocked by invalid data)  
**Work:** Implement as design §4.2–4.3:
- `DataValidationError extends Error` with `this.name = 'DataValidationError'`
- `isRecord(v): boolean` helper (ported from `serialization/map-schema.ts` pattern)
- `num(rec, key, file): number` helper that throws `DataValidationError` with `"<file>: \"<key>\" must be a finite number"`
- `validateBalance(raw, file): BalanceData` — walks all six `EconomyConfig` fields + `nexus.startingIntegrity`
- `validateEntities(raw, file): EntitiesData` — checks `version: number` + `enemies` is array
- `validateModels(raw, file): ModelsData` — checks `version: number` + `models` is record
- `readJson(path): Promise<unknown>` — `fetch` + `JSON.parse`, wrapping parse errors in `DataValidationError`
- `DataLoader.loadAll(): Promise<GameData>` — calls all three validate functions in sequence

No `three`, no DOM import (DOM is only in the caller, `GameScene`).  
**Verify:** File compiles; `DataValidationError` is an `Error` subclass; `loadAll()` returns `Promise<GameData>`; no `three` import.

---

## Group C — Test suite (depends on B1, B2; A1 must exist)

Can begin as soon as B1, B2, and A1 are done. Does not depend on any render module.

### [x] C1 — Create `tests/economy.test.ts` — economy math + GameState unit tests
**File:** `Three.js-boilerplate/tests/economy.test.ts`  
**Spec:** Economy Math — Unit-Tested (all five scenarios), GameState Singleton (node-testable), Logic/Render Separation (node env proves no three leak)  
**Work:** Write Vitest test suite covering:

*EconomySystem — built from the real `economy` block values (design §9):*
- `waveCompletionBonus(0) === 25`
- `waveCompletionBonus(1) === 30`
- `waveCompletionBonus(3) === 40` (spec scenario)
- `waveCompletionBonus(10) === 75`
- `interest(0) === 0`
- `interest(100) === 3` (spec scenario: below cap)
- `interest(200) === 6`
- `interest(2000) === 50` (spec scenario: at cap)
- `sellRefund(0) === 0`
- `sellRefund(100) === 70`
- `sellRefund(150) === 105` (spec scenario)
- `sellRefund(33) === 23`

*GameState — init and mutators:*
- After `GameState.init({ gold: 200, lives: 20, wave: 0 })`: values match
- `spendGold` returns `false` when amount exceeds gold (no mutation)
- `loseLife` floors at 0

**Notes:**
- Import `EconomySystem` from `@/systems/EconomySystem` (or relative path matching repo convention)
- Import `GameState` from `@/systems/GameState`
- Construct `EconomySystem` with a literal `EconomyConfig` matching `balance.json` values (no `fetch` in test; deterministic inputs)
- No `three`, no DOM import anywhere in the file
- Suite runs under `environment: 'node'` (inherited from `vitest.config.ts` — no per-file override needed)

**Verify:** `vitest run tests/economy.test.ts` is green; no `three`/WebGL error in test output.

---

### [x] C2 — Confirm `vitest.config.ts` node environment + `@` alias
**File:** `Three.js-boilerplate/vitest.config.ts` (READ ONLY — edit only if missing settings)  
**Spec:** Logic/Render Separation (environment: 'node'), Economy Math (node env enforcement)  
**Work:**
1. Read the existing config.
2. Confirm `environment: 'node'` is set.
3. Confirm the `@ → ./src` alias resolves (same alias as `vite.config.ts`).
4. If either is missing, add it. If both are present, no edit.

**Verify:** `vitest run` discovers `tests/economy.test.ts` and the `@/systems/` imports resolve.

---

## Group D — View layer (depends on A5; parallel-safe against B and C)

Render modules depend on `utils/grid.ts` (for `BOARD_HALF`) and import `three`. No dependency on
systems or data loader — SceneRoot/CameraRig/Lighting know nothing about `GameState`.

### D1 — Create `render/Lighting.ts` — hemisphere + sun + shadow frustum
**File:** `Three.js-boilerplate/src/render/Lighting.ts`  
**Spec:** Lighting and Shadows (all scenarios — PCFSoftShadowMap, frustum ±18, mapSize 2048, bias −0.0005)  
**Work:** Implement as design §5.2:
- `HemisphereLight` (sky + ground colours, intensity 0.9)
- `DirectionalLight` at `(20, 30, 20)`, target `(0, 0, 0)`, `castShadow = true`
- Shadow camera: `left/right = ±18`, `top/bottom = ±18`, `near = 1`, `far = 60`
- `mapSize.set(2048, 2048)`, `bias = -0.0005`
- `addTo(scene: THREE.Scene): void`

Import `BOARD_HALF` from `@/utils/grid` (or use the literal 15 + 3 margin documented as `±18` per spec).  
**Verify:** File compiles with `three`; shadow camera frustum values match spec exactly.

---

### D2 — Create `render/CameraRig.ts` — constrained ortho, zoom-only
**File:** `Three.js-boilerplate/src/render/CameraRig.ts`  
**Spec:** Constrained Orthographic Camera Stub (all scenarios — 55° tilt, zoom clamp, no orbit)  
**Work:** Implement as design §5.1:
- `ZOOM_MIN`, `ZOOM_MAX`, `DEFAULT_ZOOM` constants (e.g. 20, 48, 38)
- `OrthographicCamera` initialised from `zoom` + `aspect`
- `applyTilt()`: position at `(0, sin(55°)*60, cos(55°)*60)`, `lookAt(0,0,0)`
- `zoomBy(delta): void` — clamps with `clamp` from `@/core`
- `updateFrustum(aspect): void` — recomputes L/R/T/B, calls `updateProjectionMatrix()`
- Single `wheel` listener calling `zoomBy()`
- No `OrbitControls` import anywhere

**Verify:** File compiles; no `OrbitControls` reference; `zoomBy` clamps correctly at boundaries.

---

### D3 — Create `render/SceneRoot.ts` — renderer + scene + ground
**Files:** `Three.js-boilerplate/src/render/SceneRoot.ts`  
**Spec:** App Boot to Empty Board (30×30 grey ground, lit scene), Lighting and Shadows (ground receiveShadow), Fixed-Tick Loop (render(alpha) is view-only)  
**Work:** Implement as design §5.3:
- `WebGLRenderer({ antialias: true })`, `shadowMap.enabled = true`, `shadowMap.type = PCFSoftShadowMap`
- `setPixelRatio(clamp(window.devicePixelRatio, 1, 2))` using `clamp` from `@/core`
- `SceneManager` from `@/core`; `scene.background = new THREE.Color(0x0b0d12)`
- Instantiates `CameraRig` and `Lighting`; calls `lighting.addTo(scene)`
- `buildGround()` helper: `PlaneGeometry(30, 30)` rotated `-PI/2` on X, grey `MeshStandardMaterial`, `receiveShadow = true`; registered under id `'ground'` via `SceneManager.add()`
- `render(_alpha: number)`: calls `renderer.render(scene, rig.camera)` only — no state mutation
- `applySize()`: `setSize(innerWidth, innerHeight)` + `rig.updateFrustum(aspect)`
- `window.addEventListener('resize', …)` inside constructor

Imports: `three`, `@/core` (SceneManager, clamp), `./CameraRig`, `./Lighting`.  
**Verify:** File compiles; `render()` body has no `GameState` reference.

---

## Group E — UI layer (depends on B1)

`DebugHUD` reads `GameState`; `BootErrorPanel` is pure DOM. Both depend on nothing in the render
ring.

### E1 — Create `ui/BootErrorPanel.ts` — blocking DOM error panel
**File:** `Three.js-boilerplate/src/ui/BootErrorPanel.ts`  
**Spec:** App Boot to Empty Board (boot blocked by invalid data), Data Loading (DOM error panel shown)  
**Work:** Implement `mountBootError(container: HTMLElement, err: Error): void` as design §8.2:
- Builds an absolutely-positioned `<div>` covering the viewport
- Displays title "Failed to load game data" and body `err.message`
- Appends to `container`
- No `three` import; no canvas created

**Verify:** File compiles; no `three` import; function signature matches design.

---

### E2 — Create `ui/DebugHUD.ts` — gold/lives/wave overlay
**File:** `Three.js-boilerplate/src/ui/DebugHUD.ts`  
**Spec:** Debug HUD (both scenarios — initial state + state change reflected)  
**Work:** Implement as design §8.1:
- Constructor builds an absolutely-positioned `<div>` overlay appended to `container`
- `bind(state: typeof GameState): void` — stores reference
- `refresh(): void` — sets `textContent` to `Gold ${state.gold}  Lives ${state.lives}  Wave ${state.wave}` (or similar readable format)
- May import `GameState` (presentation depends on model — allowed)
- No `three` import

**Verify:** File compiles; no `three` import; `refresh()` reads all three fields from state.

---

### E3 — Create `ui/hud.css` — minimal overlay styling
**File:** `Three.js-boilerplate/src/ui/hud.css`  
**Spec:** Debug HUD (visible without interacting with WebGL scene)  
**Work:** Add styles for:
- HUD overlay: `position: fixed`, top-left corner, contrasting text colour, pointer-events none, z-index above canvas
- Error panel: `position: fixed`, full viewport, dark background, readable error text

**Verify:** CSS is valid; HUD is positioned over canvas without blocking clicks to the scene.

---

## Group F — Entry point and HTML wiring (depends on D3, E1, E2, B3; all of Group B and D must be ready)

This is the orchestration layer. `GameScene` is the single seam that imports both rings.

### F1 — Create `scenes/GameScene.ts` — boot orchestrator
**File:** `Three.js-boilerplate/src/scenes/GameScene.ts`  
**Spec:** App Boot to Empty Board, Data Loading (all scenarios), Fixed-Tick Loop, GameState Singleton (init from data), Debug HUD (wired per-frame)  
**Work:** Implement `GameScene.boot(container: HTMLElement): Promise<void>` exactly following design §3 boot order:

1. **DATA gate** — `try { const data = await DataLoader.loadAll() } catch (e) { mountBootError(container, e); return; }`
2. **STATE** — `GameState.init({ gold: data.balance.economy.startingGold, lives: data.balance.nexus.startingIntegrity, wave: 1 })`; `new EconomySystem(data.balance.economy)`
3. **RENDER** — `const sceneRoot = new SceneRoot(container)`
4. **LOOP** — `new GameLoop({ update: (dt) => { /* Phase 1: empty tick, seam for Phase 2 */ }, render: (alpha) => { sceneRoot.render(alpha); hud.refresh(); } })` then `loop.start()`
5. **HUD** — `const hud = new DebugHUD(container); hud.bind(GameState); hud.refresh()`

Note: HUD bind and initial refresh happen before `loop.start()` so first frame already shows values.  
Imports: `@/systems/GameState`, `@/systems/EconomySystem`, `@/data/DataLoader`, `@/render/SceneRoot`, `@/ui/DebugHUD`, `@/ui/BootErrorPanel`, `@/core` (GameLoop).  
**Verify:** File compiles; `SceneRoot` and `GameLoop` construction are INSIDE the try block's success path (after `DataLoader.loadAll()` resolves); on catch only `mountBootError` and `return` execute.

---

### F2 — Create `maulstone-main.ts` — new entry point
**File:** `Three.js-boilerplate/src/maulstone-main.ts`  
**Spec:** App Boot to Empty Board (application MUST boot via Electron+Vite)  
**Work:** Minimal entry that:
- Creates or selects a `container` `HTMLElement` (e.g. `document.getElementById('app') ?? document.body`)
- Imports and calls `GameScene.boot(container)`
- Does NOT import anything from the old boilerplate path (`main.ts`, `editor/`, `input/`, `state/`, `runtime/`, etc.)

**Verify:** File compiles; zero imports from the original boilerplate demo tree.

---

### F3 — Wire `index.html` to `maulstone-main.ts`
**File:** `Three.js-boilerplate/index.html`  
**Spec:** App Boot to Empty Board (Electron+Vite opens the window)  
**Work:**
1. Read existing `index.html`.
2. Change the `<script type="module" src="...">` tag to point at `src/maulstone-main.ts`.
3. Ensure a `<div id="app">` (or equivalent container) exists in the body.
4. Import `src/ui/hud.css` via a `<link rel="stylesheet">` or a JS import in `maulstone-main.ts`.

If the build uses `vite.config.ts` `build.rollupOptions.input` instead of `index.html` directly, update that config instead (and note the change).  
**Verify:** `npm run dev` (or `electron-vite dev`) opens without console errors.

---

### F4 — Ensure `data/*.json` ship as Vite assets (public or asset dir)
**Files:** `Three.js-boilerplate/public/data/` directory (or `vite.config.ts` asset config)  
**Spec:** Data Loading (file not found → fail loud), App Boot to Empty Board (data files present and valid)  
**Work:**
- Check the existing Vite config to understand how static assets are served.
- Copy (or symlink) `balance.json`, `entities.json`, `models.json` into the public asset directory so `fetch('data/balance.json')` resolves at dev and production.
- Alternatively, add a Vite `publicDir` or `assetsInclude` entry if the files live under `src/data/` and need to be copied at build.
- Do NOT use `import balance from './balance.json'` — that would bake data at build time (D6).

**Verify:** `fetch('/data/balance.json')` returns 200 with valid JSON in the running Electron dev window.

---

## Group G — Smoke test (depends on all of F)

### G1 — Manual smoke test checklist
**Files:** none (verification only)  
**Spec:** Phase 1 "Done When" checklist (all six items)  

Run through each "Done When" item:
- [ ] `npm run dev` (or `electron-vite dev`) opens Electron to an empty lit 30×30 board, no console errors.
- [ ] Shadows visible on the ground plane from the directional light.
- [ ] `DebugHUD` shows `gold: 200 / lives: 20 / wave: 1` on first load.
- [ ] Corrupt `balance.json` (remove `startingGold`) → reload → blocking error panel shows, no canvas.
- [ ] `vitest run` is green: all economy + GameState tests pass.
- [ ] No file in `src/systems/` or `src/data/` imports `three` (confirmed by green node-env test run).

---

## Dependency graph summary

```
A1, A2, A3, A4, A5   (parallel — no deps)
         │
    B1, B2 (depend on A4)
    B3     (depends on A4)
         │
    C1, C2 (depend on B1, B2, A1; C2 is config-only)
         │
    D1, D2 (depend on A5; parallel with B, C)
    D3     (depends on D1, D2)
         │
    E1, E2 (depend on B1)
    E3     (depends on nothing — pure CSS)
         │
    F1     (depends on B1, B2, B3, D3, E1, E2)
    F2     (depends on F1)
    F3     (depends on F2)
    F4     (parallel with F1/F2 — pure asset plumbing)
         │
    G1     (depends on all of F)
```

**Critical path:** A4 → B1/B2/B3 → F1 → F2 → F3 → G1  
Render (D) and UI (E) can progress in parallel once A4/B1 are done respectively.

---

## Review Workload Forecast

| Metric | Estimate |
|---|---|
| New files (source) | 14 files |
| New files (assets/config) | 4 files (3 JSON + 1 CSS) |
| Estimated changed lines | ~620 lines (source) + ~80 lines (config/HTML/CSS) ≈ **700 total** |
| 400-line budget risk | **High** |
| Chained PRs recommended | **Yes** |
| Decision needed before apply | **Yes** |

### PR slice proposal

**PR1 — Data + Systems + Tests** (Groups A, B, C)  
Files: `data/types.ts`, `data/DataLoader.ts`, `data/balance.json`, `data/entities.json`,
`data/models.json`, `systems/GameState.ts`, `systems/EconomySystem.ts`,
`utils/grid.ts`, `tests/economy.test.ts`, `vitest.config.ts` (if edited)  
Gate: `vitest run` is green. No render code touched.  
Estimated lines: ~320

**PR2 — Render + Camera + Lighting** (Group D)  
Files: `render/Lighting.ts`, `render/CameraRig.ts`, `render/SceneRoot.ts`  
Gate: Files compile with zero TypeScript errors; shadow frustum values match spec; no
`OrbitControls` reference.  
Estimated lines: ~200

**PR3 — UI + Entry wiring + Asset plumbing** (Groups E, F)  
Files: `ui/BootErrorPanel.ts`, `ui/DebugHUD.ts`, `ui/hud.css`, `scenes/GameScene.ts`,
`src/maulstone-main.ts`, `index.html` (or `vite.config.ts`), `public/data/` copies  
Gate: full smoke test G1 passes.  
Estimated lines: ~180

> All three PRs are in a linear chain (PR2 can be reviewed while PR1 merges; PR3 requires PR1+PR2).
> If the team prefers a single `size:exception` PR, all work is coherent in one branch — but the
> 700-line estimate puts it firmly above the 400-line budget.
