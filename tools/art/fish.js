import { Painter, spline, curve, ramp, mix, hex, smooth, clamp } from './painter.js';

// Every fish faces left. A fish is a pair of profile curves (back and belly,
// as fractions of its length) plus colour, fins and a face.
export function fishFrame(W, H, pad, top, bot, cy) {
  const L = W - pad[0] - pad[1], x0 = pad[0];
  const T = curve(top), B = curve(bot);
  const X = (u) => x0 + u * L, yt = (u) => cy - T(u) * L, yb = (u) => cy + B(u) * L;
  const pts = [];
  for (let i = 0; i <= 26; i++) pts.push([X(i / 26), yt(i / 26)]);
  for (let i = 26; i >= 0; i--) pts.push([X(i / 26), yb(i / 26)]);
  const uv = (x, y) => { const u = clamp((x - x0) / L); const m = (yt(u) + yb(u)) / 2, h = (yb(u) - yt(u)) / 2 || 1; return [u, clamp((y - m) / h, -1.2, 1.2)]; };
  const at = (u, v) => [X(u), (yt(u) + yb(u)) / 2 + v * (yb(u) - yt(u)) / 2];
  const flow = (x, y) => { const [u, v] = uv(x, y), e = 0.02, a = at(Math.max(0, u - e), v), b = at(Math.min(1, u + e), v); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  return { L, X, yt, yb, uv, at, flow, body: spline(pts, true) };
}

/** Fin as a fan of rays from a base line to a rim. */
export function fin(p, base, rim, col, { rays = 14, edge = null, alpha = 0.95 } = {}) {
  const path = spline([...base, ...[...rim].reverse()], true);
  const B = (t) => { const f = t * (base.length - 1), i = Math.min(base.length - 2, Math.floor(f)); return [0, 1].map((k) => base[i][k] + (base[i + 1][k] - base[i][k]) * (f - i)); };
  const R = (t) => { const f = t * (rim.length - 1), i = Math.min(rim.length - 2, Math.floor(f)); return [0, 1].map((k) => rim[i][k] + (rim[i + 1][k] - rim[i][k]) * (f - i)); };
  const g = p.g; g.save(); g.globalAlpha = alpha; g.fillStyle = `rgb(${col(0.5, 0.4).map(Math.round)})`; g.fill(path); g.restore();
  g.save(); g.clip(path);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= rays * 2; i++) {
    const t = clamp((i + (p.r() - 0.5)) / (rays * 2)), a = B(t), b = R(t), n = 5, pts = [];
    for (let k = 0; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    const w = Math.hypot(rim.at(-1)[0] - rim[0][0], rim.at(-1)[1] - rim[0][1]) / rays;
    for (let k = 1; k <= n; k++) p.line([pts[k - 1], pts[k]], w * (pass ? 0.35 : 1.2), pass && i % 2 ? col(t, k / n).map((v) => v * 0.68) : col(t, k / n), { taper: 1, jitter: 22, core: false, alpha: pass ? 0.8 : 0.95 });
  }
  g.restore();
  if (edge) for (let i = 1; i <= 14; i++) p.line([R((i - 1) / 14), R(i / 14)], 5, edge, { taper: 1, alpha: 0.55 });
}

export function eye(p, x, y, r, { iris, pupil = '#0c0d0e', ring = '#d9c89a', look = [-0.12, 0.04], slot = 1, light = 1 }) {
  const g = p.g, e = (cx, cy, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); };
  p.glow(x, y, r * 1.9, [18, 22, 24], 0.55);
  e(x, y, r * 1.1, r * 1.05, '#1a1c1c'); e(x, y, r, r * 0.95, ring);
  for (let i = 0; i < 40; i++) { const a = p.r() * 6.28, q = r * (0.35 + p.r() * 0.5); p.stroke(x + Math.cos(a) * q, y + Math.sin(a) * q, a, r * 0.6, r * 0.2, hex(iris).map((v) => v + (p.r() - 0.5) * 60), 0.85); }
  e(x + look[0] * r, y + look[1] * r, r * 0.52 * slot, r * 0.54, pupil);
  if (light) { e(x - r * 0.3, y - r * 0.32, r * 0.17, r * 0.14, '#fffdf2'); e(x + r * 0.26, y + r * 0.34, r * 0.08, r * 0.06, 'rgba(255,250,230,.6)'); }
}

export const layers = (s, j = 12) => [
  { len: 90 * s, width: 26 * s, cover: 3.2, jitter: j }, { len: 52 * s, width: 14 * s, cover: 2.6, jitter: j * 1.2 }, { len: 26 * s, width: 7 * s, cover: 1.6, jitter: j * 1.3, alpha: 0.85 },
];

/** Rows of small crescents, denser on the back. */
export function scales(p, f, u0, u1, step, tint, a = 0.35) {
  let row = 0;
  for (let v = -0.82; v < 0.72; v += step * 2.6, row++) for (let u = u0 + (row % 2) * step * 0.35; u < u1; u += step * 0.7) {
    const [x, y] = f.at(u, v + (p.r() - 0.5) * 0.03), s = f.L * step * 0.62, c = tint(u, v); if (!c) continue;
    const g = p.g; g.strokeStyle = `rgba(${c.map((q) => clamp(q + (p.r() - 0.5) * 30, 0, 255) | 0)},${a * (0.4 + p.r() * 0.9)})`; g.lineWidth = s * 0.17; g.lineCap = 'round';
    g.beginPath(); g.arc(x - s * 0.1, y, s * 0.5, -1.05, 1.05); g.stroke();
  }
}

export function gill(p, f, u, bow, col, w) {
  const pts = []; for (let i = 0; i <= 9; i++) { const v = -0.68 + i * 0.155; const [x, y] = f.at(u + bow * Math.cos(v * 1.45), v); pts.push([x, y]); }
  p.line(pts, w, col, { taper: 0.6, alpha: 0.8 });
  p.line(pts.map(([x, y]) => [x - w * 0.8, y]), w * 0.55, [235, 225, 195], { taper: 0.4, alpha: 0.2, core: false });
}

export const FISH = {
  minnow() {
    const p = new Painter(420, 170, 11);
    const f = fishFrame(420, 170, [24, 74], [[0, 0.004], [0.06, 0.055], [0.2, 0.095], [0.42, 0.11], [0.7, 0.075], [0.92, 0.034], [1, 0.036]], [[0, 0.012], [0.07, 0.05], [0.22, 0.09], [0.45, 0.1], [0.7, 0.062], [0.92, 0.03], [1, 0.034]], 84);
    const fc = (t, k) => ramp([[0, '#8a9a80'], [1, '#d8d9b4']], k);
    const tx = f.X(0.98), fl = (a) => a;
    fin(p, [[tx, 74], [tx + 3, 84], [tx, 94]], [[tx + 66, 36], [tx + 40, 84], [tx + 64, 134]], fc, { rays: 9 });
    fin(p, [f.at(0.44, -0.9), f.at(0.6, -0.9)], [[f.X(0.52), 26], [f.X(0.66), 42]], fc, { rays: 6 });
    fin(p, [f.at(0.62, 0.86), f.at(0.76, 0.85)], [[f.X(0.68), 134], [f.X(0.82), 120]], fc, { rays: 6 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); let c = ramp([[0, '#4c5a45'], [0.3, '#76875f'], [0.48, '#c9c78f'], [0.7, '#f1ecd4'], [1, '#dcd9c6']], (v + 1) / 2); if (Math.abs(v + 0.06) < 0.13 && u > 0.18) c = mix(c, hex('#2f4a4c'), 0.75); return c; }, f.flow, layers(0.42, 9), { base: hex('#a8ae86') });
    scales(p, f, 0.26, 0.92, 0.035, () => [250, 246, 220], 0.4);
    gill(p, f, 0.21, 0.035, [70, 74, 60], 4);
    p.line([f.at(0.01, 0.35), f.at(0.05, 0.42), f.at(0.085, 0.36)], 3, [60, 56, 48]);
    eye(p, f.X(0.115), 78, 15, { iris: '#d9b75c', ring: '#f3e6b2' });
    fin(p, [f.at(0.25, 0.42), f.at(0.27, 0.66)], [[f.X(0.38), 98], [f.X(0.36), 116]], fc, { rays: 5 });
    return p.c;
  },

  bream() {
    const W = 760, H = 480, p = new Painter(W, H, 22);
    const f = fishFrame(W, H, [40, 140], [[0, 0.0], [0.05, 0.05], [0.16, 0.15], [0.32, 0.245], [0.5, 0.235], [0.72, 0.135], [0.9, 0.055], [1, 0.058]], [[0, 0.02], [0.06, 0.07], [0.18, 0.15], [0.36, 0.215], [0.54, 0.195], [0.74, 0.11], [0.9, 0.05], [1, 0.054]], 246);
    const fc = (t, k) => ramp([[0, '#7a3c22'], [0.6, '#b9602f'], [1, '#e2a05a']], k);
    const tx = f.X(0.98);
    fin(p, [[tx, 216], [tx + 6, 246], [tx, 276]], [[tx + 124, 116], [tx + 74, 190], [tx + 58, 246], [tx + 76, 306], [tx + 122, 384]], fc, { rays: 15 });
    fin(p, [f.at(0.3, -0.95), f.at(0.5, -0.95), f.at(0.72, -0.92), f.at(0.8, -0.9)], [[f.X(0.35), 34], [f.X(0.5), 34], [f.X(0.72), 104], [f.X(0.88), 164]], fc, { rays: 18, edge: hex('#5b2a1c') });
    fin(p, [f.at(0.6, 0.92), f.at(0.7, 0.9), f.at(0.82, 0.86)], [[f.X(0.64), 428], [f.X(0.76), 382], [f.X(0.9), 330]], fc, { rays: 12 });
    fin(p, [f.at(0.33, 0.95), f.at(0.4, 0.95)], [[f.X(0.4), 448], [f.X(0.5), 420]], fc, { rays: 7 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); let c = ramp([[0, '#4b2b20'], [0.2, '#8a4524'], [0.42, '#c9702f'], [0.62, '#eaa55a'], [0.82, '#f6d69b'], [1, '#d9b98a']], (v + 1) / 2); c = mix(c, hex('#3f6a63'), 0.35 * smooth(0.3, 0, Math.abs(v + 0.55)) * p.noise(u * 9, v * 3)); if (u < 0.2) c = mix(c, hex('#7b4a30'), 0.45); return c; }, f.flow, layers(0.9), { base: hex('#b8672f') });
    scales(p, f, 0.25, 0.86, 0.042, (u, v) => (v < 0 ? [255, 190, 110] : [255, 240, 200]), 0.5);
    for (let i = 0; i < 40; i++) { const u = 0.3 + p.r() * 0.5, [x, y] = f.at(u, -0.62 + p.r() * 0.25); p.stroke(x, y, f.flow(x, y), 50, 6, [255, 226, 170], 0.35); }
    gill(p, f, 0.235, 0.035, [84, 40, 26], 9);
    p.line([f.at(0.005, 0.2), f.at(0.03, 0.42), f.at(0.065, 0.45)], 7, [70, 34, 26]);
    eye(p, f.X(0.125), 230, 23, { iris: '#e0a63c', ring: '#f5dfa8' });
    fin(p, [f.at(0.27, 0.22), f.at(0.29, 0.46)], [[f.X(0.46), 268], [f.X(0.48), 300], [f.X(0.42), 326]], fc, { rays: 9 });
    return p.c;
  },

  lantern() {
    const W = 960, H = 470, p = new Painter(W, H, 33);
    const f = fishFrame(W, H, [40, 160], [[0, 0.002], [0.05, 0.045], [0.16, 0.105], [0.32, 0.168], [0.5, 0.155], [0.74, 0.085], [0.92, 0.042], [1, 0.045]], [[0, 0.016], [0.06, 0.055], [0.18, 0.1], [0.38, 0.128], [0.56, 0.115], [0.76, 0.068], [0.92, 0.038], [1, 0.042]], 250);
    const fc = (t, k) => ramp([[0, '#3f4a3a'], [0.5, '#7f7a45'], [1, '#c3a860']], k), rc = (t, k) => ramp([[0, '#8c3f2a'], [0.6, '#c9603a'], [1, '#eb9b62']], k);
    const tx = f.X(0.98);
    fin(p, [[tx, 220], [tx + 6, 250], [tx, 282]], [[tx + 138, 134], [tx + 98, 200], [tx + 88, 250], [tx + 100, 306], [tx + 136, 368]], rc, { rays: 15 });
    fin(p, [f.at(0.28, -0.95), f.at(0.42, -0.95), f.at(0.56, -0.95)], [[f.X(0.31), 26], [f.X(0.42), 30], [f.X(0.6), 112]], fc, { rays: 12, edge: hex('#23291f') });
    fin(p, [f.at(0.62, -0.94), f.at(0.7, -0.94), f.at(0.8, -0.92)], [[f.X(0.68), 88], [f.X(0.76), 108], [f.X(0.88), 178]], fc, { rays: 9 });
    fin(p, [f.at(0.62, 0.9), f.at(0.7, 0.9), f.at(0.76, 0.88)], [[f.X(0.66), 402], [f.X(0.75), 382], [f.X(0.85), 322]], rc, { rays: 9 });
    fin(p, [f.at(0.33, 0.95), f.at(0.4, 0.95)], [[f.X(0.39), 432], [f.X(0.5), 404]], rc, { rays: 7 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); let c = ramp([[0, '#232d24'], [0.25, '#42523a'], [0.5, '#80854b'], [0.72, '#c9b777'], [1, '#e6dbb8']], (v + 1) / 2); const bar = Math.sin((u - 0.02 * v) * 42 + Math.sin(v * 3) * 0.5); if (u > 0.27 && u < 0.95) c = mix(c, hex('#141d1b'), 0.78 * smooth(0.25, 0.7, bar) * smooth(0.95, 0.1, v)); return c; }, f.flow, layers(0.9), { base: hex('#6f7446') });
    scales(p, f, 0.28, 0.88, 0.03, (u, v) => (v < -0.1 ? [150, 160, 110] : [250, 236, 190]), 0.32);
    // The light behind the gills.
    const [gx, gy] = f.at(0.248, 0.1);
    p.g.save(); p.g.clip(f.body); p.glow(gx, gy, 170, [255, 214, 120], 0.75); p.glow(gx, gy, 74, [255, 244, 200], 0.95); p.g.restore();
    gill(p, f, 0.215, 0.032, [52, 44, 26], 9);
    for (let i = 0; i < 46; i++) { const v = -0.55 + p.r() * 1.2, [x, y] = f.at(0.246 + 0.024 * Math.cos(v * 1.4) + (p.r() - 0.5) * 0.026, v); p.stroke(x, y, 1.57 - v * 0.3, 46, 9, [255, 240 + p.r() * 12, 190], 0.3); }
    p.line([f.at(0.004, 0.2), f.at(0.05, 0.5), f.at(0.09, 0.52)], 7, [32, 30, 24]);
    eye(p, f.X(0.124), 229, 23, { iris: '#c98a2e', ring: '#ecd28c' });
    fin(p, [f.at(0.275, 0.3), f.at(0.29, 0.55)], [[f.X(0.42), 276], [f.X(0.43), 300], [f.X(0.39), 326]], rc, { rays: 8 });
    return p.c;
  },

  pike() {
    const W = 1240, H = 380, p = new Painter(W, H, 44);
    const f = fishFrame(W, H, [28, 130], [[0, 0.004], [0.08, 0.016], [0.17, 0.034], [0.26, 0.062], [0.45, 0.076], [0.68, 0.068], [0.84, 0.042], [0.95, 0.026], [1, 0.03]], [[0, 0.01], [0.08, 0.02], [0.18, 0.042], [0.28, 0.058], [0.48, 0.07], [0.7, 0.058], [0.85, 0.036], [0.95, 0.024], [1, 0.028]], 196);
    const fc = (t, k) => { const c = ramp([[0, '#3c4a32'], [0.55, '#8b6d3c'], [1, '#c98f52']], k); return p.noise(t * 14, k * 5) > 0.62 ? mix(c, hex('#1d2a24'), 0.6) : c; };
    const tx = f.X(0.985);
    fin(p, [[tx, 168], [tx + 6, 196], [tx, 224]], [[tx + 116, 84], [tx + 78, 150], [tx + 66, 196], [tx + 80, 244], [tx + 116, 312]], fc, { rays: 14 });
    fin(p, [f.at(0.72, -0.93), f.at(0.8, -0.92), f.at(0.88, -0.9)], [[f.X(0.76), 36], [f.X(0.84), 52], [f.X(0.93), 118]], fc, { rays: 11 });
    fin(p, [f.at(0.73, 0.92), f.at(0.8, 0.9), f.at(0.87, 0.9)], [[f.X(0.77), 336], [f.X(0.84), 320], [f.X(0.92), 262]], fc, { rays: 10 });
    fin(p, [f.at(0.48, 0.95), f.at(0.53, 0.95)], [[f.X(0.53), 336], [f.X(0.59), 316]], fc, { rays: 7 });
    p.fill(f.body, (x, y) => { const [u, v] = f.uv(x, y); let c = ramp([[0, '#1f2c25'], [0.28, '#3b4f38'], [0.55, '#6d7a45'], [0.76, '#c3bd86'], [1, '#ece6cc']], (v + 1) / 2); const n = p.noise(u * 46 + v * 2, v * 3.4 + 9); if (u > 0.2 && v < 0.62) c = mix(c, hex('#d8cf8e'), 0.7 * smooth(0.6, 0.72, n)); if (u < 0.2 && v < 0.2) c = mix(c, hex('#2a3b30'), 0.5); return c; }, f.flow, layers(0.85), { base: hex('#6a7547') });
    scales(p, f, 0.24, 0.92, 0.018, (u, v) => (v < 0 ? [170, 176, 110] : [246, 238, 200]), 0.3);
    gill(p, f, 0.235, 0.018, [32, 40, 30], 9);
    // Long jaw, slightly open, with teeth that catch the light.
    const jaw = []; for (let i = 0; i <= 8; i++) jaw.push(f.at(0.004 + i * 0.0165, 0.18 + 0.32 * Math.sin(i / 8 * 1.5))); p.line(jaw, 10, [22, 24, 20], { taper: 0.6 });
    for (let i = 1; i < 8; i++) { const [x, y] = jaw[i]; p.g.fillStyle = '#efe8cf'; p.g.beginPath(); p.g.moveTo(x - 4, y - 2); p.g.lineTo(x, y + 8 + p.r() * 4); p.g.lineTo(x + 4, y - 2); p.g.fill(); }
    eye(p, f.X(0.148), 181, 16, { iris: '#d6a62f', ring: '#f0dd8a', look: [-0.25, 0.02], slot: 0.85 });
    fin(p, [f.at(0.255, 0.55), f.at(0.265, 0.85)], [[f.X(0.35), 252], [f.X(0.36), 276], [f.X(0.32), 296]], fc, { rays: 8 });
    return p.c;
  },

  sexton() {
    const W = 2000, H = 760, p = new Painter(W, H, 55);
    const f = fishFrame(W, H, [150, 150], [[0, 0.035], [0.025, 0.066], [0.08, 0.098], [0.17, 0.128], [0.3, 0.142], [0.46, 0.118], [0.68, 0.078], [0.88, 0.044], [1, 0.03]], [[0, 0.03], [0.03, 0.062], [0.1, 0.1], [0.2, 0.135], [0.32, 0.136], [0.48, 0.092], [0.7, 0.06], [0.88, 0.04], [1, 0.03]], 372);
    const fc = (t, k) => ramp([[0, '#2b322f'], [0.5, '#4a4f44'], [1, '#7a7560']], k);
    const tx = f.X(0.985);
    fin(p, [f.at(0.5, 0.9), f.at(0.62, 0.92), f.at(0.76, 0.9), f.at(0.94, 0.85)], [[f.X(0.53), 610], [f.X(0.66), 596], [f.X(0.8), 556], [f.X(0.965), 486]], fc, { rays: 30 });
    fin(p, [[tx, 326], [tx + 8, 372], [tx, 420]], [[tx + 96, 250], [tx + 122, 310], [tx + 128, 376], [tx + 120, 440], [tx + 90, 500]], fc, { rays: 14 });
    fin(p, [f.at(0.35, -0.95), f.at(0.4, -0.95)], [[f.X(0.385), 48], [f.X(0.44), 90]], fc, { rays: 7 });
    fin(p, [f.at(0.42, 0.95), f.at(0.47, 0.95)], [[f.X(0.46), 660], [f.X(0.54), 610]], fc, { rays: 7 });
    p.fill(f.body, (x, y) => {
      const [u, v] = f.uv(x, y);
      let c = ramp([[0, '#151c1d'], [0.3, '#2a3431'], [0.55, '#474c42'], [0.78, '#8b8468'], [1, '#c4b693']], (v + 1) / 2);
      c = mix(c, hex('#0f1617'), 0.55 * smooth(0.52, 0.7, p.noise(u * 26, v * 4 + 3)) * smooth(0.8, 0.2, v));
      c = mix(c, hex('#5b6a5a'), 0.4 * smooth(0.6, 0.75, p.noise(u * 17 + 30, v * 3)));
      return c;
    }, f.flow, layers(1.5, 11), { base: hex('#3d443c') });
    // Wet folds behind the head, then the collar.
    for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const v = -0.8 + i * 0.16; pts.push(f.at(0.29 + k * 0.022 + 0.016 * Math.cos(v * 1.5), v)); } p.line(pts, 13, [20, 26, 26], { alpha: 0.3, core: false }); }
    p.g.save(); p.g.clip(f.body);
    for (let i = 0; i < 260; i++) { const v = -1 + p.r() * 2, [x, y] = f.at(0.243 + 0.022 * Math.cos(v * 1.45) + (p.r() - 0.5) * 0.018, v); const s = 1 - 0.35 * smooth(0.2, 1, -v); p.stroke(x, y, 1.57 - v * 0.35 + (p.r() - 0.5) * 0.3, 74, 17, mix([150, 146, 128], [226, 219, 198], s * (0.6 + p.r() * 0.5)), 0.82); }
    p.g.restore();
    gill(p, f, 0.205, 0.03, [14, 18, 18], 16);
    // Sheen along the back.
    for (let i = 0; i < 90; i++) { const u = 0.05 + p.r() * 0.75, [x, y] = f.at(u, -0.66 + p.r() * 0.2); p.stroke(x, y, f.flow(x, y), 110, 9, [176, 192, 178], 0.2); }
    // A wide, closed, patient mouth.
    const m = []; for (let i = 0; i <= 9; i++) m.push(f.at(0.004 + i * 0.0145, 0.3 + 0.24 * Math.sin(i / 9 * 2))); p.line(m, 15, [12, 14, 14], { taper: 0.5 });
    p.line(m.map(([x, y]) => [x, y + 16]), 11, [150, 142, 116], { taper: 0.4, alpha: 0.55 });
    // Barbels.
    const wh = (pts, w) => { const out = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3; out.push([0, 1].map((k) => a * pts[0][k] + b * pts[1][k] + c * pts[2][k] + d * pts[3][k])); } p.line(out, w, [52, 56, 48], { taper: 0.18 }); p.line(out.map(([x, y]) => [x, y - w * 0.2]), w * 0.35, [150, 148, 122], { taper: 0.2, alpha: 0.6 }); };
    wh([[f.X(0.035), 350], [40, 300], [30, 480], [96, 610]], 20); wh([[f.X(0.05), 366], [230, 470], [150, 600], [250, 700]], 18);
    wh([[f.X(0.06), 470], [210, 560], [262, 560], [250, 620]], 11); wh([[f.X(0.09), 484], [300, 560], [330, 570], [340, 630]], 11);
    eye(p, f.X(0.092), 296, 21, { iris: '#a9b4a0', ring: '#cfd2bd', pupil: '#101314', look: [-0.05, 0.05], slot: 0.95 });
    fin(p, [f.at(0.24, 0.5), f.at(0.26, 0.86)], [[f.X(0.36), 480], [f.X(0.385), 530], [f.X(0.35), 590]], fc, { rays: 10 });
    return p.c;
  },
};
