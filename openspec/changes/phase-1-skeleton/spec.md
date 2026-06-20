# Spec — Maulstone TD, Phase 1 (Skeleton)

- **Change name:** `phase-1-skeleton`
- **Status:** spec
- **Artifact store:** openspec (file-based)

---

## Purpose

Define what MUST be true when Phase 1 is complete: a runnable Electron+Vite 3D build on the doc-02 folder layout, with fixed-tick loop, validated data loading, GameState singleton, constrained ortho camera, shadows, a debug HUD, and a green economy-math test suite. No gameplay content.

---

## Requirements

### Requirement: App Boot to Empty Board

The application MUST boot via Electron+Vite and render an empty, lit Three.js scene with a 30x30 grey ground plane visible through the constrained ortho camera. No OrbitControls SHALL be present. The renderer and animation loop MUST NOT start until data validation succeeds.

#### Scenario: Successful boot

- GIVEN the three data files (balance.json, entities.json, models.json) are present and valid
- WHEN the Electron window opens
- THEN a WebGL canvas is visible showing an empty grey 30x30 board from the constrained ortho camera angle
- AND the debug HUD is visible with initial gold / lives / wave values

#### Scenario: Boot blocked by invalid data

- GIVEN balance.json contains a schema violation (e.g. missing `economy.startingGold`)
- WHEN the Electron window opens
- THEN a blocking DOM error panel is displayed (file + field + message)
- AND the WebGL canvas is NOT rendered
- AND the animation loop is never started

---

### Requirement: Lighting and Shadows

The scene MUST include a HemisphereLight (sky + ground colours) and one directional "sun" light with `castShadow = true`. The renderer MUST use `PCFSoftShadowMap`. The directional light's shadow camera MUST use an orthographic frustum sized to cover the 30x30 board: `left/right/top/bottom = ±18`, `near = 1`, `far = 60`, `mapSize = 2048x2048`, `bias = -0.0005`. The ground plane MUST have `receiveShadow = true`.

#### Scenario: Shadows rendered on ground

- GIVEN the scene is lit and the renderer has `shadowMap.enabled = true`
- WHEN any mesh with `castShadow = true` is placed over the ground
- THEN its shadow falls on the ground plane within the board bounds

#### Scenario: Frustum covers full board

- GIVEN the directional light shadow camera frustum is configured (±18, near=1, far=60)
- WHEN the board occupies x,z ∈ [-15, +15]
- THEN no part of the board is clipped from the shadow map

---

### Requirement: Constrained Orthographic Camera Stub

The CameraRig MUST use an orthographic camera with approximately 55° downward tilt. It MUST support zoom-only interaction via clamped ortho frustum scale (readable min/max constants). Pan, free orbit, and yaw controls MUST NOT be present. The camera MUST be centered on the board.

#### Scenario: Camera renders board from correct angle

- GIVEN the CameraRig is initialised
- WHEN the scene is rendered
- THEN the ground plane fills the viewport at approximately 55° tilt with no perspective distortion

#### Scenario: Zoom clamp enforced

- GIVEN the ortho zoom value is at its minimum
- WHEN a further zoom-out is attempted
- THEN the zoom value does not go below the clamped minimum

---

### Requirement: Fixed-Tick Loop Decoupled from Render

The game loop MUST advance logic at a fixed rate of 60 updates per second, decoupled from frame rate, by reusing the existing `GameLoop` and `FixedTimestep` engine primitives. The `update(fixedDeltaSeconds)` callback MUST drive simulation; the `render(alpha)` callback MUST drive only view work. The interpolation alpha MUST be computed and passed to the render callback even if unused in Phase 1.

#### Scenario: Logic tick rate is deterministic

- GIVEN the GameLoop is running
- WHEN 1 second of real time elapses at any frame rate
- THEN the `update` callback is called exactly 60 times (fixed-timestep guarantee)

#### Scenario: Render does not advance simulation

- GIVEN the GameLoop is running
- WHEN `render(alpha)` is called
- THEN no GameState mutation occurs inside that call

---

### Requirement: GameState Singleton

`GameState` MUST be a singleton in `src/systems/` holding `gold: number`, `lives: number`, and `wave: number`. It MUST NOT import from `src/render/` or the `three` package. Initial values MUST be `gold = 200`, `lives = 20`, `wave = 1`.

#### Scenario: Initial values match balance.json

- GIVEN the app boots successfully
- WHEN GameState is first read
- THEN `gold === 200`, `lives === 20`, `wave === 1`

#### Scenario: GameState has no Three.js dependency

- GIVEN the Vitest suite runs under `environment: 'node'`
- WHEN `GameState` is imported in a test
- THEN no import error or DOM/WebGL reference occurs

---

### Requirement: Data Loading and Fail-Loud Validation

`DataLoader` MUST load and validate `balance.json`, `entities.json`, and `models.json` at boot, before the renderer or loop start. On any schema violation it MUST throw a `DataValidationError` (extending `Error`) with a descriptive message identifying the file and field. The calling entry point MUST catch this error and render a blocking DOM error panel. The loop and renderer MUST NOT start on a `DataValidationError`.

#### Scenario: All files valid — boot proceeds

- GIVEN all three JSON files are present and conform to their TypeScript interfaces
- WHEN `DataLoader.loadAll()` is awaited
- THEN it resolves without throwing and returns the validated data objects

#### Scenario: Missing required field — fail loud

- GIVEN `entities.json` is missing a required field defined in `types.ts`
- WHEN `DataLoader.loadAll()` is awaited
- THEN it throws `DataValidationError` with a message containing the file name and the missing field name
- AND the DOM error panel is shown before any canvas is mounted

#### Scenario: File not found — fail loud

- GIVEN `models.json` does not exist at the expected path
- WHEN `DataLoader.loadAll()` is awaited
- THEN it throws `DataValidationError` (or a wrapping error) and the blocking panel is shown

---

### Requirement: Debug HUD

A DOM overlay (`DebugHUD`) MUST display the current values of `gold`, `lives`, and `wave` from `GameState`. It MUST update whenever `GameState` changes. It MUST render as a DOM element overlaid on the canvas, visible without interacting with the WebGL scene.

#### Scenario: HUD shows initial state

- GIVEN the app boots successfully
- WHEN the first frame is rendered
- THEN the HUD displays `gold: 200`, `lives: 20`, `wave: 1`

#### Scenario: HUD reflects state change

- GIVEN the app is running and `GameState.gold` is mutated to `225`
- WHEN the HUD updates
- THEN the displayed gold value is `225`

---

### Requirement: Economy Math — Unit-Tested

`EconomySystem` MUST expose pure functions for wave completion bonus, per-wave interest, and sell refund. These functions MUST read their configuration from the `economy` block of `balance.json`. The Vitest suite MUST cover all four economy assertions and MUST run under `environment: 'node'` with no Three.js or DOM imports.

Economy formulas (read from `balance.json → economy`):

| Formula | Expression |
|---|---|
| Starting gold | `200` |
| Wave bonus | `25 + (wave * 5)` |
| Interest per wave | `min(floor(currentGold * 0.03), 50)` |
| Sell refund | `floor(invested * 0.70)` |

Nexus starting integrity (`lives = 20`) lives in `balance.json → nexus.startingIntegrity`, NOT the `economy` block.

#### Scenario: Starting gold initialised correctly

- GIVEN `balance.json` has `economy.startingGold = 200`
- WHEN `EconomySystem` initialises `GameState`
- THEN `GameState.gold === 200`

#### Scenario: Wave bonus formula

- GIVEN the player completes wave 3
- WHEN `EconomySystem.waveBonus(3)` is called
- THEN it returns `40` (`25 + 3 * 5`)

#### Scenario: Interest formula below cap

- GIVEN `GameState.gold = 100`
- WHEN `EconomySystem.interest(100)` is called
- THEN it returns `3` (`floor(100 * 0.03) = 3`, below cap of 50)

#### Scenario: Interest formula at cap

- GIVEN `GameState.gold = 2000`
- WHEN `EconomySystem.interest(2000)` is called
- THEN it returns `50` (`floor(2000 * 0.03) = 60`, capped at 50)

#### Scenario: Sell refund formula

- GIVEN a tower had `invested = 150` gold spent on it
- WHEN `EconomySystem.sellRefund(150)` is called
- THEN it returns `105` (`floor(150 * 0.70)`)

---

### Requirement: Logic/Render Separation Enforced

Code in `src/systems/` and `src/data/` MUST NOT import from `src/render/` or the `three` package. This prohibition MUST be enforced as a build-time guarantee: the Vitest configuration MUST use `environment: 'node'`, which causes any Three.js import (requiring WebGL/DOM globals) to fail the test suite.

#### Scenario: System with Three.js import breaks the suite

- GIVEN a file in `src/systems/` contains `import * as THREE from 'three'`
- WHEN `vitest run` is executed
- THEN the test suite fails with a module/environment error referencing the Three.js import

#### Scenario: Pure system passes in node environment

- GIVEN `EconomySystem` imports only `balance.json` and standard TypeScript
- WHEN `vitest run` is executed under `environment: 'node'`
- THEN the economy tests pass with no environment errors

---

## Phase 1 "Done When" Checklist

All of the following MUST be true before Phase 1 is considered complete:

- [ ] `npm run dev` (or `electron-vite dev`) opens Electron to an empty lit board with the constrained ortho camera and no console errors.
- [ ] Shadows are visible on the ground plane from the directional light.
- [ ] `DebugHUD` shows `gold: 200 / lives: 20 / wave: 1` on first load.
- [ ] Editing any required field out of `balance.json` and reloading shows the blocking DOM error panel; no canvas is mounted.
- [ ] `vitest run` is green: economy math tests pass (all five scenarios above), and all vendored engine primitive tests pass.
- [ ] No file in `src/systems/` or `src/data/` imports `three` (confirmed by the node-environment test run).
