import { between, makeRng } from '../rules/rng';

export const STROKE_SIZE = 1024;

/**
 * A tile of overlapping brush strokes. Each pixel remembers how far away the
 * middle of its stroke is, so a shader can give a whole stroke one colour.
 * R,G: offset to the stroke's middle, in texels. B: stroke id 0..1. A: bristle relief 0..1.
 */
export function strokeMap(seed: number, count: number, len: readonly [number, number], thick: readonly [number, number]): Float32Array {
  const N = STROKE_SIZE, M = N - 1, r = makeRng(seed), out = new Float32Array(N * N * 4), done = new Uint8Array(N * N);
  interface Stroke { cx: number; cy: number; L: number; T: number; id: number; slope: number; bow: number; y0: number; rows: number[] }
  const strokes: Stroke[] = [];
  for (let i = 0; i < count; i++) {
    const cx = r() * N, cy = r() * N, L = between(r, len[0], len[1]) / 2, T = between(r, thick[0], thick[1]) / 2;
    const id = r(), slope = (r() - 0.5) * 0.12, bow = (r() - 0.5) * 0.12 * T;
    const y0 = Math.floor(cy - T * 1.6), y1 = Math.ceil(cy + T * 1.6), rows: number[] = [];
    let bristle = r(), ragL = r() * 0.1, ragR = r() * 0.14;
    for (let y = y0; y <= y1; y++) {
      // Neighbouring bristles lift off at nearly the same place, so ends look brushed and not torn.
      bristle = bristle * 0.35 + r() * 0.65;
      ragL = Math.max(0, Math.min(0.2, ragL + (r() - 0.5) * 0.05));
      ragR = Math.max(0, Math.min(0.26, ragR + (r() - 0.5) * 0.07));
      rows.push(bristle, ragL, ragR);
    }
    strokes.push({ cx, cy, L, T, id, slope, bow, y0, rows });
  }
  // The last stroke lies on top, so start there and never paint what is already covered.
  for (let i = count - 1; i >= 0; i--) {
    const { cx, cy, L, T, id, slope, bow, y0, rows } = strokes[i]!, blunt = Math.min(0.5, (T * 1.6) / L), x0 = Math.floor(cx - L), x1 = cx + L;
    for (let n = 0; n < rows.length; n += 3) {
      const y = y0 + n / 3, row = (y & M) * N, bristle = rows[n]!, left = -1 + rows[n + 1]!, right = 1 - rows[n + 2]!;
      for (let x = x0; x <= x1; x++) {
        const k = row + (x & M);
        if (done[k]) continue;
        const u = (x - cx) / L, v = (y - cy - slope * (x - cx) - bow * u * u * 4) / T;
        const edge = 1 - v * v;
        if (edge <= 0) continue;
        // Rounded ends: a brush, not a scan line.
        const round = (1 - Math.sqrt(edge)) * blunt;
        if (u < left + round || u > right - round) continue;
        const o = k * 4;
        done[k] = 1;
        out[o] = cx - x;
        out[o + 1] = cy - y;
        out[o + 2] = id;
        out[o + 3] = Math.min(1, 0.32 + bristle * 0.45 + (v < -0.5 ? 0.22 : v > 0.55 ? -0.2 : 0));
      }
    }
  }
  return out;
}

/** Four independent tiling noise fields in one texture. */
export function noiseMap(seed: number, N = 256): Uint8Array {
  const out = new Uint8Array(N * N * 4);
  for (let ch = 0; ch < 4; ch++) {
    const r = makeRng(seed + ch * 101), sum = new Float32Array(N * N);
    let amp = 1, total = 0;
    for (const cells of [8, 16, 32, 64]) {
      const g = Float32Array.from({ length: cells * cells }, r);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = (x / N) * cells, gy = (y / N) * cells, xi = Math.floor(gx), yi = Math.floor(gy);
        const fx = gx - xi, fy = gy - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const at = (a: number, b: number) => g[((b + cells) % cells) * cells + ((a + cells) % cells)]!;
        sum[y * N + x]! += amp * ((at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy);
      }
      total += amp;
      amp *= 0.5;
    }
    let lo = 1e9, hi = -1e9;
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    void total;
    for (let i = 0; i < N * N; i++) out[i * 4 + ch] = Math.round(((sum[i]! - lo) / (hi - lo)) * 255);
  }
  return out;
}
