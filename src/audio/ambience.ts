import type { Sky } from '../render/light';
import type { Spot } from '../config/world';
import { bell, bubble, burst, chance, envelope, hz, note, noiseBuffer, pan, pickOne, rand, type Ctx } from './kit';
import { MIX } from './mix';

/** What the world is doing, as far as the ears care. */
export interface Mood { rung?: boolean; wireless?: boolean;
  dark: number;
  /** Warmth of the light: daybirds or not. */
  day: number;
  quiet: number;
  /** 0 calm, 1 a big fish is on. */
  danger: number;
  /** 0 dry, 1 pouring. */
  rain: number;
  fog: number;
  storm: number;
  spot: Spot;
}

export const moodFrom = (L: Sky, quiet: number, danger: number, spot: Spot, rung = false, wireless = false): Mood => ({ rung, wireless, dark: L.dark, day: 1 - Math.min(1, L.dark * 2.2), quiet, danger, rain: L.rain, fog: L.fog, storm: Math.min(1, Math.max(0, (L.rain - 0.6) / 0.35)), spot });

/** Two noise beds of different lengths drift against each other, so nothing audibly repeats. */
export class Ambience {
  private water: GainNode;
  private wind: GainNode;
  private windTone: BiquadFilterNode;
  private cricketBus: GainNode;
  private next = { lap: 0, drop: 0, cricket: [0, 0, 0], frog: 6, bird: 4, loon: 35, creak: 9, bell: 75, music: 5, gust: 0 };
  private rainSoft: GainNode;
  private rainNear: GainNode;
  private reeds: GainNode;
  private phrase = 0;

  constructor(private ctx: Ctx, private dry: AudioNode, private wet: AudioNode) {
    const loop = (buf: AudioBuffer, rate: number) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(); return s; };
    const pink = noiseBuffer(ctx, 7.3, 'pink'), brown = noiseBuffer(ctx, 5.9, 'brown');
    this.water = ctx.createGain();
    this.water.gain.value = 0;
    // Low body of the lake, plus a thin bright film of ripples that swells and fades.
    const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 420;
    const bodyCut = ctx.createBiquadFilter(); bodyCut.type = 'highpass'; bodyCut.frequency.value = 170;
    loop(brown, 0.93).connect(body).connect(bodyCut).connect(this.water);
    for (const [f, q, rate, lfoHz, g] of [[720, 0.7, 1, 0.11, 0.34], [1650, 0.9, 0.81, 0.17, 0.13]] as const) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g1 = ctx.createGain(); g1.gain.value = g;
      for (const [k, depth] of [[1, 0.5], [2.71, 0.3]] as const) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lfoHz * k; lg.gain.value = g * depth; l.connect(lg).connect(g1.gain); l.start(); }
      loop(pink, rate).connect(bp).connect(g1).connect(this.water);
    }
    this.water.connect(dry);

    this.wind = ctx.createGain(); this.wind.gain.value = 0;
    this.windTone = ctx.createBiquadFilter(); this.windTone.type = 'bandpass'; this.windTone.frequency.value = 330; this.windTone.Q.value = 0.55;
    loop(pink, 0.57).connect(this.windTone).connect(this.wind).connect(dry);

    // Rain on open water: a soft wide hush, and nearer drops on wood that come one by one.
    const rainBand = ctx.createBiquadFilter(), rainTop = ctx.createBiquadFilter();
    rainBand.type = 'highpass'; rainBand.frequency.value = 480; rainTop.type = 'lowpass'; rainTop.frequency.value = 2400; rainTop.Q.value = 0.3;
    this.rainSoft = ctx.createGain(); this.rainSoft.gain.value = 0;
    loop(pink, 1.21).connect(rainBand).connect(rainTop).connect(this.rainSoft).connect(dry);
    this.rainNear = ctx.createGain(); this.rainNear.gain.value = 0; this.rainNear.connect(dry);
    // Reeds: wind you can hear the shape of.
    const dryLeaf = ctx.createBiquadFilter(); dryLeaf.type = 'bandpass'; dryLeaf.frequency.value = 1750; dryLeaf.Q.value = 0.8;
    this.reeds = ctx.createGain(); this.reeds.gain.value = 0;
    loop(pink, 0.89).connect(dryLeaf).connect(this.reeds).connect(dry);

    this.cricketBus = ctx.createGain(); this.cricketBus.gain.value = 0;
    this.cricketBus.connect(dry);
    const cw = ctx.createGain(); cw.gain.value = 0.35; this.cricketBus.connect(cw).connect(wet);
    this.crickets = [[4150, -0.75, 0.9], [4620, 0.55, 0.6], [3780, 0.95, 0.45]].map(([f, p, g]) => ({ hz: f!, where: p!, gain: g! }));
  }
  private crickets: { hz: number; where: number; gain: number }[];

  /** Schedules everything due in the next moment. Call often. */
  update(now: number, ahead: number, m: Mood) {
    const { ctx, dry, wet, next } = this, end = now + ahead;
    // Deep water and big fish take layers away. Nothing scary is ever added.
    const hush = 1 - 0.9 * m.quiet, calm = 1 - 0.75 * m.danger;
    const ease = (p: AudioParam, v: number, t = 1.2) => p.setTargetAtTime(v, now, t);
    ease(this.water.gain, MIX.water * (0.35 + 0.65 * hush) * (1 - 0.35 * m.danger));
    ease(this.cricketBus.gain, Math.max(0, m.dark - 0.3) / 0.7 * hush * calm * (1 - m.rain) * (1 - 0.6 * m.fog) * (m.spot === 'dock' || m.spot === 'reeds' ? 1 : 0.3), m.quiet > 0.3 ? 0.5 : 1.5);
    ease(this.rainSoft.gain, MIX.rain * m.rain * (0.3 + 0.7 * hush), 0.8);
    ease(this.rainNear.gain, MIX.drops * Math.min(1, m.rain * 1.6) * (0.2 + 0.8 * hush), 0.8);
    if (now >= next.gust) {
      next.gust = now + rand(4, 9);
      const g = rand(0.25, 1) * (1 + 1.3 * m.storm) * (1 - 0.7 * m.fog);
      ease(this.reeds.gain, m.spot === 'reeds' ? MIX.reeds * g * (0.15 + 0.85 * hush) : 0, rand(1, 2.4));
      ease(this.wind.gain, MIX.wind * g * (0.25 + 0.75 * hush), rand(1.5, 3));
      ease(this.windTone.frequency, 220 + g * 260, 2.5);
    }

    if (m.rain > 0.05) {
      if (next.drop < now) next.drop = now;
      while (next.drop < end) {
        const wood = chance(0.45), at = next.drop, p = rand(-0.9, 0.9);
        if (wood) burst(ctx, this.rainNear, this.lapNoise, at, { hz: rand(500, 1100), q: 3, attack: 0.001, len: rand(0.02, 0.05), gain: rand(0.15, 0.6), where: p });
        else bubble(ctx, this.rainNear, at, rand(700, 1700), rand(0.015, 0.045), rand(0.05, 0.3), rand(0.3, 0.9), p);
        next.drop = at + rand(0.02, 0.16) / (0.35 + m.rain);
      }
    }

    while (next.lap < end) {
      const at = Math.max(now, next.lap), side = rand(-0.8, 0.8), size = rand(0.4, 1), n = 1 + Math.floor(rand(0, 4 * size));
      const g = MIX.lap * size * (1 - 0.75 * m.quiet);
      // A small wave: it gathers, slaps a post, and drains back in drips.
      const gather = rand(0.25, 0.7), hit = at + gather;
      burst(ctx, dry, this.lapNoise, at, { hz: rand(420, 620), to: rand(700, 1100), q: 0.6, attack: gather, len: rand(0.35, 0.8), gain: g * 0.32, where: side });
      if (size > 0.55) burst(ctx, dry, this.lapNoise, hit, { hz: rand(520, 800), to: rand(260, 360), q: 1.1, attack: 0.012, len: rand(0.12, 0.26), gain: g * 0.42, where: side });
      const f0 = rand(300, 620);
      for (let i = 0; i < n + 2; i++) { const t = hit + rand(0, 0.6), f = f0 * rand(0.75, 1.9); bubble(ctx, dry, t, f, rand(0.035, 0.1), g * rand(0.08, 0.34), rand(0.15, 0.7), side + rand(-0.15, 0.15)); if (i === 0) bubble(ctx, wet, t, f, 0.08, g * 0.12, 0.4, side); }
      next.lap = at + rand(0.7, 2.6) * (1 + m.quiet * 2.5);
    }

    // Crickets keep their own time, each a little off from the others.
    if (m.dark > 0.32 && m.quiet < 0.55) {
      this.crickets.forEach((c, i) => {
        if (next.cricket[i]! < now) next.cricket[i] = now + rand(0, 1);
        while (next.cricket[i]! < end) {
          const at = next.cricket[i]!, o = ctx.createOscillator(), g = ctx.createGain(), p = pan(ctx, c.where);
          o.frequency.value = c.hz * rand(0.995, 1.005);
          g.gain.setValueAtTime(0, at);
          const pulses = 3 + (i === 1 ? 1 : 0);
          for (let k = 0; k < pulses; k++) { const t = at + k * 0.042; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MIX.crickets * c.gain, t + 0.009); g.gain.linearRampToValueAtTime(0, t + 0.03); }
          o.connect(g).connect(p).connect(this.cricketBus);
          o.start(at); o.stop(at + pulses * 0.042 + 0.05);
          next.cricket[i] = at + rand(0.46, 0.6) + (chance(0.06) ? rand(1, 3.5) : 0) + i * 0.07;
        }
      });
    }

    const once = (k: 'frog' | 'bird' | 'loon' | 'creak' | 'bell' | 'music', every: readonly [number, number], when: boolean, play: (at: number) => void) => {
      if (next[k] >= end) return;
      const at = Math.max(now, next[k]);
      if (when) play(at);
      next[k] = at + rand(every[0], every[1]);
    };

    once('frog', [5, 17], (m.dark > 0.4 || (m.rain > 0.2 && m.storm < 0.3)) && m.quiet < 0.2 && m.danger < 0.5 && (m.spot === 'dock' || m.spot === 'reeds'), (at) => {
      const f = rand(115, 150), where = -rand(0.4, 0.9), n = Math.floor(rand(2, 5));
      for (let i = 0; i < n; i++) {
        const t = at + i * rand(0.3, 0.42), o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = envelope(ctx, t, 0.02, 0.07, 0.12, MIX.frog * rand(0.6, 1)), am = ctx.createOscillator(), ag = ctx.createGain(), mg = ctx.createGain(), p = pan(ctx, where);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + 0.16);
        bp.type = 'bandpass'; bp.frequency.value = f * 5.2; bp.Q.value = 3.2;
        am.frequency.value = 34; ag.gain.value = 0.45; mg.gain.value = 0.55; am.connect(ag).connect(mg.gain);
        o.connect(bp).connect(mg).connect(g).connect(p); p.connect(dry); p.connect(wet);
        for (const x of [o, am]) { x.start(t); x.stop(t + 0.3); }
      }
    });

    once('bird', [4, 12], m.day > 0.3 && m.rain < 0.3 && m.fog < 0.5 && m.quiet < 0.2 && m.danger < 0.5 && m.spot !== 'hidB', (at) => {
      const base = rand(1900, 2900), where = rand(-0.9, 0.9), n = Math.floor(rand(2, 5));
      let t = at;
      for (let i = 0; i < n; i++) {
        const len = rand(0.07, 0.18), o = ctx.createOscillator(), g = envelope(ctx, t, 0.015, len * 0.3, len * 0.7, MIX.bird * m.day * rand(0.4, 1)), p = pan(ctx, where), f = base * pickOne([1, 1.125, 0.89, 1.25]);
        o.frequency.setValueAtTime(f * rand(0.92, 1), t); o.frequency.linearRampToValueAtTime(f * rand(1, 1.12), t + len * 0.5); o.frequency.linearRampToValueAtTime(f * rand(0.85, 1), t + len);
        o.connect(g).connect(p); const s = ctx.createGain(); s.gain.value = 0.3; p.connect(s).connect(dry); p.connect(wet);
        o.start(t); o.stop(t + len + 0.1);
        t += len + rand(0.05, 0.16);
      }
    });

    // Something across the water, half bird, half question.
    once('loon', [55, 130], (m.dark > 0.35 || m.fog > 0.5) && m.rain < 0.3 && m.quiet < 0.2 && m.danger < 0.3, (at) => {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain(), g = envelope(ctx, at, 0.25, 1.5, 0.9, MIX.loon), p = pan(ctx, rand(-0.7, 0.7)), b = rand(560, 640), v = ctx.createOscillator(), vg = ctx.createGain();
      for (const [x, m2] of [[o, 1], [o2, 2]] as const) { x.frequency.setValueAtTime(b * m2 * 0.9, at); x.frequency.linearRampToValueAtTime(b * m2, at + 0.45); x.frequency.setValueAtTime(b * m2, at + 0.7); x.frequency.linearRampToValueAtTime(b * m2 * 1.33, at + 0.95); x.frequency.setValueAtTime(b * m2 * 1.33, at + 1.5); x.frequency.linearRampToValueAtTime(b * m2 * 0.98, at + 2.5); vg.connect(x.frequency); }
      v.frequency.value = 5.2; vg.gain.value = 5; v.connect(vg);
      g2.gain.value = 0.09; o.connect(g); o2.connect(g2).connect(g); g.connect(p); p.connect(wet);
      const s = ctx.createGain(); s.gain.value = 0.2; p.connect(s).connect(dry);
      for (const x of [o, o2, v]) { x.start(at); x.stop(at + 2.9); }
    });

    once('creak', [9, 26], m.quiet < 0.8, (at) => {
      // Two old boards rubbing: a slow stick-slip through a wooden box.
      const f = rand(70, 120), len = rand(0.35, 0.9), where = rand(-0.4, 0.4), g = envelope(ctx, at, len * 0.3, len * 0.2, len * 0.6, MIX.creak * rand(0.4, 1)), o = ctx.createOscillator(), p = pan(ctx, where);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at);
      for (let i = 1; i < 9; i++) o.frequency.linearRampToValueAtTime(f * rand(0.8, 1.45), at + (len * 1.1 * i) / 8);
      for (const [bf, q, bg] of [[310, 7, 1], [690, 9, 0.5], [1180, 10, 0.2]] as const) { const b = ctx.createBiquadFilter(), bgain = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = bf * rand(0.94, 1.06); b.Q.value = q; bgain.gain.value = bg; o.connect(b).connect(bgain).connect(g); }
      g.connect(p).connect(dry);
      o.start(at); o.stop(at + len * 1.3);
    });

    // A bell under the wrong amount of water. Three, always, until somebody rings the other.
    once('bell', [120, 210], m.dark > 0.3 && m.quiet < 0.2 && m.danger < 0.3, (at) => {
      const n = m.rung ? 4 : 3;
      const near = m.spot === 'chapel' ? 1.5 : 1;
      for (let i = 0; i < n; i++) bell(ctx, wet, at + i * 2.7, 233, MIX.bell * near * (0.9 - i * 0.08), 6.5, near > 1 ? 0 : 0.45);
    });

    // A few soft notes now and then. Dorian, and never resolving.
    once('music', m.wireless ? [5, 11] : [13, 30], m.quiet < 0.15 && m.danger < 0.3, (at) => {
      const night = m.dark > 0.5, root = night ? -19 : -14, scale = night ? [0, 2, 3, 7, 9, 10, 14] : [0, 2, 4, 7, 9, 11, 14];
      const shape = pickOne([[0, 4, 2], [3, 1], [4, 3, 1, 0], [2, 5], [6, 4, 3], [0, 3, 5]]);
      let t = at;
      shape.forEach((d, i) => {
        const f = hz(root + scale[(d + (this.phrase % 2)) % scale.length]!), g = MIX.music * rand(0.65, 1) * (i ? 0.85 : 1);
        note(ctx, dry, t, f, g * 0.5, 3.4, rand(-0.3, 0.3)); note(ctx, wet, t, f, g, 2.4, 0);
        t += pickOne([0.55, 0.8, 1.1, 1.6]) * rand(0.95, 1.08);
      });
      this.phrase++;
    });
  }
  private get lapNoise() {
    return (this.lapBuf ??= noiseBuffer(this.ctx, 2, 'pink', false));
  }
  private lapBuf?: AudioBuffer;
}
