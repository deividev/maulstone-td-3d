# 02 — Tech Stack (3D low-poly, mandatory, do not deviate)

## Stack

| Concern        | Choice                                                              |
|----------------|--------------------------------------------------------------------|
| Shell          | Electron (latest LTS)                                               |
| Rendering      | **Three.js** (WebGL2 renderer)                                      |
| Bundler        | Vite                                                                |
| Language       | TypeScript (strict mode)                                            |
| Game state     | Singleton `GameState` class, plain TS. No Redux/MobX/Zustand.       |
| 3D assets      | **glTF 2.0 / `.glb`**, low poly, flat/vertex-shaded (doc 07)        |
| Asset loader   | `GLTFLoader` + `DRACOLoader` (optional), preloaded at boot          |
| UI             | **HTML/CSS DOM overlay** over the canvas (doc 06). No React/Vue.    |
| Audio          | `AudioManager` singleton (stub today; volumes wired). Howler.js when real assets land. |
| Persistence    | Electron IPC bridge (`window.electronAPI.saveGame/loadGame`) writing a JSON save. Versioned schema; no `electron-store` dependency. |
| Tests          | Vitest                                                              |

## Why Three.js (DECIDED)

Lightest, most controllable path for low-poly web/Electron. Fits the existing
Electron + Vite + TS setup with the smallest dependency surface, has the
richest glTF/low-poly ecosystem, and lets us own the fixed-tick game loop and
the systems architecture exactly as the 2D branch did. Babylon.js (heavier,
more opinionated) and PlayCanvas (cloud editor lock-in) were considered and
rejected for this project's file-based, solo-dev workflow.

## Rendering model

- **One `WebGLRenderer`**, one `Scene`, one camera (see below). Single animation
  loop drives **render only**; the fixed logic tick (60/s) is separate and feeds
  it interpolated transforms.
- **Camera:** constrained near-top-down. Default an **orthographic** camera tilted
  ~50–60° (clean RTS read, no perspective distortion of the grid); a perspective
  camera with a tight FOV is an allowed alternative if depth feel is preferred —
  decide in Phase 2 and lock it. Controls: pan (clamped to map bounds), limited
  zoom (dolly/ortho-zoom between readable min/max), optional 90° yaw snap. **No
  free orbit.**
- **Lighting:** hemisphere (sky/ground ambient) + one directional "sun" with a
  single shadow map (PCFSoft, tight frustum on the board). Bake nothing dynamic
  beyond that — low-poly reads from flat shading, not from heavy lighting.
- **Picking:** a single `Raycaster` against an invisible ground plane (and tower
  colliders) translates cursor → grid tile for placement/selection. Picking reads
  the sim grid; it never mutates simulation state.
- **Pooling & batching:** `InstancedMesh` for swarms (Wisp Swarm, projectiles),
  shared materials per low-poly atlas, object pools for enemies/projectiles/labels.
  Cap draw calls; target < ~150 at peak.

## Forbidden

- Any 2D-only renderer (Phaser, PixiJS) or raw canvas 2D for the game view
- A physics engine (Ammo/Rapier/cannon) in v1 — movement is waypoint lerp
- Any network calls (`fetch`, websockets) — the game is fully offline
- React/Vue/Svelte for the HUD (UI is plain DOM/CSS; Electron menus excluded)
- Hardcoded balance numbers (see Fable Rules #3)
- Reading render-frame delta inside the simulation (sim uses the fixed tick only)

## Folder structure (mandatory)

```
/src
  /scenes        # Boot, MainMenu, ClassSelect, Game, GameOver, Options, MapEditor
                 # (scene = orchestrator that wires systems + the Three scene graph)
  /systems       # WaveSystem, EconomySystem, TargetingSystem, TowerSystem,
                 # MovementSystem, PathSystem, MapSystem, StatusEffects,
                 # GroundEffectSystem, SpellSystem, SaveSystem, AudioManager,
                 # ProjectilePool, EnemyPool, GameState, DebugSpawner
  /render        # SceneRoot, CameraRig, Lighting, Picker (raycast), ModelRegistry,
                 # InstancedSwarm, materials/ — Three.js view layer ONLY, no logic
  /entities      # Tower, Enemy, Projectile, NexusEntity (behavior + their view binding)
  /ui            # HUD root + panels (DOM/CSS): GameHUD, EnemyPanel, DamageText, DebugHUD
  /data          # types.ts, props.ts, DataLoader.ts, balance.json,
                 # entities.json, classes.json, models.json, maps/*.json
  /utils         # grid.ts, rng.ts, lerp.ts
/assets
  /models        # *.glb low-poly (enemies, towers, nexus, props)
  /audio
  /textures      # optional low-res palette/atlas textures
/tests
```

## Conventions

- File names: PascalCase for classes, kebab-case for data files.
- **Coordinates:** simulation is grid-based (tile units) on the XZ plane; world
  space is meters. Y is up. Helper functions `gridToWorld()` / `worldToGrid()`
  in `/src/utils/grid.ts`. Board is **30×30 tiles** (doc 05); pick a world tile
  size (e.g. 1 unit/tile) and keep it the single source of scale.
- The sim runs at a **fixed logic tick (60/s)** decoupled from render. Movement,
  projectiles, and cooldowns advance on the tick; meshes lerp toward the latest
  sim transform each frame for smoothness.
- Object pooling mandatory for: Projectile, Enemy, floating damage label.
  `InstancedMesh` mandatory for swarm enemies and projectiles.
- Model binding (glTF path, scale, anim clip names, grey-box fallback color)
  lives in `models.json` / `props.ts`, never inline in systems.
