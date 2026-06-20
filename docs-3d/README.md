# Maulstone TD — GDD (3D low-poly branch)

This is the **3D / Three.js low-poly** edition of the Game Design Document. It
re-targets the same game as the 2D Phaser GDD (`../docs/`) to a Three.js
low-poly presentation. **Gameplay and balance are shared with the 2D branch** —
the difference is the render layer, camera, art pipeline, and UI delivery.

| Doc | Topic | What changed vs `../docs/` |
|-----|-------|----------------------------|
| [00_FABLE_RULES](00_FABLE_RULES.md) | AI implementer meta-rules | render layer is dumb output; no physics; grey-box meshes first |
| [01_PROJECT_OVERVIEW](01_PROJECT_OVERVIEW.md) | Pitch, pillars, scope | 3D low-poly framing + rationale; constrained camera |
| [02_TECH_STACK](02_TECH_STACK.md) | Stack & structure | **Three.js** (not Phaser), camera/lighting/picking model, `/render` folder |
| [03_GAMEPLAY_SYSTEMS](03_GAMEPLAY_SYSTEMS.md) | Economy, waves, towers, status | identical sim; 3D visual notes per system |
| [04_ENTITIES](04_ENTITIES.md) | 10 towers, 10 enemies, 3 bosses | identical balance; low-poly model binding |
| [05_MAP_AND_PATHFINDING](05_MAP_AND_PATHFINDING.md) | Ashen Vale layout | same grid, mapped to XZ plane + Y elevation + camera |
| [06_UI_SPEC](06_UI_SPEC.md) | HUD & flows | **DOM/CSS overlay** HUD + in-world Three.js markers |
| [07_VISUAL_STYLE](07_VISUAL_STYLE.md) | Art direction | **low-poly 3D** (glTF, flat shading) instead of HD pixel art |
| [08_ROADMAP](08_ROADMAP.md) | Build order | fresh — nothing implemented yet (2D branch is built; this restarts at Phase 1) |

## Inherited from the 2D branch (do not re-decide)

- 3 classes / 9 spells, 30 waves, 10 towers / 10 enemies / 3 bosses
- Reconciled balance numbers (starting gold **200**, Hurler dmg **32**,
  Frost Spire range **3.5**, Pyre dmg **18**, damage matrix, interest/sell, stars)
- Ashen Vale layout, waypoints, and the 50/50 deterministic spawn split

## Open questions carried over (need a call before content lock)

1. **Raider firstWave**: data says 5, waves spawn it at 6 — align before locking.
2. **Pyre splash**: base `splashRadius: 0.9` vs single-target intent — confirm or remove.
