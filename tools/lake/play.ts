/**
 * The game as text, on the real rules, for people and agents testing clues blind. Fights are won for you.
 *   npx vite build --ssr tools/lake/play.ts --outDir <dir> ; node <dir>/play.js <name> <command...>
 * Never prints an answer. State is kept in <dir>/<name>.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPECIES, speciesById } from '../../src/config/fish';
import { FACTORS, LANDMARKS, STROKE, inLake, type Bait, type XY } from '../../src/config/world';
import { newSave, type Save } from '../../src/game/save';
import { Session } from '../../src/game/session';
import { World } from '../../src/game/world';
import { nextTime } from '../../src/lake/clock';
import { makeRng } from '../../src/rules/rng';
import { titleOf, told } from '../../src/ui/book';

const [, , who = 'me', cmd = 'help', ...rest] = process.argv, file = join(dirname(fileURLToPath(import.meta.url)), `${who}.json`);
interface State { save: Save; now: number }
const st: State = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : (() => { const now = 1.8e12; let h = 2166136261; for (const c of `lake:${who}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return { now, save: newSave(h >>> 0, now) }; })();
const save = st.save, w = new World(save, makeRng((save.seed ^ (save.casts * 7919) ^ Math.floor(st.now / 1000)) >>> 0), () => st.now), say = (...t: string[]) => console.log(...t);
const S = 1 / STROKE, u = (v: number) => Math.round(v * S);
const news = () => {
  for (let i = 0; i < 9 && (w.news.length || save.bottle); i++) {
    if (!w.news.length) { w.openBottle(); continue; }
    const n = w.news.shift()!;
    if (n.type === 'paper') say(`\n* A bottle, with a paper in it, about "${titleOf(w, n.paper.target)}":\n    ${w.textOf(n.paper)}\n    (${n.paper.from})`);
    if (n.type === 'gear') say(n.what === 'boat' ? '\n* A boat has drifted in. You can row anywhere on the map now.' : '\n* You find a longer line: you can fish at the Drowned Chapel now.');
    if (n.type === 'bait') say(`\n* New bait: ${n.what}.`);
    if (n.type === 'note') say(`\n* ${n.text}`);
    if (n.type === 'arrive') say(`You are at: ${n.text}`);
    if (n.type === 'found') { say(`\n*** You found somewhere that is not on the map: ${n.place === 'hidA' ? 'apple trees growing out of the water' : 'two rows of lit street lamps going down into the lake'}.`); w.giveName(n.place, ''); }
  }
};
const here = () => say(`${w.skyWords()}. ${w.name(save.spot)}. Bait: ${save.bait}. Casts so far: ${save.casts}. Kinds caught: ${w.kinds} of ${SPECIES.length}.`);
switch (cmd) {
  case 'look': here(); break;
  case 'cast': {
    const len = { short: 0.12, middle: 0.5, long: 0.95 }[rest[0] ?? ''];
    if (!len) { say('cast short | middle | long'); break; }
    const n = Math.min(5, Number(rest[1] ?? 1) || 1);
    for (let i = 0; i < n; i++) {
      const s = new Session(makeRng((save.seed ^ (save.casts * 104729)) >>> 0), w);
      s.cast(len, 0);
      let quiet = false;
      for (let k = 0; k < 60 * 200 && s.phase !== 'bite'; k++) { s.update(1 / 30); st.now += 1000 / 30; quiet ||= s.quiet > 0.6; for (const e of s.drain()) if (e.type === 'sign') say(`  (${e.text})`); }
      if (quiet) say('  (Everything went quiet while you waited.)');
      const h = s.hooked!, m = w.moment(s.castDist);
      const r = w.onLanded(h as never, m);
      st.now += 25_000;
      say(`Caught: ${h.species.name}, ${h.kg.toFixed(2)} kg${r.first ? (h.species.called && w.papersOf(h.species.id).length ? `   *** So this is ${h.species.called}!` : '   <- your first') : ''}`);
      w.maybeBottle();
      news();
    }
    here();
    break;
  }
  case 'bait': if (w.baits.includes(rest[0] as Bait)) { save.bait = rest[0] as Bait; here(); } else say(`You have: ${w.baits.join(', ')}`); break;
  case 'papers': for (const id of save.papers) { const p = w.paper(id)!; say(`- [${titleOf(w, p.target)}${w.solved(p.target) ? ', solved' : ''}] ${w.textOf(p)} (${p.from})`); } break;
  case 'book': {
    for (const s of SPECIES) { const r = save.fish[s.id]; if (r) say(`${s.name}: caught ${r.n}. ${r.n >= 2 && s.habit ? s.habit : ''} First: ${told(w, r.first.m)}`); else if (!s.called) say(`(not met) ${s.rumour ?? 'an ordinary fish'}`); }
    const unknown = SPECIES.filter((s) => s.called && !w.met(s.id));
    for (const s of unknown) if (w.papersOf(s.id).length) say(`(papers mention "${s.called}": ${{ rare: 'two', epic: 'three', mythic: 'four' }[s.rarity as 'rare']} things have to be right)`);
    say(`${unknown.filter((s) => !w.papersOf(s.id).length).length} more fish are blank pages.`);
    break;
  }
  case 'map': say('Distances in strokes. x grows to the east, y grows to the south.'); for (const l of LANDMARKS) say(`  ${l.name}: x ${u(l.at[0])}, y ${u(l.at[1])}`); for (const p of w.places()) say(`  ${w.name(p.spot)} (fishing place): x ${u(p.at[0])}, y ${u(p.at[1])}${w.canReach(p.spot) ? '' : '  (cannot reach yet)'}`); say(`  You: x ${u(save.boat[0])}, y ${u(save.boat[1])}`); break;
  case 'row': {
    const text = rest.join(' ').toLowerCase(), pl = w.places().find((p) => w.name(p.spot).toLowerCase().includes(text)), n = rest.map(Number);
    const at: XY | null = pl ? pl.at : n.length >= 2 && n.every(Number.isFinite) ? [n[0]! / S, n[1]! / S] : null;
    if (!at || !inLake(at, 0.012)) { say('row <place name> or row <x> <y>, on the water'); break; }
    if (pl ? !w.canReach(pl.spot) : !save.gear.boat) { say('You cannot get there yet.'); break; }
    const a = save.boat; for (let i = 0; i <= 30; i++) w.passing([a[0] + ((at[0] - a[0]) * i) / 30, a[1] + ((at[1] - a[1]) * i) / 30]);
    st.now += 4000; w.arrive(at); news(); here(); break;
  }
  case 'sit': {
    const wish: Record<string, string> = {}, map: Record<string, string> = { none: 'new', no: 'new' };
    for (const x of rest) { const v = map[x] ?? x; for (const k of ['time', 'weather', 'moon'] as const) if ((FACTORS[k] as readonly string[]).includes(v)) wish[k] = v; }
    const t = Object.keys(wish).length ? nextTime(save.seed, w.time, wish as never) : w.time + 120;
    if (t === null) say('Not any time soon.'); else save.skipped += Math.max(0, t - w.time) + 1;
    here(); break;
  }
  default: say('Commands: look | cast short|middle|long [times, up to 5] | bait <name> | papers | book | map | row <place or x y> | sit <any of: dawn day dusk night, clear rain fog storm, new half full>');
}
news();
save.last = w.time;
void speciesById;
writeFileSync(file, JSON.stringify(st));
