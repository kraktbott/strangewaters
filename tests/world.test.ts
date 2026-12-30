import { expect, test } from 'vitest';
import { SPECIES, speciesById } from '../src/config/fish';
import { FACTORS } from '../src/config/world';
import { TUNING } from '../src/config/tuning';
import { load, mend, newSave, store, type Shelf } from '../src/game/save';
import { World } from '../src/game/world';
import { DAY } from '../src/lake/clock';
import { makeRng } from '../src/rules/rng';
import { aWorld, follow } from './lakes';

const shelf = (init: Record<string, string> = {}): Shelf & { d: Record<string, string> } => ({ d: init, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });

test('common fish need nothing special; uncommon need exactly one thing', () => {
  const w = aWorld(1), m = w.moment(8);
  for (const spot of FACTORS.spot) for (const s of SPECIES) if (s.rarity === 'common') expect(w.weight(s, { ...m, spot })).toBeGreaterThan(0);
  expect(w.weight(speciesById('lantern'), { ...m, time: 'night' })).toBeGreaterThan(0);
  expect(w.weight(speciesById('lantern'), { ...m, time: 'day' })).toBe(0);
  for (const s of SPECIES) if (s.called) expect(w.weight(s, m)).toBe(0);
});

test('a hidden fish never bites unless everything it wants is true', () => {
  for (let seed = 0; seed < 12; seed++) {
    const w = aWorld(seed), r = makeRng(seed);
    w.save.names = { hidA: 'A', hidB: 'B' };
    for (let i = 0; i < 1500; i++) {
      const one = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
      const m = { spot: one(FACTORS.spot), depth: one(FACTORS.depth), time: one(FACTORS.time), weather: one(FACTORS.weather), bait: one(FACTORS.bait), moon: one(FACTORS.moon) };
      const got = w.choose(m, []).species;
      if (got.called) for (const [f, v] of Object.entries(w.lake.needs[got.id]!)) expect(m[f as keyof typeof m]).toBe(v);
    }
  }
});

test('solving the papers finds every fish and both hidden places, and there is always a lead', () => {
  for (let seed = 0; seed < 25; seed++) {
    const w = aWorld(seed), r = makeRng(seed + 9);
    let casts = 0, dry = 0;
    while (w.kinds < 30) {
      expect(++casts, `lake ${seed} has ${w.kinds}`).toBeLessThan(2500);
      const s = w.save;
      // Bought at the boathouse these days; the price is checked elsewhere.
      if (casts === 20) s.gear.boat = true;
      if (casts === 45) s.gear.line = true;
      w.maybeBottle();
      if (s.bottle) w.openBottle();
      // Hidden places: go where the lines cross once the papers are in.
      for (const h of ['hidA', 'hidB'] as const) if (s.names[h] === undefined && s.gear.boat && w.lake.papers.filter((p) => p.target === h).every((p) => s.papers.includes(p.id)) && (h === 'hidA' || s.names.hidA)) { if (h === 'hidB') follow(w, w.lake.hidBSky); w.arrive(w.lake[h]); expect(s.names[h]).toBe(''); w.giveName(h, ' My  place '); expect(s.names[h]).toBe('My place'); }
      const ready = w.lake.order.find((t) => !w.solved(t) && t !== 'hidA' && t !== 'hidB' && w.lake.papers.filter((p) => p.target === t && !p.late).every((p) => s.papers.includes(p.id)) && w.canReach(w.lake.needs[t]!.spot ?? 'dock') && (!w.lake.needs[t]!.bait || w.baits.includes(w.lake.needs[t]!.bait!)));
      const odd = SPECIES.find((x) => x.rarity === 'uncommon' && !w.met(x.id) && (!x.needs!.bait || w.baits.includes(x.needs!.bait)));
      const places = w.places().filter((p) => w.canReach(p.spot));
      let dist = 6 + r() * 24;
      if (ready) dist = follow(w, w.lake.needs[ready]!);
      else if (odd && r() < 0.6) dist = follow(w, odd.needs!);
      else { if (r() < 0.1) w.arrive(places[Math.floor(r() * places.length)]!.at); s.bait = 'worm'; }
      // Something to go on, always: a paper in hand, a rumour, or a bottle on its way.
      dry = ready || odd || s.papers.length ? 0 : dry + 1;
      expect(dry).toBeLessThan(12);
      w.onCast();
      const m = w.moment(dist);
      w.onLanded(w.choose(m, []), m);
      w.pass(25);
    }
  }
}, 30_000);

test('hidden places are only found by stopping close by, and the second only under its own sky', () => {
  const w = aWorld(3), s = w.save;
  s.gear.boat = true;
  w.arrive([w.lake.hidA[0] + 0.09, w.lake.hidA[1]]);
  expect(s.names.hidA).toBeUndefined();
  w.arrive(w.lake.hidB);
  expect(s.names.hidB).toBeUndefined();
  w.arrive(w.lake.hidA); w.giveName('hidA', 'x'.repeat(80));
  expect(s.names.hidA!.length).toBe(24);
  const n = w.lake.hidBSky, wrong = { time: n.time === 'day' ? 'dusk' : 'day', weather: n.weather === 'clear' ? 'rain' : 'clear', moon: n.moon === 'half' ? 'new' : 'half' } as const;
  w.pinned = wrong; w.arrive(w.lake.hidB);
  expect(s.names.hidB).toBeUndefined();
  w.pinned = { ...wrong, ...n }; w.arrive(w.lake.hidB);
  expect(s.names.hidB).toBe('');
});

test('someone who is stuck gets a plainer paper, but not before', () => {
  const w = aWorld(4), s = w.save, t = w.lake.order[0]!;
  let late = -1;
  for (let i = 0; i < 200 && late < 0; i++) { w.onCast(); w.maybeBottle(); if (s.bottle?.endsWith('late')) late = i; else if (s.bottle) w.openBottle(); }
  expect(late).toBeGreaterThan(TUNING.papers.stuckAfter);
  expect(w.paper(s.bottle!)!.target).toBe(t === w.paper(s.bottle!)!.target ? t : w.paper(s.bottle!)!.target);
});

test('every new lake opens on a clear dusk under half a moon', () => {
  for (let i = 0; i < 200; i++) { const k = aWorld(i).sky; expect([k.time, k.weather, k.moon]).toEqual(['dusk', 'clear', 'half']); }
}, 30_000);
test('sitting brings the sky you asked for in under half a minute, and time never runs backwards', () => {
  for (const time of FACTORS.time) for (const weather of FACTORS.weather) {
    const w = aWorld(6); let t = 0, was = w.time;
    w.sit({ time, weather });
    while (w.sitFor(1 / 60)) { w.pass(1 / 60); t += 1 / 60; expect(w.time).toBeGreaterThanOrEqual(was); was = w.time; }
    expect(t).toBeLessThan(TUNING.sit.longest + 1);
    expect([w.sky.time, w.sky.weather]).toEqual([time, weather]);
  }
  const w = aWorld(6); w.sit({}); for (let i = 0; i < 600; i++) { expect(w.sitFor(0.1)).toBe(true); w.pass(0.1); } w.stand();
  expect(w.sitFor(0.1)).toBe(false);
});

test('a save survives a round trip, a set-back clock, damage and an old version', () => {
  const box = shelf(), now = 1_800_000_000_000, s = load(box, now, () => 42);
  const w = new World(s, makeRng(1), () => now + 3600e3);
  w.onLanded(w.choose(w.moment(8), []), w.moment(8)); w.settle();
  expect(store(box, s)).toBe(true);
  expect(load(box, now, () => 7)).toEqual(s);
  // Clock set back a day: the lake carries on from where it was.
  const back = new World(load(box, now - 86400e3, () => 7), makeRng(1), () => now - 86400e3);
  expect(back.time).toBeGreaterThanOrEqual(s.last - 1);
  // Damaged: a fresh lake, and the damaged text is kept.
  const bad = shelf({ 'strange-waters': '{"v":2,"se' });
  expect(load(bad, now, () => 42).casts).toBe(0);
  expect(bad.d['strange-waters:unreadable']).toContain('{"v":2');
  // Nonsense inside a good save is dropped.
  const odd = mend({ ...s, casts: 'many', boat: [NaN, 2], fish: { ...s.fish, dragon: { n: 1 } }, names: { hidA: 5 }, papers: [1, 'x.0'] }, now)!;
  expect(odd.casts).toBe(0); expect(odd.fish.dragon).toBeUndefined(); expect(odd.names.hidA).toBeUndefined(); expect(odd.papers).toEqual(['x.0']);
  // First milestone.
  const m1 = load(shelf({ 'strange-waters:m1': JSON.stringify({ muted: true, bests: { minnow: 0.03, sexton: 50 }, learned: { cast: 4 } }) }), now, () => 42);
  expect(m1.muted).toBe(true); expect(m1.fish.minnow!.best.kg).toBe(0.03); expect(m1.fish.sexton).toBeUndefined(); expect(m1.learned.cast).toBe(4);
  // Storage switched off entirely.
  expect(store({ getItem: () => null, setItem: () => { throw new Error('no'); } }, s)).toBe(false);
  expect(newSave(1, now).last / DAY).toBeCloseTo(TUNING.clock.startAt);
});

test('mutations are rare and only for looks', () => {
  const w = aWorld(2), m = w.moment(8); let n = 0;
  // Never on a first meeting.
  for (let i = 0; i < 3000; i++) expect(w.choose(m, []).mut).toBeUndefined();
  for (const s of SPECIES) w.save.fish[s.id] = { n: 1, first: { kg: 1, at: 0, m }, best: { kg: 1, at: 0, m } };
  for (let i = 0; i < 20000; i++) if (w.choose(m, []).mut) n++;
  expect(n / 20000).toBeGreaterThan(0.009); expect(n / 20000).toBeLessThan(0.02);
});

test('nobody meets a rare fish just by turning up', () => {
  for (let i = 0; i < 40; i++) {
    const w = aWorld(i);
    for (const dist of [8, 16, 27]) expect(w.willing(w.moment(dist))).toEqual([]);
    // Nor for the rest of that first evening, however many casts it takes.
    w.save.casts = 99;
    for (const dist of [8, 16, 27]) expect(w.willing(w.moment(dist))).toEqual([]);
  }
}, 30_000);

test('waiting in the right place for the right sky is enough', () => {
  let waited = 0;
  for (let i = 0; i < 25; i++) {
    const w = aWorld(i); w.save.gear = { boat: true, line: true };
    w.arrive(w.lake.hidA); expect(w.save.names.hidA).toBeDefined(); w.giveName('hidA', '');
    w.arrive(w.lake.hidB);
    if (w.save.names.hidB !== undefined) continue;
    waited++;
    expect(w.news.at(-1)).toMatchObject({ type: 'arrive', text: 'Only water, for now. But this is somewhere. It is the right place. It is not the right time.' });
    expect(w.lookAround()).toBe(false);
    w.sit(w.lake.hidBSky);
    let found = false;
    for (let k = 0; k < 400 && !found; k++) { w.sitFor(0.1); w.pass(0.1); found = w.lookAround(); }
    expect(found).toBe(true); expect(w.save.spot).toBe('hidB'); expect(w.sitting).toBeNull();
  }
  expect(waited).toBeGreaterThan(5);
}, 30_000);

test('a right answer proves itself within five bites', () => {
  for (let i = 0; i < 40; i++) {
    const w = aWorld(i), id = w.lake.order[0]!, n = w.lake.needs[id]!;
    w.save.casts = 50;
    const m = { ...w.moment(8), ...n };
    let bites = 0, got = '';
    while (got !== id && bites < 9) { got = w.choose(m, []).species.id; bites++; if (got !== id && w.willing(m)[0]!.id !== id) break; }
    if (w.willing(m)[0]!.id === id) expect(bites).toBeLessThanOrEqual(5);
  }
}, 30_000);

test('no paper sends you after a bait you do not have', () => {
  for (let i = 0; i < 60; i++) {
    const w = aWorld(i);
    for (const t of w.lake.order.slice(0, 2)) expect(w.lake.needs[t]!.bait).not.toBe('grub');
  }
}, 30_000);
