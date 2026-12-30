import { expect, test } from 'vitest';
import { SPECIES } from '../src/config/fish';
import { FACTORS, FACTOR_NAMES, meets, misses, type Moment } from '../src/config/world';
import { DAY, nextTime, skyAt } from '../src/lake/clock';
import { drawLake, FIND, type Lake } from '../src/lake/secrets';
import { whyUnfair } from '../src/lake/solver';

const lakes: Lake[] = Array.from({ length: 400 }, (_, i) => drawLake(i * 7919 + 13, whyUnfair));

test('thirty fish, in the numbers the brief asks for', () => {
  const n = (r: string) => SPECIES.filter((s) => s.rarity === r).length;
  expect([n('common'), n('uncommon'), n('rare'), n('epic'), n('mythic')]).toEqual([12, 8, 5, 3, 2]);
  expect(new Set(SPECIES.map((s) => s.id)).size).toBe(30);
  for (const s of SPECIES) {
    expect(s.notes.length, s.id).toBeGreaterThanOrEqual(3);
    if (s.rarity === 'common') expect(s.home, s.id).toBeTruthy();
    if (s.rarity === 'uncommon') expect(Object.keys(s.needs!).length, s.id).toBe(1);
  }
  // The eight uncommon fish teach all six conditions.
  expect(new Set(SPECIES.filter((s) => s.needs).flatMap((s) => Object.keys(s.needs!))).size).toBe(6);
});

test('every lake can be solved from its papers alone', () => {
  for (const l of lakes) {
    expect(whyUnfair(l)).toBeNull();
    const count = (id: string) => Object.keys(l.needs[id]!).length;
    for (const s of SPECIES) {
      if (s.rarity === 'rare') expect(count(s.id)).toBe(2);
      if (s.rarity === 'epic') expect(count(s.id)).toBe(3);
      if (s.rarity === 'mythic') expect(count(s.id)).toBe(4);
    }
  }
}, 60_000);

test('the checker catches a broken lake', () => {
  const l = lakes[0]!, broken = (f: (c: Lake) => void) => { const c = structuredClone(l); f(c); return whyUnfair(c); };
  const fish = l.order[0]!;
  expect(broken((c) => { c.papers = c.papers.filter((p) => p.id !== `${fish}.0`); })).toMatch(/cover/);
  expect(broken((c) => { c.needs[fish] = { spot: 'chapel', time: 'dawn' }; })).toMatch(/lie/);
  expect(broken((c) => { c.papers = c.papers.filter((p) => p.id !== 'hidA.1'); })).toMatch(/somewhere else/);
  expect(broken((c) => { c.hidB = [c.hidB[0] + FIND * 3, c.hidB[1]]; })).toMatch(/hidB/);
});

test('no two lakes keep the same secrets', () => {
  const key = (l: Lake) => JSON.stringify([l.needs, l.hidA, l.hidB]);
  expect(new Set(lakes.map(key)).size).toBe(lakes.length);
  // Someone else's answer to a rare fish is nearly always wrong for you.
  let same = 0, all = 0;
  for (let i = 1; i < lakes.length; i++) for (const id of Object.keys(lakes[i]!.needs)) { all++; if (JSON.stringify(lakes[i]!.needs[id]) === JSON.stringify(lakes[i - 1]!.needs[id])) same++; }
  expect(same / all).toBeLessThan(0.05);
  // The same number is always the same lake.
  expect(key(drawLake(13, whyUnfair))).toBe(key(lakes[0]!));
});

test('papers read cleanly and never say the answer outright', () => {
  for (const l of lakes) for (const p of l.papers) {
    expect(p.text, p.id).not.toMatch(/\{(?!A\})|undefined|\.\.|  | ,/);
    expect(p.text.length).toBeLessThan(260);
    expect(p.text).toMatch(/^[A-Z{]/);
  }
});

test('any pair of sky conditions comes round within one moon', () => {
  for (const l of lakes.slice(0, 150)) for (const start of [0, 3.3 * DAY, 11.7 * DAY]) {
    for (const time of FACTORS.time) for (const weather of FACTORS.weather) expect(nextTime(l.seed, start, { time, weather })! - start).toBeLessThan(16 * DAY);
    for (const moon of FACTORS.moon) for (const weather of FACTORS.weather) expect(nextTime(l.seed, start, { moon, weather })! - start).toBeLessThan(16 * DAY);
  }
  const t = nextTime(5, 1000, { time: 'night', weather: 'fog' })!, s = skyAt(5, t);
  expect([s.time, s.weather]).toEqual(['night', 'fog']);
});

test('weather changes gradually and always adds up', () => {
  let was = skyAt(99, 0).mix;
  for (let t = 0; t < 10 * DAY; t += 30) {
    const m = skyAt(99, t).mix;
    expect(Object.values(m).reduce((a, b) => a + b)).toBeCloseTo(1);
    for (const k of FACTORS.weather) expect(Math.abs(m[k] - was[k])).toBeLessThan(0.1);
    was = m;
  }
});

test('conditions compare as expected', () => {
  const m: Moment = { spot: 'dock', depth: 'deep', time: 'night', weather: 'fog', bait: 'worm', moon: 'full' };
  expect(meets(m, { spot: 'dock', time: 'night' })).toBe(true);
  expect(misses(m, { spot: 'reeds', time: 'night', bait: 'grub' })).toEqual(['spot', 'bait']);
  expect(FACTOR_NAMES.length).toBe(6);
});

test('the papers read cleanly', () => {
  for (let i = 0; i < 60; i++) for (const p of drawLake(i * 911 + 5, whyUnfair).papers) {
    expect(p.text).not.toMatch(/undefined|\bthe the\b|\{(?!A\})|\s\s|\.\.|,\./i);
  }
});
