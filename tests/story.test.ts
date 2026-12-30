import { expect, test } from 'vitest';
import { lastDay } from '../src/game/tale';
import { DOCK, DOCK_M, LAST_TIME, LAST_WEATHER, PAGES, PEOPLE, SHORES, page, type ShoreId, type Who } from '../src/config/story';
import { SPECIES } from '../src/config/fish';
import { TUNING } from '../src/config/tuning';
import { inLake } from '../src/config/world';
import { fromCode, toCode } from '../src/game/code';
import { load, mend, newSave, store, swap, type Save } from '../src/game/save';
import { Session } from '../src/game/session';
import { nextTime, skyAt } from '../src/lake/clock';
import { makeRng } from '../src/rules/rng';
import { aWorld, follow } from './lakes';
import { World } from '../src/game/world';

const H = 3.6e6, NOW = 1_800_000_000_000;
const shelf = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
/** A lake with a good deal done in it. */
function lived(seed = 4) {
  const w = aWorld(seed), s = w.save, r = makeRng(seed);
  for (const x of SPECIES.slice(0, 22)) for (let i = 0; i < 3; i++) { w.onLanded({ species: x, kg: x.weight.typical * (0.7 + r()) }, w.moment(6 + r() * 24)); w.pass(400); }
  Object.assign(s, { coins: 37, gear: { boat: true, line: true }, casts: 180 }); s.own.traps = 2; s.names.hidA = 'Gran’s 🍏 place';
  for (const p of PAGES.slice(0, 12)) w.tale.add(p.id, true);
  for (let i = 0; i < 10; i++) { const p = w.nextPaper(); if (p) { s.bottle = p.id; w.openBottle(); } }
  w.trade.set(NOW); w.arrive([0.4, 0.6]); s.pencil = [[0.1, 0.2, 0.3, 0.4]];
  w.news.length = 0; w.settle();
  return w;
}

test('every place on the shore can be reached by boat, and two of them on foot', () => {
  const w = aWorld(1), ids = Object.keys(SHORES) as ShoreId[];
  expect(ids.length).toBe(7);
  for (const q of w.shores()) { expect(inLake(q.at, 0.02), q.id).toBe(true); expect(q.open).toBe(q.id === 'boathouse' || q.id === 'willow'); }
  w.save.gear.boat = true;
  for (const q of w.shores()) {
    expect(q.open).toBe(true);
    w.moor(q.id);
    expect(w.save.shore).toBe(q.id);
    // Nothing in the papers comes to the bank, whatever the sky does.
    for (const n of Object.values(w.lake.needs)) expect(w.willing({ ...w.moment(20), ...n })).toEqual([]);
    expect(w.choose(w.moment(20), []).species.called).toBeUndefined();
  }
  w.arrive(w.places()[0]!.at);
  expect(w.save.shore).toBeNull();
});

test('every page can be found, and nothing points at a page that is not there', () => {
  const given = new Set<string>();
  for (const S of Object.values(SHORES)) for (const [p] of S.finds) given.add(p);
  for (const P of Object.values(PEOPLE)) { for (const [p] of P.finds) given.add(p); for (const [k, v] of Object.entries(P.shown)) { expect(page(k), k).toBeDefined(); if (v.gives) given.add(v.gives); } }
  for (const p of PAGES) {
    if (p.by === 'shore' || p.by === 'person') expect(given.has(p.id), p.id).toBe(true);
    given.delete(p.id);
    expect(p.text.split(/\s+/).length, p.id).toBeLessThan(56);
  }
  expect([...given]).toEqual([]);
  expect(new Set([...DOCK, ...DOCK_M]).size).toBe(DOCK.length + DOCK_M.length);
});

test('someone who simply goes on playing is given the whole story, and can ring the bell', () => {
  for (let seed = 0; seed < 12; seed++) {
    const w = aWorld(seed), s = w.save, r = makeRng(seed);
    s.gear = { boat: true, line: true }; s.papers = w.lake.papers.slice(0, 2).map((p) => p.id);
    for (let i = 0; i < 240; i++) { w.onCast(); w.maybeBottle(); if (s.bottle) w.openBottle(); }
    for (let i = 0; i < 12; i++) for (const q of w.shores()) { const who = SHORES[q.id].who; const x = who ? w.tale.greet(who, q.id) : w.tale.land(q.id); if (x.page) w.tale.add(x.page, true); if (who) for (const p of [...s.pages]) { const y = w.tale.show(who, p); if (y.page) w.tale.add(y.page, true); } }
    for (let i = 0; i < 40; i++) { w.onCast(); w.maybeBottle(); if (s.bottle) w.openBottle(); }
    const got = PAGES.filter((p) => ['bottle', 'shore', 'person'].includes(p.by) && p.id !== 'blunt');
    expect(got.filter((p) => !w.tale.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(w.tale.canRing).toBe(true);
    // The day itself has to come round again, and soon enough to wait for.
    expect(nextTime(s.seed, w.time, w.tale.day)).not.toBeNull();
    // Whoever still has not done it is told plainly.
    s.names.hidB = 'x';
    for (let i = 0; i < 60; i++) { w.onCast(); w.maybeBottle(); if (s.bottle) w.openBottle(); }
    expect(w.tale.has('blunt')).toBe(true);
    void r;
  }
});

test('the hour and the weather are each written on one page, and never on the same one', () => {
  for (const [k, t] of [['when', LAST_TIME], ['sky', LAST_WEATHER]] as const) for (const x of Object.values(t)) expect(page(k)!.text).toContain(k === 'when' ? '{time}' : '{weather}'), expect(x!.length).toBeGreaterThan(30);
  const days = new Set(Array.from({ length: 60 }, (_, i) => JSON.stringify(lastDay(i))));
  expect(days.size).toBe(9);
  // One lake, read on every sort of day.
  const w = aWorld(3);
  for (const d of days) { (w.tale as { day: unknown }).day = JSON.parse(d); for (const p of PAGES) expect(w.tale.textOf(p)).not.toMatch(/[{}]|undefined/); }
});

function atTheRope(seed: number) {
  const w = aWorld(seed), s = w.save, g = new Session(makeRng(seed), w);
  s.gear = { boat: true, line: true }; s.names = { hidA: 'a', hidB: 'b' };
  for (const p of ['rings', 'counted', 'candles', 'stone']) w.tale.add(p, true);
  follow(w, { spot: 'chapel', bait: 'candle' }); follow(w, w.tale.day);
  w.pinned = { ...w.tale.day };
  g.cast(0.5, 0);
  const run = (sec: number) => { for (let i = 0; i < sec * 60; i++) { g.update(1 / 60); w.pass(1 / 60); } };
  for (let i = 0; i < 60 && g.phase !== 'rope'; i++) run(0.5);
  const pull = (n: number) => { for (let i = 0; i < n; i++) { g.press(); run(0.5); g.release(); run(0.9); } run(TUNING.rope.settle + 0.2); };
  return { w, g, run, pull };
}
test('four strokes and only four bring the ending', () => {
  for (const n of [1, 2, 3, 5, 6]) { const { w, g, pull } = atTheRope(n); expect(g.phase).toBe('rope'); pull(n); expect(g.phase).toBe('ready'); expect(w.save.rung).toBeNull(); expect(g.drain().some((e) => e.type === 'rung' && e.n === n)).toBe(true); }
  const { w, g, run, pull } = atTheRope(9);
  pull(4);
  expect(g.phase).toBe('finale'); expect(w.save.rung).not.toBeNull(); expect(w.tale.has('end')).toBe(true);
  run(3); g.press(); g.release(); expect(g.phase).toBe('finale');
  g.finish(); expect(g.phase).toBe('ready');
  // It happens once. Then the last post comes, and the fishing goes on.
  expect(w.tale.ropeAt(w.moment(20))).toBe(false);
  for (let i = 0; i < 12; i++) { w.onCast(); w.maybeBottle(); if (w.save.bottle) w.openBottle(); }
  expect(w.tale.has('postcard')).toBe(true);
  for (const who of Object.keys(PEOPLE) as Who[]) expect(PEOPLE[who].after).toContain(w.tale.greet(who, 'mill').text);
});
test('the rope is not there on any other day, or for anyone who has not been told', () => {
  const { w } = atTheRope(3), m = w.moment(20);
  expect(w.tale.ropeAt(m)).toBe(true);
  expect(w.tale.ropeAt({ ...m, time: m.time === 'day' ? 'dusk' : 'day' })).toBe(false);
  expect(w.tale.ropeAt({ ...m, spot: 'still' })).toBe(false);
  // Right about the day but with nothing to see by: told so, every time.
  expect(w.tale.ropeAt({ ...m, bait: 'worm' })).toBe(false); expect(w.tale.ropeDark({ ...m, bait: 'worm' })).toBe(true); expect(w.tale.ropeDark(m)).toBe(false);
  w.save.pages = w.save.pages.filter((p) => p !== 'rings');
  expect(w.tale.ropeAt(m)).toBe(false);
});

test('selling, buying, and never a way to be stuck without a boat', () => {
  const w = aWorld(2), T = w.trade, s = w.save;
  expect(T.buy('boat')).toBe(false);
  const minnow = SPECIES.find((x) => x.id === 'minnow')!, odd = SPECIES.find((x) => x.called)!;
  expect(T.keep({ id: odd.id, kg: 3 })).toBe(false);
  let trips = 0;
  while (s.coins < TUNING.trade.boat) { while (T.keep({ id: 'minnow', kg: minnow.weight.typical * 0.6 })); expect(s.basket.length).toBe(TUNING.trade.basket); T.sell(); expect(++trips).toBeLessThan(6); }
  const had = s.coins;
  expect(T.buy('boat')).toBe(true); expect(s.gear.boat).toBe(true); expect(s.coins).toBe(had - TUNING.trade.boat);
  expect(T.buy('boat')).toBe(false);
  s.coins = 900; for (let i = 0; i < 30 && T.goods().length; i++) T.buy(T.goods()[0]!.id);
  expect(T.goods()).toEqual([]); expect(s.own.traps).toBe(2); expect(s.gear.line).toBe(true); expect(T.room).toBe(TUNING.trade.bigBasket);
});

test('traps fill over hours, hold nothing rare, spoil nothing, and shrug at a clock set back', () => {
  const w = lived(6), T = w.trade, s = w.save; s.traps = []; s.basket = [];
  expect(T.set(NOW)).toBe(true); expect(T.set(NOW)).toBe(false);
  const t = s.traps[0]!;
  expect(T.catchOf(t, NOW + 60_000)).toBe(0);
  expect(T.catchOf(t, NOW + 4 * H)).toBe(3);
  expect(T.catchOf(t, NOW + 8 * H)).toBe(6);
  expect(T.catchOf(t, NOW + 9000 * H)).toBe(6);
  expect(T.catchOf(t, NOW - 50 * H)).toBe(0); expect(t.since).toBe(NOW - 50 * H);
  let odd = 0;
  for (let i = 1; i <= 40; i++) { s.basket = []; const got = T.pull(NOW + i * 9 * H)!; for (const k of got.fish) expect(SPECIES.find((x) => x.id === k.id)!.rarity).toBe('common'); if (got.page) { odd++; w.tale.add(got.page, true); } }
  expect(odd).toBe(2);
  // A full basket loses nothing.
  t.since = NOW; s.basket = []; s.basket = Array.from({ length: T.room - 2 }, () => ({ id: 'bream', kg: 1 }));
  const some = T.pull(NOW + 9 * 3.6e6)!; expect([some.fish.length, some.left, T.catchOf(t, NOW + 9 * 3.6e6)]).toEqual([2, 4, 4]);
  T.lift(); expect(s.traps.length).toBe(0); expect(T.pull(NOW)).toBeNull();
});

test('notes: a few, friendly, new each time, and only after a while away', () => {
  const w = lived(8), s = w.save, seen = new Set<string>(); let now = NOW;
  s.pinned = null; s.seenAt = now; s.learned.pyke = 1;
  w.tale.comeBack(now + 60_000); expect(s.pinned).toBeNull();
  for (let i = 0; i < 12; i++) { now += 5 * H; s.pinned = null; w.tale.comeBack(now); const n = s.pinned as string[] | null; expect(n!.length).toBeLessThanOrEqual(3); const fresh = n!.find((x) => DOCK.includes(x))!; expect(seen.has(fresh)).toBe(false); seen.add(fresh); }
  s.pinned = null; w.tale.comeBack(now - 100 * H); expect(s.pinned).toBeNull();
});

test('a lake survives being turned into a code and back', () => {
  for (const seed of [1, 2, 3, 4]) {
    const s = lived(seed).save, code = toCode(s), r = fromCode(code, NOW);
    expect(code).toMatch(/^SW1\.[A-Za-z0-9_-]+$/); expect(code.length).toBeLessThan(5000);
    if (!('save' in r)) throw new Error(r.error);
    const near = (a: Save) => JSON.parse(JSON.stringify(a, (k, v) => (k === 'kg' ? Math.round(v * 1000) : k === 'seen' ? [...v].sort((x: number, y: number) => x - y) : v)));
    expect(near(r.save)).toEqual(near(s));
    expect('save' in fromCode(`Here you go!\n${code.replace(/(.{40})/g, '$1\n')}\n`, NOW)).toBe(true);
    // Nothing in it is written in plain words.
    for (const n of Object.keys(s.fish)) expect(code).not.toContain(n);
  }
  expect('save' in fromCode(toCode(newSave(5, NOW)), NOW)).toBe(true);
});
test('a damaged code is refused, kindly, every time', () => {
  const code = toCode(lived(3).save), r = makeRng(5);
  expect(fromCode('hello', NOW)).toEqual({ error: 'not a code' });
  expect(fromCode('', NOW)).toEqual({ error: 'not a code' });
  expect(fromCode(code.replace('SW1', 'SW2'), NOW)).toEqual({ error: 'newer' });
  for (const k of [6, 20, 200, code.length - 3]) expect(fromCode(code.slice(0, k), NOW)).toEqual({ error: 'cut short' });
  for (let i = 0; i < 300; i++) { const k = 14 + Math.floor(r() * (code.length - 16)), c = code[k] === 'A' ? 'B' : 'A'; expect('error' in fromCode(code.slice(0, k) + c + code.slice(k + 1), NOW)).toBe(true); }
});

test('saves from before still open, and broken ones never stop the game', () => {
  const old = JSON.parse(JSON.stringify(lived(5).save)) as Record<string, unknown>;
  for (const k of ['coins', 'basket', 'own', 'float', 'traps', 'shore', 'pages', 'sincePage', 'calls', 'shown', 'notes', 'pinned', 'seenAt', 'rung']) delete old[k];
  const s = mend(old, NOW)!;
  expect(s.gear).toEqual({ boat: true, line: true }); expect(Object.keys(s.fish).length).toBe(22); expect(s.coins).toBe(0); expect(s.pages).toEqual([]);
  const good = JSON.parse(JSON.stringify(lived(5).save)) as Record<string, unknown>, r = makeRng(3), w = aWorld(1), junk = [null, -1, 'x', [], {}, [null], { a: 1 }, NaN, true, 1e99];
  for (const k of Object.keys(good)) if (k !== 'v' && k !== 'seed') for (const j of junk) {
    const m = mend({ ...good, [k]: j }, NOW)!, from = Date.now();
    expect(m, k).not.toBeNull();
    const g = Object.assign(w.save, m); expect(() => { w.tale.comeBack(NOW); w.maybeBottle(); w.trade.goods(); w.trade.basketWorth; w.tale.pages(); w.places(); void w.whereabouts; w.choose(w.moment(12), []); toCode(g); }, `${k} ${JSON.stringify(j)}`).not.toThrow();
    expect(Date.now() - from, `${k} ${JSON.stringify(j)} took too long`).toBeLessThan(400);
  }
  void r;
});
test('swapping lakes keeps the old one to one side', () => {
  const h = shelf(), a = newSave(1, NOW), b = newSave(2, NOW);
  store(h, a); expect(swap(h, b)).toBe(true);
  expect(load(h, NOW, () => 9).seed).toBe(2);
  expect(JSON.parse(h.m.get('strange-waters:before')!).seed).toBe(1);
  void skyAt;
});

test('an ending that is cut short is owed again, once', () => {
  const w = aWorld(5); w.tale.ring(4);
  const g = new Session(makeRng(5), w);
  expect(g.owed).toBe(true);
  g.again(); expect(g.phase).toBe('finale'); expect(w.sky.time).toBe(w.tale.day.time);
  g.finish(); expect(g.phase).toBe('ready'); expect(g.owed).toBe(false); expect(w.pinned).toBeNull();
  g.again(); expect(g.phase).toBe('ready');
});

test('afterwards there is always another small thing to do, and every one of them can be done', () => {
  const w = aWorld(8), s = w.save, T = w.tale;
  T.nextAsk(); expect(T.errand).toBeNull();
  T.ring(4); T.nextAsk(); expect(T.errand).toBeNull();
  T.add('postcard', true);
  for (let n = 0; n < 60; n++) {
    s.casts += TUNING.papers.ask; T.nextAsk();
    // Nothing counts until the note has been read, and other notes do not push it off.
    { const q = T.errand!, f = SPECIES.find((x) => x.id === q.fish)!; expect(T.landedFor(q.fish, f.weight.max, { ...w.moment(12), ...f.needs, ...q.day })).toBe(false); }
    T.comeBack(s.seenAt + 9 * 3.6e6); expect(s.pinned!.length).toBeLessThan(4); expect(s.pinned).toContain(T.errand!.text); s.pinned = null; T.heard();
    const a = T.errand!, f = SPECIES.find((x) => x.id === a.fish)!;
    expect(a.text, String(n)).not.toMatch(/[{}]|undefined|NaN/); expect(a.text).toContain('M.');
    expect(a.text, a.fish).toContain(f.name.replace(/^The /, ''));
    if (a.min) expect(a.min).toBeLessThan(f.weight.max * 0.85);
    // What she asks never contradicts what the fish needs.
    const m = { ...w.moment(12), ...f.needs, ...a.day };
    for (const [k, v] of Object.entries(f.needs ?? {})) expect(m[k as keyof typeof m]).toBe(v);
    if (f.home && a.day?.spot) expect(f.home.spots).toContain(a.day.spot);
    expect(T.landedFor(a.fish, a.min ? a.min * 0.99 : 0.01, { ...m })).toBe(!a.min);
    if (a.min) expect(T.landedFor(a.fish, a.min * 1.01, m)).toBe(true);
    expect(T.errand).toBeNull();
    T.nextAsk(); expect(T.errand).toBeNull(); // not straight away
  }
});

test('people say a few things and then have to get on, and are ready again later', () => {
  let now = NOW; const w = new World(newSave(4, NOW), makeRng(4), () => now), T = w.tale;
  T.greet('wren', 'mill');
  const said = Array.from({ length: 6 }, () => T.chat('wren'));
  expect(new Set(said.slice(0, TUNING.talk.lines)).size).toBe(TUNING.talk.lines);
  for (const x of said.slice(TUNING.talk.lines)) expect(PEOPLE.wren.busy).toContain(x);
  now += (TUNING.talk.rest + 5) * 1000;
  // Nothing was used up by asking.
  expect(T.chat('wren')).toBe(PEOPLE.wren.says[TUNING.talk.lines]);
});
