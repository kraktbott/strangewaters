import type { Save } from './save';

/** Which day it is where the player is. */
const dayOf = (now: number) => Math.floor((now - new Date(now).getTimezoneOffset() * 60e3) / 86400e3);

/** Notes in the lake itself that it was opened today. It is only ever shown to the player, in the feedback message. */
export function today(s: Save, now: number): void {
  const d = dayOf(now), l = s.learned;
  l.since = Math.min(d, l.since ?? d);
  if (d !== l.today) { l.today = d; l.days = (l.days ?? 0) + 1; }
}

/** How long ago the lake was begun, counting that day as 1, and on how many days it was opened. */
export function age(s: Save, now: number): { day: number; opened: number } {
  const d = dayOf(now);
  return { day: Math.max(1, d - (s.learned.since ?? d) + 1), opened: Math.max(1, s.learned.days ?? 1) };
}
