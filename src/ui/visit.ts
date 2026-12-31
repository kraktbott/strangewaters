import { PEOPLE, SHORES, THREADS, page, type Page, type Thread, type Who } from '../config/story';
import type { World } from '../game/world';
import type { Good } from '../game/trade';
import { speciesById } from '../config/fish';
import { art, el } from './dom';

type Sound = (n: 'paper' | 'tap' | 'coins') => void;
export const PIC: Record<string, string> = { boat: 'boat', line: 'line', trap: 'trap', basket: 'basket', glass: 'glass', lamps: 'lamps', wireless: 'wireless' };

const pic = (g: Good) => art(g.id.startsWith('float:') ? `bobber_${g.id.slice(6)}` : PIC[g.pic] ?? g.pic);
/** What to do with it now. */
const USE: Record<string, string> = { boat: 'She is tied up outside. Open the map.', line: 'It is on the reel.', trap: 'Let it down from Tackle, wherever you are.', basket: 'You have moved the fish across.', glass: 'Look under Sit.', lamps: 'They are up already.', wireless: 'It is on the dock, humming.', floats: 'It is on the line. Change it under Tackle.' };

/** A page of the story, as it looks wherever it is shown. */
export function leaf(w: World, p: Page, tie?: (t: Thread) => void) {
  return el('article', { class: 'sheet tale' }, el('h4', { text: p.title }), el('p', { class: 'words', text: w.tale.textOf(p) }), el('p', { class: 'from', text: p.from }),
    tie ? el('div', { class: 'ties' }, ...p.threads.map((t) => { const b = el('button', { class: 'tie', text: THREADS[t].name, on: () => tie(t) }); b.style.setProperty('--c', THREADS[t].col); return b; })) : null);
}

/** Going ashore: somebody's kitchen, or something to look at. */
export class Visit {
  private who: Who | null = null;
  private view: 'talk' | 'show' | 'shop' = 'talk';
  /** What was just bought, and until when the shelf takes no notice of fingers. */
  private just: Good | null = null;
  private deaf = 0;
  private said: { text: string; page?: string } = { text: '' };
  constructor(private w: World, private body: HTMLElement, private title: (t: string) => void, private sound: Sound, private save: () => void) {}

  show() {
    const id = this.w.save.shore!, S = SHORES[id];
    this.who = S.who ?? null;
    this.view = 'talk';
    this.hear(S.who ? this.w.tale.greet(S.who, id) : this.w.tale.land(id));
    this.draw();
  }
  private hear(x: { text: string; page?: string }) { this.said = x; if (x.page) { this.w.tale.add(x.page, true); this.sound('paper'); } this.save(); }

  private row = 0;
  private draw(stay = false) {
    const w = this.w, id = w.save.shore!, P = this.who ? PEOPLE[this.who] : null, B = this.body, s = w.save;
    this.title(P ? P.name : SHORES[id].name);
    const words = el('p', { class: 'words said', text: this.said.text }), got = this.said.page ? page(this.said.page) : undefined;
    const top = el('div', { class: P ? 'meet' : '' }, P ? el('img', { class: 'face', src: art(`p_${this.who}`) }) : null, el('div', {}, this.said.text ? words : null));
    const act = (text: string, on: () => void, main = false) => el('button', { class: main ? 'main' : 'act', text, on: () => { this.sound('tap'); on(); this.draw(); } });
    const out: (HTMLElement | null)[] = [top];
    if (this.view === 'talk') {
      if (got) out.push(leaf(w, got), el('p', { class: 'soft mid', text: s.pages.length === 1 ? 'You put it in your book, under Journal.' : 'It is in your journal.' }));
      if (P) out.push(el('div', { class: 'acts' },
        this.who === 'pyke' ? act('Buy and sell', () => { this.view = 'shop'; }) : null,
        act(got ? 'Go on talking' : 'Talk', () => this.hear({ text: w.tale.chat(this.who!) })),
        s.pages.length ? act('Show a page', () => { this.view = 'show'; }) : null));
    }
    if (this.view === 'show') {
      this.said = { text: '' };
      out[0] = el('p', { class: 'soft', text: 'Hold out which page?' });
      out.push(el('div', { class: 'pages' }, ...[...w.tale.pages()].reverse().map((p) => { const b = el('button', { class: 'pick', on: () => { this.view = 'talk'; this.hear(w.tale.show(this.who!, p.id)); this.draw(); } }, el('b', { text: p.title }), el('span', { text: p.from })); if (w.tale.asked(this.who!, p.id)) b.classList.add('old'); return b; })), act('Never mind', () => { this.view = 'talk'; }));
    }
    if (this.view === 'shop') out.splice(0, 9, ...this.shop(act));
    if (this.view !== 'shop') this.just = null;
    const at = B.scrollTop;
    B.replaceChildren(...out.filter((x): x is HTMLElement => !!x));
    B.scrollTop = stay ? at : 0;
  }

  private shop(act: (t: string, on: () => void, main?: boolean) => HTMLElement): HTMLElement[] {
    const w = this.w, T = w.trade, s = w.save, n = s.basket.length;
    const purse = el('p', { class: 'purse' }, el('img', { src: art('coin') }), el('b', { text: `${s.coins}` }), el('span', { text: s.coins === 1 ? 'coin' : 'coins' }));
    const sell = n ? el('button', { class: 'main', text: `Sell ${n === 1 ? 'the fish' : `all ${n} fish`} for ${T.basketWorth}`, on: () => { this.deaf = performance.now() + 700; this.just = null; T.sell(); this.sound('coins'); this.save(); this.draw(); } }) : el('p', { class: 'soft mid', text: 'Your basket is empty. Keep a fish when you catch it, and she will buy it.' });
    // What each sort is worth, so it is clear what to keep next time.
    const sorts = new Map<string, { n: number; c: number }>();
    for (const k of s.basket) { const name = speciesById(k.id)!.name, x = sorts.get(name) ?? { n: 0, c: 0 }; x.n++; x.c += T.worth(k); sorts.set(name, x); }
    const list = n > 1 ? el('p', { class: 'soft mid', text: [...sorts].sort((a, b) => b[1].c - a[1].c).slice(0, 5).map(([name, x]) => `${name}${x.n > 1 ? ` ×${x.n}` : ''} for ${x.c}`).join(', ') + (sorts.size > 5 ? ', and some others.' : '.') }) : null;
    const goods = T.goods(), just = this.just;
    if (just) goods.splice(Math.min(this.row, goods.length), 0, just);
    return [purse, ...(just ? [el('p', { class: 'mid', text: `${just.name}. Yours now.` })] : []), sell, ...(list ? [list] : []), el('h3', { text: 'On the shelf' }), ...goods.map((g, i) => {
      if (g === just) { const b = el('button', { class: 'choice good yours' }, el('img', { src: pic(g) }), el('span', {}, el('b', { text: g.name }), el('span', { text: USE[g.pic] ?? g.text })), el('b', { class: 'cost', text: 'Yours' })); b.disabled = true; return b; }
      const can = s.coins >= g.cost, b = el('button', { class: `choice good${can ? '' : ' dear'}`, on: () => { if (performance.now() < this.deaf) { this.deaf = performance.now() + 700; return; } if (!T.buy(g.id)) return; this.deaf = performance.now() + 700; this.just = g; this.row = i; this.sound('coins'); this.save(); this.draw(true); } }, el('img', { src: pic(g) }), el('span', {}, el('b', { text: g.name }), el('span', { text: g.text })), el('b', { class: 'cost', text: `${g.cost}` }));
      b.disabled = !can;
      return b;
    }), act('Back', () => { this.view = 'talk'; this.said = { text: '' }; this.hear({ text: w.tale.chat('pyke') }); })];
  }
}
