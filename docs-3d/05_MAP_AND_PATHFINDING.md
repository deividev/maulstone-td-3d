# 05 — Map & Path (3D edition — v4 layout)

The layout, fork shape, convergences, and Nexus position are **identical to the
2D branch** (`docs/05`) — the same approved "Ashen Vale" design, now expressed on
a 3D board. The grid is the source of truth for the simulation; the 3D world is a
visual mapping of it.

## Grid → world mapping

- Simulation grid: **30 cols × 30 rows** on the XZ plane. Tile = **1 world unit**
  (pick once in `grid.ts`; keep it the single scale source). World extent
  30×30 units, centered at the origin.
- **Y is up.** The board is mostly flat (y≈0). Elevation is used only for
  identity/readability: the central structure rises, the Nexus sits on a raised
  dais, decorative cliffs frame the edges. Elevation has **no gameplay effect** —
  pathing and placement are 2D-grid decisions on XZ.
- Tile types: `grass` (buildable), `path`, `water`/`rock` (blockers), `spawn`
  (×2), `nexus` (building footprint), `deco`.
- Camera (doc 02): constrained near-top-down, tilted ortho ~50–60°. Default zoom
  must show the full path readable. Pan clamped to board bounds; no free orbit.

## Layout — "Ashen Vale" (map 01, approved structure)

Mirror-symmetric, Enfo's-inspired flow, top (far, −Z) to bottom (near, +Z):

1. **Two spawns** at the top edge (cols 7 and 22). Lanes run down the outer
   columns (rows 0–10).
2. **Convergence 1** (row 10): both lanes turn inward and meet at a short central
   chokepoint. All enemies pass here.
3. **Split** (row 13): path divides into two arms that descend around the
   **central structure** (rows 13–22), a raised low-poly ruin.
4. **Convergence 2** (row 22): arms turn inward and merge.
5. **Final stretch**: single central corridor (rows 23–26) entering the **Nexus**
   (cols 13–16, rows 27–28), on a raised dais.

### Path waypoints (authoritative — mirrors `src/data/maps/map01.json`)

Each spawn carries its own complete waypoint path (the fork branch is baked into
the path). Both paths are mirror-symmetric and route through the same convergence
structure. The 50/50 spawn split (doc 03) guarantees both lanes are exercised, so
no per-enemy fork alternator is needed. **Waypoints are grid (x,z) tiles**;
enemies lerp along the polyline at their `speed`, converted to world via
`gridToWorld()`.

```json
{
  "id": "map01_ashen_vale",
  "grid": { "cols": 30, "rows": 30, "tileSize": 1 },
  "spawns": [
    { "id": "A", "tile": {"x":7,"y":0}, "path": [
      {"x":7,"y":0},{"x":7,"y":10},{"x":14,"y":10},{"x":14,"y":13},
      {"x":9,"y":13},{"x":9,"y":22},{"x":14,"y":22},{"x":14,"y":27}
    ]},
    { "id": "B", "tile": {"x":22,"y":0}, "path": [
      {"x":22,"y":0},{"x":22,"y":10},{"x":15,"y":10},{"x":15,"y":13},
      {"x":20,"y":13},{"x":20,"y":22},{"x":15,"y":22},{"x":15,"y":27}
    ]}
  ],
  "spawnSplit": "50_50_simultaneous",
  "bossSpawnRule": "boss_from_A_escort_split",
  "nexus": { "x": 13, "y": 27, "w": 4, "h": 2 }
}
```

> Note: the JSON keeps the 2D field name `y` for the second grid axis; in the 3D
> world that axis maps to **Z** (depth), not vertical. The board tile array and
> exact coordinates are shared with the 2D branch — do not diverge the layout.
> `tileSize` here is the grid contract; world scale (units/tile) is set in
> `grid.ts` per doc 02.

### Routing rules (DECIDED: fully deterministic)

- Wave spawns split **50/50 between Spawn A and B**, simultaneous.
- Each spawn follows its own fixed, fully-authored path — pathing is 100%
  deterministic and identical every run.
- Bosses follow `bossSpawnRule: "boss_from_A_escort_split"`: the boss enters from
  Spawn A while a normal 50/50 escort wave streams from both spawns.
- RNG never decides pathing.

### Strategic zones (design intent, for balance reference)

- **Lane premiums** (inner strips beside each top lane): early-game value.
- **Chokepoint flanks** (beside the central corridor rows 10–13): highest
  traffic, splash/slow towers shine.
- **Double-coverage zones** (cols 6–7 / 12–13, rows ~19–25, excluding path): a
  range-3 tower here hits enemies TWICE — outer-arm descent and final stretch.
  Highest skill-expression spots. Burn/slow synergy intended.

### Central structure (DECIDED: lore + visual only)

- ~4×4 rock-type blocker between the arms (cols 13–16, rows 15–18), modeled as a
  **raised low-poly ruin** for identity.
- No gameplay effect beyond being non-buildable. Prevents a degenerate "stack
  everything in the center" strategy.
- Lore: ancient ruins of the **Maulstone**, the keystone the keep below guards.
  Flavor text only in v1.

### The Nexus (building entity)

- 4×2 tiles, own low-poly model, 3 damage states (intact / damaged+smoke /
  critical+fire) driven by integrity thresholds (doc 03.4), on a raised dais.
- Enemies despawn on contact and deal their weight.
- On hit: screen-edge red vignette + Nexus flash + distinct sound.

## Decorations

- Small lake near top center (visual, blocker), low-poly water plane with a
  2-state shimmer.
- Burnt trees / rocks framing the outer edges (scorched forest theme), instanced.
- All blockers mirror-symmetric to preserve lane fairness.

## Dev tooling

- F2 debug overlay: tile types, waypoint gizmos, per-zone DPS heatmap
  (nice-to-have), camera/raycast debug.
- **In-game map editor (`MapEditorScene`) — dev tool.** A lightweight editor to
  author/iterate `map01.json` tile arrays and paths visually (paint tiles via
  raycast, drag waypoints). Dev convenience, not player-facing; writes to
  `src/data/maps/map01.json`. Final shipped maps remain hand-authored JSON.
