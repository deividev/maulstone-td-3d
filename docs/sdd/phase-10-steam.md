# SDD — Phase 10: Steam Scaffolding

> Right-sized SDD. Design from `docs/ROADMAP.md` (§6 Phase 10). Concrete spec,
> tasks and validation.

## Objective
A pluggable Steam integration (achievements + overlay) via `steamworks.js`, with
a no-op fallback so the game runs with or without Steam / the dependency. The
Steam SDK runs in the Electron main process; the renderer talks to it over IPC.

## Design
- **No hard dependency:** `steamworks.js` is loaded in `electron/main.ts` with a
  guarded `require` inside try/catch. Missing dependency, missing App ID, or a
  failed init all disable Steam cleanly (the app keeps running).
- **Config:** App ID via `STEAM_APP_ID` env (Steam is disabled when unset).
- **main process:** `initSteam()` → `steamworks.init(appId)`; IPC `steam:available`
  and `steam:unlock` (achievement activate). steamworks.js runs callbacks itself.
- **preload:** exposes `electronAPI.steam = { isAvailable, unlockAchievement }`
  (synchronous via `ipcRenderer.sendSync`).
- **renderer (TESTABLE):** `src/runtime/steam-service.ts` — `SteamService` with a
  `NoopSteamService` and a `BridgeSteamService(bridge)`; `createSteamService(bridge)`
  picks one. `unlockAchievement` is a no-op when Steam is unavailable.
- `main.ts` builds the service from `electronApi?.steam` and fires a demo
  achievement on first Start.

## Spec / Acceptance criteria
1. `createSteamService(null)` → NoopSteamService: `isAvailable()===false`,
   `unlockAchievement()` does nothing (no throw).
2. `BridgeSteamService` delegates to the bridge but only unlocks when available.
3. Electron main loads steamworks.js optionally (guarded); IPC handlers exist;
   disabled cleanly when the dep/App ID is absent.
4. Renderer wires the service from `electronAPI.steam` (optional) → no-op in browser.
5. Pure units TDD-first; app suite green; typecheck/lint/build pass; electron compiles.

## Tasks
- [x] T1. **TDD** service: `tests/runtime/steam-service.test.ts` →
  `src/runtime/steam-service.ts`; export from `src/runtime/index.ts`.
- [x] T2. Add `steam?: SteamBridge` to `ElectronApi`.
- [x] T3. `electron/main.ts`: guarded steamworks.js init + IPC; `electron/preload.ts`:
  expose `steam`.
- [x] T4. Wire `src/main.ts`: build service, demo achievement on Start; README note.

## Validation result (2026-06-20)
- `pnpm test` → 116/116 passing (+5 steam-service).
- `pnpm typecheck`/`lint`/`build` → clean; `pnpm electron:build` compiles with the
  guarded `require('steamworks.js')` (no dependency installed, nothing breaks).
- steamworks.js intentionally NOT a dependency — user runs `pnpm add steamworks.js`
  + sets `STEAM_APP_ID` to activate.

## Validation steps
1. `pnpm test` → green (incl. steam-service).
2. `pnpm typecheck`/`lint`/`build` → clean; `pnpm electron:build` compiles.
3. (manual, user) `pnpm add steamworks.js`, set `STEAM_APP_ID`, run with Steam
   open → achievements unlock; overlay available.

## Status: DONE (scaffolding; user adds steamworks.js + App ID to activate)
