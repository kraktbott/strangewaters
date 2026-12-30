import { TUNING } from '../config/tuning';
import { castPower } from '../rules/cast';
import type { Session } from './session';

/** One thumb. Turns touches into casts, taps and holds. */
export class Input {
  /** Finger down while ready to cast. */
  aiming = false;
  /** How far back the rod is loaded, 0..1. */
  load = 0;
  aimX = 0;
  touched = false;
  /** Set when a touch was too small to be a cast, so the hint can answer. */
  weakAt = -99;
  /** Sees a touch first. Returning true keeps it from the rod. */
  gate: () => boolean = () => false;
  /** A touch too small to be a cast, in case something was under it. */
  tapped: (x: number, y: number) => boolean = () => false;
  private id: number | null = null;
  private x0 = 0;
  private y0 = 0;
  private low = 0;
  private trail: { t: number; x: number; y: number }[] = [];

  constructor(private el: HTMLElement, private session: () => Session, private onTouch: () => void) {
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(n, this.up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // Safari still scrolls and zooms unless touches are refused outright.
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    addEventListener('blur', () => this.cancel());
    addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || e.repeat) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      e.preventDefault();
      onTouch();
      if (this.gate()) return;
      const s = session();
      if (s.phase === 'ready') s.cast(0.6, 0);
      else s.press();
    });
    addEventListener('keyup', (e) => e.code === 'Space' && session().release());
  }

  /** A flick that began on a button is still a flick. */
  adopt(first: PointerEvent, now: PointerEvent) {
    if (this.id !== null || this.session().phase !== 'ready' || this.gate()) return;
    this.down(first);
    this.move(now);
  }

  private cancel() {
    this.id = null;
    this.aiming = false;
    this.session().release();
  }

  private down = (e: PointerEvent) => {
    if (this.id !== null) return;
    this.onTouch();
    this.touched = true;
    if (this.gate()) return;
    this.id = e.pointerId;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ }
    this.x0 = e.clientX;
    this.y0 = this.low = e.clientY;
    this.trail = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }];
    const s = this.session();
    if (s.phase === 'ready') {
      this.aiming = true;
      this.load = 0;
    } else s.press();
  };

  private move = (e: PointerEvent) => {
    if (e.pointerId !== this.id) return;
    const h = this.el.clientHeight, w = this.el.clientWidth;
    for (const c of e.getCoalescedEvents?.() ?? [e]) this.trail.push({ t: c.timeStamp, x: c.clientX, y: c.clientY });
    if (this.trail.length > 40) this.trail.splice(0, this.trail.length - 40);
    this.low = Math.max(this.low, e.clientY);
    this.aimX = ((e.clientX - this.x0) / w) * 0.9;
    this.load = Math.min(1, Math.max(0, (e.clientY - this.y0) / (h * 0.2)));
  };

  private up = (e: PointerEvent) => {
    if (e.pointerId !== this.id) return;
    this.id = null;
    // Android fires vertical swipes as cancels near the screen edge; treat them as releases.
    const s = this.session();
    if (!this.aiming) {
      s.release();
      // A swipe, either way, brings the line back in.
      if (e.type === 'pointerup' && Math.abs(e.clientY - this.y0) > this.el.clientHeight * 0.07) s.recall();
      return;
    }
    this.aiming = false;
    if (s.phase !== 'ready') return;
    const h = this.el.clientHeight, end = this.trail[this.trail.length - 1]!;
    const y = e.type === 'pointerup' ? e.clientY : end.y, x = e.type === 'pointerup' ? e.clientX : end.x;
    const travel = (this.low - y) / h;
    // Speed over the last tenth of a second of movement.
    const from = this.trail.find((p) => end.t - p.t < 110) ?? this.trail[0]!;
    const dt = Math.max(8, end.t - from.t) / 1000;
    const speed = Math.max(0, (from.y - end.y) / h / dt);
    const dx = x - this.x0;
    if (travel < TUNING.cast.minTravel) {
      if (!this.tapped(x, y)) this.weakAt = performance.now() / 1000;
      return;
    }
    const aim = (dx / Math.max(1, Math.abs(y - this.y0))) * 0.55;
    s.cast(castPower(travel, speed), aim);
  };
}
