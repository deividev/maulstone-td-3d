# Three.js Game Boilerplate — Roadmap & Design

> Reusable 3D game boilerplate built on Three.js + TypeScript, with an in-editor
> transform tool, a remappable input system, audio, a main menu, and Electron
> packaging to a Windows `.exe` for Steam distribution.
>
> **Method:** TDD per phase — write tests → implement → validate → re-test.
> Each phase is reviewed before moving to the next.

---

## 1. Goals

- A **reusable base** to start multiple 3D game projects from the same foundation.
- An **in-app editor** to modify position, scale and rotation of map objects.
- **Electron** configured to package the game as a Windows `.exe` and ship on Steam.
- A **test map** to validate that the whole boilerplate works end to end.
- **Performance-first** (stable FPS): fixed-timestep logic, instancing, culling.

## 2. Non-negotiable constraints

- TDD: tests first, then implementation, then validation, then re-test as needed.
- Best practices and FPS performance throughout.
- The **editor must NOT ship in the Steam build** — it is dev-only and excluded
  from the production bundle.
- Controls are **data, not hardcoded**: every input maps to an **action**, so
  remapping, gamepad and keyboard coexist without touching game logic.

## 3. Tech stack & key decisions

| Area | Decision | Why |
|------|----------|-----|
| Language | **TypeScript (strict)** | Type-safe map geometry & serialization; safe refactors when reused. |
| Bundler / dev server | **Vite** | Fast HMR, real tree-shaking for the production build. |
| Rendering | **Three.js** | 3D engine. |
| Testing | **Vitest** | Native Vite integration, same module graph. |
| Lint / format | **ESLint + Prettier** | Consistency in a reusable base. |
| Audio | **`THREE.Audio` + `AudioListener`** | Native, zero-dep, real 3D spatial audio. Wrapped in `AudioManager` with master/music/SFX buses. |
| Desktop / packaging | **Electron + electron-builder** | `.exe` + NSIS installer for Steam. |
| Steam SDK | **steamworks.js** | Achievements / overlay — pluggable scaffolding. |
| Settings persistence | **JSON in Electron `userData`** (fallback `localStorage` in browser dev) | Resolution, window mode, volumes and key bindings survive restarts. |
| App flow | **State machine** (`MainMenu → Playing → Paused → Options`) | Menu and game never collide. |

### Out of scope (for now)
- Physics engine (can be added later as a pluggable module).
- Networking / multiplayer.
- Asset/level streaming.

## 4. Architecture — layer separation

The separation below is what makes the boilerplate reusable and keeps the editor
out of the shipped game.

```
src/
  core/          ← pure engine, testable without DOM (loop, fixed timestep, scene graph, math)
  input/         ← action-based input: keyboard/mouse + gamepad, rebinding, conflict detection
  audio/         ← AudioManager: master/music/SFX buses over THREE.Audio
  serialization/ ← save/load map as JSON (pure, testable)
  state/         ← app state machine (menu/playing/paused/options)
  ui/            ← main menu + options screens (resolution, window, audio, controls)
  editor/        ← TransformControls, selection, gizmos — DEV ONLY, excluded from prod build
  runtime/       ← the shipped game: loads map JSON, no editor
  maps/          ← maps (the test map lives here)
electron/        ← main process, packaging config
tests/           ← Vitest suites
docs/            ← this roadmap and design notes
```

**Golden rule:** the editor is loaded only in dev (separate entry / Vite flag).
The runtime loads the map JSON and runs — zero editor overhead in the final game.

### Input system (key design)
Controls are remappable, so they must be **data**:
- **Actions** (`MoveForward`, `Jump`, `Interact`, …) are the stable contract.
  The game asks "is action `MoveForward` active?", never "is W pressed?".
- **Two binding profiles**: `keyboard-mouse` and `gamepad`, each editable.
- **Conflict detection** when rebinding (no two actions on the same key/button).
- **"Controls" section in Options** with live key/button capture.
- **Auto-detect** connected gamepad to switch profile.
- Bindings are serializable and persisted alongside the other settings.
- Binding/conflict logic is **pure** → TDD without DOM or Three.js.

## 5. Performance principles

- **Fixed-timestep** simulation decoupled from render (deterministic, stable).
- `InstancedMesh` for repeated objects.
- Frustum culling; sensible draw-call budgets.
- `stats.js` integrated **only in dev**.
- Tuned `renderer.setPixelRatio` per resolution setting.

---

## 6. Phases (TDD, reviewed one by one)

> Status legend: `TODO` · `IN PROGRESS` · `DONE`

### Phase 1 — Scaffold & test pipeline — `DONE`
- Vite + TypeScript (strict) + Vitest + ESLint/Prettier.
- Folder structure from §4.
- One green smoke test; `dev` and `build` scripts work.
- **Validation:** test suite green, dev server boots, production build emits.

### Phase 2 — Core engine — `DONE`
- Render loop with **fixed timestep** + interpolation.
- Scene manager / scene graph wrapper.
- Math/utility helpers as pure functions.
- **Tests:** fixed-timestep accumulator, scene add/remove, lifecycle.

### Phase 3 — Serialization — `DONE`
- Save/load map as JSON (objects: type, transform, props).
- Versioned schema for forward-compatibility.
- **Tests:** round-trip serialize→deserialize, schema validation, version migration stub.

### Phase 4 — Input system — `DONE`
- Action contract + two binding profiles (keyboard-mouse, gamepad).
- Rebinding with conflict detection; gamepad auto-detect.
- **Tests:** action resolution, rebind, conflict rejection, profile switch.

### Phase 5 — Audio — `DONE`
- `AudioManager` over `THREE.Audio` with master/music/SFX buses.
- Spatial (positional) audio support; per-bus volume.
- **Tests:** bus volume math, mute/unmute, master scaling.

### Phase 6 — UI & state machine — `DONE`
- State machine (`MainMenu → Playing → Paused → Options`).
- **Main menu:** Start / Options / Exit.
- **Options:** resolution, window mode (fullscreen/borderless/windowed), audio
  volumes, **Controls** (rebinding UI for both profiles).
- Settings persistence (Electron `userData` / `localStorage`).
- **Tests:** state transitions, settings load/save, options reducers.

### Phase 7 — Editor (dev-only) — `DONE`
- `TransformControls` gizmos for position / scale / rotation.
- Object selection (raycast), translate/rotate/scale modes, snapping.
- Excluded from the production/Steam build.
- **Validation:** edit object in test map → save → reload reflects changes.

### Phase 8 — Test map — `DONE`
- Primitives + lights to exercise the full flow (render, edit, save, load, input, audio).
- **Validation:** end-to-end manual + automated load test.

### Phase 9 — Electron packaging — `DONE` (.exe built and runs)
- Electron main process loads the runtime build.
- electron-builder → Windows `.exe` + NSIS installer.
- Window mode / resolution wired to `BrowserWindow`.
- **Validation:** produced `.exe` launches and runs the test map.

### Phase 10 — Steam scaffolding — `DONE` (pluggable; add steamworks.js + App ID)
- `steamworks.js` integration, pluggable (achievements/overlay stubs).
- App ID config, init/shutdown lifecycle.
- **Validation:** Steam init guarded behind config; no-ops cleanly when absent.

---

### Phase 11 — Asset loading (glTF models + disposal) — `DONE`
- glTF/GLB loading (`ResourceManager` + `GltfModelLoader`), GPU `disposeObject3D`,
  map schema v2 (`model` type + `asset`, v1→v2 migration). See `docs/sdd/phase-11-assets.md`.

## 7. Working agreement
- One phase at a time; result shown and reviewed before the next.
- TDD order strictly: test → implement → validate → re-test.
- This document is the source of truth; update phase statuses as we go.
- Mirrored in engram (topic: `project/threejs-boilerplate/roadmap`) for cross-session recovery.
