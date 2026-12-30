// Any set of moments as one contact sheet. node tools/play/look.mjs out.png size columns step...
// A step is code run in the page; "|" separates steps, and each ends in one picture.
import { open, serve } from './browser.mjs';
const [, , out, size = 'phone', cols = '4', ...steps] = process.argv;
const s = await serve(), { browser, page, errors } = await open(s.url, { size, query: `?debug&seed=${process.env.SEED ?? 7}` });
await page.evaluate(() => sw.rest);
await page.evaluate(() => {
  sw.manual(true); document.getElementById('title').className = ''; document.getElementById('title').style.display = 'none';
  const w = sw.world, s = w.save;
  window.w = w; window.s = s;
  window.go = (spot) => { s.gear = { boat: true, line: true }; if (spot === 'hidA' || spot === 'hidB') { s.names.hidA ??= 'The Orchard'; if (spot === 'hidB') s.names.hidB ??= 'The Lane'; } w.arrive(w.places().find((p) => p.spot === spot).at); w.news.length = 0; };
  window.fake = (ids) => { for (const id of ids) { const m = { kg: 0.4, at: w.time, m: w.moment(12) }; s.fish[id] = { n: 3, first: m, best: m }; } };
  window.papers = (n) => { for (let i = 0; i < n; i++) { const p = w.nextPaper(); if (!p) break; s.bottle = p.id; w.openBottle(); } w.news.length = 0; };
  Object.assign(s.learned, { cast: 9, hook: 9, land: 9, battle: 9, back: 9, quiet: 9, safe: 1, pyke: 1 });
  window.moor = async (id) => { await Promise.all([`s_${id}`, 'marker', 'p_pyke', 'p_wren', 'p_alder', 'rower'].map(sw.add)); w.moor(id); w.news.length = 0; };
  window.wait = (sec = 1) => sw.step(sec, 30, 'never');
  window.tap = (sel, i = 0) => document.querySelectorAll(sel)[i].click();
  // Hooks, fights and lands one fish, then looks at it.
  window.show = async (id, sec = 6) => {
    const q = sw.session; let n = 0;
    await sw.add(id);
    if (q.phase === 'reveal') { q.press(); while (q.phase !== 'ready' && n++ < 200) wait(0.1); }
    w.news.length = 0; q.force = id; q.cast(0.8, 0);
    for (n = 0; q.phase !== 'bite' && n < 900; n++) wait(0.1);
    q.press();
    for (n = 0; q.phase === 'fight' && n < 5000; n++) { q.holding = !q.fight.tell && !q.fight.hard && q.fight.tension < q.fight.spec.band[1] - 0.08; wait(1 / 30); }
    q.holding = false; wait(sec);
  };
});
const shots = [];
for (const st of steps) {
  await page.evaluate((c) => (0, eval)(`(async () => { ${c} })()`), st);
  await page.waitForTimeout(500);
  await page.evaluate(() => sw.step(0.4, 30, false));
  shots.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'));
}
const v = await browser.newPage({ viewport: { width: 1600, height: 100 } });
await v.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px">${shots.map((x) => `<img style="width:100%" src="data:image/jpeg;base64,${x}">`).join('')}`);
await v.waitForTimeout(300); await v.screenshot({ path: out, fullPage: true });
if (errors.length) console.log('ERRORS', errors.slice(0, 5));
await browser.close(); s.close();
