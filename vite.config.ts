import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The repository keeps its visual library in assets/; Vite publishes it as
  // static files (textures, attribution, checksums) for both dev and build.
  base: './',
  publicDir: 'assets',
  build: {
    target: 'es2022',
    sourcemap: true,
    // Three.js is the main runtime and gzips to roughly 150 kB.
    chunkSizeWarningLimit: 700,
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
