/** The six things that decide what bites, and the places where it can. */
export const FACTORS = {
  spot: ['dock', 'reeds', 'still', 'chapel', 'hidA', 'hidB'],
  depth: ['shallow', 'middle', 'deep'],
  time: ['dawn', 'day', 'dusk', 'night'],
  weather: ['clear', 'rain', 'fog', 'storm'],
  bait: ['worm', 'minnow', 'grub', 'thimble', 'candle'],
  moon: ['new', 'half', 'full'],
} as const;
export type Factor = keyof typeof FACTORS;
export type Value<F extends Factor = Factor> = (typeof FACTORS)[F][number];
export type Spot = Value<'spot'>;
export type Depth = Value<'depth'>;
export type Time = Value<'time'>;
export type Weather = Value<'weather'>;
export type Bait = Value<'bait'>;
export type Moon = Value<'moon'>;
/** Everything that is true at the moment of a bite. */
export type Moment = { [F in Factor]: Value<F> };
/** Some of it: what a fish insists on. */
export type Needs = Partial<Moment>;

export const FACTOR_NAMES = Object.keys(FACTORS) as Factor[];
/** Factors the player waits for, not chooses. */
export const SKY_FACTORS: readonly Factor[] = ['time', 'weather', 'moon'];

export const meets = (m: Moment, n: Needs): boolean => FACTOR_NAMES.every((f) => n[f] === undefined || n[f] === m[f]);
export const misses = (m: Moment, n: Needs): Factor[] => FACTOR_NAMES.filter((f) => n[f] !== undefined && n[f] !== m[f]);

/** Words for the player. */
export const WORDS: { [F in Factor]: Record<Value<F>, string> } = {
  spot: { dock: 'the Old Dock', reeds: 'the Reed Beds', still: 'Stillwater', chapel: 'the Drowned Chapel', hidA: 'a place not on the map', hidB: 'a place not on the map' },
  depth: { shallow: 'in the shallows', middle: 'halfway out', deep: 'far out, where it is deep' },
  time: { dawn: 'dawn', day: 'day', dusk: 'dusk', night: 'night' },
  weather: { clear: 'clear', rain: 'rain', fog: 'fog', storm: 'storm' },
  bait: { worm: 'a worm', minnow: 'a minnow', grub: 'a glowing grub', thimble: 'the silver thimble', candle: 'the candle stub' },
  moon: { new: 'no moon', half: 'half moon', full: 'full moon' },
};

/** The lake seen from above. x 0..1 across, y 0..1.3 down. The dock is at the south end. */
export type XY = readonly [number, number];
export const MAP_H = 1.3;
export const SHORE: readonly XY[] = [
  [0.44, 1.215], [0.3, 1.2], [0.17, 1.13], [0.1, 1.0], [0.13, 0.88], [0.09, 0.76], [0.11, 0.62], [0.17, 0.5], [0.14, 0.38], [0.2, 0.25], [0.32, 0.17], [0.46, 0.12],
  [0.6, 0.14], [0.72, 0.2], [0.84, 0.25], [0.9, 0.36], [0.87, 0.48], [0.9, 0.6], [0.86, 0.72], [0.89, 0.84], [0.85, 0.97], [0.76, 1.07], [0.66, 1.15], [0.55, 1.2],
];
export interface Landmark { id: string; name: string; at: XY }
export const LANDMARKS: readonly Landmark[] = [
  { id: 'dock', name: 'the Old Dock', at: [0.5, 1.2] },
  { id: 'willow', name: 'the willow', at: [0.115, 1.08] },
  { id: 'mill', name: 'the mill', at: [0.055, 0.69] },
  { id: 'house', name: 'the house', at: [0.13, 0.27] },
  { id: 'quarry', name: 'the quarry', at: [0.46, 0.075] },
  { id: 'pines', name: 'the two pines', at: [0.83, 0.18] },
  { id: 'boathouse', name: 'the boathouse', at: [0.94, 0.55] },
  { id: 'pump', name: 'the pump house', at: [0.915, 0.92] },
  { id: 'post', name: 'the heron’s post', at: [0.62, 0.98] },
  { id: 'steeple', name: 'the steeple', at: [0.68, 0.44] },
];
export const landmark = (id: string): Landmark => LANDMARKS.find((l) => l.id === id)!;

export const PLACES: Record<'dock' | 'reeds' | 'still' | 'chapel', XY> = {
  dock: [0.5, 1.17], reeds: [0.2, 0.98], still: [0.42, 0.62], chapel: [0.645, 0.47],
};
/** One oar stroke, in map units. The pencil on the map counts in these. */
export const STROKE = 0.01;

export function inLake([x, y]: XY, margin = 0): boolean {
  let inside = false, near = Infinity;
  for (let i = 0, j = SHORE.length - 1; i < SHORE.length; j = i++) {
    const [ax, ay] = SHORE[i]!, [bx, by] = SHORE[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    near = Math.min(near, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return inside && near >= margin;
}
/** Where a boat ties up for a place on the shore: the nearest water with room to float. */
export function mooring(id: string): XY {
  const from = landmark(id).at, mid: XY = [0.49, 0.66];
  for (let t = 0; t < 1; t += 0.01) { const p: XY = [from[0] + (mid[0] - from[0]) * t, from[1] + (mid[1] - from[1]) * t]; if (inLake(p, 0.022)) return p; }
  return mid;
}
export const far = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
