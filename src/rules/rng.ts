export type Rng = () => number;

/** Small seedable generator, so every simulation and test can be replayed. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (r: Rng, lo: number, hi: number) => lo + (hi - lo) * r();

/** Bell-ish value in -1..1, centred on 0. */
export const bell = (r: Rng) => (r() + r() + r()) / 1.5 - 1;

export function pickWeighted<T>(r: Rng, items: readonly T[], weight: (t: T) => number): T {
  let total = 0;
  for (const i of items) total += Math.max(0, weight(i));
  let roll = r() * total;
  for (const i of items) {
    roll -= Math.max(0, weight(i));
    if (roll < 0) return i;
  }
  return items[items.length - 1]!;
}
