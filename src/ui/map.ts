import { SHORE, LANDMARKS, MAP_H, PLACES, STROKE, far, inLake, type Spot, type XY } from '../config/world';
import { SHORES, type ShoreId } from '../config/story';
import { cellOf, type World } from '../game/world';
import { art, byId, capital, el } from './dom';

const CELL = 0.05;
const near = (a: XY, list: readonly XY[], d: number) => list.map((p) => [far(a, p), p] as const).filter((q) => q[0] < d).sort((p, q) => p[0] - q[0])[0]?.[1];

/** On foot: round the edge, whichever way is shorter. */
function path(a: XY, b: XY): XY[] {
  const near = (p: XY) => SHORE.reduce((m, q, i) => (far(p, q) < far(p, SHORE[m]!) ? i : m), 0), n = SHORE.length, i = near(a), j = near(b);
  const walk = (step: number) => { const out: XY[] = [a]; for (let k = i; k !== j; k = (k + step + n) % n) if (k !== i) out.push([0.49 + (SHORE[k]![0] - 0.49) * 0.95, 0.66 + (SHORE[k]![1] - 0.66) * 0.95]); return [...out, b]; };
  const long = (w: XY[]) => w.reduce((s, p, k) => (k ? s + far(w[k - 1]!, p) : 0), 0), one = walk(1), two = walk(-1);
  return long(one) < long(two) ? one : two;
}
function along(way: XY[], q: number): XY {
  let left = q * way.reduce((n, p, i) => (i ? n + far(way[i - 1]!, p) : 0), 0);
  for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, d = far(a, b); if (left <= d && d > 0) return [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]; left -= d; }
  return way.at(-1)!;
}

/** The lake on paper: where you are, where you could go, and a pencil. */
export class LakeMap {
  private g: CanvasRenderingContext2D;
  private pics: Record<string, HTMLImageElement> = {};
  private mist = document.createElement('canvas');
  private mistOf = -1;
  private size = 0;
  private to: { at: XY; spot: Spot | null; shore?: ShoreId } | null = null;
  /** Tapped somewhere with no water in it. */
  private dry = false;
  private drag: { a: XY; b: XY; sx: number; sy: number; line: boolean; id: number } | null = null;
  private trip: { a: XY; b: XY; way: XY[]; t: number; lasts: number; then: () => void; stroke: number } | null = null;
  private canvas = el('canvas', { class: 'map', label: 'Map of the lake. Tap to choose a place, drag to draw a pencil line' });
  private words = el('p', { class: 'where' });
  private go = el('button', { class: 'main', text: 'Row there' });
  private rub = el('button', { class: 'plain', text: 'Rub out lines' });
  private wanted = false;

  constructor(private world: World, private arrived: (at: XY, shore?: ShoreId) => void, private oar: () => void, private saved: () => void) {
    this.g = this.canvas.getContext('2d')!;
    this.canvas.addEventListener('pointerdown', this.down);
    this.canvas.addEventListener('pointermove', this.move);
    for (const n of ['pointerup', 'pointercancel'] as const) this.canvas.addEventListener(n, this.up);
    this.go.addEventListener('click', () => this.leave());
    this.rub.addEventListener('click', () => { this.world.save.pencil = []; this.saved(); this.draw(); });
  }
  get rowing() { return this.trip !== null; }

  show(body: HTMLElement) {
    const foot = el('div', { class: 'foot' }, this.words, el('div', { class: 'row' }, this.go), this.rub);
    const w = this.world, notes = (['hidA', 'hidB'] as const).filter((h) => !w.solved(h)).flatMap((h) => w.papersOf(h));
    body.replaceChildren(this.canvas, foot, ...(notes.length ? [el('h3', { text: 'Papers about the lake itself' }), ...notes.map((p) => el('article', { class: 'sheet' }, el('p', { class: 'words', text: w.textOf(p) })))] : []));
    this.to = null;
    this.dry = false;
    this.wanted = true;
    const fetchPic = (n: string) => { if (this.pics[n]) return; const i = new Image(); i.src = art(n); this.pics[n] = i; i.decode().then(() => this.draw(), () => undefined); };
    ['map', 'mist', 'boat', 'marker'].forEach(fetchPic);
    this.fit(body);
    this.say();
    this.draw();
  }
  hide() { this.wanted = false; }

  private fit(body: HTMLElement) {
    // Leave room for the words and the button without scrolling, even on a small phone.
    const w = Math.min(body.clientWidth, (byId('sheet').clientHeight - 150) / MAP_H), d = Math.min(2.5, devicePixelRatio || 1);
    this.size = w;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${w * MAP_H}px`;
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(w * MAP_H * d);
    this.g.setTransform(w * d, 0, 0, w * d, 0, 0);
  }
  private at(e: PointerEvent): XY {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, ((e.clientY - r.top) / r.height) * MAP_H];
  }
  private pins(): XY[] { return [...LANDMARKS.map((l) => l.at), ...this.world.places().filter((p) => p.spot === 'hidA' || p.spot === 'hidB').map((p) => p.at)]; }

  private down = (e: PointerEvent) => {
    if (this.trip || this.drag) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const a = this.at(e);
    this.drag = { a, b: a, sx: e.clientX, sy: e.clientY, line: false, id: e.pointerId };
  };
  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.line && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 12) { d.line = true; d.a = near(d.a, this.pins(), 0.07) ?? d.a; }
    if (!d.line) return;
    const raw = this.at(e);
    d.b = near(raw, this.pins(), 0.045) ?? raw;
    this.words.textContent = `${this.strokes(d.a, d.b)} strokes`;
    this.draw();
  };
  private up = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (d.line && e.type === 'pointerup') {
      if (far(d.a, d.b) > 0.03) { const s = this.world.save; s.pencil = [...s.pencil, [d.a[0], d.a[1], d.b[0], d.b[1]] as [number, number, number, number]].slice(-6); this.saved(); }
    } else if (!d.line) this.choose(d.b);
    this.say();
    this.draw();
  };
  private strokes = (a: XY, b: XY) => Math.round(far(a, b) / STROKE);

  private choose(p: XY) {
    const w = this.world;
    // A place on the shore can be tapped on its picture, its name, or the water in front of it.
    const near = [...w.places().map((q) => ({ at: q.at, spot: q.spot as Spot | null, d: far(q.at, p) })),
      ...w.shores().map((q) => { const l = LANDMARKS.find((x) => x.id === q.id)!.at; return { at: q.at, spot: null, shore: q.id, d: Math.min(far(l, p), far([l[0], l[1] + 0.045], p), far(q.at, p) + 0.02) }; }),
      { at: PLACES.chapel, spot: 'chapel' as Spot | null, d: far(LANDMARKS.find((x) => x.id === 'steeple')!.at, p) + 0.01 }].filter((q) => q.d < 0.07).sort((a, b) => a.d - b.d)[0] as { at: XY; spot: Spot | null; shore?: ShoreId } | undefined;
    this.dry = false;
    if (near) this.to = { at: near.at, spot: near.spot, ...(near.shore ? { shore: near.shore } : {}) };
    else if (inLake(p, 0.012)) this.to = { at: p, spot: null };
    else { this.to = null; this.dry = true; }
  }
  private here() { const w = this.world, t = this.to; return !!t && far(t.at, w.save.boat) < 0.012 && (t.shore ?? null) === w.save.shore; }
  private allowed() { const w = this.world, t = this.to; return !!t && !this.here() && (t.shore ? w.shores().find((q) => q.id === t.shore)!.open : t.spot ? w.canReach(t.spot) : w.save.gear.boat); }

  private say() {
    const w = this.world, t = this.to, s = w.save;
    this.rub.hidden = !s.pencil.length;
    this.go.hidden = !this.allowed();
    this.go.textContent = s.gear.boat ? 'Row there' : 'Walk there';
    if (!t && this.dry) { this.words.textContent = 'That is dry land. The places with a name have somewhere to tie up.'; return; }
    if (!t) { this.words.textContent = s.gear.boat ? 'Tap where you want to go. Drag to draw a line.' : 'Tap where you want to go.'; return; }
    const name = t.shore ? SHORES[t.shore].name : t.spot ? w.name(t.spot) : 'Out on Stillwater';
    if (this.here()) this.words.textContent = `${name}. You are here.`;
    else if (this.allowed()) this.words.textContent = s.gear.boat ? `${capital(name)}, ${this.strokes(s.boat, t.at)} strokes away` : `${name}. There is a path.`;
    else this.words.textContent = !s.gear.boat ? 'You would need a boat. They sell all sorts at the boathouse.' : `${name}. Too deep there for the line you have.`;
  }

  private leave() {
    if (!this.allowed()) return;
    const a = this.world.save.boat, b = this.to!.at, shore = this.to!.shore, way = this.world.save.gear.boat ? [a, b] : path(a, b), d = way.reduce((n, p, i) => (i ? n + far(way[i - 1]!, p) : 0), 0);
    this.go.hidden = this.rub.hidden = true;
    this.words.textContent = this.world.save.gear.boat ? 'Rowing…' : 'Walking…';
    this.trip = { a, b, way, t: 0, lasts: Math.min(3.6, 1.1 + d * 3.4), stroke: 0, then: () => this.arrived(b, shore) };
  }

  update(dt: number) {
    const k = this.trip;
    if (!k) return;
    k.t += dt;
    k.stroke -= dt;
    if (k.stroke <= 0) { k.stroke = 0.62; this.oar(); }
    const p = Math.min(1, k.t / k.lasts), q = p * p * (3 - 2 * p);
    this.world.passing(along(k.way, q));
    this.draw();
    if (p >= 1) { this.trip = null; k.then(); }
  }

  /** Mist over every square of water nobody has rowed. */
  private fog() {
    const seen = this.world.save.seen, pic = this.pics.mist;
    if (!pic?.complete || !pic.naturalWidth || this.mistOf === seen.length) return;
    this.mistOf = seen.length;
    const N = 400, c = this.mist, g = c.getContext('2d')!, had = new Set(seen);
    c.width = N; c.height = N * MAP_H;
    for (let y = CELL / 2; y < MAP_H; y += CELL) for (let x = CELL / 2; x < 1; x += CELL) {
      // Tall things stand out of it, and the water by the dock is always clear.
      if (!inLake([x, y], 0.02) || had.has(cellOf([x, y])) || far([x, y], [0.5, 1.15]) < 0.13 || near([x, y], LANDMARKS.map((l) => l.at), 0.06)) continue;
      const w = CELL * 3.1 * N, j = Math.sin(x * 91 + y * 57);
      g.globalAlpha = 0.6;
      g.save(); g.translate(x * N, y * N); g.rotate(j * 0.5); g.drawImage(pic, -w / 2, -w / 2, w, w); g.restore();
    }
  }

  draw() {
    if (!this.wanted) return;
    const g = this.g, w = this.world, s = w.save, pic = this.pics.map;
    g.clearRect(0, 0, 1, MAP_H);
    if (pic?.complete && pic.naturalWidth) g.drawImage(pic, 0, 0, 1, MAP_H);
    this.fog();
    if (this.mist.width > 300) g.drawImage(this.mist, 0, 0, 1, MAP_H);
    const px = 1 / this.size;
    const line = (a: XY, b: XY, live: boolean, k = 0.5) => {
      g.save(); g.lineCap = 'round'; g.setLineDash([STROKE * 0.55, STROKE * 0.45].map((v) => v)); g.lineWidth = 2.6 * px; g.strokeStyle = live ? '#7e2417' : '#3a2a1c'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.restore();
      label(String(this.strokes(a, b)), [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 9 * px], 15, '#3a2114', true);
    };
    const label = (text: string, at: XY, size: number, col: string, bold = false) => {
      g.save(); g.scale(px, px); g.font = `${bold ? 700 : 400} ${size}px Averia, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const half = g.measureText(text).width / 2, x = Math.max(half + 4, Math.min(this.size - half - 4, at[0] / px));
      g.strokeStyle = 'rgba(243,230,196,.92)'; g.lineWidth = 4; g.strokeText(text, x, at[1] / px); g.fillStyle = col; g.fillText(text, x, at[1] / px); g.restore();
    };
    s.pencil.forEach(([ax, ay, bx, by], i) => line([ax, ay], [bx, by], false, [0.3, 0.7, 0.22, 0.78, 0.5, 0.38][i]));
    if (this.drag?.line) line(this.drag.a, this.drag.b, true);
    // Names keep clear of the ring where the boat ties up.
    const by: Record<string, XY> = { steeple: [0.105, -0.02], dock: [0, 0.052], quarry: [0.13, -0.012], pines: [-0.135, 0], house: [0, -0.052], pump: [0, 0.052] };
    for (const l of LANDMARKS) { const d = by[l.id] ?? [0, 0.047]; label(capital(l.name.replace(/^the /, '')), [l.at[0] + d[0], l.at[1] + d[1]], 13, '#33291c'); }
    for (const p of w.places()) {
      if (p.spot === 'dock') continue;
      const lit = w.canReach(p.spot), x = p.at[0], y = p.at[1];
      g.save(); g.globalAlpha = lit ? 1 : 0.55; g.fillStyle = '#7e2417'; g.beginPath(); g.arc(x, y, 5 * px, 0, 7); g.fill(); g.strokeStyle = '#f3e6c4'; g.lineWidth = 1.5 * px; g.stroke(); g.restore();
      label(w.name(p.spot), p.spot === 'reeds' ? [x + 0.135, y - 0.004] : [x, y + (p.spot === 'hidA' || p.spot === 'hidB' ? (far(s.boat, p.at) < 0.03 ? -27 : -15) : far(s.boat, p.at) < 0.03 ? 28 : 16) * px], 14, '#7e2417', true);
    }
    for (const q of w.shores()) { const l = LANDMARKS.find((z) => z.id === q.id)!.at; g.save(); g.globalAlpha = q.open ? 1 : 0.45; g.strokeStyle = '#7e2417'; g.lineWidth = 2 * px; g.setLineDash([3 * px, 4 * px]); g.beginPath(); g.moveTo(l[0] + (q.at[0] - l[0]) * 0.45, l[1] + (q.at[1] - l[1]) * 0.45); g.lineTo(...q.at); g.stroke(); g.setLineDash([]); g.fillStyle = '#f3e6c4'; g.beginPath(); g.arc(q.at[0], q.at[1], 4 * px, 0, 7); g.fill(); g.stroke(); g.restore(); }
    for (const c of s.traps) { const at = w.shores().find((q) => q.id === c.at)?.at ?? w.places().find((q) => q.spot === c.at)?.at, pic = this.pics.marker; if (at && pic?.complete && pic.naturalWidth) g.drawImage(pic, at[0] + 9 * px, at[1] - 25 * px, 18 * px, 24 * px); }
    if (this.to && !this.trip && !this.here()) { g.save(); g.strokeStyle = '#7e2417'; g.lineWidth = 3 * px; g.beginPath(); g.arc(this.to.at[0], this.to.at[1], 13 * px, 0, 7); g.stroke(); g.restore(); }
    const boat = this.pics.boat, dir = this.trip ? Math.atan2(this.trip.b[1] - this.trip.a[1], this.trip.b[0] - this.trip.a[0]) + Math.PI / 2 : 0;
    if (boat?.complete && boat.naturalWidth) { g.save(); g.translate(...s.boat); g.rotate(dir + Math.sin((this.trip?.t ?? 0) * 5) * 0.06); const z = 38 * px; if (s.gear.boat) g.drawImage(boat, -z / 2, -z / 2, z, z); else { g.fillStyle = '#d8432e'; g.beginPath(); g.arc(0, 0, 7 * px, 0, 7); g.fill(); g.strokeStyle = '#f3e6c4'; g.lineWidth = 2 * px; g.stroke(); } g.restore(); }
  }
}
