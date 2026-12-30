import { SPECIES } from '../config/fish';
import { FACTORS, WORDS, type Bait } from '../config/world';
import type { Input } from '../game/input';
import type { Session } from '../game/session';
import type { News, World } from '../game/world';
import { nextTime, type Wish } from '../lake/clock';
import { Book, titleOf } from './book';
import { art, byId, capital, el } from './dom';
import type { Hud } from './hud';
import { LakeMap } from './map';

const BAIT: Record<Bait, { pic: string; name: string; text: string }> = {
  worm: { pic: 'worm', name: 'Worm', text: 'Most things will look at a worm.' },
  minnow: { pic: 'baitfish', name: 'Minnow', text: 'For whatever eats minnows.' },
  grub: { pic: 'grub', name: 'Glowing grub', text: 'It was inside the lantern. It does not mind.' },
  thimble: { pic: 'thimble', name: 'Silver thimble', text: 'Found hanging in the apple tree. Someone’s initials are on it.' },
  candle: { pic: 'candle', name: 'Candle stub', text: 'It was alight when you found it, and it still is.' },
};
type Panel = 'bait' | 'book' | 'map' | 'sit';
export interface Deps { world: World; session: Session; input: Input; hud: Hud; save: () => void; sound: (name: 'paper' | 'oar' | 'tap' | 'found') => void }

/** Everything that is not the rod: buttons, book, map, papers, and sitting still. */
export class Panels {
  open: Panel | 'news' | null = null;
  private bar = byId('bar');
  private sky = byId('sky');
  private sheet = byId('sheet');
  private body = byId('body');
  private heading = byId('heading');
  private news = byId('news');
  private book: Book;
  private map: LakeMap;
  private wish: Wish = {};
  private skyWas = '';
  private wait = 0;
  private glance = 0;
  private here = 0;
  private greeted = false;
  private shown = '';

  constructor(private d: Deps) {
    this.book = new Book(d.world, this.body, (t) => { this.heading.textContent = t; });
    this.map = new LakeMap(d.world, (at) => { d.world.arrive(at); this.close(); this.wait = d.world.news.some((n) => n.type === 'found') ? 2.4 : 0.3; d.save(); }, () => d.sound('oar'), d.save);
    byId('close').addEventListener('click', () => this.close());
    this.sheet.addEventListener('click', (e) => { if (e.target === this.sheet) this.close(); });
    this.sky.addEventListener('click', () => this.show('sit'));
    for (const b of this.bar.querySelectorAll('button')) {
      const id = b.dataset.open as Panel;
      b.addEventListener('click', () => this.show(id));
      // A flick may well start on a button. Hand it over as soon as it is clearly not a tap.
      let first: PointerEvent | null = null;
      b.addEventListener('pointerdown', (e) => { first = e; });
      b.addEventListener('pointermove', (e) => { if (first && first.pointerId === e.pointerId && first.clientY - e.clientY > 16) { const f = first; first = null; b.releasePointerCapture?.(e.pointerId); d.input.adopt(f, e); } });
      for (const n of ['pointerup', 'pointercancel'] as const) b.addEventListener(n, () => { first = null; });
    }
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open !== 'news') this.close(); });
    d.input.gate = () => { if (d.world.sitting) { d.world.stand(); d.save(); return true; } return this.open !== null; };
  }

  /** The bottle was tapped. */
  read() {
    const p = this.d.world.openBottle();
    if (p) { this.d.sound('paper'); this.d.save(); this.wait = 0; }
  }

  show(p: Panel) {
    if (this.open || this.d.session.phase !== 'ready' || this.d.world.sitting) return;
    this.open = p;
    this.d.hud.showTitle(false);
    this.d.sound(p === 'book' || p === 'map' ? 'paper' : 'tap');
    this.sheet.className = `show ${p}`;
    this.heading.textContent = p === 'bait' ? 'On the hook' : p === 'sit' ? 'Sit a while' : '';
    if (p === 'bait') this.baits();
    if (p === 'sit') { this.wish = {}; this.sits(); }
    if (p === 'book') this.book.show('fish');
    if (p === 'map') this.map.show(this.body);
  }
  close() {
    if (this.open === 'news' || this.map.rowing) return;
    this.open = null;
    this.map.hide();
    this.sheet.className = this.sheet.className.replace('show', '').trim();
  }

  private baits() {
    const w = this.d.world;
    this.body.replaceChildren(...w.baits.map((b) => {
      const row = el('button', { class: 'choice', on: () => { w.save.bait = b; this.d.save(); this.d.sound('tap'); this.close(); } }, el('img', { src: art(BAIT[b].pic) }), el('span', {}, el('b', { text: BAIT[b].name }), el('span', { text: BAIT[b].text })));
      row.setAttribute('aria-pressed', String(w.save.bait === b));
      return row;
    }));
  }

  private sits() {
    const w = this.d.world, W = this.wish, any = !!(W.time || W.weather || W.moon);
    const row = <K extends 'time' | 'weather' | 'moon'>(k: K) => el('div', { class: 'chips' }, ...FACTORS[k].map((v) => {
      const b = el('button', { class: 'chip', text: capital(WORDS[k][v as never]), on: () => { if (W[k] === v) delete W[k]; else (W as Record<string, string>)[k] = v; this.d.sound('tap'); this.sits(); } });
      b.setAttribute('aria-pressed', String(W[k] === v));
      return b;
    }));
    const when = any ? nextTime(w.save.seed, w.time, W) : null, now = any && when !== null && when - w.time < 1;
    const wait = () => el('button', { class: 'main', text: any ? 'Wait for that' : 'Put the rod down', on: () => { this.close(); w.sit({ ...W }); } });
    this.body.replaceChildren(el('p', { text: 'Pour something hot and watch the lake go by. Tap when you have had enough.' }),
      now ? el('p', { class: 'main told', text: 'That is how it is now' }) : any && when === null ? el('p', { class: 'main told', text: 'Not any time soon' }) : wait(),
      el('p', { class: 'soft or', text: 'Or stay until it is' }), row('time'), row('weather'), row('moon'));
  }

  /** Cards for things that happened. */
  private tell(n: News) {
    const w = this.d.world, H = this.d.hud;
    const card = (title: string, text: string, button = 'All right', extra: HTMLElement[] = [], then?: () => void, cls = '') => {
      this.open = 'news';
      const done = () => { this.news.className = ''; this.open = null; this.wait = 0.4; then?.(); this.d.save(); };
      this.news.replaceChildren(el('div', { class: 'card' }, title ? el('h2', { text: title }) : null, el('p', { class: 'words', text }), ...extra, el('button', { class: 'main', text: button, on: done })));
      this.news.className = `show ${cls}`;
    };
    switch (n.type) {
      case 'bottle': H.note(w.save.papers.length < 2 ? 'Something is floating. Tap it' : 'Something is floating', 5); break;
      case 'paper': {
        const t = n.paper.target, first = w.save.papers.length === 1;
        const pic = t === 'hidA' || t === 'hidB' ? [] : [el('img', { class: 'sketch', src: art(t) })];
        card(titleOf(w, t), w.textOf(n.paper), 'Keep it', [el('p', { class: 'from', text: n.paper.from }), ...pic, ...(first ? [el('p', { class: 'soft', text: 'Papers go in your book.' })] : [])], undefined, 'paper');
        break;
      }
      case 'gear':
        if (n.what === 'boat') card('A boat', 'It has drifted in and is knocking against the boards. Nobody answers when you call. You can row out on the map now, all but the deep water by the steeple. That will want a longer line.', 'Borrow it');
        else card('A longer line', 'It was coiled in the bottom of the boat, tied with a neat knot. Long enough for the deep water by the steeple.', 'Take it');
        break;
      case 'bait': card(BAIT[n.what].name, `${BAIT[n.what].text} Tap Bait to put it on the hook.`, 'All right', [el('img', { class: 'thing', src: art(BAIT[n.what].pic) })]); break;
      case 'found': {
        const guess = n.place === 'hidA' ? 'The Orchard' : 'The Lane', box = el('input', { label: 'Name for this place' });
        box.maxLength = 24; box.placeholder = guess; box.autocomplete = 'off'; box.enterKeyHint = 'done';
        this.d.sound('found');
        card(n.place === 'hidA' ? 'Apple trees' : 'Street lamps', `${n.place === 'hidA' ? 'Growing out of the water, in fruit, a long way from land.' : 'Lit, in two rows, going down. Somebody still sees to them.'} It is not on anybody’s map. What will you call it?`, 'Write it down', [box], () => w.giveName(n.place, box.value), 'low');
        // The phone's keyboard covers the bottom of the screen.
        box.addEventListener('focus', () => this.news.classList.add('typing'));
        box.addEventListener('keydown', (e) => { if (e.key === 'Enter') box.blur(); });
        break;
      }
      case 'note': H.note(n.text, 6); break;
      case 'arrive': H.note(n.text, 3.6); break;
    }
  }

  update(dt: number) {
    const { world: w, session: s, input, hud } = this.d, ready = s.phase === 'ready', idle = ready && !this.open && !w.sitting;
    this.map.update(dt);
    this.wait -= dt;
    if (idle && s.t > 0.5 && this.wait <= 0 && !input.aiming && w.news.length) this.tell(w.news.shift()!);
    // The sky may come round while the boat sits in the right place.
    this.glance -= dt;
    if (this.glance <= 0 && (idle || w.sitting)) { this.glance = 0.5; if (w.lookAround()) { this.wait = 2.4; this.d.save(); } }
    if (w.sitting) { w.sitFor(dt); hud.sitting(w.skyWords()); if (!w.sitting) this.d.save(); }
    // Someone who has been here before does not need telling where they are for long.
    if (w.kinds > 0 && !this.greeted && (this.here += dt) > 6) { this.greeted = true; hud.showTitle(false); }
    const k = w.kinds, calm = idle && s.t > 0.35 && !input.aiming && !w.news.some((n) => n.type !== 'bottle');
    if (k > 0 && this.bar.hidden) this.bar.hidden = false;
    this.bar.classList.toggle('show', calm && k > 0);
    this.sky.classList.toggle('show', idle && k > 0 || (s.phase === 'wait' && k > 0));
    // New buttons arrive one at a time, when there is something to use them for.
    const want = `${k > 0}${w.baits.length > 1}${k > 2 || w.save.gear.boat}${w.save.bait}`;
    if (want !== this.shown) {
      this.shown = want;
      byId('b-bait').hidden = w.baits.length < 2;
      byId('b-map').hidden = !(k > 2 || w.save.gear.boat);
      byId('b-sit').hidden = k < 2;
      byId<HTMLImageElement>('bait-pic').src = art(BAIT[w.save.bait].pic);
    }
    const words = `${w.skyWords()}\n${w.name(w.save.spot) || 'Unnamed'}`;
    if (words !== this.skyWas) { this.skyWas = words; const [a, b] = words.split('\n'); byId('sky-words').textContent = a!; byId('sky-place').textContent = b!; }
  }
}
export const ALL = SPECIES.length;
