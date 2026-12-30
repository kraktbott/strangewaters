import { NEARLY } from '../config/clues';
import { SPECIES, speciesById, type Species } from '../config/fish';
import { TUNING } from '../config/tuning';
import { MAP_H, PLACES, WORDS, far, inLake, meets, misses, mooring, type Bait, type Depth, type Moment, type Needs, type Spot, type XY, landmark } from '../config/world';
import { APPLES, DOCK_FIRST, SHORES, type ShoreId } from '../config/story';
import { DAY, nextTime, skyAt, type Sky, type Wish } from '../lake/clock';
import { FIND, drawLake, levelOf, type Lake, type Paper, type Target } from '../lake/secrets';
import { whyUnfair } from '../lake/solver';
import { rollWeight, type Hooked } from '../rules/catch';
import { makeRng, pickWeighted, type Rng } from '../rules/rng';
import { Tale } from './tale';
import { Trade } from './trade';
import { MUTATIONS, type Memory, type Mutation, type Save } from './save';

export type News =
  | { type: 'bottle' }
  | { type: 'paper'; paper: Paper }
  | { type: 'page'; id: string }
  | { type: 'bait'; what: Bait }
  | { type: 'found'; place: 'hidA' | 'hidB' }
  | { type: 'note'; text: string }
  | { type: 'arrive'; spot: Spot; text: string };


export interface Bite extends Hooked { mut?: Mutation }

export const depthOf = (dist: number): Depth => (dist < TUNING.depth.middle ? 'shallow' : dist < TUNING.depth.deep ? 'middle' : 'deep');
/** The map is remembered in small squares. */
const CELL = 0.05, COLS = 20;
export const cellOf = ([x, y]: XY) => Math.floor(y / CELL) * COLS + Math.floor(x / CELL);
const hiddenFish = SPECIES.filter((s) => s.called);

/** One player's lake: its secrets, its sky, and everything done there so far. */
export class World {
  readonly lake: Lake;
  readonly news: News[] = [];
  /** Set by tests and art tools only: freezes the sky. */
  pinned: Partial<Pick<Sky, 'u' | 'time' | 'weather' | 'moon' | 'mix'>> | null = null;
  readonly tale: Tale;
  readonly trade: Trade;
  sitting: { from: number; to: number | null; t: number; lasts: number } | null = null;

  constructor(readonly save: Save, private rng: Rng, private now: () => number = Date.now, lake?: Lake) {
    this.lake = lake ?? drawLake(save.seed, whyUnfair);
    this.tale = new Tale(this);
    this.trade = new Trade(this, rng);
    // A phone whose clock went backwards carries on from where the lake had got to.
    if (this.time < save.last) save.skipped += save.last - this.time;
  }

  /** The phone's own clock, in ms. */
  get clock() { return this.now(); }
  /** Lake time in seconds. */
  get time(): number {
    return this.save.skipped + (this.now() - this.save.epoch) / 1000;
  }
  get sky(): Sky {
    const s = skyAt(this.save.seed, this.time);
    return this.pinned ? { ...s, ...this.pinned } : s;
  }
  moment(dist: number): Moment {
    const k = this.sky;
    return { spot: this.save.spot, depth: depthOf(dist), time: k.time, weather: k.weather, bait: this.save.bait, moon: k.moon };
  }

  met(id: string) { return this.save.fish[id] !== undefined; }
  get kinds() { return Object.keys(this.save.fish).length; }
  get baits(): Bait[] {
    const s = this.save;
    return ['worm', ...(this.met('minnow') ? ['minnow' as const] : []), ...(this.met('lantern') ? ['grub' as const] : []), ...(s.names.hidA ? ['thimble' as const] : []), ...(s.names.hidB ? ['candle' as const] : [])];
  }
  /** Where the player is, in words. */
  /** Beside the heron's post, which is somewhere to fish though it is only Stillwater. */
  get byPost(): boolean { return this.save.spot === 'still' && !this.save.shore && far(this.save.boat, landmark('post').at) < 0.06; }
  get whereabouts(): string { return this.save.shore ? SHORES[this.save.shore].name : this.byPost ? 'Heron’s post' : this.name(this.save.spot) || 'Unnamed'; }
  name(spot: Spot): string {
    if (spot === 'hidA' || spot === 'hidB') return this.save.names[spot] ?? 'somewhere';
    return { dock: 'Old Dock', reeds: 'Reed Beds', still: 'Stillwater', chapel: 'Drowned Chapel' }[spot];
  }
  /** Conditions of a hidden fish, answers included. Never show this. */
  private needsOf(s: Species): Needs { return s.needs ?? this.lake.needs[s.id] ?? {}; }

  /** Fish that would come right now, if any. The lake goes quiet for them. */
  willing(m: Moment): Species[] {
    // The bank is for ordinary fish. Nothing in the papers was ever caught from it.
    if (this.save.shore) return [];
    return hiddenFish.filter((s) => meets(m, this.needsOf(s)) && (this.save.casts > TUNING.hidden.notBefore || this.met(s.id) || this.papersOf(s.id).length > 0)).sort((a, b) => Number(this.met(a.id)) - Number(this.met(b.id)));
  }

  /** What takes the bait, decided at the moment of the bite. */
  choose(m: Moment, recent: readonly string[], force?: string): Bite {
    const r = this.rng, H = TUNING.hidden;
    let s: Species | undefined = force ? speciesById(force) : undefined;
    if (!s) {
      const w = this.willing(m)[0];
      if (w) {
        const odds = H[w.rarity as 'rare' | 'epic' | 'mythic'] * (this.met(w.id) ? H.again : 1);
        if (r() < odds || (!this.met(w.id) && this.save.luck + 1 >= H.sureAfter)) { s = w; this.save.luck = 0; } else this.save.luck++;
      }
    }
    s ??= pickWeighted(r, SPECIES, (x) => this.weight(x, m, recent));
    // Meet a fish as itself first.
    const mut = r() < TUNING.mutation && this.met(s.id) ? MUTATIONS[Math.floor(r() * MUTATIONS.length)]! : undefined;
    return { species: s, kg: rollWeight(s, r), ...(mut ? { mut } : {}) };
  }

  weight(s: Species, m: Moment, recent: readonly string[] = []): number {
    const fresh = this.met(s.id) ? 1 : 1.5;
    if (s.rarity === 'common') {
      let n = 0;
      while (n < 3 && recent[recent.length - 1 - n] === s.id) n++;
      return (s.home!.spots.includes(m.spot) ? 1 : 0.16) * (!s.home!.depth || s.home!.depth === m.depth ? 1 : 0.4) * fresh * 0.45 ** n;
    }
    if (s.rarity === 'uncommon') return meets(m, s.needs!) ? 0.62 * fresh * (recent[recent.length - 1] === s.id ? 0.4 : 1) : 0;
    return 0;
  }

  /** Now and then the lake says a cast was one thing away from right. */
  nearly(m: Moment): string | null {
    if (this.save.shore || this.rng() > TUNING.hidden.nearly) return null;
    for (const s of hiddenFish) {
      if (this.met(s.id) || !this.papersOf(s.id).length) continue;
      const wrong = misses(m, this.needsOf(s));
      if (wrong.length === 1 && wrong[0] !== 'spot') return NEARLY[wrong[0]!][0]!;
    }
    return null;
  }

  onCast() {
    this.save.casts++;
    this.save.sinceBottle++;
    this.save.sincePage++;
  }

  onLanded(h: Bite, m: Moment): { first: boolean; best: boolean } {
    const s = this.save, id = h.species.id, had = s.fish[id], mem: Memory = { kg: h.kg, at: Math.round(this.time), m, ...(h.mut ? { mut: h.mut } : {}), ...(s.shore ? { sh: s.shore } : {}) };
    const best = !!had && h.kg > had.best.kg;
    const muts = [...new Set([...(had?.muts ?? []), ...(h.mut ? [h.mut] : [])])];
    s.fish[id] = { n: (had?.n ?? 0) + 1, first: had?.first ?? mem, best: !had || best ? mem : had.best, ...(muts.length ? { muts } : {}) };
    delete s.learned[`away:${id}`];
    if (!had) {
      if (id === 'minnow') this.news.push({ type: 'bait', what: 'minnow' });
      if (id === 'lantern') this.news.push({ type: 'bait', what: 'grub' });
      if (this.kinds === SPECIES.length) this.news.push({ type: 'note', text: 'That is every page in the book.' });
      if (id === 'postman') this.tale.add('letter');
      if (this.kinds === 3 && !s.gear.boat && !s.learned.pyke) { s.learned.pyke = 1; s.pinned = [DOCK_FIRST]; }
    }
    if (this.tale.landedFor(id, h.kg, m)) this.news.push({ type: 'note', text: 'That was the one she wanted.' });
    return { first: !had, best };
  }

  // ---- Papers -------------------------------------------------------------

  papersOf(t: Target): Paper[] { return this.save.papers.flatMap((id) => { const p = this.lake.papers.find((x) => x.id === id); return p && p.target === t ? [p] : []; }); }
  paper(id: string): Paper | undefined { return this.lake.papers.find((p) => p.id === id); }
  textOf(p: Paper): string { return p.text.replace('{A}', this.save.names.hidA || 'the apple trees'); }
  solved(t: Target): boolean { return t === 'hidA' || t === 'hidB' ? this.save.names[t] !== undefined : this.met(t); }

  /** Could the player act on this yet? */
  private within(t: Target): boolean {
    const s = this.save, have = s.names.hidB !== undefined ? 4 : s.names.hidA !== undefined ? 3 : s.gear.boat ? 2 : 0;
    // No use hearing about a bait nobody has found yet.
    if (this.lake.needs[t]?.bait === 'grub' && !this.met('lantern')) return false;
    return (t === 'hidA' ? 1 : t === 'hidB' ? 3 : levelOf(this.lake.needs[t]!)) <= have;
  }

  nextPaper(): Paper | null {
    const s = this.save, have = new Set(s.papers), P = TUNING.papers;
    const left = (t: Target) => this.lake.papers.filter((p) => p.target === t && !p.late && !have.has(p.id));
    const open = this.lake.order.filter((t) => !this.solved(t) && this.within(t));
    // Someone who has had every paper for ages gets a plainer one.
    for (const t of open) {
      const blunt = this.lake.papers.find((p) => p.target === t && p.late);
      if (blunt && !have.has(blunt.id) && s.written[t] !== undefined && s.casts - s.written[t]! > P.stuckAfter) return blunt;
    }
    const writing = open.filter((t) => left(t).length).slice(0, 2);
    if (!writing.length) return null;
    const r = makeRng((s.seed ^ (s.papers.length * 2654435761)) >>> 0), begun = writing.find((t) => left(t).length < this.lake.papers.filter((p) => p.target === t && !p.late).length);
    const t = begun && r() < 0.7 ? begun : writing[Math.floor(r() * writing.length)]!;
    for (const x of [t, ...writing]) { const p = left(x).find((q) => !q.knows || this.met(q.knows)); if (p) return p; }
    return left(t)[0]!;
  }

  /** Called when the player is back on the boards with nothing in hand. */
  maybeBottle() {
    const s = this.save, P = TUNING.papers;
    this.tale.nextAsk();
    if (s.bottle) return;
    const tale = this.tale.nextBottle();
    if (tale) { s.bottle = `tale:${tale}`; this.news.push({ type: 'bottle' }); return; }
    const waiting = Object.keys(s.written).filter((t) => !this.solved(t)).length;
    const need = !s.papers.length ? P.firstAfter : waiting >= P.busyAt ? P.busyEvery : P.every;
    if (s.sinceBottle < need) return;
    const p = this.nextPaper();
    if (!p) return;
    s.bottle = p.id;
    this.news.push({ type: 'bottle' });
  }

  openBottle(): boolean {
    const s = this.save;
    if (s.bottle?.startsWith('tale:')) { const id = s.bottle.slice(5); s.bottle = null; s.sincePage = 0; return this.tale.add(id); }
    let p = s.bottle ? this.paper(s.bottle) : undefined;
    // Solved while it was still bobbing about? Then it says something else.
    if (p && this.solved(p.target)) p = this.nextPaper() ?? p;
    s.bottle = null;
    s.sinceBottle = 0;
    if (!p) return false;
    s.papers.push(p.id);
    if (this.lake.papers.every((q) => q.target !== p.target || q.late || s.papers.includes(q.id))) s.written[p.target] ??= s.casts;
    this.news.push({ type: 'paper', paper: p });
    return true;
  }

  // ---- Rowing ---------------------------------------------------------------

  /** Places with a name on this player's map. */
  places(): { spot: Spot; at: XY }[] {
    const out: { spot: Spot; at: XY }[] = (Object.keys(PLACES) as (keyof typeof PLACES)[]).map((k) => ({ spot: k, at: PLACES[k] }));
    if (this.save.names.hidA !== undefined) out.push({ spot: 'hidA', at: this.lake.hidA });
    if (this.save.names.hidB !== undefined) out.push({ spot: 'hidB', at: this.lake.hidB });
    return out;
  }
  /** The shore, with where each place is and whether it can be got to. */
  shores(): { id: ShoreId; at: XY; open: boolean }[] {
    return (Object.keys(SHORES) as ShoreId[]).map((id) => ({ id, at: mooring(id), open: !!SHORES[id].path || this.save.gear.boat }));
  }
  /** Tied up at a place on the shore. */
  moor(id: ShoreId) {
    const s = this.save;
    this.passing(mooring(id));
    s.shore = id;
    s.spot = id === 'boathouse' ? 'dock' : id === 'willow' ? 'reeds' : 'still';
    this.news.push({ type: 'arrive', spot: s.spot, text: SHORES[id].name });
  }
  canReach(spot: Spot): boolean {
    return spot === 'dock' || spot === 'reeds' || (this.save.gear.boat && (spot !== 'chapel' || this.save.gear.line));
  }

  /** Clears the fog along the way. Call as the boat moves. */
  passing(at: XY) {
    const seen = new Set(this.save.seen), before = seen.size;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const p: XY = [at[0] + dx * CELL, at[1] + dy * CELL];
      if (dx * dx + dy * dy <= 5 && p[0] >= 0 && p[0] < 1 && p[1] >= 0 && p[1] < MAP_H) seen.add(cellOf(p));
    }
    this.save.boat = at;
    if (seen.size !== before) this.save.seen = [...seen];
  }

  /** The boat has stopped here. */
  arrive(at: XY) {
    const s = this.save;
    s.shore = null;
    this.passing(at);
    const near = this.places().filter((p) => far(p.at, at) < 0.055).sort((a, b) => far(a.at, at) - far(b.at, at))[0];
    if (near) {
      s.spot = near.spot; s.boat = near.at;
      this.news.push({ type: 'arrive', spot: near.spot, text: this.name(near.spot) });
      if (near.spot === 'hidA' && this.tale.has('postcard') && !s.learned.apples) { s.learned.apples = 1; s.pinned = [...(s.pinned ?? []), APPLES].slice(-3); }
      return;
    }
    if (this.uncover(at)) return;
    s.spot = 'still';
    this.news.push({ type: 'arrive', spot: 'still', text: this.look(at) });
  }

  private lampsLit(): boolean {
    const k = this.sky;
    return (['time', 'weather', 'moon'] as const).every((f) => !this.lake.hidBSky[f] || this.lake.hidBSky[f] === k[f]);
  }
  private uncover(at: XY): boolean {
    const s = this.save;
    for (const h of ['hidA', 'hidB'] as const) {
      if (s.names[h] !== undefined || far(at, this.lake[h]) > FIND) continue;
      if (h === 'hidB' && (s.names.hidA === undefined || !this.lampsLit())) continue;
      s.names[h] = '';
      s.spot = h; s.boat = this.lake[h];
      this.news.push({ type: 'found', place: h });
      return true;
    }
    return false;
  }
  /** Someone waiting in the right place sees it happen when the sky comes round. */
  lookAround(): boolean {
    if (this.save.spot !== 'still' || this.save.shore || !this.uncover(this.save.boat)) return false;
    this.sitting = null;
    return true;
  }

  /** What there is to see from an empty patch of water. */
  private look(at: XY): string {
    const s = this.save, r = this.rng, skyFits = this.lampsLit();
    if (s.names.hidB === undefined && far(at, this.lake.hidB) < FIND) return 'Only water, for now. But this is somewhere. It is the right place. It is not the right time.';
    const way = (to: XY) => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][Math.round((Math.atan2(to[1] - at[1], to[0] - at[0]) / Math.PI) * 4 + 8) % 8]!;
    const a = this.lake.hidA, b = this.lake.hidB;
    if (s.names.hidA === undefined) {
      const d = far(at, a);
      if (d < 0.1) return `Swifts are turning over one patch of water, just to the ${way(a)}.`;
      if (d < 0.2) return `An apple floats by. It has come from the ${way(a)}.`;
    } else if (s.names.hidB === undefined) {
      const d = far(at, b);
      if (skyFits && d < 0.12) return `A light, low on the water, just to the ${way(b)}.`;
      if (skyFits && d < 0.24) return `For a moment there was a light, away to the ${way(b)}.`;
    }
    if (this.byPost) return ['The heron’s post. The heron looks at the boat, and then at you, and then somewhere else.', 'The heron was here first. It would like that understood.', 'There are notches cut in the post, one above another, with years beside them. They stop at a child’s height.'][Math.floor(r() * 3)]!;
    return ['Open water, all round.', 'Nothing here but the sky, twice.', 'Something else is rowing, a long way off. Then it stops.', 'Quiet water. You can hear the oars drip.'][Math.floor(r() * 4)]!;
  }

  giveName(h: 'hidA' | 'hidB', name: string) {
    this.save.names[h] = name.trim().replace(/\s+/g, ' ').slice(0, 24) || (h === 'hidA' ? 'The Orchard' : 'The Lane');
    this.news.push({ type: 'bait', what: h === 'hidA' ? 'thimble' : 'candle' });
    this.tale.add(h === 'hidA' ? 'ladder' : 'window');
  }

  // ---- Sitting --------------------------------------------------------------

  /** Puts the rod down and lets time go by, until a wished-for sky or a tap. */
  sit(w: Wish) {
    const S = TUNING.sit, from = this.time, wish = w.time || w.weather || w.moon ? nextTime(this.save.seed, from, w) : null;
    this.sitting = { from, to: wish, t: 0, lasts: wish === null ? Infinity : Math.min(S.longest, S.shortest + ((wish - from) / DAY) * 4) };
  }
  /** Seconds of real time spent sitting. Returns false once it is over. */
  sitFor(dt: number): boolean {
    const k = this.sitting;
    if (!k) return false;
    k.t += dt;
    if (k.to === null) this.save.skipped += dt * TUNING.sit.rate * Math.min(1, k.t / 2);
    else {
      const p = Math.min(1, k.t / k.lasts), want = k.from + (k.to - k.from) * p * p * (3 - 2 * p);
      this.save.skipped += Math.max(0, want - this.time);
      if (p >= 1) { this.stand(); return false; }
    }
    return true;
  }
  stand() {
    if (!this.sitting) return;
    this.sitting = null;
  }
  /** "Dusk, fog, half moon", for the player. */
  skyWords(): string {
    const k = this.sky;
    return `${WORDS.time[k.time]}, ${WORDS.weather[k.weather]}, ${WORDS.moon[k.moon]}`.replace(/^./, (c) => c.toUpperCase());
  }
  /** What the weather glass says. */
  next(): string {
    const now = this.sky.weather, out: string[] = [];
    let last: string = now;
    for (let t = 60; t < DAY * 3 && out.length < 2; t += 60) { const x = skyAt(this.save.seed, this.time + t).weather; if (x !== last) { const m = Math.round(t / 60); out.push(`${WORDS.weather[x]} in ${m < 2 ? 'a minute or so' : m < 75 ? `about ${m < 10 ? m : Math.round(m / 5) * 5} minutes` : `about ${Math.round(m / 60) < 2 ? 'an hour and a half' : `${Math.round(m / 60)} hours`}`}`); last = x; } }
    return out.join(', then ') || 'no change';
  }
  /** One thing the weather did while nobody was looking. */
  changed(hours: number): string | null {
    const now = this.sky.weather, then = [...new Set([0.2, 0.4, 0.6, 0.8].map((k) => skyAt(this.save.seed, this.time - hours * 3600 * k).weather))].filter((x) => x !== now);
    const said = { storm: 'There was a storm while you were out. It has put everything back nearly where it was.', rain: 'It has rained. The bucket is a third full.', fog: 'There was fog. It has left the boards wet.', clear: '' } as const;
    return then.map((x) => said[x]).find((x) => x) ?? null;
  }
  /** Keep the newest lake time before writing the save. */
  settle() { this.save.last = Math.max(this.save.last, this.time); }
}

export { inLake };
