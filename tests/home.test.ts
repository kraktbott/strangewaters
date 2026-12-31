import { describe, expect, test } from 'vitest';
import { addressOf, atHome, counterFor, PAGES } from '../src/config/site';
import { arrive, daysSince, firstDay, visit } from '../src/game/tally';
import type { Shelf } from '../src/game/save';
import { COUNTED, Counts, sheet, wanted } from '../server/index';

const DAY = 86400e3, T0 = Date.UTC(2027, 0, 4, 12);
const box = (): Shelf & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }; };

describe('what a phone adds to the totals', () => {
  test('each thing once, and a new visit only after a while away', () => {
    const s = box();
    expect(visit(s, T0, false)).toEqual(['new', 'visit', 'day']);
    expect(visit(s, T0 + 60e3, false)).toEqual([]);
    expect(visit(s, T0 + 120e3, true)).toEqual(['fish']);
    expect(visit(s, T0 + 2 * 3600e3, true)).toEqual(['visit']);
    expect(visit(s, T0 + DAY, true)).toEqual(['visit', 'day']);
    expect(visit(s, T0 + 7 * DAY, true)).toEqual(['visit', 'day', 'week']);
    expect(visit(s, T0 + 8 * DAY, true)).toEqual(['visit', 'day']);
    expect(visit(s, T0 + 20 * DAY, true)).toEqual(['visit', 'day', 'fortnight']);
    expect(daysSince(s, T0 + 20 * DAY)).toBe(21);
  });
  test('says nothing when it cannot remember, and survives nonsense', () => {
    expect(visit(null, T0, true)).toEqual([]);
    expect(visit({ getItem: () => null, setItem: () => { throw new Error('full'); } }, T0, true)).toEqual([]);
    const s = box(); s.setItem('strange-waters:tally', '{"first":"x"'); expect(visit(s, T0, false)).toContain('new');
    // A clock set back is a visit like any other, and never a negative number of days.
    expect(visit(s, T0 - 9 * DAY, false)).toEqual(['visit', 'day']);
  });
  test('a lake brought to another phone is the same person, not a new one', () => {
    const old = box(), icon = box();
    visit(old, T0, true); visit(old, T0 + 8 * DAY, true);
    arrive(icon, T0 + 8 * DAY, firstDay(old), true);
    expect(visit(icon, T0 + 8 * DAY, true)).toEqual(['visit', 'day']);
    expect(visit(icon, T0 + 15 * DAY, true)).toEqual(['visit', 'day', 'fortnight']);
    expect(daysSince(icon, T0 + 15 * DAY)).toBe(16);
  });
  test('only words the counter knows', () => { const s = box(); for (const d of [0, 1, 8, 15]) for (const w of visit(s, T0 + d * DAY, true)) expect(COUNTED).toContain(w); });
});

describe('the counter', () => {
  const at = 'https://strangewaters.example.workers.dev';
  const ask = (body: string, headers: Record<string, string> = { origin: at }) => wanted(new Request(`${at}/count`, { method: 'POST', body, headers }));
  test('takes only known words from the game itself', async () => {
    expect(await ask('visit,day')).toEqual(['visit', 'day']);
    expect(await ask('visit,visit')).toEqual(['visit']);
    for (const bad of ['', 'visit,me@example.com', 'x'.repeat(500), 'constructor']) expect(await ask(bad)).toBeNull();
    expect(await ask('visit', { origin: 'https://elsewhere.example' })).toBeNull();
    expect(await ask('visit', {})).toBeNull();
    expect(await ask('visit', { origin: 'https://kraktbott.github.io' })).toEqual(['visit']);
    expect(await ask('visit', { origin: 'https://someone.github.io' })).toBeNull();
    expect(await wanted(new Request(`${at}/count`))).toBeNull();
  });
  test('stores a day, a word and a number, and nothing else', async () => {
    const said: unknown[][] = [];
    const c = new Counts({ storage: { sql: { exec: (q, ...v) => { said.push([q, ...v]); return { toArray: () => [] }; } } } });
    await c.fetch(new Request('https://counts/', { method: 'POST', body: 'new,visit', headers: { 'user-agent': 'a phone', 'cf-connecting-ip': '192.0.2.1' } }));
    expect(said).toHaveLength(3);
    for (const [, day, word, ...more] of said.slice(1)) { expect(day).toMatch(/^\d{4}-\d\d-\d\d$/); expect(['new', 'visit']).toContain(word); expect(more).toEqual([]); }
  });
  test('the page adds up', () => {
    const page = sheet([{ day: '2027-01-04', what: 'new', n: 4 }, { day: '2027-01-11', what: 'week', n: 2 }, { day: '2027-01-11', what: 'day', n: 3 }]);
    expect(page).toContain('<dd>4</dd>'); expect(page).toContain('50% of phones'); expect(page).toContain('<td>2027-01-11</td><td>3</td>');
    expect(sheet([])).toContain('Nobody has been yet');
    expect(sheet([{ day: '2027-01-04', what: 'new', n: 4 }])).toContain('too early to say');
  });
});

test('home is the game’s own address and nowhere else', () => {
  expect(atHome('strangewaters.example.workers.dev')).toBe(true);
  expect(atHome('kraktbott.github.io')).toBe(true);
  expect(addressOf('kraktbott.github.io', '/strangewaters/')).toBe(PAGES.slice(8));
  expect(addressOf('kraktbott.github.io', '/strangewaters/index.html')).toBe(PAGES.slice(8));
  expect(addressOf('strangewaters.example.workers.dev', '/')).toBe('strangewaters.example.workers.dev');
  expect(addressOf('localhost', '/')).toBe('');
  expect(counterFor('strangewaters.example.workers.dev')).toBe('./count');
  expect(counterFor('kraktbott.github.io')).toMatch(/^https:.*\/count$/);
  for (const h of ['localhost', 'claude.ai', 'abc.claudeusercontent.com', 'workers.dev', 'workers.dev.example.com', 'someone.github.io', '']) expect(atHome(h)).toBe(false);
});
