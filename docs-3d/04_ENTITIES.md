# 04 — Entities (3D edition)

This is the v1 roster: **10 towers, 10 enemies, 3 bosses** (+3 player classes in
`/src/data/classes.json`, spec in doc 03.1). Damage types are physical/magic
only (doc 03.5); armor light/heavy/boss. Names are original (WC-flavored, not
Blizzard IP). All values are initial balance, stored in `/src/data/entities.json`
— **identical balance to the 2D branch.** Model/visual binding (glTF path, scale,
anim clips, grey-box color) lives in `models.json` / `props.ts`, not here.

Format note: `atkSpeed` = attacks per second. `range` in tiles. Model specs
(tri budgets, animation clips) per type in doc 07.

---

## TOWERS

### T01 — Watchman (basic archer)
- Cost 50 | Dmg 15 physical | atkSpeed 1.2 | Range 3 | Single target
- Role: cheap early DPS, first purchase
- Up1 (75g): +10 dmg, +0.2 atkSpeed
- Up2 (150g): +1 range, shots apply 10% slow (1s)

### T02 — Hurler (rock thrower, splash)
- Cost 80 | Dmg 32 physical | atkSpeed 0.7 | Range 2.5 | Splash radius 0.75 tiles
- Role: anti-swarm
- Up1 (120g): splash radius 1.0
- Up2 (240g): +18 dmg, leaves a slow patch (20%, 1.5s) on impact

### T03 — Frost Spire (slow)
- Cost 90 | Dmg 8 magic | atkSpeed 1.0 | Range 3.5 | Applies 30% slow 2s
- Role: control, enabler for DPS towers
- Up1 (135g): slow 40%
- Up2 (270g): attacks hit 2 targets

### T04 — Pyre Tower (DoT)
- Cost 110 | Dmg 18 magic + Burn 8/s for 3s | atkSpeed 0.9 | Range 2.5 | Splash radius 0.9 tiles
- Role: anti-heavy sustained damage
- Up1 (165g): burn 14/s
- Up2 (330g): burn spreads to 1 adjacent enemy on target death
  > ⚠ **Open question (mirrors 2D branch):** entities.json gives Pyre a base
  > `splashRadius: 0.9`, but the design framed it single-target DoT. Confirm
  > intended (fire = small AoE) or remove before locking 3D content.

### T05 — Ballista (long-range single target)
- Cost 140 | Dmg 60 physical | atkSpeed 0.4 | Range 5 | Pierces 2 enemies in line
- Role: backline sniper, anti-elite
- Up1 (210g): +40 dmg
- Up2 (420g): pierces 4, +1 range

### T06 — Arcane Obelisk (anti-heavy)
- Cost 160 | Dmg 35 magic | atkSpeed 0.8 | Range 3 | Single target
- Role: counters heavy armor
- Up1 (240g): +20 dmg
- Up2 (480g): every 4th shot deals x3 damage

### T07 — Tithe Collector (economy tower, WC3 classic)
- Cost 100 | No attack | Generates 8g at the start of each wave
- Role: banking/greed strategy. Max 4 per map (balance.json cap).
- Up1 (150g): 14g/wave
- Up2 (300g): 22g/wave + boosts interest cap by +10
- Risk/reward pillar: dead tile defensively

### T08 — Storm Pylon (chain lightning)
- Cost 180 | Dmg 25 magic | atkSpeed 0.9 | Range 3 | Chains to 3 targets (-30% per jump)
- Role: mid-game swarm clear
- Up1 (270g): chains to 5
- Up2 (540g): +15 dmg, 10% chance to stun 0.5s

### T09 — Bombard (heavy siege)
- Cost 220 | Dmg 90 physical | atkSpeed 0.3 | Range 4 | Splash 1.0 tile
- Role: late-game wave deleter, terrible vs fast enemies
- Up1 (330g): +60 dmg
- Up2 (660g): splash 1.5, leaves burn patch 10/s 2s

### T10 — Sanctum of Ruin (ultimate, late unlock)
- Cost 400 | Dmg 150 magic | atkSpeed 0.5 | Range 4 | Single target, ignores armor table (always x1.0)
- Unlocked at wave 15+ in-run
- Up1 (600g): +100 dmg
- Up2 (1200g): attacks twice per shot
- Cap: 2 per map

---

## ENEMIES

| ID  | Name            | HP   | Speed u/s | Armor | Gold | Weight | First wave | Notes |
|-----|-----------------|------|-----------|-------|------|--------|------------|-------|
| E01 | Grunt           | 120  | 80        | light | 12   | 1      | 1  | Baseline |
| E02 | Scavenger       | 70   | 130       | light | 10   | 1      | 3  | Fast, punishes slow towers |
| E03 | Raider          | 200  | 90        | light | 16   | 1      | 5  | |
| E04 | Shellback       | 420  | 55        | heavy | 24   | 2      | 7  | Counters physical |
| E05 | Wisp Swarm      | 35   | 110       | light | 4    | 1      | 8  | Spawns in packs of 20+ (InstancedMesh) |
| E06 | Marauder        | 600  | 85        | light | 30   | 2      | 11 | |
| E07 | Ironhide        | 1100 | 50        | heavy | 45   | 3      | 13 | Magic check |
| E08 | Shade           | 300  | 120       | light | 28   | 1      | 14 | 50% chance to dodge physical (seeded RNG, approved) |
| E09 | Splitter        | 500  | 75        | light | 20   | 2      | 16 | Splits into 3 Grunts on death |
| E10 | Dread Colossus  | 2500 | 45        | heavy | 80   | 4      | 18 | Mini-boss tier trash |

Speed is in world units/sec on the XZ plane (tile = 1 unit; doc 02). Elite
variants (wave 15+): HP x2, gold x1.5, slight emissive/tint shift on the model.

> ⚠ **Open question (mirrors 2D branch):** Raider's `firstWave` is **5** in
> entities.json, but the authored waves spawn it at **wave 6**. Since `firstWave`
> drives repeat-HP scaling (doc 03.2), align these (set `firstWave: 6` or add
> Raider to wave 5) before locking content.

### Bosses (waves 10 / 20 / 30 — escalating)

| Wave | Name             | HP    | Speed | Armor | Gold | Mechanic |
|------|------------------|-------|-------|-------|------|----------|
| 10   | Frostmaw         | 4000  | 55    | boss  | 180  | Aura: -15% atkSpeed to towers within 2 tiles |
| 20   | The Devourer     | 10000 | 50    | boss  | 300  | Heals 1% max HP/s |
| 30   | The Hollow King  | 26000 | 45    | boss  | 0    | Phase 2 at 50% HP: +40% speed. Final boss. Lore: comes to claim the Maulstone. |

Boss weight = 5. The boss spawns from **Spawn A only**, accompanied by a 50/50
escort wave from both spawns.

### Elite waves (5 / 15 / 25)

Buffed versions of already-seen enemies: HP x2, gold x1.5, elite tint. No boss
mechanics. Composition authored per wave in map JSON.

Reserve bosses for maps 2-3: Warlord Krag, Twin Heralds.

### The Nexus (friendly entity)

Defined in entities.json as type "nexus": 4x2 tiles, integrity = lives (20),
3 damage-state models, hit feedback per doc 05. Not attackable by player.
