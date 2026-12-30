import type { Bait, Moment, Spot, XY } from '../config/world';
import { SPECIES } from '../config/fish';
import { TUNING } from '../config/tuning';
import { DAY } from '../lake/clock';

export const MUTATIONS = ['albino', 'golden', 'glowing', 'two-headed', 'ancient'] as const;
export type Mutation = (typeof MUTATIONS)[number];

/** One fish, remembered: when, where, under what sky, and how heavy. */
export interface Memory { kg: number; at: number; m: Moment; mut?: Mutation }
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
  learned: Record<string, number>;
  told: string[];
  muted: boolean;
}

const KEY = 'strange-waters', OLD = 'strange-waters:m1';
export interface Shelf { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function newSave(seed: number, now: number): Save {
  const start = (2 + TUNING.clock.startAt) * DAY;
  return {
    v: 2, seed, gen: 1, epoch: now, skipped: start, last: start, spot: 'dock', boat: [0.5, 1.17], bait: 'worm', casts: 0, fish: {}, papers: [], bottle: null, sinceBottle: 0,
    written: {}, names: {}, gear: { boat: false, line: false }, seen: [], pencil: [], luck: 0, learned: {}, told: [], muted: false,
  };
}

const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/** Fills gaps and drops nonsense, so an old or damaged save never stops the game. */
export function mend(raw: unknown, now: number): Save | null {
  if (!obj(raw) || raw.v !== 2 || typeof raw.seed !== 'number' || !Number.isInteger(raw.seed)) return null;
  const s = newSave(raw.seed >>> 0, now), known = new Set(SPECIES.map((x) => x.id));
  for (const k of ['spot', 'bait'] as const) if (typeof raw[k] === 'string') (s as unknown as Record<string, unknown>)[k] = raw[k];
  for (const k of ['epoch', 'skipped', 'last', 'casts', 'sinceBottle', 'luck'] as const) s[k] = num(raw[k], s[k]);
  if (Array.isArray(raw.boat) && raw.boat.length === 2) s.boat = [num(raw.boat[0], 0.5), num(raw.boat[1], 1.17)];
  if (obj(raw.fish)) for (const [id, r] of Object.entries(raw.fish)) if (known.has(id) && obj(r) && obj(r.first) && obj(r.best) && num(r.n, 0) > 0) s.fish[id] = r as unknown as Record_;
  if (Array.isArray(raw.papers)) s.papers = raw.papers.filter((p): p is string => typeof p === 'string');
  if (typeof raw.bottle === 'string') s.bottle = raw.bottle;
  for (const k of ['written', 'learned'] as const) if (obj(raw[k])) s[k] = Object.fromEntries(Object.entries(raw[k]).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;
  if (obj(raw.names)) for (const k of ['hidA', 'hidB'] as const) if (typeof raw.names[k] === 'string') s.names[k] = (raw.names[k] as string).slice(0, 24);
  if (obj(raw.gear)) s.gear = { boat: raw.gear.boat === true, line: raw.gear.line === true };
  if (Array.isArray(raw.seen)) s.seen = raw.seen.filter((x): x is number => Number.isInteger(x));
  if (Array.isArray(raw.pencil)) s.pencil = raw.pencil.filter((l): l is Save['pencil'][number] => Array.isArray(l) && l.length === 4 && l.every((v) => typeof v === 'number' && Number.isFinite(v))).slice(-6);
  if (Array.isArray(raw.told)) s.told = raw.told.filter((p): p is string => typeof p === 'string');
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

export function store(shelf: Shelf | null, s: Save): boolean {
  try { shelf?.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
