import { SPECIES, speciesById, type Species } from '../config/fish';
import { FACTORS, WORDS, type Moment } from '../config/world';
import type { Memory } from '../game/save';
import type { World } from '../game/world';
import type { Paper } from '../lake/secrets';
import { formatWeight } from '../rules/catch';
import { THREADS, type Thread } from '../config/story';
import { SHORES } from '../config/story';
import { art, capital, el } from './dom';
import type { Safe } from './safe';
import { HOME } from '../config/site';
import { leaf } from './visit';

const COUNT = { rare: 'Two things have to be right.', epic: 'Three things have to be right.', mythic: 'Four things have to be right.' } as const;

/** "Dusk, fog, half moon. Stillwater, far out, with a worm." */
export function told(w: World, m: Moment, shore?: Memory['sh']): string {
  if (shore) return `${capital(WORDS.time[m.time])}, ${WORDS.weather[m.weather]}. By ${SHORES[shore].name.toLowerCase()}, with ${WORDS.bait[m.bait]}.`;
  return `${capital(WORDS.time[m.time])}, ${WORDS.weather[m.weather]}, ${WORDS.moon[m.moon]}. ${w.name(m.spot)}, ${WORDS.depth[m.depth]}, with ${WORDS.bait[m.bait]}.`;
}
export const titleOf = (w: World, t: string) => (t === 'hidA' ? w.save.names.hidA ?? 'A place in the lake' : t === 'hidB' ? w.save.names.hidB ?? 'Another place in the lake' : w.met(t) ? speciesById(t)!.name : capital(speciesById(t)!.called ?? ''));
const MUTE = { albino: 'pale', golden: 'golden', glowing: 'glowing', 'two-headed': 'two-headed', ancient: 'ancient' } as const;

type Tab = 'fish' | 'papers' | 'journal';
export class Book {
  tab: Tab = 'fish';
  private tie: Thread | null = null;
  private keeping = false;
  private open: string | null = null;
  constructor(private world: World, private body: HTMLElement, private title: (t: string) => void, private safe: Safe, private picture: (s: Species) => void) {}

  show(tab: Tab = this.tab, fish: string | null = null, keeping = false) {
    this.keeping = keeping;
    if (tab !== 'journal') this.tie = null;
    this.tab = tab;
    this.open = fish;
    this.draw();
  }
  /** True if there was a page to go back from. */
  back(): boolean {
    if (!this.open) return false;
    this.show('fish');
    return true;
  }

  private draw() {
    const w = this.world, B = this.body;
    B.replaceChildren();
    B.scrollTop = 0;
    if (this.keeping) { this.title(''); B.append(el('div', { class: 'page safe' }, ...this.safe.draw(() => this.show('fish')))); return; }
    if (this.open) { this.title(''); B.append(this.page(speciesById(this.open)!)); return; }
    this.title('');
    const tab = (id: Tab, text: string) => { const b = el('button', { class: 'tab', text, on: () => this.show(id) }); b.setAttribute('aria-pressed', String(this.tab === id)); return b; };
    B.append(el('div', { class: 'tabs' }, tab('fish', `Fish ${w.kinds}/${SPECIES.length}`), tab('papers', 'Papers'), w.save.pages.length ? tab('journal', 'Journal') : null));
    if (this.tab === 'papers') {
      const list = [...w.save.papers].reverse().map((id) => w.paper(id)).filter((p): p is Paper => !!p);
      if (!list.length) B.append(el('p', { class: 'soft', text: 'Nothing yet. Things float up to the boards now and then.' }));
      for (const p of list) B.append(this.sheet(p, true));
      return;
    }
    if (this.tab === 'journal') {
      const all = w.tale.pages(), list = [...all].reverse().filter((p) => !this.tie || p.threads.includes(this.tie));
      if (this.tie) { const b = el('button', { class: 'tie big', text: `${THREADS[this.tie].name}   ×`, label: 'Show every page', on: () => { this.tie = null; this.draw(); } }); b.style.setProperty('--c', THREADS[this.tie].col); B.append(b); }
      else B.append(el('p', { class: 'soft', text: 'Newest first. Pages tied with the same colour seem to belong together.' }));
      const ask = this.tie ? null : w.tale.errand, n = w.save.learned.asks ?? 0;
      if (ask) w.tale.heard();
      if (ask) B.append(el('article', { class: 'sheet ask' }, el('h4', { text: 'Still to do' }), el('p', { class: 'words', text: ask.text }), n ? el('p', { class: 'soft', text: n === 1 ? 'One thing done so far.' : `${n} things done so far.` }) : null));
      for (const p of list) B.append(leaf(w, p, (t) => { this.tie = t; this.draw(); }));
      return;
    }
    const part = (name: string, list: Species[]) => { if (list.length) B.append(el('h3', { text: name }), el('div', { class: 'shelf' }, ...list.map((s) => this.tile(s)))); };
    part('Ordinary', SPECIES.filter((s) => s.rarity === 'common'));
    part('Not quite ordinary', SPECIES.filter((s) => s.rarity === 'uncommon'));
    part('In the papers', SPECIES.filter((s) => s.called));
    B.append(el('button', { class: 'plain mid', text: 'Keep this lake safe, or move it', on: () => this.show('fish', null, true) }));
    if (HOME) {
      B.append(el('button', { class: 'plain mid', text: 'Say how it went', on: () => { location.href = './feedback.html'; } }));
      B.append(el('p', { class: 'soft mid', text: 'The game keeps daily totals: visits, first fish, and people who come back. Nothing about you or your lake is sent.' }));
    }
  }

  private tile(s: Species) {
    const w = this.world, met = w.met(s.id), heard = met || !s.called || w.papersOf(s.id).length > 0, fresh = s.called && !met && heard;
    return el('button', { class: `tile ${met ? 'met' : 'unmet'}`, label: met ? s.name : heard ? 'A fish you have not met' : 'Unknown', on: () => this.show('fish', s.id) },
      heard ? el('img', { src: art(s.id) }) : el('span', { class: 'none', text: '?' }), el('span', { class: 'name', text: met ? s.name : fresh ? capital(s.called!) : '' }));
  }

  /** One paper, as found. */
  sheet(p: Paper, titled = false) {
    const w = this.world;
    return el('article', { class: 'sheet', ...(titled && p.target !== 'hidA' && p.target !== 'hidB' ? { on: () => this.show('fish', p.target) } : {}) }, titled ? el('h4', { text: titleOf(w, p.target) }) : null, el('p', { class: 'words', text: w.textOf(p) }), el('p', { class: 'from', text: p.from }));
  }

  private page(s: Species) {
    const w = this.world, r = w.save.fish[s.id], papers = w.papersOf(s.id), out = el('div', { class: 'page' }, el('button', { class: 'plain back', text: 'All fish', on: () => this.show('fish') }));
    if (!r) {
      if (s.called && !papers.length) { out.append(el('span', { class: 'none big', text: '?' }), el('p', { class: 'soft', text: 'Nothing has been written down about this one. Not that you have found.' })); return out; }
      out.append(el('img', { class: 'portrait unmet', src: art(s.id) }), el('h2', { text: s.called ? capital(s.called) : 'Not met yet' }));
      if (s.called) out.append(el('p', { class: 'soft', text: COUNT[s.rarity as keyof typeof COUNT] }), ...papers.map((p) => this.sheet(p)));
      else out.append(el('p', { text: s.rumour ?? 'An ordinary fish, by the look of it. It will turn up.' }));
      return out;
    }
    const mem = (label: string, m: Memory) => el('p', { class: 'fact' }, el('b', { text: `${label}: ${formatWeight(m.kg)}. ` }), told(w, m.m, m.sh));
    out.append(el('img', { class: 'portrait', src: art(s.id) }), el('h2', { text: s.name }), el('p', { class: 'soft', text: r.n === 1 ? 'Caught once.' : `Caught ${r.n} times.` }));
    if (s.habit && (r.n >= 2 || s.needs)) out.append(el('p', { text: s.habit }));
    out.append(mem(r.n > 1 ? 'First' : 'Caught', r.first));
    if (r.best.at !== r.first.at) out.append(mem('Heaviest', r.best));
    if (r.muts?.length) out.append(el('p', { class: 'fact', text: `Also seen ${r.muts.map((m) => MUTE[m]).join(', ')}.` }));
    out.append(el('button', { class: 'act', text: 'Make a picture', on: () => this.picture(s) }));
    if (papers.length) out.append(el('h3', { text: 'What was written' }), ...papers.map((p) => this.sheet(p)));
    return out;
  }
}
export { FACTORS };
