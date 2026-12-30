import { test } from 'vitest';
import { SPECIES } from '../src/config/fish';
import { FACTORS } from '../src/config/world';
import { SHORES } from '../src/config/story';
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
        if (r() < (b.species.size === 'large' ? 0.75 : 0.95)) { if (!w.met(b.species.id) && b.species.called) mark(b.species.rarity, c); w.onLanded(b, m); if (r() < 0.8) w.trade.keep({ id: b.species.id, kg: b.kg }); }
        // Goes to sell when the basket is full, or when there is enough for the next thing.
        const T = w.trade, next = T.goods()[0]; if (next && c > 6 && (T.room <= 0 || s.coins + T.basketWorth >= next.cost) && s.basket.length) { const back = s.spot; w.moor('boathouse'); T.sell(); if (T.buy(next.id)) mark(next.id, c); s.shore = null; if (back === 'dock' || back === 'reeds') w.arrive(w.places().find((p) => p.spot === back)!.at); else w.arrive(w.places().find((p) => p.spot === 'dock')!.at); }
        // Looks round the shore now and then, and shows people things.
        if (s.gear.boat && r() < 0.05) { const q = w.shores()[Math.floor(r() * 7)]!; w.moor(q.id); const S = SHORES[q.id]; const x = S.who ? w.tale.greet(S.who, q.id) : w.tale.land(q.id); if (x.page) w.tale.add(x.page, true); if (S.who && s.pages.length) { const y = w.tale.show(S.who, s.pages[Math.floor(r() * s.pages.length)]!); if (y.page) w.tale.add(y.page, true); } s.shore = null; }
        for (const n of [5, 10, 15, 20, 25]) if (s.pages.length >= n && !marks[`${n} pages`]?.[seed]) (marks[`${n} pages`] ??= [])[seed] = c;
        if (w.tale.canRing && s.names.hidB !== undefined && !marks['could ring']?.[seed]) (marks['could ring'] ??= [])[seed] = c;
        w.pass(22 + (r() < 0.04 ? 14000 * r() : 0));
        w.news.length = 0;
      }
      mark('kinds', w.kinds); if (w.kinds === 30) { end++; mark('all thirty', c); }
    }
    const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
    console.log(`\n${who}: ${end} of 30 finished the book`);
    for (const k of Object.keys(marks)) marks[k] = marks[k]!.filter((x) => x !== undefined);
    for (const k of ['boat', 'line', 'trap', 'trap2', 'basket', '5 pages', '10 pages', '15 pages', '20 pages', '25 pages', 'could ring', 'paper 1', 'paper 5', 'paper 15', 'paper 30', 'hidA', 'hidB', 'rare', 'epic', 'mythic', 'all thirty', 'kinds']) if (marks[k]) console.log(`  ${k.padEnd(12)} median ${mid(marks[k]!)}  (${Math.min(...marks[k]!)} to ${Math.max(...marks[k]!)})`);
  }
}, 100_000);
