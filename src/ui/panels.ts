import { SPECIES } from '../config/fish';
import { FACTORS, WORDS, type Bait } from '../config/world';
import type { Cue } from '../audio/sound';
import type { Input } from '../game/input';
import type { Session } from '../game/session';
import type { News, World } from '../game/world';
import { nextTime, type Wish } from '../lake/clock';
import { Book, titleOf } from './book';
import { art, byId, capital, el } from './dom';
import { FINALE_ENDS, page, SHORES, type ShoreId } from '../config/story';
import { FLOATS } from '../game/trade';
import { speciesById, type Species } from '../config/fish';
import type { Save } from '../game/save';
import { alt, paint, type Shown } from './picture';
import { ADDRESS } from '../config/site';
import { ICON, Safe } from './safe';
import { Visit, leaf } from './visit';
import type { Hud } from './hud';
import { LakeMap } from './map';

const BAIT: Record<Bait, { pic: string; name: string; text: string }> = {
  worm: { pic: 'worm', name: 'Worm', text: 'Most things will look at a worm.' },
  minnow: { pic: 'baitfish', name: 'Minnow', text: 'For whatever eats minnows.' },
  grub: { pic: 'grub', name: 'Glowing grub', text: 'It was inside the lantern. It does not mind.' },
  thimble: { pic: 'thimble', name: 'Silver thimble', text: 'Found hanging in the apple tree. Someone’s initials are on it.' },
  candle: { pic: 'candle', name: 'Candle stub', text: 'It was alight when you found it, and it still is.' },
};
type Panel = 'bait' | 'book' | 'map' | 'sit' | 'shore' | 'picture';
export interface Deps { world: World; session: Session; input: Input; hud: Hud; save: () => void; sound: (name: Cue) => void; now: () => number; replace: (s: Save) => void; fetch: (names: string[]) => void }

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
  private visit: Visit;
  private prompt = byId('prompt');

  constructor(private d: Deps) {
    this.safe = new Safe(d.world, d.now, d.replace);
    this.book = new Book(d.world, this.body, (t) => { this.heading.textContent = t; }, this.safe, (s) => this.portrait(s));
    this.visit = new Visit(d.world, this.body, (t) => { this.heading.textContent = t; }, d.sound, d.save);
    this.map = new LakeMap(d.world, (at, shore) => { if (shore) d.world.moor(shore); else d.world.arrive(at); this.close(); this.wait = d.world.news.some((n) => n.type === 'found') ? 2.4 : 0.3; d.save(); }, () => d.sound('oar'), d.save);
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
    byId('p-shore').addEventListener('click', () => this.show('shore'));
    byId('p-note').addEventListener('click', () => this.readNote());
    byId('p-trap').addEventListener('click', () => this.lift());
    byId('p-bring').addEventListener('click', () => { this.show('book'); this.book.show('fish', null, true); });
    byId('keep').addEventListener('click', () => { const s = d.session, c = s.caught; if (this.open || !c || !s.keep()) return; d.hud.putAway(); d.sound('tap'); d.save(); d.hud.note(this.basketLine(), 2.6); });
    byId('paint').addEventListener('click', () => { const c = d.session.caught; if (!this.open && c && d.session.phase === 'reveal') this.frame({ species: c.species, kg: c.kg, line: c.note, ...(c.mut ? { mut: c.mut } : {}) }); });
    d.hud.offer = () => { const c = d.session.caught!, T = d.world.trade; return !T.buys(c.species.id) ? null : T.room > 0 ? 'Keep it' : null; };
    d.hud.full = () => d.world.trade.room <= 0 && d.world.trade.buys(d.session.caught!.species.id);
    d.input.gate = () => { if (d.world.sitting) { d.world.stand(); d.save(); return true; } return this.open !== null; };
  }

  /** The bottle was tapped. */
  read() {
    const p = this.d.world.openBottle();
    if (p) { this.d.sound('paper'); this.d.save(); this.wait = 0; }
  }

  private basketLine() { const s = this.d.world.save, T = this.d.world.trade; return T.room <= 0 ? 'That is the basket full. Nell Pyke buys fish, at the boathouse' : s.basket.length === 1 && !s.learned.sold ? 'In the basket. Nell Pyke buys fish, at the boathouse' : `In the basket. ${s.basket.length} of ${s.basket.length + T.room}`; }

  /** Up to three notes, all on one card. */
  readNote() {
    const s = this.d.world.save, notes = s.pinned;
    if (this.open || !notes?.length) return;
    s.pinned = null;
    this.d.world.tale.heard();
    this.d.sound('paper'); this.d.save();
    this.card(notes.length > 1 ? (s.spot === 'dock' && !s.shore ? 'Pinned to the post' : 'Tucked under the mug') : '', '', 'All right', notes.map((t) => el('p', { class: 'words note', text: t })), undefined, 'paper');
  }
  /** Brings up the trap here, and puts it back. */
  lift() {
    const w = this.d.world, T = w.trade, now = this.d.now(), t = T.trapHere;
    if (this.open || !t || this.d.session.phase !== 'ready' || w.sitting) return;
    const got = T.pull(now), names = new Map<string, number>();
    if (!got) return;
    for (const k of got.fish) names.set(speciesById(k.id)!.name, (names.get(speciesById(k.id)!.name) ?? 0) + 1);
    const list = [...names].map(([n, c]) => (c > 1 ? `${n}, ${c} of them` : n)).join('. '), p = got.page ? page(got.page) : undefined;
    this.d.sound('splash');
    if (p) w.tale.add(p.id, true);
    this.card('The trap', `${list ? `${list}. ${got.fish.length > 1 ? 'They are' : 'It is'} in the basket.${got.left ? ` There is no room for the other ${got.left}, so they stay down here.` : ''}` : p ? 'No fish. Something else.' : got.left ? 'Fish, but nowhere to put them. The basket is full. They will keep until it is not.' : 'Nothing yet. It fills slowly, about one fish an hour, and it does not like being watched.'}`, 'Put it back down', [...(p ? [leaf(w, p)] : []), ...(got.left ? [] : [el('button', { class: 'plain mid', text: 'Take it with you', on: () => { T.lift(); (this.news.querySelector('.main') as HTMLElement).click(); this.d.hud.note('The trap is with you. Set it again from Tackle', 3.6); } })])]);
  }
  /** The best one of its kind, from the book. */
  private portrait(s: Species) { const r = this.d.world.save.fish[s.id]; if (!r) return; this.frame({ species: s, kg: r.best.kg, line: s.notes[r.n % s.notes.length]!, ...(r.best.mut ? { mut: r.best.mut } : {}) }); }
  private frame(c: Shown) {
    const from = this.open;
    this.open = 'picture';
    this.d.sound('paper');
    this.sheet.className = 'show picture';
    this.heading.textContent = 'A picture to keep';
    const put = el('p', { class: 'soft mid', text: 'Mixing the paint…' });
    this.body.replaceChildren(put);
    paint(c).then(async (k) => {
      if (this.open !== 'picture') return;
      const img = el('img', { class: 'painted', src: k.toDataURL('image/jpeg', 0.92) }); img.loading = 'eager'; img.alt = alt(c);
      const blob = await new Promise<Blob | null>((ok) => k.toBlob(ok, 'image/jpeg', 0.92)), file = blob ? new File([blob], 'strange-waters.jpg', { type: 'image/jpeg' }) : null;
      let share = false; try { share = !!file && !!navigator.canShare?.({ files: [file] }); } catch { /* not here */ }
      if (this.open !== 'picture') return;
      put.textContent = 'Press and hold the picture to save it. It gives nothing away.';
      this.body.replaceChildren(img, ...(share ? [el('button', { class: 'main', text: 'Send it to someone', on: () => {
        // The way in goes along with the picture, on phones that take both.
        const both = { files: [file!], text: `Do you know what this is? https://${ADDRESS}/` };
        navigator.share(ADDRESS && navigator.canShare(both) ? both : { files: [file!] }).then(() => { const l = this.d.world.save.learned; l.sent = (l.sent ?? 0) + 1; this.d.save(); }, () => undefined);
      } })] : []), put);
    }).catch(() => { put.textContent = 'The paint would not dry. Try again in a moment.'; });
    this.back = from === 'book' ? () => { this.open = 'book'; this.sheet.className = 'show book'; this.book.show('fish', c.species.id); } : null;
  }
  private back: (() => void) | null = null;
  private safe: Safe;

  show(p: Panel) {
    if (this.open || this.d.session.phase !== 'ready' || this.d.world.sitting) return;
    this.open = p;
    this.d.hud.showTitle(false);
    this.d.sound(p === 'book' || p === 'map' ? 'paper' : 'tap');
    this.sheet.className = `show ${p}`;
    this.heading.textContent = p === 'bait' ? 'Tackle' : p === 'sit' ? 'Sit a while' : '';
    if (p === 'bait') this.baits();
    if (p === 'sit') { this.wish = {}; this.sits(); }
    if (p === 'book') this.book.show('fish');
    if (p === 'map') { this.map.show(this.body); this.d.fetch(this.d.world.shores().filter((q) => q.open).map((q) => `s_${q.id}`)); }
    if (p === 'shore') this.visit.show();
  }
  close() {
    if (this.open === 'news' || this.map.rowing) return;
    if (this.open === 'picture' && this.back) { const b = this.back; this.back = null; b(); return; }
    this.open = null;
    this.map.hide();
    this.sheet.className = this.sheet.className.replace('show', '').trim();
  }

  private baits() {
    const w = this.d.world, s = w.save, T = w.trade, n = s.basket.length, rows: HTMLElement[] = [];
    if (s.own.traps) {
      const h = T.trapHere;
      rows.push(el('h3', { text: s.own.traps > 1 ? 'Traps' : 'Trap' }), h ? el('p', { class: 'soft', text: 'There is one down here. Tap its cork to lift it.' }) : T.spare > 0 ? el('button', { class: 'choice', on: () => { if (!T.set(this.d.now())) return; this.d.sound('splash'); this.d.save(); this.close(); this.d.hud.note('Down it goes. Leave it a few hours', 4); } }, el('img', { src: art('trap') }), el('span', {}, el('b', { text: 'Let it down here' }), el('span', { text: 'It fills by itself, even with the game closed. Nothing in it spoils.' }))) : el('p', { class: 'soft', text: `${s.own.traps > 1 ? 'Both are' : 'It is'} down already: ${s.traps.map((t) => (t.at in SHORES ? SHORES[t.at as ShoreId].name : w.name(t.at as never))).join(', ')}.` }));
    }
    if (s.own.floats.length > 1) rows.push(el('h3', { text: 'Float' }), el('div', { class: 'floats' }, ...s.own.floats.map((f) => { const b = el('button', { label: FLOATS[f]?.name ?? f, on: () => { s.float = f; this.d.save(); this.d.sound('tap'); this.baits(); } }, el('img', { src: art(`bobber_${f}` === 'bobber_red' ? 'bobber' : `bobber_${f}`) })); b.setAttribute('aria-pressed', String(s.float === f)); return b; })));
    if (n || s.coins) rows.push(el('p', { class: 'soft purse2', text: `Basket: ${n} of ${n + T.room}. ${s.coins} ${s.coins === 1 ? 'coin' : 'coins'}.` }));
    this.body.replaceChildren(...(w.baits.length > 1 || rows.length ? [el('h3', { text: 'On the hook' })] : []), ...w.baits.map((b) => {
      const row = el('button', { class: 'choice', on: () => { w.save.bait = b; this.d.save(); this.d.sound('tap'); this.close(); } }, el('img', { src: art(BAIT[b].pic) }), el('span', {}, el('b', { text: BAIT[b].name }), el('span', { text: BAIT[b].text })));
      row.setAttribute('aria-pressed', String(w.save.bait === b));
      return row;
    }), ...rows);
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
    const next = w.save.own.extra.includes('glass') ? w.next() : null;
    this.body.replaceChildren(...(next ? [el('p', { class: 'glass' }, el('img', { src: art('glass') }), el('span', { text: `The glass says: ${next}.` }))] : []), el('p', { text: 'Pour something hot and watch the lake go by. Tap when you have had enough.' }),
      now ? el('p', { class: 'main told', text: 'That is how it is now' }) : any && when === null ? el('p', { class: 'main told', text: 'Not any time soon' }) : wait(),
      el('p', { class: 'soft or', text: 'Or stay until it is' }), row('time'), row('weather'), row('moon'));
  }

  /** Ashore, the place itself can be tapped as well as the button. */
  knock(): boolean {
    const s = this.d.world.save;
    if (!s.shore || this.open || this.d.session.phase !== 'ready' || this.d.world.sitting) return false;
    this.show('shore');
    return true;
  }

  private card = (title: string, text: string, button = 'All right', extra: HTMLElement[] = [], then?: () => void, cls = '') => {
    this.open = 'news';
    const done = () => { this.news.className = ''; this.open = null; this.wait = 0.4; then?.(); this.d.save(); };
    this.news.replaceChildren(el('div', { class: 'card' }, title ? el('h2', { text: title }) : null, text ? el('p', { class: 'words', text }) : null, ...extra, el('button', { class: 'main', text: button, on: done })));
    this.news.className = `show ${cls}`;
    // With nothing else to decide, a tap beside it will do.
    const from = performance.now();
    this.news.onclick = (e) => { if (e.target === this.news && extra.every((x) => x.tagName === 'P') && button === 'All right' && performance.now() - from > 700) done(); };
  };

  /** Cards for things that happened. */
  private tell(n: News) {
    const w = this.d.world, H = this.d.hud;
    const card = this.card;
    switch (n.type) {
      case 'bottle': H.note(w.save.papers.length < 2 ? 'Something is floating. Tap it' : 'Something is floating', 5); break;
      case 'paper': {
        const t = n.paper.target, first = w.save.papers.length === 1;
        const pic = t === 'hidA' || t === 'hidB' ? [] : [el('img', { class: 'sketch', src: art(t) })];
        card(titleOf(w, t), w.textOf(n.paper), 'Keep it', [el('p', { class: 'from', text: n.paper.from }), ...pic, ...(first ? [el('p', { class: 'soft', text: 'Papers go in your book.' })] : [])], undefined, 'paper');
        break;
      }
      case 'page': {
        const p = page(n.id)!;
        card(p.title, w.tale.textOf(p), 'Keep it', [el('p', { class: 'from', text: p.from }), ...(w.save.pages.length === 1 ? [el('p', { class: 'soft', text: 'This one is not about a fish. It goes in your book, under Journal.' })] : [])], undefined, 'paper');
        break;
      }
      case 'bait': card(BAIT[n.what].name, `${BAIT[n.what].text} Tap Tackle to put it on the hook.`, 'All right', [el('img', { class: 'thing', src: art(BAIT[n.what].pic) })]); break;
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

  /** The buttons that belong to a place: a door, a note, a trap. */
  private prompts(on: boolean) {
    const w = this.d.world, s = w.save, t = w.trade.trapHere;
    const want = [s.pinned?.length ? 1 : 0, t && w.trade.catchOf(t, this.d.now()) > 0 ? 1 : 0, s.shore ? SHORES[s.shore].go : '',
      // An icon on the home screen can open to an empty lake while the real one is still in the browser.
      !w.kinds && ICON ? 1 : 0], ids = ['p-note', 'p-trap', 'p-shore', 'p-bring'];
    ids.forEach((id, i) => { const b = byId(id); if (b.hidden === !!want[i]) b.hidden = !want[i]; });
    if (s.shore && byId('p-shore').textContent !== want[2]) byId('p-shore').textContent = String(want[2]);
    this.prompt.classList.toggle('show', on && want.some(Boolean));
  }

  update(dt: number) {
    const { world: w, session: s, input, hud } = this.d, ready = s.phase === 'ready', idle = ready && !this.open && !w.sitting;
    this.map.update(dt);
    byId('ui').classList.toggle('busy', this.open !== null);
    if (s.phase === 'finale') { if (s.t > FINALE_ENDS) { s.finish(); this.wait = 1.5; this.d.save(); const p = page('end')!; w.news.push({ type: 'page', id: p.id }); } }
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
    this.prompts(calm && this.wait <= 0);
    if (idle && k >= 8 && !w.save.learned.safe && this.wait <= 0 && !w.news.length && s.t > 1) { w.save.learned.safe = 1; this.card('Keep it safe', 'This lake lives on this phone and nowhere else, and some phones clear out what has not been opened for a week or so. This code can bring it all back. Send it to yourself.', 'Done', this.safe.offer(), undefined, 'keepsafe'); }
    this.sky.classList.toggle('show', idle && k > 0 || (s.phase === 'wait' && k > 0));
    // New buttons arrive one at a time, when there is something to use them for.
    const want = `${k > 0}${w.baits.length > 1}${k > 2 || w.save.gear.boat}${w.save.bait}${w.save.own.traps}${w.save.basket.length > 0}`;
    if (want !== this.shown) {
      this.shown = want;
      byId('b-bait').hidden = w.baits.length < 2 && !w.save.own.traps && !w.save.basket.length;
      byId('b-map').hidden = !(k > 2 || w.save.gear.boat || w.save.basket.length || w.save.learned.sold);
      byId('b-sit').hidden = k < 2;
      byId<HTMLImageElement>('bait-pic').src = art(BAIT[w.save.bait].pic);
    }
    const words = `${w.skyWords()}\n${w.whereabouts}`;
    if (words !== this.skyWas) { this.skyWas = words; const [a, b] = words.split('\n'); byId('sky-words').textContent = a!; byId('sky-place').textContent = b!; }
  }
}
export const ALL = SPECIES.length;
