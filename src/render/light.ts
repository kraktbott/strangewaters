/** The colours of the lake at each hour. See docs/STYLE.md. */
export type RGB = readonly [number, number, number];
const c = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;

const KEYS = {
  golden: {
    skyTop: c('#6f9a9c'), skyMid: c('#d3be8f'), skyLow: c('#f8d592'), cloudLit: c('#ffeac2'), cloudShade: c('#b8957f'),
    hills: c('#8f9c8a'), shoreDark: c('#2c4038'), shoreLit: c('#b3965c'), deep: c('#1d4848'), near: c('#4f7050'),
    glint: c('#fff0c4'), sun: c('#fff3c8'), ambient: [1.04, 0.96, 0.84] as RGB, lamp: 0.3, dark: 0.15, sunX: 0.3, sunY: 0.2, mist: 0.25, ink: c('#24302b'),
  },
  dusk: {
    skyTop: c('#35506a'), skyMid: c('#a57f86'), skyLow: c('#f0a06c'), cloudLit: c('#fab88c'), cloudShade: c('#675b74'),
    hills: c('#5d687a'), shoreDark: c('#1c2b32'), shoreLit: c('#665d5a'), deep: c('#15313d'), near: c('#2b4848'),
    glint: c('#ffc698'), sun: c('#ffd0a0'), ambient: [0.76, 0.68, 0.72] as RGB, lamp: 0.75, dark: 0.55, sunX: 0.28, sunY: 0.0, mist: 0.4, ink: c('#141d24'),
  },
  night: {
    skyTop: c('#0e1e2a'), skyMid: c('#1b3a45'), skyLow: c('#41706b'), cloudLit: c('#5f8882'), cloudShade: c('#162c37'),
    hills: c('#20404a'), shoreDark: c('#0a161b'), shoreLit: c('#28474e'), deep: c('#081b23'), near: c('#143331'),
    glint: c('#d3ead2'), sun: c('#f2f3d8'), ambient: [0.36, 0.46, 0.52] as RGB, lamp: 1, dark: 1, sunX: 0.84, sunY: 0.42, mist: 0.55, ink: c('#071014'),
  },
  dawn: {
    skyTop: c('#8aa6ad'), skyMid: c('#d8c4be'), skyLow: c('#f5d5b8'), cloudLit: c('#fde8d8'), cloudShade: c('#a8a0aa'),
    hills: c('#a5b2b0'), shoreDark: c('#3f5553'), shoreLit: c('#a0a89c'), deep: c('#32585d'), near: c('#5f7f70'),
    glint: c('#fff4e4'), sun: c('#fff0dc'), ambient: [0.92, 0.91, 0.93] as RGB, lamp: 0.35, dark: 0.35, sunX: 0.74, sunY: 0.1, mist: 0.95, ink: c('#26363a'),
  },
  day: {
    skyTop: c('#7eafb5'), skyMid: c('#bcd4c6'), skyLow: c('#eae8ca'), cloudLit: c('#fcf8e6'), cloudShade: c('#a8bcb8'),
    hills: c('#94afac'), shoreDark: c('#33503f'), shoreLit: c('#94a46c'), deep: c('#285d5b'), near: c('#5e8c64'),
    glint: c('#ffffff'), sun: c('#fffbe8'), ambient: [1, 1, 0.97] as RGB, lamp: 0, dark: 0, sunX: 0.62, sunY: 0.78, mist: 0.15, ink: c('#20332f'),
  },
};

export type HourName = keyof typeof KEYS;
type Key = (typeof KEYS)['golden'];
export type Light = { [K in keyof Key]: Key[K] };

const CYCLE: readonly [number, HourName][] = [
  [0, 'golden'], [0.14, 'golden'], [0.3, 'dusk'], [0.36, 'dusk'], [0.5, 'night'], [0.7, 'night'], [0.8, 'dawn'], [0.84, 'dawn'], [0.9, 'day'], [0.95, 'day'], [1, 'golden'],
];

export function lightAt(t: number): Light {
  const u = ((t % 1) + 1) % 1;
  let i = 1;
  while (i < CYCLE.length - 1 && CYCLE[i]![0] < u) i++;
  const [t0, a] = CYCLE[i - 1]!, [t1, b] = CYCLE[i]!;
  let k = (u - t0) / (t1 - t0);
  k = k * k * (3 - 2 * k);
  const A = KEYS[a] as Key, B = KEYS[b] as Key, out: Record<string, unknown> = {};
  for (const key of Object.keys(A) as (keyof Key)[]) {
    const x = A[key], y = B[key];
    out[key] = typeof x === 'number' ? x + ((y as number) - x) * k : (x as RGB).map((v, j) => v + ((y as RGB)[j]! - v) * k);
  }
  // Sun and moon never slide across the sky to swap: the brightness dips instead.
  if (Math.abs(A.sunX - B.sunX) > 0.1) {
    const near = k < 0.5 ? A : B, dip = Math.abs(k - 0.5) * 2;
    out.sunX = near.sunX;
    out.sunY = near.sunY + (k < 0.5 ? -1 : -1) * (1 - dip) * 0.5;
  }
  return out as Light;
}

export const hourTime: Record<HourName, number> = { golden: 0.05, dusk: 0.33, night: 0.6, dawn: 0.82, day: 0.92 };

/** Relative luminance of the sky where words sit, 0..1. Decides pale or dark lettering. */
export function skyBrightness(l: Light): number {
  const lin = (v: number) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = l.skyMid.map((v, i) => lin((v + l.skyLow[i]!) / 2)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
