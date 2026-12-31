import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes the offline worker with a list of everything in the build. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  closeBundle() {
    const files = Object.fromEntries(readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.name.startsWith('_') && f.name !== 'sw.js')
      .map((f) => `${f.parentPath}/${f.name}`.replace(/\\/g, '/')).sort().map((p) => [p.slice(5), createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 10)]));
    writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('/*FILES*/ {}', JSON.stringify(files)));
  },
});

// Relative base so the build runs from any folder or preview host.
export default defineConfig({ base: './', plugins: [offline()], build: { target: 'es2020', assetsInlineLimit: 0, modulePreload: false, rolldownOptions: { input: ['index.html', 'feedback.html'] } } });
