import { speciesById } from '../config/fish';
import { TUNING } from '../config/tuning';
import { page } from '../config/story';
import { pickWeighted, type Rng } from '../rules/rng';
import { rollWeight } from '../rules/catch';
import { SPECIES } from '../config/fish';
import type { Kept, Save } from './save';
import type { World } from './world';

const T = TUNING.trade;
export interface Good { id: 'boat' | 'line' | 'trap' | 'trap2' | 'basket' | 'glass' | 'lamps' | 'wireless' | `float:${string}`; name: string; text: string; cost: number; pic: string }
export const FLOATS: Record<string, { name: string; text: string }> = {
  red: { name: 'Red float', text: 'The one you came with.' }, yellow: { name: 'Yellow float', text: 'Identical to the red, except in the obvious way.' }, green: { name: 'Green float', text: 'Harder to see. Some people like that.' },
  blue: { name: 'Blue float', text: 'Somebody ordered it and never came.' }, white: { name: 'White float', text: 'It shows up at night, whether you want it to or not.' },
};
export type TrapCatch = { /** Still in the trap, for want of room. */ left: number; fish: Kept[]; page?: string };

/** Coins, the basket, Nell Pyke's shelves, and what is on the bottom. */
export class Trade {
  constructor(private w: World, private rng: Rng) {}
  private get s(): Save { return this.w.save; }

  /** Only fish somebody would eat. Nobody buys the odd ones. */
  buys(id: string): boolean { const r = speciesById(id)?.rarity; return r === 'common' || r === 'uncommon'; }
  worth(k: Kept): number {
    const sp = speciesById(k.id)!, base = T.worth[sp.rarity as 'common' | 'uncommon'] ?? 0;
    return Math.max(1, Math.round(base * (1 - T.byWeight + T.byWeight * (k.kg / sp.weight.typical)) * (k.mut ? T.odd : 1)));
  }
  get room() { return (this.s.own.basket ? T.bigBasket : T.basket) - this.s.basket.length; }
  get basketWorth() { return this.s.basket.reduce((n, k) => n + this.worth(k), 0); }
  keep(k: Kept): boolean { if (this.room <= 0 || !this.buys(k.id)) return false; this.s.basket.push({ id: k.id, kg: k.kg, ...(k.mut ? { mut: k.mut } : {}) }); return true; }
  sell(): number { const n = this.basketWorth; this.s.coins += n; this.s.basket = []; return n; }

  /** What is on the shelf today. Things that open the lake come first. */
  goods(): Good[] {
    const s = this.s, out: Good[] = [];
    if (!s.gear.boat) out.push({ id: 'boat', name: 'A rowing boat', text: 'Drifted in. Nobody has asked for it. Goes anywhere but the deep water by the steeple.', cost: T.boat, pic: 'boat' });
    else if (!s.gear.line) out.push({ id: 'line', name: 'A longer line', text: 'Long enough for the deep water, over by the steeple.', cost: T.line, pic: 'line' });
    if (s.own.traps === 0) out.push({ id: 'trap', name: 'A trap', text: 'Leave it on the bottom and go home. It fills up by itself.', cost: T.trap, pic: 'trap' });
    else if (s.own.traps === 1) out.push({ id: 'trap2', name: 'Another trap', text: 'For somewhere else.', cost: T.trap2, pic: 'trap' });
    if (!s.own.basket) out.push({ id: 'basket', name: 'A bigger basket', text: `Holds ${T.bigBasket}. The old one can go back to being a hat.`, cost: T.bigBasketCost, pic: 'basket' });
    if (s.gear.line) {
      if (!s.own.extra.includes('glass')) out.push({ id: 'glass', name: 'A weather glass', text: 'Tap it, and it says what the sky means to do next. Look under Sit.', cost: T.glass, pic: 'glass' });
      if (!s.own.extra.includes('lamps')) out.push({ id: 'lamps', name: 'A string of lamps', text: 'For the dock. So that people can find you.', cost: T.lamps, pic: 'lamps' });
      if (!s.own.extra.includes('wireless')) out.push({ id: 'wireless', name: 'A wireless', text: 'It only gets the one station, and nobody knows whose it is.', cost: T.wireless, pic: 'wireless' });
    }
    if (s.gear.boat) for (const [k, f] of Object.entries(FLOATS)) if (!s.own.floats.includes(k)) out.push({ id: `float:${k}`, name: f.name, text: f.text, cost: T.float, pic: 'floats' });
    return out;
  }
  buy(id: Good['id']): boolean {
    const g = this.goods().find((x) => x.id === id), s = this.s;
    if (!g || s.coins < g.cost) return false;
    s.coins -= g.cost;
    if (id === 'boat') s.gear.boat = true; else if (id === 'line') s.gear.line = true;
    else if (id === 'trap' || id === 'trap2') s.own.traps++;
    else if (id === 'basket') s.own.basket = true;
    else if (id === 'glass' || id === 'lamps' || id === 'wireless') s.own.extra.push(id);
    else { const f = id.slice(6); s.own.floats.push(f); s.float = f; }
    return true;
  }

  // ---- Traps ------------------------------------------------------------------

  /** A name for where the boat is now, as far as a trap is concerned. */
  get here(): string { return this.s.shore ?? this.s.spot; }
  get trapHere() { return this.s.traps.find((t) => t.at === this.here); }
  get spare() { return this.s.own.traps - this.s.traps.length; }
  set(now: number): boolean { if (this.spare <= 0 || this.trapHere) return false; this.s.traps.push({ at: this.here, since: now }); return true; }
  /** How many are in it. A clock set back empties nothing; it only starts the wait again. */
  catchOf(t: { since: number }, now: number): number {
    if (now < t.since) t.since = now;
    return Math.min(TUNING.trap.most, Math.floor(((now - t.since) / 3.6e6 / TUNING.trap.fullHours) * TUNING.trap.most + 0.001));
  }
  pull(now: number): TrapCatch | null {
    const s = this.s, t = this.trapHere;
    if (!t) return null;
    const n = this.catchOf(t, now), hours = (now - t.since) / 3.6e6, known = SPECIES.filter((x) => x.rarity === 'common' && this.w.met(x.id)), fish: Kept[] = [];
    for (let i = 0; i < n && known.length; i++) { const sp = pickWeighted(this.rng, known, (x) => (x.home!.spots.includes(s.spot) ? 1 : 0.3) / Math.sqrt(x.weight.typical)); fish.push({ id: sp.id, kg: rollWeight(sp, this.rng) }); }
    const odd = ['jam', 'slate'].find((p) => page(p) && !s.pages.includes(p) && s.pages.length >= 2);
    const got = odd && hours >= TUNING.trap.oddAfter && this.rng() < Math.max(TUNING.trap.odd * Math.min(1, hours / TUNING.trap.fullHours), s.learned.emptyTrap ? 1 : 0) ? odd : undefined;
    if (hours >= TUNING.trap.oddAfter) s.learned.emptyTrap = got || !odd ? 0 : 1;
    // It goes straight back in, freshly baited.
    // What does not fit in the basket stays where it is.
    const kept = fish.filter((k) => this.keep(k)), left = fish.length - kept.length;
    t.since = now - (left / TUNING.trap.most) * TUNING.trap.fullHours * 3.6e6;
    return { fish: kept, left, ...(got ? { page: got } : {}) };
  }
  lift(): void { this.s.traps = this.s.traps.filter((t) => t !== this.trapHere); }
}
