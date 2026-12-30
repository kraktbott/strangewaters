import { TUNING } from '../config/tuning';
import type { Moon, Time, Weather } from '../config/world';
import { makeRng } from '../rules/rng';

const C = TUNING.clock;
export const DAY = C.daySeconds;
const BLOCK = 8; // days in a moon

export interface Sky {
  /** Whole days since the lake began. */
  day: number;
  /** 0..1 through the day, from first light. */
  u: number;
  time: Time;
  weather: Weather;
  moon: Moon;
  /** For the painter: how much of each weather is in the air, 0..1. */
  mix: Record<Weather, number>;
}

const TIMES: readonly Time[] = ['dawn', 'day', 'dusk', 'night'];
const MOONS: readonly Moon[] = ['half', 'half', 'full', 'full', 'half', 'half', 'new', 'new'];

const partOf = (u: number) => (u < C.day ? 0 : u < C.dusk ? 1 : u < C.night ? 2 : 3);
const startOf = [0, C.day, C.dusk, C.night] as const;

/**
 * Weather for one moon: 8 days of 4 parts. Every part of the day sees every
 * weather, and so do the full and new moons, so no pair of sky conditions is
 * ever more than one moon away.
 */
export function almanac(seed: number, block: number): Weather[] {
  const r = makeRng((seed ^ Math.imul(block + 1, 0x9e3779b1)) >>> 0);
  const out = new Array<Weather>(BLOCK * 4);
  for (let tries = 0; ; tries++) {
    for (let part = 0; part < 4; part++) {
      const bag: Weather[] = ['clear', 'clear', 'clear', 'rain', 'rain', 'fog', 'fog', 'storm'];
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j]!, bag[i]!]; }
      bag.forEach((w, d) => { out[d * 4 + part] = w; });
    }
    const covers = (days: number[]) => new Set(days.flatMap((d) => out.slice(d * 4, d * 4 + 4))).size === 4;
    // A new lake opens on a clear dusk and a gentle night.
    const opening = block !== 0 || (out[2] === 'clear' && out[3] !== 'storm' && out[1] !== 'storm');
    if (covers([2, 3]) && covers([6, 7]) && covers([0, 1, 4, 5]) && opening) return out;
    if (tries > 5000) throw new Error('almanac');
  }
}

const cache = new Map<string, Weather[]>();
function weatherAt(seed: number, slot: number): Weather {
  const block = Math.max(0, Math.floor(slot / (BLOCK * 4))), key = `${seed}:${block}`;
  let a = cache.get(key);
  if (!a) {
    if (cache.size > 40) cache.clear();
    cache.set(key, (a = almanac(seed, block)));
  }
  return a[((slot % (BLOCK * 4)) + BLOCK * 4) % (BLOCK * 4)]!;
}

/** The sky at a moment of lake time, in seconds since the lake began. */
export function skyAt(seed: number, t: number): Sky {
  const day = Math.floor(t / DAY), u = t / DAY - day, part = partOf(u), slot = day * 4 + part;
  const weather = weatherAt(seed, slot), mix = { clear: 0, rain: 0, fog: 0, storm: 0 };
  // Weather arrives and leaves over a few minutes either side of the change.
  const from = u - startOf[part]!, to = (startOf[part + 1] ?? 1) - u, f = C.fade;
  mix[weather] = 1;
  const blend = (other: Weather, k: number) => { if (other !== weather) { mix[weather] = 1 - k; mix[other] = k; } };
  if (from < f && slot > 0) blend(weatherAt(seed, slot - 1), 0.5 * (1 - from / f));
  else if (to < f) blend(weatherAt(seed, slot + 1), 0.5 * (1 - to / f));
  return { day, u, time: TIMES[part]!, weather, moon: MOONS[day % BLOCK]!, mix };
}

export interface Wish { time?: Time; weather?: Weather; moon?: Moon }

/** When the sky will next look like this. A little way in, so there is time to use it. */
export function nextTime(seed: number, t: number, w: Wish): number | null {
  const now = skyAt(seed, t), slot0 = now.day * 4 + partOf(now.u);
  for (let i = 0; i < BLOCK * 4 * 12; i++) {
    const slot = slot0 + i, day = Math.floor(slot / 4), part = slot % 4;
    if (w.time && TIMES[part] !== w.time) continue;
    if (w.moon && MOONS[day % BLOCK] !== w.moon) continue;
    if (w.weather && weatherAt(seed, slot) !== w.weather) continue;
    const at = (day + startOf[part]! + C.fade * 1.05) * DAY;
    return i === 0 ? t : at;
  }
  return null;
}
