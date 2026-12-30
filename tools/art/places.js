import { Painter, spline, ramp, mix, hex, smooth, clamp } from './painter.js';
import { mug, poly, post, SCENE } from './scene.js';

/* The other places on the lake, a bottle, and the map. */
const lerp = (a, b, t) => a + (b - a) * t;
const OAK = [[0, '#3e3b35'], [0.35, '#6d6353'], [0.7, '#9a8a6e'], [1, '#c4b08b']];

/** Straight lines in short steps, so the brush does not run past the ends. */
Painter.prototype.rule = function (a, b, w, c, o) { const n = 14, d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(0.12, 4 / d); this.line(Array.from({ length: n + 1 }, (_, i) => { const t = k + (1 - 2 * k) * i / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }), w, c, { taper: 1, ...o }); };

/** Runs of short strokes: grass, weed and reeds. */
function reedBank(p, x0, x1, base, h, n, cols, lean = 0) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, p.r()), hh = h * (0.55 + p.r() * 0.45), b = (p.r() - 0.4) * h * 0.22 + lean * hh, pts = [];
    for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push([x + b * t * t, base - hh * t]); }
    p.line(pts, 5 + p.r() * 5, mix(hex(cols[Math.floor(p.r() * cols.length)]), hex('#c2ad68'), p.r() * 0.3), { taper: 0.15, jitter: 14 });
  }
}

Object.assign(SCENE, {
  /** Reed Beds: a run of duckboards. The lamp stake is where the dock's was. */
  walk() {
    const W = 1200, H = 860, p = new Painter(W, H, 171), top = 520;
    const X = (u, y) => { const k = (y - top) / (H - top); return lerp(600, 560, k) + (u - 0.5) * lerp(560, 1240, k); };
    p.fill(poly([[X(0, top) - 20, top + 26], [X(0, top), top - 6], [X(1, top), top - 6], [X(1, top) + 20, top + 26]]), () => hex('#141d1d'), () => 0, [{ len: 140, width: 12, cover: 3, jitter: 5 }], { base: hex('#141d1d') });
    let y = top, i = 0;
    while (y < H) {
      const h = 46 + (y - top) * 0.2, y1 = y + h, tilt = (p.r() - 0.5) * 12, tone = 0.3 + p.r() * 0.4, seed = i * 9.1, o = (p.r() - 0.5) * 40, o2 = (p.r() - 0.5) * 40;
      const edge = poly([[X(0, y) - o, y + tilt], [X(1, y) + o2, y - tilt], [X(1, y1) + o2, y1 - 9 - tilt], [X(0, y1) - o, y1 - 9 + tilt]]);
      p.g.fillStyle = '#141918'; p.g.fill(poly([[X(0, y) + 12, y - 2], [X(1, y) - 12, y - 2], [X(1, y1) - 12, y1 + 4], [X(0, y1) + 12, y1 + 4]]));
      p.fill(edge, (px, py) => { const v = (py - y) / h, n = p.noise(px * 0.007 + seed, py * 0.1 + seed); let c = ramp(OAK, clamp(tone + (n - 0.5) * 0.8 + 0.15 * smooth(0.35, 0, v) - 0.3 * smooth(0.75, 1, v))); return mix(c, hex('#50694e'), 0.6 * smooth(0.5, 0.74, p.noise(px * 0.012 + 11, py * 0.02 + seed))); }, () => tilt * -0.003, [{ len: 170, width: 19, cover: 3.2, jitter: 8, wander: 0.03 }, { len: 120, width: 7, cover: 2, jitter: 16, wander: 0.03 }], { base: hex('#6a6152') });
      p.rule([X(0, y) + 20, y + tilt + 3], [X(1, y) - 20, y - tilt + 3], 4, [214, 196, 158], { taper: 1, alpha: 0.35, core: false });
      y = y1; i++;
    }
    const timber = [[0, '#2b2d2a'], [0.25, '#8d7f67'], [0.45, '#a89778'], [0.75, '#5e5648'], [1, '#26302f']];
    post(p, 180, 100, 760, 40, timber); post(p, 985, 470, 700, 46, timber, 5);
    p.line([[196, 128], [232, 118], [266, 122], [284, 140], [282, 160]], 10, hex('#2b2f2f'), { taper: 0.8 });
    reedBank(p, -40, 250, 880, 520, 60, ['#2c3d33', '#4d6342', '#7c8a4e'], 0.06); reedBank(p, 1010, 1240, 880, 440, 46, ['#2c3d33', '#4d6342', '#8b9355'], -0.1);
    return p.c;
  },

  /** The boat, from the middle seat, looking over the bow. */
  bow() {
    const W = 1200, H = 860, p = new Painter(W, H, 172), g = p.g;
    const L = (t) => [lerp(588, -60, Math.pow(t, 0.62)), lerp(372, 900, t)], R = (t) => [lerp(612, 1260, Math.pow(t, 0.62)), lerp(372, 900, t)];
    const side = (f, n = 26) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    // Shadow on the water, then the inside of the hull.
    g.save(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(12,20,22,.55)'; g.fill(poly([...side(L).map(([x, y]) => [x - 26, y + 6]), ...side(R).reverse().map(([x, y]) => [x + 26, y + 6])])); g.restore();
    const hull = poly([...side(L), ...side(R).reverse()]);
    p.fill(hull, (x, y) => { const k = clamp((y - 372) / 528), half = 640 * Math.pow(Math.max(0.001, k), 0.62), v = (x - 600) / half, plank = (Math.abs(v) * 6 + p.noise(x * 0.004, y * 0.01) * 0.3) % 1; let c = ramp([[0, '#22332f'], [0.4, '#3f5f55'], [0.75, '#6b8a74'], [1, '#93a987']], clamp(0.2 + Math.abs(v) * 0.45 + (v < 0 ? -0.08 : 0.12) + (p.noise(x * 0.01, y * 0.03) - 0.5) * 0.5)); c = mix(c, hex('#8c7a5c'), 0.75 * smooth(0.6, 0.72, p.noise(x * 0.012 + 7, y * 0.02))); return mix(c, hex('#101a19'), 0.65 * smooth(0.1, 0, plank) + 0.25 * smooth(0.5, 0, Math.abs(v))); }, (x, y) => Math.atan2(1, (x - 600) * 0.0028) * (x < 600 ? 1 : 1), [{ len: 130, width: 20, cover: 3.4, jitter: 8, wander: 0.08 }, { len: 90, width: 8, cover: 2, jitter: 15, wander: 0.08 }], { base: hex('#3c554c') });
    // Ribs.
    for (const t of [0.24, 0.42, 0.62, 0.84]) { const a = L(t), b = R(t), pts = []; for (let i = 0; i <= 22; i++) { const q = i / 22; pts.push([lerp(a[0], b[0], q), a[1] + Math.sin(q * Math.PI) * (40 + t * 90)]); } p.line(pts, 15 + t * 12, hex('#54482f'), { taper: 1, jitter: 18 }); p.line(pts.map(([x, y]) => [x, y - 5 - t * 4]), 5, hex('#b09a6a'), { taper: 1, alpha: 0.7 }); }
    // The small seat in the bow, with a rope on it.
    const s0 = L(0.3), s1 = R(0.3), t0 = L(0.4), t1 = R(0.4);
    p.fill(poly([s0, s1, t1, t0]), (x, y) => ramp(OAK, clamp(0.55 + (p.noise(x * 0.007, y * 0.1) - 0.5) * 0.8)), () => 0, [{ len: 160, width: 18, cover: 3.4, jitter: 8, wander: 0.03 }, { len: 110, width: 6, cover: 2, jitter: 16, wander: 0.03 }], { base: hex('#7d6f58') });
    p.rule([t0[0] + 14, t0[1] + 7], [t1[0] - 14, t1[1] + 7], 15, hex('#3d3527'));
    for (let k = 5; k > 0; k--) { const pts = []; for (let q = 0; q <= 26; q++) { const a = q / 26 * 6.3; pts.push([690 + Math.cos(a) * (18 + k * 15), 560 - k * 3 + Math.sin(a) * (5 + k * 5)]); } p.line(pts, 14, hex(k % 2 ? '#a38c60' : '#bfa676'), { taper: 1, jitter: 26 }); }
    // Gunwales.
    for (const f of [L, R]) { const pts = side(f); p.line(pts, 20, hex('#4b3a24'), { taper: 2.1, jitter: 10 }); p.line(pts.map(([x, y]) => [x, y - 6]), 11, hex('#a98c5a'), { taper: 2.1, jitter: 20 }); p.line(pts.map(([x, y]) => [x, y - 11]), 3, hex('#e2cd9c'), { taper: 2, alpha: 0.6 }); }
    p.fill(spline([[572, 366], [600, 340], [628, 366], [622, 408], [600, 424], [578, 408]], true), (x) => ramp(OAK, clamp((640 - x) / 90)), () => 1.5, [{ len: 40, width: 12, cover: 4, jitter: 10 }], { base: hex('#8a7a5e') });
    p.g.strokeStyle = '#2b2f2f'; p.g.lineWidth = 6; p.g.beginPath(); p.g.arc(600, 398, 15, 0, 7); p.g.stroke();
    // Iron crook for the lamp, in the same place it always is.
    p.line([[150, 720], [168, 500], [180, 300], [186, 170], [204, 126], [240, 112], [272, 122], [284, 142], [282, 160]], 13, hex('#2b2f2f'), { taper: 0.75 }); p.line([[163, 520], [175, 320], [182, 180]], 3, hex('#8d958c'), { taper: 1, alpha: 0.6 });
    mug(p, 500, 468);
    return p.c;
  },

  /** Drowned Chapel: what still shows. */
  chapel() {
    const W = 900, H = 900, p = new Painter(W, H, 173), base = 880;
    const stone = (x, y, lit) => { const n = p.noise(x * 0.02, y * 0.03); let c = ramp([[0, '#39423f'], [0.4, '#6f7468'], [0.75, '#a09d86'], [1, '#c6bd9e']], clamp(lit + (n - 0.5) * 0.7)); return mix(c, hex('#26382f'), 0.85 * smooth(base - 190, base - 20, y + p.noise(x * 0.03, 4) * 60)); };
    const S = [{ len: 58, width: 20, cover: 3.4, jitter: 10, wander: 0.12 }, { len: 34, width: 8, cover: 2, jitter: 18, wander: 0.12 }];
    // Nave roof running away behind, most of its slates still on.
    p.fill(poly([[400, 560], [790, 610], [890, base], [380, base]]), (x, y) => { const row = Math.floor((y - x * 0.13) / 26), n = p.noise(x * 0.04 + row * 3, row); if (p.noise(x * 0.012 + 3, y * 0.014) > 0.7) return hex('#12191a'); return mix(ramp([[0, '#28323a'], [0.5, '#4b5862'], [1, '#76838a']], clamp(0.4 + (n - 0.5) * 1.1)), hex('#2c3d33'), 0.8 * smooth(base - 150, base, y)); }, () => 0.13, [{ len: 46, width: 20, cover: 3.6, jitter: 9, wander: 0.05 }, { len: 34, width: 6, cover: 1.6, jitter: 18, wander: 0.05 }], { base: hex('#39454e') });
    p.line([[402, 557], [460, 565], [530, 575], [600, 584], [670, 594], [740, 604], [784, 611]], 17, hex('#7d8480'), { taper: 0.9 });
    // Tower.
    p.fill(poly([[196, 372], [420, 372], [430, base], [186, base]]), (x, y) => stone(x, y, lerp(0.85, 0.2, (x - 190) / 240)), () => 0, S, { base: hex('#6f7468') });
    for (let i = 0; i < 90; i++) { const x = 200 + p.r() * 216, y = 390 + p.r() * 480; p.rule([x, y], [x + 26 + p.r() * 24, y + 1], 2.6, hex('#2b3331'), { taper: 1, alpha: 0.45, core: false }); }
    // Broken spire: one side stands, the other is ribs.
    p.fill(poly([[186, 376], [300, 34], [318, 60], [352, 190], [332, 214], [384, 300], [368, 322], [430, 376]]), (x, y) => ramp([[0, '#252f36'], [0.5, '#4c5963'], [1, '#7f8b8d']], clamp(lerp(0.85, 0.1, (x - 210) / 200) + (p.noise(x * 0.05, y * 0.08) - 0.5) * 0.5)), (x) => 1.2 + (x - 300) * 0.002, S, { base: hex('#3d4952') });
    p.line([[300, 40], [322, 90], [346, 145], [370, 200], [392, 262], [412, 320], [428, 366]], 10, hex('#3b3328'), { taper: 1 }); p.rule([352, 190], [382, 236], 8, hex('#3b3328'), { taper: 1 }); p.rule([300, 46], [298, 6], 7, hex('#22282a'), { taper: 1 }); p.rule([284, 20], [314, 18], 6, hex('#22282a'), { taper: 1 });
    // Belfry. The bell is not in it.
    for (const x of [250, 352]) { const d = new Path2D(`M${x - 32} 560 L${x - 32} 462 Q${x} 408 ${x + 32} 462 L${x + 32} 560 Z`); p.fill(d, () => hex('#0d1416'), () => 1.57, [{ len: 40, width: 14, cover: 4, jitter: 4 }], { base: hex('#0d1416') }); const arc = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 + i / 12); arc.push([x + Math.cos(a) * 38, 466 + Math.sin(a) * 46]); } p.line(arc, 10, hex('#b2ab90'), { taper: 1, alpha: 0.8 }); }
    p.rule([226, 456], [376, 456], 8, hex('#3b3328'), { taper: 1 }); p.line([[300, 458], [302, 490], [298, 520]], 4, hex('#a38c60'), { taper: 1 });
    p.rule([190, 640], [428, 640], 13, hex('#a39e86'), { taper: 1, alpha: 0.75 });
    // Weed to the high-water mark.
    for (let i = 0; i < 120; i++) { const x = 186 + p.r() * 640, y = base - 20 - p.r() * 110; p.stroke(x, y, 1.4 + p.r() * 0.4, 44, 10, mix(hex('#22362b'), hex('#5e7444'), p.r()), 0.85); }
    return p.c;
  },

  /** Apple tree, in a mile of water. */
  apple() {
    const W = 640, H = 620, p = new Painter(W, H, 174);
    const bough = (a, b, c, w) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, q = 1 - t; pts.push([q * q * a[0] + 2 * q * t * b[0] + t * t * c[0], q * q * a[1] + 2 * q * t * b[1] + t * t * c[1]]); } p.line(pts, w, hex('#4a4136'), { taper: 0.3, jitter: 14 }); p.line(pts.map(([x, y]) => [x - w * 0.2, y - w * 0.1]), w * 0.3, hex('#93866c'), { taper: 0.3, alpha: 0.6 }); };
    const leaf = (n, cx, cy, rx, ry, dark) => { for (let i = 0; i < n; i++) { const a = p.r() * 6.283, q = Math.sqrt(p.r()), x = cx + Math.cos(a) * q * rx, y = cy + Math.sin(a) * q * ry; p.stroke(x, y, p.r() * 3.14, 30 + p.r() * 24, 13 + p.r() * 9, mix(hex(dark ? '#22382a' : '#5f7a3e'), hex(dark ? '#3e5a35' : '#b9b35c'), clamp((cy + ry - y) / (2 * ry)) * p.r() * 1.3), 0.95); } };
    const blobs = [[180, 220, 130, 100], [320, 140, 150, 110], [470, 220, 130, 96], [330, 260, 170, 86], [110, 310, 74, 50], [550, 300, 70, 52]];
    for (const [x, y, a, b] of blobs) leaf(110, x, y + 12, a, b, true);
    bough([330, 620], [300, 480], [310, 380], 44); bough([310, 420], [230, 360], [140, 250], 24); bough([312, 400], [400, 350], [500, 230], 24); bough([310, 390], [310, 280], [330, 150], 22); bough([180, 320], [120, 320], [96, 300], 12); bough([440, 310], [520, 320], [560, 296], 12);
    for (const [x, y, a, b] of blobs) leaf(95, x, y - 8, a * 0.94, b * 0.9, false);
    for (let i = 0; i < 26; i++) { const [cx, cy, a, b] = blobs[i % 6], x = cx + (p.r() - 0.5) * a * 1.6, y = cy + (p.r() - 0.25) * b * 1.3; p.glow(x + 3, y + 5, 15, [16, 24, 18], 0.6); p.g.fillStyle = i % 5 ? '#b8402c' : '#cf8a3c'; p.g.beginPath(); p.g.arc(x, y, 10, 0, 7); p.g.fill(); p.stroke(x - 2, y - 3, 0.6, 15, 6, [238, 150, 104], 0.8); p.g.strokeStyle = '#2a2218'; p.g.lineWidth = 2; p.g.beginPath(); p.g.moveTo(x, y - 9); p.g.lineTo(x + 3, y - 15); p.g.stroke(); }
    return p.c;
  },

  /** A street lamp. The street is some way down. */
  streetlamp() {
    const p = new Painter(160, 640, 175), g = p.g;
    p.rule([80, 190], [80, 636], 15, hex('#28322f'), { taper: 1 }); p.rule([76, 190], [76, 630], 4, hex('#7f8a7c'), { taper: 1, alpha: 0.65 });
    for (const [y, w] of [[206, 34], [236, 24], [470, 30], [486, 38]]) p.rule([80 - w / 2, y], [80 + w / 2, y], 11, hex('#3a4642'), { taper: 1 });
    p.rule([44, 222], [116, 222], 7, hex('#2c3633'), { taper: 1 });
    p.fill(new Path2D('M52 92 L108 92 L98 186 L62 186 Z'), (x, y) => ramp([[0, '#fffbe6'], [0.45, '#ffe3a0'], [1, '#d99a4c']], Math.hypot((x - 80) / 30, (y - 146) / 60)), () => 1.57, [{ len: 34, width: 11, cover: 5, jitter: 9 }], { base: hex('#ffdf9a') });
    for (const [a, b] of [[52, 62], [80, 80], [108, 98]]) p.rule([a, 92], [b, 186], a === 80 ? 3 : 6, hex('#27302e'), { taper: 1 });
    p.fill(new Path2D('M42 94 L80 44 L118 94 Z'), (x) => ramp([[0, '#59655e'], [0.5, '#37423f'], [1, '#1d2625']], (x - 42) / 76), () => 0.2, [{ len: 30, width: 9, cover: 4, jitter: 9 }], { base: hex('#37423f') });
    p.rule([80, 48], [80, 22], 7, hex('#27302e'), { taper: 1 }); g.fillStyle = '#4a5650'; g.beginPath(); g.arc(80, 22, 7, 0, 7); g.fill(); p.rule([58, 188], [102, 188], 9, hex('#27302e'), { taper: 1 });
    return p.c;
  },

  /** Letters, by the only post there is. */
  bottle() {
    const p = new Painter(300, 150, 176), g = p.g;
    g.save(); g.translate(150, 82); g.rotate(-0.16);
    const o = new Painter(300, 150, 177), b = spline([[24, 75], [34, 40], [70, 32], [168, 32], [196, 52], [216, 60], [262, 61], [262, 89], [216, 90], [196, 98], [168, 118], [70, 118], [34, 110]], true);
    o.fill(b, (x, y) => ramp([[0, '#c6dcae'], [0.25, '#7ba27c'], [0.6, '#3c6853'], [1, '#1e4038']], (y - 30) / 90), () => 0, [{ len: 60, width: 14, cover: 4, jitter: 9 }], { base: hex('#4a7a62') });
    o.g.globalAlpha = 0.85; o.fill(poly([[62, 58], [180, 62], [178, 96], [64, 92]]), (x, y) => ramp([[0, '#fbf0cf'], [0.6, '#e2cf9f'], [1, '#a88f60']], (y - 56) / 40), () => 0.03, [{ len: 50, width: 9, cover: 4, jitter: 8 }], { base: hex('#e6d5a8') }); o.g.globalAlpha = 1; o.rule([104, 60], [108, 95], 6, hex('#a3442f'), { taper: 1 });
    o.line([[52, 46], [110, 42], [166, 44]], 9, hex('#f3fbe4'), { taper: 0.5, alpha: 0.75 }); o.rule([212, 66], [254, 67], 5, hex('#f3fbe4'), { taper: 0.6, alpha: 0.7 });
    o.fill(poly([[254, 58], [284, 62], [284, 88], [254, 92]]), (x, y) => ramp([[0, '#dcb984'], [1, '#7d5b34']], (y - 58) / 34), () => 1.5, [{ len: 20, width: 7, cover: 4, jitter: 16 }], { base: hex('#b08c5a') });
    g.drawImage(o.c, -150, -75); g.restore(); return p.c;
  },

  /** The lake from above, on old paper. Names are written by the game. */
  map() {
    const { SHORE, LANDMARKS, MAP_H } = window.WORLD, W = 1000, H = W * MAP_H, p = new Painter(W, H, 178), at = ([x, y]) => [x * W, y * W], all = poly([[0, 0], [W, 0], [W, H], [0, H]]);
    p.fill(all, (x, y) => { const e = Math.min(x, y, W - x, H - y) / W, n = p.noise(x * 0.006, y * 0.006); return mix(mix(hex('#e6d5ab'), hex('#cdb684'), n), hex('#93784a'), 0.55 * smooth(0.09, 0, e)); }, (x, y) => p.noise(x * 0.002, y * 0.002) * 3, [{ len: 190, width: 48, cover: 3, jitter: 6 }, { len: 90, width: 18, cover: 1.4, jitter: 9 }], { base: hex('#dcc797') });
    const pts = SHORE.map(at), lake = spline(pts, true), shoreAt = (x, y) => { let d = 9; for (let i = 0, j = SHORE.length - 1; i < SHORE.length; j = i++) { const [ax, ay] = SHORE[i], [bx, by] = SHORE[j], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); d = Math.min(d, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return d; };
    // Woods and fields round the edge.
    const inside = p.mask(lake);
    for (let i = 0, n = 0; n < 420 && i < 9000; i++) { const x = p.r() * W, y = p.r() * H; if (inside(x, y) || shoreAt(x / W, y / W) < 0.028 || p.noise(x * 0.012, y * 0.012) < 0.44 || LANDMARKS.some((l) => Math.hypot(l.at[0] * W - x, l.at[1] * W - y) < 84)) continue; n++; for (let k = 0; k < 5; k++) p.stroke(x + (p.r() - 0.5) * 14, y - p.r() * 16, p.r() * 3, 19, 10, mix(hex('#5d6f45'), hex('#a3a05c'), p.r()), 0.85); p.rule([x, y + 4], [x, y + 12], 3, hex('#6b5636'), { taper: 1 }); }
    p.fill(lake, (x, y) => { const d = shoreAt(x / W, y / W), n = p.noise(x * 0.01, y * 0.013); return ramp([[0, '#bccaa6'], [0.18, '#8fb0a0'], [0.5, '#5f8f90'], [1, '#3d6f7a']], clamp(d * 3.6 + (n - 0.5) * 0.25)); }, (x, y) => (p.noise(x * 0.004, y * 0.004) - 0.5) * 0.9, [{ len: 120, width: 24, cover: 3.4, jitter: 6 }, { len: 60, width: 9, cover: 1.6, jitter: 11 }], { base: hex('#6d9995') });
    for (const [k, a] of [[0.012, 0.5], [0.026, 0.3], [0.042, 0.16]]) { p.g.save(); p.g.clip(lake); p.g.strokeStyle = `rgba(38,62,66,${a})`; p.g.lineWidth = 2.5; const c = [0.49 * W, 0.66 * W]; p.g.stroke(spline(pts.map(([x, y]) => { const l = Math.hypot(c[0] - x, c[1] - y); return [x + (c[0] - x) / l * k * W * 1.15, y + (c[1] - y) / l * k * W * 1.15]; }), true)); p.g.restore(); }
    p.line([...Array(121)].map((_, i) => { const n = pts.length, f = i / 120 * n, a = Math.floor(f), t = f - a, P = (q) => pts[(a + q + n) % n], h = (q) => 0.5 * (2 * P(0)[q] + (P(1)[q] - P(-1)[q]) * t + (2 * P(-1)[q] - 5 * P(0)[q] + 4 * P(1)[q] - P(2)[q]) * t * t + (3 * P(0)[q] - P(-1)[q] - 3 * P(1)[q] + P(2)[q]) * t ** 3); return [h(0), h(1)]; }), 6, hex('#3b3a2c'), { taper: 1, jitter: 20 });
    // Small ink drawings of each landmark.
    const ink = hex('#33291c'), draw = {
      dock: (x, y) => { for (let k = 0; k < 4; k++) p.rule([x - 16, y - 34 + k * 14], [x + 16, y - 34 + k * 14], 9, hex('#7d6648'), { taper: 1 }); p.rule([x - 18, y - 40], [x - 18, y + 20], 5, ink, { taper: 1 }); p.rule([x + 18, y - 40], [x + 18, y + 20], 5, ink, { taper: 1 }); },
      willow: (x, y) => { p.line([[x, y + 26], [x - 3, y], [x, y - 18]], 9, ink, { taper: 0.6 }); for (let k = 0; k < 20; k++) { const a = -2.9 + k * 0.14; p.line([[x, y - 22], [x + Math.cos(a) * 24, y - 30 + Math.sin(a) * 12], [x + Math.cos(a) * 34, y + 8 + p.r() * 14]], 5, mix(hex('#5e7440'), hex('#a9a95a'), p.r()), { taper: 0.4 }); } },
      mill: (x, y) => { house(x, y, 40, 34, '#a08a68'); p.rule([x - 34, y - 34], [x + 34, y + 10], 6, ink, { taper: 1 }); p.rule([x + 34, y - 34], [x - 34, y + 10], 6, ink, { taper: 1 }); },
      house: (x, y) => { house(x, y, 46, 30, '#8d8474'); p.g.fillStyle = '#231d18'; p.g.fillRect(x - 13, y - 4, 8, 10); p.g.fillRect(x + 5, y - 4, 8, 10); },
      quarry: (x, y) => { p.line([[x - 48, y + 20], [x - 36, y - 16], [x - 8, y - 14], [x, y + 2], [x + 26, y + 4], [x + 46, y + 20]], 9, hex('#6f6656'), { taper: 1 }); for (let k = 0; k < 14; k++) p.stroke(x - 34 + p.r() * 66, y + p.r() * 14, 1.2, 20, 7, mix(hex('#a89c82'), hex('#6f6656'), p.r()), 0.9); },
      pines: (x, y) => { for (const d of [-17, 17]) { p.rule([x + d, y + 26], [x + d, y], 6, ink, { taper: 1 }); for (let k = 0; k < 6; k++) p.line([[x + d - 5 - k * 3, y - 30 + k * 8], [x + d, y - 36 + k * 8], [x + d + 5 + k * 3, y - 30 + k * 8]], 8, hex('#3f5a3c'), { taper: 1 }); } },
      boathouse: (x, y) => { house(x, y, 44, 24, '#8a5f43'); p.g.fillStyle = '#20282a'; p.g.beginPath(); p.g.arc(x, y + 14, 11, Math.PI, 0); p.g.fill(); },
      pump: (x, y) => { house(x, y, 30, 34, '#9a6a4c'); p.rule([x + 21, y + 14], [x + 21, y - 42], 9, hex('#6e4a36'), { taper: 1 }); },
      post: (x, y) => { p.rule([x, y + 16], [x, y - 12], 8, ink, { taper: 1 }); p.line([[x, y - 12], [x + 5, y - 26], [x - 2, y - 36], [x - 14, y - 32]], 5, hex('#6d7a80'), { taper: 0.6 }); },
      steeple: (x, y) => { p.g.fillStyle = '#7a776a'; p.g.fillRect(x - 12, y - 8, 24, 26); p.fill(poly([[x - 15, y - 8], [x, y - 52], [x + 15, y - 8]]), () => hex('#4d5a62'), () => 1.4, [{ len: 20, width: 8, cover: 4, jitter: 12 }], { base: hex('#4d5a62') }); p.rule([x - 26, y + 20], [x + 26, y + 20], 5, [220, 228, 208], { taper: 1, alpha: 0.8 }); },
    };
    function house(x, y, w, h, col) { p.fill(poly([[x - w / 2, y - h * 0.4], [x + w / 2, y - h * 0.4], [x + w / 2, y + h * 0.5], [x - w / 2, y + h * 0.5]]), () => hex(col), () => 0, [{ len: 24, width: 9, cover: 4, jitter: 12 }], { base: hex(col) }); p.fill(poly([[x - w * 0.62, y - h * 0.36], [x - w * 0.2, y - h * 1.1], [x + w * 0.2, y - h * 1.1], [x + w * 0.62, y - h * 0.36]]), () => hex('#4d3d30'), () => 0.1, [{ len: 24, width: 8, cover: 4, jitter: 12 }], { base: hex('#4d3d30') }); }
    for (const l of LANDMARKS) { const [x, y] = at(l.at); p.glow(x, y, 70, [236, 222, 184], inside(x, y) ? 0 : 0.8); p.g.save(); p.g.translate(x, y); p.g.scale(1.5, 1.5); draw[l.id](0, 0); p.g.restore(); }
    // Compass.
    p.rule([905, 1255], [905, 1165], 6, ink, { taper: 0.3 }); p.rule([868, 1212], [942, 1212], 4, ink, { taper: 0.4 }); p.fill(poly([[905, 1150], [917, 1186], [893, 1186]]), () => ink, () => 1.5, [{ len: 16, width: 6, cover: 5, jitter: 6 }], { base: ink });
    return p.c;
  },

  /** Mist to lay over water nobody has rowed. */
  mist() {
    const p = new Painter(256, 256, 179), g = p.g;
    for (let i = 0; i < 70; i++) { const a = p.r() * 6.283, q = Math.pow(p.r(), 0.7) * 72; p.stroke(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, (p.r() - 0.5) * 0.8, 90, 34, mix([226, 215, 182], [240, 232, 206], p.r()), 0.55, 0.35); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(128, 128, 30, 128, 128, 126); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 256, 256);
    return p.c;
  },
});
export { SCENE };
