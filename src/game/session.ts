import { TUNING } from '../config/tuning';
import type { MoveKind, Species } from '../config/fish';
import { castAirTime, castDistance } from '../rules/cast';
import { fightFor, rollFish, type Hooked } from '../rules/catch';
import { Fight } from '../rules/fight';
import { between, type Rng } from '../rules/rng';

export type Phase = 'ready' | 'air' | 'wait' | 'bite' | 'fight' | 'landing' | 'reveal' | 'lost';

export type GameEvent =
  | { type: 'cast'; power: number }
  | { type: 'plop'; dist: number }
  | { type: 'twitch' }
  | { type: 'nibble'; species: Species; strength: number }
  | { type: 'bite'; species: Species }
  | { type: 'spook' }
  | { type: 'missed'; species: Species }
  | { type: 'hook'; species: Species }
  | { type: 'tell'; kind: MoveKind }
  | { type: 'move'; kind: MoveKind }
  | { type: 'tug' }
  | { type: 'snatched' }
  | { type: 'gave' }
  | { type: 'lost'; species: Species; how: 'snapped' | 'slipped' }
  | { type: 'landing'; species: Species }
  | { type: 'reveal'; fish: Caught }
  | { type: 'letgo'; species: Species }
  | { type: 'retrieved' }
  | { type: 'quiet'; on: boolean };

export interface Caught extends Hooked {
  first: boolean;
  best: boolean;
  note: string;
}

export interface Bests {
  [speciesId: string]: number;
}

/**
 * The whole loop of the catch, with no knowledge of screens or speakers.
 * Drawing and sound read its state and listen to its events, so scripted
 * players can run thousands of sessions through the real rules.
 */
export class Session {
  phase: Phase = 'ready';
  /** Seconds in the current phase. */
  t = 0;
  clock = 0;
  holding = false;
  castPower = 0;
  /** Bobber: sideways in screen widths from centre, distance in metres. */
  x = 0;
  dist = 8;
  castDist = 8;
  /** 0 floating, 1 pulled right under. */
  dip = 0;
  /** Sideways pull on the bobber from something below, -1..1. */
  lean = 0;
  hooked: Hooked | null = null;
  fight: Fight | null = null;
  caught: Caught | null = null;
  lostText = '';
  quiet = 0;
  quietOn = false;
  casts = 0;
  landed = 0;
  /** Big or medium fish fought so far, on this phone. The first few are gentler on the line. */
  battles = 0;
  /** Set by tests and the art tools only. */
  force: string | undefined;

  private events: GameEvent[] = [];
  private nextNibble = 0;
  private nibblesLeft = 0;
  private dipWant = 0;
  private dipHold = 0;
  private leanWant = 0;
  private quietAt: number;
  private airTime = 1;
  private wasTelling = false;
  private wasTugging = false;
  /** Fish get used to a fidgety line: only the first early tap of a cast scares one off. */
  private spooked = false;
  private notesLeft: Record<string, string[]> = {};
  private recent: string[] = [];
  private recalling = false;

  constructor(private rng: Rng, readonly bests: Bests = {}, private darkness: () => number = () => 0.5) {
    this.quietAt = TUNING.quiet.firstAfter;
  }

  drain(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  private emit(e: GameEvent) {
    this.events.push(e);
  }

  private go(phase: Phase) {
    this.phase = phase;
    this.t = 0;
  }

  cast(power: number, aimX: number) {
    if (this.phase !== 'ready') return;
    this.castPower = power;
    this.castDist = this.dist = castDistance(power);
    this.x = Math.max(-0.3, Math.min(0.3, aimX));
    this.airTime = castAirTime(power);
    this.casts++;
    this.spooked = this.recalling = false;
    this.hooked = null;
    this.holding = false;
    this.go('air');
    this.emit({ type: 'cast', power });
  }

  /** 0..1 along the bobber's flight. */
  get flight(): number {
    return this.phase === 'air' ? Math.min(1, this.t / this.airTime) : 1;
  }

  press() {
    this.holding = true;
    switch (this.phase) {
      case 'wait':
        if (this.dipHold > 0 && this.hooked && !this.spooked) {
          this.spooked = true;
          this.emit({ type: 'spook' });
          this.scheduleFish(TUNING.wait.afterSpook);
        } else this.emit({ type: 'twitch' });
        break;
      case 'bite':
        this.startFight();
        break;
      case 'reveal':
        if (this.t > this.caught!.species.revealTime) {
          this.emit({ type: 'letgo', species: this.caught!.species });
          this.reset();
        }
        break;
      case 'lost':
        if (this.t > 0.9) this.reset();
        break;
    }
  }

  /** Brings a cast back in without having to hold. */
  recall() {
    if (this.phase === 'wait') this.recalling = true;
  }

  release() {
    this.holding = false;
  }

  private reset() {
    this.fight = null;
    this.hooked = null;
    this.dip = this.lean = this.dipWant = this.leanWant = 0;
    this.holding = false;
    this.go('ready');
  }

  private scheduleFish(range: readonly [number, number]) {
    this.hooked = null;
    this.dipHold = 0;
    this.dipWant = 0;
    this.leanWant = 0;
    this.nextNibble = this.t + between(this.rng, range[0], range[1]);
    this.nibblesLeft = -1;
  }

  private chooseFish() {
    this.hooked = rollFish({ dist: this.dist, dark: this.darkness(), quiet: this.quiet, recent: this.recent }, this.rng, this.force);
    this.recent = [...this.recent.slice(-3), this.hooked.species.id];
    const n = this.hooked.species.nibble;
    const r = this.rng();
    this.nibblesLeft = n === 'none' ? 0 : n === 'lean' ? 1 : n === 'taps' ? 2 : 1 + Math.floor(r * 3);
  }

  private nibble() {
    const s = this.hooked!.species;
    const strength = s.nibble === 'jitter' ? 0.16 : s.nibble === 'slide' ? 0.22 : s.nibble === 'taps' ? 0.42 : 0.1;
    this.dipWant = strength;
    this.dipHold = s.nibble === 'lean' ? 2.4 : s.nibble === 'slide' ? 0.55 : 0.16;
    this.leanWant = s.nibble === 'slide' ? (this.rng() < 0.5 ? -0.6 : 0.6) : s.nibble === 'lean' ? 0.9 : 0;
    this.emit({ type: 'nibble', species: s, strength });
    this.nibblesLeft--;
    const gap = s.nibble === 'taps' ? 0.42 : s.nibble === 'jitter' ? between(this.rng, 0.25, 0.7) : s.nibble === 'lean' ? 2.6 : between(this.rng, 0.9, 1.5);
    this.nextNibble = this.t + gap;
  }

  private bite() {
    this.dipWant = 1;
    this.leanWant = 0;
    this.go('bite');
    this.emit({ type: 'bite', species: this.hooked!.species });
  }

  private startFight() {
    const h = this.hooked!;
    const heft = 0.94 + 0.1 * Math.min(1.4, h.kg / h.species.weight.typical / 1.4);
    const spec = fightFor(h.species, h.kg), M = TUNING.fight.mercy;
    this.fight = new Fight(spec, this.rng, this.x, heft, spec.snatch > 0 && this.battles < M.fights ? M.strain : 1);
    if (spec.snatch > 0) this.battles++;
    this.wasTelling = this.wasTugging = false;
    this.go('fight');
    this.emit({ type: 'hook', species: h.species });
    this.emit({ type: 'move', kind: this.fight.move.kind });
  }

  private finishFight(f: Fight) {
    const h = this.hooked!;
    // The lake was holding its breath for this one.
    if (h.species.rarity === 'rare') this.quietAt = Math.min(this.quietAt, this.clock - TUNING.quiet.lasts);
    if (f.result === 'landed') {
      this.go('landing');
      this.emit({ type: 'landing', species: h.species });
      return;
    }
    const how = f.result === 'snapped' ? 'snapped' : 'slipped';
    this.lostText = how === 'snapped' ? h.species.lost.snap : h.species.lost.slip;
    this.go('lost');
    this.emit({ type: 'lost', species: h.species, how });
  }

  private reveal() {
    const h = this.hooked!;
    const id = h.species.id;
    const prev = this.bests[id];
    // Every note once, in no fixed order, before any comes round again.
    const left = this.notesLeft[id]?.length ? this.notesLeft[id]! : (this.notesLeft[id] = [...h.species.notes]);
    const note = left.splice(Math.floor(this.rng() * left.length), 1)[0]!;
    this.caught = { ...h, first: prev === undefined, best: prev !== undefined && h.kg > prev, note };
    this.bests[id] = Math.max(prev ?? 0, h.kg);
    this.landed++;
    this.go('reveal');
    this.emit({ type: 'reveal', fish: this.caught });
  }

  private updateQuiet(dt: number) {
    const Q = TUNING.quiet;
    if (!this.quietOn && this.clock >= this.quietAt) {
      this.quietOn = true;
      this.emit({ type: 'quiet', on: true });
    }
    // The stillness never breaks in the middle of a fight or a bite.
    if (this.quietOn && this.clock >= this.quietAt + Q.lasts && (this.phase === 'ready' || this.phase === 'wait')) {
      this.quietOn = false;
      this.quietAt = this.clock + between(this.rng, Q.every[0], Q.every[1]);
      this.emit({ type: 'quiet', on: false });
    }
    const want = this.quietOn ? 1 : 0;
    this.quiet += Math.sign(want - this.quiet) * Math.min(Math.abs(want - this.quiet), dt / Q.fade);
  }

  update(dt: number) {
    this.clock += dt;
    this.t += dt;
    this.updateQuiet(dt);

    switch (this.phase) {
      case 'air':
        if (this.t >= this.airTime) {
          this.go('wait');
          this.emit({ type: 'plop', dist: this.dist });
          this.scheduleFish(TUNING.wait.first);
        }
        break;

      case 'wait': {
        if (!this.holding) this.held = 0;
        if (this.recalling || (this.holding && this.holdTime(dt) > TUNING.wait.holdToRetrieve)) {
          this.dist -= TUNING.wait.retrieveSpeed * (this.recalling ? 2 : 1) * dt;
          this.x *= 1 - dt * 1.2;
          this.nextNibble = Math.max(this.nextNibble, this.t + 1.5);
          this.hooked = null;
          this.dipWant = 0;
          if (this.dist < 4.2) {
            this.reset();
            this.emit({ type: 'retrieved' });
          }
          break;
        }
        this.dipHold -= dt;
        if (this.dipHold <= 0 && this.dipWant > 0) this.dipWant = 0;
        if (this.t >= this.nextNibble) {
          if (!this.hooked) this.chooseFish();
          if (this.nibblesLeft > 0) this.nibble();
          else this.bite();
        }
        break;
      }

      case 'bite':
        if (this.t > this.hooked!.species.hookWindow) {
          this.emit({ type: 'missed', species: this.hooked!.species });
          this.lostText = this.hooked!.species.lost.missed;
          this.dipWant = 0;
          this.go('wait');
          this.scheduleFish(TUNING.wait.first);
        }
        break;

      case 'fight': {
        const f = this.fight!;
        const began = f.update(dt, this.holding);
        if (began) this.emit({ type: 'move', kind: began });
        if (f.tell && !this.wasTelling) this.emit({ type: 'tell', kind: f.tell });
        this.wasTelling = f.tell !== null;
        if (f.tugging && !this.wasTugging) this.emit({ type: 'tug' });
        this.wasTugging = f.tugging;
        if (f.answer) this.emit({ type: f.answer });
        f.answer = null;
        this.x = f.x;
        const near = TUNING.fight.nearDist;
        this.dist = near + (Math.max(this.castDist, near + 1) - near) * Math.max(0, f.line);
        if (f.result !== 'on') this.finishFight(f);
        break;
      }

      case 'landing':
        if (this.t >= TUNING.landTime) this.reveal();
        break;

      case 'lost':
        if (this.t > 4.5) this.reset();
        break;
    }

    if (this.phase !== 'wait') this.held = 0;
    const k = this.phase === 'bite' ? 14 : this.leanWant > 0.8 ? 1.6 : 18;
    this.dip += ((this.phase === 'fight' ? 1 : this.dipWant) - this.dip) * (1 - Math.exp(-dt * k));
    this.lean += (this.leanWant * (this.dipHold > 0 ? 1 : 0) - this.lean) * (1 - Math.exp(-dt * 2.2));
  }

  private held = 0;
  private holdTime(dt: number) {
    return (this.held += dt);
  }
}
