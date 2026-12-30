import { defineConfig } from 'vite';
// Relative base so the build runs from any folder or preview host.
export default defineConfig({ base: './', build: { target: 'es2020', assetsInlineLimit: 0, modulePreload: false } });
