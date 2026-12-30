// Plays the real build with real touches at several phone sizes. Fails on any console error.
import { open, serve, touch } from './browser.mjs';
const s = await serve();
const fail = (m) => { throw new Error(m); };
const until = async (page, f, ms, what) => { try { await page.waitForFunction(f, null, { timeout: ms, polling: 50 }); } catch { fail(`never happened: ${what} (${await page.evaluate(() => sw.session.phase)})`); } };

async function play(size) {
  const { browser, page, errors } = await open(s.url, { size, query: '?debug&keep&seed=11' });
  const { width: W, height: H } = page.viewportSize(), t = await touch(page), phase = () => page.evaluate(() => sw.session.phase);
  // A headless machine draws slowly; the smallest picture keeps the timing honest.
  await page.evaluate(() => { while (sw.renderer.lowerQuality()); sw.session.force = 'bream'; });
  await page.waitForFunction(() => document.getElementById('hint').className.includes('show'));
  // A tap is not a cast.
  await t.down(W / 2, H * 0.7); await t.up();
  if ((await phase()) !== 'ready') fail('a tap cast the line');
  await t.flick(W / 2, H * 0.8, 10, -H * 0.25);
  if (!['air', 'wait'].includes(await phase())) fail('a flick did not cast');
  await until(page, () => sw.session.phase === 'bite', 40000, 'bite');
  await t.down(W / 2, H * 0.8);
  await until(page, () => sw.session.phase === 'fight', 2000, 'hook');
  await until(page, () => ['landing', 'reveal'].includes(sw.session.phase), 20000, 'landing a small fish by just holding');
  await t.up();
  await until(page, () => document.getElementById('card').classList.contains('show'), 15000, 'catch card');
  // Words must fit the screen and stay clear of each other.
  const box = await page.evaluate(() => ['fish', 'weight', 'note', 'after'].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
  for (const [l, , r, b] of box) if (l < 0 || r > W || b > H) fail('text off screen');
  if (box[2][3] > box[3][1]) fail('note overlaps the let-go hint');
  await until(page, () => document.getElementById('after').classList.contains('show'), 15000, 'let-go hint');
  await t.down(W / 2, H * 0.6); await t.up();
  await until(page, () => sw.session.phase === 'ready', 3000, 'back to ready');
  // Two fingers, a cancelled touch, and leaving the page mid-hold.
  await t.flick(W / 2, H * 0.8, 0, -H * 0.3);
  await until(page, () => sw.session.phase === 'wait', 10000, 'second cast');
  await t.down(W / 2, H * 0.8);
  await page.evaluate(() => dispatchEvent(new Event('blur')));
  if (await page.evaluate(() => sw.session.holding)) fail('still holding after leaving');
  await t.up();
  // A swipe brings the line back without holding.
  if ((await phase()) === 'wait') {
    await t.flick(W / 2, H * 0.6, 0, H * 0.2);
    await until(page, () => sw.session.phase === 'ready', 8000, 'a swipe bringing the cast back');
  }
  await page.tap('#mute');
  if ((await page.getAttribute('#mute', 'aria-pressed')) !== 'true') fail('mute did not take');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('strange-waters')));
  if (!saved.muted || !(saved.fish.bream?.n > 0)) fail('the phone forgot');
  if (!(saved.last > 0)) fail('the hour was not remembered');
  if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)) fail('page scrolls');
  if (errors.length) fail('console: ' + errors.join(' | '));
  await browser.close();
  return `${size} ok`;
}

/** A big fish by real touch: first lost by just holding, then won by answering its warnings. */
async function battle() {
  const { browser, page, errors } = await open(s.url, { size: 'se', query: '?debug&seed=5' });
  const { width: W, height: H } = page.viewportSize(), t = await touch(page);
  await page.evaluate(() => { while (sw.renderer.lowerQuality()); sw.session.force = 'pike'; });
  const hook = async () => {
    await t.flick(W / 2, H * 0.8, 0, -H * 0.3);
    await until(page, () => sw.session.phase === 'bite', 30000, 'big bite');
    await t.down(W / 2, H * 0.8);
    await until(page, () => sw.session.phase === 'fight', 2000, 'big hook');
  };
  await hook();
  await until(page, () => sw.session.phase === 'lost', 40000, 'losing by holding on');
  await t.up();
  const says = await page.textContent('#hint');
  if (!says.includes('Let go before it pulls')) fail(`a lost fish did not say why: ${says}`);
  await until(page, () => sw.session.phase === 'ready', 15000, 'ready after a loss');
  await hook();
  let down = true;
  while (true) {
    const f = await page.evaluate(() => { const f = sw.session.fight; return { p: sw.session.phase, pull: !!f && (f.tell !== null || f.hard), high: !!f && f.tension > f.spec.band[1] - 0.12 }; });
    if (f.p !== 'fight') { if (f.p === 'lost') fail('answering every warning still lost the fish'); break; }
    const want = !f.pull && !f.high;
    if (want !== down) { await (want ? t.down(W / 2, H * 0.8) : t.up()); down = want; }
    await new Promise((r) => setTimeout(r, 25));
  }
  if (down) await t.up();
  await until(page, () => document.getElementById('card').classList.contains('show'), 20000, 'big catch card');
  if (errors.length) fail('console: ' + errors.join(' | '));
  await browser.close();
  return 'big fish ok';
}

/** The lake around the rod: buttons, bottle, papers, map, bait, sitting, and coming back later. */
async function lake(size) {
  const { browser, page, errors, ctx } = await open(s.url, { size, query: '?debug&keep&seed=23' });
  const heard = []; page.on('console', (m) => heard.push(m.text()));
  const { width: W, height: H } = page.viewportSize(), t = await touch(page), ev = (f, a) => page.evaluate(f, a);
  const shows = (sel, what) => until(page, `document.querySelector('${sel}')?.className.includes('show')`, 9000, what);
  const fits = async (what) => { const bad = await ev(() => [...document.querySelectorAll('#sheet.show button, #news.show button, #news.show .words, #bar.show button')].filter((b) => !b.hidden && b.offsetParent && !b.closest('#body')).map((b) => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).map(([n]) => n)); if (bad.length) fail(`${what}: off screen: ${bad}`); };
  await ev(() => { while (sw.renderer.lowerQuality()); });
  // Nothing but the lake until there is something to put in the book.
  if (await ev(() => document.getElementById('bar').className.includes('show'))) fail('buttons before the first fish');
  await ev(() => { const w = sw.world, m = { kg: 0.4, at: w.time, m: w.moment(12) }; for (const id of ['minnow', 'bream', 'penny', 'rudd', 'trout', 'carp', 'loaf']) w.save.fish[id] = { n: 1, first: m, best: m }; w.save.sinceBottle = 9; w.maybeBottle(); });
  await shows('#bar', 'buttons');
  await until(page, () => sw.scene.bottleAt() && sw.scene.bottleAt()[0] < innerWidth * 0.5, 12000, 'the bottle drifting in');
  const b = await ev(() => sw.scene.bottleAt());
  await t.down(b[0], b[1]); await t.up();
  await shows('#news', 'a paper'); await fits('paper');
  await page.tap('#news .main');
  await until(page, () => sw.world.save.papers.length === 1 && !sw.panels.open, 4000, 'keeping the paper');
  // A flick that starts on a button is a cast, not a press.
  await shows('#bar', 'buttons again');
  const btn = await ev(() => { const r = document.getElementById('b-book').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await t.flick(btn[0], btn[1], 40, -H * 0.3);
  await until(page, () => ['air', 'wait'].includes(sw.session.phase), 1500, 'a flick from a button');
  if (await ev(() => !!sw.panels.open)) fail('the flick opened a panel too');
  await until(page, () => sw.session.phase === 'wait', 6000, 'the splash');
  await t.flick(W / 2, H * 0.5, 0, H * 0.2);
  await until(page, () => sw.session.phase === 'ready', 9000, 'reeling in');
  await shows('#bar', 'buttons after reeling in');
  await page.tap('#b-book'); await shows('#sheet', 'the book'); await fits('book');
  if ((await page.locator('.tile').count()) !== 30) fail('the book has the wrong number of fish');
  await page.tap('.tab:nth-child(2)'); if ((await page.locator('.sheet').count()) !== 1) fail('the paper is not in the book');
  await page.tap('.tab:nth-child(1)'); await page.tap('.tile.met'); await page.waitForSelector('.portrait'); await page.tap('.back');
  await page.tap('#close');
  // Row somewhere. No boat yet: only the path.
  const place = (x, y) => ev(([x, y]) => { const r = document.querySelector('canvas.map').getBoundingClientRect(); return [r.left + x * r.width, r.top + (y / 1.3) * r.height]; }, [x, y]);
  const map = async (x, y) => { await shows('#bar', 'buttons'); await page.tap('#b-map'); await shows('#sheet', 'the map'); await page.waitForTimeout(300); const p = await place(x, y); await t.down(...p); await t.up(); await page.waitForTimeout(80); };
  await map(0.42, 0.62);
  if (!(await page.textContent('.where')).includes('boat')) fail('no word about needing a boat');
  const q = await place(0.2, 0.98); await t.down(...q); await t.up(); await page.tap('.foot .main');
  await until(page, () => sw.world.save.spot === 'reeds' && !sw.panels.open, 9000, 'walking to the reeds');
  await ev(() => { sw.world.save.gear.boat = true; });
  await map(0.42, 0.62); await fits('map');
  // A pencil line snaps to landmarks and counts strokes.
  const m1 = await place(0.055, 0.69), m2 = await place(0.94, 0.55);
  await t.down(...m1); for (let i = 1; i <= 8; i++) await t.move(m1[0] + (m2[0] - m1[0]) * i / 8, m1[1] + (m2[1] - m1[1]) * i / 8); await t.up();
  const line = await ev(() => sw.world.save.pencil[0]);
  if (!line || line[0] !== 0.055 || line[2] !== 0.94) fail('the pencil did not find the landmarks');
  await page.tap('.foot .main');
  await until(page, () => sw.world.save.spot === 'still' && !sw.panels.open, 9000, 'rowing out');
  // Sit until night.
  await shows('#bar', 'buttons'); await page.tap('#b-sit'); await shows('#sheet', 'sitting'); await fits('sit');
  await page.tap('.chip:nth-child(4)'); await page.tap('#body .main');
  await until(page, () => sw.world.sitting, 2000, 'sitting');
  await until(page, () => !sw.world.sitting && sw.world.sky.time === 'night', 40000, 'night');
  // A tap gets up early, and does not cast.
  await shows('#bar', 'buttons'); await page.tap('#b-sit'); await page.tap('#body .main'); await until(page, () => sw.world.sitting, 2000, 'sitting again');
  await t.down(W / 2, H * 0.5); await t.up();
  if (await ev(() => !!sw.world.sitting || sw.session.phase !== 'ready')) fail('a tap did not end the sitting');
  // Finding a hidden place and naming it: one tap must be enough.
  await ev(() => { sw.world.save.gear.line = true; sw.world.arrive(sw.world.lake.hidA); });
  await shows('#news', 'finding a place');
  await page.tap('#news input'); await page.keyboard.type('Gran’s <b>🍏</b>'); await page.waitForTimeout(400);
  await page.tap('#news .main');
  await until(page, () => sw.world.save.names.hidA === 'Gran’s <b>🍏</b>', 2500, 'the first tap saving the name');
  await until(page, () => document.querySelector('#news.show h2')?.textContent === 'Silver thimble', 4000, 'what was found there');
  await page.tap('#news .main');
  // Come back later: same lake, same place.
  const before = await ev(() => ({ seed: sw.world.save.seed, papers: sw.world.save.papers, spot: sw.world.save.spot, t: sw.world.time, lake: [sw.world.lake.hidA, sw.world.lake.hidB].flat().map((v) => v.toFixed(3)), needs: Object.values(sw.world.lake.needs).map((n) => JSON.stringify(n)) }));
  const text = await ev(() => document.documentElement.outerHTML + location.href);
  for (const secret of [...before.lake, ...before.needs]) if (text.includes(secret) || heard.some((h) => h.includes(secret))) fail('an answer showed up in the page or console');
  await page.waitForTimeout(300); await page.reload(); await page.waitForSelector('#wait.gone', { state: 'attached' });
  const after = await ev(() => ({ seed: sw.world.save.seed, papers: sw.world.save.papers, spot: sw.world.save.spot, t: sw.world.time }));
  if (after.seed !== before.seed || after.spot !== before.spot || after.papers.join() !== before.papers.join() || after.t < before.t) fail('the lake forgot');
  if (errors.length) fail('console: ' + errors.join(' | '));
  void ctx; await browser.close();
  return `lake ${size} ok`;
}

async function plain() {
  const { browser, page, errors } = await open(s.url, { query: '' });
  if (await page.evaluate(() => 'sw' in window)) fail('debug tools are exposed');
  await page.evaluate(() => { const o = HTMLCanvasElement.prototype.getContext; void o; });
  if (errors.length) fail('console: ' + errors.join(' | '));
  await browser.close();
  return 'plain build ok';
}

try {
  console.log((await Promise.all(process.argv[2] === 'lake' ? [lake('small'), lake('big')] : process.argv[2] === 'rod' ? [play('small'), play('big'), battle(), plain()] : [play('small'), play('big'), battle(), plain(), lake('small'), lake('big')])).join('\n'));
} catch (e) { console.error('E2E FAILED:', e.message); process.exitCode = 1; }
s.close();
process.exit();
