import { Painter, spline, ramp, mix, hex, smooth, clamp } from './painter.js';

const P2 = (d) => new Path2D(d);
export const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return p; };
const lerp = (a, b, t) => a + (b - a) * t;

/** Rough round timber seen from the front: darker sides, lit from upper left. */
export function post(p, x, y0, y1, w, cols, seed = 0) {
  const path = spline([[x - w / 2, y0 + 4], [x, y0 - 2], [x + w / 2, y0 + 5], [x + w * 0.51, y0 + 60], [x + w * 0.53, (y0 + y1) / 2], [x + w * 0.51, y1 - 30], [x + w * 0.42, y1], [x - w * 0.42, y1], [x - w * 0.51, y1 - 30], [x - w * 0.52, (y0 + y1) / 2], [x - w * 0.51, y0 + 60]], true);
  p.fill(path, (px, py) => { const u = (px - x) / w + 0.5; let c = ramp(cols, clamp(u + (p.noise(px * 0.06 + seed, py * 0.012) - 0.5) * 0.5)); return mix(c, hex('#1c2524'), 0.45 * smooth(y1 - 90, y1, py)); }, () => 1.57, [{ len: 120, width: 20, cover: 3, jitter: 9, wander: 0.08 }, { len: 80, width: 8, cover: 2, jitter: 16, wander: 0.08 }, { len: 60, width: 4, cover: 0.8, jitter: 26, wander: 0.05 }], { base: hex('#5b5447') });
  // Cut top.
  const top = spline([[x - w * 0.48, y0 + 5], [x, y0 - 9], [x + w * 0.48, y0 + 6], [x, y0 + 17]], true);
  p.fill(top, () => hex('#b5a588'), () => 0.1, [{ len: 34, width: 8, cover: 4, jitter: 14 }], { base: hex('#a89a7e') });
}

/** Enamel mug, still warm. */
export function mug(p, mx, my) {
      const w = 74, h = 72;
      for (let k = 0; k < 14; k++) p.stroke(mx + 26 + p.r() * 34, my + h + p.r() * 8, 0, 80, 11, [26, 30, 28], 0.4);
      const handle = []; for (let q = 0; q <= 10; q++) { const a = -1.4 + q * 0.28; handle.push([mx + w / 2 + Math.cos(a) * 25, my + h * 0.5 + Math.sin(a) * 23]); } p.line(handle, 10, hex('#c9cdbd'), { taper: 1 });
      const body = spline([[mx - w / 2, my + 4], [mx + w / 2, my + 4], [mx + w / 2 - 3, my + h * 0.6], [mx + w / 2 - 8, my + h], [mx, my + h + 7], [mx - w / 2 + 8, my + h], [mx - w / 2 + 3, my + h * 0.6]], true);
      p.fill(body, (x) => ramp([[0, '#8e9a90'], [0.3, '#e9e8d6'], [0.6, '#c2c8b8'], [1, '#6a7b76']], (x - mx) / w + 0.5), () => 1.57, [{ len: 40, width: 12, cover: 4, jitter: 7 }, { len: 24, width: 5, cover: 2, jitter: 10 }], { base: hex('#c2c8b8') });
      const rim = (rx, ry, f) => { p.g.fillStyle = f; p.g.beginPath(); p.g.ellipse(mx, my + 3, rx, ry, 0, 0, 7); p.g.fill(); };
      rim(w / 2 + 1, 12, '#2e4a5c'); rim(w / 2 - 4, 9, '#3c2a1c'); rim(w / 2 - 14, 5, '#5a3d26');
}

export const SCENE = {
  /** The end of the old dock. Neutral daylight colours; the game lights it. */
  dock() {
    const W = 1200, H = 860, p = new Painter(W, H, 71);
    const top = 470; // far edge of the boards
    const X = (u, y) => { const k = (y - top) / (H - top); return W / 2 + (u - 0.5) * lerp(1010, 1560, k); };
    // Shadow the dock throws on the water.
    p.fill(poly([[X(0, top) - 4, top + 22], [X(0, top) + 8, top - 4], [X(1, top) - 8, top - 4], [X(1, top) + 4, top + 22]]), () => hex('#141d1d'), () => 0, [{ len: 140, width: 12, cover: 3, jitter: 5 }], { base: hex('#141d1d') });
    // Boards run across. Each is nearer and so taller than the last.
    let y = top, i = 0;
    while (y < H) {
      const h = 40 + (y - top) * 0.19, y1 = y + h, tilt = (p.r() - 0.5) * 5, tone = 0.32 + p.r() * 0.42, seed = i * 13.7;
      const over = (p.r() - 0.5) * 22, over2 = (p.r() - 0.5) * 22;
      const path = poly([[X(0, y) - over, y + tilt], [X(1, y) + over2, y - tilt], [X(1, y1) + over2, y1 - 6 - tilt], [X(0, y1) - over, y1 - 6 + tilt]]);
      p.g.fillStyle = '#171c1b'; p.g.fill(poly([[X(0, y) + 6, y - 2], [X(1, y) - 6, y - 2], [X(1, y1) - 6, y1 + 4], [X(0, y1) + 6, y1 + 4]]));
      p.fill(path, (px, py) => {
        const v = (py - y) / h, grain = p.noise(px * 0.006 + seed, py * 0.11 + seed);
        let c = ramp([[0, '#3e3b35'], [0.35, '#6d6353'], [0.7, '#9a8a6e'], [1, '#c4b08b']], clamp(tone + (grain - 0.5) * 0.75 + 0.14 * smooth(0.35, 0, v) - 0.3 * smooth(0.75, 1, v)));
        c = mix(c, hex('#4d6358'), 0.42 * smooth(0.56, 0.8, p.noise(px * 0.01 + 40, py * 0.02 + seed))); // damp and moss
        return mix(c, hex('#20292a'), 0.5 * smooth(0.27, 0, Math.min(px / W, 1 - px / W) * 1.6));
      }, () => tilt * -0.0016, [{ len: 190, width: 17 + h * 0.08, cover: 3.2, jitter: 8, wander: 0.03 }, { len: 130, width: 7, cover: 2, jitter: 15, wander: 0.03 }, { len: 90, width: 3.4, cover: 0.9, jitter: 30, wander: 0.02 }], { base: hex('#6a6152') });
      p.line([[X(0, y) + 20, y + tilt + 3], [W * 0.5, y + 3], [X(1, y) - 20, y - tilt + 3]], 4, [214, 196, 158], { taper: 1, alpha: 0.35, core: false });
      for (const u of [0.1, 0.895]) for (const d of [0, 0.016]) { const nx = X(u + d, y + h * 0.5), ny = y + h * (0.42 + p.r() * 0.16); p.glow(nx, ny + 5, 13, [40, 26, 18], 0.8); p.g.fillStyle = '#2a2420'; p.g.beginPath(); p.g.ellipse(nx, ny, 5.5, 4, 0, 0, 7); p.g.fill(); p.g.fillStyle = 'rgba(210,190,160,.6)'; p.g.beginPath(); p.g.ellipse(nx - 1.5, ny - 1.4, 2, 1.2, 0, 0, 7); p.g.fill(); }
      y = y1; i++;
    }
    const timber = [[0, '#2b2d2a'], [0.25, '#8d7f67'], [0.45, '#a89778'], [0.75, '#5e5648'], [1, '#26302f']];
    post(p, 168, 96, 606, 62, timber); post(p, 1052, 352, 624, 58, timber, 9);
    // Contact shadows.
    for (const [x, yy, w] of [[176, 604, 80], [1058, 618, 76]]) for (let k = 0; k < 16; k++) p.stroke(x + (p.r() - 0.3) * w, yy + p.r() * 14, 0.02, 90, 12, [22, 26, 25], 0.5);
    // Rope around the short post.
    for (let k = 0; k < 4; k++) { const yy = 430 + k * 17, pts = []; for (let q = 0; q <= 12; q++) pts.push([1019 + q * 5.6, yy + Math.sin(q / 12 * 3.14) * 9 + (k % 2) * 2]); p.line(pts, 17, hex(k % 2 ? '#a38c60' : '#bfa676'), { taper: 1, jitter: 26 }); for (let q = 1; q < 12; q++) p.line([[pts[q][0] - 3, pts[q][1] + 6], [pts[q][0] + 3, pts[q][1] - 6]], 3, hex('#5e4c33'), { taper: 1, alpha: 0.7 }); }
    { const pts = []; for (let q = 0; q <= 16; q++) { const t = q / 16; pts.push([1024 - t * 110 + Math.sin(t * 5) * 14, 492 + t * 150 + Math.sin(t * 7) * 10]); } p.line(pts, 14, hex('#b29a6b'), { taper: 0.8, jitter: 26 }); }
    // Iron hook for the lantern.
    p.line([[196, 128], [232, 118], [266, 122], [284, 140], [282, 160]], 10, hex('#2b2f2f'), { taper: 0.8 });
    mug(p, 1014, 292);
    // Tackle tin.
    {
      const x = 770, y0 = 566, w = 176, h = 66;
      for (let k = 0; k < 20; k++) p.stroke(x + 20 + p.r() * (w + 10), y0 + h + 2 + p.r() * 10, 0, 100, 13, [24, 28, 27], 0.4);
      p.fill(poly([[x + 12, y0 - 30], [x + w - 8, y0 - 30], [x + w, y0], [x, y0]]), (px) => ramp([[0, '#3f6a5e'], [0.5, '#6d9a86'], [1, '#4c7768']], (px - x) / w), () => 0, [{ len: 70, width: 10, cover: 4, jitter: 9 }], { base: hex('#5a8674') });
      p.fill(poly([[x, y0], [x + w, y0], [x + w - 3, y0 + h], [x + 3, y0 + h]]), (px, py) => { const c = ramp([[0, '#48796a'], [1, '#234640']], (py - y0) / h); return p.noise(px * 0.05, py * 0.06) > 0.68 ? hex('#8a5a3a') : c; }, () => 0, [{ len: 80, width: 13, cover: 4, jitter: 9 }, { len: 40, width: 5, cover: 1.5, jitter: 14 }], { base: hex('#386557') });
      p.line([[x + 3, y0 + 2], [x + w - 3, y0 + 2]], 5, hex('#b9d0b8'), { taper: 1, alpha: 0.6 });
      p.g.fillStyle = '#c9a95e'; p.g.fillRect(x + w / 2 - 11, y0 - 3, 22, 18); p.g.fillStyle = '#6d5528'; p.g.fillRect(x + w / 2 - 4, y0 + 4, 8, 6);
      p.line([[x + 52, y0 - 32], [x + 58, y0 - 50], [x + w - 58, y0 - 50], [x + w - 52, y0 - 32]], 6, hex('#c4ab70'), { taper: 1 });
    }
    return p.c;
  },

  lamp() {
    const p = new Painter(150, 230, 81), g = p.g;
    p.line([[75, 4], [75, 26]], 6, hex('#2b2f2f'), { taper: 1 });
    const arc = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; arc.push([75 + Math.cos(a) * 34, 66 + Math.sin(a) * 40]); } p.line(arc, 5, hex('#33393a'), { taper: 1 });
    p.fill(P2('M50 62 L100 62 L112 82 L38 82 Z'), (x) => ramp([[0, '#3a4544'], [0.4, '#7d8a80'], [1, '#262f30']], (x - 38) / 74), () => 0.05, [{ len: 34, width: 8, cover: 4, jitter: 8 }], { base: hex('#4a5553') });
    p.fill(P2('M44 82 C34 110 34 150 48 176 L102 176 C116 150 116 110 106 82 Z'), (x, y) => ramp([[0, '#fffbe6'], [0.45, '#ffe3a0'], [1, '#d99a4c']], Math.hypot((x - 75) / 42, (y - 138) / 56)), (x, y) => Math.atan2(y - 138, x - 75) + 1.57, [{ len: 30, width: 10, cover: 5, jitter: 10 }], { base: hex('#ffdf9a') });
    p.fill(P2('M75 104 C90 128 88 150 75 156 C62 150 60 128 75 104 Z'), () => [255, 253, 240], () => 1.57, [{ len: 24, width: 6, cover: 4, jitter: 4 }]);
    for (const x of [44, 75, 106]) p.line([[x, 82], [x + (x - 75) * 0.18, 128], [x - (x - 75) * 0.05, 176]], 4, hex('#2d3434'), { taper: 1, alpha: x === 75 ? 0.35 : 1 });
    p.fill(P2('M38 174 L112 174 L118 200 L32 200 Z'), (x) => ramp([[0, '#364140'], [0.35, '#8a9489'], [1, '#232c2d']], (x - 32) / 86), () => 0, [{ len: 40, width: 8, cover: 4, jitter: 8 }], { base: hex('#47524f') });
    g.globalAlpha = 1; return p.c;
  },

  /** Far shore: a value study. The game maps dark-to-light onto its own colours. */
  shore() {
    const W = 1500, H = 210, p = new Painter(W, H, 91), base = 200;
    const val = (v) => [v, v, v];
    const tree = (x, h, w, v, pine) => {
      if (pine) { for (let k = 0; k < 11; k++) { const t = k / 10, ww = w * (0.12 + 0.88 * t) * (0.8 + p.r() * 0.4); for (let q = 0; q < 3; q++) p.stroke(x + (p.r() - 0.5) * ww * 0.6, base - h * (1 - t) + 4, (p.r() - 0.5) * 0.5, ww * 1.5, h * 0.17, val(v + (p.r() - 0.4) * 34 * (1 - t * 0.4)), 0.95); } }
      else for (let k = 0; k < 26; k++) { const a = p.r() * 6.28, q = Math.sqrt(p.r()), yy = base - h * 0.55 + Math.sin(a) * q * h * 0.45; p.stroke(x + Math.cos(a) * q * w * 0.5, yy, p.r() * 3, w * 0.62, h * 0.24, val(v + (base - h * 0.55 - yy) * 0.5 + (p.r() - 0.5) * 22), 0.95); }
    };
    // Back row, then front row, leaving a gap of open water for the steeple.
    const gap = (x) => smooth(120, 40, Math.abs(x - 990));
    for (let x = -10; x < W + 20; x += 13 + p.r() * 12) { const h = (44 + 62 * p.noise(x * 0.007, 3) + p.r() * 18) * (1 - 0.75 * gap(x)); tree(x, h, 24 + p.r() * 16, 128, p.r() < 0.55); }
    for (let x = -10; x < W + 20; x += 11 + p.r() * 13) { const h = (24 + 58 * p.noise(x * 0.009 + 50, 8) + p.r() * 14) * (1 - 0.82 * gap(x)) * (1 - 0.55 * smooth(70, 20, Math.abs(x - 392))); tree(x, h, 22 + p.r() * 20, 58, p.r() < 0.5); }
    // The house nobody mentions.
    const hx = 392, hy = base - 8;
    p.fill(poly([[hx - 24, hy - 34], [hx + 26, hy - 34], [hx + 26, hy], [hx - 24, hy]]), (x) => val(118 - (x - hx) * 0.8), () => 0, [{ len: 24, width: 7, cover: 4, jitter: 8 }], { base: val(110) });
    p.fill(poly([[hx - 31, hy - 32], [hx - 14, hy - 57], [hx + 18, hy - 57], [hx + 33, hy - 32]]), () => val(44), () => 0.1, [{ len: 22, width: 6, cover: 4, jitter: 10 }], { base: val(42) });
    p.g.fillStyle = 'rgb(40,40,40)'; p.g.fillRect(hx + 8, hy - 70, 7, 18); p.g.fillStyle = 'rgb(22,22,22)'; p.g.fillRect(hx - 13, hy - 24, 9, 11); p.g.fillRect(hx + 8, hy - 24, 9, 11);
    // Bank.
    for (let i = 0; i < 420; i++) p.stroke(p.r() * W, base - 3 + p.r() * 12, 0, 50 + p.r() * 40, 7, val(40 + p.r() * 44), 0.95);
    return p.c;
  },

  /** A steeple standing in the lake, a long way out. */
  steeple() {
    const p = new Painter(110, 300, 95), v = (n) => [n, n, n];
    p.fill(poly([[34, 172], [76, 172], [79, 296], [31, 296]]), (x, y) => v(lerp(150, 62, (x - 31) / 48) - 30 * smooth(220, 296, y)), () => 1.57, [{ len: 50, width: 12, cover: 4, jitter: 9 }, { len: 24, width: 5, cover: 2, jitter: 18 }], { base: v(100) });
    p.fill(poly([[55, 36], [83, 176], [27, 176]]), (x) => v(lerp(120, 40, (x - 27) / 56)), (x) => 1.57 + (x - 55) * 0.006, [{ len: 50, width: 11, cover: 4, jitter: 9 }, { len: 26, width: 5, cover: 2, jitter: 16 }], { base: v(76) });
    p.fill(P2('M46 236 L46 210 Q55 194 64 210 L64 236 Z'), () => v(14), () => 1.57, [{ len: 20, width: 6, cover: 4, jitter: 5 }], { base: v(14) });
    p.line([[55, 40], [56, 8]], 4, v(34), { taper: 1 }); p.line([[45, 21], [67, 19]], 4, v(34), { taper: 1 });
    return p.c;
  },

  /** It stands very still, on its own post. */
  heron() {
    const p = new Painter(200, 420, 97);
    const g = (a, b, c, d) => (x, y) => mix(hex(a), hex(b), clamp(((x - c) / d)));
    p.line([[98, 214], [100, 262], [98, 302]], 6, hex('#6e6a4e'), { taper: 1 }); p.line([[112, 212], [110, 262], [113, 303]], 6, hex('#5c5842'), { taper: 1 });
    const body = spline([[72, 120], [104, 108], [136, 138], [158, 196], [150, 224], [118, 218], [86, 196], [68, 158]], true);
    p.fill(body, (x, y) => ramp([[0, '#d7d9d0'], [0.4, '#94a3a6'], [1, '#4a5a62']], (x - 66) / 90 * 0.7 + (y - 108) / 116 * 0.4), () => 1.1, [{ len: 46, width: 12, cover: 4, jitter: 9 }, { len: 34, width: 5, cover: 2, jitter: 20 }], { base: hex('#8797a0') });
    const neck = spline([[70, 156], [80, 116], [64, 84], [74, 52], [92, 44], [96, 60], [84, 80], [100, 112], [96, 160]], true);
    p.fill(neck, g('#eceadd', '#9aa7a8', 64, 34), () => 1.4, [{ len: 32, width: 9, cover: 4, jitter: 8 }], { base: hex('#ccd0c8') });
    const head = spline([[58, 52], [74, 36], [98, 40], [100, 54], [80, 62], [60, 58]], true);
    p.fill(head, () => hex('#e2e2d6'), () => 0.1, [{ len: 24, width: 7, cover: 4, jitter: 9 }], { base: hex('#d6d8cc') });
    p.line([[64, 54], [36, 60], [10, 68]], 9, hex('#b9914a'), { taper: 0.2 });
    p.line([[78, 42], [104, 42], [132, 56]], 6, hex('#232a2e'), { taper: 0.2 });
    p.g.fillStyle = '#f0c94a'; p.g.beginPath(); p.g.arc(76, 49, 4, 0, 7); p.g.fill(); p.g.fillStyle = '#111'; p.g.beginPath(); p.g.arc(75.4, 49, 2, 0, 7); p.g.fill();
    return p.c;
  },

  heronpost() {
    const p = new Painter(200, 420, 98);
    post(p, 104, 300, 416, 34, [[0, '#26302f'], [0.4, '#7d735f'], [1, '#232c2c']]);
    return p.c;
  },

  reeds() {
    const W = 420, H = 900, p = new Painter(W, H, 101);
    const blade = (x, h, bend, w, col) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([x + bend * t ** 2.2, H + 10 - h * t]); } p.line(pts, w, col, { taper: 0.12, jitter: 12 }); return pts.at(-1); };
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 26; i++) {
      const q = p.r() ** 1.5, x = 10 + q * 300, h = (420 + p.r() * 330) * (1 - q * 0.55) * (0.8 + layer * 0.1);
      blade(x, h, 20 + p.r() * 120, 15 - layer * 2, mix(hex(['#2c3d33', '#4d6342', '#8b9355'][layer]), hex('#b7a35c'), p.r() * 0.35));
    }
    for (const [x, h, b] of [[60, 800, 74], [118, 660, 60], [30, 690, 30], [190, 520, 70]]) {
      const e = blade(x, h, b, 9, hex('#6f7a48')); const [ex, ey] = e;
      const c = spline([[ex - 14, ey + 96], [ex - 13, ey + 30], [ex + 1, ey + 8], [ex + 15, ey + 30], [ex + 9, ey + 98]], true);
      p.fill(c, (px) => ramp([[0, '#4a2f1f'], [0.4, '#93603a'], [1, '#3a251a']], (px - ex + 14) / 28), () => 1.5, [{ len: 30, width: 8, cover: 5, jitter: 10 }], { base: hex('#6b4329') });
    }
    return p.c;
  },

  bobber(top = '#d8432e') {
    const p = new Painter(96, 170, 111);
    p.line([[48, 4], [48, 50]], 8, hex('#e9e0c4'), { taper: 1 });
    const c = spline([[48, 40], [74, 58], [78, 88], [62, 118], [48, 126], [34, 118], [18, 88], [22, 58]], true);
    p.fill(c, (x, y) => { const s = ramp([[0, '#fff2d8'], [0.5, '#ffffff'], [1, '#9c9a8c']], (x - 18) / 60).map((v) => v / 255), b = y < 86 ? hex(top) : hex('#f2e8cc'); return b.map((v, i) => v * s[i]); }, () => 0.1, [{ len: 34, width: 10, cover: 5, jitter: 8 }, { len: 18, width: 5, cover: 2, jitter: 12 }], { base: hex(top) });
    p.g.fillStyle = 'rgba(255,250,235,.75)'; p.g.beginPath(); p.g.ellipse(36, 64, 5, 8, 0.4, 0, 7); p.g.fill();
    p.line([[48, 122], [48, 160]], 7, hex('#cbbd96'), { taper: 1 });
    return p.c;
  },

  /** Home-screen icon: the float, and the thing that is not its reflection. */
  icon() {
    const N = 512, p = new Painter(N, N, 141), all = poly([[0, 0], [N, 0], [N, N], [0, N]]);
    p.fill(all, (x, y) => { const t = y / N, d = Math.hypot(x - 330, (y - 150) * 1.1) / 260; let c = t < 0.42 ? ramp([[0, '#35506a'], [0.6, '#a57f86'], [1, '#f0a06c']], t / 0.42) : ramp([[0, '#c98a6c'], [0.25, '#4a5f6c'], [1, '#12303a']], (t - 0.42) / 0.58); return mix(c, hex('#ffd9a4'), 0.5 * smooth(1, 0, d) * (t < 0.42 ? 1 : 0.5)); }, () => 0, [{ len: 190, width: 34, cover: 4, jitter: 6, wander: 0.03 }, { len: 120, width: 18, cover: 2, jitter: 10, wander: 0.03 }], { base: hex('#4a5f6c') });
    p.g.save(); p.g.globalAlpha = 0.75; p.g.translate(256, 418); p.g.scale(0.62, 0.42); p.g.drawImage(SCENE.shade(), -350, -120); p.g.restore();
    p.g.strokeStyle = 'rgba(255,236,204,.75)'; p.g.lineWidth = 7; for (const k of [1, 1.55]) { p.g.globalAlpha = 1.2 - k * 0.6; p.g.beginPath(); p.g.ellipse(256, 318, 92 * k, 24 * k, 0, 0, 7); p.g.stroke(); } p.g.globalAlpha = 1;
    const b = SCENE.bobber(); p.g.drawImage(b, 0, 0, 96, 112, 256 - 84, 126, 168, 196);
    const small = new Painter(256, 256); small.g.drawImage(p.c, 0, 0, 256, 256);
    return small.c;
  },

  /** A fish seen from above, through water. Pure shape: the game darkens and bends it. Faces left. */
  shade() {
    const W = 700, H = 240, p = new Painter(W, H, 131), c = 120, k = (v) => [v, v, v];
    const f = [{ len: 90, width: 24, cover: 3, jitter: 4 }, { len: 50, width: 12, cover: 2, jitter: 5 }];
    p.g.filter = 'blur(3px)';
    for (const s of [-1, 1]) p.fill(spline([[190, c + s * 40], [236, c + s * 92], [292, c + s * 104], [276, c + s * 62], [262, c + s * 34]], true), () => k(26), () => s * 0.9, f, { base: k(26) });
    p.fill(spline([[560, c], [628, c - 40], [690, c - 58], [664, c], [690, c + 52], [626, c + 36]], true), () => k(26), () => 0, f, { base: k(26) });
    p.fill(spline([[22, c], [48, c - 36], [130, c - 58], [230, c - 56], [380, c - 34], [520, c - 12], [600, c], [520, c + 12], [380, c + 34], [230, c + 56], [130, c + 58], [48, c + 36]], true), () => k(20), () => 0, f, { base: k(20) });
    return p.c;
  },

  /** Four loose dabs in a row: spray, sparks, motes, foam. White, tinted in play. */
  dabs() {
    const p = new Painter(512, 128, 121);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 16 + k * 5; i++) { const a = p.r() * 6.28, q = p.r() * (k === 1 ? 14 : 24); p.stroke(64 + k * 128 + Math.cos(a) * q, 64 + Math.sin(a) * q, k === 2 ? 0 : p.r() * 3, 40 + p.r() * 24, 14 + p.r() * 14, [255, 255, 255], 0.7, 0.3); }
    return p.c;
  },
};
