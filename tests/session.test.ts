import { describe, expect, test } from 'vitest';
import { Session, type GameEvent } from '../src/game/session';
import { makeRng } from '../src/rules/rng';
import { aWorld } from './lakes';

const DT = 1 / 60;
const run = (s: Session, until: () => boolean, each?: () => void, max = 200) => {
  const seen: GameEvent[] = [];
  for (let t = 0; t < max && !until(); t += DT) { each?.(); s.update(DT); seen.push(...s.drain()); }
  return seen;
};
const reel = (s: Session) => () => { const f = s.fight; if (s.phase === 'fight' && f) s.holding = !f.tell && f.tension < f.spec.band[1] - 0.09; };

describe('a visit to the dock', () => {
  test('cast, bite, fight, reveal, let go, cast again', () => {
    const s = new Session(makeRng(2), aWorld(2));
    s.cast(0.5, 0);
    run(s, () => s.phase === 'bite');
    s.press();
    expect(s.phase).toBe('fight');
    run(s, () => s.phase === 'reveal', reel(s));
    expect(s.caught!.first).toBe(true);
    run(s, () => s.t > s.caught!.species.revealTime + 0.1);
    s.press();
    expect(s.phase).toBe('ready');
    s.cast(0.5, 0);
    expect(s.phase).toBe('air');
  });
  test('the wait before a bite is 3 to 10 seconds nearly always', () => {
    const waits: number[] = [], lakes = [1, 2, 3, 4].map((n) => aWorld(n));
    for (let i = 0; i < 400; i++) { const s = new Session(makeRng(i), lakes[i % 4]!); s.cast(0.6, 0); run(s, () => s.phase === 'wait'); const from = s.clock; run(s, () => s.phase === 'bite'); waits.push(s.clock - from); }
    waits.sort((a, b) => a - b);
    expect(waits[8]!).toBeGreaterThan(2.5);
    expect(waits[391]!).toBeLessThan(10);
  });
  test('missing a bite keeps the line out and another fish comes', () => {
    const s = new Session(makeRng(4), aWorld(4));
    s.cast(0.5, 0);
    run(s, () => s.phase === 'bite');
    const seen = run(s, () => s.phase === 'wait');
    expect(seen.some((e) => e.type === 'missed')).toBe(true);
    run(s, () => s.phase === 'bite');
    expect(s.phase).toBe('bite');
  });
  test('skill cannot change what bit', () => {
    const lake = aWorld(1);
    for (let i = 0; i < 60; i++) {
      const s = new Session(makeRng(i), lake);
      s.cast(0.9, 0);
      run(s, () => s.phase === 'bite');
      const { species, kg } = s.hooked!;
      s.press();
      run(s, () => s.phase === 'reveal' || s.phase === 'lost', reel(s));
      expect(s.hooked!.species).toBe(species);
      expect(s.hooked!.kg).toBe(kg);
    }
  });
  test('holding brings an unwanted cast back in', () => {
    const s = new Session(makeRng(5), aWorld(5));
    s.cast(1, 0);
    run(s, () => s.phase === 'wait');
    s.press();
    const seen = run(s, () => s.phase === 'ready', undefined, 6);
    expect(s.phase).toBe('ready');
    expect(seen.some((e) => e.type === 'retrieved')).toBe(true);
  });
  test('a swipe brings a cast back by itself', () => {
    const s = new Session(makeRng(5), aWorld(5));
    s.cast(1, 0);
    run(s, () => s.phase === 'wait');
    s.press(); s.release(); s.recall();
    const seen = run(s, () => s.phase === 'ready', undefined, 3);
    expect(s.phase).toBe('ready');
    expect(seen.some((e) => e.type === 'retrieved')).toBe(true);
    s.cast(0.5, 0);
    run(s, () => s.phase === 'bite', undefined, 20);
    expect(s.phase).toBe('bite');
  });
  test('the first big fights are gentler on the line', () => {
    const ordeal = (battles: number) => {
      const s = new Session(makeRng(3), aWorld(3)); s.battles = battles; s.force = 'pike'; s.cast(1, 0);
      run(s, () => s.phase === 'bite'); s.press();
      run(s, () => s.phase !== 'fight', () => { s.holding = true; });
      return s.fight!.time;
    };
    expect(ordeal(0)).toBeGreaterThan(ordeal(9) * 1.2);
  });
  test('frantic tapping never breaks the game or strands anyone', () => {
    const r = makeRng(6);
    let longest = 0;
    for (let i = 0; i < 40; i++) {
      const s = new Session(makeRng(i), aWorld(i));
      for (let k = 0; k < 60 * 120; k++) {
        if (r() < 0.2) s.press();
        if (r() < 0.2) s.release();
        if (r() < 0.05) s.cast(r(), r() - 0.5);
        s.update(DT);
        s.drain();
        if (!Number.isFinite(s.dist) || !Number.isFinite(s.x)) throw new Error('lost the bobber');
        if (s.phase === 'fight') longest = Math.max(longest, s.fight!.time);
        if (s.phase === 'wait') expect(s.t).toBeLessThan(40);
      }
      expect(s.casts).toBeGreaterThanOrEqual(3);
    }
    expect(longest).toBeLessThan(65);
  });
  test('the quiet only comes when a hidden fish is willing, and never ends mid-fight', () => {
    // Rare fish keep away for the first few casts of a new lake.
    const w = aWorld(7), s = new Session(makeRng(7), w); w.save.casts = 20;
    const id = w.lake.order[0]!, n = w.lake.needs[id]!;
    // An ordinary cast: nothing stirs.
    w.pinned = { time: n.time === 'day' ? 'night' : 'day', weather: n.weather === 'clear' ? 'rain' : 'clear', moon: n.moon === 'half' ? 'full' : 'half' };
    if (n.spot) w.save.spot = 'chapel';
    if (!w.willing(w.moment(8)).length) { s.cast(0.05, 0); run(s, () => s.phase === 'bite'); expect(s.quietOn).toBe(false); s.press(); run(s, () => s.phase === 'reveal' || s.phase === 'lost', reel(s)); run(s, () => s.t > 2); s.press(); run(s, () => s.phase === 'ready'); }
    // Everything it wants: the lake holds its breath.
    w.pinned = { ...w.pinned, ...(n.time && { time: n.time }), ...(n.weather && { weather: n.weather }), ...(n.moon && { moon: n.moon }) };
    if (n.spot) w.save.spot = n.spot;
    if (n.bait) w.save.bait = n.bait;
    s.force = id;
    s.cast(n.depth === 'shallow' ? 0.05 : n.depth === 'middle' ? 0.45 : 0.95, 0);
    const seen = run(s, () => s.phase === 'bite');
    expect(seen.some((e) => e.type === 'quiet' && e.on)).toBe(true);
    s.press();
    run(s, () => s.phase !== 'fight', () => { reel(s)(); expect(s.quietOn).toBe(true); });
  });
  test('heavier than before is marked as a best', () => {
    const s = new Session(makeRng(8), aWorld(8, { bream: 0.01 }));
    s.force = 'bream';
    s.cast(0.4, 0);
    run(s, () => s.phase === 'bite');
    s.press();
    run(s, () => s.phase === 'reveal', reel(s));
    expect(s.caught!.first).toBe(false);
    expect(s.caught!.best).toBe(true);
  });
}, 20000);
