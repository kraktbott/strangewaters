import type { Spot } from '../config/world';
import type { ShoreId } from '../config/story';
import type { Scene } from './scene';
import type { Renderer, SpriteOpts } from './renderer';
import type { RGB, Sky } from './light';

/** How each place on the lake looks. Where things stand, not what lives there. */
export interface Place {
  /** What is under your feet. All three hang the lamp in the same spot. */
  stand: 'dock' | 'walk' | 'bow';
  /** Far shore: sideways slip and size, against the view from the dock. */
  shore: { x: number; k: number; flip?: boolean };
  steeple: { x: number; k: number } | null;
  /** How ruffled the water is on an ordinary day. */
  chop: number;
  heron: readonly [number, number] | null;
}
export const PLACE_LOOKS: Record<Spot, Place> = {
  dock: { stand: 'dock', shore: { x: 0, k: 1 }, steeple: { x: 0.755, k: 1 }, chop: 1, heron: [0.42, 0.2] },
  reeds: { stand: 'walk', shore: { x: 0.34, k: 0.9 }, steeple: { x: 0.86, k: 0.8 }, chop: 0.85, heron: null },
  still: { stand: 'bow', shore: { x: 0.1, k: 0.62, flip: true }, steeple: { x: 0.2, k: 1.35 }, chop: 0.5, heron: null },
  chapel: { stand: 'bow', shore: { x: -0.3, k: 0.75 }, steeple: null, chop: 0.9, heron: null },
  hidA: { stand: 'bow', shore: { x: 0.2, k: 0.55 }, steeple: null, chop: 0.7, heron: null },
  hidB: { stand: 'bow', shore: { x: -0.1, k: 0.5, flip: true }, steeple: null, chop: 0.6, heron: null },
};

/** x in screen widths from the middle at that distance, s below the horizon, width in screen widths. */
type Thing = readonly [x: number, s: number, w: number, flip?: boolean];
const REEDS: readonly Thing[] = [
  [-0.62, 0.055, 0.1], [-0.5, 0.05, 0.1, true], [-0.36, 0.06, 0.09], [0.42, 0.055, 0.1, true], [0.56, 0.05, 0.11], [0.68, 0.06, 0.1, true],
  [-0.72, 0.12, 0.17], [-0.56, 0.13, 0.16, true], [0.52, 0.12, 0.17], [0.66, 0.14, 0.19, true], [-0.72, 0.26, 0.28], [0.68, 0.28, 0.3, true],
];
const TREES: readonly Thing[] = [[-0.1, 0.05, 0.15], [0.2, 0.058, 0.17, true], [-0.52, 0.09, 0.27, true], [0.6, 0.12, 0.36], [-0.58, 0.24, 0.52]];
const LAMPS: readonly Thing[] = [[-0.075, 0.03, 0.02], [0.09, 0.03, 0.02], [-0.13, 0.055, 0.03], [0.155, 0.055, 0.03], [-0.24, 0.1, 0.045], [0.27, 0.1, 0.045], [-0.42, 0.19, 0.075], [0.47, 0.2, 0.08]];

const mix3 = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Who is about, and how far along the bank they stand. */
const ABOUT: Partial<Record<ShoreId, readonly [string, number]>> = { boathouse: ['p_pyke', 0.2], mill: ['p_wren', 0.17], pump: ['p_alder', 0.16] };

/** Tied up at the edge of the lake, looking at the land for once. */
export function drawShore(id: ShoreId, sc: Scene, R: Renderer, L: Sky, tint: RGB, t: number, calm: number) {
  const name = `s_${id}`, [px, py] = sc.toScreen(0, 0.075), w = Math.min(R.w * 1.02, R.horizon * 1.62), h = w * R.ratio(name), fade = 1 - L.fog * 0.45, col = mix3(tint, L.skyLow, 0.08);
  if (!R.has(name)) return;
  R.draw(name, { x: px, y: py + h * 0.44, w, h: -h * 0.94, flat: true, tint: col, alpha: 0.4 * fade, swim: t * 1.3, swimAmp: 0.014 * (1 - calm * 0.8) });
  // The bank runs on past the edges of the picture.
  for (let i = 0; i < 16; i++) { const x = (i / 15) * R.w, g = Math.sin(i * 12.9) * 0.5; R.dab(2, x, py - R.w * (0.012 + g * 0.006), R.w * 0.17, R.w * 0.045, g * 0.1, mix3(L.shoreDark, L.shoreLit, 0.3 + g * 0.3), 0.8 * fade); }
  R.draw(name, { x: px, y: py - h * 0.455, w, flat: true, tint: col, alpha: fade });
  const who = ABOUT[id];
  if (who && R.has(who[0])) { const pw = w * 0.105, ph = pw * R.ratio(who[0]); R.draw(who[0], { x: px + who[1] * w, y: py - h * 0.05 - ph * 0.5 + Math.sin(t * 1.1) * 0.6, w: pw, flat: true, tint: mix3(tint, L.skyLow, 0.04), alpha: fade, sway: 0.004 * Math.sin(t * 0.8) }); }
  const n = 22; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, wob = Math.sin(t * 1.2 + i * 2.4); R.dab(2, q * R.w + wob * 3, py + (i % 3) * R.w * 0.006, R.w * 0.09, R.w * 0.012, 0, mix3(mix3(L.deep, L.near, 0.5), i % 2 ? L.skyLow : L.glint, 0.35), 0.6 * fade); }
}

/** Everything that stands in the water between you and the far shore. */
export function drawPlace(spot: Spot, sc: Scene, R: Renderer, L: Sky, tint: RGB, t: number, calm: number) {
  const stand = (name: string, [x, s, w, flip]: Thing, o: Partial<SpriteOpts> = {}, mirror = 0.3) => {
    const [px, py] = sc.toScreen(x, s), W = w * R.w, h = W * R.ratio(name), far = Math.max(0, 1 - s / 0.3);
    // Distance and fog both let the background through.
    const alpha = (1 - 0.32 * far) * (1 - L.fog * (0.35 + 0.5 * far)), base = { x: px, w: W, flip: !!flip, flat: true, tint: mix3(tint, L.skyLow, 0.1 + 0.25 * far), ...o };
    R.draw(name, { ...base, y: py + h * 0.49, h: -h, alpha: alpha * mirror * (1 - 0.3 * far), swim: t * 1.4 + x * 9, swimAmp: 0.02 * (1 - calm * 0.8), sway: -(o.sway ?? 0) });
    R.draw(name, { ...base, y: py - h * 0.49, h, alpha });
    // The lake laps over the foot of it, so nothing ends in a ruled line.
    const n = Math.max(3, Math.round(w * 16)), lap = mix3(mix3(L.deep, L.near, 0.5), L.skyLow, 0.25 + 0.55 * far), foot = name === 'apple' ? 0.16 : name === 'streetlamp' ? 0.3 : name === 'chapel' ? 0.66 : 0.8, off = name === 'chapel' ? 0.13 : name === 'reeds' ? (flip ? 0.12 : -0.12) : 0;
    for (let i = 0; i < n; i++) { const q = (i + 0.5) / n - 0.5, wob = Math.sin(t * 1.3 + i * 2.4 + x * 20); R.dab(2, px + (q * foot + off) * W + wob * 2, py - h * 0.004 + (i % 3) * W * 0.008 - wob, (W * foot * 1.9) / n + 5, Math.max(2.5, W * 0.03), 0, i % 2 ? lap : mix3(lap, L.glint, 0.3), 0.75 * alpha); }
    return [px, py, h] as const;
  };
  if (spot === 'reeds') for (const r of REEDS) stand('reeds', r, { sway: (0.05 + 0.025 * Math.sin(t * 0.8 + r[0] * 7) + 0.012 * Math.sin(t * 2.1 + r[0] * 13)) * (r[3] ? -1 : 1) * (1 - calm * 0.9) }, 0.34);
  if (spot === 'chapel') {
    const [x, y, h] = stand('chapel', [0.2, 0.095, 0.72], {}, 0.36), hw = R.w * 0.062;
    if (R.has('heron') && calm < 0.5) R.draw('heron', { x: x + R.w * 0.19, y: y - h * 0.325 - hw * R.ratio('heron') * 0.2, w: hw, flat: true, flip: true, tint: mix3(tint, L.skyLow, 0.25), alpha: (1 - L.fog * 0.7) * (1 - calm * 2) });
  }
  if (spot === 'hidA') for (const a of TREES) stand('apple', a, { sway: 0.006 * Math.sin(t * 0.7 + a[0] * 5) * (1 - calm) }, 0.34);
  if (spot === 'hidB') for (const a of LAMPS) {
    const [x, y, h] = stand('streetlamp', a, { glow: 0.5 }, 0.4), f = 0.92 + 0.08 * Math.sin(t * 5 + a[0] * 40) * Math.sin(t * 1.7 + a[0] * 11), g = (0.45 + 0.55 * L.dark) * (1 - 0.5 * calm) * f, top = h * 0.76;
    R.glow(x, y - top, a[2] * R.w * 2.6, [1, 0.8, 0.45], 0.55 * g);
    R.glow(x, y - top, a[2] * R.w * 0.7, [1, 0.95, 0.75], 0.7 * g);
    // Its light on the water, broken by the ripples.
    for (let i = 0; i < 5; i++) R.dab(2, x + Math.sin(t * 1.6 + i * 2 + a[0] * 9) * a[2] * R.w * 0.16, y + top * (0.5 + i * 0.13), a[2] * R.w * (0.8 - i * 0.07), a[2] * R.w * 0.13, 0, [1, 0.82, 0.48], 0.34 * g);
  }
}
