import type { FightSpec, Species } from '../config/fish';
import { bell, type Rng } from './rng';

export interface Hooked {
  species: Species;
  kg: number;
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

export function formatWeight(kg: number): string {
  if (kg < 1) return `${Math.max(1, Math.round(kg * 1000))} g`;
  return `${kg < 10 ? kg.toFixed(2) : kg.toFixed(1)} kg`;
}
