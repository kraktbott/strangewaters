import { ADDRESS } from '../config/site';
import type { Species } from '../config/fish';
import type { Mutation } from '../game/save';
import { formatWeight } from '../rules/catch';
import { art } from './dom';

/** Only what a stranger may know: which fish, how heavy, and one line. Never where, when or with what. */
export interface Shown { species: Species; kg: number; mut?: Mutation; line: string }
const W = 1080, H = 1350;
const load = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = art(n); });
const rng = (seed: number) => () => ((seed = (Math.imul(seed, 48271) >>> 0) % 2147483647) / 2147483647);
const TINT: Record<Mutation, string> = { albino: 'saturate(.12) brightness(1.45)', golden: 'sepia(1) saturate(2.6) brightness(1.12)', glowing: 'saturate(1.3) brightness(1.25) drop-shadow(0 0 26px rgba(150,255,205,.9))', 'two-headed': '', ancient: 'saturate(.5) brightness(.8) sepia(.35)' };

/** A painting of one catch, tall enough to fill a phone. */
export async function paint(c: Shown): Promise<HTMLCanvasElement> {
  const [fish, shore] = await Promise.all([load(c.species.id), load('shore'), document.fonts?.load('700 90px Averia').catch(() => undefined), document.fonts?.load('400 40px Averia').catch(() => undefined)]);
  const k = document.createElement('canvas'), g = k.getContext('2d')!, r = rng(c.species.id.length * 7919 + 31);
  k.width = W; k.height = H;
  // Evening above, the same evening below, in broad strokes.
  const Y = 790, ramp = (stops: readonly (readonly [number, string])[], a: number, b: number) => { const q = g.createLinearGradient(0, a, 0, b); for (const [t, col] of stops) q.addColorStop(t, col); return q; };
  g.fillStyle = ramp([[0, '#2c4257'], [0.55, '#8d7480'], [1, '#e9a273']], 0, Y); g.fillRect(0, 0, W, Y);
  g.fillStyle = ramp([[0, '#b97f69'], [0.18, '#4d6067'], [1, '#0f2329']], Y, H); g.fillRect(0, Y, W, H - Y);
  const sun = g.createRadialGradient(W * 0.5, Y - 70, 20, W * 0.5, Y - 70, 620); sun.addColorStop(0, 'rgba(255,226,170,.75)'); sun.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, Y);
  const stroke = (x: number, y: number, len: number, w: number, a: number, col: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, len, w, 0, 0, 7); g.fill(); g.restore(); };
  for (let i = 0; i < 620; i++) { const y = r() * Y, t = y / Y, d = r(); stroke(r() * W, y, 50 + r() * 190, 4 + r() * 13, (r() - 0.5) * 0.12, d < 0.4 ? `rgba(38,54,74,${0.2 * (1 - t) + 0.03})` : d < 0.75 ? `rgba(196,150,158,${0.05 + 0.16 * t})` : `rgba(255,208,160,${0.05 + 0.24 * t})`); }
  // The same far shore as in the game, coloured for the evening, and again upside down in the water.
  const far = document.createElement('canvas'), f = far.getContext('2d')!, fw = W * 1.7, fhh = (fw * shore.height) / shore.width;
  far.width = fw; far.height = Math.ceil(fhh); f.drawImage(shore, 0, 0, fw, fhh); f.globalCompositeOperation = 'source-atop'; f.fillStyle = 'rgba(40,52,62,.78)'; f.fillRect(0, 0, fw, fhh); f.fillStyle = ramp([[0, 'rgba(236,150,110,.1)'], [1, 'rgba(236,160,115,.42)']], 0, fhh); f.fillRect(0, 0, fw, fhh);
  g.drawImage(far, -W * 0.3, Y - fhh * 0.94); g.save(); g.globalAlpha = 0.5; g.translate(0, Y); g.scale(1, -0.8); g.drawImage(far, -W * 0.3, -fhh * 0.94); g.restore();
  for (let i = 0; i < 900; i++) { const t = r() ** 1.5, y = Y + 3 + t * (H - Y), lit = r(), mid = Math.exp(-(((r() - 0.5) * 2) ** 2)); stroke(r() * W, y, 26 + t * 190, 1.6 + t * 9, (r() - 0.5) * 0.02, lit < 0.34 ? `rgba(255,206,152,${(0.3 * (1 - t) + 0.03) * mid})` : lit < 0.7 ? `rgba(66,104,112,${0.1 + 0.14 * (1 - t)})` : `rgba(8,24,30,${0.1 + t * 0.16})`); }
  for (let i = 0; i < 150; i++) { const t = r() ** 1.3, y = Y + 5 + t * 260; stroke(W * 0.5 + (r() - 0.5) * W * (0.1 + t * 0.34), y, 20 + t * 90, 2 + t * 5, 0, `rgba(255,226,174,${0.42 * (1 - t)})`); }
  // The fish, and a little light behind it so the outline reads at any size.
  const long = Math.min(W * 0.96, (600 * fish.width) / fish.height, W * (0.62 + 0.36 * Math.min(1, c.species.length / 0.6))), fh = (long * fish.height) / fish.width, cy = 470;
  const halo = g.createRadialGradient(W / 2, cy, 30, W / 2, cy, long * 0.62); halo.addColorStop(0, 'rgba(255,240,205,.5)'); halo.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = halo; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, cy); g.rotate(-0.045); g.filter = 'blur(16px) brightness(0) opacity(.4)'; g.drawImage(fish, -long / 2 + 10, -fh / 2 + 26, long, fh); g.filter = (c.mut && TINT[c.mut]) || 'none'; g.drawImage(fish, -long / 2, -fh / 2, long, fh);
  if (c.mut === 'two-headed') { g.save(); g.beginPath(); g.rect(-long, -fh, long, fh * 2); g.clip(); g.translate(0, fh * 0.2); g.rotate(0.24); g.drawImage(fish, -long / 2, -fh / 2, long, fh); g.restore(); g.drawImage(fish, -long / 2, -fh / 2, long, fh); }
  g.restore();
  g.fillStyle = ramp([[0, 'rgba(10,26,32,0)'], [1, 'rgba(10,26,32,.72)']], 830, 1010); g.fillRect(0, 830, W, H - 830);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(8,18,22,.6)'; g.shadowBlur = 14;
  const text = (t: string, y: number, size: number, col: string, bold = false, most = W - 130) => { let z = size; do g.font = `${bold ? 700 : 400} ${z}px Averia, Georgia, serif`; while (g.measureText(t).width > most && (z -= 2) > 20); g.fillStyle = col; g.fillText(t, W / 2, y); };
  text(c.species.name, 972, 96, '#fbf1d8', true);
  text(formatWeight(c.kg), 1040, 52, '#ffdf9e');
  g.font = '400 42px Averia, Georgia, serif';
  // Lines of about the same length, so no word is left on its own.
  const full = g.measureText(c.line).width, most = W - 220, wide = full <= most ? most : Math.max((full / Math.ceil(full / most)) * 1.12, 300), lines: string[] = [''];
  for (const w of c.line.split(' ')) { const l = lines[lines.length - 1]!, n = l ? `${l} ${w}` : w; if (g.measureText(n).width > wide && l) lines.push(w); else lines[lines.length - 1] = n; }
  lines.slice(0, 4).forEach((l, i) => text(l, 1112 + i * 52, 42, '#fbf1d8'));
  text(ADDRESS ? `Strange Waters · ${ADDRESS}` : 'Strange Waters', 1318, 32, 'rgba(251,241,216,.8)');
  // Edges a little darker, as a painting that has hung somewhere.
  const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.4, W / 2, H * 0.5, H * 0.85); v.addColorStop(0, 'rgba(8,18,22,0)'); v.addColorStop(1, 'rgba(8,18,22,.5)'); g.shadowBlur = 0; g.fillStyle = v; g.fillRect(0, 0, W, H);
  return k;
}
export const alt = (c: Shown) => `A painting of ${c.species.name}, ${formatWeight(c.kg)}. ${c.line}`;
