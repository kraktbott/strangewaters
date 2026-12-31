import type { Shelf } from './save';

/** What this phone remembers so each thing is counted once. It never leaves the phone. */
interface Tally { first: number; day: number; at: number; done: string[] }
const KEY = 'strange-waters:tally', AWAY = 30 * 60e3;

const dayOf = (now: number) => Math.floor((now - new Date(now).getTimezoneOffset() * 60e3) / 86400e3);
function read(shelf: Shelf): Tally | null {
  try { const t = JSON.parse(shelf.getItem(KEY) ?? 'null') as Tally | null; return t && [t.first, t.day, t.at].every(Number.isFinite) && Array.isArray(t.done) ? t : null; } catch { return null; }
}

/** The words to add to the totals for this visit. Nothing about the phone, the player or the lake. */
export function visit(shelf: Shelf | null, now: number, fish: boolean): string[] {
  if (!shelf) return [];
  const had = read(shelf), today = dayOf(now), t: Tally = had ?? { first: today, day: -1, at: 0, done: [] }, out: string[] = [];
  const once = (w: string, is: boolean) => { if (is && !t.done.includes(w)) { t.done.push(w); out.push(w); } };
  once('new', true);
  if (now - t.at > AWAY || now < t.at) out.push('visit');
  if (today !== t.day) out.push('day');
  once('fish', fish);
  once('week', today - t.first >= 7);
  once('fortnight', today - t.first >= 14);
  t.at = now; t.day = today;
  // If it cannot be remembered it is not counted, or one phone would look like many.
  try { shelf.setItem(KEY, JSON.stringify(t)); } catch { return []; }
  return out;
}

/** Days since this phone first opened the lake, counting the first as 1. */
export function daysSince(shelf: Shelf | null, now: number): number { const t = shelf && read(shelf); return t ? dayOf(now) - t.first + 1 : 0; }

export function send(words: string[]): void {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!words.length || n.globalPrivacyControl || n.doNotTrack === '1') return;
  void fetch('./count', { method: 'POST', body: words.join(), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => undefined);
}
