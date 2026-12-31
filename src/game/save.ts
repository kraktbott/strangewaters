import { page, SHORES, type ShoreId } from '../config/story';
import { FACTORS, type Bait, type Moment, type Spot, type XY } from '../config/world';
import { SPECIES } from '../config/fish';
import { TUNING } from '../config/tuning';
import { DAY } from '../lake/clock';

export const MUTATIONS = ['albino', 'golden', 'glowing', 'two-headed', 'ancient'] as const;
export type Mutation = (typeof MUTATIONS)[number];

/** One fish, remembered: when, where, under what sky, and how heavy. */
export interface Memory { kg: number; at: number; m: Moment; mut?: Mutation; sh?: ShoreId }
/** Something in the basket, on its way to be sold. */
export interface Kept { id: string; kg: number; mut?: Mutation }
export interface Record_ { n: number; first: Memory; best: Memory; muts?: Mutation[] }

export interface Save {
  v: 2;
  /** The private number every secret in this lake is drawn from. */
  seed: number;
  /** Which edition of the generator drew it. Old lakes keep their old secrets. */
  gen: 1;
  /** Real time, in ms, when lake time was `skipped`. */
  epoch: number;
  skipped: number;
  /** Latest lake time reached, so a phone clock set back never undoes anything. */
  last: number;
  spot: Spot;
  boat: XY;
  bait: Bait;
  casts: number;
  fish: Record<string, Record_>;
  /** Papers read, in the order they were found. */
  papers: string[];
  /** A bottle waiting to be picked up. */
  bottle: string | null;
  sinceBottle: number;
  /** Casts counted when each secret's last paper was read. */
  written: Record<string, number>;
  /** Names the player gave to hidden places. Present means found. */
  names: { hidA?: string; hidB?: string };
  gear: { boat: boolean; line: boolean };
  /** Map cells rowed past. */
  seen: number[];
  pencil: [number, number, number, number][];
  /** Bites in a row with a hidden fish willing and something else on the hook. */
  luck: number;
  coins: number;
  basket: Kept[];
  /** Things bought. */
  own: { basket: boolean; traps: number; floats: string[]; /** Comforts. */ extra: string[] };
  float: string;
  /** Traps on the bottom: where, and the real time they went in. */
  traps: { at: string; since: number }[];
  /** Tied up at a place on the shore, or not. */
  shore: ShoreId | null;
  /** Pages of the story, in the order they were found. */
  pages: string[];
  sincePage: number;
  /** Times each shore place or person has been called on. */
  calls: Record<string, number>;
  /** Pages shown to people, as "who:page". */
  shown: string[];
  /** Notes read on the dock, and one waiting. */
  notes: number[];
  pinned: string[] | null;
  /** Real time, in ms, when the player was last here. */
  seenAt: number;
  /** Lake time at which the fourth bell was rung. */
  rung: number | null;
  learned: Record<string, number>;
  told: string[];
  muted: boolean;
}

const KEY = 'strange-waters', OLD = 'strange-waters:m1';
export interface Shelf { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function newSave(seed: number, now: number): Save {
  const start = TUNING.clock.startAt * DAY;
  return {
    v: 2, seed, gen: 1, epoch: now, skipped: start, last: start, spot: 'dock', boat: [0.5, 1.17], bait: 'worm', casts: 0, fish: {}, papers: [], bottle: null, sinceBottle: 0,
    written: {}, names: {}, gear: { boat: false, line: false }, seen: [], pencil: [], luck: 0, coins: 0, basket: [], own: { basket: false, traps: 0, floats: ['red'], extra: [] }, float: 'red', traps: [], shore: null, pages: [], sincePage: 0, calls: {}, shown: [], notes: [], pinned: null, seenAt: now, rung: null, learned: {}, told: [], muted: false,
  };
}

const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

const memory = (x: unknown): x is Memory => obj(x) && num(x.kg, 0) > 0 && typeof x.at === 'number' && obj(x.m) && Object.entries(FACTORS).every(([f, v]) => (v as readonly unknown[]).includes((x.m as Record<string, unknown>)[f]));

/** Fills gaps and drops nonsense, so an old or damaged save never stops the game. */
export function mend(raw: unknown, now: number): Save | null {
  if (!obj(raw) || raw.v !== 2 || typeof raw.seed !== 'number' || !Number.isInteger(raw.seed)) return null;
  const s = newSave(raw.seed >>> 0, now), known = new Set(SPECIES.map((x) => x.id));
  for (const k of ['spot', 'bait'] as const) if ((FACTORS[k] as readonly unknown[]).includes(raw[k])) (s as unknown as Record<string, unknown>)[k] = raw[k];
  for (const k of ['epoch', 'skipped', 'last', 'casts', 'sinceBottle', 'sincePage', 'luck', 'coins', 'seenAt'] as const) s[k] = num(raw[k], s[k]);
  s.coins = Math.max(0, Math.round(s.coins));
  if (Array.isArray(raw.boat) && raw.boat.length === 2) s.boat = [num(raw.boat[0], 0.5), num(raw.boat[1], 1.17)];
  if (obj(raw.fish)) for (const [id, r] of Object.entries(raw.fish)) if (known.has(id) && obj(r) && memory(r.first) && memory(r.best) && num(r.n, 0) > 0) s.fish[id] = r as unknown as Record_;
  if (Array.isArray(raw.papers)) s.papers = raw.papers.filter((p): p is string => typeof p === 'string');
  if (typeof raw.bottle === 'string') s.bottle = raw.bottle;
  for (const k of ['written', 'learned', 'calls'] as const) if (obj(raw[k])) s[k] = Object.fromEntries(Object.entries(raw[k]).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;
  if (obj(raw.names)) for (const k of ['hidA', 'hidB'] as const) if (typeof raw.names[k] === 'string') s.names[k] = (raw.names[k] as string).slice(0, 24);
  if (obj(raw.gear)) s.gear = { boat: raw.gear.boat === true, line: raw.gear.line === true };
  if (Array.isArray(raw.seen)) s.seen = raw.seen.filter((x): x is number => Number.isInteger(x));
  if (Array.isArray(raw.pencil)) s.pencil = raw.pencil.filter((l): l is Save['pencil'][number] => Array.isArray(l) && l.length === 4 && l.every((v) => typeof v === 'number' && Number.isFinite(v))).slice(-6);
  if (Array.isArray(raw.told)) s.told = raw.told.filter((p): p is string => typeof p === 'string');
  if (Array.isArray(raw.basket)) s.basket = raw.basket.filter((k): k is Kept => obj(k) && known.has(k.id as string) && num(k.kg, 0) > 0).slice(0, TUNING.trade.bigBasket);
  if (obj(raw.own)) s.own = { basket: raw.own.basket === true, traps: Math.max(0, Math.min(2, Math.round(num(raw.own.traps, 0)))), floats: Array.isArray(raw.own.floats) ? ['red', ...raw.own.floats.filter((f): f is string => typeof f === 'string' && f !== 'red')] : ['red'], extra: Array.isArray(raw.own.extra) ? raw.own.extra.filter((f): f is string => typeof f === 'string') : [] };
  if (typeof raw.float === 'string' && s.own.floats.includes(raw.float)) s.float = raw.float;
  if (Array.isArray(raw.traps)) s.traps = raw.traps.filter((t): t is Save['traps'][number] => obj(t) && typeof t.at === 'string' && typeof t.since === 'number').slice(0, 2);
  if (typeof raw.shore === 'string' && raw.shore in SHORES) s.shore = raw.shore as ShoreId;
  if (Array.isArray(raw.pages)) s.pages = [...new Set(raw.pages.filter((p): p is string => typeof p === 'string' && !!page(p)))];
  if (Array.isArray(raw.shown)) s.shown = raw.shown.filter((p): p is string => typeof p === 'string');
  if (Array.isArray(raw.notes)) s.notes = raw.notes.filter((x): x is number => Number.isInteger(x));
  if (Array.isArray(raw.pinned)) s.pinned = raw.pinned.filter((p): p is string => typeof p === 'string').slice(0, 3);
  if (typeof raw.rung === 'number') s.rung = raw.rung;
  // Someone who had not found a hidden place cannot be sitting in it.
  if ((s.spot === 'hidA' || s.spot === 'hidB') && s.names[s.spot] === undefined) s.spot = 'dock';
  s.muted = raw.muted === true;
  return s;
}

/** Someone who played the first milestone keeps their fish. */
function fromFirst(raw: unknown, seed: number, now: number): Save {
  const s = newSave(seed, now);
  if (!obj(raw)) return s;
  s.muted = raw.muted === true;
  if (obj(raw.learned)) for (const [k, v] of Object.entries(raw.learned)) if (typeof v === 'number') s.learned[k] = v;
  if (obj(raw.bests)) for (const id of ['minnow', 'bream', 'lantern', 'pike']) {
    const kg = num(raw.bests[id], 0);
    if (kg > 0) { const m: Memory = { kg, at: s.skipped, m: { spot: 'dock', depth: id === 'pike' ? 'deep' : 'middle', time: id === 'lantern' ? 'night' : 'dusk', weather: 'clear', bait: 'worm', moon: 'half' } }; s.fish[id] = { n: 1, first: m, best: m }; }
  }
  return s;
}

const parse = (t: string | null): unknown => { try { return JSON.parse(t ?? 'null'); } catch { return null; } };

export function load(shelf: Shelf | null, now: number, makeSeed: () => number): Save {
  let text: string | null = null, old: string | null = null;
  try { text = shelf?.getItem(KEY) ?? null; old = shelf?.getItem(OLD) ?? null; } catch { /* storage blocked */ }
  const s = mend(parse(text), now);
  if (s) return s;
  // Never throw away something we could not read: keep it beside the new one.
  if (text) try { shelf?.setItem(`${KEY}:unreadable`, text); } catch { /* full */ }
  return fromFirst(parse(old), makeSeed(), now);
}

/** The lake as last written, to tell whether another tab has been here since. */
export function onShelf(shelf: Shelf | null): string | null { try { return shelf?.getItem(KEY) ?? null; } catch { return null; } }

/** Puts another lake in this one's place. The old one is kept beside it, in case. */
export function swap(shelf: Shelf | null, s: Save): boolean {
  try { const had = shelf?.getItem(KEY); if (had) shelf!.setItem(`${KEY}:before`, had); } catch { /* full */ }
  return !!shelf && store(shelf, s);
}

export function store(shelf: Shelf | null, s: Save): boolean {
  try { shelf?.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
