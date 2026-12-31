// Plays the build as its real host serves it: the counter, offline, two tabs, feedback and headers.
// `node tools/play/home.mjs [folder for pictures] pages` plays it as GitHub Pages serves it: files only, in a folder, the counter elsewhere.
// Without `pages` it needs `npx wrangler dev --port 8788 --local-protocol https` running in this folder. Pretends to be at the game's own address.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SIZES, touch } from './browser.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const pages = process.argv[3] === 'pages', HOST = pages ? 'kraktbott.github.io' : 'strangewaters.example.workers.dev', dir = pages ? '/strangewaters' : '', at = `https://${HOST}:${pages ? 8789 : 8788}${dir}`, shots = process.argv[2];
if (pages) {
  const tmp = mkdtempSync(join(tmpdir(), 'sw-')), root = new URL('../../dist', import.meta.url).pathname;
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${HOST}`, '-keyout', `${tmp}/k`, '-out', `${tmp}/c`], { stdio: 'ignore' });
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
  createServer({ key: readFileSync(`${tmp}/k`), cert: readFileSync(`${tmp}/c`) }, (q, r) => {
    const u = q.url.split('?')[0];
    if (u === dir) { r.writeHead(301, { location: `${dir}/` }); r.end(); return; }
    const f = u.endsWith('/') ? `${u}index.html` : u;
    try { if (!f.startsWith(`${dir}/`)) throw 0; const b = readFileSync(root + f.slice(dir.length)); r.writeHead(200, { 'content-type': types[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); r.end(b); } catch { r.writeHead(404); r.end('404'); }
  }).listen(8789).unref();
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--host-resolver-rules=MAP ${HOST} 127.0.0.1`, '--proxy-server=direct://', /* this machine's own certificate */ '--ignore-certificate-errors'] });
const fail = (m) => { throw new Error(m); };
const ctx = await browser.newContext({ viewport: SIZES.phone, hasTouch: true, isMobile: true });
// A phone that can share, so what it is handed can be looked at.
await ctx.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.shared = { text: d.text, files: d.files?.length ?? 0, title: d.title, url: d.url }; }; });
const errors = [], sent = [];
const watch = (page) => { page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('request', (q) => { if (q.url().endsWith('/count')) sent.push([q.postData(), Object.keys(q.headers())]); }); };
const ready = (p) => p.waitForSelector('#wait.gone', { state: 'attached', timeout: 60000 });
const totals = async () => { const p = await ctx.newPage(); const r = await p.goto(`${at}/counts`); const t = (await p.innerText('body')).replace(/\s+/g, ' '); await p.close(); return [r.status(), t]; };
// On Pages the counter lives elsewhere. Stand in for it, with the answer it gives.
if (pages) await ctx.route('https://*.workers.dev/**', (r) => r.fulfill({ status: 204, headers: { 'access-control-allow-origin': `https://${HOST}:8789` } }));
const before = pages ? null : await totals();
const page = await ctx.newPage(); watch(page);
const res = await page.goto(`${at}/`); await ready(page);
if (!pages && !res.headers()['content-security-policy']) fail('no security headers');
await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 60000 });
const kept = await page.evaluate(async () => (await (await caches.open('strange-waters')).keys()).length);
console.log('kept for offline', kept, 'sent', JSON.stringify(sent));
if (sent[0]?.[0] !== 'new,visit,day' || sent.length !== 1) fail('the first visit was not counted once');
if (sent[0][1].includes('cookie')) fail('a cookie went with it');
if (!pages) { const after = await totals(); console.log(after[0], after[1].slice(0, 260)); if (before[1] === after[1]) fail('the totals did not move'); }
// Without a connection.
await ctx.setOffline(true);
await page.reload(); await ready(page);
if (shots) await page.screenshot({ path: `${shots}/offline.png` });
await ctx.setOffline(false);
if (errors.some((e) => !/Failed to load|ERR_INTERNET/.test(e))) fail(errors.join('\n'));
errors.length = 0;
// The same lake in two tabs. The older one must take up the newer lake, not write over it.
await page.evaluate(() => dispatchEvent(new Event('pagehide')));
const two = await ctx.newPage(); watch(two); await two.goto(`${at}/`); await ready(two);
await two.evaluate(() => { dispatchEvent(new Event('pagehide')); const s = JSON.parse(localStorage.getItem('strange-waters')); s.coins = 77; s.fish.minnow = { n: 1, first: { kg: 0.01, at: 1, m: { spot: 'dock', depth: 'middle', time: 'dusk', weather: 'clear', bait: 'worm', moon: 'half' } }, best: { kg: 0.01, at: 1, m: { spot: 'dock', depth: 'middle', time: 'dusk', weather: 'clear', bait: 'worm', moon: 'half' } } }; localStorage.setItem('strange-waters', JSON.stringify(s)); });
await page.bringToFront();
await Promise.all([page.waitForNavigation({ timeout: 20000 }), page.evaluate(() => dispatchEvent(new Event('pagehide')))]);
await ready(page);
if ((await page.evaluate(() => JSON.parse(localStorage.getItem('strange-waters')).coins)) !== 77) fail('an old tab wrote over a newer lake');
await two.close();
// An icon on the home screen that opens to an empty lake offers the way back.
{
  const c3 = await browser.newContext({ viewport: SIZES.small, hasTouch: true, isMobile: true }), p = await c3.newPage(), was = sent.length; watch(p);
  await p.addInitScript(() => { const m = matchMedia.bind(window); window.matchMedia = (q) => (q.includes('standalone') ? { matches: true, addEventListener() {} } : m(q)); });
  await p.goto(`${at}/`); await ready(p); await p.waitForSelector('#prompt.show', { timeout: 20000 }); await p.waitForTimeout(600);
  if (shots) await p.screenshot({ path: `${shots}/icon.png` });
  if (sent.length !== was) fail('an empty icon was counted');
  await p.tap('#p-bring'); await p.waitForTimeout(400);
  if (!(await p.getByText('Bring a lake here').isVisible())) fail('no way to bring a lake to the icon');
  if (shots) await p.screenshot({ path: `${shots}/bring.png` });
  await c3.close();
}
// The book, and the way to the feedback page.
await page.waitForSelector('#bar.show', { timeout: 20000 });
await page.tap('#b-book'); await page.waitForTimeout(400);
// A picture carries the way in, and nothing about the lake.
await page.getByRole('button', { name: 'Minnow', exact: false }).first().tap(); await page.waitForTimeout(300);
await page.getByText('Make a picture', { exact: false }).tap(); await page.getByText('Send it to someone').waitFor({ timeout: 15000 });
if (shots) await page.screenshot({ path: `${shots}/picture.png` });
await page.getByText('Send it to someone').tap(); await page.waitForTimeout(200);
const shared = await page.evaluate(() => window.shared);
if (shared.files !== 1 || shared.text !== `Do you know what this is? https://${HOST}${dir}/`) fail(`shared: ${JSON.stringify(shared)}`);
if ((await page.evaluate(() => JSON.parse(localStorage.getItem('strange-waters')).learned.sent)) !== 1) fail('a sent picture was not noted');
await page.tap('#close'); await page.waitForTimeout(200); await page.locator('.back').tap(); await page.waitForTimeout(200);
await page.getByText('Say how it went').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
if (shots) await page.screenshot({ path: `${shots}/book.png` });
await page.getByText('Say how it went').tap(); await page.waitForURL(/feedback/);
await page.getByText('Most days').tap(); await page.locator('textarea').nth(1).fill('The heron.');
const out = await page.inputValue('#out');
if (!out.includes('Most days') || !out.includes('The heron.') || !out.includes('1 of 30 fish')) fail(`message: ${out}`);
if (/seed|\d{8,}/.test(out)) fail('the message gives something away');
if (shots) await page.screenshot({ path: `${shots}/feedback.png`, fullPage: true });
await page.reload(); if (!(await page.inputValue('#out')).includes('The heron.')) fail('answers were forgotten');
if (errors.length) fail(errors.join('\n'));
// A message changed by hand stays changed, whatever else is touched.
await page.fill('#out', 'My own words.'); await page.getByText('A few times').tap(); await page.reload();
if ((await page.inputValue('#out')) !== 'My own words.') fail('a message changed by hand was written over');
await page.tap('#rewrite'); if (!(await page.inputValue('#out')).includes('A few times')) fail('the message could not be written again');
if (errors.length) fail(errors.join('\n'));
// A phone that will not save says so, and an icon with an empty lake is not counted.
{
  const c4 = await browser.newContext({ viewport: SIZES.small, hasTouch: true, isMobile: true }), p = await c4.newPage(); watch(p);
  await p.goto(`${at}/?debug&keep&seed=5`); await ready(p); await p.waitForTimeout(500);
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; const m = { spot: 'dock', depth: 'middle', time: 'dusk', weather: 'clear', bait: 'worm', moon: 'half' }; sw.world.save.fish.minnow = { n: 1, first: { kg: 0.01, at: 1, m }, best: { kg: 0.01, at: 1, m } }; dispatchEvent(new Event('pagehide')); });
  await p.waitForFunction(() => /will not let the game save/.test(document.getElementById('hint').textContent), null, { timeout: 5000 });
  if (shots) await p.screenshot({ path: `${shots}/nosave.png` });
  await c4.close();
}
console.log(out); console.log('home ok'); await browser.close(); void touch;
