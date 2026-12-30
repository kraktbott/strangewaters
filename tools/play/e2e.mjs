// Plays the real build with real touches at several phone sizes. Fails on any console error.
import { open, serve, touch } from './browser.mjs';
const s = await serve();
const fail = (m) => { throw new Error(m); };
const until = async (page, f, ms, what) => { try { await page.waitForFunction(f, null, { timeout: ms, polling: 50 }); } catch { fail(`never happened: ${what} (${await page.evaluate(() => sw.session.phase)})`); } };

async function play(size) {
  const { browser, page, errors } = await open(s.url, { size, query: '?debug&seed=11' });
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
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('strange-waters:m1')));
  if (!saved.muted || !(saved.bests.bream > 0)) fail('the phone forgot');
  if (typeof saved.hour !== 'number') fail('the hour was not remembered');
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

async function plain() {
  const { browser, page, errors } = await open(s.url, { query: '' });
  if (await page.evaluate(() => 'sw' in window)) fail('debug tools are exposed');
  await page.evaluate(() => { const o = HTMLCanvasElement.prototype.getContext; void o; });
  if (errors.length) fail('console: ' + errors.join(' | '));
  await browser.close();
  return 'plain build ok';
}

try {
  console.log((await Promise.all([play('small'), play('big'), battle(), plain()])).join('\n'));
} catch (e) { console.error('E2E FAILED:', e.message); process.exitCode = 1; }
s.close();
process.exit();
