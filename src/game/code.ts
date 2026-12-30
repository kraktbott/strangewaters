import { SPECIES } from '../config/fish';
import { FACTORS, FACTOR_NAMES, type Moment } from '../config/world';
import { mend, type Memory, type Save } from './save';

/*
 * The whole lake as one piece of text, to move it to another phone or keep it safe.
 * SW1-<letters>. Inside: how long it should be, a checksum, then the save, packed small.
 */
const MARK = 'SW', V = '1', LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export type CodeError = 'not a code' | 'cut short' | 'damaged' | 'newer';

const checksum = (b: Uint8Array) => { let h = 2166136261; for (const x of b) h = Math.imul(h ^ x, 16777619); return h >>> 0; };
const to64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i]! << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0); s += LETTERS[n >> 18]! + LETTERS[(n >> 12) & 63]! + (i + 1 < b.length ? LETTERS[(n >> 6) & 63]! : '') + (i + 2 < b.length ? LETTERS[n & 63]! : ''); } return s; };
const from64 = (s: string) => { const out = new Uint8Array(Math.floor((s.length * 3) / 4)); let n = 0, bits = 0, k = 0; for (const c of s) { n = (n << 6) | LETTERS.indexOf(c); bits += 6; if (bits >= 8) { bits -= 8; out[k++] = (n >> bits) & 255; n &= (1 << bits) - 1; } } return out.subarray(0, k); };

// Repeats are pointed at instead of written again: 0 length, back, back.  Anything rare is written plainly.
const HINT = new TextEncoder().encode('"first":["best":["learned":{"written":{"names":{"hidA":"hidB":"gear":{"boat":true,"line":true"papers":["pages":["shown":["calls":{"pencil":[["own":{"basket":"traps":[{"at":"since":"pinned":"notes":["told":["seenAt":"rung":null,"float":"red"');
function squeeze(src: Uint8Array): Uint8Array {
  const b = new Uint8Array(HINT.length + src.length), out: number[] = [], at = new Map<number, number[]>();
  b.set(HINT); b.set(src, HINT.length);
  const key = (i: number) => (b[i]! << 16) | (b[i + 1]! << 8) | b[i + 2]!, note = (i: number) => { if (i + 2 < b.length) { const k = key(i), l = at.get(k); if (l) l.push(i); else at.set(k, [i]); } };
  for (let i = 0; i < HINT.length; i++) note(i);
  for (let i = HINT.length; i < b.length;) {
    let len = 0, from = 0;
    if (i + 2 < b.length) for (const j of (at.get(key(i)) ?? []).slice(-64)) { if (i - j > 65535) continue; let n = 3; while (n < 255 && i + n < b.length && b[j + n] === b[i + n]) n++; if (n >= len) { len = n; from = j; } }
    if (len > 4) { out.push(0, len, (i - from) >> 8, (i - from) & 255); for (let k = 0; k < len; k++) note(i + k); i += len; }
    else { if (b[i] === 0) out.push(0, 0); else out.push(b[i]!); note(i); i++; }
  }
  return Uint8Array.from(out);
}
function spread(src: Uint8Array, limit = 400_000): Uint8Array {
  const out = [...HINT];
  for (let i = 0; i < src.length;) {
    if (src[i] !== 0) { out.push(src[i++]!); continue; }
    const len = src[i + 1] ?? 0; i += 2;
    if (!len) { out.push(0); continue; }
    const back = (src[i]! << 8) | src[i + 1]!; i += 2;
    if (!back || back > out.length || out.length > limit) throw new Error('bad');
    for (let k = 0; k < len; k++) out.push(out[out.length - back]!);
  }
  return Uint8Array.from(out.slice(HINT.length));
}

type Small = [number, number, string, string?, string?];
const pack = (m: Memory): Small => { const s: Small = [Math.round(m.kg * 1000), Math.round(m.at), FACTOR_NAMES.map((f) => (FACTORS[f] as readonly string[]).indexOf(m.m[f])).join('')]; if (m.mut || m.sh) s.push(m.mut ?? ''); if (m.sh) s.push(m.sh); return s; };
const open = ([g, at, f, mut, sh]: Small): Memory => ({ kg: Math.max(0.001, g / 1000), at, m: Object.fromEntries(FACTOR_NAMES.map((n, i) => [n, FACTORS[n][Number(f[i])]])) as unknown as Moment, ...(mut ? { mut: mut as Memory['mut'] } : {}), ...(sh ? { sh: sh as Memory['sh'] } : {}) });

export function toCode(s: Save): string {
  const { fish, seen, ...rest } = s, top = Math.max(-1, ...seen), cells = new Uint8Array((top >> 3) + 1);
  for (const c of seen) cells[c >> 3]! |= 1 << (c & 7);
  const small = { ...rest, fish: SPECIES.flatMap((x) => { const r = fish[x.id]; return r ? [[x.id, r.n, pack(r.first), r.best.at === r.first.at ? 0 : pack(r.best), ...(r.muts ? [r.muts] : [])]] : []; }), seen: to64(cells) };
  const body = squeeze(new TextEncoder().encode(JSON.stringify(small))), all = new Uint8Array(body.length + 7), n = body.length, c = checksum(body);
  all.set([n >> 16, (n >> 8) & 255, n & 255, c >>> 24, (c >> 16) & 255, (c >> 8) & 255, c & 255]); all.set(body, 7);
  return `${MARK}${V}.${to64(all)}`;
}

/** Reads a code back. Spaces, line breaks and words around it do no harm. */
export function fromCode(text: string, now: number): { save: Save } | { error: CodeError } {
  // Messaging apps wrap long lines, so the gaps come out first.
  const m = /SW(\d+)\.([\s\S]*)/.exec(text.replace(/[\u200b-\u200d\ufeff]/g, ''));
  if (!m) return { error: 'not a code' };
  if (m[1] !== V) return { error: 'newer' };
  const letters = m[2]!.replace(/\s+/g, ''), end = letters.search(/[^A-Za-z0-9_-]/), all = from64(end < 0 ? letters : letters.slice(0, end));
  if (all.length < 8) return { error: 'cut short' };
  const n = (all[0]! << 16) | (all[1]! << 8) | all[2]!, sum = ((all[3]! << 24) | (all[4]! << 16) | (all[5]! << 8) | all[6]!) >>> 0;
  if (n > 200_000) return { error: 'damaged' };
  if (all.length < 7 + n) return { error: 'cut short' };
  const body = all.slice(7, 7 + n);
  if (checksum(body) !== sum) return { error: 'damaged' };
  try {
    const small = JSON.parse(new TextDecoder().decode(spread(body))) as Record<string, unknown> & { fish: [string, number, Small, Small | 0, string[]?][]; seen: string };
    const fish = Object.fromEntries(small.fish.map(([id, k, a, b, muts]) => { const first = open(a); return [id, { n: k, first, best: b ? open(b) : first, ...(muts ? { muts } : {}) }]; }));
    const cells = from64(small.seen), seen: number[] = []; cells.forEach((v, i) => { for (let k = 0; k < 8; k++) if (v & (1 << k)) seen.push(i * 8 + k); });
    const save = mend({ ...small, fish, seen }, now);
    return save ? { save } : { error: 'damaged' };
  } catch { return { error: 'damaged' }; }
}
