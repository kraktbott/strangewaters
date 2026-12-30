import { describe, expect, test } from 'vitest';
import { SPECIES, speciesById } from '../src/config/fish';
import { TUNING } from '../src/config/tuning';
import { castDistance, castPower } from '../src/rules/cast';
import { biteWeight, fightFor, formatWeight, rollFish, rollWeight } from '../src/rules/catch';
import { Fight } from '../src/rules/fight';
import { makeRng } from '../src/rules/rng';
import { PERSONAS, survey } from './players';

const by = (n: string) => PERSONAS.find((p) => p.name === n)!;

describe('casting', () => {
  test('a longer, faster flick always goes further', () => {
    let last = -1;
    for (let i = 0; i <= 10; i++) {
      const p = castPower(i * 0.04, i * 0.3);
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
    expect(castDistance(0)).toBe(TUNING.cast.minDist);
    expect(castDistance(1)).toBe(TUNING.cast.maxDist);
  });
  test('silly input stays in range', () => {
    expect(castPower(99, 99)).toBe(1);
    expect(castPower(-5, -5)).toBe(0);
  });
});

describe('what bites', () => {
  const always = { dist: 20, dark: 0.5, quiet: 0 };
  test('something always bites, everywhere and at every hour', () => {
    for (let d = 6; d <= 30; d += 2) for (const dark of [0, 0.5, 1]) for (const quiet of [0, 1]) {
      expect(SPECIES.reduce((n, s) => n + biteWeight(s.id, { dist: d, dark, quiet }), 0)).toBeGreaterThan(0.5);
    }
  });
  test('species with conditions keep to them', () => {
    expect(biteWeight('lantern', { ...always, dark: 0 })).toBe(0);
    expect(biteWeight('sexton', { ...always, dist: 9, quiet: 1 })).toBe(0);
  });
  test('weights stay within each species and really vary', () => {
    const r = makeRng(3);
    for (const s of SPECIES) {
      const all = Array.from({ length: 2000 }, () => rollWeight(s, r));
      expect(Math.max(...all)).toBeLessThanOrEqual(s.weight.max);
      expect(Math.min(...all)).toBeGreaterThan(0);
      expect(Math.max(...all) / Math.min(...all)).toBeGreaterThan(2);
    }
  });
  test('same seed, same fish', () => {
    const a = makeRng(9), b = makeRng(9);
    for (let i = 0; i < 50; i++) expect(rollFish(always, a)).toEqual(rollFish(always, b));
  });
  test('common fish rarely come in long runs', () => {
    const r = makeRng(5), recent: string[] = [];
    let runs = 0;
    for (let i = 0; i < 4000; i++) {
      recent.push(rollFish({ dist: 9, dark: 0, quiet: 0, recent }, r).species.id);
      const last = recent.slice(-4);
      if (last.length === 4 && last.every((x) => x === last[0])) runs++;
    }
    expect(runs / 4000).toBeLessThan(0.04);
  });
  test('weights read naturally', () => {
    expect(formatWeight(0.0004)).toBe('1 g');
    expect(formatWeight(0.45)).toBe('450 g');
    expect(formatWeight(1.234)).toBe('1.23 kg');
    expect(formatWeight(44.04)).toBe('44.0 kg');
  });
});

describe('the fight', () => {
  const inside = (v: number, lo: number, hi: number) => { expect(v).toBeGreaterThanOrEqual(lo); expect(v).toBeLessThanOrEqual(hi); };
  test('lengths match the brief', () => {
    inside(survey(speciesById('minnow'), by('regular')).p50, 1, 3);
    inside(survey(speciesById('bream'), by('regular')).p50, 1, 3);
    inside(survey(speciesById('lantern'), by('regular')).p50, 5, 15);
    inside(survey(speciesById('pike'), by('regular')).p50, 15, 45);
    inside(survey(speciesById('sexton'), by('regular')).p50, 20, 45);
  });
  test('small fish are never a struggle', () => {
    for (const id of ['minnow', 'bream']) for (const p of PERSONAS) if (p.name !== 'never holds') expect(survey(speciesById(id), p, 100).rate).toBe(1);
  });
  test('big fish punish holding on, and reward skill', () => {
    const s = speciesById('sexton');
    expect(survey(s, by('holds forever'), 100).rate).toBe(0);
    expect(survey(s, by('clumsy')).rate).toBeLessThan(survey(s, by('first-timer')).rate);
    expect(survey(s, by('first-timer')).rate).toBeLessThan(survey(s, by('expert')).rate);
    expect(survey(s, by('first-timer')).rate).toBeGreaterThan(0.4);
    expect(survey(s, by('expert')).rate).toBeGreaterThan(0.95);
  });
  test('watching only the needle is not enough for big fish', () => {
    for (const id of ['pike', 'sexton']) expect(survey(speciesById(id), by('needle only')).rate).toBeLessThan(0.15);
  });
  test('heavy fish of a small kind put up a real, fair fight', () => {
    const b = speciesById('bream'), kg = b.weight.typical * b.heavy!.from;
    const heavy = { ...b, fight: fightFor(b, kg) };
    expect(heavy.fight).toBe(b.heavy!.fight);
    inside(survey(heavy, by('regular')).p50, 4, 10);
    expect(survey(heavy, by('clumsy')).rate).toBeGreaterThan(0.85);
  });
  test('mindless tapping is no answer to a giant', () => {
    const s = speciesById('sexton');
    expect(survey(s, by('mashes')).rate).toBeLessThan(survey(s, by('first-timer')).rate / 2);
  });
  test('doing nothing loses the fish, and always ends', () => {
    for (const s of SPECIES) {
      const f = new Fight(s.fight, makeRng(1));
      while (f.result === 'on' && f.time < 120) f.update(1 / 60, false);
      expect(f.result).toBe('slipped');
    }
  });
  test('every hard move is announced first', () => {
    for (const id of ['lantern', 'pike', 'sexton']) for (let seed = 0; seed < 30; seed++) {
      const f = new Fight(speciesById(id).fight, makeRng(seed));
      let told = 0;
      while (f.result === 'on' && f.time < 90) {
        const before = f.move.kind, warned = f.tell !== null;
        if (f.tell) told += 1 / 60;
        const began = f.update(1 / 60, f.tension < 0.62 && !f.tell);
        if (began && f.hard && !['run', 'dive', 'haul', 'shake'].includes(before)) { expect(warned).toBe(true); expect(told).toBeGreaterThan(0.4); }
        if (began) told = 0;
      }
    }
  });
});
