// Stills at key moments and hours. node tools/play/shots.mjs outDir [size] [names]
import { mkdirSync } from 'node:fs';
import { open, serve } from './browser.mjs';
const out = process.argv[2], size = process.argv[3] ?? 'phone', want = process.argv[4]?.split(',');
mkdirSync(out, { recursive: true });
const s = await serve(), { browser, page, errors } = await open(s.url, { size, scale: Number(process.env.SCALE ?? 1) });
if (process.env.SET) await page.evaluate(process.env.SET);
await page.evaluate(() => sw.rest);
await page.evaluate(() => sw.manual(true));
const go = (f, a) => page.evaluate(f, a);
const shot = async (n) => { if (!want || want.some((w) => n.startsWith(w))) await page.screenshot({ path: `${out}/${n}.png` }); };
await go(() => sw.step(1.5, 30, false)); await page.waitForTimeout(400); await shot('start');
const reset = () => go(() => { const s = sw.session; s.phase = 'ready'; s.fight = null; s.hooked = null; s.dip = 0; s.holding = false; document.getElementById('card').className = ''; document.getElementById('after').className = ''; });
for (const h of ['golden', 'dusk', 'night', 'dawn', 'day']) {
  if (want && !want.some((w) => `wait-${h}`.startsWith(w))) continue;
  await reset(); await go((h) => { sw.hour(h); sw.session.cast(0.6, -0.05); sw.step(2.2, 30, false); }, h); await shot(`wait-${h}`);
}
const fish = { minnow: 'golden', bream: 'golden', lantern: 'night', pike: 'dawn', sexton: 'dusk' };
for (const [id, h] of Object.entries(fish)) {
  if (want && !want.some((w) => [`fight-${id}`, `reveal-${id}`, `bite-${id}`].some((n) => n.startsWith(w) || w.startsWith(n)))) continue;
  await reset();
  await go(([id, h]) => { sw.hour(h); const s = sw.session; s.force = id; s.cast(0.75, 0.05); while (s.phase !== 'bite') sw.step(0.1, 30, false); sw.step(0.25, 30, false); }, [id, h]); await page.waitForTimeout(120); await shot(`bite-${id}`);
  await go(() => { const s = sw.session; s.press(); let n = 0; while (s.phase === 'fight' && s.fight.line > (window.LINE ?? 0.55) && n++ < 900) { s.holding = !s.fight.tell && !s.fight.hard && s.fight.tension < s.fight.spec.band[1] - 0.08; sw.step(0.05, 30, false); } }); await shot(`fight-${id}`);
  await go(() => { const s = sw.session; let n = 0; while (s.phase === 'fight' && n++ < 3000) { s.holding = !s.fight.tell && !s.fight.hard && s.fight.tension < s.fight.spec.band[1] - 0.08; sw.step(0.05, 30, false); } s.holding = false; }); await go(() => sw.step(0.7, 30, false)); await shot(`land-${id}`);
  await go(() => sw.step(0.55, 30, false)); await shot(`reveal-${id}-0`);
  await go((id) => sw.step(id === 'sexton' ? 1.7 : 0.6, 30, false), id); await shot(`reveal-${id}-1`);
  await go(() => sw.step(sw.session.caught.species.revealTime + 0.4, 30, false)); await page.waitForTimeout(900); await shot(`reveal-${id}-2`);
}
if (errors.length) console.log('ERRORS', errors.slice(0, 5));
await browser.close(); s.close();
