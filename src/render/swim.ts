import type { Fight } from '../rules/fight';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

/** Critically damped spring: glides to a target with no overshoot and no corners. */
export function glide(pos: number, vel: number, to: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt), a = pos - to, b = vel + w * a;
  return [to + (a + b * dt) * e, (vel - w * b * dt) * e];
}

/**
 * How the fish on the line is drawn. The rules move it in straight lines and
 * sudden turns; this follows them the way a body with weight would.
 */
export class Swim {
  /** Screen widths from centre, and metres out. */
  x = 0;
  dist = 8;
  /** How far through its swimming stroke the body is. Only moves forward, and never jumps. */
  stroke = 0;
  effort = 0;
  heading = 0.6;
  private vx = 0;
  private vd = 0;
  private pace = 3;
  private turning = 0;
  private swing = 0;
  private vs = 0;
  private base = 0;
  private on = false;

  update(dt: number, f: Fight | null, dist: number) {
    if (f) {
      if (!this.on) Object.assign(this, { base: f.x, vx: 0, dist, vd: 0, on: true });
      [this.base, this.vx] = glide(this.base, this.vx, f.x, 4.5, dt);
      [this.dist, this.vd] = glide(this.dist, this.vd, dist, 7, dt);
      // Turns along an arc, never faster than about 130 degrees a second.
      const to = Math.atan2(0.4 - ease((this.effort - 0.3) / 0.4), clamp(this.vx * 9, -1, 1));
      const turn = Math.atan2(Math.sin(to - this.heading), Math.cos(to - this.heading));
      this.turning += (clamp(turn * 3.2, -2.3, 2.3) - this.turning) * Math.min(1, dt * 6);
      this.heading += this.turning * dt;
    } else this.on = false;
    this.effort += ((f ? clamp(f.pull) : 0) - this.effort) * Math.min(1, dt * 3.2);
    this.pace += ((f ? 4 + this.effort * 7.5 : 3) - this.pace) * Math.min(1, dt * 3);
    this.stroke += this.pace * dt;
    // Head-shaking is a slow, wide swing of the whole fish, not a shiver.
    const swing = !f ? 0 : f.move.kind === 'shake' ? 0.02 : f.hard ? 0.008 : 0.004;
    [this.swing, this.vs] = glide(this.swing, this.vs, swing, 5, dt);
    this.x = this.base + Math.sin(this.stroke * 0.8) * this.swing;
  }

  get active() { return this.on; }
}
