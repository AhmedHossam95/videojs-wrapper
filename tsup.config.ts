import { defineConfig } from 'tsup';

export default defineConfig([
  // Modern build for apps with their own bundler (video.js stays a dependency).
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    external: ['video.js'],
  },
  // Single-file TV/legacy build: core-js + video.js bundled, then downleveled by Babel (scripts/legacy.mjs).
  {
    entry: { 'videojs-wrapper.tv': 'src/legacy.ts' },
    format: ['iife'],
    globalName: 'VideojsWrapper',
    target: 'es2017',
    minify: false,
    sourcemap: false,
    noExternal: [/.*/],
    outExtension: () => ({ js: '.js' }),
    onSuccess: 'node scripts/legacy.mjs',
  },
]);
