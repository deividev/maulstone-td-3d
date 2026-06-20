# Proposal — Maulstone TD, Phase 1 (Skeleton)

- **Change name:** `phase-1-skeleton`
- **Status:** proposed
- **Artifact store:** openspec (file-based)
- **Delivery strategy:** ask-on-risk · **Execution mode:** interactive
- **Scope lock:** Phase 1 (Skeleton) ONLY. All later phases out of scope.

---

## why

The 3D branch of Maulstone TD is a fresh re-target of the game to Three.js low-poly
(per `docs-3d/08_ROADMAP.md`): nothing is implemented yet. We need to start that
branch CORRECTLY rather than accreting on top of the generic `Three.js-boilerplate/`
template. Phase 1 exists to produce the **first runnable 3D build** and, more
importantly, to lay down the load-bearing architecture every later phase depends on:

- The mandated `docs-3d/02` folder structure (scenes / systems / render / entities / ui / data / utils).
- A **fixed logic tick (60/s) decoupled from render**, reusing the already-tested engine primitives.
- A **logic/render separation** that is enforced, not aspirational — systems must run headless under Vitest (`environment: 'node'`), so they cannot import Three.js.
- **Fail-loud data loading**: balance/entities/models JSON validated at boot, following the existing `MapValidationError` throw-and-catch pattern.

If we get this skeleton right, Phases 2–6 are additive. If we get it wrong (e.g. systems
coupled to the renderer, or unvalidated data), every later phase pays interest. This is the
foundation pour — it has to be square before anything is built on it.

**Success looks like (Phase 1 "Done when"):** the app boots in Electron+Vite to an
empty, lit board with the constrained camera rig and shadows; the debug DOM HUD shows
gold / lives / wave from the `GameState` singleton; the three data files load and validate
at boot (fail loud on schema error); `vitest` is green with a first economy-math test.

---

## what_changes

**Greenfield `src/` tree (doc-02 layout), built fresh in the project root** (`maulstone-td-3d/`),
reusing four boilerplate primitives as internal dependencies (see `approach`). New work:

- **Project scaffold** — `package.json` / `vite.config.ts` / `vitest.config.ts` / `tsconfig*`
  / Electron main, adapted from the boilerplate (keep the `@ → ./src` alias and
  `environment: 'node'` Vitest config verbatim — they already enforce headless systems).
- **Engine primitives reused (copied/imported as-is, NOT rewritten):**
  - `core/loop/game-loop.ts` (`GameLoop`)
  - `core/time/fixed-timestep.ts` (`FixedTimestep`)
  - `core/scene/scene-manager.ts` (`SceneManager`)
  - `assets/resource-manager.ts` (`ResourceManager`) + its `disposal.ts` dependency.
- **`src/render/` (Three.js view layer ONLY):**
  - `CameraRig` — **constrained camera stub** replacing OrbitControls: orthographic,
    ~55° tilt, **zoom-only** (clamped ortho-zoom), no pan, no free orbit. (See decision D2.)
  - `Lighting` — `HemisphereLight` (sky/ground) + one directional "sun" with
    `castShadow`, `PCFSoftShadowMap`, and a **tight shadow frustum on the 30×30 board** (D3).
  - `SceneRoot` — owns the `WebGLRenderer`, the `THREE.Scene` (via `SceneManager`),
    camera rig and lighting; exposes a single `render(alpha)` for the loop.
  - A grey ground plane (30×30 units, shadow receiver) so shadows are visible.
- **`src/systems/`:**
  - `GameState` — singleton, plain TS: `gold`, `lives`, `wave`. No Three imports.
  - `EconomySystem` — reads the `economy` block from `balance.json`; pure functions
    for wave bonus / interest / sell refund (the first test target).
  - The fixed-tick wiring that advances logic via `GameLoop`'s `update(dt)` callback,
    `render(alpha)` doing only view work.
- **`src/data/`:**
  - `types.ts` — TS interfaces for the three data shapes.
  - `DataLoader.ts` — loads + **validates** `balance.json`, `entities.json`, `models.json`
    at boot, throwing `DataValidationError` (mirroring `MapValidationError`) on any
    schema violation. Fails loud (D1).
  - `balance.json` (with the `economy` block), `entities.json`, `models.json`
    (minimal, valid stubs — enough to validate, no gameplay content yet).
- **`src/ui/`:**
  - `DebugHUD` — DOM overlay reading `GameState`, showing gold / lives / wave.
- **`src/utils/`:** `grid.ts` (`gridToWorld`/`worldToGrid`, 1 unit/tile) — minimal, since
  shadow frustum and board sizing reference it. (Full grid usage is Phase 2.)
- **`src/scenes/`:** a single `GameScene` (or `BootScene`) orchestrator that wires
  DataLoader → GameState → SceneRoot → DebugHUD → GameLoop. No menu scenes.
- **`tests/`:** `economy.test.ts` — first test, economy math (see contract below).

---

## out_of_scope

Explicitly NOT in Phase 1 (all deferred to later roadmap phases):

- **Towers** (placement, ghost mesh, range rings, upgrades, sell flow) — Phase 3+.
- **Enemies** (entities, pools, `InstancedMesh` swarms, HP bars, movement/pathing) — Phase 2/3.
- **Waves** (`WaveSystem`, 30 waves, elites/bosses, two-spawn split, prep timer) — Phase 3/4.
- **Picking / raycasting** (`Picker`, cursor→tile, tile highlight) — Phase 2.
- **Real maps** (`maps/*.json`, board build from JSON, blockers, props) — Phase 2.
- **Class system** (classes.json, class select, spells, spell bar/previews) — Phase 4.
- **Nexus entity / damage states**, targeting, status effects, save system, meta-progression — later.
- **Real art** (`.glb` models, VFX, audio, particles) — Phase 6. Phase 1 is grey-box only.
- **Camera model LOCK** (ortho vs perspective, pan/yaw clamps) — explicitly **Phase 2** (D2).
- **Discarded boilerplate modules** (not part of Phase 1): `EditorController`/selection/serialize,
  full Settings UI + store, `MainMenu`/`OptionsMenu`/`PauseMenu`, `BindingsManager`/Gamepad/input
  remapping, Steam (`steamworks.js`/`steam-service`), `map-schema`/`map-factory` serialization.
  These are left untouched in `Three.js-boilerplate/` and are NOT imported.

---

## approach

**Greenfield over doc-02, with engine primitives reused as internal dependencies.**

1. **Build the doc-02 tree fresh** in the project root and copy in ONLY the four engine
   primitives (`GameLoop`, `FixedTimestep`, `SceneManager`, `ResourceManager` + `disposal`).
   These are deliberately context-free and already unit-tested: `GameLoop`/`FixedTimestep`
   are pure (injectable `now`/`requestFrame`), `SceneManager` works without a WebGL context,
   `ResourceManager` takes an injected loader. They are the only template code that earns its
   keep in Phase 1. Everything else in the boilerplate is ignored.

2. **Layer the game on top, render-as-leaf.** Dependency direction is one-way:
   `scenes → systems → (pure)` and `scenes → render → three`. `systems/` and `data/` are the
   simulation core and **must NOT import from `src/render/` or `three`**. This is not a
   convention we hope holds — it is **enforced by the test runner**: `vitest.config.ts` uses
   `environment: 'node'`, so any system that imports Three.js (which needs WebGL/DOM globals)
   breaks the suite. Logic/render separation is therefore a build-time guarantee from day one.

3. **Fixed tick decoupled from render.** `GameScene` constructs a `GameLoop` whose
   `update(fixedDeltaSeconds)` advances simulation (Phase 1: trivial — just the tick exists and
   `GameState` is live) and whose `render(alpha)` calls `SceneRoot.render(alpha)`. Phase 1 has no
   moving entities, so interpolation `alpha` is plumbed but unused; the seam is in place for Phase 2.

4. **Fail-loud data at boot.** `DataLoader` validates each JSON against `types.ts` and throws
   `DataValidationError extends Error` — a direct port of the `MapValidationError` pattern
   (typed error class, descriptive per-field messages, `isRecord` guards). Boot does not proceed
   to first render if data is invalid.

5. **Constrained camera stub, lock deferred.** `CameraRig` ships an orthographic camera at ~55°
   tilt with clamped zoom-only and no orbit/pan. The ortho-vs-perspective decision and full
   pan/yaw clamps are **explicitly deferred to Phase 2** per the roadmap — Phase 1 only needs a
   readable, stable, non-interactive-orbit view of an empty board.

### Resolved decisions

**D1 — DataLoader fail-loud behavior in Electron.**
**Recommendation: throw before the first render (a rejected boot promise), surfaced as a
blocking in-window error panel.** Boot is `async`: `await DataLoader.loadAll()` runs *before*
`SceneRoot` mounts/renders. On a `DataValidationError`, catch at the scene/boot entry and render
a plain DOM error panel (file + field + message) into the existing canvas container — do NOT show
a half-initialized board. Rationale: a rejected promise alone fails silently in production
Electron (no dev overlay); Vite's dev overlay only exists in `dev`. A throw-before-render +
explicit DOM panel works identically in dev and packaged builds, keeps the failure loud and
legible, and keeps `DataLoader` itself pure (it just throws — the scene decides presentation).
Keep the renderer/animation loop **unstarted** until data validates, so there is never a frame
with inconsistent state.

**D2 — Camera model (Phase 1 stub).** Orthographic, ~55° downward tilt, zoom-only via clamped
ortho frustum scale (readable min/max), centered on the board, no pan, no orbit. **The
ortho-vs-perspective LOCK and pan/yaw clamps are deferred to Phase 2** (roadmap §Phase 2).

**D3 — Shadow frustum bounds for a 30×30 tile board (1 unit/tile, XZ plane, board centered at origin).**
Board spans `x,z ∈ [-15, +15]`. Use a directional light with an **orthographic shadow camera**
sized to exactly cover the board plus a small margin for tower/prop height in later phases:
- `shadow.camera.left = -18`, `right = +18`, `top = +18`, `bottom = -18` (board half-extent 15 + 3 margin).
- `shadow.camera.near = 1`, `shadow.camera.far = 60` (light positioned ~e.g. `(20, 30, 20)` aimed at origin; far covers the diagonal throw).
- `shadow.mapSize = (2048, 2048)` (tight frustum over 36×36 units ≈ ~57 texels/unit — crisp for 1-unit tiles without ballooning cost).
- `shadow.bias = -0.0005` (peter-panning/acne guard for the flat ground plane).
- Renderer: `shadowMap.enabled = true`, `shadowMap.type = THREE.PCFSoftShadowMap`.
- Ground plane `receiveShadow = true`; any later mesh `castShadow = true`.
These numbers are tuned to the 30×30 board only; if board size changes the frustum half-extent
should track `boardHalf + margin`.

**D4 — Boilerplate files imported vs left untouched, and existing tests.**
- **Imported / reused (copied as-is, no rewrite):** `core/loop/game-loop.ts`,
  `core/time/fixed-timestep.ts`, `core/scene/scene-manager.ts`, `assets/resource-manager.ts`,
  `assets/disposal.ts` (transitive dependency of `ResourceManager`). Their **existing tests stay
  as-is** and move with them — they are already Node-clean and give us a green baseline on day one.
  Do not modify these primitives in Phase 1; if a gap appears, wrap rather than fork.
- **Left untouched (not imported, remain only in `Three.js-boilerplate/`):** everything under
  `editor/`, `input/`, `serialization/`, `state/` (settings/persistence/state-machine),
  `runtime/` (Steam), `maps/`, and all `ui/` menus. We may later reference `audio/AudioManager`
  as a stub (doc-02 says "stub today"), but it is **not required for Phase 1** and is excluded here.

---

## risks_and_mitigations

| Risk | Mitigation |
|------|-----------|
| **Systems accidentally import Three.js**, recoupling logic to render. | Enforced by `vitest environment: 'node'` — such imports break the suite. Add a lint/import boundary later; the test runner is the day-one guard. |
| **Copy-fork drift**: reused primitives diverge from the boilerplate originals. | Copy verbatim with their tests; do NOT edit in Phase 1. Treat as vendored internal deps; wrap, don't fork. |
| **Shadow acne / peter-panning** on the flat ground at this frustum size. | `bias = -0.0005`, `PCFSoftShadowMap`, 2048 map over a tight 36×36 frustum (numbers in D3). Tune visually at boot. |
| **Silent data failure in packaged Electron** (no Vite dev overlay). | D1: throw-before-render + explicit DOM error panel; loop never starts on invalid data. Works identically dev vs packaged. |
| **Camera bikeshed** (ortho vs perspective re-litigated in Phase 1). | LOCKED: Phase 1 ships the ortho stub; the lock is **deferred to Phase 2** and stated as such in scope. |
| **`models.json` validates but is later coupled to real `.glb` paths.** | Phase 1 stubs are minimal valid shapes; `types.ts` is the contract. Art swap is data-only in Phase 6 (models.json), no system change. |
| **Project root vs boilerplate confusion** (two `src/` trees). | Greenfield tree lives in project root; `Three.js-boilerplate/` is reference + source of the 4 vendored files only. Scaffold step makes the root the single build target. |

---

## affected_areas / file map

New project-root tree (greenfield, doc-02 layout):

```
maulstone-td-3d/
  package.json, vite.config.ts, vitest.config.ts, tsconfig*.json   # adapted from boilerplate
  electron/ (main + preload)                                       # adapted from boilerplate
  /src
    /scenes      GameScene.ts            # boot orchestrator: data → state → render → HUD → loop
    /systems     GameState.ts            # singleton: gold, lives, wave (no three)
                 EconomySystem.ts        # pure economy math (first test target)
    /render      SceneRoot.ts            # WebGLRenderer + Scene(SceneManager) + rig + lighting
                 CameraRig.ts            # constrained ortho stub, zoom-only (D2)
                 Lighting.ts             # hemisphere + sun + PCFSoft shadow (D3)
    /entities    (empty — Phase 2+)
    /ui          DebugHUD.ts             # DOM overlay: gold/lives/wave
    /data        types.ts                # data interfaces
                 DataLoader.ts           # validate-at-boot, DataValidationError (D1)
                 balance.json            # economy block (startingGold, formulas)
                 entities.json           # minimal valid stub
                 models.json             # minimal valid stub
    /utils       grid.ts                 # gridToWorld/worldToGrid, 1 unit/tile
    # vendored engine primitives (copied as-is, D4):
    /core/loop/game-loop.ts
    /core/time/fixed-timestep.ts
    /core/scene/scene-manager.ts
    /assets/resource-manager.ts
    /assets/disposal.ts
  /tests
    economy.test.ts                      # FIRST test (economy math)
    # + moved primitive tests (game-loop, fixed-timestep, scene-manager, resource-manager)
```

Reference only (NOT modified): `Three.js-boilerplate/` (source of the 5 vendored files +
config/Electron templates), `docs-3d/` (read-only GDD).

### Economy test contract (from docs-3d/03 + given facts) — for the spec phase

`balance.json → economy`:
- `startingGold = 200`, nexus starting integrity (lives) `= 20`.
- Wave completion bonus: `25 + (wave * 5)`.
- Interest: `min(floor(currentGold * 0.03), 50)` per wave.
- Sell refund: `floor(invested * 0.70)` (70% of total invested).

`economy.test.ts` asserts these as pure functions of `EconomySystem` reading the `economy`
block — no Three.js, no DOM, runs under `environment: 'node'`.

---

## open_questions

1. **Lives ownership in `balance.json`.** Given facts place `startingGold` and the economy
   formulas under `economy`, but nexus starting integrity (20) is conceptually a Nexus/wave
   stat. Recommend keeping `startingGold` + formulas under `economy` and putting starting
   integrity under a `nexus` block (e.g. `nexus.startingIntegrity = 20`) so the Economy test
   stays scoped to economy. Confirm key placement during spec — does not block proposal.
2. **Electron preload/IPC surface in Phase 1.** Doc-02 mentions a save IPC bridge, but
   SaveSystem is out of scope. Recommend a minimal preload that exposes nothing game-relevant
   in Phase 1 (boot only). Confirm in design if the Electron scaffold should pre-stub the bridge.

No blocking dependencies. Ready for `sdd-spec` and `sdd-design` (parallel).
