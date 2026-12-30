import { SPECIES, speciesById, type Species } from '../config/fish';
import { BAIT_LEFT, BLUNT, LANE, LIKE, LINES, NOT, NOT_CLOSE, PLAIN, TRIED, TRIED_FRAMES, VOICES, type Voice } from '../config/clues';
import { FACTORS, FACTOR_NAMES, LANDMARKS, PLACES, SKY_FACTORS, STROKE, WORDS, far, inLake, landmark, type Factor, type Needs, type Value, type XY } from '../config/world';
import { makeRng, type Rng } from '../rules/rng';

export type Target = string; // a species id, 'hidA' or 'hidB'

/** What a paper really says, for the solver. The player only sees the words. */
export type Fact =
  | { kind: 'needs'; factor: Factor; allowed: readonly Value[] }
  | { kind: 'line'; x: string; y: string }
  | { kind: 'far'; from: 'hidA'; p: string; q: string }
  | { kind: 'side'; near: string; other: string }
  | { kind: 'colour' };

export interface Paper {
  id: string;
  target: Target;
  from: string;
  /** {A} stands for whatever the player named the first hidden place. */
  text: string;
  fact: Fact;
  /** Fish that must have been met for this to mean anything. */
  knows?: string;
  /** Held back unless someone is stuck. */
  late?: boolean;
}

export interface Lake {
  seed: number;
  needs: Record<string, Needs>;
  hidA: XY;
  hidB: XY;
  hidBSky: Needs;
  /** Targets in the order their papers start to arrive. */
  order: Target[];
  papers: Paper[];
}

/** How close a boat must stop to find a hidden place, in map units. */
export const FIND = 0.045;

const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
const shuffle = <T,>(r: Rng, a: readonly T[]): T[] => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!]; } return o; };
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? `{${k}}`);
const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/** How often each condition holds for someone who is not trying. */
const CHANCE: Record<string, number> = {
  dock: 0.35, reeds: 0.2, still: 0.2, chapel: 0.15, hidA: 0.07, hidB: 0.05, shallow: 0.3, middle: 0.4, deep: 0.3, dawn: 0.14, day: 0.36, dusk: 0.2, night: 0.3,
  clear: 0.38, rain: 0.25, fog: 0.25, storm: 0.12, worm: 0.6, minnow: 0.25, grub: 0.15, thimble: 0.02, candle: 0.02, new: 0.25, half: 0.5, full: 0.25,
};
/** The first evening: nobody should meet a rare fish by simply turning up. */
const FIRST: Needs = { spot: 'dock', time: 'dusk', weather: 'clear', moon: 'half', bait: 'worm' };
const OPENING = (n: Needs) => FACTOR_NAMES.every((f) => f === 'depth' || !n[f] || n[f] === FIRST[f]);
export const byAccident = (n: Needs) => Object.values(n).reduce((p, v) => p * CHANCE[v]!, 1);

/** 0 from the start, 1 needs the boat, 2 the long line, 3 the first hidden place, 4 the second. */
export const levelOf = (n: Needs) => Math.max(n.spot === 'still' ? 1 : n.spot === 'chapel' ? 2 : n.spot === 'hidA' ? 3 : n.spot === 'hidB' ? 4 : 0, n.bait === 'thimble' ? 3 : n.bait === 'candle' ? 4 : 0);

const RARE = SPECIES.filter((s) => s.rarity === 'rare').map((s) => s.id);
const EPIC = SPECIES.filter((s) => s.rarity === 'epic').map((s) => s.id);
const ODDFISH = SPECIES.filter((s) => s.rarity === 'uncommon');
/** Uncommon fish that want exactly this. */
const kin = (f: Factor, v: Value): Species | undefined => ODDFISH.find((s) => s.needs![f] === v);

const CHOICES: { [F in Factor]: readonly Value<F>[] } = {
  spot: ['dock', 'reeds', 'still', 'chapel'], depth: FACTORS.depth, time: FACTORS.time, weather: FACTORS.weather, bait: ['minnow', 'grub'], moon: FACTORS.moon,
};

function drawNeeds(r: Rng, n: number, spots: readonly Value<'spot'>[], fixed: Needs = {}): Needs {
  const out: Record<string, Value> = { ...fixed } as Record<string, Value>;
  const free = shuffle(r, FACTOR_NAMES.filter((f) => out[f] === undefined));
  // A place is the best thing to know first, so most fish have one.
  if (!out.spot && (n > 2 || r() < 0.7)) { free.splice(free.indexOf('spot'), 1); free.unshift('spot'); }
  let left = n;
  for (const f of free) {
    if (!left) break;
    // Never three sky conditions at once: that could mean a very long wait.
    if (SKY_FACTORS.includes(f) && SKY_FACTORS.filter((k) => out[k]).length === 2) continue;
    out[f] = f === 'spot' ? pick(r, spots) : pick(r, CHOICES[f] as readonly Value[]);
    left--;
  }
  return out as Needs;
}

const same = (a: Needs, b: Needs) => FACTOR_NAMES.every((f) => a[f] === b[f]);

/** Points where two sight lines cross, in open water away from everything known. */
function crossing(a: XY, b: XY, c: XY, d: XY): XY | null {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
  // Lines that nearly agree make a vague crossing.
  if (Math.abs(den) / (Math.hypot(rx, ry) * Math.hypot(sx, sy)) < 0.6) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t > 0.1 && t < 0.9 && u > 0.1 && u < 0.9 ? [a[0] + rx * t, a[1] + ry * t] : null;
}
const clearOf = (p: XY, others: readonly XY[], d = 0.14) => others.every((o) => far(p, o) > d);
const KNOWN: readonly XY[] = [...Object.values(PLACES), landmark('post').at, landmark('steeple').at];
const pairs = LANDMARKS.flatMap((x, i) => LANDMARKS.slice(i + 1).map((y) => [x, y] as const));
const onLine = (p: XY, x: XY, y: XY) => { const dx = y[0] - x[0], dy = y[1] - x[1], l = Math.hypot(dx, dy), t = ((p[0] - x[0]) * dx + (p[1] - x[1]) * dy) / (l * l); return t < 0 || t > 1 ? 9 : Math.abs((p[0] - x[0]) * dy - (p[1] - x[1]) * dx) / l; };

function drawPlaces(r: Rng) {
  for (;;) {
    const [x1, y1] = shuffle(r, pick(r, pairs)) as [typeof LANDMARKS[0], typeof LANDMARKS[0]], [x2, y2] = shuffle(r, pick(r, pairs)) as [typeof LANDMARKS[0], typeof LANDMARKS[0]];
    if (new Set([x1.id, y1.id, x2.id, y2.id]).size < 4) continue;
    const a = crossing(x1.at, y1.at, x2.at, y2.at);
    if (!a || !inLake(a, 0.06) || !clearOf(a, KNOWN)) continue;
    // The second place: on a line, and a known distance from the first.
    for (let i = 0; i < 60; i++) {
      const [x, y] = shuffle(r, pick(r, pairs)) as [typeof LANDMARKS[0], typeof LANDMARKS[0]], [p, q] = pick(r, pairs), d = far(p.at, q.at);
      if (d < 0.22 || d > 0.75) continue;
      const hits: XY[] = [], l = far(x.at, y.at);
      const ux = (y.at[0] - x.at[0]) / l, uy = (y.at[1] - x.at[1]) / l, m = (a[0] - x.at[0]) * ux + (a[1] - x.at[1]) * uy, h2 = d * d - ((a[0] - x.at[0] - ux * m) ** 2 + (a[1] - x.at[1] - uy * m) ** 2);
      // A line that only grazes the circle would be vague.
      if (h2 < (d * 0.6) ** 2) continue;
      for (const s of [-1, 1]) { const t = m + s * Math.sqrt(h2); if (t > 0.08 * l && t < 0.92 * l) hits.push([x.at[0] + ux * t, x.at[1] + uy * t]); }
      const good = hits.filter((b) => inLake(b, 0.06) && clearOf(b, KNOWN) && far(a, b) > 0.2);
      if (!good.length) continue;
      const b = pick(r, good), end = far(b, x.at) < far(b, y.at) ? x : y, other = end === x ? y : x;
      if (Math.abs(far(b, x.at) - far(b, y.at)) < 0.12) continue;
      if (hits.length === 2) { const o = hits[0] === b ? hits[1]! : hits[0]!; if (far(o, end.at) < far(o, other.at) + 0.06) continue; }
      return { hidA: a, hidB: b, lineA1: [x1.id, y1.id], lineA2: [x2.id, y2.id], lineB: [x.id, y.id], same: [p.id, q.id], side: [end.id, other.id] } as const;
    }
  }
}

/** Draws one lake. The same number always gives the same lake. */
function attempt(seed: number, r: Rng): Lake {
  const needs: Record<string, Needs> = {}, spots4 = CHOICES.spot;
  const fits = (n: Needs, most: number) => byAccident(n) <= most && !Object.values(needs).some((o) => same(o, n)) && !(n.weather === 'clear' && n.time === 'day') && !OPENING(n);
  const draw = (id: string, most: number, make: () => Needs) => { let n = make(); while (!fits(n, most)) n = make(); needs[id] = n; };
  const rares = shuffle(r, RARE), epics = shuffle(r, EPIC);
  // The first two can be worked out from land.
  rares.forEach((id, i) => draw(id, 0.085, () => { let n; do n = drawNeeds(r, 2, i < 2 ? ['dock', 'reeds'] : spots4); while (i < 2 && n.bait === 'grub'); return n; }));
  epics.forEach((id, i) => draw(id, 0.02, () => drawNeeds(r, 3, i === 0 ? ['dock', 'reeds', 'still'] : i === 1 ? spots4 : ['hidA'])));
  draw('valley', 1, () => drawNeeds(r, 2, spots4, { spot: pick(r, ['still', 'chapel', 'reeds'] as const), bait: 'thimble' }));
  draw('bell', 1, () => drawNeeds(r, 2, ['hidB'], { spot: pick(r, ['hidB', 'chapel'] as const), bait: 'candle' }));

  const P = drawPlaces(r);
  const skyF = pick(r, ['time', 'weather', 'moon'] as const);
  const hidBSky = { [skyF]: skyF === 'time' ? pick(r, ['night', 'dawn', 'dusk'] as const) : skyF === 'weather' ? pick(r, ['fog', 'rain'] as const) : pick(r, ['full', 'new'] as const) } as Needs;

  const papers: Paper[] = [], used = new Set<string>(), leant = new Set<string>(), ruled = new Set<Factor>();
  const fresh = (lines: readonly string[]) => { const f = shuffle(r, lines); const l = f.find((x) => !used.has(x)) ?? f[0]!; used.add(l); return l; };
  const voices = Object.keys(VOICES) as Voice[];
  let vq: Voice[] = [], fq: ((l: string[]) => string)[] = [];
  const tried = () => (fq.length ? fq : (fq = shuffle(r, [...TRIED_FRAMES]))).pop()!;
  const voice = () => (vq.length ? vq : (vq = shuffle(r, voices))).pop()!;

  const fishPapers = (id: string) => {
    const sp = speciesById(id), called = sp.called!, n = needs[id]!, fs = shuffle(r, FACTOR_NAMES.filter((f) => n[f]));
    let hard = 0;
    fs.forEach((f, i) => {
      const v = n[f]!, friend = kin(f, v), oddBait = v === 'thimble' || v === 'candle';
      const options: ('plain' | 'like' | 'not')[] = ['plain'];
      if (friend && !oddBait && !leant.has(friend.id)) options.push('like', 'like');
      if (!oddBait && v !== 'hidA' && v !== 'hidB' && !ruled.has(f)) options.push('not');
      // At least one indirect clue each; the rarer the fish, the fewer plain ones.
      const wantHard = sp.rarity === 'rare' ? hard < 1 && i === fs.length - 1 : r() < 0.75;
      const style = wantHard && options.length > 1 ? pick(r, options.slice(1)) : sp.rarity === 'rare' ? pick(r, options) : 'plain';
      if (style !== 'plain') hard++;
      // Ruling things out is a form to fill in if it happens often. Once for each kind of thing, at most.
      if (style === 'not') ruled.add(f);
      let said: string, knows: string | undefined;
      if (style === 'like') { said = fill(fresh(LIKE[f]), { fish: friend!.name.replace(/^The /, '') }); knows = friend!.id; leant.add(knows); }
      else if (style === 'not') {
        const others = (f === 'bait' ? ['worm', 'minnow', 'grub'] : f === 'spot' ? CHOICES.spot : FACTORS[f]).filter((x) => x !== v);
        const order = shuffle(r, others), close = fresh(f === 'bait' ? BAIT_LEFT[v as 'worm'] : NOT_CLOSE[f]);
        if (r() < 0.4) said = `${capital(order.map((x) => fresh((NOT[f] as Record<string, readonly string[]>)[x]!)).join(', '))}. ${close}`;
        else said = `${tried()(order.map((x) => (TRIED[f] as Record<string, string>)[x]!))} ${close}`;
      } else said = fresh((PLAIN[f] as Record<string, readonly string[]>)[v]!);
      const w = voice(), open = fill(fresh(VOICES[w].open), { called, Called: capital(called) });
      papers.push({ id: `${id}.${i}`, target: id, from: VOICES[w].from, text: `${open} ${said}`, fact: { kind: 'needs', factor: f, allowed: [v] }, ...(knows ? { knows } : {}) });
    });
    const f = [...fs].reverse().find((x) => !['hidA', 'hidB', 'thimble', 'candle'].includes(n[x]!))!, v = n[f]!;
    papers.push({ id: `${id}.late`, target: id, from: VOICES.ferry.from, text: `About ${called}. ${fill(BLUNT[f], { v: WORDS[f][v as never] })}`, fact: { kind: 'needs', factor: f, allowed: [v] }, late: true });
  };
  const nm = (id: string) => landmark(id).name;
  const place = (id: string, target: Target, text: string, fact: Fact, late = false) => papers.push({ id, target, from: VOICES[voice()].from, text: capital(text), fact, ...(late ? { late } : {}) });

  const order: Target[] = [];
  const byLevel = [...rares].sort((a, b) => levelOf(needs[a]!) - levelOf(needs[b]!));
  order.push(byLevel[0]!, byLevel[1]!, 'hidA', ...byLevel.slice(2), epics[0]!, epics[1]!, 'valley', 'hidB', epics[2]!, 'bell');
  for (const t of order) {
    if (t === 'hidA') {
      place('hidA.0', t, fill(fresh(LINES.first), { x: nm(P.lineA1[0]), y: nm(P.lineA1[1]) }), { kind: 'line', x: P.lineA1[0], y: P.lineA1[1] });
      place('hidA.1', t, fill(fresh(LINES.second), { x: nm(P.lineA2[0]), y: nm(P.lineA2[1]) }), { kind: 'line', x: P.lineA2[0], y: P.lineA2[1] });
      place('hidA.2', t, fresh(LINES.what), { kind: 'colour' });
    } else if (t === 'hidB') {
      const plain = fresh((PLAIN[skyF] as Record<string, readonly string[]>)[hidBSky[skyF]!]!);
      place('hidB.0', t, fill(fresh(LANE.line), { x: nm(P.lineB[0]), y: nm(P.lineB[1]) }), { kind: 'line', x: P.lineB[0], y: P.lineB[1] });
      place('hidB.1', t, fill(fresh(LANE.far), { a: '{A}', p: nm(P.same[0]), q: nm(P.same[1]) }), { kind: 'far', from: 'hidA', p: P.same[0], q: P.same[1] });
      place('hidB.2', t, fill(fresh(LANE.sky), { plain }), { kind: 'needs', factor: skyF, allowed: [hidBSky[skyF]!] });
      place('hidB.3', t, fill(fresh(LANE.side), { x: nm(P.side[0]), y: nm(P.side[1]) }), { kind: 'side', near: P.side[0], other: P.side[1] });
    } else fishPapers(t);
  }
  return { seed, needs, hidA: P.hidA, hidB: P.hidB, hidBSky, order, papers };
}

/** Draws lakes until one passes the check, so no player ever gets a lake that cannot be solved. */
export function drawLake(seed: number, check: (l: Lake) => string | null): Lake {
  const r = makeRng(seed);
  for (let i = 0; i < 200; i++) {
    const l = attempt(seed, r);
    if (check(l) === null) return l;
  }
  throw new Error('No solvable lake');
}

export { onLine, STROKE };
