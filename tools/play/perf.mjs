// Load time on a slow phone, and how much work each frame asks of the processor.
import { open, serve, SIZES } from './browser.mjs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, kbps, rtt, cpu] of [['good 4G, mid phone', 9000, 85, 3], ['poor 4G, slow phone', 1600, 150, 4]]) {
  const ctx = await b.newContext({ viewport: SIZES.phone, isMobile: true, hasTouch: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: rtt, downloadThroughput: kbps * 125, uploadThroughput: 90000 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const t = Date.now(); await p.goto(s.url + '?debug', { waitUntil: 'commit' }); await p.waitForSelector('#wait.gone', { state: 'attached' });
  const ready = Date.now() - t, r = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => [e.name.split('/').pop(), e.transferSize]));
  console.log(`${name}: castable in ${(ready / 1000).toFixed(1)}s, ${Math.round(r.reduce((a, x) => a + x[1], 0) / 1024)} KB so far`);
  if (cpu === 4) {
    await p.evaluate(() => sw.rest);
    // Processor time only: stub the drawing calls so the software renderer doesn't count.
    console.log('  frame work, ms (drawing stubbed, 4x slower processor):', await p.evaluate(() => {
      sw.manual(true); const g = sw.renderer.gl; g.drawArrays = () => {}; const s = sw.session; s.force = 'sexton'; s.cast(1, 0); const out = {};
      const time = (n, k) => { const a = []; for (let i = 0; i < k; i++) { const t = performance.now(); sw.step(1 / 60, 60); a.push(performance.now() - t); } a.sort((x, y) => x - y); out[n] = `${a[k >> 1].toFixed(1)} typical, ${a[Math.floor(k * 0.98)].toFixed(1)} worst`; };
      time('waiting', 120); while (s.phase !== 'bite') sw.step(0.1, 60, false); s.press(); time('fighting', 240); return out;
    }));
  }
  await ctx.close();
}
await b.close(); s.close();
