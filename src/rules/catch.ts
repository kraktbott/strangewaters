import { SPECIES, speciesById, type FightSpec, type Species } from '../config/fish';
import { bell, pickWeighted, type Rng } from './rng';

export type LightName = 'golden' | 'dusk' | 'night' | 'dawn' | 'day';

export interface Conditions {
  dist: number;
  /** 0 bright, 1 fully dark. */
  dark: number;
  /** 0 ordinary, 1 the lake has gone quiet. */
  quiet: number;
  /** What bit lately, newest last. Common fish rarely come three in a row. */
  recent?: readonly string[];
}

const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** How likely each species is right now, relative to the others. */
export function biteWeight(id: string, c: Conditions): number {
  const deep = ramp(c.dist, 17, 22);
  const mid = ramp(c.dist, 10, 14);
  switch (id) {
    case 'minnow': return 5.2 * (1 - 0.8 * mid);
    case 'bream': return 3.4 * (1 - 0.5 * deep);
    case 'lantern': return 3.6 * mid * ramp(c.dark, 0.3, 0.6);
    case 'pike': return 0.12 * mid + 0.5 * deep;
    case 'sexton': return deep * (0.03 + 14 * ramp(c.quiet, 0.3, 0.7));
    default: return 0;
  }
}

export interface Hooked {
  species: Species;
  kg: number;
}

/** Each repeat in a row makes another of the same common fish less likely. */
function repeatFactor(s: Species, recent: readonly string[] = []): number {
  if (s.rarity !== 'common') return 1;
  let n = 0;
  while (n < 3 && recent[recent.length - 1 - n] === s.id) n++;
  return 0.45 ** n;
}

/** The fight this particular fish puts up. */
export function fightFor(s: Species, kg: number): FightSpec {
  const ratio = kg / s.weight.typical;
  if (s.heavy && ratio >= s.heavy.from) return s.heavy.fight;
  if (s.size !== 'small') return s.fight;
  return { ...s.fight, reelTime: s.fight.reelTime * Math.min(1.35, Math.max(0.8, ratio ** 0.35)) };
}

export function rollWeight(s: Species, r: Rng): number {
  const kg = s.weight.typical * Math.exp(s.weight.spread * 1.6 * bell(r));
  return Math.min(s.weight.max, kg);
}

/** Decides species and weight at the moment of the bite. Skill never changes either. */
export function rollFish(c: Conditions, r: Rng, force?: string): Hooked {
  const species = force ? speciesById(force) : pickWeighted(r, SPECIES, (s) => biteWeight(s.id, c) * repeatFactor(s, c.recent));
  return { species, kg: rollWeight(species, r) };
}

export function formatWeight(kg: number): string {
  if (kg < 1) return `${Math.max(1, Math.round(kg * 1000))} g`;
  return `${kg < 10 ? kg.toFixed(2) : kg.toFixed(1)} kg`;
}
