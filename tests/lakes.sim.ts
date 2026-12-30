import { expect, test } from 'vitest';
import { drawLake } from '../src/lake/secrets';
import { whyUnfair } from '../src/lake/solver';

// A large sweep, run in shards: SHARD=0..3 npm run simulate -- lakes
test('thousands of lakes, every one solvable', () => {
  const shard = Number(process.env.SHARD ?? 0), t0 = Date.now(), why: Record<string, number> = {};
  let n = 0, tries = 0, worst = 0;
  while (Date.now() - t0 < 40_000) {
    let k = 0;
    const l = drawLake((shard * 1_000_003_019 + n * 104_729) >>> 0, (x) => { k++; const w = whyUnfair(x); if (w) { const s = w.replace(/^\w+: /, ''); why[s] = (why[s] ?? 0) + 1; } return w; });
    expect(l.papers.length).toBeGreaterThan(30);
    n++; tries += k; worst = Math.max(worst, k);
  }
  console.log(JSON.stringify({ shard, lakes: n, triesEach: +(tries / n).toFixed(1), worst, rejected: why }));
}, 90_000);
