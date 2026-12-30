import { test } from 'vitest';
import { Session } from '../src/game/session';
import { TUNING } from '../src/config/tuning';
import { lightAt } from '../src/render/light';
import { bell, between, makeRng } from '../src/rules/rng';

// Ten minutes on the dock, a few hundred times, with a human amount of dawdling.
test('ten minute visits', () => {
  for (const [who, power, nerve, dawdle, heeds] of [['short casts', 0.35, 0.03, 2.5, 0.8], ['long casts', 0.9, 0.03, 2.5, 0.8], ['mixed, clumsy', 0.65, -0.02, 3.5, 0.6], ['mixed, skilled', 0.65, 0.07, 1.5, 0.98]] as const) {
    const tally: Record<string, number> = {}, first: number[] = [];
    let casts = 0, landed = 0, lost = 0, noBig = 0;
    const N = 200;
    for (let i = 0; i < N; i++) {
      const r = makeRng(i * 31 + 5), s = new Session(makeRng(i), {}, () => lightAt(TUNING.light.startAt + s.clock / TUNING.light.cycleSeconds).dark);
      let idle = 0, react = 0, big = -1, pull = 0, heeding = false;
      while (s.clock < 600) {
        if (s.phase === 'ready') { idle += 1 / 30; if (idle > dawdle) { s.cast(Math.min(1, Math.max(0, power + 0.25 * bell(r))), 0); idle = 0; } }
        if (s.phase === 'bite') { react += 1 / 30; if (react > 0.45) { s.press(); react = 0; } }
        const f = s.fight;
        // Notices most warnings, a third of a second late.
        const pulling = s.phase === 'fight' && !!f && (f.tell !== null || f.hard);
        if (pulling && pull === 0) heeding = r() < heeds;
        pull = pulling ? pull + 1 / 30 : 0;
        if (s.phase === 'fight' && f && r() < 0.35) s.holding = !(heeding && pull > 0.33) && f.tension < f.spec.band[1] - nerve;
        if (s.phase === 'reveal' && s.t > s.caught!.species.revealTime + between(r, 0.8, 2.5)) s.press();
        if (s.phase === 'lost' && s.t > 2.2) s.press();
        s.update(1 / 30);
        for (const e of s.drain()) {
          if (e.type === 'reveal') { landed++; tally[e.fish.species.id] = (tally[e.fish.species.id] ?? 0) + 1; }
          if (e.type === 'lost') lost++;
          if (e.type === 'hook' && e.species.size === 'large' && big < 0) big = s.clock;
        }
      }
      casts += s.casts;
      if (big < 0) noBig++; else first.push(big);
    }
    first.sort((a, b) => a - b);
    console.log(`${who.padEnd(15)} casts ${(casts / N).toFixed(1)}  landed ${(landed / N).toFixed(1)}  lost ${(lost / N).toFixed(1)}  first big fish ${(first[first.length >> 1] ?? 0).toFixed(0)}s  none in ${((noBig / N) * 100).toFixed(0)}%  `, Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, +(v / N).toFixed(1)])));
  }
});
