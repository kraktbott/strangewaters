import { Fight } from '../src/rules/fight';
import type { Species } from '../src/config/fish';
import { makeRng, type Rng } from '../src/rules/rng';

/** Decides whether to hold, given only what a person could see on screen. */
export type Player = (seen: { tension: number; tell: boolean; slack: number; strain: number; t: number; hi: number }, r: Rng) => boolean;
export interface Persona {
  name: string;
  react: number;
  /** Chance of noticing each warning (rod, ring, gauge, creak) and easing off until the pull passes. */
  heeds: number;
  decide: Player;
}

export const PERSONAS: Persona[] = [
  { name: 'holds forever', react: 0, heeds: 0, decide: () => true },
  { name: 'never holds', react: 0, heeds: 0, decide: () => false },
  { name: 'mashes', react: 0, heeds: 0, decide: (s) => Math.floor(s.t * 6) % 2 === 0 },
  // Watches the needle and nothing else, slowly.
  { name: 'needle only', react: 0.6, heeds: 0, decide: (s) => s.tension < s.hi - 0.05 },
  // Slow, and only reacts once the line is already in trouble.
  { name: 'clumsy', react: 0.55, heeds: 0.6, decide: (s, r) => (r() < 0.06 ? r() < 0.5 : s.tension < s.hi + 0.02) },
  { name: 'first-timer', react: 0.4, heeds: 0.8, decide: (s, r) => (r() < 0.03 ? r() < 0.5 : s.tension < s.hi - 0.02) },
  { name: 'regular', react: 0.28, heeds: 0.96, decide: (s) => s.tension < s.hi - 0.07 },
  { name: 'expert', react: 0.2, heeds: 1, decide: (s) => s.tension < s.hi - 0.09 },
];

export function playFight(sp: Species, p: Persona, seed: number, heft = 1, mercy = 1) {
  const r = makeRng(seed);
  const f = new Fight(sp.fight, r, 0, heft, mercy);
  const dt = 1 / 60;
  const lag: { tension: number; tell: boolean; pulling: boolean; slack: number; strain: number; t: number; hi: number }[] = [];
  // Nobody plays the same way twice.
  const delay = Math.round((p.react * (0.6 + 0.8 * r())) / dt);
  const nerve = (r() - 0.5) * 0.12;
  let hold = true;
  let heeding = false, wasPulling = false;
  let n = 0;
  while (f.result === 'on' && f.time < 180) {
    lag.push({ tension: f.tension, tell: f.tell !== null, pulling: f.tell !== null || f.hard, slack: f.slack, strain: f.strain, t: f.time, hi: sp.fight.band[1] + nerve });
    // People re-decide about ten times a second, not every frame.
    const seen = lag[Math.max(0, lag.length - 1 - delay)]!;
    if (seen.pulling && !wasPulling) heeding = r() < p.heeds;
    wasPulling = seen.pulling;
    if (n++ % 6 === 0 || p.react === 0) hold = !(heeding && seen.pulling) && p.decide(seen, r);
    f.update(dt, hold);
  }
  return { result: f.result, time: f.time };
}

export function survey(sp: Species, p: Persona, runs = 400, mercy = 1) {
  let landed = 0;
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const o = playFight(sp, p, i * 7919 + 13, 1, mercy);
    if (o.result === 'landed') { landed++; times.push(o.time); }
  }
  times.sort((a, b) => a - b);
  const q = (f: number) => times[Math.floor(f * (times.length - 1))] ?? 0;
  return { rate: landed / runs, p10: q(0.1), p50: q(0.5), p90: q(0.9) };
}
