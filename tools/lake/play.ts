/**
 * The game as text, on the real rules, for people and agents testing clues blind. Fights are won for you.
 *   npx vite build --ssr tools/lake/play.ts --outDir <dir> ; node <dir>/play.js <name> <command...>
 * Never prints an answer. State is kept in <dir>/<name>.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPECIES, speciesById } from '../../src/config/fish';
import { FINALE, PEOPLE, ROPE, RUNG, RUNG_MANY, SHORES, page } from '../../src/config/story';
import { FACTORS, LANDMARKS, STROKE, inLake, type Bait, type XY } from '../../src/config/world';
import { newSave, type Save } from '../../src/game/save';
import { Session } from '../../src/game/session';
import { World } from '../../src/game/world';
import { nextTime } from '../../src/lake/clock';
import { makeRng } from '../../src/rules/rng';
import { titleOf, told } from '../../src/ui/book';

const [, , who = 'me', cmd = 'help', ...rest] = process.argv, file = join(dirname(fileURLToPath(import.meta.url)), `${who}.json`);
interface State { save: Save; now: number; rope?: boolean }
const st: State = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : (() => { const now = 1.8e12; let h = 2166136261; for (const c of `lake:${who}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return { now, save: newSave(h >>> 0, now) }; })();
const save = st.save, w = new World(save, makeRng((save.seed ^ (save.casts * 7919) ^ Math.floor(st.now / 1000)) >>> 0), () => st.now), say = (...t: string[]) => console.log(...t);
const S = 1 / STROKE, u = (v: number) => Math.round(v * S);
const news = () => {
  for (let i = 0; i < 9 && (w.news.length || save.bottle); i++) {
    if (!w.news.length) { w.openBottle(); continue; }
    const n = w.news.shift()!;
    if (n.type === 'paper') say(`\n* A bottle, with a paper in it, about "${titleOf(w, n.paper.target)}":\n    ${w.textOf(n.paper)}\n    (${n.paper.from})`);
    if (n.type === 'page') { const p = page(n.id)!; say('\n* A page for your journal:'); leaf(p.id); }
    if (n.type === 'bait') say(`\n* New bait: ${n.what}.`);
    if (n.type === 'note') say(`\n* ${n.text}`);
    if (n.type === 'arrive') say(`You are at: ${n.text}`);
    if (n.type === 'found') { say(`\n*** You found somewhere that is not on the map: ${n.place === 'hidA' ? 'apple trees growing out of the water' : 'two rows of lit street lamps going down into the lake'}.`); w.giveName(n.place, ''); }
  }
};
const leaf = (id: string) => { const p = page(id)!; say(`    "${p.title}" (${p.from})\n    ${w.tale.textOf(p).replace(/\n/g, '\n    ')}`); };
const ashore = (x: { text: string; page?: string }) => { if (x.text) say(x.text); if (x.page) { w.tale.add(x.page, true); say('* Added to your journal:'); leaf(x.page); } };
const here = () => say(`${w.skyWords()}. ${w.whereabouts}.${save.shore ? ` (You can go ashore: "visit")` : ''}${save.pinned ? ' (There is a note: "note")' : ''}${w.trade.trapHere ? ' (Your trap is here: "lift")' : ''} Coins: ${save.coins}. Basket: ${save.basket.length}. Bait: ${save.bait}. Casts so far: ${save.casts}. Kinds caught: ${w.kinds} of ${SPECIES.length}.`);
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
      for (let k = 0; k < 60 * 200 && s.phase !== 'bite' && s.phase !== 'rope'; k++) { s.update(1 / 30); st.now += 1000 / 30; quiet ||= s.quiet > 0.6; for (const e of s.drain()) if (e.type === 'sign') say(`  (${e.text})`); }
      if (quiet) say('  (Everything went quiet while you waited.)');
      if (s.phase === 'rope') { say(`*** ${ROPE.feel} ${ROPE.how}  (Here: "pull <how many times>", straight away, or anything else to let it go.)`); st.rope = true; break; }
      const h = s.hooked!, m = w.moment(s.castDist);
      const r = w.onLanded(h as never, m), kept = w.trade.keep({ id: h.species.id, kg: h.kg });
      st.now += 25_000;
      say(`Caught: ${h.species.name}, ${h.kg.toFixed(2)} kg${r.first ? (h.species.called && w.papersOf(h.species.id).length ? `   *** So this is ${h.species.called}!` : '   <- your first') : ''}${kept ? ' (kept)' : w.trade.buys(h.species.id) ? ' (basket full, let go)' : ''}`);
      w.maybeBottle();
      news();
    }
    here();
    break;
  }
  case 'pull': {
    const n = Number(rest[0]);
    if (!st.rope || !(n > 0)) { say('There is nothing to pull.'); break; }
    st.rope = false; w.tale.ring(n);
    if (n === 4) { for (const [, t] of FINALE) say(`  ${t}`); w.news.push({ type: 'page', id: 'end' }); say('\n(The story has an ending, and that was it. The fishing goes on.)'); } else say(RUNG[n] ?? RUNG_MANY);
    break;
  }
  case 'visit': {
    if (!save.shore) { say('You are not at a place on the shore. "row <place>" to get to one.'); break; }
    const S = SHORES[save.shore], P = S.who && PEOPLE[S.who];
    if (P) say(`${P.name}. You can: talk | show <title of a page>${S.who === 'pyke' ? ' | shop | sell | buy <thing>' : ''}`);
    ashore(S.who ? w.tale.greet(S.who, save.shore) : w.tale.land(save.shore)); break;
  }
  case 'talk': { const who = save.shore && SHORES[save.shore].who; if (who) say(w.tale.chat(who)); else say('Nobody here.'); break; }
  case 'show': {
    const who = save.shore && SHORES[save.shore].who, q = rest.join(' ').toLowerCase(), all = w.tale.pages(), p = all.find((x) => x.title.toLowerCase() === q) ?? all.find((x) => x.title.toLowerCase().includes(q));
    if (!who) say('Nobody here.'); else if (!p) say('No page called that.'); else ashore(w.tale.show(who, p.id)); break;
  }
  case 'shop': case 'sell': case 'buy': {
    if (save.shore !== 'boathouse') { say('Only at the boathouse.'); break; }
    if (cmd === 'sell') say(`Sold for ${w.trade.sell()}.`);
    if (cmd === 'buy') { const g = w.trade.goods().find((x) => x.name.toLowerCase().includes(rest.join(' ').toLowerCase())); say(g && w.trade.buy(g.id) ? `Bought: ${g.name}.` : 'You cannot buy that.'); }
    say(`Coins: ${save.coins}. On the shelf: ${w.trade.goods().map((g) => `${g.name} ${g.cost} (${g.text})`).join(' | ')}`); break;
  }
  case 'trap': say(w.trade.set(st.now) ? 'Down it goes. It fills over about eight hours: "away <hours>" closes the game for a while.' : 'No trap to put down here.'); break;
  case 'lift': { const got = w.trade.pull(st.now); if (!got) { say('No trap here.'); break; } say(`In the trap: ${got.fish.map((k) => speciesById(k.id)!.name).join(', ') || 'no fish'}.${got.left ? ` ${got.left} more will not fit in the basket, and stay in the trap.` : ''}`); if (got.page) ashore({ text: '', page: got.page }); break; }
  case 'away': { const h = Math.min(24, Number(rest[0]) || 1); save.seenAt = st.now; st.now += h * 3.6e6; w.tale.comeBack(st.now); say(`You come back ${h} hours later.`); here(); break; }
  case 'note': for (const t of save.pinned ?? ['There is no note.']) say(`- ${t}`); save.pinned = null; w.tale.heard(); break;
  case 'journal': if (w.tale.errand) w.tale.heard(), say(`Still to do: ${w.tale.errand.text}`); for (const id of save.pages) { leaf(id); say(`    tied with: ${page(id)!.threads.join(', ')}`); } break;
  case 'bait': if (w.baits.includes(rest[0] as Bait)) { save.bait = rest[0] as Bait; here(); } else say(`You have: ${w.baits.join(', ')}`); break;
  case 'papers': for (const id of save.papers) { const p = w.paper(id)!; say(`- [${titleOf(w, p.target)}${w.solved(p.target) ? ', solved' : ''}] ${w.textOf(p)} (${p.from})`); } break;
  case 'book': {
    for (const s of SPECIES) { const r = save.fish[s.id]; if (r) say(`${s.name}: caught ${r.n}. ${r.n >= 2 && s.habit ? s.habit : ''} First: ${told(w, r.first.m)}`); else if (!s.called) say(`(not met) ${s.rumour ?? 'an ordinary fish'}`); }
    const unknown = SPECIES.filter((s) => s.called && !w.met(s.id));
    for (const s of unknown) if (w.papersOf(s.id).length) say(`(papers mention "${s.called}": ${{ rare: 'two', epic: 'three', mythic: 'four' }[s.rarity as 'rare']} things have to be right)`);
    say(`${unknown.filter((s) => !w.papersOf(s.id).length).length} more fish are blank pages.`);
    break;
  }
  case 'map': say('Distances in strokes. x grows to the east, y grows to the south.'); for (const l of LANDMARKS) say(`  ${l.name}: x ${u(l.at[0])}, y ${u(l.at[1])}`); for (const q of w.shores()) say(`  ${SHORES[q.id].name}: you can land there${q.open ? '' : ' once you have a boat'}`); for (const p of w.places()) say(`  ${w.name(p.spot)} (fishing place): x ${u(p.at[0])}, y ${u(p.at[1])}${w.canReach(p.spot) ? '' : '  (cannot reach yet)'}`); say(`  You: x ${u(save.boat[0])}, y ${u(save.boat[1])}`); break;
  case 'row': {
    const sh = w.shores().find((q) => SHORES[q.id].name.toLowerCase().replace('the ', '') === rest.join(' ').toLowerCase().replace('the ', ''));
    if (sh) { if (!sh.open) { say('You would need a boat. They sell all sorts at the boathouse.'); break; } st.now += 4000; w.moor(sh.id); news(); here(); break; }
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
  default: say('Commands: look | cast short|middle|long [times, up to 5] | bait <name> | papers | book | map | row <place or x y> (walks, if you have no boat) | visit | talk | show <page title> | journal | shop | sell | buy <thing> | trap | lift | away <hours> | note | sit <any of: dawn day dusk night, clear rain fog storm, new half full>');
}
if (cmd !== 'cast' && cmd !== 'pull') st.rope = false;
news();
save.last = w.time;
void speciesById;
writeFileSync(file, JSON.stringify(st));
