# SDD — Phase 5: Audio

> Right-sized SDD. Design from `docs/ROADMAP.md` (§3 audio). Concrete spec, tasks
> and validation for Phase 5.

## Objective
An `AudioManager` over `THREE.Audio` with master / music / SFX buses and per-bus
volume + mute, persistable for the Options screen. Volume routing is pure and
TDD-first; only the manager touches Three.js / WebAudio.

## Design split
WebAudio `AudioContext` (needed by `THREE.AudioListener`) is unavailable in Node,
so the testable logic lives outside Three.js:
- **AudioMixer** (pure): master + per-channel volumes, mute, clamping, settings.
- **AudioBus** (testable via a `GainTarget` interface): routes `effectiveGain`
  to each registered sound; `THREE.Audio` satisfies `GainTarget` via `setVolume`.
- **AudioManager** (thin, browser-only): listener, loader, load/play/stop,
  positional audio; registers sounds in the bus.

## Spec / Acceptance criteria
1. **audio-mixer.ts** (pure): `setMasterVolume`/`setChannelVolume` clamped to
   [0,1], `effectiveGain(channel) = muted ? 0 : master * channel`, mute toggle,
   `toSettings()` + construct `fromSettings`. Channels: `music | sfx`.
2. **audio-bus.ts**: `register(id, target, channel, baseVolume)` applies gain
   immediately; `setMasterVolume`/`setChannelVolume`/`setMuted` reapply to all;
   `unregister`. Target gain = `mixer.effectiveGain(channel) * baseVolume`.
3. **audio-manager.ts**: `THREE.AudioListener` + `THREE.AudioLoader`; `load`
   (normal or `PositionalAudio`), `play`/`stop`/`get`, volume setters delegating
   to the bus, `applySettings`.
4. Pure/bus units TDD-first; suite green; typecheck/lint/build pass.

## Tasks
- [x] T1. **TDD** mixer: `tests/audio/audio-mixer.test.ts` → `src/audio/audio-mixer.ts`.
- [x] T2. **TDD** bus: `tests/audio/audio-bus.test.ts` (fake GainTargets) →
  `src/audio/audio-bus.ts`.
- [x] T3. `src/audio/audio-manager.ts` (THREE bridge, thin).
- [x] T4. Export from `src/audio/index.ts`.

## Validation result (2026-06-19)
- `pnpm test` → 79/79 passing (+12 audio: mixer 6, bus 6).
- `pnpm typecheck`/`lint`/`build` → clean.

## Validation steps
1. `pnpm test` → all green (incl. audio suites).
2. `pnpm typecheck`/`lint`/`build` → clean.

## Status: DONE
