# 00 — Fable Rules (Meta-instructions for the AI implementer) — 3D edition

These rules override any assumption you might make. They exist to keep the
codebase predictable and reviewable by a solo developer. This is the **3D
low-poly** branch of the GDD (Three.js); the 2D Phaser GDD lives in `docs/`.

## Hard rules

1. **Never create systems, mechanics, or content not specified in these docs without asking first.** If a spec is ambiguous or missing, stop and ask. Do not "fill in the gaps" creatively.
2. **All game logic lives in `/src/systems/`.** The Three.js render layer (scene graph, meshes, camera) is dumb output; it never owns gameplay state. No game logic inside render/view classes.
3. **All balance values live in `/src/data/balance.json`.** No magic numbers in code. New tunable → add it to balance.json with a `_description` key.
4. **All entities (towers, enemies) are defined in `/src/data/entities.json`.** Code reads definitions; it never hardcodes a tower's stats. Model/visual binding (glTF path, scale, anim names) lives in a separate `props.ts`/`models.json`, NOT mixed into balance.
5. **Follow the folder structure in `02_TECH_STACK.md` exactly.** Do not introduce new top-level folders without asking.
6. **UI is a DOM/CSS overlay** layered over the WebGL canvas (see doc 06). Build the shared HUD root/util before any panel. In-world labels (HP bars, range rings) are Three.js objects, not DOM.
7. **Implementation priority: Core loop > UI > Content > Polish.** Never polish before the loop works. A grey-box scene that plays beats a pretty scene that doesn't.
8. **Unit tests are mandatory** for: economy system, wave scaling formulas, sell/upgrade cost calculations, and pure pathing math (waypoint progression). Use Vitest. Rendering, camera, and material code do not need tests.
9. **Grey-box art first.** Use flat-shaded primitive meshes (boxes/cylinders/cones) with per-type colors until real low-poly glTF models exist. Model binding is a data swap, never a code change. Never block gameplay progress on art.
10. **One feature per commit-sized change.** Keep changes reviewable. When asked to implement a phase, list the steps you plan before coding.
11. **Performance budget:** hold 60 FPS with 150 active enemies + 40 towers firing on mid-range hardware. Use object pooling for projectiles and enemies, instanced meshes for swarms, and a single shared material per low-poly atlas from day one. Cap draw calls — batch aggressively.
12. **Saves must never break.** Any change to save format requires a migration function in `/src/systems/SaveSystem.ts`.

## Communication rules

- When a spec conflicts with another spec, flag it and ask — do not silently pick one.
- When you finish a phase, produce a short summary: what was built, what data keys were added, what is intentionally stubbed.
- Suggest balance changes if numbers feel wrong during testing, but do not apply them without approval.

## 3D-specific guardrails

- **No physics engine in v1.** TD movement is deterministic waypoint traversal (lerp along a polyline), not rigid-body simulation. Do not add Ammo/Rapier/cannon unless a spec calls for it.
- **Determinism is sacred.** The simulation runs on a fixed logic tick decoupled from render framerate. Visuals interpolate; the sim never reads `requestAnimationFrame` delta directly. RNG stays seeded (doc 03.7).
- **The camera never changes the simulation.** Zoom/pan/orbit are view-only. Picking (raycast) reads the sim grid; it does not mutate it.
