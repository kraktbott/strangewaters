import { ASKS, ASK_MORE, THANKS_MORE, DOCK, DOCK_AFTER, DOCK_M, DOCK_FIRST, LAST_TIME, LAST_WEATHER, PAGES, PEOPLE, SHORES, page, type Page, type ShoreId, type Thread, type Who, type Ask } from '../config/story';
import { SPECIES } from '../config/fish';
import { formatWeight } from '../rules/catch';
import { meets } from '../config/world';
import { TUNING } from '../config/tuning';
import { WORDS, type Moment, type Time, type Weather } from '../config/world';
import { makeRng } from '../rules/rng';
import type { World } from './world';

const pick = <T,>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
export type LastDay = { time: Time; weather: Weather };
/** Drawn from its own number, so adding it changed nothing in lakes that already existed. */
export function lastDay(seed: number): LastDay {
  const r = makeRng((seed ^ 0x4be11) >>> 0); r();
  return { time: pick(r, Object.keys(LAST_TIME) as Time[]), weather: pick(r, Object.keys(LAST_WEATHER) as Weather[]) };
}

/** The story: what has been found, what turns up next, who says what, and the bell. */
export class Tale {
  readonly day: LastDay;
  constructor(private w: World) { this.day = lastDay(w.save.seed); }

  has(id: string) { return this.w.save.pages.includes(id); }
  get done() { return this.w.save.rung !== null; }
  pages(): Page[] { return this.w.save.pages.flatMap((id) => page(id) ?? []); }
  textOf(p: Page): string {
    return p.text.replace('{time}', LAST_TIME[this.day.time]!).replace('{weather}', LAST_WEATHER[this.day.weather]!).replace('{plain}', `${WORDS.time[this.day.time]}, and ${{ clear: 'a clear sky', rain: 'raining', fog: 'thick fog', storm: '' }[this.day.weather]}`);
  }
  /** Puts a page in the journal. */
  add(id: string, quietly = false): boolean {
    if (this.has(id) || !page(id)) return false;
    this.w.save.pages.push(id);
    if (!quietly) this.w.news.push({ type: 'page', id });
    return true;
  }
  private tied(t: Thread) { return this.pages().filter((p) => p.threads.includes(t)).length; }

  // ---- Bottles --------------------------------------------------------------

  /** The next page to float up, if one is due. */
  nextBottle(): string | null {
    const s = this.w.save, P = TUNING.papers;
    if (this.done) return this.has('postcard') || s.sincePage < P.postcard ? null : 'postcard';
    // The first papers are about fish. This starts once there is somewhere to wonder about.
    if (s.papers.length < 2 || s.sincePage < P.tale) return null;
    const left = PAGES.filter((p) => p.by === 'bottle' && p.id !== 'blunt' && !this.has(p.id));
    const p = left.find((x) => !((x.id === 'fare' && s.pages.length < 7) || (x.id === 'tea' && s.pages.length < 14)));
    if (p) return p.id;
    return !this.has('blunt') && this.canRing && s.names.hidB !== undefined && s.sincePage >= P.taleStuck ? 'blunt' : null;
  }

  // ---- The shore ------------------------------------------------------------

  /** Going ashore somewhere: a find, or just a look round. */
  land(id: ShoreId): { text: string; page?: string } {
    const s = this.w.save, S = SHORES[id], n = s.calls[id] ?? 0;
    s.calls[id] = n + 1;
    if (this.done && S.after && (s.calls[`${id}:after`] ?? 0) === 0) { s.calls[`${id}:after`] = 1; return { text: S.after }; }
    const find = this.find(S.finds);
    if (find) return { text: n ? '' : S.first, page: find };
    return { text: S.idle[n % Math.max(1, S.idle.length)] ?? S.first };
  }
  private find(list: readonly (readonly [string, number])[]) { return list.find(([p, after]) => !this.has(p) && this.w.save.pages.length >= after)?.[0]; }

  /** Calling on someone. */
  greet(who: Who, id: ShoreId): { text: string; page?: string } {
    const s = this.w.save, P = PEOPLE[who], n = s.calls[who] ?? 0;
    s.calls[who] = n + 1;
    if (this.done) { const k = (s.calls[`${who}:after`] ??= 0); s.calls[`${who}:after`] = k + 1; if (k < P.after.length) return { text: P.after[k]! }; }
    if (!n) return { text: SHORES[id].first };
    const find = n >= 1 ? this.find(P.finds) : undefined;
    if (this.talked(who) && !find) { s.calls[who] = n; return { text: this.chat(who) }; }
    s.calls[`${who}:said`]!++;
    return { text: this.line(who, n - 1), ...(find ? { page: find } : {}) };
  }
  /** Asked again while still standing there. */
  chat(who: Who): string {
    const s = this.w.save, n = s.calls[who] ?? 1;
    if (this.talked(who)) { const k = s.calls[`${who}:busy`] = (s.calls[`${who}:busy`] ?? -1) + 1; return PEOPLE[who].busy[k % PEOPLE[who].busy.length]!; }
    s.calls[who] = n + 1;
    s.calls[`${who}:said`] = (s.calls[`${who}:said`] ?? 0) + 1;
    return this.line(who, n - 1);
  }
  /** People have a few things to say, and then they have things to do. Comes round again after a while. */
  private talked(who: Who): boolean {
    const c = this.w.save.calls, t = this.w.time;
    if (c[`${who}:since`] === undefined || t - c[`${who}:since`]! > TUNING.talk.rest || t < c[`${who}:since`]!) { c[`${who}:since`] = Math.round(t); c[`${who}:said`] = 0; }
    return c[`${who}:said`]! >= TUNING.talk.lines;
  }
  private line(who: Who, n: number) { const P = PEOPLE[who]; if (this.done) return P.now[n % P.now.length]!; return n < P.says.length ? P.says[n]! : P.idle[(n - P.says.length) % P.idle.length]!; }

  /** Holds a page out to someone. */
  show(who: Who, id: string): { text: string; page?: string } {
    const s = this.w.save, P = PEOPLE[who], a = P.shown[id], k = `${who}:${id}`;
    // The people who know the most want to see that you know a little.
    if (a?.gives && !this.has(a.gives) && s.pages.length < P.ready) return { text: P.soon };
    if (!s.shown.includes(k)) s.shown.push(k);
    if (!a) return { text: P.dunno[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % P.dunno.length]! };
    return { text: a.text, ...(a.gives && !this.has(a.gives) ? { page: a.gives } : {}) };
  }
  asked(who: Who, id: string) { return this.w.save.shown.includes(`${who}:${id}`); }

  // ---- The bell --------------------------------------------------------------

  /** Has the player been told enough for the rope to mean something? */
  get canRing(): boolean {
    return !this.done && this.has('rings') && this.tied('count') >= 2 && this.tied('her') >= 1;
  }
  /** Is the rope hanging just where this line went in? */
  ropeAt(m: Moment): boolean { return this.thatDay(m) && m.bait === 'candle'; }
  /** The right day, but no light to find the end by. Someone who has worked it out deserves to know. */
  ropeDark(m: Moment): boolean { return this.thatDay(m) && m.bait !== 'candle'; }
  private thatDay(m: Moment): boolean { return this.canRing && this.fits(m); }
  /** The right day, and no idea what it is the right day for. */
  ropeSoon(m: Moment): boolean { return !this.canRing && !this.done && this.w.save.pages.length >= 3 && this.fits(m); }
  private fits(m: Moment): boolean { return !this.w.save.shore && m.spot === 'chapel' && m.time === this.day.time && m.weather === this.day.weather; }
  ropeNear(m: Moment): boolean { return this.canRing && !this.w.save.shore && m.spot === 'chapel' && !this.thatDay(m); }
  ring(n: number) {
    if (n !== 4) return;
    this.w.save.rung = this.w.time;
    this.w.save.sincePage = 0;
    this.add('end', true);
  }

  // ---- Afterwards: small things to be done -------------------------------------
  // learned.asks: how many are done. learned.ask: 1 while one is open, 2 once it has been read. learned.askAt: the cast before which no more come.

  /** The nth thing she asks for. The first ones are written; the rest go on for ever. */
  askOf(n: number): Ask {
    if (n < ASKS.length) return ASKS[n]!;
    const r = makeRng((this.w.save.seed ^ (n * 40503)) >>> 0), pool = SPECIES.filter((s) => s.rarity === 'common' || s.rarity === 'uncommon'), s = pool[Math.floor(r() * pool.length)]!;
    // Never an hour or a sky that the fish itself will not have.
    const time = (['dawn', 'day', 'dusk', 'night'] as const)[Math.floor(r() * 4)]!, day = s.needs?.time ? {} : { time }, min = Math.min(s.weight.typical * (1.1 + r() * 0.25), s.weight.max * 0.8), kg = min >= 1 ? Math.round(min * 10) / 10 : Math.round(min * 1000) / 1000;
    const text = ASK_MORE[n % ASK_MORE.length]!.replace('{fish}', s.name).replace('{kg}', formatWeight(kg)).replace('{when}', { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' }[s.needs?.time ?? time]!);
    return { text, fish: s.id, min: kg, day, thanks: THANKS_MORE[n % THANKS_MORE.length]! };
  }
  get errand(): Ask | null { const l = this.w.save.learned; return this.done && l.ask ? this.askOf(l.asks ?? 0) : null; }
  /** The note has been opened, so she can be obliged. */
  heard() { const l = this.w.save.learned; if (l.ask) l.ask = 2; }
  /** Leaves the next request, if it is time for one. */
  nextAsk() {
    const s = this.w.save, l = s.learned;
    if (l.ask || !this.has('postcard') || s.casts < (l.askAt ?? 0)) return;
    const n = l.asks ?? 0;
    l.ask = 1;
    s.pinned = [...(s.pinned ?? []), ...(n ? [this.askOf(n - 1).thanks] : []), this.askOf(n).text].slice(-3);
  }
  /** Was that the one? */
  landedFor(id: string, kg: number, m: Moment): boolean {
    const a = this.errand, s = this.w.save;
    if (!a || s.learned.ask !== 2 || a.fish !== id || kg < (a.min ?? 0) || !meets(m, a.day ?? {}) || (s.shore && a.day?.spot)) return false;
    s.learned.ask = 0; s.learned.asks = (s.learned.asks ?? 0) + 1; s.learned.askAt = s.casts + TUNING.papers.ask;
    return true;
  }

  // ---- Notes on the dock ------------------------------------------------------

  /** Called when the game opens. Leaves up to three notes if it has been a while. */
  comeBack(now: number) {
    const s = this.w.save, hours = (now - s.seenAt) / 3.6e6, out: string[] = [];
    s.seenAt = now;
    const met = this.w.kinds;
    if (met >= 3 && !s.gear.boat && !s.learned.pyke) { s.learned.pyke = 1; out.push(DOCK_FIRST); }
    if (hours >= TUNING.notes.after && met >= 2) {
      if (this.done && !s.learned.window) { s.learned.window = 1; out.push(DOCK_AFTER); }
      const T = this.w.trade; if (s.traps.some((t) => T.catchOf(t, now) >= TUNING.trap.most)) out.push('There is a cork riding low out there. A trap is full.');
      // Afterwards somebody writes back, and those come first.
      const all = [...DOCK, ...DOCK_M], left = [this.done ? DOCK_M.map((_, i) => i + DOCK.length) : [], DOCK.map((_, i) => i)].map((l) => l.filter((i) => !s.notes.includes(i))).find((l) => l.length) ?? [], i = left[Math.floor(makeRng((s.seed ^ (s.notes.length * 7919)) >>> 0)() * left.length)];
      if (i !== undefined) { s.notes.push(i); out.push(all[i]!); }
      const past = this.w.changed(hours); if (past) out.push(past);
    }
    // Something she has asked for is never pushed off by smaller news.
    const old = s.pinned ?? [], ask = s.learned.ask === 1 && this.errand ? [this.errand.text] : [];
    if (out.length) s.pinned = [...[...old.filter((t) => !ask.includes(t)), ...out].slice(ask.length - 3), ...ask];
  }
}
