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
