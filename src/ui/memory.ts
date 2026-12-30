import type { Bests } from '../game/session';

/** What this phone remembers. Everything works if storage is blocked. */
const KEY = 'strange-waters:m1';

interface Saved { muted: boolean; bests: Bests; learned: Record<string, number>; hour: number }

function read(): Partial<Saved> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? (v as Partial<Saved>) : {};
  } catch {
    return {};
  }
}

const numbers = (o: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries((o ?? {}) as object).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;

const saved = read();
export const memory = {
  muted: saved.muted === true,
  bests: numbers(saved.bests) as Bests,
  learned: numbers(saved.learned),
  /** Where the evening had got to, so a short visit picks up where the last one left off. */
  hour: typeof saved.hour === 'number' && Number.isFinite(saved.hour) ? saved.hour % 1 : undefined as number | undefined,
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ muted: this.muted, bests: this.bests, learned: this.learned, hour: this.hour }));
    } catch { /* private mode */ }
  },
};
