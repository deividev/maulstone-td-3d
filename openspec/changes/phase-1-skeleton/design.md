# Technical Design — Maulstone TD, Phase 1 (Skeleton)

- **Change name:** `phase-1-skeleton`
- **Status:** designed
- **Artifact store:** openspec (file-based)
- **Reads:** `proposal.md` (this change)
- **Scope lock:** Phase 1 (Skeleton) ONLY. Design lives strictly inside the locked context.

> This document is the HOW at the architectural level. It names exact files, signatures, the
> boot order, and the data contracts. It does NOT enumerate implementation tasks (that is the
> `sdd-tasks` phase). It grounds every decision in the real primitives that already exist in
> `Three.js-boilerplate/src/`.

---

## 0. Build location (LOCKED) — in-place, not greenfield-root

The proposal's prose mentions a "greenfield project-root tree". The locked context **overrides**
that: we build **IN-PLACE inside `Three.js-boilerplate/`**, reusing the engine primitives by
**direct import** (no cross-repo copy, no vendoring). This avoids copy-fork drift entirely —
the primitives stay at their canonical paths and we import them via the existing `@ → ./src` alias.

The doc-02 game tree is **added under `Three.js-boilerplate/src/`** alongside the existing engine
modules. The generic boilerplate modules (`editor/`, `input/`, `serialization/`, `state/`,
`runtime/`, `maps/`, `ui/` menus, `audio/`) are **left untouched and unimported**.

### Existing primitives reused by direct import (no copy)

| Import path | Symbol | Role in Phase 1 |
|---|---|---|
| `@/core` | `GameLoop` | Drives fixed `update(dt)` + interpolated `render(alpha)` (`core/loop/game-loop.ts`) |
| `@/core` | `FixedTimestep` | Accumulator behind `GameLoop` (`core/time/fixed-timestep.ts`) — used transitively |
| `@/core` | `SceneManager` | Owns the `THREE.Scene` + id→Object3D registry (`core/scene/scene-manager.ts`) |
| `@/core` | `clamp`, `lerp` | Pure math (`core/math.ts`) — see §7, this **replaces** a new `utils/lerp.ts` |
| `@/assets` | `ResourceManager` | Present but **not exercised** in Phase 1 (no `.glb`); constructed-and-idle is acceptable, or omitted — see D7 |

`disposal.ts` is a transitive dependency of `ResourceManager` and is not imported directly by
Phase 1 game code.

**Verified signatures (read from source, do not guess):**

```ts
// @/core — game-loop.ts
new GameLoop({
  update: (fixedDeltaSeconds: number) => void,   // called 0..maxSteps times/frame
  render: (alpha: number) => void,               // called once/frame, alpha ∈ [0,1)
  stepSeconds?: number,   // default 1/60
  maxSteps?: number,      // default 5
  now?: () => number,
  requestFrame?: (cb: () => void) => number,
  cancelFrame?: (h: number) => void,
})
loop.start(): void; loop.stop(): void; loop.isRunning: boolean

// @/core — scene-manager.ts
const scenes = new SceneManager();        // creates a fresh THREE.Scene internally
scenes.scene: THREE.Scene
scenes.add<T extends THREE.Object3D>(id: string, object: T): T   // throws on dup id
scenes.remove(id), scenes.get(id), scenes.clear()

// @/core — math.ts
clamp(value, min, max): number
lerp(a, b, t): number
```

---

## 1. Architecture approach

**Pattern: layered simulation core with render-as-leaf, wired by a scene orchestrator.**

Three concentric rings, dependency arrows point **inward only**:

```
              ┌──────────────────────────────────────────────┐
              │  scenes/  (orchestration — the ONLY wirer)    │
              │   GameScene.ts                                │
              └───────────────┬───────────────┬──────────────┘
                              │               │
                  imports     │               │   imports
                              ▼               ▼
        ┌──────────────────────────┐   ┌──────────────────────────────┐
        │  SIMULATION CORE (pure)  │   │   VIEW LAYER (Three.js)       │
        │  systems/  data/  utils* │   │   render/   ui/               │
        │  - GameState             │   │   - SceneRoot                 │
        │  - EconomySystem         │   │   - CameraRig                 │
        │  - DataLoader / types    │   │   - Lighting                  │
        │  NO `three`, NO render    │   │   - DebugHUD (DOM)            │
        └──────────────────────────┘   └──────────────────────────────┘
                 ▲ runs under node               ▲ needs WebGL/DOM
```

**Boundary enforcement is a build-time guarantee, not a convention** (LOCKED):
- `vitest.config.ts` sets `environment: 'node'` and keeps the `@ → ./src` alias.
- Any file under `systems/` (or `data/`, `utils/`) that imports `three` or anything under
  `src/render/` will pull WebGL/DOM globals into the Node test environment and **break the suite**.
- Therefore "logic must not import render" is enforced the first time `economy.test.ts` runs.
- `scenes/GameScene.ts` is the **single seam** allowed to import from BOTH rings — it is the
  orchestrator, never unit-tested in Node (it touches the renderer).

`render/` and `ui/` MAY read from the simulation core (e.g. `DebugHUD` reads `GameState`), but
the core never reaches outward. This is the standard ports-inward arrangement: presentation
depends on the model; the model knows nothing of presentation.

---

## 2. Module / file layout (exact paths under `Three.js-boilerplate/src/`)

New files (everything below is NEW; engine primitives above are imported, not added):

```
Three.js-boilerplate/src/
  scenes/
    GameScene.ts          # boot orchestrator — the ONLY file that wires both rings
  systems/
    GameState.ts          # singleton: gold, lives, wave (+ mutators). NO three.
    EconomySystem.ts      # pure economy math reading the economy config. NO three.
  data/
    types.ts              # BalanceData, EntitiesData, ModelsData interfaces + guards
    DataLoader.ts         # loadAll(): validates 3 JSON, throws DataValidationError. NO three.
    balance.json          # { economy {...}, nexus {...} }
    entities.json         # minimal valid stub
    models.json           # minimal valid stub
  render/
    SceneRoot.ts          # owns WebGLRenderer + SceneManager + CameraRig + Lighting + ground
    CameraRig.ts          # constrained ORTHO stub, zoom-only (replaces OrbitControls)
    Lighting.ts           # hemisphere + directional sun + PCFSoft shadow frustum
  ui/
    DebugHUD.ts           # DOM overlay reading GameState (gold/lives/wave)
    BootErrorPanel.ts     # blocking DOM panel for fail-loud data errors (D1)
    hud.css               # minimal styling for HUD + error panel
  utils/
    grid.ts               # gridToWorld / worldToGrid (1 unit/tile)
  entities/               # (created empty — Phase 2+, no files yet)
  maulstone-main.ts       # NEW entry point for the TD build (does NOT touch existing main.ts)
tests/  (or Three.js-boilerplate/tests/ — match existing test root)
  economy.test.ts         # FIRST game test: economy math under node
```

**Entry point (D8):** existing `src/main.ts` is the boilerplate's Phase-6 bootstrap (menus,
input, Steam, OrbitControls). We do **not** edit it. Phase 1 ships a **separate entry**
`src/maulstone-main.ts` and points `index.html`'s module script at it. This keeps the boilerplate
demo intact and our boot path clean. (If the build config already hardcodes `main.ts`, the Vite
`build.rollupOptions.input` / the `<script>` tag is repointed — a config edit, not a logic edit.)

---

## 3. Boot sequence (the wiring) — `scenes/GameScene.ts`

This is the load-bearing flow. Order matters; fail-loud short-circuits **before** any frame.

```
GameScene.boot(container: HTMLElement): Promise<void>
  │
  ├─1 DATA (fail-loud gate) ─────────────────────────────────────────────
  │     const data = await DataLoader.loadAll();   // fetch + validate 3 JSON
  │     // On DataValidationError: caught HERE (try/catch), render BootErrorPanel,
  │     //   RETURN. Renderer/loop NEVER constructed. No half-init board. (D1)
  │
  ├─2 STATE ─────────────────────────────────────────────────────────────
  │     GameState.init({
  │       gold: data.balance.economy.startingGold,        // 200
  │       lives: data.balance.nexus.startingIntegrity,    // 20
  │       wave: 0,
  │     });
  │     const economy = new EconomySystem(data.balance.economy);
  │
  ├─3 RENDER (build scene graph) ─────────────────────────────────────────
  │     const sceneRoot = new SceneRoot(container);
  │       // internally: new WebGLRenderer, SceneManager, CameraRig (ortho),
  │       //   Lighting (hemisphere + sun + shadow frustum), 30×30 ground (receiveShadow)
  │       // configures renderer.shadowMap (enabled + PCFSoftShadowMap)
  │
  ├─4 LOOP ──────────────────────────────────────────────────────────────
  │     const loop = new GameLoop({
  │       update: (dt) => { /* Phase 1: tick exists; no entities yet (see §6) */ },
  │       render: (alpha) => sceneRoot.render(alpha),
  │     });
  │     loop.start();   // first frame happens ONLY after data validated + scene built
  │
  └─5 HUD ───────────────────────────────────────────────────────────────
        const hud = new DebugHUD(container);
        hud.bind(GameState);   // reads gold/lives/wave; refresh per render or on change
```

**Short-circuit guarantee:** the `try { await DataLoader.loadAll() } catch (e)` wraps step 1
only. On failure we mount `BootErrorPanel` and `return` — steps 3–5 never run, so there is
**no `WebGLRenderer`, no `loop.start()`, no frame** on bad data. This holds identically in dev
and packaged Electron because it does not depend on Vite's dev overlay. (D1 LOCKED)

**Resize:** `SceneRoot` registers its own `window.addEventListener('resize', …)` to update the
renderer size + the ortho frustum aspect (see §5). The orchestrator does not manage resize.

---

## 4. Data layer

### 4.1 `data/types.ts` — the contract

```ts
export interface EconomyConfig {
  startingGold: number;       // 200
  waveBonusBase: number;      // 25
  waveBonusPerWave: number;   // 5
  interestRate: number;       // 0.03
  interestCap: number;        // 50
  sellRefundRate: number;     // 0.70
}

export interface NexusConfig {
  startingIntegrity: number;  // 20  (= starting lives)
}

export interface BalanceData {
  economy: EconomyConfig;
  nexus: NexusConfig;
}

// Phase-1 stubs: valid, minimal, no gameplay content. Shapes are forward-compatible.
export interface EntitiesData {
  version: number;
  enemies: unknown[];   // [] in Phase 1; typed in Phase 2/3
}

export interface ModelsData {
  version: number;
  models: Record<string, unknown>;   // {} in Phase 1; glTF binding shape lands Phase 6
}

export interface GameData {
  balance: BalanceData;
  entities: EntitiesData;
  models: ModelsData;
}
```

> Key placement resolves the proposal's open question #1: `startingGold` + all economy formulas
> live under `economy`; `startingIntegrity` (lives = 20) lives under `nexus`. This keeps
> `EconomySystem` (and its test) scoped to the `economy` block only. (LOCKED in context.)

### 4.2 `DataValidationError` — ported from `MapValidationError`

`MapValidationError` (read from `serialization/map-schema.ts`) is a typed `Error` subclass that
sets `this.name`, paired with hand-written guards: `isRecord(value)` narrows `unknown` to
`Record<string, unknown>`, and each field is checked with a **descriptive per-field message**
(`"Object \"id\" color must be a number"`). We replicate that exact pattern — **no schema
library**, consistent with the boilerplate.

```ts
// data/DataLoader.ts
export class DataValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataValidationError';
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {   // ported verbatim
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function num(rec: Record<string, unknown>, key: string, file: string): number {
  const v = rec[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new DataValidationError(`${file}: "${key}" must be a finite number`);
  }
  return v;
}
```

### 4.3 `DataLoader.loadAll()` — fail-loud, pure (no three, no DOM)

```ts
export class DataLoader {
  /** Fetches + validates the three data files. Throws DataValidationError on any
   *  schema violation. Caller (GameScene) decides presentation — loader only throws. */
  static async loadAll(): Promise<GameData> {
    const balance  = validateBalance(await readJson('data/balance.json'),  'balance.json');
    const entities = validateEntities(await readJson('data/entities.json'), 'entities.json');
    const models   = validateModels(await readJson('data/models.json'),     'models.json');
    return { balance, entities, models };
  }
}

// readJson: parse, throwing DataValidationError('<file> is not valid JSON') on parse failure —
// mirrors deserializeMap's JSON.parse try/catch.
```

`validateBalance` walks `economy` (six finite numbers via `num(...)`) and `nexus.startingIntegrity`,
returning a typed `BalanceData`. `validateEntities`/`validateModels` assert the stub shapes
(`version: number`, `enemies` is an array, `models` is a record). Each builds the typed object
field-by-field — it never trusts the raw input shape, exactly like `validateObject`.

**Loading mechanism (D6):** JSON is loaded at runtime via `fetch('data/*.json')` (relative to the
bundled assets) so the files are real assets, swappable without rebuild — honoring doc-02's
"no hardcoded balance numbers". Importing JSON via Vite `import` is rejected because it would
inline + bake the data at build time and bypass the runtime fail-loud path we explicitly want.
The three JSON files are copied to the build output (Vite `public/data/` or a `data` asset dir).

### 4.4 `balance.json` (the shipped values)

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

`entities.json`: `{ "version": 1, "enemies": [] }` — `models.json`: `{ "version": 1, "models": {} }`.

---

## 5. View layer (`render/`)

### 5.1 `CameraRig.ts` — constrained ORTHO stub (replaces OrbitControls)

The boilerplate `main.ts` builds a `PerspectiveCamera` + `OrbitControls` (rotate on RMB, dolly on
MMB, damping). Phase 1 **replaces that entirely** — no `OrbitControls` import at all.

```ts
export class CameraRig {
  readonly camera: THREE.OrthographicCamera;
  private zoom = DEFAULT_ZOOM;   // ortho "view height" in world units

  constructor(aspect: number) {
    // Ortho frustum derived from a single zoom scalar + aspect (board ~30 units):
    //   halfH = zoom / 2; halfW = halfH * aspect
    this.camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 200);
    this.applyTilt();   // ~55° downward, aimed at board origin
  }

  /** ~55° tilt: position the camera up+back, lookAt origin. XZ board, Y up. */
  private applyTilt(): void {
    const dist = 60;
    const tilt = THREE.MathUtils.degToRad(55);
    this.camera.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(0, 0, 0);
  }

  /** Zoom-only control: clamp the ortho view height between readable min/max. */
  zoomBy(delta: number): void {
    this.zoom = clamp(this.zoom + delta, ZOOM_MIN, ZOOM_MAX);   // @/core clamp
    this.updateFrustum(this.aspect);
  }

  /** Recompute L/R/T/B from zoom + aspect; call on zoom and on resize. */
  updateFrustum(aspect: number): void { /* set left/right/top/bottom, updateProjectionMatrix */ }
}
```

- **Input:** a single `wheel` listener calls `zoomBy()`. **No pan, no orbit, no yaw.**
- `ZOOM_MIN`/`ZOOM_MAX` chosen so the full 30×30 board is always readable (e.g. view height
  20–48 units). `DEFAULT_ZOOM` ≈ 38 (whole board + margin visible).
- The ortho-vs-perspective LOCK and pan/yaw clamps are **deferred to Phase 2** (D2 LOCKED).
  `CameraRig` deliberately exposes only `zoomBy` so no orbit affordance can leak in.

### 5.2 `Lighting.ts` — hemisphere + sun + shadow frustum (D3 LOCKED)

```ts
export class Lighting {
  readonly hemisphere: THREE.HemisphereLight;   // sky/ground ambient for flat low-poly read
  readonly sun: THREE.DirectionalLight;

  constructor() {
    this.hemisphere = new THREE.HemisphereLight(SKY, GROUND, 0.9);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.sun.position.set(20, 30, 20);
    this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = true;

    const c = this.sun.shadow.camera;          // OrthographicCamera (shadow)
    c.left = -18; c.right = 18; c.top = 18; c.bottom = -18;   // board half 15 + 3 margin
    c.near = 1;   c.far = 60;                                  // covers diagonal throw
    this.sun.shadow.mapSize.set(2048, 2048);                  // ~57 texels/unit over 36×36
    this.sun.shadow.bias = -0.0005;                           // acne/peter-pan guard
  }

  addTo(scene: THREE.Scene): void {
    scene.add(this.hemisphere, this.sun, this.sun.target);
  }
}
```

Renderer side (in `SceneRoot`): `renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;`. Frustum numbers track `boardHalf + margin`;
if board size changes later, recompute from `grid` constants (§7), not magic numbers.

### 5.3 `SceneRoot.ts` — owns the renderer, exposes `render(alpha)`

```ts
export class SceneRoot {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scenes: SceneManager;        // @/core
  private readonly rig: CameraRig;
  private readonly lighting: Lighting;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(clamp(window.devicePixelRatio, 1, 2));   // @/core clamp
    container.appendChild(this.renderer.domElement);

    this.scenes = new SceneManager();
    this.scenes.scene.background = new THREE.Color(0x0b0d12);

    this.rig = new CameraRig(window.innerWidth / window.innerHeight);
    this.lighting = new Lighting();
    this.lighting.addTo(this.scenes.scene);

    this.scenes.add('ground', buildGround());   // 30×30 PlaneGeometry, receiveShadow=true
    this.applySize();
    window.addEventListener('resize', () => this.applySize());
  }

  /** Called once per frame by GameLoop with interpolation alpha (Phase 1: unused). */
  render(_alpha: number): void {
    this.renderer.render(this.scenes.scene, this.rig.camera);
  }

  private applySize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.rig.updateFrustum(window.innerWidth / window.innerHeight);
  }
}
```

`buildGround()`: a 30×30 `PlaneGeometry` rotated `-90°` about X to lie on XZ, grey
`MeshStandardMaterial`, `receiveShadow = true`, registered under id `'ground'` via `SceneManager`
(uses the existing id-registry so Phase 2 can `remove('ground')` when real maps build the board).

---

## 6. Render/logic interpolation in Phase 1

`GameLoop` already does the right thing (verified in source): it runs `update(stepSeconds)`
zero-or-more times per frame, then `render(alpha)` once with `alpha ∈ [0,1)` = leftover/stepSeconds.

**Phase 1 has no moving entities**, so:
- `update(dt)` body is effectively empty (the fixed tick *exists* and `GameState` is live, but
  nothing advances each step yet). The seam is plumbed for Phase 2 — do not delete it.
- `render(alpha)` ignores `alpha` (`SceneRoot.render(_alpha)`). There is no previous→current
  transform to interpolate because nothing moves. The parameter stays in the signature so Phase 2
  can lerp meshes (`lerp(prev, curr, alpha)` from `@/core`) with **zero call-site change**.

This is the minimal-interpolation stance: correct seam, no premature interpolation machinery.

---

## 7. Systems & utils

### 7.1 `systems/GameState.ts` — singleton, plain TS, NO three

```ts
interface GameStateInit { gold: number; lives: number; wave: number; }

class GameStateImpl {
  gold = 0; lives = 0; wave = 0;

  init(values: GameStateInit): void { Object.assign(this, values); }

  addGold(amount: number): void { this.gold += amount; }
  spendGold(amount: number): boolean {            // returns false if insufficient
    if (amount > this.gold) return false;
    this.gold -= amount; return true;
  }
  loseLife(amount = 1): void { this.lives = Math.max(0, this.lives - amount); }
  nextWave(): void { this.wave += 1; }
}

export const GameState = new GameStateImpl();   // module-singleton (doc-02: singleton, no store lib)
```

Singleton via module instance (the simplest correct singleton in ESM — one module, one instance).
No Three.js import, so it is fully node-testable and the `DebugHUD` can read it directly.

### 7.2 `systems/EconomySystem.ts` — pure economy math, NO three (first test target)

Constructed with the `economy` block; every method is a pure function of `(config, args)`.

```ts
export class EconomySystem {
  constructor(private readonly cfg: EconomyConfig) {}

  /** Wave completion bonus: base + perWave * wave  →  25 + (wave * 5). */
  waveCompletionBonus(wave: number): number {
    return this.cfg.waveBonusBase + this.cfg.waveBonusPerWave * wave;
  }

  /** Interest: min(floor(gold * rate), cap)  →  min(floor(gold * 0.03), 50). */
  interest(gold: number): number {
    return Math.min(Math.floor(gold * this.cfg.interestRate), this.cfg.interestCap);
  }

  /** Sell refund: floor(invested * rate)  →  floor(invested * 0.70). */
  sellRefund(invested: number): number {
    return Math.floor(invested * this.cfg.sellRefundRate);
  }
}
```

All three read config — no hardcoded constants (doc-02 Forbidden #5). No DOM, no three → runs
under `environment: 'node'`.

### 7.3 `utils/grid.ts` — board scale single source of truth

```ts
export const TILE_SIZE = 1;          // 1 world unit / tile (doc-02 conventions)
export const BOARD_TILES = 30;       // 30×30 board (doc-05)
export const BOARD_HALF = (BOARD_TILES * TILE_SIZE) / 2;   // 15 — shadow frustum references this

/** Grid (col,row) → world (x,z) on the XZ plane, board centered at origin. Y handled by caller. */
export function gridToWorld(col: number, row: number): { x: number; z: number } {
  return { x: (col + 0.5) * TILE_SIZE - BOARD_HALF, z: (row + 0.5) * TILE_SIZE - BOARD_HALF };
}

/** World (x,z) → grid (col,row), inverse of gridToWorld (floor to tile). */
export function worldToGrid(x: number, z: number): { col: number; row: number } {
  return { col: Math.floor((x + BOARD_HALF) / TILE_SIZE), row: Math.floor((z + BOARD_HALF) / TILE_SIZE) };
}
```

Pure, node-testable. `BOARD_HALF` is the single constant the shadow frustum margin (`±18 = 15+3`)
and the ground plane size derive from — no duplicated `15`/`30` literals.

**`utils/lerp.ts` is NOT created (D5).** doc-02/the proposal list a `utils/lerp.ts`, but `lerp`
and `clamp` **already exist** in `core/math.ts` and are exported from `@/core`. Creating a second
`lerp` would be duplication and a drift risk. Phase 1 imports `lerp`/`clamp` from `@/core`. If a
later phase wants TD-specific easing it can add `utils/ease.ts`, but the primitive `lerp` has one
home.

---

## 8. UI layer

### 8.1 `ui/DebugHUD.ts` — DOM overlay reading `GameState`

```ts
export class DebugHUD {
  constructor(container: HTMLElement) { /* build absolutely-positioned <div> overlay */ }
  /** Reads GameState and writes gold/lives/wave into the DOM. */
  bind(state: typeof GameState): void { /* store ref */ }
  refresh(): void { /* el.textContent = `Gold ${state.gold}  Lives ${state.lives}  Wave ${state.wave}` */ }
}
```

Phase 1 refresh policy: cheapest correct option is to call `hud.refresh()` from the loop's
`render` (or a throttled tick). Since values are static in Phase 1, a single post-init `refresh()`
suffices; we wire a per-frame `refresh()` so Phase 2 mutations show automatically. `DebugHUD` may
import `GameState` (presentation depends on model) but must NOT import three.

### 8.2 `ui/BootErrorPanel.ts` — fail-loud presentation (D1)

```ts
export function mountBootError(container: HTMLElement, err: Error): void {
  // Plain DOM panel: title "Failed to load game data", body = err.message
  // (which already carries file + field, e.g. "balance.json: \"startingGold\" must be a finite number").
  // No canvas, no renderer behind it.
}
```

Called only from `GameScene.boot`'s catch. Works identically in dev and packaged Electron because
it is pure DOM, independent of Vite's dev overlay.

---

## 9. Test strategy

- **File:** `tests/economy.test.ts` (sibling of the existing primitive tests — match the repo's
  current test root so `vitest` discovers it with no config change).
- **Environment:** inherits `environment: 'node'` from `vitest.config.ts` — this is what *proves*
  `EconomySystem`/`GameState`/`data`/`utils` carry no `three`/render import (an accidental import
  fails the run).
- **Asserts** (from the locked economy contract), building `EconomySystem` from the real
  `economy` block values:
  - `waveCompletionBonus(0) === 25`, `(1) === 30`, `(10) === 75`.
  - `interest(0) === 0`, `interest(200) === 6` (`floor(200*0.03)`), `interest(2000) === 50` (cap).
  - `sellRefund(100) === 70`, `sellRefund(0) === 0`, `sellRefund(33) === 23` (`floor(33*0.70)`).
- A light `GameState` assertion may live here too (init → spendGold insufficient returns false,
  loseLife floors at 0) to lock the singleton contract early, but the **primary** target is
  economy math per the Phase-1 "Done when".
- The vendored/existing primitive tests (`game-loop`, `fixed-timestep`, `scene-manager`,
  `resource-manager`) stay where they are and give the green baseline on day one (no copy).

---

## 10. Decision log (ADR-style)

**D0 — Build in-place inside `Three.js-boilerplate/`, import primitives directly (LOCKED).**
*Decision:* add the doc-02 game tree under the boilerplate's `src/` and import `GameLoop`,
`SceneManager`, `clamp`/`lerp`, etc. via `@/core` / `@/assets`. *Rationale:* zero copy-fork drift;
primitives stay canonical and already-tested; the `@ → ./src` alias + node Vitest config are reused
verbatim, so the logic/render boundary is enforced from the first test. *Rejected:* greenfield root
tree with vendored copies (the proposal's prose) — introduces drift between two `src/` trees and
duplicates config for no Phase-1 benefit.

**D1 — Fail-loud: throw before first render, surface as blocking DOM panel (LOCKED).**
*Decision:* `GameScene.boot` `await`s `DataLoader.loadAll()` inside a try/catch *before*
constructing the renderer/loop; on `DataValidationError` it mounts `BootErrorPanel` and returns.
*Rationale:* a rejected promise alone fails silently in packaged Electron (no Vite overlay); an
explicit DOM panel works identically dev vs packaged and keeps `DataLoader` pure (it only throws).
*Rejected:* relying on Vite's dev overlay (gone in production); rendering a half-init board then
toasting (a frame of inconsistent state).

**D2 — Camera: constrained ortho stub, zoom-only, lock deferred to Phase 2 (LOCKED).**
*Decision:* `OrthographicCamera` at ~55° tilt, clamped zoom-only, no pan/orbit/yaw; `CameraRig`
exposes only `zoomBy`. *Rationale:* readable RTS view of an empty board without committing the
ortho-vs-perspective decision, which the roadmap reserves for Phase 2. *Rejected:* reusing the
boilerplate `OrbitControls` (free orbit is explicitly forbidden); deciding the lens now
(out of scope, would be re-litigated).

**D3 — Shadow frustum tuned to the 30×30 board (LOCKED).** Ortho shadow camera ±18, near 1, far 60,
sun at (20,30,20)→origin, mapSize 2048², bias −0.0005, `PCFSoftShadowMap`, ground `receiveShadow`.
*Rationale:* tight 36×36 frustum (board 30 + 3 margin/side) gives ~57 texels/unit — crisp 1-unit
tiles without a huge map; bias guards acne on the flat plane. *Rejected:* a loose default frustum
(blurry shadows or wasted texels); `BasicShadowMap` (hard, aliased edges, wrong for low-poly read).

**D4 — Port `MapValidationError` pattern, no schema library (LOCKED-aligned).**
*Decision:* `DataValidationError extends Error` + hand-written `isRecord` guards + per-field
messages, mirroring `serialization/map-schema.ts`. *Rationale:* matches the codebase's existing
validation idiom, zero new deps, messages carry file+field for the boot panel. *Rejected:* zod/ajv
(new dependency surface for three tiny files; inconsistent with the repo).

**D5 — Reuse `lerp`/`clamp` from `@/core`; do NOT create `utils/lerp.ts`.**
*Decision:* import math primitives from `@/core/math`. *Rationale:* they already exist and are
tested; a duplicate `lerp` is pure drift risk. *Rejected:* the literal doc-02 `utils/lerp.ts`
(would duplicate an existing, tested primitive). Documented so the divergence from doc-02 is
intentional, not an oversight.

**D6 — Load JSON at runtime via `fetch`, not Vite JSON import.**
*Decision:* `DataLoader` `fetch('data/*.json')`; files shipped as build assets. *Rationale:*
keeps data swappable without rebuild (doc-02: no hardcoded balance) and routes through the
fail-loud path we want. *Rejected:* `import data from './balance.json'` (bakes values at build,
bypasses runtime validation, couples data changes to rebuilds).

**D7 — `ResourceManager` present but idle in Phase 1.**
*Decision:* do not exercise `ResourceManager` (no `.glb` in Phase 1, grey-box only). Construct it
only if the boot path benefits; otherwise omit until Phase 2 needs model preload. *Rationale:* it
needs an injected `ModelLoader`/GLTF bridge that has no Phase-1 work to do. *Rejected:* forcing a
no-op preload (ceremony with no payoff).

**D8 — Separate entry `maulstone-main.ts`; leave `main.ts` untouched.**
*Decision:* new entry module; repoint `index.html`/Vite input to it (config-only change).
*Rationale:* the boilerplate `main.ts` wires menus/input/Steam/OrbitControls we explicitly
exclude; editing it would entangle Phase 1 with discarded modules. *Rejected:* gutting `main.ts`
in place (touches code we want left pristine and unimported).

**D9 — Electron preload exposes nothing game-relevant in Phase 1** (resolves open question #2).
*Decision:* keep the existing/minimal preload; do NOT pre-stub a save IPC bridge. *Rationale:*
SaveSystem is out of scope; an unused IPC surface is dead code. *Rejected:* pre-stubbing the
`saveGame/loadGame` bridge now (premature, untested surface).

---

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| A `systems/`/`data/`/`utils/` file accidentally imports `three` or `render/`, recoupling logic to view. | `vitest environment: 'node'` breaks on the offending import — caught the first time `economy.test.ts` runs. The boundary is a build-time guarantee, not a hope. (Add an ESLint import-boundary rule in a later phase as defense-in-depth.) |
| Shadow acne / peter-panning on the flat ground at this frustum size. | D3 numbers: bias −0.0005, `PCFSoftShadowMap`, 2048² over a tight 36×36 frustum. Tune visually at boot; all numbers derive from `BOARD_HALF` so they track board size. |
| Silent data failure in packaged Electron (no dev overlay). | D1: throw-before-render + `BootErrorPanel` (pure DOM); renderer/loop never start on invalid data; identical dev vs packaged. |
| Two `src/` trees / "where do I build" confusion. | D0: build IN-PLACE under `Three.js-boilerplate/src/`; primitives imported, never copied. Single build target via the new `maulstone-main.ts` entry (D8). |
| Camera bikeshed (ortho vs perspective re-litigated in Phase 1). | D2 LOCKED: ship the ortho stub; the lens lock is Phase 2. `CameraRig` exposes only `zoomBy`, so no orbit affordance can creep in. |
| `models.json` later coupled to real `.glb` paths. | Phase-1 stub is a minimal valid shape; `types.ts` is the contract. Art swap is data-only in Phase 6 (`models.json`), no system change. |
| JSON not copied to build output → `fetch` 404 at boot. | Ship `data/*.json` as Vite assets (`public/data/` or asset dir); the 404 surfaces through the same fail-loud panel (D1), so it is loud, not silent. |
| `DebugHUD` reading a stale `GameState` once Phase 2 mutates it. | Wire `hud.refresh()` into the loop's `render` now (cheap; values static in Phase 1), so Phase-2 mutations display with no rewiring. |

---

## 12. Done-when (design-level acceptance, no tasks)

The design is satisfied when an implementation can:
1. Boot via `maulstone-main.ts` → `GameScene.boot(container)` to an empty, lit 30×30 board with
   the constrained ortho rig and visible PCFSoft shadows on the ground.
2. Initialize `GameState` (gold 200 / lives 20 / wave 0) from validated `balance.json` and show it
   in `DebugHUD`.
3. Load+validate `balance.json` / `entities.json` / `models.json` at boot; on any schema error,
   render `BootErrorPanel` and never start the renderer/loop (fail-loud).
4. Run `vitest` (node env) green, including `economy.test.ts` asserting the economy contract — which
   simultaneously proves the logic/render boundary holds.

> No tasks are defined here. `sdd-tasks` will decompose this into ordered, checkable steps.
