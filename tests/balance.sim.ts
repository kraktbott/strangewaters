import { test } from 'vitest';
import { SPECIES } from '../src/config/fish';
import { PERSONAS, survey } from './players';

test('fight survey', () => {
  for (const s of SPECIES) {
    console.log(`\n${s.name}`);
    for (const p of PERSONAS) {
      const v = survey(s, p);
      console.log(`  ${p.name.padEnd(14)} lands ${(v.rate * 100).toFixed(0).padStart(3)}%   ${v.p10.toFixed(1)} / ${v.p50.toFixed(1)} / ${v.p90.toFixed(1)} s`);
    }
  }
});

test('getting away again and again', () => {
  const p = PERSONAS.find((q) => q.name === 'clumsy')!;
  for (const s of SPECIES.filter((q) => q.size === 'large')) console.log(`${s.name.padEnd(18)} clumsy, after 0..5 losses: ${[0, 1, 2, 3, 4, 5].map((n) => `${Math.round(survey(s, p, 200, 1 / (1 + 0.35 * n)).rate * 100)}%`).join('  ')}`);
});
