// A stroke-based painter: every picture is built from thousands of tinted
// bristle strokes laid big to small, the way a gouache sketch is.
export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Colour ramp: ramp([[0,'#..'],[1,'#..']], t) */
export const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i];
    return mix(hex(ca), hex(cb), clamp((t - a) / (b - a)));
  }
  return hex(stops[stops.length - 1][1]);
};

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

/** Value noise, for colour drift and wobbly edges. */
export function makeNoise(seed) {
  const r = rngFrom(seed), g = Float32Array.from({ length: 4096 }, r);
  const at = (x, y) => g[((x & 63) + (y & 63) * 64) | 0];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
  };
}

function makeBrushes(r) {
  const out = [];
  for (let b = 0; b < 14; b++) {
    const w = 256, h = 56, body = canvasOf(w, h), ridge = canvasOf(w, h);
    const bi = body.getContext('2d').createImageData(w, h), ri = ridge.getContext('2d').createImageData(w, h);
    const rows = Array.from({ length: h }, () => ({ start: r() * 26, end: 26 + r() * 74, dry: r(), v: r() }));
    for (let i = 1; i < h; i++) for (const k of ['start', 'end', 'dry', 'v']) rows[i][k] = rows[i - 1][k] * 0.55 + rows[i][k] * 0.45;
    for (let y = 0; y < h; y++) {
      const e = Math.abs((y + 0.5) / h * 2 - 1), round = Math.sqrt(Math.max(0, 1 - e ** 3));
      const row = rows[y], x0 = row.start + (1 - round) * 60, x1 = w - row.end * 0.8 - (1 - round) * 50;
      let gap = 1;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        gap = gap * 0.9 + 0.1 * (r() < row.dry * 0.25 + smooth(0.55, 1, x / w) * 0.55 ? 0.15 : 1);
        const a = smooth(x0 - 3, x0 + 5, x) * (1 - smooth(x1 - 26, x1, x)) * gap * (e > 0.96 ? 0.4 : 1);
        bi.data[i + 3] = 255 * clamp(a * 1.25);
        const v = (row.v - 0.5) * 2.2;
        ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = v > 0 ? 255 : 0;
        ri.data[i + 3] = 255 * clamp(Math.abs(v) * 0.34) * clamp(a);
      }
    }
    body.getContext('2d').putImageData(bi, 0, 0);
    ridge.getContext('2d').putImageData(ri, 0, 0);
    out.push({ body, ridge });
  }
  return out;
}
let BRUSHES;

export class Painter {
  constructor(w, h, seed = 1) {
    this.w = w; this.h = h; this.r = rngFrom(seed); this.noise = makeNoise(seed + 7);
    this.c = canvasOf(w, h); this.g = this.c.getContext('2d');
    BRUSHES ??= makeBrushes(rngFrom(99));
    this.tmp = canvasOf(256, 56); this.tg = this.tmp.getContext('2d');
  }
  stroke(x, y, angle, len, width, rgb, alpha = 1, ridge = 1) {
    const b = BRUSHES[Math.floor(this.r() * BRUSHES.length)], t = this.tg;
    t.globalCompositeOperation = 'copy'; t.fillStyle = `rgb(${rgb.map((v) => clamp(v, 0, 255) | 0).join()})`; t.fillRect(0, 0, 256, 56);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(b.body, 0, 0);
    t.globalCompositeOperation = 'source-atop'; t.globalAlpha = ridge; t.drawImage(b.ridge, 0, 0); t.globalAlpha = 1;
    const g = this.g; g.save(); g.translate(x, y); g.rotate(angle + (this.r() < 0.5 ? Math.PI : 0)); g.globalAlpha = alpha;
    g.drawImage(this.tmp, -len / 2, -width / 2, len, width); g.restore();
  }
  mask(path) {
    const c = canvasOf(this.w, this.h), g = c.getContext('2d', { willReadFrequently: true }); g.fill(path);
    const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height;
    return (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y | 0) * w + (x | 0)) * 4 + 3] > 127;
  }
  /** Fill a path with strokes. passes: [{len,width,cover,jitter,alpha}] big to small. */
  fill(path, color, angle, passes, opt = {}) {
    const inside = this.mask(path), g = this.g, { r } = this;
    let box = opt.box ?? [0, 0, this.w, this.h];
    let area = 0; const N = 4000;
    for (let i = 0; i < N; i++) if (inside(box[0] + r() * box[2], box[1] + r() * box[3])) area++;
    area = (area / N) * box[2] * box[3];
    g.save();
    if (opt.clip !== false) g.clip(path);
    if (opt.base) { g.fillStyle = `rgb(${opt.base.map(Math.round).join()})`; g.fill(path); }
    for (const p of passes) {
      const n = Math.ceil((area * p.cover) / (p.len * p.width));
      for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
        const x = box[0] + r() * box[2], y = box[1] + r() * box[3];
        if (!inside(x, y)) continue;
        i++;
        const col = color(x, y); if (!col) continue;
        const j = p.jitter ?? 10, dv = (r() - 0.5) * 2 * j, dh = (r() - 0.5) * j;
        const s = 0.65 + r() * 0.7;
        this.stroke(x, y, angle(x, y) + (r() - 0.5) * (p.wander ?? 0.25), p.len * s, p.width * (0.75 + r() * 0.5), [col[0] + dv + dh, col[1] + dv, col[2] + dv - dh], p.alpha ?? 1, p.ridge ?? 1);
      }
    }
    g.restore();
  }
  /** Strokes following a list of points, for outlines, fin rays and grass. */
  line(pts, width, rgb, { alpha = 1, taper = 0.3, jitter = 6, core = true } = {}) {
    const { r } = this;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0), t = i / pts.length;
      const w = width * (1 - (1 - taper) * t), dv = (r() - 0.5) * jitter;
      const c = rgb.map((v) => clamp(v + dv, 0, 255) | 0), g = this.g;
      if (core) { g.strokeStyle = `rgba(${c},${alpha * 0.8})`; g.lineWidth = Math.max(1, w * 0.72); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      this.stroke((x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0), l * 2.4, Math.max(1.2, w), c, alpha, 0.5);
    }
  }
  /** Soft round dab, for glows and eyes. */
  glow(x, y, rad, rgb, a) {
    const g = this.g, gr = g.createRadialGradient(x, y, 0, x, y, rad), c = rgb.map(Math.round).join();
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.4, `rgba(${c},${a * 0.45})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/** Smooth path through points (Catmull-Rom). */
export function spline(pts, closed = false) {
  const p = new Path2D(), n = pts.length, P = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  p.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}
/** 1D curve through [x,y] knots, for body profiles. */
export function curve(knots) {
  return (x) => {
    for (let i = 1; i < knots.length; i++) if (x <= knots[i][0]) {
      const a = knots[Math.max(0, i - 2)], b = knots[i - 1], c = knots[i], d = knots[Math.min(knots.length - 1, i + 1)];
      const t = clamp((x - b[0]) / (c[0] - b[0])), h = c[0] - b[0];
      const m0 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0] || 1)) * h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1;
    }
    return knots[knots.length - 1][1];
  };
}
