import { TUNING } from '../config/tuning';
import type { FightSpec, Move, MoveKind } from '../config/fish';
import { between, type Rng } from './rng';

export type FightResult = 'on' | 'landed' | 'snapped' | 'slipped';

const HARD: ReadonlySet<MoveKind> = new Set(['run', 'dive', 'haul', 'shake']);

/**
 * One fight. Hold to reel, release to give line.
 *
 * Tension chases a target made of the fish's pull plus your reeling. Resting
 * fish can be reeled safely; a fish making a hard move cannot. Each hard move
 * is announced for `tell` seconds, so losing is a mistake and not bad luck.
 */
export class Fight {
  time = 0;
  tension = 0.35;
  /** Line still out: 1 at the hook-up, 0 at the dock. */
  line = 1;
  /** 0 fresh line, 1 snapped. */
  strain = 0;
  /** 0 firmly hooked, 1 free. */
  slack = 0;
  /** 1 fresh fish, 0 exhausted. */
  stamina = 1;
  pull = 0;
  /** Reel speed 0..1. It takes a moment to spin up, so steady beats frantic. */
  spin = 0;
  move: Move;
  /** Non-null during the warning before a hard move. */
  tell: MoveKind | null = null;
  /** Sideways position, screen widths from centre. */
  x: number;
  dir: 1 | -1;
  result: FightResult = 'on';
  private left = 0;
  private queue: Move[];
  private loopAt = 0;
  private stood = false;
  private wobble = 0;
  private tugLeft = 0;
  private held = false;
  /** Counts down from the start of a hard move to the moment it is judged. */
  private judge = 0;
  /** How the last hard move was answered. Cleared by whoever reads it. */
  answer: 'snatched' | 'gave' | null = null;

  constructor(readonly spec: FightSpec, private rng: Rng, x = 0, readonly heft = 1, private mercy = 1) {
    this.x = x;
    this.dir = rng() < 0.5 ? 1 : -1;
    this.queue = [...spec.opening];
    this.move = this.next();
    this.left = this.duration(this.move);
    this.pull = this.move.pull * 0.6;
  }

  /** True during a sudden tug. */
  get tugging(): boolean {
    return this.tugLeft > 0;
  }

  /** Seconds of warning before the next hard move. */
  private get warning(): number {
    const F = TUNING.fight;
    return (this.spec.tell ?? 1) * (this.spec.last ? F.tellNear + (F.tell - F.tellNear) * Math.min(1, Math.max(0, this.line)) : F.tell);
  }

  get hard(): boolean {
    return HARD.has(this.move.kind);
  }

  private duration(m: Move) {
    return between(this.rng, m.t[0], m.t[1]);
  }

  private next(): Move {
    const q = this.queue.shift();
    if (q) return q;
    const loop = this.spec.loop;
    const m = loop[this.loopAt % loop.length]!;
    this.loopAt++;
    // A tired fish stops making hard moves.
    if (this.stamina <= 0 && (HARD.has(m.kind) || m.kind === 'still')) return { kind: 'rest', t: [1, 2], pull: 0.22, side: 0.03 };
    return m;
  }

  /** Returns the move that just began, if one did. */
  update(dt: number, holding: boolean): MoveKind | null {
    if (this.result !== 'on') return null;
    const F = TUNING.fight;
    this.time += dt;
    let began: MoveKind | null = null;

    if (!this.stood && this.spec.last && this.line < F.lastStandAt) {
      this.stood = true;
      this.queue = [...this.spec.last];
      // Always a full warning, even if it was about to do something else.
      if (!this.hard) this.left = F.tell + dt;
      this.stamina = Math.max(this.stamina, 0.35);
    }

    this.left -= dt;
    const upcoming = this.queue[0] ?? this.spec.loop[this.loopAt % this.spec.loop.length]!;
    this.tell = !this.hard && this.left < this.warning && this.stamina > 0 && HARD.has(upcoming.kind) ? upcoming.kind : null;
    if (this.left <= 0) {
      this.move = this.next();
      this.left = this.duration(this.move);
      if (this.rng() < 0.55) this.dir = this.dir === 1 ? -1 : 1;
      began = this.move.kind;
      if (this.hard) this.judge = F.grace;
    }

    this.wobble += dt * (this.move.kind === 'flutter' ? 26 : this.move.kind === 'shake' ? 34 : 5);
    const shakeAmp = this.move.kind === 'shake' ? 0.22 : this.move.kind === 'flutter' ? 0.08 : this.move.kind === 'still' ? 0 : 0.04;
    // Sudden tugs: small, unannounced, survivable if you are not already near the edge.
    this.tugLeft -= dt;
    if (!this.hard && this.move.kind !== 'charge' && this.stamina > 0 && this.tugLeft < -0.8 && this.rng() < this.spec.tugs * dt) {
      this.tugLeft = between(this.rng, F.tug.seconds[0], F.tug.seconds[1]);
    }
    const tug = this.tugLeft > 0 ? F.tug.pull : 0;
    const want = (this.move.pull + tug) * (0.62 + 0.38 * this.stamina) * this.heft + Math.sin(this.wobble) * shakeAmp;
    this.pull += (want - this.pull) * (1 - Math.exp(-dt / 0.22));

    const target = this.pull * F.pullToTension + (holding ? F.reelToTension : 0);
    const tau = target > this.tension ? F.riseTau : F.fallTau;
    this.tension += (target - this.tension) * (1 - Math.exp(-dt / tau));

    // The moment of truth: still reeling when it surges, or already giving line?
    if (this.judge > 0 && (this.judge -= dt) <= 0) {
      if (holding) {
        this.answer = 'snatched';
        this.strain += this.spec.snatch * this.mercy;
        this.tension = Math.min(1, this.tension + 0.2);
      } else {
        this.answer = 'gave';
        this.stamina = Math.max(0, this.stamina - F.gaveTires);
      }
    }
    // Snatching at the reel while the fish is hauling jerks the line.
    if (holding && !this.held && this.hard) this.tension = Math.min(1, this.tension + F.jerk);
    this.held = holding;

    const [lo, hi] = this.spec.band;
    const good = this.tension >= lo && this.tension <= hi;
    this.stamina = Math.max(0, this.stamina - (dt / this.spec.stamina) * (good ? 0.55 + this.tension : 0.4));

    // Line in, line out.
    this.spin = holding ? Math.min(1, this.spin + dt / F.spinUp) : Math.max(0, this.spin - dt / F.spinDown);
    if (holding) {
      const grip = this.move.kind === 'still' ? 0.06 : Math.max(0.05, Math.min(1.12, 1.12 - this.pull * 1.15));
      const tired = this.stamina <= 0 ? F.tiredBonus : 1;
      this.line -= (dt / this.spec.reelTime) * grip * tired * this.spin;
    } else {
      this.line += dt * this.spec.runRate * Math.max(0, this.pull - 0.3) * 1.6;
    }
    this.line = Math.min(F.maxLine, this.line);

    if (this.tension > hi) {
      this.strain += this.mercy * (dt / F.snapTime) * Math.min(1.4, F.overBase + (this.tension - hi) / (1 - hi));
    } else this.strain = Math.max(0, this.strain - dt * F.strainRecover);
    if (this.tension < lo) this.slack += dt / this.spec.slackTime;
    else this.slack = Math.max(0, this.slack - dt * F.slackRecover);

    this.x += this.dir * (this.move.side ?? 0) * dt * (0.5 + 0.5 * this.stamina);
    const limit = 0.34 * Math.min(1, 0.35 + this.line);
    if (this.x > limit) { this.x = limit; this.dir = -1; }
    if (this.x < -limit) { this.x = -limit; this.dir = 1; }

    if (this.strain >= 1) this.result = 'snapped';
    else if (this.slack >= 1) this.result = 'slipped';
    else if (this.line <= 0) this.result = 'landed';
    return began;
  }
}
