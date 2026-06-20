import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

// Production build excludes the editor: it is imported behind an
// `import.meta.env.DEV` guard so tree-shaking drops it from the Steam bundle.
export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: true,
  },
});
