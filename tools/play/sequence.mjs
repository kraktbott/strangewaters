// Frame sequences for judging motion. node tools/play/sequence.mjs out.png cast|whip|bite|land|sexton|leap|letgo [hour] [size]
import { open, serve } from './browser.mjs';
const [, , out, what, hour = 'golden', size = 'phone'] = process.argv;
const s = await serve(), { browser, page } = await open(s.url, { size });
await page.evaluate(() => sw.rest); await page.evaluate((h) => { sw.manual(true); sw.hour(h); document.getElementById('title').className = ''; }, hour);
const fish = { land: 'lantern', sexton: 'sexton', leap: 'pike', letgo: 'bream' }[what];
await page.evaluate(([what, fish]) => {
  const s = sw.session; s.force = fish; sw.step(1, 30, false);
  const auto = () => { s.holding = !s.fight.tell && !s.fight.hard && s.fight.tension < s.fight.spec.band[1] - 0.08; };
  if (what === 'cast') { sw.input.aiming = true; sw.input.load = 0.6; sw.step(0.3, 60, false); sw.input.aiming = false; s.cast(0.7, 0.1); return; }
  s.cast(0.8, 0); while (s.phase !== 'bite') sw.step(0.05, 30, false); if (what === 'bite') return; s.press();
  if (what === 'leap') { let k = ''; for (let i = 0; i < 9000 && k !== 'shake'; i++) { auto(); sw.step(1 / 30, 30, 'never'); k = s.fight?.move.kind; } return; }
  for (let i = 0; i < 9000 && s.phase === 'fight'; i++) { auto(); sw.step(1 / 30, 30, 'never'); }
  if (what === 'letgo') { sw.step(3, 30, false); s.press(); document.getElementById('card').className = ''; }
}, [what, fish]);
const gap = { cast: 0.13, bite: 0.1, land: 0.22, sexton: 0.62, leap: 0.1, letgo: 0.28 }[what], shots = [];
for (let i = 0; i < 10; i++) { shots.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); await page.evaluate((g) => sw.step(g, 30, false), gap); }
const v = await browser.newPage({ viewport: { width: 1500, height: 100 } });
await v.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${shots.map((x) => `<img style="width:100%" src="data:image/jpeg;base64,${x}">`).join('')}`); await v.waitForTimeout(300);
await v.screenshot({ path: out, fullPage: true }); await browser.close(); s.close();
