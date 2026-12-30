import type { GameEvent, Session } from '../game/session';
import type { Sky } from '../render/light';
import { Ambience, moodFrom } from './ambience';
import { Effects } from './effects';
import { lakeEcho, type Ctx } from './kit';
import { MIX } from './mix';

export interface Rig { ambience: Ambience; effects: Effects; master: GainNode }

/** Wires the whole mix onto any audio context, live or offline. */
export function buildRig(ctx: Ctx): Rig {
  const master = ctx.createGain(), soft = ctx.createDynamicsCompressor(), dry = ctx.createGain(), wet = ctx.createGain(), echo = ctx.createConvolver(), back = ctx.createGain();
  echo.normalize = true;
  echo.buffer = lakeEcho(ctx);
  back.gain.value = MIX.echo * 2.4;
  wet.connect(echo).connect(back).connect(master);
  dry.connect(master);
  // Catches stacked splashes before they can clip.
  soft.threshold.value = -12; soft.knee.value = 10; soft.ratio.value = 6; soft.attack.value = 0.003; soft.release.value = 0.2;
  master.connect(soft).connect(ctx.destination);
  return { ambience: new Ambience(ctx, dry, wet), effects: new Effects(ctx, dry, wet), master };
}

const AHEAD = 0.18;

/** Sound for the running game. Silent until the first touch, as browsers require. */
export type Cue = 'paper' | 'oar' | 'tap' | 'found' | 'coins' | 'splash';
export class Sound {
  private ctx: AudioContext | null = null;
  private rig: Rig | null = null;

  constructor(public muted: boolean) {}

  /** Must be called from inside a touch. */
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
        this.rig = buildRig(this.ctx);
        this.rig.master.gain.value = 0;
        this.setMuted(this.muted);
      } catch {
        this.ctx = null;
        this.rig = null;
        return;
      }
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
  }
  sleep() {
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => undefined);
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && this.rig) this.rig.master.gain.setTargetAtTime(m ? 0 : MIX.master, this.ctx.currentTime, m ? 0.05 : 0.8);
  }

  on(e: GameEvent, s: Session) {
    if (!this.ctx || !this.rig || this.ctx.state !== 'running' || this.muted) return;
    react(this.rig.effects, e, s, this.ctx.currentTime + 0.005);
  }

  private live() { return this.ctx && this.rig && this.ctx.state === 'running' && !this.muted ? this.rig.effects : null; }
  ui(name: Cue) {
    const fx = this.live(), at = (this.ctx?.currentTime ?? 0) + 0.005;
    if (!fx) return;
    if (name === 'paper') fx.paper(at); else if (name === 'oar') fx.oar(at); else if (name === 'tap') fx.tick(at, 0, 0.25); else if (name === 'coins') fx.coins(at); else if (name === 'splash') fx.sink(at); else fx.found(at);
  }
  thunder(delay: number, power: number) { this.live()?.thunder(this.ctx!.currentTime + delay, power); }

  update(_dt: number, s: Session, L: Sky) {
    if (!this.ctx || !this.rig || this.ctx.state !== 'running' || this.muted) return;
    drive(this.rig, this.ctx.currentTime, AHEAD, s, L, danger(s));
  }
}

export const danger = (s: Session) => (s.phase === 'fight' && s.hooked ? (s.hooked.species.size === 'large' ? 1 : s.hooked.species.size === 'medium' ? 0.45 : 0) : 0);

export function drive(rig: Rig, now: number, ahead: number, s: Session, L: Sky, d: number) {
  rig.ambience.update(now, ahead, moodFrom(L, s.phase === 'finale' || s.phase === 'rope' ? 1 : s.quiet, d, s.world.save.spot, s.world.save.rung !== null, s.world.save.own.extra.includes('wireless') && s.world.save.spot === 'dock' && !s.world.save.shore));
  rig.effects.fight(now, ahead, s.phase === 'fight' ? s.fight : null, s.holding, s.hooked?.species.size ?? null);
}

export function react(fx: Effects, e: GameEvent, s: Session, at: number) {
  const x = s.x * 1.6;
  switch (e.type) {
    case 'cast': fx.cast(at, e.power); break;
    case 'plop': fx.plop(at, x); break;
    case 'twitch': fx.tick(at, x, 0.1); break;
    case 'nibble': if (e.species.nibble !== 'lean') fx.tick(at, x, e.strength); break;
    case 'spook': fx.tick(at, x, 0.4); break;
    case 'bite': fx.bite(at, x, e.species); break;
    case 'hook': fx.hook(at, e.species); break;
    case 'tell': fx.tell(at); break;
    case 'snatched': fx.fray(at); break;
    case 'move': if (e.kind === 'run' || e.kind === 'dive' || e.kind === 'haul' || e.kind === 'shake') fx.surge(at, e.kind === 'haul' ? 1 : e.kind === 'dive' ? 0.3 : 0.5); break;
    case 'lost': fx.lost(at, e.how); break;
    case 'landing': fx.landing(at, e.species); break;
    case 'reveal': fx.reveal(at, e.fish.species); break;
    case 'rope': fx.tick(at, x, 0.5); break;
    case 'toll': fx.toll(at); break;
    case 'finale': fx.last(at); break;
    case 'letgo': fx.letgo(at, e.species); break;
  }
}
