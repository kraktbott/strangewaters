import { speciesById, type Species } from '../config/fish';
import type { GameEvent, Session } from '../game/session';
import type { Input } from '../game/input';
import { makeRng } from '../rules/rng';
import type { RGB, Sky as Light } from './light';
import { drawPlace, drawShore, PLACE_LOOKS, type Place } from './places';
import { MUTATIONS } from '../game/save';
import { Swim } from './swim';
import type { Renderer, Ring, WaterState } from './renderer';

const CREAM: RGB = [0.98, 0.94, 0.82];
const RED: RGB = [0.88, 0.3, 0.2];
const LAMP: RGB = [1, 0.76, 0.4];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const outBack = (x: number) => { const t = clamp(x) - 1; return 1 + 2.1 * t ** 3 + 1.1 * t ** 2; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: 0 | 1 | 2 | 3; g: number; col: RGB; a: number }
type Pt = [number, number];

/** How far below the horizon something at this distance sits, 0..1. */
export const depthOf = (dist: number) => Math.min(0.78, 3.2 / (dist + 0.4));
/** The lamp in the rower's hand, from the middle of the picture, as shares of its size. */
const LAMP_AT = [0.19, -0.22] as const;

export class Scene {
  time = 0;
  calm = 0;
  dim = 0;
  reducedMotion = false;
  private rings: Ring[] = [];
  private bits: Bit[] = [];
  private r = makeRng(4242);
  private rodBack = 0;
  private bend = 0;
  private bendV = 0;
  private side = 0;
  private raise = 0;
  private aside = 0;
  private lean = 0;
  private whip = -9;
  private shake = 0;
  private hookFlash = 0;
  private fray = 0;
  private gaugeOn = 0;
  private leap = -9;
  private leapAt = { x: 0, s: 0.3, dir: 1 };
  /** Screen offset of the hook while a leap carries it off, easing back afterwards. */
  private off: Pt = [0, 0];
  private lastDrip = 0;
  private departing: { sp: Species; t: number; w: number; x: number; mut: number } | null = null;
  private shadowFlip = false;
  private shadow = { x: 0, s: 0.3, len: 0.1, dark: 0, dx: 1, dy: 0 };
  private wander = { x: -0.9, s: 0.24, on: false, dir: 1 };
  private heron = { here: true, flip: false, a: 1, next: 40 };
  private cloud = 0;
  private birds = { t: -14, life: 0, n: 0, x0: 0, y: 0, dir: 1 };
  private beacon = 0;
  private tip: Pt = [0, 0];
  private laid = 0;
  private bob: Pt = [0, 0];
  private swim = new Swim();
  private drops = Array.from({ length: 80 }, () => [this.r(), this.r(), 0.7 + this.r() * 0.6] as const);
  private bolt = { next: 6, t: 9, power: 0, where: 0 };
  /** Set by main: a rumble this many seconds after the light. */
  thunder: (delay: number, power: number) => void = () => undefined;
  private bottleIn = 0;
  /** How far the lights under the water have come on. */
  private lit = 0;

  constructor(private R: Renderer, private session: () => Session, private input: Input) {}

  private get look(): Place {
    const s = this.session().world.save, P = PLACE_LOOKS[s.spot];
    if (this.session().world.byPost) return { ...P, heron: [0.27, 0.27] };
    return s.shore ? { ...P, stand: s.gear.boat ? 'bow' : 'walk', heron: null, steeple: null, chop: P.chop * 0.7 } : P;
  }
  /** Where the trap's cork floats, or null. */
  corkAt(): Pt | null {
    if (!this.session().world.trade.trapHere) return null;
    const t = this.time, p = this.toScreen(-0.3, 0.42);
    return [p[0] + Math.sin(t * 0.4) * 4, p[1] + Math.sin(t * 1.2) * 2];
  }

  /** Somewhere else now: nothing from the last place comes along. */
  arrive() {
    this.rings = []; this.bits = []; this.departing = null; this.wander.on = false; this.bottleIn = Math.min(this.bottleIn, 0.4);
    this.R.refresh();
  }

  private get spot() { return this.session().world.save.spot; }
  /** Which oddity is on the hook, as the sprite shader counts them. */
  private get mut() { const s = this.session(), m = s.caught?.mut ?? s.hooked?.mut; return m && s.phase !== 'ready' ? MUTATIONS.indexOf(m) + 1 : 0; }

  /** Where the bottle floats, in screen pixels, or null. */
  bottleAt(): Pt | null {
    if (!this.session().world.save.bottle || this.bottleIn < 0.5) return null;
    const k = 1 - ease(this.bottleIn / 4), t = this.time, p = this.toScreen(-0.1 + k * 0.75 + Math.sin(t * 0.31) * 0.02, 0.56);
    return [p[0], p[1] + Math.sin(t * 1.5) * 3];
  }

  toScreen(x: number, s: number): Pt {
    const R = this.R;
    return [R.w / 2 + x * R.w * (0.5 + 0.7 * s), R.horizon + s * (R.h - R.horizon)];
  }
  /** Water shader coordinates for a point in play. */
  private toLake(x: number, s: number) {
    return x * (0.5 + 0.7 * s);
  }

  private ring(power: number, x = this.session().x, s = depthOf(this.session().dist)) {
    this.rings.push({ x: this.toLake(x, s), s, age: 0, power });
    if (this.rings.length > 8) this.rings.shift();
  }
  private spray(n: number, power: number, at: Pt = this.bob, col?: RGB) {
    const s = clamp((at[1] - this.R.horizon) / (this.R.h - this.R.horizon), 0.1, 1), L = this.R.light;
    const k = 0.35 + s;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (this.r() - 0.5) * 1.9, v = (60 + this.r() * 190) * power * k;
      this.bits.push({ x: at[0] + (this.r() - 0.5) * 14 * k, y: at[1], vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v, age: 0, life: 0.5 + this.r() * 0.6 * power, size: (3 + this.r() * 8 * power) * k, kind: this.r() < 0.5 ? 0 : 3, g: 420 * k, col: col ?? mix3(L.skyLow, L.glint, this.r()), a: 0.9 });
    }
  }

  on(e: GameEvent) {
    const s = this.session();
    switch (e.type) {
      case 'cast': this.whip = this.time; this.heronNudge(); break;
      case 'plop': this.updateBob(); this.ring(1); this.spray(9, 0.55); break;
      case 'twitch': this.ring(0.45); break;
      case 'nibble': this.ring(e.species.nibble === 'lean' ? 0.12 : 0.3 + e.strength); break;
      case 'bite': this.ring(1); this.spray(e.species.size === 'small' ? 5 : 12, e.species.size === 'large' ? 0.9 : 0.5); break;
      case 'spook': this.ring(0.6); break;
      case 'rope': this.ring(0.5); break;
      case 'toll': this.ring(1); this.shake = Math.max(this.shake, 0.3); break;
      case 'missed': this.ring(0.7); break;
      case 'hook': this.hookFlash = 1; this.shake = e.species.size === 'large' ? 1 : e.species.size === 'medium' ? 0.45 : 0; this.spray(8, 0.7); this.ring(0.9); break;
      case 'tell': this.ring(0.8); break;
      case 'move': {
        if (e.kind === 'run' || e.kind === 'haul' || e.kind === 'dive') { this.ring(1); this.spray(e.kind === 'haul' ? 26 : 14, e.kind === 'haul' ? 1.1 : 0.8); this.shake = Math.max(this.shake, e.kind === 'haul' ? 0.9 : 0.35); }
        if (e.kind === 'shake' && s.hooked?.species.id === 'pike') { this.leap = this.time; this.leapAt = { x: s.x, s: depthOf(s.dist), dir: s.fight?.dir ?? 1 }; this.spray(24, 1.1); this.ring(1); }
        break;
      }
      case 'snatched': this.shake = Math.max(this.shake, 0.75); this.fray = 1; break;
      case 'tug': this.ring(0.6); this.shake = Math.max(this.shake, 0.2); break;
      case 'lost': this.ring(1); this.spray(e.how === 'snapped' ? 16 : 7, 0.8); this.shake = e.how === 'snapped' ? 0.6 : 0; this.bendV = -9; break;
      case 'landing': this.ring(1); this.spray(e.species.size === 'small' ? 14 : 44, e.species.size === 'large' ? 1.7 : 1); break;
      case 'letgo': this.departing = { sp: e.species, t: -0.16, w: this.fishW(e.species), x: 0, mut: this.mut }; break;
      case 'quiet':
        if (e.on) this.wander = { x: -0.95 * (this.wander.dir = this.r() < 0.5 ? 1 : -1), s: 0.2, on: true, dir: this.wander.dir };
        break;
    }
  }

  /** The heron only ever moves when you are busy. */
  private heronNudge() {
    if (this.time < this.heron.next) return;
    this.heron.next = this.time + 45 + this.r() * 60;
    const roll = this.r();
    if (roll < 0.35) this.heron.here = !this.heron.here;
    else this.heron.flip = !this.heron.flip;
  }

  private fishW(sp: Species) {
    const kg = this.session().caught?.kg ?? sp.weight.typical;
    return sp.length * this.R.w * Math.cbrt(kg / sp.weight.typical);
  }

  private updateBob() {
    const s = this.session();
    if (s.phase === 'air') {
      const f = s.flight, d = mix(3, s.castDist, f), k = depthOf(d), p = this.toScreen(s.x * f, k), start = this.tip;
      const arc = Math.sin(Math.PI * Math.pow(f, 0.8)) * this.R.h * (0.1 + 0.16 * s.castPower);
      const j = ease(f * 3);
      this.bob = [mix(start[0], p[0], j), mix(start[1], p[1], j) - arc];
    } else {
      const g = this.swim, p = g.active ? this.toScreen(g.x, depthOf(g.dist)) : this.toScreen(s.x, depthOf(s.dist)), l = this.leaping();
      if (l) this.off = [l.mouth[0] - p[0], l.mouth[1] - p[1]];
      this.bob = [p[0] + this.off[0], p[1] + this.off[1]];
    }
  }

  /** The pike in the air: nose first up, nose first down, with the line still in its mouth. */
  private leaping() {
    const s = this.session(), k = (this.time - this.leap) / 0.85;
    if (k >= 1 || k < 0 || !s.hooked || s.phase !== 'fight') return null;
    const { x, s: d, dir } = this.leapAt, p = this.toScreen(x, d), w = this.R.w * s.hooked.species.length * (0.24 + d * 0.55);
    const pitch = mix(-1.0, 0.95, ease(k)), at: Pt = [p[0] + dir * (k * 0.62 - 0.24) * w, p[1] + w * 0.4 - Math.sin(k * Math.PI) * w * 0.86];
    return { k, w, at, dir, rot: dir * pitch, water: p, mouth: [at[0] + dir * Math.cos(pitch) * w * 0.46, Math.min(p[1], at[1] + Math.sin(pitch) * w * 0.46)] as Pt };
  }

  update(dt: number) {
    const s = this.session(), R = this.R;
    this.time += dt;
    const last = s.phase === 'finale' || (s.phase === 'rope' && s.tolls > 0);
    this.calm += ((last ? 1 : s.quiet) - this.calm) * Math.min(1, dt * (last ? 0.9 : 2));
    this.lit += ((s.phase === 'finale' ? 1 : 0) - this.lit) * Math.min(1, dt * (s.phase === 'finale' ? 0.35 : 0.8));
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < 4);
    for (const b of this.bits) { b.age += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter((b) => b.age < b.life);

    const f = s.phase === 'fight' ? s.fight : null;
    const heavy = f ? (s.hooked!.species.size === 'large' ? 1 : s.hooked!.species.size === 'medium' ? 0.5 : 0.15) : 0;

    // Rod: a spring that chases the tension on the line.
    const want = f ? 0.18 + f.tension * 0.95 + (f.tell ? 0.12 : 0) : s.phase === 'bite' ? 0.26 : s.phase === 'landing' ? 0.75 * (1 - s.t) : s.dip * 0.12;
    this.bendV += ((want - this.bend) * 210 - this.bendV * 17) * dt;
    this.bend += this.bendV * dt;
    const back = this.input.aiming ? 0.55 + 0.45 * this.input.load : 0;
    this.rodBack += (back - this.rodBack) * Math.min(1, dt * (this.input.aiming ? 12 : 9));
    const sideWant = f ? f.x * 1.1 + (f.dir * (f.move.side ?? 0)) * 0.3 : s.phase === 'ready' ? 0 : s.x * 0.4;
    this.side += (sideWant - this.side) * Math.min(1, dt * 4);
    this.lean += ((f && s.holding ? 1 : 0) - this.lean) * Math.min(1, dt * 7);
    this.raise += ((f || s.phase === 'landing' ? 1 : s.phase === 'bite' ? 0.25 : 0) - this.raise) * Math.min(1, dt * 7);
    this.aside += ((s.phase === 'reveal' ? 1 : 0) - this.aside) * Math.min(1, dt * 5);
    this.shake = Math.max(0, this.shake - dt * 1.7);
    this.hookFlash = Math.max(0, this.hookFlash - dt * 2.4);
    this.fray = Math.max(0, this.fray - dt * 1.8);
    if (!this.leaping()) { const e = f ? Math.exp(-dt * 6) : 0; this.off = [this.off[0] * e, 0]; }
    this.gaugeOn += ((f ? 1 : 0) - this.gaugeOn) * Math.min(1, dt * (f ? 9 : 5));

    // Camera leans in on a heavy fish.
    const focus = f ? heavy * (0.05 + 0.05 * clamp(f.tension)) : 0;
    const v = R.view, still = this.reducedMotion ? 0 : 1;
    v.zoom += (1 + focus * still - v.zoom) * Math.min(1, dt * 2.5);
    const j = this.shake * this.shake * 0.0055 * still;
    v.x = (Math.sin(this.time * 23) * 0.7 + Math.sin(this.time * 14.3) * 0.5) * j - this.side * (v.zoom - 1) * 0.5;
    v.y = (Math.cos(this.time * 19.7) * 0.7 + Math.sin(this.time * 11.1) * 0.5) * j + (v.zoom - 1) * 0.12;
    const revealing = s.phase === 'reveal' || (s.phase === 'landing' && s.t > 0.45);
    const dimWant = revealing ? 0.62 : s.phase === 'finale' ? 0.5 * clamp((s.t - 4) / 14) * clamp((68 - s.t) / 6) : f ? heavy * 0.2 : 0;
    this.dim += (dimWant - this.dim) * Math.min(1, dt * (revealing ? 6 : 2));

    this.bottleIn = s.world.save.bottle ? this.bottleIn + dt : 0;
    // Lightning stays far off: a soft double pulse inside the cloud, then a wait, then the rumble.
    const bt = this.bolt, storm = clamp((R.light.rain - 0.6) / 0.35) * (1 - this.calm * 0.7);
    bt.t += dt;
    if (storm > 0.3 && (bt.next -= dt) < 0) {
      Object.assign(bt, { next: 9 + this.r() * 15, t: 0, power: storm * (0.45 + this.r() * 0.5), where: 1 + Math.floor(this.r() * 40) });
      this.thunder(1.6 + this.r() * 2.6, bt.power);
    }
    const pulse = bt.t < 1.1 ? Math.exp(-(((bt.t - 0.09) / 0.07) ** 2)) * 0.7 + Math.exp(-(((bt.t - 0.34) / 0.17) ** 2)) : 0;
    R.flash = pulse > 0.01 ? bt.where + Math.min(0.95, pulse * bt.power * (this.reducedMotion ? 0.3 : 1)) : 0;
    this.swim.update(dt, f, s.dist);
    this.updateBob();

    // Something at the end of the line.
    const sh = this.shadow;
    if (f) {
      const len = s.hooked!.species.length, k = depthOf(this.swim.dist);
      sh.x = this.toLake(this.swim.x, k);
      sh.s = k + 0.02;
      sh.len = Math.max(0.03, Math.min(len, 1.5) * (0.12 + k * 0.42));
      sh.dark += ((f.move.kind === 'dive' ? 0.12 : f.move.kind === 'still' ? 0.3 : clamp(0.3 + (k - 0.12) * 1.7, 0.26, 0.86)) - sh.dark) * Math.min(1, dt * 3);
      sh.dx = Math.cos(this.swim.heading);
      sh.dy = Math.sin(this.swim.heading);
      // One fish: while it is in the air there is nothing underneath.
      if (this.leaping()) sh.dark = 0;
      if (this.time - this.lastDrip > (f.pull > 0.55 ? 0.28 : 0.7)) { this.lastDrip = this.time; this.ring(0.35 + f.pull * 0.5); if (f.hard) this.spray(4, 0.5); }
    } else if (this.departing) {
      const d = this.departing;
      d.t += dt;
      if (d.t - dt < 0.55 && d.t >= 0.55) { const p = this.toScreen(0, 0.68); this.spray(d.sp.size === 'large' ? 40 : 14, d.sp.size === 'large' ? 1.4 : 0.8, p); this.ring(1, 0, 0.68); }
      const k = clamp((d.t - 0.6) / 2.6);
      const wig = Math.sin(d.t * 3) * 0.03;
      sh.x = wig + k * k * 0.12; sh.s = mix(0.66, 0.24, Math.pow(k, 0.8)); sh.len = d.sp.length * (0.12 + sh.s * 0.42); sh.dark = d.t < 0.6 ? 0 : 0.8 * (1 - k); sh.dx = 0.25; sh.dy = -0.97;
      if (d.t > 3.2) { this.departing = null; sh.dark = 0; }
    } else if (this.wander.on) {
      const w = this.wander;
      w.x += w.dir * dt * 0.034;
      sh.x = w.x; sh.s = 0.2 + 0.05 * Math.sin(w.x * 3); sh.len = 0.21; sh.dx = w.dir; sh.dy = 0.08; sh.dark = 0.5 * this.calm;
      if (Math.abs(w.x) > 1 || !s.quietOn) w.on = false;
    } else sh.dark = Math.max(0, sh.dark - dt * 1.4);

    const id = s.hooked?.species.id;
    this.beacon += ((id === 'lantern' && (f || s.phase === 'bite') ? 0.75 : 0) - this.beacon) * Math.min(1, dt * 2.5);
    this.cloud += ((id === 'sexton' && f && f.move.kind === 'still' ? 0.75 : 0) - this.cloud) * Math.min(1, dt * 1.2);
    this.heron.a += ((this.heron.here && this.calm < 0.5 ? 1 : 0) - this.heron.a) * Math.min(1, dt * 1.5);

    const bd = this.birds;
    bd.t += dt;
    if (bd.t > bd.life && bd.life > 0) Object.assign(bd, { t: -(25 + this.r() * 45), life: 0 });
    if (bd.t >= 0 && bd.life === 0) {
      const dir = this.r() < 0.5 ? 1 : -1;
      Object.assign(bd, { t: 0, life: 27, n: 1 + Math.floor(this.r() * 3), dir, x0: dir > 0 ? -12 : R.w + 12, y: R.horizon * (0.34 + this.r() * 0.36) });
      if (R.light.dark > 0.7 || R.light.cover > 0.7) bd.t = -20;
      if (bd.t < 0) bd.life = 0;
    }

    // Motes: pollen in the gold, fireflies in the dark.
    const L = R.light;
    if (this.spot === 'hidA' && this.r() < dt * 0.8 * (1 - this.calm)) this.bits.push({ x: this.r() * R.w, y: R.horizon * (0.7 + this.r() * 0.5), vx: -8 + this.r() * 10, vy: 14 + this.r() * 12, age: 0, life: 6 + this.r() * 3, size: 6 + this.r() * 3, kind: 2, g: 0.01, col: mix3([0.62, 0.68, 0.32], L.ambient, 0.3), a: 0.75 });
    if (this.r() < dt * (L.dark > 0.7 ? 0.7 : 1.1) * (1 - this.calm) * (1 - L.rain)) {
      const night = L.dark > 0.5;
      this.bits.push({ x: this.r() * R.w, y: R.horizon + this.r() * R.h * 0.42, vx: (this.r() - 0.4) * 9, vy: -2 - this.r() * 5, age: 0, life: 4 + this.r() * 4, size: night ? 5 : 3 + this.r() * 2, kind: 1, g: 0, col: night ? [0.92, 0.95, 0.5] : L.glint, a: night ? 0.75 : 0.4 });
    }
  }

  /** Two or three birds, a long way off, now and then. Never when the lake goes quiet. */
  private drawBirds(L: Light) {
    const R = this.R, b = this.birds;
    if (b.t < 0 || this.calm > 0.6) return;
    const col = mix3(L.shoreDark, L.skyLow, 0.35), a = (1 - this.calm) * clamp(b.t * 0.4) * clamp((b.life - b.t) * 0.4);
    for (let i = 0; i < b.n; i++) {
      const x = b.x0 + b.dir * b.t * R.w * 0.045 - b.dir * i * 15 - (i % 2) * 5, y = b.y + (i % 2 ? 7 : 0) + i * 3 + Math.sin(b.t * 0.5 + i) * 3;
      // A few beats, then a glide.
      const beat = Math.sin(b.t * 7 + i * 1.7) * ease((Math.sin(b.t * 0.9 + i * 0.8) + 0.5) * 1.2), w = 5.4 - i * 0.3, up = 1.6 + beat * 2.4;
      R.strip([[x - w, y - up], [x - w * 0.45, y - up * 0.75 - 0.6], [x, y], [x + w * 0.45, y - up * 0.75 - 0.6], [x + w, y - up]], (q) => 0.7 + 1.2 * Math.sin(Math.PI * q), col, () => 0.8 * a);
    }
  }

  private drawFar(L: Light) {
    const R = this.R, W = R.w, P = this.look, w = Math.max(W * 1.25, 460) * Math.max(0.86, P.shore.k), h = w * R.ratio('shore') * (P.shore.k / Math.max(0.86, P.shore.k)), H = R.horizon;
    const sw = Math.max(17, W * 0.047) * (P.steeple?.k ?? 1), sH = sw * R.ratio('steeple');
    if (P.steeple) R.draw('steeple', { x: W * P.steeple.x, y: H - sH * 0.44, w: sw, low: mix3(L.shoreDark, L.skyLow, 0.22), high: mix3(L.shoreLit, L.skyLow, 0.35), fog: Math.min(1, 0.35 + L.mist * 0.5), alpha: 1 - L.fog * 0.85 });
    const sx = P.shore.x === 0 ? W * 0.245 - (392 / 1500 - 0.5) * w : W * 0.5 + clamp(P.shore.x, -1, 1) * Math.max(0, w - W) * 0.5;
    R.draw('shore', { x: sx, flip: !!P.shore.flip, y: H - h * 0.47, w, h, low: mix3(L.shoreDark, L.hills, 0.12), high: L.shoreLit, fog: Math.min(1, 0.12 + L.mist * 0.6), alpha: 1 - L.fog * 0.75 });
    // Its smoke never drifts. The house itself is always dark.
  }

  private rod(): { pts: Pt[]; width: (t: number) => number } {
    const R = this.R, s = this.session(), W = R.w, H = R.h, len = Math.min(H * 0.5, W * 1.08);
    const since = this.time - this.whip;
    // Load back, snap forward past the rest angle, settle.
    const whip = since < 0.7 ? -0.62 * Math.exp(-since * 6) * Math.cos(since * 13) : 0;
    let a = -1.98 + this.rodBack * 0.34 + whip + this.side * 0.3 + this.lean * 0.13 + this.raise * 0.42 + this.aside * 0.5;
    a += Math.sin(this.time * 0.9) * 0.006;
    const base: Pt = [W * (0.86 + this.side * 0.05 + this.aside * 0.3), H + 26 - this.lean * 10];
    const n = 20, seg = len / n, pts: Pt[] = [base];
    // Bend towards wherever the line is pulling.
    const mid: Pt = [base[0] + Math.cos(a) * len, base[1] + Math.sin(a) * len];
    const to = Math.atan2(this.bob[1] - mid[1], this.bob[0] - mid[0]);
    let turn = to - a;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    const loaded = s.phase === 'ready' || s.phase === 'air' ? 0 : 1;
    // Always bows at least a little, or a fish straight ahead would look weightless.
    let bend = this.bend * loaded * clamp(Math.min(turn, -1.15), -2.3, 0) * 1.25;
    bend += this.rodBack * 0.35 + (since < 0.5 ? whip * -1.1 : 0);
    let x = base[0], y = base[1], ang = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      ang += bend * (0.25 + 2.25 * t * t) / n;
      x += Math.cos(ang) * seg; y += Math.sin(ang) * seg;
      pts.push([x, y]);
    }
    return { pts, width: (t) => mix(9, 1.6, Math.pow(t, 0.7)) };
  }

  private linePts(): Pt[] {
    const s = this.session(), a = this.tip, b = this.bob, n = 26, pts: Pt[] = [];
    const f = s.fight, tight = s.phase === 'fight' && f ? clamp((f.tension - 0.05) / 0.35) : s.phase === 'air' ? 0.75 : s.phase === 'bite' ? 0.6 : 0.12;
    const drop = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.34 * (1 - tight);
    const hum = s.phase === 'fight' && f && f.tension > 0.7 ? (f.tension - 0.7) * 9 : 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, sag = 4 * t * (1 - t);
      pts.push([mix(a[0], b[0], t) + Math.sin(t * 15 + this.time * 38) * hum * sag * 0.6, mix(a[1], b[1], t) + sag * drop + (1 - tight) * Math.sin(this.time * 1.3 + t * 4) * 2 * sag]);
    }
    return pts;
  }

  render(dt: number) {
    const R = this.R, s = this.session(), L = R.light, W = R.w, H = R.h, t = this.time, spot = this.spot, P = this.look, shore = s.world.save.shore;
    // A boat is never quite still.
    const afloat = P.stand === 'bow' ? 1 : 0, rock = afloat * (0.6 + 0.5 * L.chop) * (this.reducedMotion ? 0.3 : 1) * (1 - 0.7 * this.calm);
    const roll = rock * (Math.sin(t * 0.83) * 0.006 + Math.sin(t * 0.51) * 0.005), heave = rock * (Math.sin(t * 1.07) * 2.2 + 2);
    const dockH = W * R.ratio('dock'), dockTop = H - dockH + heave;
    const lampSwing = Math.sin(t * 1.1) * 0.035 + Math.sin(t * 0.43) * 0.02;
    const lampW = W * 0.112, hook: Pt = [W * (282 / 1200), dockTop + dockH * (156 / 860)];
    const flick = 0.94 + 0.04 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 12.7);
    // The lamp burns lower when the lake goes quiet.
    R.lampPower = L.lamp * flick * (1 - 0.5 * this.calm);
    R.lampPos = [hook[0], hook[1] + lampW * 0.9];

    const bs = depthOf(s.dist);
    const cl = this.cloud, sh = this.shadow;
    const ws: WaterState = {
      calm: this.calm, rings: this.rings,
      shadow: { ...sh },
      beacon: { x: sh.x, s: sh.s || bs, r: 0.09 + bs * 0.12, power: this.beacon },
      cloud: { x: sh.x, s: sh.s, r: 0.2, power: cl },
      windowX: P.stand === 'dock' && L.fog < 0.3 ? 0.245 - 0.5 - (13 / 1500) * Math.max(1.25, 460 / W) : 9,
      chop: L.chop * P.chop,
    };
    R.background(t, dt, ws, () => this.drawFar(L));
    R.begin(this.dim * 0.8);
    this.drawBirds(L);
    const veil = (c: RGB): RGB => mix3(c, L.ink, this.dim * 0.7);
    const tint = veil(L.ambient);

    // Heron on its post, and what the water makes of it.
    if (P.heron) {
    const hp = this.toScreen(...P.heron), hw = W * (P.stand === 'dock' ? 0.105 : 0.19), hh = hw * R.ratio('heron');
    const hopt = { x: hp[0], w: hw, tint: mix3(tint, L.skyLow, 0.12), flat: true, flip: this.heron.flip };
    R.draw('heronpost', { ...hopt, flip: false, y: hp[1] - hh * 0.43, h: hh });
    if (this.heron.a > 0.02) {
      R.draw('heron', { ...hopt, y: hp[1] - hh * 0.43, h: hh, alpha: this.heron.a });
      R.draw('heron', { ...hopt, y: hp[1] + hh * 0.47, h: -hh, alpha: this.heron.a * 0.26, swim: t * 1.4, swimAmp: 0.06 });
    }
    R.draw('heronpost', { ...hopt, flip: false, y: hp[1] + hh * 0.47, h: -hh, alpha: 0.26, swim: t * 1.4, swimAmp: 0.06 });
    }
    if (shore) drawShore(shore, this, R, L, tint, t, this.calm); else drawPlace(spot, this, R, L, tint, t, this.calm);
    this.drawWindow(L, t);
    this.drawEnd(tint, t);
    this.drawCork(tint, t);
    this.drawBottle(tint, t);

    // The leap.
    const air = this.leaping();
    if (air) {
      const { k, w, at, dir, rot, water } = air;
      R.above(water[1], () => R.draw(s.hooked!.species.id, { x: at[0], y: at[1], w, rot, swim: t * 22, swimAmp: 0.05, tint, flip: dir > 0, mut: this.mut }));
      if (k > 0.8 && this.lastDrip < t - 0.12) { this.lastDrip = t; this.spray(20, 1, [air.mouth[0], water[1]]); this.ring(1); }
    }

    this.drawRings();
    // What is on the line, or passing, or leaving. Vague far out, unmistakable near the dock.
    if (sh.dark > 0.02) {
      const flat = 0.5, dl = Math.hypot(sh.dx, sh.dy * flat) || 1;
      // Never long enough to reach up over the far shore.
      const roomUp = (sh.s * (H - R.horizon) * 0.8) / Math.max(0.05, Math.abs((sh.dy * flat) / dl));
      const w = Math.min(roomUp, sh.len * W * (1.3 + 0.8 * clamp((sh.len - 0.16) / 0.3))), grip = s.phase === 'fight' ? w * 0.43 : 0;
      // The hook is in its mouth, so the body trails out from the line.
      const p: Pt = [W / 2 + sh.x * W + this.off[0] - (sh.dx / dl) * grip, R.horizon + sh.s * (H - R.horizon) - ((sh.dy * flat) / dl) * grip];
      const rot = Math.atan2(sh.dy * flat, sh.dx) + Math.PI, f = s.phase === 'fight' ? s.fight : null;
      // Each fish keeps its own outline under the surface. The ones in the papers, and the thing that passes, stay vague.
      const own = f ? s.hooked!.species.id : this.departing?.sp.id, shape = { x: p[0], y: p[1], swim: this.swim.stroke, swimAmp: 0.034 + this.swim.effort * 0.026, flat: true, alpha: clamp(sh.dark * 0.95) };
      if (own && !speciesById(own)?.called && R.has(own)) {
        if (Math.abs(sh.dx) > 0.12) this.shadowFlip = sh.dx > 0;
        const fw = w * 0.92, ink = mix3(L.ink, L.deep, 0.25);
        R.draw(own, { ...shape, w: fw, h: fw * R.ratio(own) * 0.8, rot: rot - (this.shadowFlip ? Math.PI : 0), flip: this.shadowFlip, paint: 0, ink, alpha: shape.alpha * 0.85, mut: f ? this.mut : this.departing?.mut ?? 0 });
      } else R.draw('shade', { x: p[0], y: p[1], w, h: w * 0.343 * (0.55 + 0.45 * Math.abs(sh.dy)), rot, swim: this.swim.stroke, swimAmp: 0.034 + this.swim.effort * 0.026, tint: mix3(L.ink, L.deep, 0.25).map((v) => v * 6) as unknown as RGB, flat: true, alpha: clamp(sh.dark * 0.95) });
    }
    if (this.mut === 3 && s.phase === 'fight' && sh.dark > 0.02) R.glow(W / 2 + sh.x * W, R.horizon + sh.s * (H - R.horizon), W * (0.1 + sh.len * 0.5), [0.45, 1, 0.78], 0.4 + 0.1 * Math.sin(t * 2));
    const reedSway = (0.02 + 0.018 * Math.sin(t * 0.7) + 0.008 * Math.sin(t * 1.9)) * (1 - this.calm * 0.9);
    if (spot === 'dock') {
    const rw = Math.min(W * 0.42, H * 0.2), rh = rw * R.ratio('reeds');
    R.draw('reeds', { x: W * 0.93, y: H - rh * 0.32, w: rw * 0.8, h: rh * 0.8, flip: true, sway: -reedSway, tint: mix3(tint, L.deep, 0.15), flat: true });
    R.draw('reeds', { x: rw * 0.36, y: H - rh * 0.44, w: rw, h: rh, sway: reedSway, tint });
    }

    // Bobber.
    const rod = this.rod(), down = this.laid * this.laid * (3 - 2 * this.laid);
    this.laid += Math.sign((this.session().world.sitting ? 1 : 0) - this.laid) * Math.min(Math.abs((this.session().world.sitting ? 1 : 0) - this.laid), dt * 1.4);
    // Sitting down: the rod is laid out of the way.
    if (down > 0) rod.pts = rod.pts.map(([x, y]) => [x + W * 0.3 * down, y + H * 0.72 * down] as Pt);
    this.tip = rod.pts[rod.pts.length - 1]!;
    if (s.phase === 'ready' || s.phase === 'landing') this.bob = s.phase === 'ready' ? [this.tip[0] + Math.sin(t * 1.7) * 3, this.tip[1] + H * 0.075] : this.bob;
    this.updateBobIfOut();
    const bz = s.phase === 'ready' ? 0.62 : s.phase === 'air' ? mix(0.62, 0.46 + bs * 0.85, s.flight) : 0.46 + bs * 0.85;
    const bw = W * 0.052 * bz, bh = bw * R.ratio('bobber');
    const showLine = s.phase !== 'landing' && s.phase !== 'reveal' && s.phase !== 'lost' && s.phase !== 'finale';
    const pic = `bobber_${s.world.save.float}`, bobber = R.has(pic) ? pic : 'bobber';
    if (showLine && s.phase !== 'fight') {
      const sink = s.dip * bh * 0.85, bobble = s.phase === 'wait' ? Math.sin(t * 2.1) * 1.4 * bz * (1 - this.calm * 0.85) : 0;
      if (s.phase === 'wait' || s.phase === 'bite') R.draw(bobber, { x: this.bob[0], y: this.bob[1] + bh * 0.42, w: bw, h: -bh * 0.8, alpha: 0.28 * (1 - s.dip), tint, swim: t * 3, swimAmp: 0.05 });
      const tilt = s.phase === 'wait' ? s.lean * 0.6 + Math.sin(t * 1.3) * 0.06 * (1 - this.calm) : s.phase === 'air' ? t * 9 : 0;
      if (s.dip < 0.92) R.draw(bobber, { x: this.bob[0], y: this.bob[1] - bh * 0.2 + sink + bobble, w: bw, h: bh * (1 - s.dip * 0.55), rot: tilt, tint: mix3(tint, CREAM, 0.35 * (1 - this.dim)), alpha: clamp((0.95 - s.dip) * 6), glow: 0.35 });
      // A bright cue the moment it goes under.
      if (s.phase === 'bite') {
        const k = (s.t * 1.7) % 1;
        const pts: Pt[] = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2; pts.push([this.bob[0] + Math.cos(a) * (12 + k * 34), this.bob[1] + Math.sin(a) * (5 + k * 14)]); }
        R.strip(pts, () => 2.4, L.dark > 0.5 ? CREAM : [1, 1, 0.95], () => 0.85 * (1 - k));
      }
    }

    this.drawBits();
    this.drawWeather(L, t);
    R.draw(P.stand, { x: W / 2, y: H - dockH / 2 + heave, w: W * (afloat ? 1.03 : 1.004), rot: roll, tint });
    const steam = P.stand !== 'dock' ? 0 : (0.25 + 0.75 * L.dark) * (1 - this.dim);
    for (let i = 0; i < 5; i++) { const k = (t * 0.16 + i / 5) % 1; R.dab(3, W * 0.849 + Math.sin(k * 5 + i) * 5 * (0.4 + k), H - dockH * 0.66 - k * 34, 8 + k * 15, 13 + k * 17, k * 2 + i, L.skyLow, 0.16 * steam * Math.sin(k * Math.PI)); }
    if (P.stand === 'dock') this.drawComforts(tint, L, t, dockTop, dockH);
    if (R.lampPower > 0.02) R.glow(hook[0], R.lampPos[1], W * 0.42, LAMP, 0.3 * R.lampPower * (1 - this.dim * 0.7));
    R.draw('lamp', { x: hook[0], y: hook[1] + lampW * R.ratio('lamp') * 0.48, w: lampW, rot: lampSwing, pivot: [0, -lampW * 0.75], tint, glow: clamp(L.lamp * 1.1) * (1 - this.dim * 0.4) });
    if (R.lampPower > 0.02) R.glow(hook[0], R.lampPos[1], W * 0.09, [1, 0.93, 0.72], 0.6 * R.lampPower);

    // Line, then rod.
    if (showLine) {
      const f = s.fight, hot = s.phase === 'fight' && f ? ease((f.tension - f.spec.band[1] + 0.12) / 0.2) : 0;
      const col = mix3(mix3(CREAM, L.glint, 0.4), RED, hot);
      const base = s.phase === 'fight' ? 0.95 : 0.6;
      const w = s.phase === 'fight' ? 1.7 + hot * 0.9 : 1.1;
      const pts = s.phase === 'ready' ? [this.tip, [this.bob[0], this.bob[1] - bh * 0.5] as Pt] : this.linePts();
      R.strip(pts, () => w, veil(col), (q) => base * (1 - 0.3 * q));
    }
    const wood = veil(mix3([0.42, 0.26, 0.15], L.ink, 0.25 + 0.35 * L.dark)), hi = veil(mix3([0.86, 0.66, 0.4], L.ink, 0.45 * L.dark));
    R.strip(rod.pts, (q) => rod.width(q) + 1.4, mix3(wood, [0, 0, 0], 0.45), () => 1);
    R.strip(rod.pts, rod.width, wood, () => 1);
    R.strip(rod.pts.map(([x, y]) => [x - 1.2, y - 0.6] as Pt), (q) => rod.width(q) * 0.3, hi, (q) => 0.8 - q * 0.3);
    for (const i of [5, 9, 13, 17]) { const [x, y] = rod.pts[i]!; R.dab(1, x, y, 7 - i * 0.2, 5, 0.4, hi, 0.9); }

    if (this.gaugeOn > 0.02 && s.hooked) this.drawGauge();
    this.drawCatch(dt);
    R.flush();
  }

  /** Somebody's window, a long way out, once there is a reason for it to show. */
  private drawWindow(L: Light, t: number) {
    const s = this.session();
    if (s.world.save.rung === null || s.phase === 'finale' || L.dark < 0.25) return;
    const R = this.R, [x, y] = this.toScreen(this.spot === 'chapel' ? -0.34 : 0.16, 0.022), a = clamp((L.dark - 0.25) * 2.5) * (1 - L.fog * 0.6) * (0.93 + 0.07 * Math.sin(t * 3.1) * Math.sin(t * 1.3)) * (1 - this.dim * 0.7), w = R.w;
    R.glow(x, y, w * 0.05, LAMP, 0.7 * a); R.dab(1, x, y, w * 0.012, w * 0.014, 0, [1, 0.94, 0.72], a);
    for (let i = 0; i < 5; i++) R.dab(2, x + Math.sin(t * 1.5 + i * 2.1) * w * 0.006, y + w * (0.02 + i * 0.016), w * (0.045 - i * 0.004), w * 0.007, 0, LAMP, 0.5 * a * (1 - i * 0.16));
  }

  /** What there is to see after the last bell. */
  private drawEnd(tint: RGB, t: number) {
    const R = this.R, s = this.session(), W = R.w, k = this.lit;
    if (k < 0.01) return;
    // Two rows of windows going down, seen through still water. They come on from the near end.
    const T = s.phase === 'finale' ? s.t : 99;
    for (let i = 0; i < 14; i++) {
      const row = i % 2 ? 1 : -1, d = Math.floor(i / 2) / 6, on = clamp((T - 16 - (1 - d) * 7) / 2.2) * k, sd = 0.9 - d * 0.66;
      if (on <= 0) continue;
      const [x, y] = this.toScreen(row * (0.4 - d * 0.31) + Math.sin(t * 0.6 + i) * 0.004, sd), z = W * (0.13 - d * 0.085), f = 0.9 + 0.1 * Math.sin(t * 2.3 + i * 5);
      R.glow(x, y, z * 1.7, LAMP, 0.42 * on * f); R.dab(1, x, y, z * 0.34, z * 0.24, 0, [1, 0.9, 0.62], 0.62 * on * f); R.dab(2, x, y + z * 0.3, z * 0.9, z * 0.13, 0, LAMP, 0.3 * on * f);
    }
    // Somebody in a boat. They come no nearer than they need to.
    if (s.phase !== 'finale' || T < 24) return;
    const go = T < 58 ? ease((T - 24) / 12) : 1 - ease((T - 59) / 12) * 0.92, sd = mix(0.035, 0.17, go), x = mix(-0.62, -0.3, go), a = clamp((T - 24) / 3) * clamp((69 - T) / 4), pull = T < 36 || T > 59 ? Math.sin(t * 2.1) : 0.2 * Math.sin(t * 0.9);
    const [px, py] = this.toScreen(x, sd), w = W * mix(0.09, 0.42, go), h = w * R.ratio('rower'), flip = T > 59, up = clamp((T - 35) / 3) * clamp((60 - T) / 2);
    R.draw('rower', { x: px, y: py + h * 0.4, w, h: -h * 0.86, flip, flat: true, tint, alpha: 0.3 * a, swim: t * 1.6, swimAmp: 0.02 });
    R.draw('rower', { x: px + pull * w * 0.012, y: py - h * 0.4, w, flip, flat: true, tint: mix3(tint, LAMP, 0.14 + 0.2 * up), alpha: a, rot: pull * 0.012 });
    const lx = px + (flip ? -1 : 1) * w * LAMP_AT[0], ly = py - h * 0.4 + h * LAMP_AT[1];
    R.glow(lx, ly, w * (0.42 + 0.16 * up), LAMP, 0.55 * a); R.glow(lx, ly, w * 0.13, [1, 0.95, 0.75], 0.8 * a);
    for (let i = 0; i < 6; i++) R.dab(2, lx + Math.sin(t * 1.4 + i * 1.9) * w * 0.02, py + w * (0.06 + i * 0.05), w * (0.2 - i * 0.016), w * 0.024, 0, LAMP, 0.42 * a * (1 - i * 0.13));
  }

  /** Things bought for the dock because they are nice. */
  private drawComforts(tint: RGB, L: Light, t: number, top: number, h: number) {
    const own = this.session().world.save.own.extra, R = this.R, W = R.w;
    if (own.includes('wireless') && R.has('wireless')) { const w = W * 0.115; R.draw('wireless', { x: W * 0.565, y: top + h * 0.565, w, tint, glow: 0.15 * L.dark }); }
    if (!own.includes('lamps')) return;
    // From the lamp post, over the player's head, to the post on the far side.
    const a: Pt = [W * 0.158, top + h * 0.02], b: Pt = [W * 0.872, top + h * 0.3], pts: Pt[] = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push([mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(k * Math.PI) * h * 0.2 + Math.sin(t * 0.9 + k * 5) * 1.2]); }
    R.strip(pts, () => 1.5, mix3(L.ink, tint, 0.2), () => 0.85 * (1 - this.dim * 0.6));
    const COL: RGB[] = [[1, 0.72, 0.36], [1, 0.86, 0.5], [0.96, 0.5, 0.34], [1, 0.9, 0.66]], on = 0.35 + 0.65 * L.dark;
    for (let i = 0; i < 7; i++) { const p = pts[3 + i * 3]!, c = COL[i % 4]!, f = on * (0.92 + 0.08 * Math.sin(t * 2.7 + i * 4)) * (1 - this.dim * 0.7); R.glow(p[0], p[1] + 7, W * 0.05, c, 0.55 * f); R.dab(1, p[0], p[1] + 7, 10, 14, 1.5, mix3(tint, c, 0.8), 1 - this.dim * 0.6); R.dab(1, p[0], p[1] + 7, 5, 7, 1.5, [1, 0.96, 0.8], 0.8 * f); }
  }

  private drawCork(tint: RGB, t: number) {
    const at = this.corkAt(), R = this.R;
    if (!at) return;
    const w = R.w * 0.085, h = w * R.ratio('marker'), a = clamp(1 - this.dim * 1.2);
    R.draw('marker', { x: at[0], y: at[1] + h * 0.42, w, h: -h * 0.6, alpha: 0.26 * a, tint, swim: t * 3, swimAmp: 0.04, flat: true });
    R.draw('marker', { x: at[0], y: at[1] - h * 0.1, w, rot: Math.sin(t * 1.1) * 0.08, alpha: a, tint: mix3(tint, CREAM, 0.15 * (1 - this.dim)) });
    R.dab(2, at[0], at[1] + h * 0.3, w * 0.95, h * 0.1, 0, R.light.near, 0.7 * a);
  }

  private drawBottle(tint: RGB, t: number) {
    const at = this.bottleAt(), R = this.R;
    if (!at) return;
    const w = R.w * 0.17, h = w * R.ratio('bottle'), rot = Math.sin(t * 1.1) * 0.09, a = clamp((this.bottleIn - 0.5) * 2) * clamp(1 - this.aside * 1.4);
    if (a <= 0) return;
    R.draw('bottle', { x: at[0], y: at[1] + h * 0.55, w, h: -h * 0.7, rot: -rot, alpha: 0.3 * a, tint, swim: t * 3, swimAmp: 0.04 });
    R.draw('bottle', { x: at[0], y: at[1], w, rot, alpha: a, tint: mix3(tint, CREAM, 0.3 * (1 - this.dim)), glow: 0.2 });
    R.dab(2, at[0], at[1] + h * 0.26, w * 1.05, h * 0.22, 0, R.light.near, 0.75 * a);
    // Catches the light now and then, so the eye finds it.
    const k = (t * 0.32) % 1;
    if (k < 0.24 && this.session().phase === 'ready') R.glow(at[0] - w * 0.2, at[1] - h * 0.14, w * 0.3, [1, 1, 0.92], 0.85 * Math.sin((k / 0.24) * Math.PI) * a);
    this.time - this.lastDrip > 2.4 && this.session().phase === 'ready' && ((this.lastDrip = this.time), this.rings.push({ x: (at[0] - R.w / 2) / R.w, s: 0.6, age: 0, power: 0.4 }));
  }

  /** Rain is drawn, fog is mostly in the background, and both hold their breath when the lake does. */
  private drawWeather(L: Light, t: number) {
    const R = this.R, W = R.w, H = R.h, n = Math.round(this.drops.length * L.rain), lean = 0.05 + 0.14 * clamp((L.rain - 0.6) / 0.4), a = (1 - 0.55 * this.calm) * (1 - this.dim * 0.7);
    if (n > 0) {
      const col = mix3(L.glint, L.skyLow, 0.4), slow = 1 - 0.5 * this.calm;
      for (let i = 0; i < n; i++) {
        const [u, v, k] = this.drops[i]!, y = ((v + t * 1.9 * k * slow) % 1) * (H + 60) - 30, x = ((u + 1 - ((t * 1.9 * k * slow + v) % 1) * lean) % 1) * W, len = 17 * k;
        R.strip([[x, y], [x - len * lean * 2, y + len]], () => 0.7 * k, col, () => 0.34 * a);
        // Each lands somewhere on the lake.
        if (i % 2) continue;
        const cyc = t * (0.9 + 0.5 * k) + v * 9, q = cyc % 1, cell = Math.floor(cyc), rx = (u * 7.13 + cell * 0.618) % 1, rs = 0.05 + 0.8 * (((v * 5.7 + cell * 0.414) % 1) ** 1.7), px = rx * W, py = R.horizon + rs * (H - R.horizon), w = (3 + 17 * q) * (0.3 + rs);
        const pts: Pt[] = []; for (let j = 0; j <= 10; j++) { const b = 3.3 + (j / 10) * 2.9; pts.push([px + Math.cos(b) * w, py + Math.sin(b) * w * 0.32]); }
        R.strip(pts, () => 1.1, L.glint, () => 0.5 * (1 - q) * a);
      }
    }
    if (L.fog > 0.05) for (let i = 0; i < 7; i++) { const s = 0.05 + i * 0.075, x = (((i * 0.37 + t * (0.006 + i * 0.0012)) % 1.5) - 0.25) * W, y = R.horizon + s * (H - R.horizon) * 0.9; R.dab(2, x, y, W * (0.8 + s), H * (0.05 + s * 0.09), 0.02 * Math.sin(t * 0.2 + i), L.skyLow, 0.32 * L.fog * (1 - this.dim)); }
  }

  private updateBobIfOut() {
    const p = this.session().phase;
    if (p !== 'ready') this.updateBob();
  }

  /** Ripples as broken, brushed ellipses: light on the far lip, dark on the near one. */
  private drawRings() {
    const R = this.R, L = R.light;
    for (const r of this.rings) {
      const life = r.age / 2.6;
      if (life >= 1) continue;
      const cx = R.w / 2 + r.x * R.w, cy = R.horizon + r.s * (R.h - R.horizon), k = 0.3 + r.s * 1.5;
      for (let n = 0; n < 2; n++) {
        const age = r.age - n * 0.28;
        if (age <= 0) continue;
        const rx = (5 + 52 * Math.pow(age, 0.72)) * k * (0.6 + 0.4 * r.power), ry = rx * (0.2 + 0.22 * r.s), a = r.power * (1 - life) ** 1.5 * (n ? 0.45 : 0.85);
        const arc = (a0: number, a1: number, col: RGB, al: number, w: number) => {
          const pts: Pt[] = [];
          for (let i = 0; i <= 14; i++) { const q = mix(a0, a1, i / 14); pts.push([cx + Math.cos(q) * rx, cy + Math.sin(q) * ry]); }
          R.strip(pts, (q) => w * k * Math.sin(Math.PI * clamp(q, 0.06, 0.94)), col, () => al);
        };
        arc(3.35, 6.05, L.glint, a * 0.8, 3.4); arc(0.35, 2.75, L.glint, a * 0.65, 4.2);
        arc(0.15, 2.95, L.deep, a * 0.45, 7);
      }
    }
  }

  private drawBits() {
    const R = this.R;
    for (const b of this.bits) {
      const k = b.age / b.life, slow = b.g === 0;
      const a = b.a * (slow ? Math.sin(k * Math.PI) * (0.55 + 0.45 * Math.sin(b.age * 3 + b.size * 9)) : 1 - k * k);
      const len = slow ? 1 : 1 + Math.min(1.6, Math.hypot(b.vx, b.vy) / 160);
      if (slow && b.a > 0.6) R.glow(b.x, b.y, 11, b.col, a * 0.5);
      R.dab(b.kind, b.x, b.y, b.size * len * (1 - 0.4 * k), b.size * (1 - 0.4 * k), slow ? 0 : Math.atan2(b.vy, b.vx), b.col, a);
    }
  }

  /** Tension as a painted arc. Pale is safe, red is not. */
  private drawGauge() {
    const R = this.R, s = this.session(), f = s.fight, W = R.w, on = this.gaugeOn;
    if (!f) return;
    const [lo, hi] = f.spec.band, max = 1.1;
    const cx = W / 2, cy = R.h * 0.855, r = Math.min(W * 0.235, R.h * 0.14);
    const a0 = Math.PI * 1.16, a1 = Math.PI * 1.84;
    // The red end swells just before it pulls, for anyone watching only the needle.
    const warn = f.tell ? 0.6 + 0.4 * Math.sin(this.time * 22) : 0;
    const at = (v: number, rr: number): Pt => { const a = mix(a0, a1, clamp(v / max)); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
    const arc = (v0: number, v1: number, rr: number) => { const pts: Pt[] = []; for (let i = 0; i <= 22; i++) pts.push(at(mix(v0, v1, i / 22), rr)); return pts; };
    const hot = ease((f.tension - hi + 0.1) / 0.16), cold = ease((lo + 0.06 - f.tension) / 0.12);
    const saved = R.batchPar;
    R.flush();
    R.batchPar = 0;
    R.strip(arc(0, max, r), () => 25, [0.04, 0.08, 0.09], () => 0.5 * on);
    R.strip(arc(0, lo - 0.012, r), () => 7, [0.55, 0.68, 0.72], () => (0.55 + cold * 0.45) * on);
    R.strip(arc(lo + 0.012, hi - 0.012, r), () => 13, CREAM, () => (0.88 - hot * 0.35) * on);
    R.strip(arc(hi + 0.012, max, r), () => 7 + Math.max(hot * 5, warn * 8), RED, () => (0.7 + Math.max(hot, warn) * 0.3) * on);
    // Frayed line eats into the safe band from the right.
    if (f.strain > 0.02) R.strip(arc(hi - 0.012 - (hi - lo) * 0.96 * f.strain, hi - 0.012, r), () => 13, mix3(mix3(RED, [0.45, 0.1, 0.08], 0.3), [1, 0.95, 0.85], this.fray * 0.8), () => 0.85 * on);
    const jx = hot > 0.4 && !this.reducedMotion ? Math.sin(this.time * 31) * 1.3 * hot : 0;
    const p = at(f.tension, r), q = at(f.tension, r - 19), o = at(f.tension, r + 16), c = hot > 0.5 ? [1, 0.55, 0.4] as RGB : [1, 1, 0.97] as RGB;
    R.glow(p[0] + jx, p[1], 30, c, 0.5 * on);
    R.strip([[q[0] + jx, q[1]], [o[0] + jx, o[1]]], () => 9, [0.05, 0.09, 0.1], () => 0.8 * on);
    R.strip([[q[0] + jx, q[1]], [o[0] + jx, o[1]]], () => 5.5, c, () => on);
    R.flush();
    R.batchPar = saved;
  }

  /** The fish coming up, the reveal, and letting it go. */
  private drawCatch(_dt: number) {
    const R = this.R, s = this.session(), L = R.light, W = R.w, H = R.h, cy = H * 0.4, t = this.time;
    if (this.departing && this.departing.t < 0.6) {
      const d = this.departing, k = ease(d.t / 0.58), w = Math.min(d.w, W * 1.05) * mix(1, 0.34, k), p = this.toScreen(0, 0.7);
      R.draw(d.sp.id, { x: W / 2, y: mix(cy, p[1], k * k), w, mut: d.mut, rot: mix(0, -0.7, k), swim: t * 14, swimAmp: 0.04, tint: L.ambient, alpha: 1 - ease((k - 0.85) / 0.15), par: 0 });
      return;
    }
    const sp = s.hooked?.species;
    if (!sp || (s.phase !== 'landing' && s.phase !== 'reveal')) return;
    const kg = s.hooked!.kg, raw = sp.length * W * Math.cbrt(kg / sp.weight.typical), huge = raw > W * 1.25, full = huge ? raw : Math.min(raw, W * 0.95);
    const rise = s.phase === 'landing' ? s.t : 1, r = s.phase === 'reveal' ? s.t : 0;
    const pale = mix3(L.skyLow, L.glint, 0.35);

    // Backlight: loose strokes of pale paint behind the shape.
    const g = s.phase === 'reveal' ? 1 : ease((rise - 0.45) / 0.55);
    R.flush();
    R.batchPar = 0;
    if (g > 0) {
      const gr = W * (huge ? 0.95 : clamp(0.42 + full / W * 0.35, 0.42, 0.72)) * outBack(g);
      R.glow(W / 2, cy, gr * 1.15, pale, 0.55 * g);
      const rr = makeRng(77);
      const n = 46;
      for (let i = n; i > 0; i--) {
        // Sunflower spacing keeps the pool of light even; strokes thin out at the rim.
        const q = Math.sqrt(i / n), a = i * 2.39996, d = q * gr * 0.8, sz = gr * (0.42 - 0.16 * q) * (0.8 + rr() * 0.4);
        R.dab(2, W / 2 + Math.cos(a) * d * 1.05 + Math.sin(t * 0.5 + i) * 2, cy + Math.sin(a) * d * 0.62, sz * 1.9, sz * 0.62, (rr() - 0.5) * 0.24, mix3(pale, L.cloudShade, q * 0.3 + rr() * 0.12), (0.34 - 0.2 * q) * g);
      }
    }
    R.flush();

    // From the water to eye level.
    const start = this.bob, up = outBack(rise / 0.95);
    let x = mix(start[0], W / 2, ease(rise)), y = mix(start[1] + 12, cy, up), w = full * mix(0.16, 1, ease(rise)), rot = mix(1.15, 0, ease(rise * 1.1));
    let paint = clamp((r - 0.35) / (sp.size === 'small' ? 0.55 : 1.05)), dir = 0;
    if (huge) {
      // Too big for the screen. Travel along it from the tail, meet its eye, then step back.
      const pan = ease((r - 0.25) / 2.7), stepBack = ease((r - 3.5) / 1.1), scale = mix(1, (W * 0.94) / full, stepBack);
      w = full * mix(0.16, 1, ease(rise)) * scale;
      const tailView = W / 2 - full * 0.34, headView = W / 2 + full * 0.36;
      x = mix(mix(tailView, headView, pan), W / 2, stepBack);
      if (s.phase === 'landing') x = mix(start[0], tailView, ease(rise));
      paint = clamp((r - 0.5) / 2.7);
      dir = 1;
    }
    y += Math.sin(t * 1.2) * 3;
    if (s.phase === 'landing' && rise < 0.8) {
      const reach = w * 0.45;
      R.strip([this.tip, [x - Math.cos(rot) * reach, y - Math.sin(rot) * reach]], () => 1.5, CREAM, () => 0.8 * (1 - rise / 0.8));
      R.flush();
    }
    const tint: RGB = mix3([1, 1, 1], L.ambient, 0.25);
    if (this.mut === 3) R.glow(x, y, Math.min(w, W) * 0.62, [0.45, 1, 0.78], 0.5 * paint * (0.85 + 0.15 * Math.sin(t * 1.8)));
    R.draw(sp.id, { x, y, w, rot, mut: this.mut, flip: sp.id === 'understudy', par: 0, flat: true, swim: t * (s.phase === 'landing' ? 16 : 2.4), swimAmp: s.phase === 'landing' ? 0.035 : 0.009, paint: s.phase === 'landing' ? 0 : paint, paintDir: dir, ink: mix3(L.ink, L.deep, 0.35), tint, alpha: s.phase === 'landing' ? clamp(rise * 9) : 1 });
    // Drips.
    if (r < 2.5 && this.r() < 0.25) this.bits.push({ x: x + (this.r() - 0.5) * Math.min(w, W) * 0.8, y: y + w * 0.1, vx: 0, vy: 20, age: 0, life: 0.7, size: 4, kind: 0, g: 500, col: pale, a: 0.8 });
    if (sp.id === 'lantern') { const k = s.phase === 'landing' ? 0.9 : mix(0.9, 0.45, ease(r - 1)); R.glow(x - w * 0.27, y + w * 0.02, w * 0.2, [1, 0.84, 0.45], k * (0.85 + 0.15 * Math.sin(t * 2))); }
    R.flush();
    this.drawBits();
    R.flush();
    R.batchPar = 1;
  }

  /** For tests: where things are on screen. */
  probe() {
    return { bob: this.bob, tip: this.tip };
  }
  static species = speciesById;
}
