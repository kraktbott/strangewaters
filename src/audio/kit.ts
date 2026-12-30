/** Building blocks for sound. No recordings: everything starts as noise or a sine. */
import { makeRng } from '../rules/rng';

export type Ctx = BaseAudioContext;
const r = makeRng(31337);
export const rand = (a: number, b: number) => a + (b - a) * r();
export const chance = (p: number) => r() < p;
export const pickOne = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)]!;

/** Pink-ish noise that loops without a seam: the tail is crossfaded into the head. */
export function noiseBuffer(ctx: Ctx, seconds: number, colour: 'pink' | 'brown' | 'white', stereo = true): AudioBuffer {
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), fade = Math.floor(sr * 0.5), ch = stereo ? 2 : 1;
  const buf = ctx.createBuffer(ch, n, sr);
  for (let c = 0; c < ch; c++) {
    const raw = new Float32Array(n + fade);
    let a = 0, b = 0, d = 0, br = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = r() * 2 - 1;
      if (colour === 'white') raw[i] = w * 0.5;
      else if (colour === 'pink') {
        a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; d = 0.57 * d + w * 1.0526913;
        raw[i] = (a + b + d + w * 0.1848) * 0.16;
      } else {
        br = (br + 0.02 * w) / 1.02;
        raw[i] = br * 3;
      }
    }
    const out = buf.getChannelData(c);
    for (let i = 0; i < n; i++) out[i] = i < fade ? raw[i]! * Math.sqrt(i / fade) + raw[n + i]! * Math.sqrt(1 - i / fade) : raw[i]!;
  }
  return buf;
}

/** An open-air echo: a little early slap off the far shore, then a long dark tail. */
export function lakeEcho(ctx: Ctx, seconds = 3.2): AudioBuffer {
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), buf = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, open = 0.5 * Math.exp(-t * 1.5) + 0.03;
      low += (r() * 2 - 1 - low) * open;
      d[i] = low * Math.exp(-t * 2.1) * Math.min(1, t / 0.03) * 0.9;
    }
    for (const [at, g] of [[0.19, 0.3], [0.31, 0.2], [0.47, 0.13]] as const) {
      const k = Math.floor((at + c * 0.013) * sr);
      for (let i = 0; i < sr * 0.03; i++) d[k + i]! += (r() * 2 - 1) * g * Math.exp(-i / (sr * 0.007));
    }
  }
  return buf;
}

export interface Voice { out: AudioNode; send?: AudioNode }

/** Plays a short-lived node chain, then lets it go. */
export function envelope(ctx: Ctx, at: number, attack: number, hold: number, release: number, peak: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.setValueAtTime(peak, at + attack + hold);
  g.gain.exponentialRampToValueAtTime(Math.max(1e-4, peak * 0.001), at + attack + hold + release);
  g.gain.linearRampToValueAtTime(0, at + attack + hold + release + 0.02);
  return g;
}

export function pan(ctx: Ctx, p: number): AudioNode {
  if (!ctx.createStereoPanner) return ctx.createGain();
  const n = ctx.createStereoPanner();
  n.pan.value = Math.max(-1, Math.min(1, p));
  return n;
}

/** A bubble: a sine that rises as it nears the surface. The building block of all small water sounds. */
export function bubble(ctx: Ctx, to: AudioNode, at: number, hz: number, len: number, gain: number, rise = 0.6, where = 0) {
  const o = ctx.createOscillator(), g = envelope(ctx, at, 0.002, 0, len, gain), p = pan(ctx, where);
  o.frequency.setValueAtTime(hz, at);
  o.frequency.exponentialRampToValueAtTime(hz * (1 + rise), at + len);
  o.connect(g).connect(p).connect(to);
  o.start(at);
  o.stop(at + len + 0.05);
}

export function burst(ctx: Ctx, to: AudioNode, buf: AudioBuffer, at: number, o: { type?: BiquadFilterType; hz: number; to?: number; q?: number; attack?: number; hold?: number; len: number; gain: number; where?: number }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = envelope(ctx, at, o.attack ?? 0.003, o.hold ?? 0, o.len, o.gain), p = pan(ctx, o.where ?? 0);
  s.buffer = buf;
  s.loop = true;
  f.type = o.type ?? 'bandpass';
  f.Q.value = o.q ?? 0.8;
  f.frequency.setValueAtTime(o.hz, at);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + (o.attack ?? 0.003) + (o.hold ?? 0) + o.len);
  s.connect(f).connect(g).connect(p).connect(to);
  s.start(at, rand(0, buf.duration - 0.1));
  s.stop(at + (o.attack ?? 0.003) + (o.hold ?? 0) + o.len + 0.06);
}

/** Soft plucked note, somewhere between a felt piano and a thumb piano. */
export function note(ctx: Ctx, to: AudioNode, at: number, hz: number, gain: number, len = 3.2, where = 0, bright = 0.35) {
  const p = pan(ctx, where), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(6000, hz * (4 + bright * 8)), at);
  lp.frequency.exponentialRampToValueAtTime(hz * 1.6, at + len * 0.6);
  lp.connect(p).connect(to);
  for (const [mult, amp, decay] of [[1, 1, 1], [2.003, 0.32, 0.6], [3.01, 0.1 * bright * 2, 0.35], [5.42, 0.05 * bright, 0.08]] as const) {
    const o = ctx.createOscillator(), g = envelope(ctx, at, 0.008, 0, len * decay, gain * amp);
    o.frequency.value = hz * mult;
    o.connect(g).connect(lp);
    o.start(at);
    o.stop(at + len * decay + 0.1);
  }
}

/** A bell with real bell partials: hum, prime, a minor third, fifth, nominal. */
export function bell(ctx: Ctx, to: AudioNode, at: number, hz: number, gain: number, len = 7, where = 0) {
  const p = pan(ctx, where);
  p.connect(to);
  for (const [m, a, d] of [[0.5, 0.55, 1], [1, 0.7, 0.8], [1.19, 0.5, 0.6], [1.5, 0.25, 0.45], [2.0, 0.6, 0.4], [2.52, 0.2, 0.25], [3.01, 0.12, 0.15]] as const) {
    for (const det of [-0.6, 0.7]) {
      const o = ctx.createOscillator(), g = envelope(ctx, at, 0.006, 0, len * d, gain * a * 0.5);
      o.frequency.value = hz * m + det * m * 0.5;
      o.connect(g).connect(p);
      o.start(at);
      o.stop(at + len * d + 0.1);
    }
  }
}

export const hz = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12);
