# SDD — Phase 9: Electron Packaging

> Right-sized SDD. Design from `docs/ROADMAP.md` (§6 Phase 9). Concrete spec,
> tasks and validation.

## Objective
Package the runtime as a Windows `.exe` with electron-builder, persist settings
to Electron's `userData`, and apply resolution / window mode to the native
`BrowserWindow` via IPC.

## Design
- **electron/main.ts** (main process, untested glue): creates the `BrowserWindow`,
  loads `dist/index.html` (or the Vite dev URL in dev), and handles IPC:
  `settings:load`/`settings:save` (read/write `userData/settings.json` via fs,
  synchronous so it satisfies the sync `SettingsPersistence` interface),
  `window:set-mode` (fullscreen/borderless/windowed + size), `app:quit`.
- **electron/preload.ts** (untested glue): `contextBridge` exposes `electronAPI`
  with `loadSettings`/`saveSettings` (sync via `ipcRenderer.sendSync`),
  `setWindowMode`, `quit`.
- **ElectronPersistence** (`src/state/electron-persistence.ts`, TESTABLE):
  implements `SettingsPersistence` over an injected `ElectronApi`; `getElectronApi()`
  detects `window.electronAPI`. The renderer uses it when running in Electron,
  else falls back to `LocalStoragePersistence`.
- **tsconfig.electron.json**: compiles `electron/*.ts` → `electron/dist` (CommonJS).
- **electron-builder** config in `package.json` (`build`): Windows NSIS target.

## Spec / Acceptance criteria
1. `ElectronPersistence` delegates load/save to the injected API; round-trips.
2. `getElectronApi()` returns the API when present, null otherwise (and in Node).
3. Renderer picks ElectronPersistence when `window.electronAPI` exists, else
   localStorage; Options graphics changes call `setWindowMode`; Exit calls `quit`.
4. `electron/main.ts` + `preload.ts` compile via `tsconfig.electron.json`.
5. `package.json` has electron-builder Windows config + `package` script.
6. Pure units TDD-first; app suite green; typecheck/lint/build pass; electron
   sources compile.

## Tasks
- [x] T1. **TDD** persistence: `tests/state/electron-persistence.test.ts` →
  `src/state/electron-persistence.ts`.
- [x] T2. `electron/main.ts` + `electron/preload.ts` (glue).
- [x] T3. `tsconfig.electron.json`; `package.json` main/scripts/build config +
  electron, electron-builder devDeps.
- [x] T4. Wire `src/main.ts`: choose persistence by environment; apply window mode
  via IPC; Exit via `quit`.

## Validation result (2026-06-19)
- `pnpm test` → 111/111 passing (+4 electron-persistence).
- `pnpm typecheck`/`lint`/`build` → clean.
- **BLOCKED (environment, not code):** `electron` + `electron-builder` did not
  install — `pnpm install` fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE` (TLS
  interception by a corporate proxy/AV). So `pnpm electron:build` cannot resolve
  the `electron` types and the `.exe` was not produced here. User opted to install
  on their own machine/network. Code + config are complete; once electron installs,
  `pnpm electron:build` and `pnpm package` should run unchanged.

## Validation steps
1. `pnpm test` → green (incl. electron-persistence).
2. `pnpm typecheck`/`lint`/`build` → clean.
3. `pnpm electron:build` → electron TS compiles to `electron/dist`.
4. (manual, user machine) `pnpm electron:start` runs the app in a window;
   `pnpm package` produces `release/*.exe` (NSIS installer).

## Packaging verified (2026-06-20)
- After installing electron/electron-builder: `pnpm electron:build` compiles clean.
- `pnpm package` produced `release/ThreeJS Game Setup 0.1.0.exe` (NSIS, ~80 MB) and
  `release/win-unpacked/ThreeJS Game.exe` (Electron 33.4.11, win x64).
- Launching `win-unpacked/ThreeJS Game.exe` runs with exit 0, no startup errors.
- Added `author` to package.json (silences electron-builder warning). App icon not
  set yet (uses default Electron icon) — optional polish.

## Status: DONE (.exe built and runs)
