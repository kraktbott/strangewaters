import { expect, test } from 'vitest';
import { speciesById } from '../src/config/fish';
import { Swim } from '../src/render/swim';
import { Fight } from '../src/rules/fight';
import { makeRng } from '../src/rules/rng';

test('a hooked fish swims smoothly, however long the visit and however uneven the frames', () => {
  for (const id of ['minnow', 'bream', 'lantern', 'pike', 'sexton']) {
    const r = makeRng(8), f = new Fight(speciesById(id).fight, makeRng(3)), swim = new Swim();
    for (let i = 0; i < 60 * 600; i++) swim.update(1 / 60, null, 8);
    let x = 0, v = 0, stroke = swim.stroke, frame = 0;
    while (f.result === 'on' && f.time < 60) {
      const steps = r() < 0.15 ? 2 : 1, dt = steps / 60;
      for (let i = 0; i < steps; i++) f.update(1 / 60, !f.tell && !f.hard && f.tension < f.spec.band[1] - 0.08);
      const heading = swim.heading;
      swim.update(dt, f, 8 + 12 * f.line);
      const beat = (swim.stroke - stroke) / dt, vel = (swim.x - x) / dt;
      expect(beat).toBeGreaterThan(0);
      expect(beat).toBeLessThan(14);
      expect(Math.abs(swim.heading - heading) / dt).toBeLessThan(2.4);
      // On a 390 pixel screen, speed changes by under a quarter of a pixel from one frame to the next.
      if (frame++ > 1) expect((Math.abs(vel - v) * 390) / 60 / steps).toBeLessThan(0.25);
      stroke = swim.stroke; x = swim.x; v = vel;
    }
  }
});
