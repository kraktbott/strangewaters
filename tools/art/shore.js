import { Painter, spline, ramp, mix, hex, smooth, clamp } from './painter.js';
import { SCENE, poly } from './scene.js';
import './places.js';

/* The shore, as seen from a boat pulled in close: seven places, three people, and what is lying about. */
const lerp = (a, b, t) => a + (b - a) * t;
const BIG = [{ len: 60, width: 20, cover: 3.4, jitter: 9, wander: 0.1 }, { len: 34, width: 8, cover: 2, jitter: 17, wander: 0.12 }];
const FINE = [{ len: 34, width: 11, cover: 4, jitter: 9 }, { len: 20, width: 5, cover: 1.6, jitter: 14 }];
const W = 900, H = 600, BASE = 575;

/** A grassy bank with a wet foot, and whatever grows on it. */
function bank(p, top, cols = ['#33452f', '#5f7440', '#a3a05c']) {
  const pts = [[14, BASE + 10], [40, top(40) + 30]]; for (let x = 70; x <= W - 70; x += 60) pts.push([x, top(x) + (p.r() - 0.5) * 10]); pts.push([W - 40, top(W - 40) + 30], [W - 14, BASE + 10]);
  p.fill(spline(pts, true), (x, y) => { const k = clamp((y - top(x)) / Math.max(30, BASE - top(x))), n = p.noise(x * 0.012, y * 0.02); return mix(ramp([[0, cols[2]], [0.35, cols[1]], [1, cols[0]]], clamp(k + (n - 0.5) * 0.7)), hex('#1c2a26'), 0.8 * smooth(0.72, 1, k)); }, (x) => Math.sin(x * 0.01) * 0.2, BIG, { base: hex(cols[1]) });
}
function tufts(p, x0, x1, y, h, n, cols = ['#3f5a3c', '#7c8a4e', '#b9b35c']) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, p.r()), yy = (typeof y === 'function' ? y(x) : y) + p.r() * 14, b = (p.r() - 0.5) * h * 0.7, pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([x + b * t * t, yy - h * (0.5 + p.r() * 0.1) * t]); } p.line(pts, 5, hex(cols[Math.floor(p.r() * cols.length)]), { taper: 0.2, jitter: 16 }); }
}
/** A wall, lit from the upper left. kind: board, brick, stone */
function wall(p, pts, cols, kind) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  p.fill(poly(pts), (x, y) => { const row = Math.floor((y - y0) / (kind === 'board' ? 17 : 13)), n = p.noise(x * (kind === 'board' ? 0.01 : 0.05) + row * 7, row * 3.1); return mix(ramp([[0, cols[0]], [0.5, cols[1]], [1, cols[2]]], clamp(lerp(0.72, 0.36, (x - x0) / (x1 - x0)) + (n - 0.5) * 0.75)), hex('#26332c'), 0.7 * smooth(y1 - 50, y1, y)); }, () => 0, kind === 'board' ? [{ len: 90, width: 15, cover: 3.4, jitter: 8, wander: 0.03 }, { len: 60, width: 5, cover: 1.6, jitter: 18, wander: 0.03 }] : [{ len: 28, width: 12, cover: 3.6, jitter: 13, wander: 0.04 }, { len: 18, width: 6, cover: 1.6, jitter: 20, wander: 0.05 }], { base: hex(cols[1]) });
}
function roof(p, pts, cols, slope = 0.05) {
  const y0 = Math.min(...pts.map((q) => q[1]));
  p.fill(poly(pts), (x, y) => { const row = Math.floor((y - y0 - x * slope) / 15), n = p.noise(x * 0.045 + row * 5, row * 2); return mix(ramp([[0, cols[0]], [0.5, cols[1]], [1, cols[2]]], clamp(0.5 + (n - 0.5) * 1.1)), hex('#50694e'), 0.55 * smooth(0.62, 0.8, p.noise(x * 0.014, y * 0.02 + 8))); }, () => slope, [{ len: 34, width: 14, cover: 3.8, jitter: 9, wander: 0.06 }, { len: 24, width: 5, cover: 1.8, jitter: 16 }], { base: hex(cols[1]) });
}
/** lit: how much of a light is on inside. */
function pane(p, x, y, w, h, lit = 0) {
  p.g.fillStyle = '#1b2422'; p.g.fillRect(x - 5, y - 5, w + 10, h + 10);
  p.fill(new Path2D(`M${x} ${y}h${w}v${h}h${-w}Z`), (a, b) => mix(ramp([[0, '#a9bdb6'], [0.5, '#53696a'], [1, '#22302f']], clamp((b - y) / h + (p.noise(a * 0.06, b * 0.06) - 0.5) * 0.6)), hex('#ffd58a'), lit), () => 0.6, FINE, { base: hex('#53696a') });
  p.rule([x + w / 2, y - 3], [x + w / 2, y + h + 3], 5, hex('#e4dcc0'), { taper: 1 }); p.rule([x - 3, y + h * 0.5], [x + w + 3, y + h * 0.5], 4, hex('#e4dcc0'), { taper: 1 });
  p.rule([x - 8, y - 6], [x + w + 8, y - 6], 6, hex('#d6cdae'), { taper: 1 }); p.rule([x - 11, y + h + 7], [x + w + 11, y + h + 7], 8, hex('#c9bf9f'), { taper: 1 });
}
function door(p, x, y, w, h, col) {
  p.g.fillStyle = '#171c1b'; p.g.fillRect(x - 6, y - 6, w + 12, h + 6);
  p.fill(new Path2D(`M${x} ${y}h${w}v${h}h${-w}Z`), (a, b) => { const v = ((a - x) / w * 4) % 1, c = hex(col); return mix(c, v < 0.16 ? [18, 24, 24] : [235, 225, 190], v < 0.16 ? 0.55 : 0.18 * p.noise(a * 0.08, b * 0.02)); }, () => 1.57, FINE, { base: hex(col) });
  p.g.fillStyle = '#c9a95e'; p.g.beginPath(); p.g.arc(x + w - 9, y + h * 0.55, 4.5, 0, 7); p.g.fill();
}
const post = (p, x, y0, y1) => p.rule([x, y0], [x, y1], 11, hex('#6b5d46'), { taper: 1 });
const canvas = (seed, w = W, h = H) => new Painter(w, h, seed);
const leaves = (p, n, cx, cy, rx, ry, cols, len = 34, wide = 13, lean = null) => { for (let i = 0; i < n; i++) { const a = p.r() * 6.283, q = Math.sqrt(p.r()), x = cx + Math.cos(a) * q * rx, y = cy + Math.sin(a) * q * ry, k = clamp((cy + ry - y) / (2 * ry)); p.stroke(x, y, lean === null ? p.r() * 3.14 : lean + (p.r() - 0.5) * 0.7, len * (0.7 + p.r() * 0.6), wide * (0.7 + p.r() * 0.6), mix(hex(cols[0]), hex(cols[1]), clamp(k * 0.8 + p.r() * 0.45 - 0.1)), 0.95); } };
const trunk = (p, pts, w, c = '#4a4136', hi = '#93866c') => { p.line(pts, w, hex(c), { taper: 0.55, jitter: 14 }); p.line(pts.map(([x, y]) => [x - w * 0.22, y]), w * 0.28, hex(hi), { taper: 0.5, alpha: 0.65 }); };

Object.assign(SCENE, {
  /** The mill. Its sails have not gone round since there was somebody to grind for. */
  s_mill() {
    const p = canvas(401), top = (x) => 470 - 40 * Math.sin(x / W * 3.14);
    leaves(p, 150, 150, 430, 130, 70, ['#2c4030', '#7f8f50']); leaves(p, 120, 760, 440, 110, 60, ['#2c4030', '#8b9355']);
    bank(p, top);
    // Tower, tarred boards.
    wall(p, [[372, 150], [508, 150], [566, 470], [316, 470]], ['#2f3230', '#5d5a4e', '#a39a80'], 'board');
    roof(p, [[356, 156], [384, 92], [440, 60], [496, 92], [524, 156]], ['#2b2a28', '#4d4a42', '#8a8270']);
    door(p, 418, 388, 52, 84, '#4e7466'); pane(p, 424, 290, 36, 42); pane(p, 424, 196, 32, 34);
    // Four sails, stopped askew. One has lost most of its slats.
    const cx = 440, cy = 168;
    for (let k = 0; k < 4; k++) { const a = 0.55 + k * Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), L = 162, q = (d, o) => [cx + ux * d - uy * o, cy + uy * d + ux * o];
      if (k !== 2) for (let i = 0; i < 7; i++) if (p.r() > 0.12) p.rule(q(56 + i * 16, 3), q(56 + i * 16, 48), 5, hex(p.r() > 0.4 ? '#a59a7d' : '#7c735c'), { taper: 1 }); else; else for (const i of [0, 1, 4]) p.rule(q(56 + i * 16, 3), q(58 + i * 17, 40), 5, hex('#7c735c'), { taper: 1 });
      p.rule(q(4, 0), q(L, 0), 13, hex('#3e3a30'), { taper: 0.8 }); p.rule(q(4, -3), q(L, -3), 4, hex('#a39a80'), { taper: 0.8 }); if (k !== 2) p.rule(q(52, 48), q(L - 4, 48), 6, hex('#5f5846'), { taper: 1 }); }
    p.fill(spline([[424, 168], [440, 152], [456, 168], [440, 184]], true), () => hex('#6d6552'), () => 0.4, FINE, { base: hex('#6d6552') });
    // A washing line. Somebody lives here.
    p.line([[566, 380], [640, 396], [720, 384]], 3, hex('#d6cdae'), { taper: 1 }); post(p, 722, 372, 470); for (const [x, w, h, c] of [[588, 30, 46, '#e9e2c8'], [632, 34, 54, '#7f9aa0'], [678, 26, 40, '#c9896a']]) p.fill(poly([[x, 390], [x + w, 392], [x + w - 3, 392 + h], [x + 4, 388 + h]]), (a, b) => mix(hex(c), hex('#39423f'), 0.5 * p.noise(a * 0.09, b * 0.02)), () => 1.5, FINE, { base: hex(c) });
    tufts(p, 60, 840, (x) => top(x) + 34, 46, 90); return p.c;
  },

  /** The house. Newer than anything else on the shore, and never lived in. */
  s_house() {
    const p = canvas(402), top = (x) => 462 - 26 * Math.sin(x / W * 3.14);
    leaves(p, 170, 170, 390, 120, 90, ['#243628', '#667a44']); leaves(p, 150, 740, 400, 110, 80, ['#243628', '#75864a']);
    bank(p, top);
    wall(p, [[270, 250], [630, 250], [630, 468], [270, 468]], ['#9b9480', '#d3cbb0', '#f3ecd2'], 'board');
    roof(p, [[236, 262], [312, 138], [588, 138], [664, 262]], ['#4a3a34', '#7d5a48', '#b08a6c']);
    p.rule([240, 263], [660, 263], 9, hex('#efe6c8'), { taper: 1 });
    p.fill(poly([[530, 90], [572, 90], [572, 160], [530, 150]]), (x) => ramp([[0, '#c08a68'], [1, '#6d4a3a']], (x - 530) / 42), () => 0, FINE, { base: hex('#8f6650') }); p.rule([524, 88], [578, 88], 9, hex('#a3795c'), { taper: 1 });
    for (const x of [304, 536]) pane(p, x, 300, 60, 74); door(p, 422, 340, 60, 126, '#b4473a');
    p.fill(poly([[404, 466], [500, 466], [512, 486], [392, 486]]), () => hex('#e9e2c8'), () => 0, FINE, { base: hex('#d9d0b2') });
    // A card propped in the window.
    p.g.fillStyle = '#f6edd0'; p.g.fillRect(320, 340, 27, 18); p.rule([324, 346], [342, 346], 2, hex('#5c4b34'), { taper: 1 }); p.rule([324, 352], [338, 352], 2, hex('#5c4b34'), { taper: 1 });
    // A fence nobody has leaned on.
    for (let x = 90; x < 380; x += 27) { p.rule([x, top(x) - 30], [x, top(x) + 26], 11, hex('#e4dcc0'), { taper: 0.9 }); } p.rule([80, 452], [388, 440], 6, hex('#cfc6a8'), { taper: 1 }); for (let x = 524; x < 820; x += 27) p.rule([x, top(x) - 30], [x, top(x) + 26], 11, hex('#e4dcc0'), { taper: 0.9 }); p.rule([516, 440], [820, 452], 6, hex('#cfc6a8'), { taper: 1 });
    tufts(p, 60, 840, (x) => top(x) + 46, 40, 90); return p.c;
  },

  /** The quarry, and three bells in a frame, out of the rain. */
  s_quarry() {
    const p = canvas(403), rock = [['#5c5a4e', '#9a927a', '#d0c6a4']][0];
    p.fill(poly([[16, 590], [58, 470], [52, 300], [120, 150], [270, 90], [360, 120], [420, 200], [560, 210], [640, 110], [780, 150], [850, 300], [838, 470], [890, 590]]), (x, y) => { const s = Math.floor((y + x * 0.12 + p.noise(x * 0.01, 3) * 50) / 34), n = p.noise(x * 0.02 + s * 5, s * 2.3 + y * 0.004); return mix(ramp([[0, rock[0]], [0.5, rock[1]], [1, rock[2]]], clamp(0.55 + (n - 0.5) * 1.1 - 0.2 * smooth(380, 700, x) * smooth(400, 200, y))), hex('#1f2b28'), 0.75 * smooth(500, 575, y)); }, (x) => -0.12 + Math.sin(x * 0.02) * 0.1, [{ len: 80, width: 26, cover: 3.4, jitter: 9 }, { len: 46, width: 10, cover: 2, jitter: 17 }, { len: 26, width: 5, cover: 0.8, jitter: 26 }], { base: hex(rock[1]) });
    leaves(p, 90, 180, 110, 130, 30, ['#33472f', '#93984f']); leaves(p, 80, 720, 122, 110, 26, ['#33472f', '#93984f']);
    p.fill(poly([[200, 470], [720, 470], [780, 575], [140, 575]]), (x, y) => mix(hex('#b3a988'), hex('#3a453d'), smooth(470, 575, y) * 0.9 + (p.noise(x * 0.03, y * 0.05) - 0.5) * 0.3), () => 0, BIG, { base: hex('#8f8770') });
    // The frame: four hooks, three bells.
    for (const x of [300, 640]) { p.rule([x, 250], [x - 6, 510], 24, hex('#3d3527'), { taper: 1 }); p.rule([x - 6, 250], [x - 12, 505], 6, hex('#a08a64'), { taper: 1 }); }
    roof(p, [[262, 250], [300, 214], [640, 214], [680, 250]], ['#33383a', '#5a6266', '#8f9794']); p.rule([284, 262], [656, 262], 20, hex('#4b3f2d'), { taper: 1 });
    const bell = (x, s) => { p.rule([x, 268], [x, 292], 6, hex('#22282a'), { taper: 1 }); p.fill(spline([[x - 12 * s, 290], [x + 12 * s, 290], [x + 22 * s, 318], [x + 26 * s, 350], [x + 38 * s, 376], [x - 38 * s, 376], [x - 26 * s, 350], [x - 22 * s, 318]], true), (a) => ramp([[0, '#54603f'], [0.3, '#c9b062'], [0.55, '#8a7a44'], [1, '#34402f']], (a - x) / (76 * s) + 0.5), () => 1.57, FINE, { base: hex('#8a7a44') }); p.rule([x - 36 * s, 374], [x + 36 * s, 374], 8, hex('#6d6a3e'), { taper: 1 }); p.g.fillStyle = '#1d2422'; p.g.beginPath(); p.g.arc(x, 384, 7, 0, 7); p.g.fill(); };
    bell(354, 1.05); bell(436, 0.95); bell(512, 0.85); p.line([[584, 270], [584, 288], [592, 296], [588, 306], [578, 302]], 6, hex('#22282a'), { taper: 1 });
    // A board with lettering, too far to read from here.
    p.fill(poly([[690, 330], [800, 322], [804, 440], [692, 446]]), (x, y) => ramp([[0, '#cbbf98'], [1, '#8f8365']], (y - 322) / 124), () => 0, FINE, { base: hex('#b3a680') }); p.rule([714, 446], [712, 512], 12, hex('#4b3f2d'), { taper: 1 }); p.rule([782, 442], [784, 512], 12, hex('#4b3f2d'), { taper: 1 }); for (let k = 0; k < 6; k++) p.rule([704, 348 + k * 15], [760 + p.r() * 30, 346 + k * 15], 4, hex('#3b3226'), { taper: 1, alpha: 0.8 });
    tufts(p, 80, 230, 540, 40, 26); tufts(p, 690, 850, 545, 40, 26); return p.c;
  },

  /** Two pines, a bench, and a letterbox with fresh paint on it. */
  s_pines() {
    const p = canvas(404), top = (x) => 440 - 30 * Math.sin(x / W * 3.14);
    leaves(p, 120, 700, 420, 140, 50, ['#2c4030', '#7f8f50']);
    const pine = (x, h, w) => { trunk(p, [[x + 4, 470], [x, 470 - h * 0.5], [x + 3, 470 - h * 0.86]], 24, '#3f3428', '#a07a58'); for (let k = 0; k < 10; k++) { const y = 470 - h * (0.32 + k * 0.078), ww = w * (1 - k / 10.4); for (let i = 0; i < 26; i++) { const u = p.r() * 2 - 1, d = Math.abs(u); p.stroke(x + u * ww, y + d * 26 + p.r() * 16, u * 0.5, 54, 13, mix(hex('#1d3329'), hex('#6f8a4e'), clamp(0.55 - u * 0.35 + (p.r() - 0.5) * 0.7 - 0.2)), 0.95); } } };
    pine(236, 440, 120); pine(392, 390, 106); bank(p, top);
    // Bench.
    for (const y of [400, 418]) p.rule([520, y], [660, y], 10, hex('#a08a64'), { taper: 1 }); p.rule([512, 442], [670, 442], 14, hex('#b59d74'), { taper: 1 }); for (const x of [530, 650]) p.rule([x, 396], [x, 480], 9, hex('#4b3f2d'), { taper: 1 }); p.g.fillStyle = '#d9bd6a'; p.g.fillRect(578, 403, 26, 11);
    // Letterbox.
    p.rule([752, 388], [752, 486], 15, hex('#2f3533'), { taper: 1 }); p.fill(new Path2D('M722 398 L722 330 Q752 298 782 330 L782 398 Z'), (x) => ramp([[0, '#c85a40'], [0.35, '#d9694a'], [1, '#7e2f22']], (x - 722) / 60), () => 1.57, FINE, { base: hex('#b8472f') }); p.rule([734, 346], [770, 346], 7, hex('#1b1f1e'), { taper: 1 }); p.g.fillStyle = '#f1e6c4'; p.g.fillRect(737, 362, 30, 18); p.rule([741, 368], [762, 368], 2, hex('#4b3a2a'), { taper: 1 }); p.rule([741, 374], [758, 374], 2, hex('#4b3a2a'), { taper: 1 });
    tufts(p, 60, 840, (x) => top(x) + 44, 44, 100); return p.c;
  },

  /** The boathouse. Open most days. */
  s_boathouse() {
    const p = canvas(405), top = () => 480;
    leaves(p, 170, 130, 380, 130, 100, ['#2c4030', '#7f8f50']); leaves(p, 140, 800, 400, 100, 90, ['#2c4030', '#8b9355']); bank(p, (x) => (x > 230 && x < 700 ? 500 : 460));
    wall(p, [[232, 240], [660, 240], [660, 520], [232, 520]], ['#5a3226', '#94573e', '#cf8f66'], 'board');
    roof(p, [[200, 254], [286, 128], [606, 128], [694, 254]], ['#2f3533', '#525c58', '#8d9688']); p.rule([204, 256], [690, 256], 9, hex('#e4dcc0'), { taper: 1 });
    // Wide doors on the water, dark inside, a hull hanging up.
    p.g.fillStyle = '#121917'; p.g.fillRect(268, 330, 190, 200); p.fill(new Path2D('M274 336h178v190h-178Z'), (x, y) => mix(hex('#0f1615'), hex('#3a3a2e'), 0.5 * smooth(520, 400, y) * p.noise(x * 0.02, y * 0.02)), () => 0, BIG, { base: hex('#121917') });
    p.fill(spline([[286, 372], [360, 396], [440, 372], [428, 404], [362, 420], [298, 402]], true), (x, y) => ramp([[0, '#7f9a88'], [1, '#2f463e']], (y - 372) / 48), () => 0.05, FINE, { base: hex('#4a6a5c') }); p.rule([300, 336], [300, 378], 3, hex('#b29a6b'), { taper: 1 }); p.rule([426, 336], [426, 378], 3, hex('#b29a6b'), { taper: 1 });
    p.rule([262, 328], [464, 328], 10, hex('#e4dcc0'), { taper: 1 });
    // The hatch she sells from, with a light in it.
    pane(p, 520, 330, 96, 74, 0.72); p.fill(poly([[504, 414], [632, 414], [640, 432], [496, 432]]), () => hex('#c4ab7a'), () => 0, FINE, { base: hex('#b29a6b') }); p.glow(568, 368, 90, [255, 200, 110], 0.28);
    p.fill(poly([[500, 296], [636, 292], [638, 316], [502, 320]]), () => hex('#efe2bf'), () => 0, FINE, { base: hex('#e6d8b0') }); for (let k = 0; k < 7; k++) p.rule([512 + k * 17, 306], [522 + k * 17, 305], 7, hex('#4b3a2a'), { taper: 1 });
    // Jetty, floats on a line, a coil.
    for (let k = 0; k < 4; k++) p.rule([236 - k * 6, 528 + k * 13], [716 + k * 8, 528 + k * 13], 14, hex(k % 2 ? '#7d6f58' : '#9a8a6e'), { taper: 1 });
    p.line([[660, 300], [700, 316], [740, 306], [770, 320]], 3, hex('#cdb98c'), { taper: 1 }); for (const [x, y, c] of [[676, 318, '#c85a40'], [702, 328, '#e4dcc0'], [728, 322, '#5f8f90'], [752, 324, '#d9b45c']]) { p.g.fillStyle = c; p.g.beginPath(); p.g.arc(x, y, 9, 0, 7); p.g.fill(); p.stroke(x - 2, y - 3, 0.4, 13, 5, [250, 240, 210], 0.6); }
    void top; tufts(p, 50, 220, 500, 44, 40); tufts(p, 720, 850, 500, 44, 36); return p.c;
  },

  /** The pump house: brick, tidy, and a dial nobody needs to read. */
  s_pump() {
    const p = canvas(406), top = (x) => 470 - 16 * Math.sin(x / W * 3.14);
    leaves(p, 150, 150, 400, 120, 90, ['#2c4030', '#7f8f50']); bank(p, top, ['#33452f', '#6f7f45', '#b0aa66']);
    p.fill(poly([[640, 110], [690, 110], [704, 474], [626, 474]]), (x, y) => ramp([[0, '#c98a66'], [0.4, '#a3634a'], [1, '#5f3a2e']], clamp((x - 626) / 78 + (p.noise(x * 0.07, y * 0.09) - 0.5) * 0.5)), () => 0, FINE, { base: hex('#95593f') }); p.rule([632, 112], [698, 112], 14, hex('#c9bf9f'), { taper: 1 });
    wall(p, [[250, 240], [600, 240], [600, 474], [250, 474]], ['#6a3a2c', '#a3634a', '#cf9470'], 'brick');
    roof(p, [[226, 250], [276, 168], [574, 168], [624, 250]], ['#2e3538', '#515c62', '#89949a']); p.rule([232, 252], [618, 252], 10, hex('#d6cdae'), { taper: 1 });
    for (const x of [286, 502]) { const d = new Path2D(`M${x} 400 L${x} 318 Q${x + 32} 280 ${x + 64} 318 L${x + 64} 400 Z`); p.g.fillStyle = '#d6cdae'; p.g.lineWidth = 12; p.g.strokeStyle = '#d6cdae'; p.g.stroke(d); p.fill(d, (a, b) => ramp([[0, '#b9cbc2'], [0.6, '#4d6262'], [1, '#22302f']], clamp((b - 290) / 110 + (p.noise(a * 0.06, b * 0.06) - 0.5) * 0.5)), () => 0.7, FINE, { base: hex('#4d6262') }); p.rule([x + 32, 298], [x + 32, 400], 4, hex('#e4dcc0'), { taper: 1 }); p.rule([x, 350], [x + 64, 350], 4, hex('#e4dcc0'), { taper: 1 }); }
    door(p, 392, 350, 66, 122, '#33584f'); p.g.fillStyle = '#efe6c8'; p.g.beginPath(); p.g.arc(425, 300, 27, 0, 7); p.g.fill(); p.g.strokeStyle = '#2c3633'; p.g.lineWidth = 5; p.g.stroke(); p.rule([425, 300], [440, 284], 4, hex('#7e2f22'), { taper: 1 }); for (let k = 0; k < 9; k++) { const a = Math.PI * (0.8 + k * 0.175); p.g.fillStyle = '#2c3633'; p.g.fillRect(425 + Math.cos(a) * 20 - 1.5, 300 + Math.sin(a) * 20 - 1.5, 3, 3); }
    // The big pipe down into the water, and the depth board.
    p.line([[600, 420], [660, 424], [730, 452], [776, 520], [790, 580]], 34, hex('#3a4642'), { taper: 1 }); p.line([[600, 412], [662, 415], [738, 444], [784, 512]], 9, hex('#8a978c'), { taper: 1, alpha: 0.7 }); p.fill(poly([[196, 420], [220, 420], [220, 585], [196, 585]]), (x, y) => (Math.floor((y - 420) / 14) % 2 ? hex('#efe6c8') : hex('#2c3633')), () => 0, [{ len: 24, width: 9, cover: 5, jitter: 5, wander: 0.02 }], { base: hex('#efe6c8') });
    tufts(p, 60, 840, (x) => top(x) + 50, 32, 70); return p.c;
  },

  /** The willow, and the stones that were brought up out of the churchyard. */
  s_willow() {
    const p = canvas(407), top = (x) => 456 - 24 * Math.sin(x / W * 3.14); bank(p, top);
    trunk(p, [[360, 500], [350, 400], [372, 300], [360, 210]], 62); trunk(p, [[364, 290], [440, 210], [520, 176]], 30); trunk(p, [[360, 260], [280, 190], [210, 170]], 28);
    leaves(p, 220, 366, 150, 290, 96, ['#33472f', '#a9ac5c'], 44, 14);
    for (let i = 0; i < 130; i++) { const x = 366 + (p.r() * 2 - 1) * 320, d = Math.abs(x - 366) / 320, y0 = 120 + d * d * 80 + p.r() * 60, l = 130 + p.r() * 190 * (0.6 + d * 0.6); if (Math.abs(x - 366) < 80 && p.r() < 0.6) continue; const s = (p.r() - 0.5) * 26, pts = []; for (let k = 0; k <= 7; k++) pts.push([x + s * (k / 7) ** 2 + Math.sin(k + x) * 2, y0 + l * k / 7]); p.line(pts, 9, mix(hex('#4d6339'), hex('#c3be6c'), p.r() * 0.9), { taper: 0.35, jitter: 20 }); }
    // Five old stones and one with nothing cut below the name.
    const stone = (x, y, w, h, lean, clean) => { p.g.save(); p.g.translate(x, y); p.g.rotate(lean); const s = new Path2D(`M${-w / 2} 0 L${-w / 2} ${-h * 0.72} Q0 ${-h * 1.2} ${w / 2} ${-h * 0.72} L${w / 2} 0 Z`); p.g.restore(); const m = new DOMMatrix().translate(x, y).rotate(lean * 57.3), q = new Path2D(); q.addPath(s, m); p.fill(q, (a, b) => mix(ramp([[0, '#d6cfb4'], [0.5, '#9a978a'], [1, '#565a54']], clamp((a - x) / w + 0.5 + (p.noise(a * 0.05, b * 0.05) - 0.5) * 0.7)), hex('#5e7444'), clean ? 0 : 0.7 * smooth(0.5, 0.75, p.noise(a * 0.04, b * 0.04 + x))), () => 1.4, FINE, { base: hex('#9a978a') }); if (!clean) for (let k = 0; k < 4; k++) p.rule([x - w * 0.28, y - h * (0.72 - k * 0.14)], [x + w * (0.1 + p.r() * 0.2), y - h * (0.72 - k * 0.14)], 3, hex('#4d524c'), { taper: 1, alpha: 0.7 }); else p.rule([x - w * 0.28, y - h * 0.68], [x + w * 0.28, y - h * 0.68], 4, hex('#3b3f3a'), { taper: 1 }); };
    stone(560, 470, 50, 66, -0.08); stone(622, 460, 46, 58, 0.05); stone(676, 474, 54, 74, 0.02); stone(736, 462, 44, 56, 0.12); stone(792, 478, 52, 84, 0, true); for (let i = 0; i < 26; i++) p.stroke(792 + (p.r() - 0.5) * 66, 480 + p.r() * 14, p.r() * 3, 20, 9, mix(hex('#4d7a4a'), hex('#a8c472'), p.r()), 0.95);
    tufts(p, 60, 840, (x) => top(x) + 44, 42, 90); return p.c;
  },

  /** People. Small, some way off, minding their own business. */
  p_pyke() { return figure(411, { coat: ['#2f4a4e', '#4f7c80', '#8fb5ae'], hair: '#d8d2c0', hat: null, apron: '#d9c9a0', scarf: '#c85a40', broad: 1.12, arms: 'folded' }); },
  p_wren() { return figure(412, { coat: ['#4a2f42', '#7d5570', '#b58aa0'], hair: '#efeade', scarf: '#d9b45c', shawl: true, bun: true, broad: 0.94, arms: 'stick' }); },
  p_alder() { return figure(413, { coat: ['#1f2b33', '#3b4e5a', '#738a92'], hair: '#5a4a3a', hat: '#22303a', scarf: '#efe6c8', broad: 1, arms: 'board' }); },

  /** Someone rowing, a long way off, with a lamp. */
  rower() {
    const p = canvas(414, 420, 260), g = p.g;
    p.fill(spline([[24, 176], [80, 200], [210, 208], [340, 200], [396, 172], [372, 224], [300, 240], [120, 240], [48, 222]], true), (x, y) => ramp([[0, '#8a9a7e'], [0.4, '#40584e'], [1, '#16211f']], (y - 172) / 68), () => 0.02, FINE, { base: hex('#33473f') }); { const n = []; for (let i = 0; i <= 30; i++) { const t = i / 30; n.push([28 + t * 364, 177 + Math.sin(t * 3.14) * 30]); } p.line(n, 7, hex('#c4ab7a'), { taper: 1 }); }
    p.fill(spline([[182, 204], [176, 140], [196, 100], [224, 98], [246, 138], [244, 204]], true), (x) => ramp([[0, '#7c8a8a'], [0.4, '#3f5050'], [1, '#1b2525']], (x - 176) / 70), () => 1.5, FINE, { base: hex('#3f5050') });
    p.fill(spline([[190, 96], [192, 68], [212, 56], [232, 70], [230, 98], [210, 108]], true), (x) => ramp([[0, '#e9dcc0'], [0.5, '#b89d80'], [1, '#5c4a3c']], (x - 190) / 42), () => 1, FINE, { base: hex('#b89d80') }); p.fill(spline([[186, 84], [190, 56], [212, 44], [236, 58], [240, 98], [230, 104], [228, 72], [206, 66]], true), () => hex('#dcd6c4'), () => 1.2, FINE, { base: hex('#c9c2ae') });
    p.line([[236, 140], [266, 132], [290, 116]], 13, hex('#3f5050'), { taper: 0.8 }); p.rule([292, 60], [292, 118], 4, hex('#22282a'), { taper: 1 }); p.glow(292, 84, 62, [255, 200, 110], 0.85); g.fillStyle = '#fff3cc'; g.beginPath(); g.arc(292, 84, 11, 0, 7); g.fill();
    p.rule([120, 252], [214, 176], 6, hex('#a08a64'), { taper: 1 }); return p.c;
  },

  /** The cork that marks a trap. */
  marker() { const p = canvas(415, 120, 160); p.rule([60, 96], [60, 22], 6, hex('#4b3f2d'), { taper: 1 }); p.fill(poly([[62, 22], [106, 34], [62, 52]]), (x) => mix(hex('#e9e2c8'), hex('#a08a64'), (x - 62) / 60), () => 0.1, FINE, { base: hex('#e9e2c8') }); p.fill(spline([[26, 112], [38, 88], [60, 82], [84, 88], [94, 112], [82, 134], [38, 134]], true), (x, y) => ramp([[0, '#e2c08c'], [0.5, '#a87f4e'], [1, '#4b3824']], clamp((y - 82) / 52 + (p.noise(x * 0.12, y * 0.12) - 0.5) * 0.6)), () => 0, FINE, { base: hex('#a87f4e') }); p.rule([30, 112], [90, 112], 9, hex('#e9e2c8'), { taper: 1 }); return p.c; },
  /** A note, pinned. */
  pin() { const p = canvas(416, 140, 170); p.g.save(); p.g.filter = 'blur(4px)'; p.g.fillStyle = 'rgba(10,18,20,.4)'; p.g.fillRect(28, 28, 92, 122); p.g.restore(); p.fill(poly([[22, 20], [116, 14], [120, 138], [96, 146], [28, 144]]), (x, y) => ramp([[0, '#fbf3d8'], [0.7, '#e8d8ae'], [1, '#b59d6c']], (y - 14) / 132), () => 0.05, FINE, { base: hex('#efe2bf') }); for (let k = 0; k < 5; k++) p.rule([36, 52 + k * 17], [74 + p.r() * 30, 50 + k * 17], 4, hex('#4b3a2a'), { taper: 1, alpha: 0.8 }); p.g.fillStyle = '#4a7a7c'; p.g.beginPath(); p.g.arc(70, 26, 9, 0, 7); p.g.fill(); p.g.fillStyle = '#c8e0da'; p.g.beginPath(); p.g.arc(67, 23, 3, 0, 7); p.g.fill(); return p.c; },
  /** The trap itself, out of the water. */
  trap() { const p = canvas(417, 200, 160); for (let k = 0; k < 9; k++) { const t = k / 8, y = 40 + t * 88; p.line(Array.from({ length: 9 }, (_, i) => [24 + i * 19, y + Math.sin(i / 8 * 3.14) * 8]), 7, hex(k % 2 ? '#a08a5c' : '#7d683f'), { taper: 1, jitter: 22 }); } for (let k = 0; k < 10; k++) { const x = 28 + k * 16; p.line([[x, 34], [x + 3, 84], [x, 134]], 7, hex(k % 2 ? '#c4ab70' : '#8f7a4c'), { taper: 1, jitter: 22 }); } p.g.fillStyle = '#141b19'; p.g.beginPath(); p.g.ellipse(100, 86, 26, 32, 0, 0, 7); p.g.fill(); p.line(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.283; return [100 + Math.cos(a) * 28, 86 + Math.sin(a) * 34]; }), 8, hex('#d9c088'), { taper: 1 }); p.line([[60, 34], [100, 10], [140, 34]], 7, hex('#b29a6b'), { taper: 1 }); return p.c; },
  coin() { const p = canvas(418, 144, 144); const c = (x, y) => { p.g.fillStyle = 'rgba(10,18,20,.35)'; p.g.beginPath(); p.g.ellipse(x + 3, y + 8, 40, 38, 0, 0, 7); p.g.fill(); p.fill(new Path2D(`M${x - 40} ${y}a40 38 0 1 0 80 0a40 38 0 1 0 -80 0Z`), (a, b) => ramp([[0, '#f3d98c'], [0.5, '#c99a48'], [1, '#7a5426']], clamp(((a - x) + (b - y)) / 110 + 0.5)), () => 0.7, FINE, { base: hex('#c99a48') }); p.g.strokeStyle = 'rgba(90,60,24,.8)'; p.g.lineWidth = 3; p.g.beginPath(); p.g.ellipse(x, y, 32, 30, 0, 0, 7); p.g.stroke(); }; c(88, 86); c(58, 62); p.line([[44, 66], [54, 56], [68, 60], [74, 54]], 5, hex('#7a5426'), { taper: 1 }); return p.c; },
  /** The long rope down to something. */
  floats() { const p = canvas(419, 144, 144), f = (x, y, c) => { p.rule([x, y - 34], [x, y + 36], 5, hex('#4b3f2d'), { taper: 1 }); p.fill(spline([[x - 17, y], [x, y - 24], [x + 17, y], [x, y + 22]], true), (a, b) => (b < y ? hex(c) : hex('#efe6c8')), () => 0, [{ len: 20, width: 7, cover: 5, jitter: 10 }], { base: hex(c) }); }; f(40, 72, '#d8432e'); f(74, 60, '#d9b45c'); f(108, 76, '#4f8f8a'); return p.c; },
});

/** One person, about as tall as a door. */
function figure(seed, o) {
  const p = canvas(seed, 220, 460), b = o.broad, cx = 110, X = (d) => cx + d * b, coat = (x, y) => ramp([[0, o.coat[2]], [0.4, o.coat[1]], [1, o.coat[0]]], clamp((x - X(-52)) / (104 * b) + (p.noise(x * 0.04, y * 0.012) - 0.5) * 0.45));
  p.g.save(); p.g.filter = 'blur(6px)'; p.g.fillStyle = 'rgba(14,20,18,.45)'; p.g.beginPath(); p.g.ellipse(cx + 14, 446, 66, 10, 0, 0, 7); p.g.fill(); p.g.restore();
  for (const d of [-19, 19]) { p.rule([X(d), 350], [X(d * 1.05), 436], 24, hex('#2a2c2a'), { taper: 0.95 }); p.stroke(X(d * 1.3), 440, 0, 46, 15, hex('#1d1c18'), 1); }
  p.fill(spline([[X(-34), 128], [X(0), 114], [X(34), 128], [X(47), 190], [X(50), 290], [X(56), 378], [X(0), 388], [X(-56), 378], [X(-50), 290], [X(-47), 190]], true), coat, () => 1.5, [{ len: 70, width: 16, cover: 4, jitter: 8, wander: 0.1 }, { len: 40, width: 6, cover: 1.8, jitter: 15 }], { base: hex(o.coat[1]) });
  if (o.apron) p.fill(spline([[X(-26), 178], [X(26), 178], [X(34), 350], [X(0), 358], [X(-34), 350]], true), (x, y) => mix(hex(o.apron), hex('#6d5f42'), clamp((x - X(-30)) / 90 + (p.noise(x * 0.05, y * 0.02) - 0.5) * 0.5)), () => 1.5, FINE, { base: hex(o.apron) });
  const sleeve = (pts) => { p.line(pts, 27, mix(hex(o.coat[1]), hex(o.coat[0]), 0.35), { taper: 0.8, jitter: 12 }); p.line(pts.map(([x, y]) => [x - 5, y - 5]), 8, hex(o.coat[2]), { taper: 0.8, alpha: 0.6 }); }, hand = (x, y) => { p.g.fillStyle = '#c79d7c'; p.g.beginPath(); p.g.arc(x, y, 9.5, 0, 7); p.g.fill(); p.stroke(x - 2, y - 3, 0.5, 14, 6, [232, 200, 168], 0.8); };
  if (o.arms === 'folded') { sleeve([[X(-42), 150], [X(-52), 200], [X(-14), 226]]); sleeve([[X(42), 150], [X(52), 204], [X(10), 220]]); hand(X(-20), 214); }
  if (o.arms === 'stick') { p.rule([X(64), 236], [X(70), 442], 9, hex('#6b4f30'), { taper: 1 }); sleeve([[X(42), 150], [X(58), 196], [X(63), 232]]); hand(X(64), 238); sleeve([[X(-42), 150], [X(-54), 210], [X(-48), 262]]); hand(X(-48), 268); }
  if (o.arms === 'board') { sleeve([[X(42), 150], [X(56), 206], [X(26), 236]]); p.fill(poly([[X(-34), 206], [X(22), 200], [X(26), 268], [X(-30), 274]]), () => hex('#efe2bf'), () => 0, FINE, { base: hex('#e6d8b0') }); for (let k = 0; k < 4; k++) p.rule([X(-24), 222 + k * 11], [X(8 + p.r() * 8), 220 + k * 11], 3, hex('#4b3a2a'), { taper: 1 }); sleeve([[X(-42), 150], [X(-56), 210], [X(-38), 246]]); hand(X(-34), 246); hand(X(24), 240); }
  p.line([[X(-24), 126], [X(0), 138], [X(24), 126]], 19, hex(o.scarf), { taper: 1, jitter: 20 });
  if (o.shawl) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) p.line([[X(d * (8 + i * 11)), 126 + i * 3], [X(d * (6 + i * 5)), 150 + i * 2], [X(d * (2 + i)), 176 - i * 2]], 15, mix(hex(o.scarf), hex('#7a5a2c'), i * 0.13), { taper: 0.6, jitter: 14 });
  // Head: turned a little toward the light, no more face than you would see from a boat.
  p.fill(spline([[cx - 27, 76], [cx - 20, 48], [cx, 40], [cx + 22, 50], [cx + 27, 78], [cx + 17, 108], [cx, 118], [cx - 17, 108]], true), (x, y) => ramp([[0, '#f0cda8'], [0.45, '#cf9f7c'], [1, '#7a5642']], clamp((x - cx + 27) / 54 + (y - 80) / 260)), () => 1.2, FINE, { base: hex('#cf9f7c') });
  for (const d of [-11, 8]) { p.g.fillStyle = '#2a211c'; p.g.beginPath(); p.g.ellipse(cx + d, 80, 3, 4, 0, 0, 7); p.g.fill(); p.line([[cx + d - 6, 70], [cx + d, 68], [cx + d + 6, 70]], 3, hex('#6d5746'), { taper: 1 }); }
  p.line([[cx - 2, 82], [cx - 5, 92], [cx, 94]], 3, hex('#9a6a50'), { taper: 1 }); p.line([[cx - 9, 104], [cx - 1, 106], [cx + 7, 103]], 3, hex('#7a4a3a'), { taper: 1 });
  for (let i = 0; i < 46; i++) { const a = Math.PI * (0.98 + p.r() * 1.04), r = 27 + p.r() * 7; p.stroke(cx + Math.cos(a) * r, 72 + Math.sin(a) * (r + 5), a + 1.57, 24, 9, mix(hex(o.hair), hex('#3b332a'), p.r() * 0.35), 0.95); }
  // Hair put up, with a fringe parted in the middle.
  if (o.bun) { for (let i = 0; i < 40; i++) { const a = p.r() * 6.3, r = p.r() * 13; p.stroke(cx + 2 + Math.cos(a) * r, 26 + Math.sin(a) * r * 0.8, a + 1.57, 18, 7, mix(hex(o.hair), hex('#8f8778'), p.r() * 0.45), 0.95); } for (const d of [-1, 1]) for (let i = 0; i < 12; i++) p.stroke(cx + d * (5 + i * 1.7), 47 + i * 1.5, d * (0.5 + i * 0.05), 22, 8, mix(hex(o.hair), hex('#a39a88'), p.r() * 0.4), 0.95); }
  if (o.hat) { p.fill(spline([[cx - 29, 54], [cx - 24, 26], [cx, 17], [cx + 25, 27], [cx + 29, 55], [cx, 47]], true), (x) => mix(hex(o.hat), [235, 225, 195], clamp(0.35 - (x - cx + 28) / 120)), () => 0.1, FINE, { base: hex(o.hat) }); p.line([[cx - 38, 56], [cx - 8, 50], [cx + 32, 57]], 9, mix(hex(o.hat), [15, 20, 20], 0.35), { taper: 1 }); }
  return p.c;
}
export { SCENE };
