// editor — TransformControls, selection, gizmos. DEV ONLY, excluded from prod build.
// Import only behind `import.meta.env.DEV` (dynamic import) so Vite drops it from
// the production bundle.
export * from './selection-manager';
export * from './serialize-scene';
export * from './editor-controller';
