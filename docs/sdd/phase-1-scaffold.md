# SDD — Phase 1: Scaffold & Test Pipeline

> Right-sized SDD. Design comes from `docs/ROADMAP.md` (§3, §4). This document
> captures the concrete spec, task list and validation for Phase 1 only.

## Objective
Stand up a reusable Three.js + TypeScript project skeleton with a working test
pipeline, so every later phase can be built TDD-first.

## Spec / Acceptance criteria
1. **Tooling**: Vite + TypeScript (strict) + Vitest + ESLint + Prettier installed
   and configured.
2. **Scripts** in `package.json`: `dev`, `build`, `preview`, `test`, `test:watch`,
   `lint`, `format`, `typecheck`.
3. **Structure** matches ROADMAP §4 (`src/core`, `input`, `audio`, `serialization`,
   `state`, `ui`, `editor`, `runtime`, `maps`; plus `electron/`, `tests/`).
4. **Strict TS**: `strict: true`, `noUncheckedIndexedAccess`, `noImplicitOverride`.
5. **Smoke test (TDD)**: a pure utility (`clamp`) has a failing test first, then a
   passing implementation. `npm test` is green.
6. **Build works**: `npm run build` emits a production bundle without errors.
7. **Dev boots**: a minimal `index.html` + `src/main.ts` renders a Three.js scene
   (proves the renderer/bundler chain end to end).
8. **Lint/format clean**: `npm run lint` and `npm run typecheck` pass.

## Tasks
- [x] T1. `package.json` with deps (three) + devDeps (vite, typescript, vitest,
  eslint, prettier, @types/three, @types/node) and scripts.
- [x] T2. `tsconfig.json` (strict, DOM) + `tsconfig.node.json` (Node configs).
- [x] T3. `vite.config.ts` + `vitest.config.ts`.
- [x] T4. ESLint (`eslint.config.js`) + Prettier (`.prettierrc.json`) + ignores.
- [x] T5. Folder structure with placeholder index barrels.
- [x] T6. **TDD**: `tests/core/math.test.ts` for `clamp`/`lerp` (RED) →
  `src/core/math.ts` (GREEN).
- [x] T7. `index.html` + `src/main.ts` minimal Three.js bootstrap (rotating cube,
  resize handling) to validate dev/build.
- [x] T8. `.gitignore`, `README.md` quickstart, `.editorconfig`.

## Validation steps
1. `npm install` succeeds.
2. `npm test` → green (clamp suite).
3. `npm run typecheck` → no errors.
4. `npm run lint` → no errors.
5. `npm run build` → bundle emitted.
6. (manual) `npm run dev` → cube renders.

## Validation result (2026-06-19)
- `pnpm test` → 7/7 passing.
- `pnpm typecheck` (app + node configs) → no errors.
- `pnpm lint` → clean.
- `pnpm build` → bundle emitted (7 modules, ~117 kB gzip).
- Package manager: **pnpm** (pnpm-lock.yaml). Fix applied during validation:
  split `tsconfig.node.json` for Node-context config files + added `@types/node`.

## Status: DONE
