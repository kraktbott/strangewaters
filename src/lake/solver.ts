import { SPECIES } from '../config/fish';
import { TUNING } from '../config/tuning';
import { FACTORS, FACTOR_NAMES, MAP_H, far, inLake, landmark, type Factor, type Needs, type Value, type XY } from '../config/world';
import { nextTime } from './clock';
import { FIND, byAccident, onLine, type Lake } from './secrets';

/** What a player has to work with. Grows as the lake opens up. */
interface Known { spots: Set<string>; baits: Set<string>; met: Set<string> }

/**
 * Plays detective with only what the papers say, never looking at the answers
 * until the end. Returns why a lake is unfair, or null if it is fine.
 */
export function whyUnfair(l: Lake): string | null {
  const G = TUNING.gear, odd = SPECIES.filter((s) => s.rarity === 'uncommon'), rarity = Object.fromEntries(SPECIES.map((s) => [s.id, s.rarity]));
  const k: Known = { spots: new Set(['dock', 'reeds']), baits: new Set(['worm']), met: new Set(SPECIES.filter((s) => s.rarity === 'common').map((s) => s.id)) };
  const able = (n: Needs) => (!n.spot || k.spots.has(n.spot)) && (!n.bait || k.baits.has(n.bait)) && nextTime(l.seed, 0, { time: n.time, weather: n.weather, moon: n.moon }) !== null;
  const open = () => {
    if (k.met.has('minnow')) k.baits.add('minnow');
    if (k.met.has('lantern')) k.baits.add('grub');
    if (k.met.size >= G.boatAt) k.spots.add('still');
    if (k.met.size >= G.lineAt) k.spots.add('chapel');
    for (const s of odd) if (able(s.needs!)) k.met.add(s.id);
  };
  open(); open();

  const todo = new Set(l.order), stuck = () => `cannot reach ${[...todo].join(', ')}`;
  for (let round = 0; todo.size; round++) {
    if (round > 20) return stuck();
    let moved = false;
    for (const t of todo) {
      const papers = l.papers.filter((p) => p.target === t && !p.late);
      if (papers.some((p) => p.knows && !k.met.has(p.knows))) continue;
      const read: Partial<Record<Factor, Set<Value>>> = {};
      for (const p of papers) if (p.fact.kind === 'needs') {
        const a = p.fact.allowed, had = read[p.fact.factor];
        read[p.fact.factor] = new Set(had ? [...had].filter((v) => a.includes(v)) : a);
      }
      const solved: Record<string, Value> = {};
      for (const f of FACTOR_NAMES) if (read[f]) {
        if (read[f]!.size !== 1) return `${t}: ${f} is ${read[f]!.size ? 'vague' : 'contradicted'}`;
        solved[f] = [...read[f]!][0]!;
      }
      if (t === 'hidA' || t === 'hidB') {
        if (!k.spots.has('still') || (t === 'hidB' && !k.spots.has('hidA'))) continue;
        const why = searchMap(l, t);
        if (why) return why;
        if (t === 'hidB' && nextTime(l.seed, 0, solved) === null) return 'hidB: that sky never comes';
        k.spots.add(t); k.baits.add(t === 'hidA' ? 'thimble' : 'candle');
      } else {
        const want = { rare: 2, epic: 3, mythic: 4 }[rarity[t] as 'rare' | 'epic' | 'mythic'];
        if (Object.keys(solved).length !== want) return `${t}: papers cover ${Object.keys(solved).length} of ${want}`;
        if (FACTOR_NAMES.some((f) => l.needs[t]![f] !== solved[f])) return `${t}: papers lie`;
        if (!able(solved as Needs)) continue;
        k.met.add(t);
      }
      todo.delete(t); moved = true; open();
    }
    if (!moved) return stuck();
  }
  if (k.met.size !== SPECIES.length) return `only ${k.met.size} fish can be met`;

  // Variety: a lake where everything wants rain is dull even if it is fair.
  const uses: Record<string, number> = {};
  for (const n of Object.values(l.needs)) for (const f of FACTOR_NAMES) if (n[f]) { uses[f] = (uses[f] ?? 0) + 1; uses[n[f]!] = (uses[n[f]!] ?? 0) + 1; }
  if (FACTOR_NAMES.some((f) => !uses[f])) return 'dull: a condition is never used';
  if ([...FACTORS.time, ...FACTORS.weather, ...FACTORS.moon, ...FACTORS.depth].some((v) => (uses[v] ?? 0) > 3)) return 'dull: one condition everywhere';
  if (FACTORS.spot.some((v) => (uses[v] ?? 0) > 3)) return 'dull: everything lives in one place';
  if (l.order.some((t) => rarity[t] === 'rare' && byAccident(l.needs[t]!) > 0.09)) return 'too easy to catch by accident';
  // From the first two rare fish alone, a player on land always has a lead.
  if (l.order.slice(0, 2).some((t) => { const s = l.needs[t]?.spot; return s && s !== 'dock' && s !== 'reeds'; })) return 'no early lead';
  return null;
}

/** Every bit of water that fits what the papers say must be close enough to find the place from. */
export function searchMap(l: Lake, t: 'hidA' | 'hidB'): string | null {
  const facts = l.papers.filter((p) => p.target === t).map((p) => p.fact), at = l[t], slop = 0.011;
  let seen = 0;
  for (let y = 0.05; y < MAP_H; y += 0.006) for (let x = 0; x < 1; x += 0.006) {
    const p: XY = [x, y];
    const fits = facts.every((f) => {
      if (f.kind === 'line') return onLine(p, landmark(f.x).at, landmark(f.y).at) < slop;
      if (f.kind === 'far') return Math.abs(far(p, l.hidA) - far(landmark(f.p).at, landmark(f.q).at)) < slop;
      if (f.kind === 'side') return far(p, landmark(f.near).at) < far(p, landmark(f.other).at);
      return true;
    });
    if (!fits || !inLake(p)) continue;
    seen++;
    if (far(p, at) > FIND) return `${t}: the papers also fit somewhere else`;
  }
  return seen ? null : `${t}: nowhere fits`;
}
