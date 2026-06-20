# Three.js Game Boilerplate

Reusable 3D game base built on **Three.js + TypeScript**, with an in-editor
transform tool, remappable input (keyboard/mouse + gamepad), audio, main menu &
options, and **Electron** packaging to a Windows `.exe` for Steam.

> Full plan and phase status: [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Quickstart

```bash
npm install      # install dependencies
npm run dev      # start the dev server (rotating cube smoke scene)
npm test         # run the Vitest suite
npm run build    # type-check + production bundle into dist/
npm run lint     # ESLint
npm run format   # Prettier
```

## Desktop build (Electron → Windows `.exe`)

The renderer is packaged with Electron and shipped as an NSIS installer.

```bash
pnpm electron:build   # compile electron/main.ts + preload.ts -> electron/dist
pnpm electron:start    # build the renderer, compile electron, run the app in a window
pnpm package           # build everything and produce release/*.exe (NSIS installer)
```

- Settings persist to Electron's `userData/settings.json` when packaged (the
  browser falls back to `localStorage`).
- Resolution and window mode (fullscreen / borderless / windowed) are applied to
  the native `BrowserWindow` over IPC from the Options screen.
- The in-app editor is excluded from the production bundle, so it never ships.

> Requires `electron` and `electron-builder` (devDependencies). If `pnpm install`
> fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, your network is intercepting TLS;
> trust your corporate root CA via `NODE_EXTRA_CA_CERTS` (or install on an
> unproxied network) before installing.

### Build targets

```bash
pnpm package:dir   # only release/win-unpacked/ (fastest, runnable folder)
pnpm package       # NSIS installer + a single portable .exe (no install needed)
```

## 3D models (glTF / GLB)

Maps can reference glTF/GLB models alongside primitives (map schema v2; v1 maps
still load via migration).

1. Drop a `.glb` / `.gltf` in [`public/models/`](public/models/).
2. Add a `model` object to a map:

```json
{ "id": "tree", "type": "model", "asset": "models/tree.glb",
  "transform": { "position": [0, 0, 0], "rotation": [0, 0, 0], "scale": [1, 1, 1] } }
```

3. Build the scene with a `ResourceManager` (preloads + caches, with progress):

```ts
import { ResourceManager, GltfModelLoader, disposeObject3D } from '@/assets';
import { loadGameScene } from '@/runtime';

const resources = new ResourceManager(new GltfModelLoader());
await loadGameScene(sceneManager, map, resources, (loaded, total) => {
  // drive a loading bar
});
```

> **Memory:** Three.js does not free GPU resources automatically. Call
> `resources.dispose()` (frees model templates) and `disposeObject3D(obj)` for
> objects you remove, when tearing down a scene/level.

## Steam (optional)

Steam support is pluggable — the game runs with or without it. To enable:

1. `pnpm add steamworks.js`
2. Set the App ID: `STEAM_APP_ID=<your-app-id>` (use `480` / Spacewar to test).
3. Run with the Steam client open.

The Steam SDK runs in the Electron main process ([electron/main.ts](electron/main.ts),
guarded `require` + IPC); the renderer uses a `SteamService`
([src/runtime/steam-service.ts](src/runtime/steam-service.ts)) that falls back to a
no-op when Steam is unavailable. Achievements unlock via
`steam.unlockAchievement(name)`; the Steam overlay is enabled automatically.

## Project structure

```
src/
  core/          pure engine (loop, fixed timestep, scene graph, math) — testable without DOM
  input/         action-based input: keyboard/mouse + gamepad, rebinding
  audio/         AudioManager: master/music/SFX buses over THREE.Audio
  serialization/ save/load map as JSON
  state/         app state machine (menu/playing/paused/options)
  ui/            main menu + options screens
  editor/        TransformControls gizmos — DEV ONLY, excluded from prod build
  runtime/       the shipped game: loads map JSON, no editor
  maps/          map definitions (test map lives here)
electron/        main process + packaging (Phase 9)
tests/           Vitest suites
docs/            roadmap & SDD phase notes
```

## Status

Phase 1 (scaffold & test pipeline) complete. See the roadmap for the rest.
