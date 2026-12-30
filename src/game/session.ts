import { TUNING } from '../config/tuning';
import type { MoveKind, Species } from '../config/fish';
import { ROPE } from '../config/story';
import { castAirTime, castDistance } from '../rules/cast';
import { fightFor } from '../rules/catch';
import { Fight } from '../rules/fight';
import { between, type Rng } from '../rules/rng';
import type { Moment } from '../config/world';
import type { Bite, World } from './world';

export type Phase = 'ready' | 'air' | 'wait' | 'bite' | 'fight' | 'landing' | 'reveal' | 'lost' | 'rope' | 'finale';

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
  | { type: 'quiet'; on: boolean }
  | { type: 'sign'; text: string }
  | { type: 'rope' }
  | { type: 'toll'; n: number }
  | { type: 'rung'; n: number }
  | { type: 'finale' };

export interface Caught extends Bite {
  first: boolean;
  best: boolean;
  note: string;
}

const MISSED = ['It has gone. So has the worm.', 'The line comes up lighter than it went down.', 'Nothing. A few bubbles, one of them rude.', 'You were a moment late. It was not.'];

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
  hooked: Bite | null = null;
  /** Strokes pulled on the rope so far. */
  tolls = 0;
  /** Seconds since the last one. */
  hush = 0;
  private pullT = 0;
  fight: Fight | null = null;
  caught: Caught | null = null;
  lostText = '';
  private lastMiss = '';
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
  private airTime = 1;
  private wasTelling = false;
  private wasTugging = false;
  /** Fish get used to a fidgety line: only the first early tap of a cast scares one off. */
  private spooked = false;
  private notesLeft: Record<string, string[]> = {};
  private recent: string[] = [];
  private recalling = false;

  /** What was true when the fish bit. */
  private moment: Moment | null = null;
  private signed = false;

  constructor(private rng: Rng, readonly world: World) {}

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
    this.world.onCast();
    this.signed = false;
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
          this.letGo();
        }
        break;
      case 'lost':
        if (this.t > 0.9) this.reset();
        break;
    }
  }

  /** Puts the fish back. */
  letGo() {
    if (this.phase !== 'reveal') return;
    this.emit({ type: 'letgo', species: this.caught!.species });
    this.reset();
  }
  /** Puts it in the basket instead. */
  keep(): boolean {
    if (this.phase !== 'reveal' || !this.world.trade.keep({ id: this.caught!.species.id, kg: this.caught!.kg, ...(this.caught!.mut ? { mut: this.caught!.mut } : {}) })) return false;
    this.reset();
    return true;
  }
  /** The end has been watched. */
  finish() { if (this.phase !== 'finale') return; this.world.save.learned.finale = 1; this.world.pinned = null; this.reset(); }
  /** The last scene was cut short, by a phone call perhaps. It only happens once, so it is owed in full. */
  get owed() { return this.world.save.rung !== null && !this.world.save.learned.finale; }
  again() { if (!this.owed || this.phase !== 'ready') return; { const { time, weather } = this.world.tale.day; this.world.pinned = { time, weather, u: { dawn: 0.07, day: 0.3, dusk: 0.6, night: 0.84 }[time], mix: { clear: 0, rain: 0, fog: 0, storm: 0, [weather]: 1 } }; } this.tolls = 4; this.go('finale'); this.emit({ type: 'finale' }); }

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
    this.world.maybeBottle();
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
    this.moment = this.world.moment(this.dist);
    this.hooked = this.world.choose(this.moment, this.recent, this.force);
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
    this.fight = new Fight(spec, this.rng, this.x, heft, (spec.snatch > 0 && this.battles < M.fights ? M.strain : 1) / (1 + M.each * Math.min(M.most, this.world.save.learned[`away:${h.species.id}`] ?? 0)));
    if (spec.snatch > 0) this.battles++;
    this.wasTelling = this.wasTugging = false;
    this.go('fight');
    this.emit({ type: 'hook', species: h.species });
    this.emit({ type: 'move', kind: this.fight.move.kind });
  }

  private finishFight(f: Fight) {
    const h = this.hooked!;
    if (f.result === 'landed') {
      this.go('landing');
      this.emit({ type: 'landing', species: h.species });
      return;
    }
    const how = f.result === 'snapped' ? 'snapped' : 'slipped';
    this.lostText = how === 'snapped' ? h.species.lost.snap : h.species.lost.slip;
    const L = this.world.save.learned, k = `away:${h.species.id}`;
    L[k] = (L[k] ?? 0) + 1;
    this.go('lost');
    this.emit({ type: 'lost', species: h.species, how });
  }

  private reveal() {
    const h = this.hooked!;
    const id = h.species.id;
    // Every note once, in no fixed order, before any comes round again.
    const left = this.notesLeft[id]?.length ? this.notesLeft[id]! : (this.notesLeft[id] = [...h.species.notes]);
    const note = left.splice(Math.floor(this.rng() * left.length), 1)[0]!;
    this.caught = { ...h, ...this.world.onLanded(h, this.moment ?? this.world.moment(this.castDist)), note };
    this.landed++;
    this.go('reveal');
    this.emit({ type: 'reveal', fish: this.caught });
  }

  /** The stillness is a sign, and an honest one: it only comes when a hidden fish is willing. */
  private updateQuiet(dt: number) {
    const p = this.phase, stir = p === 'wait' && !this.recalling && this.t > 0.6 && this.world.willing(this.world.moment(this.dist)).some((f) => !this.world.met(f.id));
    const on = stir || (this.quietOn && (p === 'bite' || p === 'fight' || p === 'landing' || p === 'reveal') && (p === 'bite' || !!this.hooked?.species.called));
    if (on !== this.quietOn) {
      this.quietOn = on;
      this.emit({ type: 'quiet', on });
      if (on && !this.hooked) this.nextNibble = Math.max(this.nextNibble, this.t + between(this.rng, TUNING.quiet.wait[0], TUNING.quiet.wait[1]) - 1);
    }
    const want = on ? 1 : 0;
    this.quiet += Math.sign(want - this.quiet) * Math.min(Math.abs(want - this.quiet), dt / TUNING.quiet.fade);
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
          // Sometimes the first visitor only looks, and leaves you knowing something.
          if (!this.hooked && !this.signed && !this.force && (!this.quietOn || this.world.tale.ropeAt(this.world.moment(this.dist)))) {
            this.signed = true;
            const m = this.world.moment(this.dist), T = this.world.tale;
            if (T.ropeAt(m)) { this.tolls = 0; this.hush = 0; this.pullT = 0; this.dipWant = 0.5; this.holding = false; this.go('rope'); this.emit({ type: 'rope' }); break; }
            const text = T.ropeDark(m) ? ROPE.dark : T.ropeSoon(m) && this.rng() < 0.5 ? ROPE.soon : T.ropeNear(m) && this.rng() < 0.4 ? ROPE.near : this.world.nearly(m);
            if (text) {
              this.emit({ type: 'sign', text });
              this.scheduleFish(TUNING.wait.first);
              break;
            }
          }
          if (!this.hooked) this.chooseFish();
          if (this.nibblesLeft > 0) this.nibble();
          else this.bite();
        }
        break;
      }

      case 'bite':
        if (this.t > this.hooked!.species.hookWindow) {
          this.emit({ type: 'missed', species: this.hooked!.species });
          { const own = this.hooked!.species.lost.missed; this.lostText = own === this.lastMiss ? MISSED[Math.floor(this.rng() * MISSED.length)]! : own; this.lastMiss = this.lostText; }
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

      case 'rope': {
        const R = TUNING.rope;
        this.hush += dt;
        // A pull that is long enough, and then let go, is one stroke.
        if (this.holding) { this.pullT += dt; this.hush = Math.min(this.hush, 0); }
        else { if (this.pullT >= R.stroke) { this.tolls++; this.hush = 0; this.emit({ type: 'toll', n: this.tolls }); } this.pullT = 0; }
        if (this.tolls && this.hush > R.settle) {
          this.world.tale.ring(this.tolls);
          this.emit({ type: 'rung', n: this.tolls });
          if (this.tolls === 4) { this.go('finale'); this.emit({ type: 'finale' }); } else { this.lostText = ''; this.reset(); }
        } else if (!this.tolls && this.t > 25) this.reset();
        break;
      }

      case 'lost':
        if (this.t > 4.5) this.reset();
        break;
    }

    if (this.phase !== 'wait') this.held = 0;
    const k = this.phase === 'bite' ? 14 : this.leanWant > 0.8 ? 1.6 : 18;
    this.dip += ((this.phase === 'fight' ? 1 : this.phase === 'rope' ? 0.45 + (this.holding ? 0.5 : 0) : this.dipWant) - this.dip) * (1 - Math.exp(-dt * k));
    this.lean += (this.leanWant * (this.dipHold > 0 ? 1 : 0) - this.lean) * (1 - Math.exp(-dt * 2.2));
  }

  private held = 0;
  private holdTime(dt: number) {
    return (this.held += dt);
  }
}
