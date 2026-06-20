# 01 — Project Overview (3D low-poly edition)

## Name

**Maulstone TD** — final. "Maul" is the genre signal recognized by WC3 TD
veterans (Wintermaul lineage); "stone" evokes the towers/keep. One word,
clean for Steam search, domain, and socials. In-universe, the Maulstone is a
lore object (the keystone of the keep) usable for flavor text and the final
boss arc.

## What this game is

A single-player **Tower Defense** for PC (Steam), directly inspired by the
golden era of Warcraft 3 custom TD maps (Battle.net TD, Hero Strife TD,
Gem TD, Wintermaul). **3D low-poly presentation** with a fixed, slightly
angled near-top-down camera, grid-based tower placement on a 3D board,
predefined enemy paths, wave-based progression with bosses.

**Not** an idle/incremental game. Active sessions of ~30–40 min per map run.
The player picks one of **3 classes** (Warden / Frostcaller / Pyromancer), each
with 3 active spells — the active-play layer on top of pure TD (doc 03.1).
A light meta-progression layer (stars, per-class completion) connects runs.

## Why 3D low poly (DECIDED)

- **Production speed:** flat-shaded low-poly models (glTF from Blender/Kenney-style
  kits) are fast to make, cheap to render, and forgiving — no per-pixel cleanup
  like HD pixel art needs.
- **Readability:** chunky silhouettes + a tilted camera read instantly at a
  glance (Pillar 2), and height/lighting add the depth cue 2D faked with shadows.
- **Steam shelf appeal:** low-poly 3D photographs well in capsules/trailers and
  reads as "more game" than flat 2D to many storefront browsers.
- The mechanical design is **identical** to the 2D branch; only presentation,
  camera, and the art/render pipeline differ.

## Core fantasy

"You are the last line of defense of a crumbling keep." Dark medieval fantasy,
WC2/WC3-flavored but with original units and lore (no Blizzard IP — inspired
by the genre, never copying names, units, or art). The low-poly world is
muted, gritty, and stylized, lit for mood.

## Target

- Platform: Steam, Windows first (Mac if the Electron build is trivial)
- Price point: $4.99
- Session length: 20–40 min per map run
- Demo scope: 1 map (Ashen Vale), 10 towers, 3 classes, 30 waves
- Full release scope: 3 maps, endless mode, more towers/enemies

## Pillars (use these to resolve design ambiguity)

1. **Counterplay over raw stats** — every enemy type has a tower that counters it; mono-tower builds must fail by wave ~12.
2. **Readable at a glance** — the player always knows why they lost a life. The 3D camera and lighting must serve readability first, spectacle second.
3. **Build-order depth** — early economy decisions matter, like WC3 TDs.
4. **Fast restart** — losing leads to "one more run", restart in < 3 seconds.

## Explicitly out of scope (v1)

- Multiplayer / co-op
- Dynamic pathfinding / maze-building (paths are fixed; "maul" mode may come post-launch)
- Controllable hero unit (class spells cover the active layer instead)
- Free camera / full orbit (camera is constrained — pan + limited zoom + small yaw snap only)
- Difficulty modes (single tuned difficulty in v1)
- Physics simulation, destructible terrain
- Localization beyond English + Spanish
