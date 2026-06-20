# 06 — UI Spec (3D edition)

UI is a **DOM/CSS overlay** layered over the full-screen WebGL canvas. The 3D
scene renders the world; HTML handles all 2D HUD (cleanest, sharpest text, no
bitmap-font fiddling). In-world indicators (HP bars, range rings, ghost tower,
spell preview) are Three.js objects, not DOM.

Resolution base 1920×1080. The DOM overlay is screen-fixed and scales with CSS;
the 3D camera zoom/pan does not move the HUD.

## Layer split (DECIDED)

| Layer            | Tech            | Contents |
|------------------|-----------------|----------|
| World            | Three.js scene  | board, towers, enemies, projectiles, VFX |
| In-world markers | Three.js        | HP bars (billboarded sprites), range ring (ground mesh), ghost tower (translucent mesh), spell ground preview (decal/ring) |
| HUD overlay      | DOM / CSS       | top bar, bottom action bar, panels, tooltips, menus |

## Layout principle (DECIDED: unified bottom bar)

The board is centered; the camera frames it. ALL action UI lives in one
RTS-classic bottom bar spanning the screen width, fully mouse-driven:

```
[ TOWER BUILD GRID 2x5 ] [ SELECTED: stats/upgrade/sell/targeting ] [ SPELLS QWE ] [ pause | 2x | Start Wave ]
```

- Left section: 10 tower build buttons (2 rows × 5), icon 56×56 + cost. Greyed
  when unaffordable. Hover tooltip with full stats.
- Center section: context panel. Nothing selected → class name + wave preview.
  Tower selected → name, level pips, stats, kills, Upgrade (cost), Sell (value),
  targeting cycler. Enemy clicked → its stats card.
- Right section: 3 class spell buttons (64×64) with radial cooldown sweep, then
  game controls (pause, 2× speed, Start Wave — pulses during prep).
- Side margins beside the board stay clean (subtle themed art / vignette).

## Placement & selection flow (raycast-driven)

- Click a build button → **ghost tower** (translucent low-poly mesh) follows the
  cursor on the ground via raycast, with a **ground range ring** and green/red
  tile highlight. Click to place, right-click/ESC cancels.
- Selecting a placed tower draws its range ring on the board and shows its panel
  in the bottom bar center section.
- Clicking an enemy shows its stat card. Raycast picks the nearest tower/enemy
  collider; empty ground = deselect.

## Spell casting flow

- Click spell (or hotkey) → ground-target mode: an area preview (ring/decal on
  the board) follows the cursor, click to cast, right-click/ESC cancels.
  Barricade targets path tiles only. Radial cooldown sweep + remaining seconds
  on the button.

## HUD layout

```
┌─────────────────────────────────────────────────────────┐
│ [Gold 💰 245]            [Wave 7/30  ⏱ 0:12]  [♥ 18/20] │
│                                                           │
│                      3D GAME VIEW                         │
│                                                           │
│ ┌──────────────────────┐                                 │
│ │ SELECTED TOWER PANEL │            [⏸][▶▶][Start Wave]  │
└─┴──────────────────────┴─────────────────────────────────┘
```

### Top bar
- Left: Gold (icon + number, gold `#f4c430`). Animates +N popups on income.
- Center: `Wave X/30` + prep countdown timer (only during prep phase).
- Right: Nexus integrity `♥ 18/20` in `#e74c3c` (mirrors the Nexus model state).
  Flashes red + screen-edge vignette on hit.

## Colors & fonts
- HUD background: `#1a1a2e` at 85% opacity, 1px border `#3a3a5e`.
- Primary text: `#e8d5b0` (parchment).
- Gold: `#f4c430` · Lives: `#e74c3c` · Positive: `#7bc96f` · Disabled: `#666`.
- Headings/numbers: a chunky display font (license-checked). Body: a readable
  UI font at ~12–14px. CSS handles crispness (no bitmap fonts).

## Tooltips
- Appear after 150ms hover, follow cursor with offset, never clip off-screen.
- Tower tooltip template:
  `Name / Cost / Dmg (type) / Speed / Range / Role one-liner / Upgrade preview`.

## Feedback (Pillar 2: readable at a glance)
- Floating damage numbers: billboarded in-world labels (pooled), color-coded by
  damage type, projected to screen via the camera.
- Enemy HP bars: billboarded sprite above the model, only when damaged.
- Life loss: enemy reaching the Nexus plays a distinct sound + red flash on the
  lives counter + edge vignette.
- Wave incoming: 3s before spawn, banner "Wave 8 — Shellbacks incoming" with
  enemy portraits, so the player can react to counters.

## Screens (DOM)
- Main menu: Play / Options (volume, fullscreen) / Quit. Map select shows stars.
- Defeat: wave reached, kills, gold earned, `Restart` (huge, instant) / `Menu`.
- Victory: stars earned, stats, `Next Map` / `Menu`.

## Hotkeys (DECIDED: full set, remappable)

Defaults: `1-0` towers, `Q/W/E` spells, `Space` start wave, `F` 2× speed,
`P` pause, `ESC` cancel/deselect. Plus camera: edge/WASD pan, scroll zoom,
`Q/E` or bracket keys for 90° yaw snap (remappable, non-conflicting). The game
is 100% playable mouse-only (camera defaults frame the whole board).

## Options menu (DECIDED: includes key remapping)
- Audio: master / SFX / music sliders.
- Display: fullscreen toggle, resolution, **shadow quality** + render scale
  (low-poly perf knobs).
- **Controls: full hotkey remapping screen** — list of actions, click to rebind,
  conflict detection, "restore defaults". Bindings persist as a JSON
  `settings.json` via the Electron IPC bridge (doc 02 — no electron-store dep),
  separate from save data.
