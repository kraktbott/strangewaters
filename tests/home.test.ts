import { expect, test } from 'vitest';
import { atHome, SITE } from '../src/config/site';
import { fromCode, toCode } from '../src/game/code';
import { newSave } from '../src/game/save';
import { age, today } from '../src/game/tally';

const DAY = 86400e3, T0 = Date.UTC(2027, 0, 4, 12);

test('days opened are counted once each, and go along with a moved lake', () => {
  const s = newSave(7, T0);
  for (const d of [0, 0.1, 1, 8]) today(s, T0 + d * DAY);
  expect(age(s, T0 + 8 * DAY)).toEqual({ day: 9, opened: 3 });
  const moved = fromCode(toCode(s), T0 + 8 * DAY);
  if ('error' in moved) throw new Error(moved.error);
  today(moved.save, T0 + 8 * DAY); today(moved.save, T0 + 9 * DAY);
  expect(age(moved.save, T0 + 9 * DAY)).toEqual({ day: 10, opened: 4 });
});

test('a lake from before days were counted, or a clock set back, never gives nonsense', () => {
  const s = newSave(7, T0);
  expect(age(s, T0)).toEqual({ day: 1, opened: 1 });
  today(s, T0); today(s, T0 - 9 * DAY);
  expect(age(s, T0 - 9 * DAY)).toEqual({ day: 1, opened: 2 });
});

test('home is the game’s own address and nowhere else', () => {
  expect(atHome(`${SITE}/`)).toBe(true); expect(atHome(`${SITE}/index.html`)).toBe(true);
  for (const u of ['http://localhost:4173/', 'https://kraktbott.github.io/', `${SITE}-two/`, 'https://someone.github.io/strangewaters/', '']) expect(atHome(u)).toBe(false);
});
