# 08 — Roadmap (3D edition — work strictly in order)

Each phase ends with a working, runnable build. Do not start a phase until the
previous one runs and its tests pass.

> **Status:** this is a **fresh 3D plan — nothing implemented yet.** The 2D
> branch (`docs/`) is fully built through Phase 6; this branch re-targets the
> same game to Three.js low-poly and starts from Phase 1. Gameplay/balance is
> shared with the 2D branch, so the heavy lifting here is the render layer,
> camera, and art pipeline — not re-designing systems.

## Phase 1 — Skeleton
- Electron + Vite + Three.js + TS project boots to an empty `Scene` with the
  constrained camera rig and basic lighting (hemisphere + sun + shadow).
- Folder structure per doc 02, `GameState` singleton, fixed logic tick (60/s)
  decoupled from the render loop.
- balance.json / entities.json / models.json loaded and validated at boot
  (fail loud on schema errors).
- Gold, lives, wave counter exist as state + a debug DOM readout.
- Vitest configured, first test: economy math.
**Done when:** app opens, an empty lit board renders, debug HUD shows gold/lives/wave, tests green.

## Phase 2 — Board, camera & movement
- Load map01 JSON, build the board (tile chunks, blockers, grey-box props),
  render both spawn paths.
- **Lock the camera model** (tilted ortho vs perspective) + pan/zoom/yaw clamps.
- Raycast `Picker`: cursor → grid tile, highlight tile under cursor.
- Enemy entity (grey-box mesh) spawns and lerps the waypoint path on the fixed
  tick; mesh interpolates between sim transforms each frame.
- Object pool for enemies; `InstancedMesh` path proven for swarms; F2 debug overlay.
**Done when:** a stream of test enemies walks spawn→Nexus in 3D, lives decrease, camera reads cleanly.

## Phase 3 — First vertical slice
- Tower placement flow (raycast ghost mesh, ground range ring, validity, cost deduction).
- Watchman (T01) fully functional: targeting (First), projectile pool, damage, kill → gold.
- Grunt (E01) with billboarded HP bar, death, reward.
- Wave system: waves 1–5 from map JSON, two-spawn 50/50 split, prep timer, early-start bonus.
- Nexus entity with integrity + basic damage-state model swap (grey-box ok).
- Defeat/instant restart.
**Done when:** you can play and lose/win 5 waves with one tower type in 3D.

## Phase 4 — Content
- Class system: class select screen, spell bar, the 9 spells (ground-target previews).
- Remaining towers in batches of 3 (T02–T04, T05–T07, T08–T10).
- Remaining enemies in batches, armor/damage type table, status effects.
- Targeting modes, upgrades, sell.
- All 30 waves authored; elite waves 5/15/25; bosses 10/20/30 with mechanics.
**Done when:** full 30-wave run is playable and beatable with each class (roughly).

## Phase 5 — UI per doc 06
- DOM HUD overlay: top bar, unified bottom bar (tower grid, selected panel,
  spells, controls), tooltips (150ms).
- In-world markers polished: HP bars, range rings, ghost, spell previews, damage numbers.
- Wave incoming banner, menus, victory/defeat screens.
- 2× speed, pause.
**Done when:** game is playable mouse-only with zero debug text.

## Phase 6 — Polish, art & balance
- Real low-poly `.glb` models swap-in (data swap via models.json), VFX/particles,
  audio, screen shake, shadow/AO pass.
- Balance pass (interest economy, tower DPS-per-gold curves) — shared with 2D branch.
- Performance check: 150 enemies + 40 towers at 60 FPS (instancing, draw-call budget, shadow cost).
- Save system + meta stars, options screen (audio, display incl. shadow/render-scale, hotkey remap).
**Done when:** demo-ready build for Steam.

## Post-launch backlog (do not implement in v1)
- Maps 2–3 (each with its own central-structure identity), endless mode,
  maze/maul mode, 4th class, Steam achievements, tower skins, cosmetic camera
  options, localization beyond EN/ES, central structure gameplay auras
  (designed, deferred).
