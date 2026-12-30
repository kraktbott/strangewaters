import { test } from 'vitest';
import { SPECIES } from '../src/config/fish';
import { FACTORS } from '../src/config/world';
import { makeRng } from '../src/rules/rng';
import { aWorld, follow } from './lakes';

// Whole lives on the lake, in casts. A cast takes about 22 seconds, so 27 make ten minutes.
test('how long everything takes', () => {
  for (const [who, solves, delay] of [['quick solver', true, 4], ['slow solver', true, 40], ['ignores every clue', false, 0]] as const) {
    const marks: Record<string, number[]> = {}, mark = (k: string, n: number) => (marks[k] ??= []).push(n);
    let end = 0;
    for (let seed = 0; seed < 30; seed++) {
      const w = aWorld(seed), r = makeRng(seed + 9), since: Record<string, number> = {};
      let c = 0;
      for (; c < 1500 && w.kinds < 30; c++) {
        const s = w.save, all = (t: string) => w.lake.papers.filter((p) => p.target === t && !p.late).every((p) => s.papers.includes(p.id));
        w.maybeBottle();
        if (s.bottle) { w.openBottle(); mark(`paper ${s.papers.length}`, c); }
        let dist = 6 + r() * 24;
        const odd = SPECIES.find((x) => x.rarity === 'uncommon' && !w.met(x.id) && (!x.needs!.bait || w.baits.includes(x.needs!.bait)));
        for (const t of w.lake.order) if (!w.solved(t) && all(t)) since[t] ??= c;
        const ripe = (t: string) => solves && since[t] !== undefined && c - since[t]! >= delay;
        for (const h of ['hidA', 'hidB'] as const) if (s.names[h] === undefined && ripe(h) && s.gear.boat && (h === 'hidA' || s.names.hidA)) { if (h === 'hidB') follow(w, w.lake.hidBSky); w.arrive(w.lake[h]); w.giveName(h, ''); mark(h, c); }
        const go = w.lake.order.find((t) => t !== 'hidA' && t !== 'hidB' && !w.solved(t) && ripe(t) && w.canReach(w.lake.needs[t]!.spot ?? 'dock') && (!w.lake.needs[t]!.bait || w.baits.includes(w.lake.needs[t]!.bait!)));
        if (go) dist = follow(w, w.lake.needs[go]!);
        else if (solves && odd && r() < 0.4) dist = follow(w, odd.needs!);
        else {
          if (r() < 0.08) { const p = w.places().filter((q) => w.canReach(q.spot)); w.arrive(p[Math.floor(r() * p.length)]!.at); }
          if (r() < 0.08) s.bait = w.baits[Math.floor(r() * w.baits.length)]!;
          if (r() < 0.05) { w.sit({ time: FACTORS.time[Math.floor(r() * 4)]! }); while (w.sitFor(0.5)) w.pass(0.5); }
        }
        w.onCast();
        const m = w.moment(dist), b = w.choose(m, []);
        if (r() < (b.species.size === 'large' ? 0.75 : 0.95)) { if (!w.met(b.species.id) && b.species.called) mark(b.species.rarity, c); w.onLanded(b, m); }
        w.pass(22 + (r() < 0.04 ? 14000 * r() : 0));
        for (const n of w.news.splice(0)) if (n.type === 'gear') mark(n.what, c);
      }
      mark('kinds', w.kinds); if (w.kinds === 30) { end++; mark('all thirty', c); }
    }
    const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
    console.log(`\n${who}: ${end} of 30 finished the book`);
    for (const k of ['boat', 'line', 'paper 1', 'paper 5', 'paper 15', 'paper 30', 'hidA', 'hidB', 'rare', 'epic', 'mythic', 'all thirty', 'kinds']) if (marks[k]) console.log(`  ${k.padEnd(12)} median ${mid(marks[k]!)}  (${Math.min(...marks[k]!)} to ${Math.max(...marks[k]!)})`);
  }
}, 100_000);
