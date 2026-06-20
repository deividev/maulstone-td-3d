# 07 — Visual Style (3D low poly)

## Direction

**Dark medieval fantasy, low-poly 3D**, near-top-down. Inspired by the *feel* of
WC2/WC3 custom maps — muted, gritty, readable — but 100% original assets.
Chunky, faceted, flat/vertex-shaded models with strong silhouettes. Reference
mood: Kenney/Synty-style low poly grit + WC2 Human palette + Loop Hero mood.
No Blizzard names, units, icons, or traced art.

## Low-poly principles (DECIDED)

- **Flat / vertex shading**, no normal maps, no PBR metalness chains. Color comes
  from per-face vertex color or a small palette texture/atlas. One shared
  material per atlas to keep draw calls low.
- **Tri budgets** (guidance, not hard caps — silhouette over detail):
  - Enemy: ~300–800 tris · Boss: ~1.5–3k tris · Tower: ~400–1k tris (per level)
  - Nexus: ~2–4k tris · Prop (tree/rock): ~100–300 tris · Projectile: ~20–80 tris
- **Animation:** simple skeletal rigs (walk, death, idle, attack) OR cheap rigid
  bob/rotation for small units. Swarms (Wisp) use `InstancedMesh` with a shader
  wobble — no per-instance skeleton. Clip names live in `models.json`.
- **Scale anchor:** tile = 1 world unit (doc 02). Units sit on the tile center;
  towers may slightly overhang their tile. Keep relative scale readable from the
  default camera zoom.

## Asset specs

| Asset            | Tris (target) | Animations (min)              | Notes |
|------------------|---------------|-------------------------------|-------|
| Enemy unit       | 300–800       | walk, death (+ hit react)     | skeletal or rigid bob |
| Boss             | 1.5k–3k       | walk, death, mechanic tell    | skeletal |
| Tower            | 400–1k/level  | idle, attack; per-level swap  | distinct silhouette per level |
| Nexus            | 2k–4k         | 3 damage-state models + flash | swap model/material by integrity |
| Projectile       | 20–80         | rotation / trail              | instanced where possible |
| Tile/terrain     | low, merged   | water plane 2-state shimmer   | merge static tiles into chunks |
| Prop (tree/rock) | 100–300       | static                        | instanced |
| UI icon / spell  | (2D)          | static                        | rendered in DOM HUD (doc 06) |

## Lighting & camera look

- Hemisphere light (cool sky / warm-grey ground) + one directional "sun" with a
  single tight shadow map (PCFSoft). Subtle ambient occlusion via baked vertex
  shade or a cheap SSAO pass (optional, perf-gated).
- Cold greys, desaturated greens, stone, with warm accents only on fire/gold/
  magic effects (contrast = readability, Pillar 2).
- Soft contact shadows ground every unit. Slight fog at the board edges for depth
  and to hide the world boundary.

## Effects

- Hit flash: 80ms emissive/white tint on the damaged model.
- Tower attack: muzzle flash + projectile mesh; impacts get a short particle burst.
- Status indicators: slow = blue material tint, burn = small flame particle
  overlay, shred = cracked icon billboard. Never more than 2 overlays per unit.
- Spells: low-poly VFX meshes + GPU particles (Volley arrows, Blizzard field,
  Wall of Flame strip, Fireball burst). Ground areas use projected decals/rings.
- Screen shake: only on boss death and player life loss (subtle, ~4px equivalent
  camera kick, 150ms).

## Asset pipeline

- AI-assisted / kit-based modeling (Blender, Synty/Kenney-style kits) → export
  **glTF/`.glb`** → optional Draco compression → load via `GLTFLoader`.
- File naming: `enemy_grunt.glb`, `tower_watchman.glb` (+ `_lvl2`/`_lvl3` variants).
- Until real models exist: **grey-box primitives** — flat-shaded boxes/cylinders/
  cones with per-type colors, defined centrally in `/src/render/ModelRegistry`
  (grey-box fallback keyed by entity id) so swapping in real `.glb` is a data
  change in `models.json`, not a code change (Fable Rule 9).

## Audio direction (brief)

- SFX: chunky, low-fi, WC2-style "thock" impacts. Howler sprite sheets.
- Music: 2 loops (prep calm / wave tension) + boss layer. Duck music slightly on
  the boss-spawn stinger.
- Master/SFX/Music volume sliders in options.
