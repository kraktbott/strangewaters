import type { Needs } from '../src/config/world';
import { World } from '../src/game/world';
import { newSave } from '../src/game/save';
import { makeRng } from '../src/rules/rng';

/** A throwaway lake whose clock the test controls. */
export function aWorld(seed: number, bests: Record<string, number> = {}) {
  let now = 1_800_000_000_000;
  const save = newSave(seed * 7919 + 13, now), w = new World(save, makeRng(seed + 500), () => now);
  for (const [id, kg] of Object.entries(bests)) { const m = { kg, at: 0, m: w.moment(8) }; save.fish[id] = { n: 1, first: m, best: m }; }
  return Object.assign(w, { pass: (seconds: number) => { now += seconds * 1000; } });
}

/** Goes and does what the papers say: right place, bait, sky and cast. Returns the length of cast to make. */
export function follow(w: ReturnType<typeof aWorld>, n: Needs): number {
  if (n.spot && w.save.spot !== n.spot) w.arrive(w.places().find((p) => p.spot === n.spot)!.at);
  if (n.bait) w.save.bait = n.bait;
  const k = w.sky;
  if ((n.time && n.time !== k.time) || (n.weather && n.weather !== k.weather) || (n.moon && n.moon !== k.moon)) {
    w.sit({ time: n.time, weather: n.weather, moon: n.moon });
    while (w.sitFor(0.1)) w.pass(0.1);
  }
  return n.depth === 'shallow' ? 9 : n.depth === 'deep' ? 26 : 17;
}
