import { Painter, ramp, mix, hex, smooth, clamp, spline } from './painter.js';
import { FISH, eye, fin, fishFrame, gill, layers, scales } from './fish.js';

/*
 * The rest of the lake's fish. Each is a short recipe: size, profile of back and
 * belly, colours from back to belly, fins (given as [u, height] along the body,
 * in body lengths), a face, and whatever is wrong with it.
 */
function make(o) {
  const { W, H, seed } = o, p = new Painter(W, H, seed), f = fishFrame(W, H, o.pad, o.top, o.bot, o.cy ?? H / 2), L = f.L, s = o.brush ?? W / 900;
  const col = (stops) => typeof stops === 'function' ? stops : (t, k) => ramp(stops.map((c, i) => [i / (stops.length - 1), c]), k);
  const fc = col(o.fins ?? ['#5b5a48', '#a39a78']);
  // Tail: spread and fork, in body lengths.
  if (o.tail) { const T = o.tail, x = f.X(0.985), y = (f.yt(0.985) + f.yb(0.985)) / 2, h = (f.yb(0.985) - f.yt(0.985)) / 2, w = T.w * L, u = T.h * L, k = T.fork ?? 0.45; fin(p, [[x, y - h], [x + 4, y], [x, y + h]], [[x + w, y - u], [x + w * 0.72, y - u * 0.55], [x + w * (1 - k), y], [x + w * 0.72, y + u * 0.55], [x + w * 0.98, y + u * (T.low ?? 1)]], col(T.col ?? o.fins ?? ['#5b5a48', '#a39a78']), { rays: T.rays ?? 12, edge: T.edge ? hex(T.edge) : null }); }
  const side = (d, sign) => { const us = d.map((q) => q[0]), n = 4, base = []; for (let i = 0; i < n; i++) base.push(f.at(us[0] + (us.at(-1) - us[0]) * i / (n - 1) * (d.hug ?? 0.92), 0.9 * sign)); fin(p, base, d.map(([u, h]) => [f.X(u) + h * L * (d.lean ?? 0.35), sign < 0 ? f.yt(u) - h * L : f.yb(u) + h * L]), d.col ? col(d.col) : fc, { rays: d.rays ?? 10, edge: d.edge ? hex(d.edge) : null }); };
  for (const d of o.dorsal ?? []) side(d, -1);
  for (const d of o.under ?? []) side(d, 1);
  o.behind?.(p, f, L);
  const skin = col(o.skin);
  p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y), c = skin(0, (v + 1) / 2); return o.mark ? o.mark(u, v, c, p) : c; }, f.flow, layers(s, o.jitter ?? 10), { base: skin(0, 0.5) });
  if (o.scales) scales(p, f, 0.25, 0.9, o.scales, o.scaleTint ?? ((u, v) => (v < 0 ? [215, 205, 160] : [250, 242, 214])), o.scaleA ?? 0.35);
  o.over?.(p, f, L);
  if (o.gill !== 0) gill(p, f, o.gill ?? 0.22, 0.032, hex(o.gillCol ?? '#3a3428'), Math.max(3, L * 0.011));
  if (o.mouth !== 0) { const m = o.mouth ?? [[0.004, 0.22], [0.035, 0.42], [0.07, 0.42]]; p.line(m.map(([u, v]) => f.at(u, v)), Math.max(2.4, L * 0.009), hex(o.lip ?? '#2e2820')); }
  if (o.eye) { const [u, v, r] = o.eye.at, [x, y] = f.at(u, v); eye(p, x, y, r * L, o.eye); }
  if (o.hand !== 0) { const q = o.hand ?? [0.27, 0.32, 0.12]; fin(p, [f.at(q[0], q[1] - 0.12), f.at(q[0] + 0.015, q[1] + 0.14)], [[f.X(q[0] + q[2]), f.at(q[0], q[1])[1] - L * 0.012], [f.X(q[0] + q[2] * 1.05), f.at(q[0], q[1])[1] + L * 0.03], [f.X(q[0] + q[2] * 0.8), f.at(q[0], q[1])[1] + L * 0.055]], fc, { rays: 7 }); }
  o.last?.(p, f, L);
  return p.c;
}

const spots = (p, f, n, fn) => { for (let i = 0; i < n; i++) { const u = 0.24 + p.r() * 0.66, v = -0.85 + p.r() * 1.2, [x, y] = f.at(u, v); fn(x, y, u, v); } };
const dot = (p, x, y, r, c, a = 1) => { p.g.globalAlpha = a; p.g.fillStyle = c; p.g.beginPath(); p.g.ellipse(x, y, r, r * 0.92, 0, 0, 7); p.g.fill(); p.g.globalAlpha = 1; };
const bezier = (a, b, c, d, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = 1 - t; return [0, 1].map((k) => q ** 3 * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t ** 3 * d[k]); });
const oval = (h, b, peak = 0.38) => [[[0, 0.004], [0.06, h * 0.5], [0.18, h * 0.86], [peak, h], [0.62, h * 0.74], [0.88, h * 0.32], [1, h * 0.3]], [[0, 0.012], [0.06, b * 0.52], [0.18, b * 0.86], [peak + 0.03, b], [0.62, b * 0.72], [0.88, b * 0.32], [1, b * 0.3]]];
const eel = (h) => [[[0, h * 0.35], [0.03, h * 0.8], [0.1, h], [0.5, h * 0.92], [0.85, h * 0.6], [1, h * 0.18]], [[0, h * 0.4], [0.03, h * 0.8], [0.1, h], [0.5, h * 0.92], [0.85, h * 0.6], [1, h * 0.18]]];

/** Lays a straight fish along a wave, for eels and the long pale one. */
function wave(src, amp, turns, pad = amp + 6) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height + pad * 2; const g = c.getContext('2d');
  for (let x = 0; x < src.width; x++) { const u = x / src.width; g.drawImage(src, x, 0, 1, src.height, x, pad + Math.sin(u * turns * 6.283 + 0.6) * amp * Math.min(1, u * 2.4 + 0.12), 1, src.height); }
  return c;
}

Object.assign(FISH, {
  penny() {
    const [top, bot] = oval(0.15, 0.14);
    return make({ W: 520, H: 270, seed: 201, pad: [26, 92], top, bot, skin: ['#4d5b60', '#8a9a9c', '#cfd6d0', '#f4f1e4', '#dfe0d4'], fins: ['#8a4a36', '#cf7a50', '#e9b48a'], tail: { w: 0.2, h: 0.2, fork: 0.5 }, dorsal: [[[0.4, 0.1], [0.46, 0.16], [0.6, 0.06]]], under: [[[0.38, 0.09], [0.48, 0.05]], [[0.62, 0.09], [0.72, 0.07], [0.8, 0.03]]], scales: 0.032, scaleTint: () => [240, 246, 240], scaleA: 0.45, eye: { at: [0.115, -0.12, 0.034], iris: '#d8533a', ring: '#f1e2b0' }, brush: 0.5,
      over(p, f, L) { const [x, y] = f.at(0.42, -0.12), r = L * 0.052; p.glow(x, y, r * 1.7, [40, 30, 24], 0.4); p.g.save(); p.g.beginPath(); p.g.arc(x, y, r, 0, 7); p.g.clip(); dot(p, x, y, r * 1.1, '#7c482c'); for (let i = 0; i < 50; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()) * r; p.stroke(x + Math.cos(a) * q, y + Math.sin(a) * q, a + 1.57, r * 0.7, r * 0.22, mix([96, 54, 34], [170, 102, 62], p.r()), 0.8); } p.g.restore(); p.g.strokeStyle = 'rgba(66,36,22,.8)'; p.g.lineWidth = 2; p.g.beginPath(); p.g.arc(x, y, r, 0, 7); p.g.stroke(); p.g.strokeStyle = 'rgba(225,165,110,.75)'; p.g.lineWidth = 2; p.g.beginPath(); p.g.arc(x, y, r * 0.98, 2.4, 5.6); p.g.stroke(); } });
  },
  rudd() {
    const [top, bot] = oval(0.18, 0.17, 0.36);
    return make({ W: 560, H: 330, seed: 202, pad: [28, 100], top, bot, skin: ['#4c5a34', '#8b9646', '#d3bf62', '#f0dfa0', '#efe6c4'], fins: ['#9a2c1c', '#d8452a', '#ef7a4a'], tail: { w: 0.22, h: 0.22, fork: 0.5 }, dorsal: [[[0.5, 0.1], [0.56, 0.17], [0.7, 0.06]]], under: [[[0.36, 0.11], [0.47, 0.06]], [[0.62, 0.1], [0.72, 0.08], [0.82, 0.03]]], scales: 0.036, scaleTint: (u, v) => (v < 0 ? [235, 225, 130] : [255, 246, 206]), scaleA: 0.5, eye: { at: [0.115, -0.1, 0.033], iris: '#d8371f', ring: '#f3cf7a' }, brush: 0.55,
      mark: (u, v, c, p) => (u > 0.25 && v < 0.3 && Math.sin(u * 60 + p.noise(u * 8, v * 2) * 5) > 0.72 ? mix(c, hex('#3f5230'), 0.45) : c) });
  },
  stickle() {
    const top = [[0, 0.01], [0.08, 0.06], [0.25, 0.115], [0.45, 0.12], [0.7, 0.06], [0.88, 0.02], [1, 0.022]], bot = [[0, 0.014], [0.08, 0.055], [0.25, 0.1], [0.45, 0.095], [0.7, 0.045], [0.88, 0.018], [1, 0.02]];
    return make({ W: 400, H: 200, seed: 203, pad: [22, 60], top, bot, cy: 112, skin: ['#3d5a5e', '#6f8f84', '#c9c492', '#ef9a68', '#e8c9a4'], fins: ['#8a9a80', '#d6d9b8'], tail: { w: 0.17, h: 0.12, fork: 0.15 }, dorsal: [[[0.62, 0.05], [0.7, 0.07], [0.86, 0.02]]], under: [[[0.62, 0.05], [0.7, 0.06], [0.86, 0.02]]], gill: 0.24, eye: { at: [0.13, -0.12, 0.05], iris: '#3fa8b8', ring: '#e8ecd0' }, brush: 0.4, jitter: 8,
      mark: (u, v, c) => (u > 0.28 && u < 0.9 && Math.sin(u * 52) > 0.55 && v < 0.35 ? mix(c, hex('#2f4a50'), 0.5) : c),
      last(p, f, L) { for (const [u, h] of [[0.3, 0.11], [0.42, 0.12], [0.55, 0.09]]) { const b = f.at(u, -0.95), b2 = f.at(u + 0.035, -0.95); p.g.fillStyle = '#e9e2c4'; p.g.strokeStyle = '#4a4a3a'; p.g.lineWidth = 1.5; p.g.beginPath(); p.g.moveTo(...b); p.g.lineTo(b[0] + L * 0.03, b[1] - h * L); p.g.lineTo(...b2); p.g.closePath(); p.g.fill(); p.g.stroke(); } } });
  },
  gudgeon() {
    const top = [[0, 0.02], [0.08, 0.06], [0.22, 0.09], [0.42, 0.092], [0.7, 0.06], [0.9, 0.034], [1, 0.036]], bot = [[0, 0.03], [0.08, 0.052], [0.22, 0.066], [0.42, 0.07], [0.7, 0.045], [0.9, 0.03], [1, 0.034]];
    return make({ W: 480, H: 200, seed: 204, pad: [30, 80], top, bot, cy: 100, skin: ['#5a4c38', '#8d7a52', '#c3ae7c', '#eee2c2', '#e2d6ba'], fins: ['#8c7a54', '#d3c296'], tail: { w: 0.19, h: 0.13, fork: 0.4 }, dorsal: [[[0.4, 0.09], [0.46, 0.12], [0.58, 0.04]]], under: [[[0.4, 0.07], [0.48, 0.04]], [[0.66, 0.06], [0.76, 0.03]]], eye: { at: [0.13, -0.34, 0.036], iris: '#c9a24a', ring: '#efe0b0', look: [0.02, -0.12] }, brush: 0.45,
      over(p, f, L) { spots(p, f, 60, (x, y, u, v) => { if (v < 0.35) dot(p, x, y, L * (0.006 + p.r() * 0.008), '#4a3a28', 0.55); }); for (let i = 0; i < 7; i++) { const [x, y] = f.at(0.27 + i * 0.1, -0.05); p.g.fillStyle = 'rgba(70,74,66,.55)'; p.g.beginPath(); p.g.ellipse(x, y, L * 0.026, L * 0.013, 0, 0, 7); p.g.fill(); } },
      last(p, f, L) { const a = f.at(0.045, 0.6); p.line(bezier(a, [a[0] - 4, a[1] + 14], [a[0] - 12, a[1] + 26], [a[0] + 4, a[1] + 38]), 4, hex('#7a6848'), { taper: 0.2 }); p.line([f.at(0.09, -0.92), f.at(0.13, -1.12), f.at(0.17, -1)], 3, hex('#4a3d2a')); } });
  },
  ruffe() {
    const top = [[0, 0.01], [0.07, 0.07], [0.2, 0.13], [0.36, 0.145], [0.62, 0.095], [0.88, 0.036], [1, 0.038]], bot = [[0, 0.02], [0.07, 0.07], [0.2, 0.1], [0.36, 0.1], [0.62, 0.066], [0.88, 0.032], [1, 0.035]];
    return make({ W: 500, H: 290, seed: 205, pad: [26, 82], top, bot, cy: 170, skin: ['#4a4a34', '#77754c', '#b0a36c', '#e4d9ae', '#d8cda8'], fins: ['#6b6644', '#b5aa78', '#d9cf9e'], tail: { w: 0.19, h: 0.14, fork: 0.22 }, dorsal: [Object.assign([[0.24, 0.1], [0.32, 0.19], [0.42, 0.2], [0.52, 0.13], [0.6, 0.12], [0.7, 0.13], [0.8, 0.05]], { rays: 16, edge: '#3c3a28' })], under: [[[0.36, 0.1], [0.46, 0.05]], [[0.62, 0.08], [0.74, 0.04]]], scales: 0.034, eye: { at: [0.135, -0.24, 0.046], iris: '#8f6fa8', ring: '#d9cfa8', look: [0.05, 0.14] }, brush: 0.5, mouth: [[0.004, 0.2], [0.035, 0.34], [0.08, 0.62]],
      over(p, f, L) { spots(p, f, 90, (x, y) => dot(p, x, y, L * (0.005 + p.r() * 0.009), '#37351f', 0.6)); },
      last(p, f, L) { p.line([f.at(0.08, -0.72), f.at(0.13, -0.6), f.at(0.175, -0.62)], 6, hex('#34331f')); } });
  },
  bootlace() {
    const [top, bot] = eel(0.032), lace = make({ W: 900, H: 110, seed: 206, pad: [16, 30], top, bot, skin: ['#4a2f1d', '#7a4d2c', '#b27a45', '#e0b983'], fins: ['#5a3a22', '#a0703f'], gill: 0.075, mouth: [[0.002, 0.2], [0.022, 0.34]], hand: [0.085, 0.2, 0.03], brush: 0.55, dorsal: [Object.assign([[0.25, 0.012], [0.6, 0.02], [0.95, 0.014]], { rays: 26 })], under: [Object.assign([[0.4, 0.01], [0.7, 0.018], [0.96, 0.014]], { rays: 22 })], eye: { at: [0.03, -0.25, 0.0085], iris: '#e0b04a', ring: '#f3dfa0' }, over(p, f) { for (let i = 0; i < 60; i++) { const [x, y] = f.at(0.1 + p.r() * 0.85, -0.5 + p.r() * 0.3); p.stroke(x, y, 0, 40, 4, [240, 200, 140], 0.3); } } });
    return wave(lace, 46, 1.7);
  },
  loaf() {
    const [top, bot] = oval(0.165, 0.175, 0.4);
    return make({ W: 760, H: 420, seed: 207, pad: [36, 122], top, bot, cy: 205, skin: ['#5a3c1e', '#9a6a2e', '#d69c46', '#f0cf86', '#f7e6bd'], fins: ['#7a3f24', '#c0693a', '#dd9a62'], tail: { w: 0.19, h: 0.18, fork: 0.35 }, dorsal: [[[0.44, 0.09], [0.52, 0.12], [0.66, 0.05]]], under: [[[0.38, 0.09], [0.48, 0.05]], [[0.64, 0.09], [0.76, 0.04]]], scales: 0.042, scaleTint: (u, v) => (v < 0 ? [255, 210, 130] : [255, 244, 210]), scaleA: 0.5, eye: { at: [0.115, -0.16, 0.026], iris: '#8a5a24', ring: '#f2d99a' }, mouth: [[0.003, 0.05], [0.03, 0.3], [0.075, 0.34], [0.1, 0.22]], brush: 0.85,
      over(p, f) { for (const u of [0.36, 0.48, 0.6]) { const a = f.at(u - 0.03, -0.86), b = f.at(u + 0.045, -0.42); p.line([a, [(a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2], b], 11, hex('#f6dca0'), { alpha: 0.75, taper: 0.5 }); } } });
  },
  parson() {
    const [top, bot] = oval(0.165, 0.165, 0.42);
    return make({ W: 760, H: 430, seed: 208, pad: [36, 126], top, bot, skin: ['#1e2f22', '#34502f', '#5f7a3c', '#a59b52', '#cdbb7a'], fins: ['#1f2c22', '#3d5038', '#6a7a52'], tail: { w: 0.2, h: 0.17, fork: 0.12 }, dorsal: [[[0.42, 0.1], [0.5, 0.15], [0.6, 0.12], [0.68, 0.06]]], under: [[[0.36, 0.12], [0.44, 0.13], [0.5, 0.06]], [[0.64, 0.1], [0.72, 0.09], [0.78, 0.04]]], scales: 0.02, scaleTint: () => [150, 170, 90], scaleA: 0.3, eye: { at: [0.13, -0.2, 0.019], iris: '#d8431f', ring: '#f0a050' }, brush: 0.85, mouth: [[0.002, 0.25], [0.03, 0.5], [0.06, 0.44]],
      over(p, f, L) { for (let i = 0; i < 70; i++) { const v = -0.5 + p.r() * 1.3, [x, y] = f.at(0.232 + 0.02 * Math.cos(v * 1.4), v); if (v > 0.1) p.stroke(x, y, 1.4, L * 0.05, L * 0.016, [232, 226, 200], 0.55); } } });
  },
  trout() {
    const top = [[0, 0.01], [0.06, 0.05], [0.18, 0.095], [0.36, 0.118], [0.62, 0.09], [0.88, 0.042], [1, 0.05]], bot = [[0, 0.016], [0.06, 0.05], [0.18, 0.085], [0.38, 0.105], [0.62, 0.08], [0.88, 0.04], [1, 0.048]];
    return make({ W: 780, H: 320, seed: 209, pad: [36, 104], top, bot, cy: 162, skin: ['#4a3f22', '#86702f', '#c79a45', '#ecd08c', '#f6ecd0'], fins: ['#8a6a34', '#cf9f58', '#e6c288'], tail: { w: 0.15, h: 0.15, fork: 0.16 }, dorsal: [[[0.4, 0.1], [0.47, 0.12], [0.58, 0.05]], [[0.78, 0.03], [0.83, 0.05], [0.86, 0.02]]], under: [[[0.46, 0.07], [0.55, 0.03]], [[0.68, 0.08], [0.76, 0.03]]], scales: 0.016, scaleA: 0.18, eye: { at: [0.105, -0.16, 0.024], iris: '#caa040', ring: '#f0e0a8' }, brush: 0.8, mouth: [[0.004, 0.25], [0.05, 0.45], [0.105, 0.5]],
      over(p, f, L) { const put = []; spots(p, f, 220, (x, y, u, v) => { if (v > 0.25 || put.some(([a, b]) => Math.hypot(a - x, b - y) < L * 0.05)) return; put.push([x, y]); const r = L * (0.009 + p.r() * 0.006), red = v > -0.25 && p.r() < 0.5; dot(p, x, y, r * 1.9, '#f3e2b0', 0.65); dot(p, x, y, r, red ? '#c23a24' : '#2c2418', 0.95); }); } });
  },
  carp() {
    const top = [[0, 0.006], [0.05, 0.05], [0.16, 0.13], [0.32, 0.19], [0.5, 0.17], [0.74, 0.1], [0.92, 0.046], [1, 0.05]], bot = [[0, 0.024], [0.06, 0.07], [0.18, 0.12], [0.38, 0.145], [0.56, 0.13], [0.76, 0.08], [0.92, 0.042], [1, 0.046]];
    return make({ W: 940, H: 520, seed: 210, pad: [44, 150], top, bot, cy: 280, skin: ['#33301e', '#5f5530', '#94803f', '#c9ab62', '#e6d5a4'], fins: ['#4a3b26', '#8a6438', '#b98d58'], tail: { w: 0.18, h: 0.19, fork: 0.42 }, dorsal: [Object.assign([[0.32, 0.1], [0.38, 0.13], [0.5, 0.07], [0.66, 0.05], [0.76, 0.03]], { rays: 20, edge: '#2c2416' })], under: [[[0.36, 0.09], [0.45, 0.04]], [[0.7, 0.09], [0.78, 0.04]]], eye: { at: [0.115, -0.08, 0.02], iris: '#c08a34', ring: '#ead59a' }, brush: 0.95, mouth: [[0.002, 0.3], [0.03, 0.62], [0.055, 0.6]],
      over(p, f, L) {
        // Scales like tiles, a couple gone.
        let row = 0; for (let v = -0.8; v < 0.75; v += 0.2, row++) for (let u = 0.27 + (row % 2) * 0.022; u < 0.88; u += 0.044) { if ((row === 2 && u > 0.5 && u < 0.54) || (row === 5 && u > 0.38 && u < 0.42)) continue; const [x, y] = f.at(u, v), h = (f.yb(u) - f.yt(u)) * 0.075; p.g.strokeStyle = `rgba(48,38,20,${0.5 + p.r() * 0.3})`; p.g.lineWidth = L * 0.0045; p.g.beginPath(); p.g.arc(x - h * 0.4, y, h * 1.15, -1.1, 1.1); p.g.stroke(); p.stroke(x, y - h * 0.2, 0.1, h * 1.3, h * 0.7, v < 0 ? [196, 168, 96] : [246, 226, 172], 0.4); }
      },
      last(p, f, L) { for (const [u, d] of [[0.04, 26], [0.065, 40]]) { const a = f.at(u, 0.66); p.line(bezier(a, [a[0] - 10, a[1] + d * 0.5], [a[0] - 6, a[1] + d], [a[0] + 12, a[1] + d]), 6, hex('#8a6a3a'), { taper: 0.25 }); } } });
  },

  // ---- One small thing is off.
  gutter() {
    const top = [[0, 0.01], [0.06, 0.052], [0.18, 0.1], [0.34, 0.105], [0.4, 0.112], [0.62, 0.085], [0.88, 0.042], [1, 0.048]], bot = [[0, 0.018], [0.06, 0.055], [0.18, 0.09], [0.38, 0.105], [0.62, 0.08], [0.88, 0.04], [1, 0.046]];
    return make({ W: 820, H: 350, seed: 211, pad: [38, 112], top, bot, cy: 172, skin: ['#2c343c', '#4f5d66', '#7f8f94', '#b9c6c4', '#e0e6de'], fins: ['#3c474e', '#7c8c90', '#c3d0cc'], tail: { w: 0.17, h: 0.17, fork: 0.3 }, dorsal: [[[0.42, 0.09], [0.5, 0.12], [0.62, 0.05]], [[0.78, 0.03], [0.83, 0.05], [0.87, 0.02]]], under: [[[0.46, 0.08], [0.55, 0.03]], [[0.68, 0.08], [0.76, 0.03]]], scales: 0.02, scaleTint: () => [206, 222, 222], scaleA: 0.26, eye: { at: [0.11, -0.16, 0.024], iris: '#8fb4bc', ring: '#dfe8e0' }, brush: 0.85, mouth: [[0.004, 0.1], [0.045, 0.42], [0.1, 0.5]],
      over(p, f, L) {
        const g = []; for (let i = 0; i <= 20; i++) g.push(f.at(0.2 + i * 0.036, -0.72)); p.line(g, L * 0.03, hex('#1c242b'), { taper: 0.8 }); p.line(g.map(([x, y]) => [x, y - L * 0.009]), L * 0.008, [214, 230, 232], { taper: 0.8, alpha: 0.8 });
        for (let i = 0; i < 26; i++) { const u = 0.24 + p.r() * 0.68, a = f.at(u, -0.6), n = 6 + p.r() * 10, pts = []; for (let k = 0; k <= n; k++) pts.push([a[0] + Math.sin(k * 0.8 + i) * 2, a[1] + k * L * 0.013]); p.line(pts, L * 0.006, [226, 240, 242], { taper: 0.5, alpha: 0.7, core: false }); dot(p, pts.at(-1)[0], pts.at(-1)[1] + 3, L * 0.006, '#eef6f4', 0.9); }
      },
      last(p, f, L) { for (let i = 0; i < 9; i++) { const u = 0.3 + p.r() * 0.55, x = f.X(u), y = f.yb(u) + L * (0.02 + p.r() * 0.05); p.g.fillStyle = 'rgba(214,232,234,.85)'; p.g.beginPath(); p.g.ellipse(x, y, 2.6, 5, 0, 0, 7); p.g.fill(); } } });
  },
  breath() {
    const [top, bot] = oval(0.085, 0.09, 0.36), src = make({ W: 560, H: 200, seed: 212, pad: [26, 90], top, bot, skin: ['#a9bbbb', '#c8d6d2', '#e4ebe4', '#f4f6ee', '#e6ece4'], fins: ['#c4d2cc', '#eef2ea'], tail: { w: 0.19, h: 0.13, fork: 0.5 }, dorsal: [[[0.46, 0.08], [0.52, 0.1], [0.62, 0.03]]], under: [[[0.46, 0.06], [0.54, 0.03]], [[0.68, 0.05], [0.78, 0.02]]], gillCol: '#93a6a4', lip: '#8a9c9a', eye: { at: [0.115, -0.1, 0.034], iris: '#7d9496', ring: '#f2f5ea' }, brush: 0.45, jitter: 6 });
    // Mostly not there: only the spine, the eye and the outline hold still.
    const p = new Painter(560, 200, 213); p.g.globalAlpha = 0.5; p.g.drawImage(src, 0, 0); p.g.globalAlpha = 1;
    const f = fishFrame(560, 200, [26, 90], top, bot, 100); p.g.save(); p.g.strokeStyle = 'rgba(236,244,238,.85)'; p.g.lineWidth = 2.2; p.g.stroke(f.body); p.g.restore();
    const sp = []; for (let i = 0; i <= 22; i++) sp.push(f.at(0.2 + i * 0.035, -0.05)); p.line(sp, 3.4, [246, 250, 244], { taper: 0.6, alpha: 0.9 }); for (let i = 1; i < 21; i++) for (const d of [-1, 1]) { const a = sp[i], b = f.at(0.225 + i * 0.035, d * 0.62); p.line([a, b], 1.8, [240, 246, 240], { taper: 0.4, alpha: 0.6 }); }
    const [ex, ey] = f.at(0.115, -0.1); eye(p, ex, ey, f.L * 0.034, { iris: '#7d9496', ring: '#f2f5ea' });
    return p.c;
  },
  moonplate() {
    const top = [[0, 0.02], [0.05, 0.12], [0.18, 0.29], [0.42, 0.39], [0.68, 0.3], [0.88, 0.1], [1, 0.05]], bot = [[0, 0.03], [0.05, 0.13], [0.18, 0.29], [0.42, 0.38], [0.68, 0.29], [0.88, 0.1], [1, 0.05]];
    return make({ W: 660, H: 620, seed: 214, pad: [46, 110], top, bot, skin: ['#b9bfae', '#dcdfc9', '#f4f3dd', '#fbf9e8', '#d6d8c2'], fins: ['#a8b0a0', '#e2e5d0'], tail: { w: 0.19, h: 0.13, fork: 0.12 }, dorsal: [Object.assign([[0.3, 0.07], [0.5, 0.09], [0.72, 0.08], [0.88, 0.05]], { rays: 22 })], under: [Object.assign([[0.3, 0.07], [0.5, 0.09], [0.72, 0.08], [0.88, 0.05]], { rays: 22 })], gill: 0.2, gillCol: '#8f9684', eye: { at: [0.13, -0.1, 0.03], iris: '#2b3436', ring: '#f6f4dc' }, brush: 0.75, jitter: 7, hand: [0.25, 0.12, 0.1], lip: '#7c8272',
      over(p, f, L) { for (const [u, v, r] of [[0.5, -0.38, 0.12], [0.62, 0.02, 0.09], [0.42, 0.3, 0.1], [0.72, 0.34, 0.055], [0.37, -0.14, 0.045]]) { const [x, y] = f.at(u, v); for (let i = 0; i < 70; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()) * r * L; p.stroke(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, p.r() * 3, r * L * 0.55, r * L * 0.24, mix([160, 170, 156], [198, 204, 186], p.r()), 0.5); } } } });
  },
  latch() {
    const [top, bot] = eel(0.036), src = make({ W: 1160, H: 150, seed: 215, pad: [22, 44], top, bot, skin: ['#1f2526', '#3a4442', '#6a7068', '#a89f86'], fins: ['#2c3433', '#5f655c'], gill: 0.08, mouth: [[0.001, 0.25], [0.03, 0.42], [0.045, 0.36]], hand: [0.095, 0.25, 0.03], brush: 0.75, dorsal: [Object.assign([[0.2, 0.012], [0.6, 0.02], [0.97, 0.012]], { rays: 34 })], under: [Object.assign([[0.35, 0.01], [0.7, 0.018], [0.97, 0.012]], { rays: 30 })], eye: { at: [0.034, -0.3, 0.0085], iris: '#d8b85a', ring: '#efe0a6' },
      over(p, f, L) { for (let i = 0; i < 9; i++) { const u = 0.14 + i * 0.092, a = f.at(u, -0.96), b = f.at(u, 0.96), w = L * 0.013; p.line(Array.from({ length: 9 }, (_, k) => f.at(u, -0.9 + k * 0.225)), w * 0.6, hex('#0f1314'), { taper: 1 }); for (const s of [-1, 1]) { const y = (a[1] + b[1]) / 2; p.g.fillStyle = '#b78a44'; p.g.fillRect(a[0] + (s < 0 ? -w * 1.9 : w * 0.5), y - w * 1.1, w * 1.4, w * 2.2); p.g.fillStyle = '#54401e'; for (const q of [-0.5, 0.5]) { p.g.beginPath(); p.g.arc(a[0] + s * w * 1.15, y + q * w * 1.3, w * 0.22, 0, 7); p.g.fill(); } } p.g.fillStyle = '#e0b868'; p.g.fillRect(a[0] - w * 0.45, (a[1] + b[1]) / 2 - w * 1.4, w * 0.9, w * 2.8); }
        const [kx, ky] = f.at(0.095, 0); p.g.fillStyle = '#0c0f10'; p.g.beginPath(); p.g.arc(kx + 6, ky - 5, 5, 0, 7); p.g.moveTo(kx + 6, ky - 4); p.g.lineTo(kx + 11, ky + 12); p.g.lineTo(kx + 1, ky + 12); p.g.fill(); } });
    return wave(src, 50, 1.15);
  },
  wicker() {
    const [top, bot] = oval(0.16, 0.16, 0.42);
    return make({ W: 780, H: 430, seed: 216, pad: [38, 128], top, bot, skin: ['#6a4a24', '#94703a', '#b8935a', '#d8bb84'], fins: ['#6b6a34', '#a5a052', '#cfc987'], tail: { w: 0.19, h: 0.19, fork: 0.2, rays: 9 }, dorsal: [Object.assign([[0.36, 0.13], [0.46, 0.17], [0.58, 0.1], [0.68, 0.12]], { rays: 7 })], under: [Object.assign([[0.4, 0.12], [0.5, 0.06]], { rays: 5 }), Object.assign([[0.64, 0.1], [0.76, 0.05]], { rays: 5 })], gill: 0, eye: { at: [0.125, -0.12, 0.026], iris: '#2f2a1a', ring: '#c9ab6a', light: 1 }, hand: [0.27, 0.28, 0.1], brush: 0.85,
      over(p, f, L) {
        const rows = 11, cols = 34; for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const u = 0.045 + i * 0.0275, v = -0.9 + (k + 0.5) * (1.8 / rows), [x, y] = f.at(u, v), over = (i + k) % 2, h = (f.yb(u) - f.yt(u)) / rows, w = L * 0.0275; if (h < 3) continue; const c = mix(hex(over ? '#c79c5c' : '#8a6430'), hex('#e6cb92'), p.r() * 0.35 - (Math.abs(v) > 0.7 ? 0.2 : 0)); if (over) { p.g.fillStyle = 'rgba(40,26,12,.65)'; p.g.fillRect(x - w * 0.62, y + h * 0.3, w * 1.24, h * 0.3); p.stroke(x, y, f.flow(x, y), w * 1.7, h * 0.85, c, 1); } else p.stroke(x, y, 1.57, h * 1.5, w * 0.62, c, 1); }
        p.line(Array.from({ length: 24 }, (_, i) => f.at(0.02 + i * 0.0415, -0.98)), L * 0.018, hex('#d9bb7c'), { taper: 0.9 }); p.line(Array.from({ length: 24 }, (_, i) => f.at(0.02 + i * 0.0415, 0.98)), L * 0.018, hex('#7c5a2c'), { taper: 0.9 });
      },
      last(p, f, L) { const a = f.at(0.8, -0.95); p.line(bezier(a, [a[0] + 20, a[1] - 40], [a[0] + 60, a[1] - 50], [a[0] + 66, a[1] - 10]), 7, hex('#d9bb7c'), { taper: 0.5 }); } });
  },
  cousin() {
    const top = [[0, 0.004], [0.06, 0.055], [0.2, 0.095], [0.42, 0.11], [0.7, 0.075], [0.92, 0.034], [1, 0.036]], bot = [[0, 0.012], [0.07, 0.05], [0.22, 0.09], [0.45, 0.1], [0.7, 0.062], [0.92, 0.03], [1, 0.034]];
    // The minnow's own recipe, four times the size, with the minnow's eyes: two of them, on the same side.
    return make({ W: 860, H: 350, seed: 11, pad: [48, 150], top, bot, cy: 172, skin: ['#4c5a45', '#76875f', '#c9c78f', '#f1ecd4', '#dcd9c6'], fins: ['#8a9a80', '#d8d9b4'], tail: { w: 0.19, h: 0.14, fork: 0.42 }, dorsal: [[[0.46, 0.1], [0.52, 0.13], [0.62, 0.05]]], under: [[[0.62, 0.09], [0.7, 0.07], [0.8, 0.03]], [[0.42, 0.08], [0.5, 0.04]]], scales: 0.026, scaleTint: () => [250, 246, 220], scaleA: 0.4, brush: 0.9, eye: { at: [0.1, -0.1, 0.034], iris: '#d9b75c', ring: '#f3e6b2', look: [-0.05, 0] }, mouth: 0, mark: (u, v, c) => (Math.abs(v + 0.06) < 0.13 && u > 0.24 ? mix(c, hex('#2f4a4c'), 0.75) : c),
      last(p, f, L) { const [x, y] = f.at(0.178, -0.16); eye(p, x, y, L * 0.029, { iris: '#d9b75c', ring: '#f3e6b2', look: [-0.2, 0.06] }); const m = Array.from({ length: 9 }, (_, i) => f.at(0.006 + i * 0.016, 0.3 + Math.sin(i / 8 * 3.14) * 0.24)); p.line(m, L * 0.009, hex('#3a3428')); p.line(m.slice(2, 8).map(([a, b]) => [a, b + 4]), L * 0.005, [250, 240, 220], { alpha: 0.6 }); } });
  },

  // ---- And then the ones the papers talk about.
  bellmouth() {
    const top = [[0, 0.115], [0.03, 0.13], [0.1, 0.118], [0.2, 0.13], [0.36, 0.145], [0.6, 0.1], [0.86, 0.045], [1, 0.046]], bot = [[0, 0.125], [0.03, 0.135], [0.1, 0.12], [0.2, 0.125], [0.38, 0.13], [0.6, 0.085], [0.86, 0.04], [1, 0.042]];
    return make({ W: 1260, H: 580, seed: 218, pad: [86, 180], top, bot, skin: ['#232a33', '#3d4650', '#6b6a62', '#a4916a', '#cdb98c'], fins: ['#2c343c', '#5e6460', '#998a66'], tail: { w: 0.16, h: 0.17, fork: 0.22 }, dorsal: [[[0.4, 0.1], [0.5, 0.13], [0.64, 0.05]]], under: [[[0.4, 0.1], [0.5, 0.05]], [[0.64, 0.08], [0.76, 0.04]]], scales: 0.024, scaleTint: () => [190, 178, 134], scaleA: 0.25, gill: 0.25, mouth: 0, eye: { at: [0.175, -0.42, 0.018], iris: '#e0b85a', ring: '#f0dfa0' }, hand: [0.3, 0.4, 0.1], brush: 1.1,
      over(p, f, L) { for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const v = -0.8 + i * 0.133; pts.push(f.at(0.33 + k * 0.075 + 0.02 * Math.cos(v * 1.5), v)); } p.line(pts, L * 0.008, hex('#c8a860'), { taper: 1, alpha: 0.35 }); } },
      last(p, f, L) {
        // The mouth is the rim of a bell, seen a little from the side.
        const [x] = f.at(0, 0), y = (f.yt(0) + f.yb(0)) / 2, ry = L * 0.142, rx = L * 0.048, g = p.g;
        g.fillStyle = '#0b0e10'; g.beginPath(); g.ellipse(x, y, rx * 1.02, ry * 1.02, 0, 0, 7); g.fill();
        for (let i = 0; i < 40; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()); p.stroke(x + Math.cos(a) * q * rx * 0.7, y + Math.sin(a) * q * ry * 0.8, 1.57, ry * 0.3, rx * 0.2, mix([14, 17, 20], [44, 36, 28], p.r()), 0.7); }
        const rim = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.283; rim.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
        p.line(rim, L * 0.026, hex('#a8803c'), { taper: 1, jitter: 40 }); p.line(rim.slice(18, 36).map(([a, b]) => [a - 2, b]), L * 0.009, [250, 226, 160], { taper: 1, alpha: 0.85 });
      } });
  },
  understudy() {
    // A bream, painted as if in a mirror by someone who had only been told about breams.
    const src = FISH.bream(), W = src.width, H = src.height, p = new Painter(W, H, 219), g = p.g;
    const body = new Painter(W, H, 22), f = fishFrame(W, H, [40, 140], [[0, 0.0], [0.05, 0.05], [0.16, 0.15], [0.32, 0.245], [0.5, 0.235], [0.72, 0.135], [0.9, 0.055], [1, 0.058]], [[0, 0.02], [0.06, 0.07], [0.18, 0.15], [0.36, 0.215], [0.54, 0.195], [0.74, 0.11], [0.9, 0.05], [1, 0.054]], 246);
    g.drawImage(src, 0, 0);
    // Colours the wrong way up, a shade too careful.
    p.fill(f.body, (x, y) => { const [, v] = f.uv(x, y); return ramp([[0, '#e8cfa0'], [0.22, '#f3c98a'], [0.45, '#dd8f48'], [0.66, '#a85a2c'], [0.85, '#6b3522'], [1, '#44241c']], (v + 1) / 2); }, f.flow, layers(0.85, 7), { base: hex('#c07a3a') });
    let row = 0; for (let v = -0.82; v < 0.8; v += 0.13, row++) for (let u = 0.27 + (row % 2) * 0.017; u < 0.86; u += 0.034) { const [x, y] = f.at(u, v), h = (f.yb(u) - f.yt(u)) * 0.05; g.strokeStyle = 'rgba(70,32,20,.5)'; g.lineWidth = 2.4; g.beginPath(); g.arc(x + h * 0.4, y, h * 1.2, 2.04, 4.24); g.stroke(); }
    gill(p, f, 0.235, 0.035, [84, 40, 26], 9);
    // The painted eye: flat, no light in it, a pencil line still showing.
    const ex = f.X(0.125), ey = 230; g.fillStyle = '#efdcae'; g.beginPath(); g.ellipse(ex, ey, 25, 23, 0, 0, 7); g.fill(); g.strokeStyle = '#3a2418'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(ex, ey, 11, 11, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,50,44,.7)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex - 40, ey); g.lineTo(ex + 40, ey); g.moveTo(ex, ey - 38); g.lineTo(ex, ey + 38); g.stroke();
    p.line([f.at(0.005, 0.2), f.at(0.03, 0.3), f.at(0.065, 0.05)], 7, [70, 34, 26]);
    const stitch = []; for (let i = 0; i <= 22; i++) stitch.push(f.at(0.26 + i * 0.03, 0.02 + 0.05 * Math.sin(i))); for (let i = 0; i < 22; i += 2) p.line([stitch[i], stitch[i + 1]], 3, hex('#f7e6bd'), { taper: 1, alpha: 0.8 });
    fin(p, [f.at(0.27, 0.22), f.at(0.29, 0.46)], [[f.X(0.46), 268], [f.X(0.48), 300], [f.X(0.42), 326]], (t, k) => ramp([[0, '#7a3c22'], [0.6, '#b9602f'], [1, '#e2a05a']], k), { rays: 9 });
    void body; return p.c;
  },
  casement() {
    const top = [[0, 0.006], [0.05, 0.05], [0.16, 0.115], [0.3, 0.155], [0.68, 0.15], [0.82, 0.08], [0.92, 0.048], [1, 0.05]], bot = [[0, 0.02], [0.06, 0.06], [0.18, 0.11], [0.32, 0.135], [0.68, 0.125], [0.82, 0.07], [0.92, 0.044], [1, 0.046]];
    return make({ W: 1300, H: 600, seed: 220, pad: [56, 190], top, bot, cy: 310, skin: ['#241f26', '#3c3440', '#574a50', '#7d6a62', '#a58f7c'], fins: ['#2a242c', '#574a52', '#8a7568'], tail: { w: 0.16, h: 0.18, fork: 0.28 }, dorsal: [Object.assign([[0.3, 0.07], [0.42, 0.09], [0.56, 0.085], [0.7, 0.05]], { rays: 18, edge: '#17131a' })], under: [[[0.34, 0.08], [0.44, 0.04]], [[0.7, 0.08], [0.8, 0.04]]], scales: 0.026, scaleTint: () => [150, 130, 128], scaleA: 0.25, eye: { at: [0.105, -0.12, 0.017], iris: '#c9a25a', ring: '#e8d6a2' }, brush: 1.1, hand: [0.255, 0.62, 0.08],
      last(p, f, L) {
        const g = p.g; [0.335, 0.435, 0.535, 0.635].forEach((u, i) => {
          const [x, y] = f.at(u, -0.12), w = L * 0.062, h = L * 0.088, on = i !== 2 ? 1 : 0.92; p.glow(x, y, w * 2.1, [255, 206, 118], 0.42);
          g.fillStyle = '#191318'; g.fillRect(x - w * 0.6, y - h * 0.62, w * 1.2, h * 1.24); g.fillStyle = '#ffcf78'; g.fillRect(x - w * 0.5, y - h * 0.52, w, h * 1.04);
          for (let k = 0; k < 46; k++) p.stroke(x + (p.r() - 0.5) * w * 0.86, y + (p.r() - 0.5) * h * 0.9, 1.57, h * 0.36, w * 0.2, mix([255, 196, 96], [255, 240, 188], p.r()), 0.8 * on);
          if (i === 1) { g.fillStyle = 'rgba(70,40,28,.85)'; g.beginPath(); g.ellipse(x + w * 0.05, y + h * 0.1, w * 0.17, h * 0.15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + w * 0.05, y + h * 0.5, w * 0.3, h * 0.27, 0, 0, 7); g.fill(); }
          if (i === 3) { g.fillStyle = 'rgba(150,66,50,.9)'; g.beginPath(); g.moveTo(x - w * 0.5, y - h * 0.5); g.quadraticCurveTo(x - w * 0.02, y, x - w * 0.5, y + h * 0.5); g.fill(); g.beginPath(); g.moveTo(x + w * 0.5, y - h * 0.5); g.quadraticCurveTo(x + w * 0.02, y, x + w * 0.5, y + h * 0.5); g.fill(); }
          g.fillStyle = '#231a1e'; g.fillRect(x - w * 0.035, y - h * 0.55, w * 0.07, h * 1.1); g.fillRect(x - w * 0.52, y - h * 0.1, w * 1.04, h * 0.06);
          g.strokeStyle = '#8f7c70'; g.lineWidth = L * 0.006; g.strokeRect(x - w * 0.55, y - h * 0.57, w * 1.1, h * 1.14); p.line([[x - w * 0.68, y + h * 0.64], [x + w * 0.68, y + h * 0.64]], L * 0.011, hex('#a7927f'), { taper: 1 });
        });
      } });
  },
  postman() {
    const top = [[0, 0.008], [0.05, 0.035], [0.14, 0.066], [0.3, 0.088], [0.5, 0.09], [0.72, 0.068], [0.9, 0.034], [1, 0.036]], bot = [[0, 0.014], [0.05, 0.036], [0.14, 0.062], [0.3, 0.08], [0.52, 0.082], [0.72, 0.058], [0.9, 0.03], [1, 0.034]];
    return make({ W: 1320, H: 440, seed: 221, pad: [48, 170], top, bot, cy: 245, skin: ['#10182c', '#1c2a4a', '#2e4168', '#5f7392', '#b9bfb6'], fins: ['#141d34', '#2c3d62', '#5d6f8c'], tail: { w: 0.15, h: 0.13, fork: 0.5 }, dorsal: [[[0.38, 0.07], [0.45, 0.1], [0.56, 0.04]]], under: [[[0.4, 0.07], [0.48, 0.03]], [[0.68, 0.07], [0.77, 0.03]]], scales: 0.018, scaleTint: () => [120, 146, 190], scaleA: 0.28, gillCol: '#0c1222', eye: { at: [0.095, -0.12, 0.016], iris: '#d9c07a', ring: '#ece0b4' }, brush: 0.95,
      mark: (u, v, c) => (Math.abs(v + 0.16) < 0.1 && u > 0.2 ? mix(c, hex('#c8321f'), 0.95) : c),
      last(p, f, L) {
        const g = p.g, [x, y] = f.at(0.5, 0.34), w = L * 0.115, h = L * 0.052;
        // The letter, and the flap that will not stay shut.
        g.save(); g.translate(x + w * 0.1, y - h * 0.62); g.rotate(-0.14); g.fillStyle = '#efe6cd'; g.fillRect(-w * 0.34, -h * 0.62, w * 0.72, h * 0.9); g.strokeStyle = 'rgba(90,80,70,.8)'; g.lineWidth = 2; g.strokeRect(-w * 0.34, -h * 0.62, w * 0.72, h * 0.9); g.fillStyle = '#b8402c'; g.fillRect(w * 0.2, -h * 0.52, w * 0.12, h * 0.28); g.strokeStyle = 'rgba(60,70,110,.6)'; for (const q of [-0.3, -0.12]) { g.beginPath(); g.moveTo(-w * 0.24, h * q); g.quadraticCurveTo(0, h * (q + 0.07), w * 0.12, h * q); g.stroke(); } g.restore();
        g.fillStyle = '#0a1020'; g.fillRect(x - w * 0.55, y - h * 0.3, w * 1.1, h * 0.3);
        p.fill(new Path2D(`M${x - w * 0.6} ${y - h * 0.12} L${x + w * 0.6} ${y - h * 0.12} L${x + w * 0.56} ${y + h * 0.85} L${x - w * 0.56} ${y + h * 0.85} Z`), (a, b) => ramp([[0, '#3a5080'], [1, '#1a2746']], (b - y) / h), () => 0, [{ len: 46, width: 9, cover: 4, jitter: 9 }], { base: hex('#2a3c62') });
        p.line([[x - w * 0.6, y - h * 0.1], [x + w * 0.6, y - h * 0.1]], L * 0.006, hex('#a9b9cc'), { taper: 1 }); dot(p, x, y + h * 0.62, L * 0.006, '#d9b45c');
      } });
  },
  tenant() {
    // A long-case clock on its back, with someone at home.
    const W = 1700, H = 640, p = new Painter(W, H, 222), g = p.g, cy = 330;
    const tail = (t, k) => ramp([[0, '#5a4c46'], [0.5, '#8d776a'], [1, '#cdb79e']], k);
    fin(p, [[1390, 280], [1400, 330], [1390, 380]], [[1650, 150], [1580, 240], [1560, 330], [1585, 430], [1660, 520]], tail, { rays: 18 });
    p.fill(spline([[1300, 236], [1400, 268], [1420, 330], [1400, 394], [1300, 424]], true), (x, y) => ramp([[0, '#5b4a42'], [0.5, '#a08670'], [1, '#dcc8a8']], (y - 236) / 190), () => 0, [{ len: 60, width: 16, cover: 4, jitter: 9 }], { base: hex('#8d776a') });
    for (const s of [-1, 1]) fin(p, [[720, cy + s * 118], [840, cy + s * 118]], [[800, cy + s * 230], [930, cy + s * 262], [960, cy + s * 180]], tail, { rays: 10 });
    const wood = (x, y) => { const n = p.noise(x * 0.004, y * 0.07); return mix(ramp([[0, '#3a2114'], [0.4, '#6e4223'], [0.75, '#96602f'], [1, '#bd8748']], clamp(n * 1.2 - 0.1)), hex('#2c4038'), 0.5 * smooth(0.62, 0.8, p.noise(x * 0.006 + 9, y * 0.01))); };
    const box = (x0, y0, x1, y1) => { const q = new Path2D(); q.rect(x0, y0, x1 - x0, y1 - y0); p.fill(q, wood, () => 0, [{ len: 150, width: 20, cover: 3.4, jitter: 9, wander: 0.04 }, { len: 90, width: 7, cover: 2, jitter: 16, wander: 0.04 }], { base: hex('#6e4223') }); };
    box(470, cy - 105, 1180, cy + 105); box(1150, cy - 140, 1330, cy + 140);
    // Hood, with a carved top.
    p.fill(spline([[70, cy], [96, cy - 60], [140, cy - 84], [150, cy - 172], [480, cy - 172], [480, cy + 172], [150, cy + 172], [140, cy + 84], [96, cy + 60]], true), wood, () => 0, [{ len: 120, width: 20, cover: 3.6, jitter: 9 }, { len: 70, width: 7, cover: 2, jitter: 16 }], { base: hex('#6e4223') });
    for (const [x, h] of [[160, 176], [470, 176], [500, 112], [1160, 144], [1320, 144]]) { const v = (d) => Array.from({ length: 15 }, (_, k) => [x + d, cy - h + 12 + (k / 14) * (2 * h - 24)]); p.line(v(0), 20, hex('#54301a'), { taper: 1 }); p.line(v(-5), 6, hex('#d2a05c'), { taper: 1, alpha: 0.7 }); }
    // The glass door, water inside, and it, looking out.
    const door = new Path2D(); door.rect(560, cy - 70, 540, 140); p.fill(door, (x, y) => ramp([[0, '#0b1a1e'], [0.6, '#1b3a3c'], [1, '#2c5450']], (y - cy + 70) / 140), () => 0, [{ len: 90, width: 16, cover: 4, jitter: 6 }], { base: hex('#16302f') });
    g.save(); g.clip(door);
    p.fill(spline([[590, cy + 8], [640, cy - 40], [760, cy - 62], [960, cy - 58], [1120, cy - 30], [1120, cy + 40], [960, cy + 62], [760, cy + 60], [640, cy + 44]], true), (x, y) => ramp([[0, '#4c3f3c'], [0.4, '#8b7464'], [0.75, '#cdb394'], [1, '#e6d5b6']], (y - cy + 60) / 122), () => 0, layers(1, 8), { base: hex('#9a8270') });
    for (let i = 0; i < 90; i++) { const x = 760 + p.r() * 340, y = cy - 40 + p.r() * 84; g.strokeStyle = 'rgba(240,222,190,.3)'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 9, -1, 1); g.stroke(); }
    eye(p, 682, cy - 10, 24, { iris: '#b98f4e', ring: '#eadfba', look: [-0.05, 0.1] }); p.line([[592, cy + 14], [620, cy + 26], [650, cy + 25]], 6, hex('#3a2e2a'));
    g.globalAlpha = 0.16; g.fillStyle = '#eaf6ee'; g.beginPath(); g.moveTo(600, cy - 70); g.lineTo(690, cy - 70); g.lineTo(620, cy + 70); g.lineTo(560, cy + 70); g.fill(); g.beginPath(); g.moveTo(900, cy - 70); g.lineTo(930, cy - 70); g.lineTo(860, cy + 70); g.lineTo(830, cy + 70); g.fill(); g.globalAlpha = 1; g.restore();
    g.strokeStyle = '#c99a52'; g.lineWidth = 8; g.strokeRect(556, cy - 74, 548, 148); dot(p, 1092, cy, 8, '#f0d492');
    // The dial. It is running.
    p.glow(318, cy, 190, [255, 230, 170], 0.25); g.fillStyle = '#c99a52'; g.beginPath(); g.arc(318, cy, 136, 0, 7); g.fill(); g.fillStyle = '#efe4c6'; g.beginPath(); g.arc(318, cy, 124, 0, 7); g.fill();
    for (let i = 0; i < 120; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()) * 116; p.stroke(318 + Math.cos(a) * q, cy + Math.sin(a) * q, a, 44, 14, mix([240, 228, 196], [208, 190, 150], p.r()), 0.35); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; p.line([[318 + Math.cos(a) * 96, cy + Math.sin(a) * 96], [318 + Math.cos(a) * 114, cy + Math.sin(a) * 114]], i % 3 ? 6 : 11, hex('#2b2018'), { taper: 1 }); }
    p.line([[318, cy], [318 - 62, cy - 20]], 11, hex('#1d1712'), { taper: 0.4 }); p.line([[318, cy], [318 - 30, cy + 88]], 8, hex('#1d1712'), { taper: 0.4 }); dot(p, 318, cy, 9, '#7a5524');
    // Weed and shells: it has been here a while.
    for (let i = 0; i < 16; i++) { const x = 520 + p.r() * 780, h = 26 + p.r() * 50; p.line(bezier([x, cy + 104], [x + 6, cy + 104 + h * 0.3], [x - 12, cy + 104 + h * 0.7], [x + 8, cy + 104 + h], 8), 9, mix(hex('#2e4a34'), hex('#7c8a4a'), p.r()), { taper: 0.3 }); }
    return p.c;
  },
  choir() {
    const W = 1700, H = 660, p = new Painter(W, H, 223), g = p.g, small = FISH.minnow(), top = [[0, 0.01], [0.06, 0.07], [0.18, 0.13], [0.36, 0.165], [0.58, 0.14], [0.8, 0.07], [0.93, 0.04], [1, 0.04]], bot = [[0, 0.02], [0.06, 0.07], [0.18, 0.12], [0.38, 0.15], [0.6, 0.12], [0.8, 0.06], [0.93, 0.036], [1, 0.04]], f = fishFrame(W, H, [100, 380], top, bot, 330);
    g.save(); g.globalAlpha = 0.5; p.fill(f.body, (x, y) => ramp([[0, '#1b2a30'], [1, '#38505a']], (y - 100) / 440), f.flow, [{ len: 120, width: 26, cover: 2.6, jitter: 6 }], {}); g.restore();
    // Sixty of them, back rows first, all facing the same way.
    const seats = []; for (let r = 0; r < 7; r++) { const v = -0.86 + r * 0.285; for (let i = 0; i < 11; i++) { const u = 0.06 + i * 0.089 + (r % 2) * 0.044; if (u < 0.99 && (f.yb(u) - f.yt(u)) * (1 - Math.abs(v)) > 6) seats.push([u, v]); } }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) seats.push([1.0 + i * 0.026, s * (0.5 + i * 0.62), 0.5 * s]);
    seats.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    seats.forEach(([u, v, rot = 0], i) => { const x = f.X(0) + u * f.L, y = u >= 1 ? 330 + v * 44 : f.at(u, v)[1], w = 196 + p.r() * 24, h = w * small.height / small.width, odd = i === 24; g.save(); g.translate(x, y); g.rotate((u >= 1 ? rot : f.flow(x, y) * 0.8) + (p.r() - 0.5) * 0.08 + (odd ? 0.5 : 0)); g.filter = `brightness(${0.62 + 0.5 * Math.max(0.35, 1 - Math.abs(v)) * (0.8 + p.r() * 0.4)}) saturate(.55) hue-rotate(${20 + p.r() * 30}deg)`; g.drawImage(small, -w / 2, -h / 2, w, h); g.filter = 'none'; if (!odd) { g.fillStyle = '#1a1416'; g.beginPath(); g.ellipse(-w * 0.445, h * 0.06, 6.5, 8.5, 0, 0, 7); g.fill(); } g.restore(); });
    // One eye, made of the way they are standing.
    const [ex, ey] = f.at(0.15, -0.2); for (let i = 0; i < 46; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()) * 34; p.stroke(ex + Math.cos(a) * q, ey + Math.sin(a) * q * 0.8, a + 1.57, 34, 13, mix([12, 18, 24], [28, 40, 48], p.r()), 0.8); } p.glow(ex, ey, 26, [255, 236, 180], 0.95); dot(p, ex, ey, 6, '#fff6da');
    return p.c;
  },
  margaret() {
    const W = 2300, H = 420, top = [[0, 0.012], [0.02, 0.026], [0.07, 0.042], [0.16, 0.05], [0.4, 0.046], [0.7, 0.034], [0.92, 0.018], [1, 0.012]], bot = [[0, 0.014], [0.02, 0.026], [0.07, 0.04], [0.16, 0.046], [0.4, 0.042], [0.7, 0.03], [0.92, 0.016], [1, 0.012]];
    const src = make({ W, H, seed: 224, pad: [60, 240], top, bot, cy: 210, skin: ['#a9b2ae', '#ccd3cb', '#eceee2', '#f8f6ea', '#dedfd2'], fins: ['#b9c2bc', '#e6ebe0'], gill: 0.075, gillCol: '#8b9690', mouth: [[0.001, 0.15], [0.014, 0.36], [0.03, 0.42]], lip: '#7d8480', hand: 0, brush: 1.15, jitter: 7, eye: { at: [0.043, -0.12, 0.0082], iris: '#5f7f88', ring: '#f0f2e6' },
      over(p, f) { for (let i = 0; i < 64; i++) { const u = 0.1 + i * 0.0135, pts = []; for (let k = 0; k <= 6; k++) { const v = -0.72 + k * 0.23; pts.push(f.at(u + 0.004 * Math.cos(v * 1.6), v)); } p.line(pts, 5, hex('#a3aca6'), { taper: 0.5, alpha: 0.5, core: false }); } },
      behind(p, f) { const hair = (u, s, len, i) => { const a = [f.X(u), s < 0 ? f.yt(u) + 6 : f.yb(u) - 6]; p.line(bezier(a, [a[0] + len * 0.3, a[1] + s * len * 0.42], [a[0] + len * 0.75, a[1] + s * len * (0.5 + 0.2 * Math.sin(i))], [a[0] + len * 1.2, a[1] + s * len * (0.24 + 0.3 * Math.sin(i * 1.7))], 16), 9, mix(hex('#c3cdc6'), hex('#f6f7ec'), p.r()), { taper: 0.12, alpha: 0.85 }); }; for (let i = 0; i < 110; i++) hair(0.09 + i * 0.0074, -1, 90 + 80 * Math.sin(i * 0.05 + 0.4) + p.r() * 60, i); for (let i = 0; i < 80; i++) hair(0.16 + i * 0.0098, 1, 70 + p.r() * 80, i); for (let i = 0; i < 26; i++) { const y = 210 + (i - 13) * 1.6; p.line(bezier([f.X(0.985), y], [f.X(1.03), y + (i - 13) * 5], [f.X(1.07), y + (i - 13) * 9], [f.X(1.1), y + (i - 13) * 7 + 20 * Math.sin(i)], 14), 9, mix(hex('#c3cdc6'), hex('#f8f8ee'), p.r()), { taper: 0.12 }); } } });
    return wave(src, 54, 1.1);
  },
  bell() {
    const W = 2000, H = 1060, p = new Painter(W, H, 225), g = p.g, top = [[0, 0.06], [0.03, 0.085], [0.1, 0.095], [0.2, 0.12], [0.34, 0.165], [0.5, 0.19], [0.62, 0.205], [0.7, 0.24], [0.735, 0.262], [0.76, 0.25], [0.8, 0.11], [0.9, 0.055], [1, 0.045]], bot = [[0, 0.06], [0.03, 0.085], [0.1, 0.095], [0.2, 0.12], [0.34, 0.165], [0.5, 0.19], [0.62, 0.205], [0.7, 0.24], [0.735, 0.262], [0.76, 0.25], [0.8, 0.11], [0.9, 0.055], [1, 0.045]], f = fishFrame(W, H, [120, 300], top, bot, 530), L = f.L;
    const fc = (t, k) => ramp([[0, '#2c4038'], [0.5, '#5c7a62'], [1, '#a8b48a']], k), tx = f.X(0.985);
    fin(p, [[tx, 480], [tx + 8, 530], [tx, 580]], [[tx + 230, 290], [tx + 150, 410], [tx + 130, 530], [tx + 152, 650], [tx + 232, 780]], fc, { rays: 18 });
    for (const s of [-1, 1]) fin(p, [f.at(0.3, s * 0.94), f.at(0.4, s * 0.94), f.at(0.48, s * 0.94)], [[f.X(0.38), 530 + s * L * 0.26], [f.X(0.47), 530 + s * L * 0.31], [f.X(0.56), 530 + s * L * 0.29]], fc, { rays: 12 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); let c = u > 0.785 ? ramp([[0, '#1a2824'], [0.5, '#42584a'], [1, '#93997a']], (v + 1) / 2) : ramp([[0, '#241a10'], [0.18, '#5a3f1e'], [0.38, '#c0924a'], [0.5, '#e8c47c'], [0.66, '#8a6430'], [0.86, '#3f2c18'], [1, '#6e5430']], (v + 1) / 2); c = mix(c, hex('#5f8a72'), 0.75 * smooth(0.52, 0.72, p.noise(u * 12, v * 3 + 4))); return u > 0.77 && u < 0.79 ? mix(c, hex('#0d1210'), 0.8) : c; }, (x, y) => f.flow(x, y) * 0.6 + 1.4, layers(1.5, 11), { base: hex('#7a5a2e') });
    g.save(); g.clip(f.body);
    // Mouldings, and the names around the rim.
    const ring = (u, w, c, a = 1) => { const pts = []; for (let i = 0; i <= 26; i++) { const v = -1 + i / 13; pts.push([f.X(u) + 26 * Math.cos(v * 1.5), f.at(u, v)[1]]); } p.line(pts, w, hex(c), { taper: 1, alpha: a, jitter: 24 }); };
    for (const [u, w] of [[0.115, 16], [0.135, 8], [0.58, 9], [0.6, 14], [0.7, 10], [0.745, 26]]) { ring(u, w, '#2e2010', 0.85); ring(u - 0.006, w * 0.55, '#f0d08c', 0.75); }
    g.font = '700 29px Averia, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = 'ALDER · WREN · PYKE · MARGARET · TULL · HOB', x0 = f.X(0.652), wide = 640; [...words].reduce((at, ch) => { const w = g.measureText(ch).width + 2.2, y = 530 - wide / 2 + (at + w / 2) * (wide / 700), v = (y - 530) / 330; for (const [d, c] of [[2, 'rgba(252,226,166,.6)'], [0, 'rgba(26,16,8,.9)']]) { g.save(); g.translate(x0 + 26 * Math.cos(v * 1.5) + d, y + d); g.rotate(1.57 + v * 0.05); g.fillStyle = c; g.fillText(ch, 0, 0); g.restore(); } return at + w; }, (700 - [...words].reduce((n, ch) => n + g.measureText(ch).width + 2.2, 0)) / 2);
    g.restore();
    // Crown loops where it would hang, and an eye that has seen all of this before.
    for (const s of [-0.5, 0.5]) { const y = 530 + s * 120, x = f.X(0.005); p.line(bezier([x + 14, y - 34], [x - 74, y - 40], [x - 74, y + 40], [x + 14, y + 34]), 24, hex('#8a6a34'), { taper: 1, jitter: 30 }); }
    eye(p, f.X(0.185), 482, 30, { iris: '#8fae94', ring: '#e2d6a4', look: [-0.05, 0.06] }); p.line(Array.from({ length: 8 }, (_, i) => f.at(0.02 + i * 0.012, 0.42 + 0.12 * Math.sin(i / 7 * 3.14))), 13, hex('#1b130b'));
    return p.c;
  },
  valley() {
    const W = 2300, H = 860, p = new Painter(W, H, 226), g = p.g, top = [[0, 0.008], [0.04, 0.05], [0.12, 0.096], [0.24, 0.13], [0.42, 0.142], [0.62, 0.115], [0.82, 0.06], [0.94, 0.034], [1, 0.034]], bot = [[0, 0.024], [0.05, 0.062], [0.14, 0.1], [0.28, 0.122], [0.46, 0.12], [0.66, 0.086], [0.84, 0.046], [0.95, 0.03], [1, 0.032]], f = fishFrame(W, H, [70, 330], top, bot, 470), L = f.L;
    const fc = (t, k) => ramp([[0, '#1c2a26'], [0.55, '#3c4f40'], [1, '#76805c']], k), tx = f.X(0.985);
    fin(p, [[tx, 420], [tx + 8, 470], [tx, 520]], [[tx + 270, 230], [tx + 180, 350], [tx + 150, 470], [tx + 180, 590], [tx + 262, 690]], fc, { rays: 20 });
    fin(p, [f.at(0.3, 0.94), f.at(0.4, 0.95)], [[f.X(0.4), 800], [f.X(0.5), 740]], fc, { rays: 10 }); fin(p, [f.at(0.66, 0.92), f.at(0.76, 0.9)], [[f.X(0.72), 700], [f.X(0.82), 640]], fc, { rays: 9 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); return mix(ramp([[0, '#2c3a2a'], [0.45, '#33443a'], [0.62, '#2a3634'], [0.8, '#5f6a5c'], [1, '#a8a88e']], (v + 1) / 2), hex('#141d1e'), 0.4 * smooth(0.52, 0.7, p.noise(u * 20, v * 4))); }, f.flow, layers(1.7, 9), { base: hex('#33443a') });
    g.save(); g.clip(f.body);
    // Fields: a patchwork laid over the shoulders, with hedges between.
    const V = [-1.05, -0.62, -0.26, 0.08], cuts = [0.17, 0.25, 0.33, 0.42, 0.5, 0.59, 0.68, 0.77], tones = ['#6f7f3a', '#a79a4a', '#54703c', '#8b8a42', '#c2ac5c', '#4c6638', '#7c8c48'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < cuts.length - 1; i++) { const sh = (r % 2) * 0.03, a = f.at(cuts[i] + sh, V[r]), b = f.at(cuts[i + 1] + sh, V[r]), c = f.at(cuts[i + 1] + sh + 0.012, V[r + 1]), d = f.at(cuts[i] + sh + 0.012, V[r + 1]), q = new Path2D(); [a, b, c, d].forEach((z, k) => (k ? q.lineTo(...z) : q.moveTo(...z))); q.closePath(); const tone = hex(tones[(i * 3 + r * 2) % 7]), ang = (i % 3 - 1) * 0.35; p.fill(q, (x, y) => mix(tone, hex('#22312a'), 0.35 + 0.25 * r * 0.5 + 0.2 * p.noise(x * 0.01, y * 0.02)), () => ang, [{ len: 60, width: 11, cover: 3, jitter: 12, wander: 0.05 }, { len: 44, width: 4, cover: 1.4, jitter: 20, wander: 0.05 }], { box: [a[0] - 20, Math.min(a[1], b[1]) - 10, b[0] - a[0] + 60, d[1] - a[1] + 40] }); for (const [s, e] of [[a, d], [d, c]]) for (let k = 0; k <= 9; k++) { const t = k / 9; p.stroke(s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t, p.r() * 3, 24, 15, mix(hex('#1c2c1e'), hex('#3f5a34'), p.r()), 0.95); } }
    // The lane.
    const lane = Array.from({ length: 30 }, (_, i) => f.at(0.17 + i * 0.0215, -0.24 + 0.16 * Math.sin(i * 0.42))); p.line(lane, 15, hex('#b8a67c'), { taper: 0.9, jitter: 20 }); p.line(lane, 4, hex('#75684c'), { taper: 1, alpha: 0.6 });
    g.restore();
    // Houses, nine lit windows, one just gone out. Drawn proud of the back so they stand up.
    const house = (u, v, s, lit, tower) => { const [x, y] = f.at(u, v), w = 46 * s, h = 34 * s; g.save(); g.translate(x, y); g.rotate(f.flow(x, y) * 0.8); g.fillStyle = '#4a4540'; g.fillRect(-w / 2, -h, w, h); for (let i = 0; i < 12; i++) p.stroke(-w / 2 + p.r() * w, -p.r() * h, 0, 18, 6, mix([88, 80, 72], [58, 54, 52], p.r()), 0.7); g.fillStyle = '#2b2626'; g.beginPath(); g.moveTo(-w * 0.6, -h); g.lineTo(-w * 0.3, -h * 1.75); g.lineTo(w * 0.3, -h * 1.75); g.lineTo(w * 0.6, -h); g.fill(); g.fillRect(w * 0.16, -h * 2.1, w * 0.13, h * 0.6); if (tower) { g.fillStyle = '#57514a'; g.fillRect(-w * 0.2, -h * 2.6, w * 0.4, h * 1.7); g.fillStyle = '#2b2626'; g.beginPath(); g.moveTo(-w * 0.26, -h * 2.6); g.lineTo(0, -h * 4.2); g.lineTo(w * 0.26, -h * 2.6); g.fill(); } lit.forEach((on, k) => { const wx = (k - (lit.length - 1) / 2) * w * 0.4; if (on) p.glow(wx, -h * 0.5, 26 * s, [255, 200, 104], 0.7); g.fillStyle = on ? '#ffdf92' : '#17161a'; g.fillRect(wx - 5 * s, -h * 0.72, 10 * s, 13 * s); }); g.restore(); };
    house(0.3, -0.98, 1, [1, 1]); house(0.365, -0.99, 0.85, [1]); house(0.43, -1, 1.15, [1, 0]); house(0.495, -0.97, 1, [0], true); house(0.55, -0.98, 0.9, [1, 1]); house(0.61, -0.96, 0.8, [1]); house(0.4, -0.36, 0.9, [1]); house(0.66, -0.4, 0.8, [1]);
    for (const [u, v, s] of [[0.265, -0.98, 1], [0.335, -1, 0.8], [0.465, -1, 0.9], [0.585, -0.98, 1], [0.7, -0.96, 1.1], [0.735, -0.95, 0.8], [0.22, -0.96, 0.9], [0.54, -0.4, 0.7], [0.3, -0.5, 0.7]]) { const [x, y] = f.at(u, v); for (let i = 0; i < 14; i++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()) * 22 * s; p.stroke(x + Math.cos(a) * q, y - 24 * s + Math.sin(a) * q, p.r() * 3, 26 * s, 13 * s, mix(hex('#1f3322'), hex('#56703c'), p.r()), 0.95); } }
    gill(p, f, 0.155, 0.02, [16, 22, 22], 16); const m = Array.from({ length: 10 }, (_, i) => f.at(0.003 + i * 0.0125, 0.24 + 0.2 * Math.sin(i / 9 * 2.2))); p.line(m, 14, hex('#0e1414'), { taper: 0.5 }); p.line(m.map(([x, y]) => [x, y + 15]), 9, hex('#8d917a'), { taper: 0.4, alpha: 0.5 });
    eye(p, f.X(0.082), 440, 25, { iris: '#cbb56e', ring: '#e8e0b8', look: [-0.05, 0.08] });
    fin(p, [f.at(0.19, 0.4), f.at(0.205, 0.8)], [[f.X(0.29), 580], [f.X(0.305), 630], [f.X(0.27), 690]], fc, { rays: 10 });
    return p.c;
  },
});
export { FISH };
