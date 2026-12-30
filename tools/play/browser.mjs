// Shared by every play-through: serves the build and opens it on a pretend phone.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../dist/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

export async function serve() {
  const s = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(q.url.split('?')[0])); const f = join(root, p === '/' ? 'index.html' : p);
    try { const b = await readFile(f); r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); /* Real hosts squeeze text. */ if (/js|css|html/.test(extname(f))) { r.setHeader('content-encoding', 'gzip'); r.end(gzipSync(b)); } else r.end(b); } catch { r.statusCode = 404; r.end(); }
  });
  await new Promise((ok) => s.listen(0, ok));
  return { url: `http://localhost:${s.address().port}/`, close: () => s.close() };
}

export const SIZES = { small: { width: 360, height: 640 }, se: { width: 375, height: 667 }, phone: { width: 390, height: 844 }, big: { width: 430, height: 932 }, land: { width: 844, height: 390 } };

export async function open(url, { size = 'phone', query = '?debug&seed=7', scale = 1 } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: SIZES[size], hasTouch: true, isMobile: true, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url + query);
  await page.waitForSelector('#wait.gone', { state: 'attached', timeout: 60000 });
  return { browser, ctx, page, errors };
}

/** Real touch input through the browser's own pipeline. */
export async function touch(page) {
  const c = await page.context().newCDPSession(page);
  const send = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return {
    down: (x, y) => send('touchStart', [{ x, y }]),
    move: (x, y) => send('touchMove', [{ x, y }]),
    up: () => send('touchEnd', []),
    async flick(x, y, dx, dy, ms = 120) {
      const n = 8;
      await send('touchStart', [{ x, y }]);
      for (let i = 1; i <= n; i++) { await new Promise((r) => setTimeout(r, ms / n)); await send('touchMove', [{ x: x + (dx * i) / n, y: y + (dy * i) / n }]); }
      await send('touchEnd', []);
    },
  };
}
