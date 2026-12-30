import type { Species } from '../config/fish';
import type { Fight } from '../rules/fight';
import { bell, bubble, burst, envelope, hz, noiseBuffer, note, rand, type Ctx } from './kit';
import { MIX } from './mix';

/** One-off sounds, and the living sound of a fight: reel, drag, line and rod. */
export class Effects {
  private white: AudioBuffer;
  private pink: AudioBuffer;
  private bus: GainNode;
  private lineTone: OscillatorNode;
  private lineTone2: OscillatorNode;
  private lineGain: GainNode;
  private deep: GainNode;
  private rush: GainNode;
  private rushTone: BiquadFilterNode;
  private nextClick = 0;
  private nextCreak = 0;
  private nextPulse = 0;

  constructor(private ctx: Ctx, dry: AudioNode, private wet: AudioNode) {
    this.white = noiseBuffer(ctx, 1.6, 'white', false);
    this.pink = noiseBuffer(ctx, 2.3, 'pink', false);
    this.bus = ctx.createGain();
    this.bus.gain.value = MIX.fx;
    this.bus.connect(dry);
    // The line sings when it is tight: a thin wavering tone, silent until then.
    this.lineGain = ctx.createGain(); this.lineGain.gain.value = 0;
    this.lineTone = ctx.createOscillator(); this.lineTone.type = 'triangle'; this.lineTone.frequency.value = 300;
    this.lineTone2 = ctx.createOscillator(); this.lineTone2.frequency.value = 304;
    for (const o of [this.lineTone, this.lineTone2]) { o.connect(this.lineGain); o.start(); }
    this.lineGain.connect(this.bus);
    const loop = (b: AudioBuffer) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    // Line cutting through water as the fish runs.
    this.rush = ctx.createGain(); this.rush.gain.value = 0;
    this.rushTone = ctx.createBiquadFilter(); this.rushTone.type = 'bandpass'; this.rushTone.frequency.value = 900; this.rushTone.Q.value = 0.7;
    loop(this.pink).connect(this.rushTone).connect(this.rush).connect(this.bus);
    // A low chord under a big fish, voiced high enough for a phone speaker.
    this.deep = ctx.createGain(); this.deep.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    for (const [f, g] of [[110, 0.2], [146.8, 0.26], [174.6, 0.2], [220.5, 0.2], [293.7, 0.1], [349.2, 0.07]] as const) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; og.gain.value = g; o.connect(og).connect(lp); o.start(); }
    lp.connect(this.deep).connect(this.bus);
  }

  private splash(at: number, size: number, where = 0) {
    const { ctx, bus } = this;
    burst(ctx, bus, this.pink, at, { hz: 1500 - size * 700, to: 420, q: 0.5, attack: 0.004, len: 0.16 + size * 0.5, gain: 0.2 + size * 0.5, where });
    burst(ctx, bus, this.white, at + 0.01, { type: 'highpass', hz: 3600, len: 0.1 + size * 0.28, gain: 0.02 + size * 0.05, where });
    burst(ctx, bus, this.pink, at, { type: 'lowpass', hz: 260, to: 110, len: 0.12 + size * 0.25, gain: 0.25 * size, where });
    const n = 4 + Math.floor(size * 16);
    for (let i = 0; i < n; i++) bubble(ctx, bus, at + 0.03 + rand(0, 0.12 + size * 0.7), rand(380, 1500), rand(0.02, 0.07), rand(0.02, 0.08) * (0.6 + size * 0.6), rand(0.2, 0.9), where + rand(-0.3, 0.3));
  }

  cast(at: number, power: number) {
    burst(this.ctx, this.bus, this.pink, at, { hz: 500, to: 1700 + power * 900, q: 1.6, attack: 0.06, len: 0.2, gain: 0.26 });
    // Reel letting line out, slowing as the float lands.
    let t = at + 0.08, gap = 0.016;
    while (t < at + 0.55 + power * 0.45) { this.click(t, 0.035, 2600); t += gap; gap *= 1.045; }
  }
  plop(at: number, x: number) {
    this.splash(at, 0.12, x);
    bubble(this.ctx, this.bus, at + 0.015, 330, 0.12, 0.3, 1.1, x);
    bubble(this.ctx, this.wet, at + 0.015, 330, 0.12, 0.12, 1.1, x);
  }
  tick(at: number, x: number, strength: number) {
    bubble(this.ctx, this.bus, at, 620 + strength * 200, 0.05, 0.09 + strength * 0.12, 0.5, x);
  }
  /** Going under: a round falling 'tunk' you can recognise without looking. */
  bite(at: number, x: number, sp: Species) {
    const big = sp.size === 'large' ? 1 : sp.size === 'medium' ? 0.5 : 0;
    const { ctx, bus } = this, o = ctx.createOscillator(), g = envelope(ctx, at, 0.004, 0.02, 0.24 + big * 0.3, 0.42);
    o.frequency.setValueAtTime(470 - big * 170, at); o.frequency.exponentialRampToValueAtTime(170 - big * 60, at + 0.2 + big * 0.2);
    o.connect(g).connect(bus); o.start(at); o.stop(at + 0.7);
    this.splash(at, 0.14 + big * 0.32, x);
  }
  hook(at: number, sp: Species) {
    this.click(at, 0.2, 1500);
    burst(this.ctx, this.bus, this.pink, at, { hz: 700, to: 1500, q: 1.4, attack: 0.02, len: 0.12, gain: 0.25 });
    if (sp.size !== 'small') { this.creak(at + 0.05, 0.8); this.thump(at + 0.02, sp.size === 'large' ? 0.55 : 0.3); }
  }
  private thump(at: number, gain: number) {
    const o = this.ctx.createOscillator(), g = envelope(this.ctx, at, 0.006, 0.02, 0.26, gain * 0.7);
    o.type = 'triangle'; o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(74, at + 0.22);
    o.connect(g).connect(this.bus); o.start(at); o.stop(at + 0.45);
    // A knock an octave and a half up, so phone speakers carry it too.
    const k = this.ctx.createOscillator(), kg = envelope(this.ctx, at, 0.004, 0.01, 0.13, gain * 0.5);
    k.frequency.setValueAtTime(480, at); k.frequency.exponentialRampToValueAtTime(230, at + 0.12);
    k.connect(kg).connect(this.bus); k.start(at); k.stop(at + 0.2);
  }
  surge(at: number, power: number) {
    this.thump(at, 0.3 + power * 0.35);
    this.splash(at + 0.04, 0.25 + power * 0.45);
  }
  /** The half second before it goes: line creaks as the weight shifts. */
  tell(at: number) {
    this.creak(at, 1);
    bubble(this.ctx, this.bus, at + 0.05, 210, 0.2, 0.22, 0.5);
  }
  /** Reeling into a surge: a dry tearing of line, high and short. */
  fray(at: number) {
    for (let i = 0; i < 5; i++) this.click(at + i * 0.028, 0.16 - i * 0.02, 2300 - i * 260);
    burst(this.ctx, this.bus, this.pink, at, { hz: 1900, to: 700, q: 1.6, attack: 0.003, len: 0.2, gain: 0.3 });
    this.creak(at + 0.03, 1);
  }
  private click(at: number, gain: number, f: number) {
    burst(this.ctx, this.bus, this.white, at, { hz: f, q: 5, attack: 0.001, len: 0.014, gain: gain * 1.8 });
  }
  private creak(at: number, power: number) {
    const { ctx } = this, o = ctx.createOscillator(), g = envelope(ctx, at, 0.05, 0.08, 0.22, 0.1 * power), len = 0.4;
    o.type = 'sawtooth'; const f = rand(95, 150); o.frequency.setValueAtTime(f, at);
    for (let i = 1; i < 6; i++) o.frequency.linearRampToValueAtTime(f * rand(0.9, 1.6), at + (len * i) / 5);
    for (const [bf, q] of [[520, 6], [1040, 8]] as const) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = bf; b.Q.value = q; o.connect(b).connect(g); }
    g.connect(this.bus); o.start(at); o.stop(at + 0.5);
  }
  lost(at: number, how: 'snapped' | 'slipped') {
    if (how === 'snapped') {
      burst(this.ctx, this.bus, this.white, at, { hz: 2600, q: 2, attack: 0.001, len: 0.05, gain: 0.6 });
      const o = this.ctx.createOscillator(), g = envelope(this.ctx, at, 0.002, 0, 0.35, 0.2);
      o.type = 'triangle'; o.frequency.setValueAtTime(900, at); o.frequency.exponentialRampToValueAtTime(150, at + 0.3); o.connect(g).connect(this.bus); o.start(at); o.stop(at + 0.5);
    }
    this.splash(at + 0.12, 0.35);
    note(this.ctx, this.wet, at + 0.7, hz(-14), 0.12, 3); note(this.ctx, this.wet, at + 1.15, hz(-17), 0.12, 4);
  }
  landing(at: number, sp: Species) {
    this.splash(at, sp.size === 'small' ? 0.35 : sp.size === 'medium' ? 0.65 : 1);
    if (sp.size === 'large') this.thump(at, 0.7);
  }
  /** A page: two soft scuffs. */
  paper(at: number) {
    for (const [d, f, g] of [[0, 1500, 0.16], [0.11, 2100, 0.1]] as const) burst(this.ctx, this.bus, this.pink, at + d, { hz: f, to: f * 1.5, q: 0.9, attack: 0.03, len: 0.13, gain: g, where: 0.1 });
  }
  /** One pull: the rowlock knocks, the blade bites, the drips run off. */
  oar(at: number) {
    this.creak(at, 0.7);
    this.click(at + 0.03, 0.06, 520);
    burst(this.ctx, this.bus, this.pink, at + 0.1, { hz: 520, to: 900, q: 0.7, attack: 0.12, len: 0.32, gain: 0.26 });
    for (let i = 0; i < 6; i++) bubble(this.ctx, this.bus, at + 0.4 + rand(0, 0.35), rand(500, 1300), rand(0.02, 0.05), rand(0.02, 0.07), 0.6, rand(-0.6, 0.6));
  }
  coins(at: number) {
    for (let i = 0; i < 5; i++) { const t = at + i * 0.075 + rand(0, 0.03), f = rand(1500, 2300); for (const [m, g] of [[1, 0.05], [1.51, 0.03], [2.4, 0.012]] as const) { const o = this.ctx.createOscillator(), e = envelope(this.ctx, t, 0.002, 0, 0.16 / m, g); o.frequency.value = f * m; o.connect(e).connect(this.bus); o.start(t); o.stop(t + 0.3); } }
  }
  /** Something let down on a rope. */
  sink(at: number) { this.splash(at, 0.55); for (let i = 0; i < 9; i++) bubble(this.ctx, this.bus, at + 0.3 + i * 0.12 + rand(0, 0.08), rand(260, 620), rand(0.03, 0.07), 0.09 - i * 0.007, 0.5); }
  /** The bell itself, close to, and a long way down. */
  toll(at: number) { bell(this.ctx, this.bus, at + 0.12, 233, 0.24, 7.5); bell(this.ctx, this.wet, at + 0.12, 233, 0.3, 8); this.creak(at, 0.5); }
  /** After the last one: the tune that never comes home, coming home. */
  last(at: number) {
    [[13, -14], [14.4, -10], [15.8, -7], [17.6, -5], [20, -7], [22, -2], [24.4, 2], [27.6, 0], [31, -5], [33, -3], [35.6, -7], [41, -10], [42.6, -7], [44.6, -2], [47.4, 0], [51, 5], [53.6, 2], [56.6, 0], [61, -5], [63, -7], [66, -12]].forEach(([t, n], i) => { note(this.ctx, this.bus, at + t!, hz(n!), 0.12, 4.5, 0, 0.4); note(this.ctx, this.wet, at + t!, hz(n!), 0.13, 5, 0, 0.4); if (i % 4 === 0) note(this.ctx, this.wet, at + t!, hz(-26 + (i % 8 ? 5 : 0)), 0.14, 6, 0, 0.4); });
    this.oar(at + 27); this.oar(at + 30); this.oar(at + 33); this.oar(at + 60); this.oar(at + 63);
  }
  /** Somewhere new. The same four notes both times. */
  found(at: number) {
    [[0, -14], [0.5, -7], [1.0, -3], [1.75, 0]].forEach(([t, n], i) => { note(this.ctx, this.bus, at + t!, hz(n!), 0.13, 4, 0, 0.4); note(this.ctx, this.wet, at + t!, hz(n!), 0.13 + i * 0.01, 3.4, 0, 0.4); });
  }
  /** A long way off: a roll, never a crack. */
  thunder(at: number, power: number) {
    const g = MIX.thunder * power;
    burst(this.ctx, this.bus, this.pink, at, { type: 'lowpass', hz: 240, to: 120, q: 0.4, attack: 0.5, hold: 0.4, len: 3.6, gain: g, where: -0.2 });
    for (let i = 0; i < 5; i++) burst(this.ctx, this.wet, this.pink, at + 0.3 + i * rand(0.35, 0.6), { type: 'lowpass', hz: rand(220, 420), to: 130, q: 0.5, attack: rand(0.08, 0.25), len: rand(0.7, 1.5), gain: g * rand(0.3, 0.7), where: rand(-0.7, 0.7) });
  }
  letgo(at: number, sp: Species) {
    this.splash(at + 0.55, sp.size === 'small' ? 0.25 : sp.size === 'medium' ? 0.5 : 0.9);
  }
  /** Each rarity has its own few notes, timed to the paint arriving. */
  reveal(at: number, sp: Species) {
    const { ctx, bus, wet } = this;
    const play = (list: readonly (readonly [number, number, number])[], g: number, len: number, bright: number) => { for (const [t, semi, a] of list) { note(ctx, bus, at + t, hz(semi), g * a, len, 0, bright); note(ctx, wet, at + t, hz(semi), g * a * 0.7, len * 0.7, 0, bright); } };
    if (sp.rarity === 'common') play([[0.35, -5, 0.8], [0.52, 2, 1]], 0.17, 2.2, 0.5);
    else if (sp.rarity === 'mythic') {
      // Three low bells, then the chord that never comes anywhere else.
      for (let i = 0; i < 3; i++) { bell(ctx, wet, at + 0.5 + i * 1.05, hz(-24), 0.22, 7); bell(ctx, bus, at + 0.5 + i * 1.05, hz(-24), 0.05, 5); }
      play([[3.6, -26, 1], [3.6, -19, 0.8], [3.75, -14, 0.8], [3.95, -10, 0.8], [4.2, -7, 0.9], [4.6, 0, 0.9]], 0.19, 6.5, 0.4);
    } else if (sp.rarity === 'epic') play([[0.5, -21, 1], [0.5, -14, 0.7], [1.3, -9, 0.8], [1.9, -5, 0.8], [2.5, -2, 0.9], [3.2, 3, 1], [3.2, -9, 0.6]], 0.19, 5, 0.45);
    else if (sp.rarity === 'uncommon') play([[0.4, -10, 0.8], [0.62, -3, 0.9], [0.84, 0, 0.9], [1.25, 6, 1]], 0.17, 3.4, 0.55);
    else {
      play([[0.5, -26, 1], [0.5, -19, 0.6], [1.6, -14, 0.8], [2.35, -11, 0.8], [3.2, -8, 1], [3.2, -14, 0.6]], 0.2, 5.5, 0.4);
      bell(ctx, wet, at + 3.2, hz(-20), 0.2, 7);
      bell(ctx, bus, at + 3.2, hz(-20), 0.04, 5);
    }
  }

  /** Called every frame while the fish is on. */
  fight(now: number, ahead: number, f: Fight | null, holding: boolean, size: Species['size'] | null) {
    const ease = (p: AudioParam, v: number, t = 0.06) => p.setTargetAtTime(v, now, t);
    const big = size === 'large' ? 1 : size === 'medium' ? 0.4 : 0;
    if (!f) {
      ease(this.lineGain.gain, 0); ease(this.rush.gain, 0, 0.1); ease(this.deep.gain, 0, 0.5);
      this.nextClick = this.nextCreak = this.nextPulse = 0;
      return;
    }
    const [, hi] = f.spec.band, tight = Math.max(0, f.tension - 0.5), hot = Math.max(0, (f.tension - hi + 0.08) / 0.2);
    const tone = 250 + f.tension * 330;
    ease(this.lineTone.frequency, tone); ease(this.lineTone2.frequency, tone * (1.012 + 0.02 * hot));
    ease(this.lineGain.gain, Math.min(0.075, tight * 0.03 + hot * 0.05));
    ease(this.rush.gain, Math.max(0, f.pull - 0.35) * 0.3, 0.12); ease(this.rushTone.frequency, 600 + f.pull * 1100, 0.12);
    ease(this.deep.gain, big * (0.012 + 0.03 * Math.min(1, f.time / 6)) * (0.6 + f.tension * 0.6), 0.7);

    const end = now + ahead;
    if (this.nextClick < now) this.nextClick = now;
    while (this.nextClick < end) {
      if (holding) {
        this.click(this.nextClick, 0.05, 1900 - f.tension * 500);
        this.nextClick += 0.055 + 0.1 * Math.max(0, f.pull - 0.2) + (1 - f.spin) * 0.06;
      } else if (f.pull > 0.4) {
        // Drag giving line: faster and higher the harder it runs.
        this.click(this.nextClick, 0.075, 2500 + f.pull * 900);
        this.nextClick += Math.max(0.018, 0.06 - f.pull * 0.04);
      } else this.nextClick += 0.05;
    }
    if (big && f.tension > 0.62 && now > this.nextCreak) { this.creak(now, 0.5 + f.tension * 0.6); this.nextCreak = now + rand(0.5, 1.3) / (0.4 + f.tension); }
    // A slow pulse under a large fish that quickens as the line frays.
    if (big > 0.9) {
      if (this.nextPulse < now) this.nextPulse = now + 0.05;
      while (this.nextPulse < end) { const t = this.nextPulse, g = 0.16 + 0.16 * Math.min(1, f.strain + hot * 0.5); this.thump(t, g); this.thump(t + 0.17, g * 0.6); this.nextPulse += 1.15 - 0.45 * Math.min(1, f.strain + hot * 0.4); }
    }
  }
}
