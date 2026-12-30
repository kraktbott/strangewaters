// Paints every sprite in headless Chromium and writes webp files to public/art.
// Usage: node tools/art/build.mjs [name ...]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('.', import.meta.url).pathname, out = new URL('../../public/art/', import.meta.url).pathname;
const only = process.argv.slice(2);
const srv = createServer(async (q, s) => {
  if (q.url === '/') { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html>'); }
  try { s.setHeader('content-type', 'text/javascript'); s.end(await readFile(here + q.url.slice(1))); } catch { s.statusCode = 404; s.end(); }
}).listen(0);
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await p.goto(`http://localhost:${srv.address().port}/`);
const world = await import('../../src/config/world.ts');
await p.evaluate((w) => { window.WORLD = w; }, { SHORE: world.SHORE, LANDMARKS: world.LANDMARKS, MAP_H: world.MAP_H });
await mkdir(out, { recursive: true });
const names = await p.evaluate(async () => { const m = { ...(await import('/fish2.js')).FISH, ...(await import('/icons.js')).SCENE }; window.m = m; return Object.keys(m); });
for (const n of names.filter((n) => !only.length || only.includes(n))) {
  const url = await p.evaluate((n) => window.m[n]().toDataURL(n === 'icon' ? 'image/png' : 'image/webp', 0.86), n);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(`${out}${n}.${n === 'icon' ? 'png' : 'webp'}`, buf);
  console.log(n, (buf.length / 1024).toFixed(0) + ' KB');
}
await b.close(); srv.close();
