import { formatWeight } from '../rules/catch';
import type { GameEvent, Session } from '../game/session';
import { FINALE, ROPE, RUNG, RUNG_MANY } from '../config/story';
import type { Input } from '../game/input';

const MUT = { albino: 'Not a mark of colour on it.', golden: 'Golden.', glowing: 'It gives off its own light.', 'two-headed': 'Two heads. They agree.', ancient: 'Very, very old.' } as const;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Words on the lake. Teaches by doing, then gets out of the way. */
export class Hud {
  private hint = $('hint');
  private card = $('card');
  private shown = '';
  private clearAt = Infinity;
  /** Whether anyone has written to the player about this fish. */
  papers: (id: string) => boolean = () => false;
  private learned: Record<string, number>;
  private now = 0;
  private lastPhase = '';
  private offerBack = Infinity;

  constructor(private session: () => Session, private input: Input, memory: { learned: Record<string, number> }, private save: () => void) {
    this.learned = memory.learned;
  }

  /** Counts a skill as used. After a few times its hint stops appearing. */
  private learn(k: string) {
    this.learned[k] = (this.learned[k] ?? 0) + 1;
    this.save();
  }
  private knows(k: string, n: number) {
    return (this.learned[k] ?? 0) >= n;
  }

  private say(text: string, cls = '', seconds = Infinity) {
    if (this.shown === text + cls) {
      this.clearAt = this.now + seconds;
      return;
    }
    this.shown = text + cls;
    if (text) this.hint.textContent = text;
    this.hint.className = text ? `show ${cls}` : this.hint.className.replace('show', '');
    this.clearAt = this.now + seconds;
  }

  /** A line from outside the rod: arrivals, bottles, the sky. */
  note(text: string, seconds: number) { this.say(text, 'quiet', seconds); this.held = this.now + seconds; }
  private held = 0;
  private sat = false;
  sitting(sky: string) { this.sat = true; this.say(`${sky}\n(Tap to pick up the rod.)`, 'quiet', 0.3); }

  showTitle(on: boolean) {
    $('title').classList.toggle('show', on);
  }

  on(e: GameEvent) {
    switch (e.type) {
      case 'cast':
        this.learn('cast');
        this.showTitle(false);
        this.say('');
        break;
      case 'plop':
        if (!this.knows('hook', 2)) this.say('Wait for it to go under', 'quiet', 6);
        break;
      case 'spook':
        this.say(this.knows('hook', 3) ? '' : 'Too soon. Let it go right under', 'quiet', 2.6);
        break;
      case 'bite':
        this.say(this.knows('hook', 2) ? '' : 'Tap!', 'now');
        break;
      case 'missed':
        this.say(this.session().lostText + (this.knows('hook', 3) ? '' : '\n(Tap as soon as it goes under.)'), 'quiet', 3.4);
        this.offerBack = this.now + 3.8;
        break;
      case 'hook':
        this.learn('hook');
        this.offerBack = Infinity;
        this.say(this.knows('land', 3) ? '' : 'Hold to reel', '', 2.5);
        break;
      case 'quiet':
        if (e.on && this.session().phase === 'wait' && !this.knows('quiet', 4)) { this.learn('quiet'); this.say('Everything has gone quiet. Something is close', 'quiet', 5); }
        break;
      case 'sign':
        this.say(e.text, 'quiet', 4.5);
        break;
      case 'lost':
        this.say(this.session().lostText + (this.knows('battle', 2) || !this.big() ? '' : e.how === 'snapped' ? '\n(Let go before it pulls.)' : '\n(Reel whenever it rests.)'), 'quiet', 5);
        break;
      case 'snatched':
        if (!this.knows('battle', 3)) this.say('Too late. Let go sooner', 'quiet', 1);
        break;
      case 'retrieved':
        this.learn('back');
        break;
      case 'landing':
        this.learn('land');
        if (this.big()) this.learn('battle');
        this.say('');
        break;
      case 'letgo': this.putAway(); break;
      case 'rope': this.say(`${ROPE.feel}\n${ROPE.how}`, 'quiet', 12); break;
      case 'toll': this.say(['', 'One.', 'Two.', 'Three.'][e.n] ?? '', 'quiet', 3); break;
      case 'rung': if (e.n !== 4) this.note(RUNG[e.n] ?? RUNG_MANY, 6); break;
      case 'finale': this.lines = 0; this.say(''); break;
    }
  }

  private lines = 0;
  putAway() { $('card').classList.remove('show'); $('after').classList.remove('show'); $('deal').classList.remove('show'); }
  /** What the button under a catch says, or nothing if nobody would buy it. */
  full: () => boolean = () => false;
  offer: () => string | null = () => null;

  /** A fish that has to be given line. */
  private big() {
    return (this.session().fight?.spec.snatch ?? 0) > 0;
  }

  update(dt: number) {
    this.now += dt;
    const s = this.session();
    if (s.phase === 'ready') {
      if (this.lastPhase !== 'ready' && this.lastPhase !== '' && this.shown.startsWith(s.lostText) && s.lostText) this.clearAt = Math.min(this.clearAt, this.now + 0.2);
      if (this.sat) this.sat = false;
      else if (this.now < this.held) { /* let it be read */ }
      else if (s.t > 1.2 && !this.knows('cast', 2) && !this.input.aiming) this.say('Flick up to cast');
      else if (performance.now() / 1000 - this.input.weakAt < 2) this.say('Flick up to cast', '', 0.5);
    }
    if (s.phase === 'fight' && s.fight && !this.knows('battle', 4)) {
      const f = s.fight, [lo, hi] = f.spec.band;
      if (this.big()) {
        if ((f.tension > hi || f.tell) && s.holding) this.say('Let go!', 'now', 0.5);
        else if (!f.hard && !f.tell && f.tension < lo + 0.1 && !s.holding && f.time > 0.5) this.say('Reel', 'now', 0.5);
      } else if (!s.holding && f.time > 0.7) this.say('Hold to reel', '', 0.6);
    }
    if (s.phase === 'wait' && this.now > this.offerBack) {
      this.offerBack = Infinity;
      if (!this.knows('back', 1)) this.say('Wait, or swipe down to reel in', 'quiet', 3);
    }
    if (s.phase === 'reveal') {
      const c = s.caught!, wait = c.species.revealTime;
      if (s.t > wait * 0.72 && !this.card.classList.contains('show')) {
        $('fish').textContent = c.species.name;
        $('fish').classList.toggle('long', c.species.name.length > 15);
        $('weight').textContent = formatWeight(c.kg);
        $('note').textContent = c.note;
        $('mark').textContent = `${c.mut ? `${MUT[c.mut]}\n` : ''}${c.first ? (c.species.called && this.papers(c.species.id) ? `So this is ${c.species.called}` : 'Your first') : c.best ? 'Your heaviest yet' : ''}`.trim();
        // Long words push the card up, never under the buttons.
        this.card.style.top = '';
        const over = this.card.offsetTop + this.card.offsetHeight + 12 - $('deal').offsetTop;
        if (over > 0) this.card.style.top = `${this.card.offsetTop - over}px`;
        this.card.classList.add('show');
      }
      if (s.t > wait + 0.5 && !$('after').classList.contains('show')) {
        const o = this.offer();
        $('after').textContent = this.full() ? 'The basket is full. Tap to let it go' : 'Tap to let it go';
        $('keep').hidden = !o; if (o) $('keep').textContent = o;
        for (const i of ['after', 'deal']) $(i).classList.add('show');
      }
    }
    if (s.phase === 'finale') { const n = FINALE[this.lines]; if (n && s.t >= n[0]) { this.lines++; const next = FINALE[this.lines]; this.say(n[1], 'quiet', Math.min(6.5, (next ? next[0] : n[0] + 7) - n[0] - 0.7)); } }
    if (this.now > this.clearAt) this.say('');
    this.lastPhase = s.phase;
  }
}
