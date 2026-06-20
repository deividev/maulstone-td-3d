# 03 — Gameplay Systems (3D edition)

All numbers are **initial balance values** living in `/src/data/balance.json`.
Formulas are structural; do not change without a doc update. **Mechanics are
identical to the 2D branch** — the 3D presentation does not alter the sim. Where
a system has a visual form, the 3D representation is noted.

## 3.1 Player Classes (DECIDED: 3 classes, all unlocked from start)

At run start the player picks a class. Each class grants 3 active spells cast
on the map with cooldowns (no mana). Spells are **lifesavers and accelerators,
not the main DPS source**. Spell data lives in `/src/data/classes.json`.

### Warden (martial / tower-support)
- **Volley** — arrow rain in area, moderate physical damage. CD 25s
- **Rally** — +30% attack speed to towers in radius for 5s. CD 40s
- **Barricade** — blocks the path for 4s; enemies stop (don't walk back). CD 60s

### Frostcaller (control)
- **Frost Nova** — freezes enemies in area for 2s. CD 30s
- **Blizzard** — persistent area, 50% slow for 6s. CD 45s
- **Glacial Spike** — high single-target damage + 1s stun (anti-elite). CD 35s

### Pyromancer (raw damage / greed)
- **Fireball** — high damage, small area. CD 20s
- **Wall of Flame** — fire line over the path, burns crossing enemies, 8s. CD 50s
- **Immolate** — sacrifice 50 gold → massive damage, big area. CD 90s

Class identity: Warden empowers towers, Frostcaller enables slow-DPS builds,
Pyromancer enables risky economic builds.

**3D form:** spells are ground-targeted with a projected decal/ring preview on
the board (raycast to ground). Area spells spawn low-poly VFX meshes/particles;
Barricade drops a physical low-poly gate mesh on the path tiles.

## 3.2 Wave System (DECIDED: 30 waves, single difficulty)

- Total waves: **30**. No difficulty selector — one well-tuned difficulty.
- **Boss waves: 10, 20, 30** (escalating). **Elite waves: 5, 15, 25**
  (buffed normal enemies, no boss mechanics) to keep a tension peak every 5.
- Endless mode: full version only, NOT in demo. Demo = the 30-wave run.
- Between waves: 15s prep timer. "Start Wave" early → bonus gold:
  `earlyStartBonus = secondsRemaining * 2`.
- Wave composition per-map in `/src/data/maps/<map>.json`.
- Enemy HP scaling on repeats: `hp = baseHp * (1.15 ^ (wave - firstWaveSeen))`.
- Elite variant: HP x2, gold x1.5, slight emissive/tint shift on the model.

### Spawning (two spawns — see doc 05)
- Each wave's spawn list is **split 50/50 deterministically** between
  Spawn A and Spawn B, spawning simultaneously. Odd counts: extra unit → A.
- This is fixed, never random: the player must defend both lanes equally.

## 3.3 Economy System

- Currency: Gold. **Starting gold: 200** (`economy.startingGold`).
- Gold per kill: per-enemy value in entities.json.
- Wave completion bonus: `25 + (wave * 5)`.
- Interest: at the start of each prep phase, `floor(currentGold * 0.03)`,
  capped at 50/wave. Rewards banking (build-order depth).
- Sell refund: 70% of total invested (base + upgrades).

## 3.4 Lives & The Nexus

- Lives are represented by the **Nexus**, a physical 4x2-tile building at the
  bottom of the map (see doc 05). Starting integrity: 20.
- Each enemy reaching the Nexus deals its `weight` (1–5, bosses 5) and despawns.
  The Nexus has damage states: intact (20-14), damaged (13-7, cracks + smoke),
  critical (6-1, fire). 0 = destroyed → defeat.
- **3D form:** damage states swap the Nexus model/material and toggle low-poly
  smoke/fire particle emitters; a hit triggers a flash + screen-edge vignette.
- Defeat screen → instant restart (< 3 seconds, Pillar 4).

## 3.5 Tower System

- Placement on free `grass` tiles only. One tower per tile. Cursor → tile via
  raycast; a translucent ghost mesh + ground range ring show validity.
- Hover shows a ground range ring (green/red) on the board.
- 2 upgrade levels. Upgrade cost & effects are authored per-tower in
  `entities.json` (`tower.upgrades[].cost` + the stat deltas). Per-level visual
  detail is a model/material swap (doc 07).
- Towers cannot move, only sell.

### Damage & armor (DECIDED: simplified 2x2)

Damage types: `physical`, `magic`. Armor types: `light`, `heavy`, `boss`.

| dmg \ armor | light | heavy | boss |
|-------------|-------|-------|------|
| physical    | 1.25  | 0.75  | 0.9  |
| magic       | 0.75  | 1.25  | 0.9  |

Splash towers (Hurler, Bombard) are physical. Counterplay pillar holds:
mono-damage builds fail by ~wave 12.

## 3.6 Targeting System

- Default: First (closest to Nexus along its path).
- Per-tower cycle: First / Last / Strongest / Weakest.
- Retarget on death or leaving range, checked per logic tick.

## 3.7 Status Effects

- **Slow**: multiplicative, strongest wins (no stacking), duration refreshes.
- **Burn (DoT)**: flat dmg/sec, stacks up to 3 from different towers. Synergizes
  with the map's double-coverage zones (doc 05). Intended.
- **Armor shred**: flat % reduction of armor multiplier, one stack max.
- **Stun / Freeze** (spells only): full stop, no stacking, max 1 reapply per
  enemy per 10s (anti-permastun guard in balance.json).
- **3D form:** statuses show as billboarded icons/overlays above the unit and a
  material tint (slow = blue, burn = flame overlay, shred = cracked icon). Never
  more than 2 overlays visible at once (doc 07).

### RNG (DECIDED: allowed)
Per-enemy RNG mechanics are allowed (e.g. Shade's 50% physical dodge). All RNG
uses a per-run seeded PRNG (`/src/utils/rng.ts`) so runs are reproducible in
testing. RNG must never decide pathing (see doc 05).

## 3.8 Save System

- Auto-save meta-progression after each run. No mid-run saves in v1.
- Versioned schema `{ version: 1, ... }` with migrations.

## 3.9 Meta-progression (light, v1)

- Stars by Nexus integrity at victory: 1★ win, 2★ ≥10 integrity, 3★ ≥18.
- Per-class completion tracked (replay incentive: beat the map with all 3).
- Stars unlock future maps. Lifetime stats tracked for Steam stats later.
