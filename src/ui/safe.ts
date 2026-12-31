import { fromCode, toCode, type CodeError } from '../game/code';
import type { World } from '../game/world';
import type { Save } from '../game/save';
import { el } from './dom';

const WRONG: Record<CodeError, string> = {
  'not a code': 'That does not look like one of our codes. They start with SW1.',
  'cut short': 'The end of the code is missing. Copy the whole of it and try again.',
  damaged: 'Something in the code has changed on the way. Copy it again from the other phone.',
  newer: 'That code is from a newer version of the game. Close this page, open it again, and try once more.',
};

/** Opened from an icon on the home screen rather than in a browser. */
export const ICON = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;

/** Keeping the lake safe: a code out, or a code in. */
export class Safe {
  constructor(private w: World, private now: () => number, private replace: (s: Save) => void) {}
  private copier(code: string, box: HTMLTextAreaElement, said: HTMLElement): HTMLElement {
    return el('button', { class: 'main', text: 'Copy the code', on: () => {
      const byHand = () => { box.focus(); box.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not here */ } said.textContent = ok ? 'Copied. Send it to yourself.' : 'Press and hold the code to copy it.'; };
      const p = navigator.clipboard?.writeText(code);
      if (p) p.then(() => { said.textContent = 'Copied. Send it to yourself.'; }, byHand); else byHand();
      this.w.save.learned.safe = 1;
    } });
  }
  /** The code and a button, for the one time the game brings it up itself. */
  offer(): HTMLElement[] {
    const code = toCode(this.w.save), box = el('textarea', { label: 'The code for this lake' }), said = el('p', { class: 'soft mid', text: '' });
    box.readOnly = true; box.value = code; box.rows = 2;
    return [box, this.copier(code, box, said), said];
  }
  draw(back: () => void): HTMLElement[] {
    const code = toCode(this.w.save), box = el('textarea', { label: 'The code for this lake' }), said = el('p', { class: 'soft mid', text: '' });
    box.readOnly = true; box.value = code; box.rows = 4;
    box.addEventListener('focus', () => box.select());
    const copy = this.copier(code, box, said);
    const into = el('textarea', { label: 'Paste a code here' }), told = el('p', { class: 'soft mid', text: '' }), go = el('button', { class: 'main', text: 'Open that lake' });
    into.rows = 3; into.placeholder = 'Paste a code here'; into.autocomplete = 'off'; into.spellcheck = false;
    const tell = (t: string) => { told.textContent = t; told.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    let sure: Save | null = null;
    const reset = () => { sure = null; go.textContent = 'Open that lake'; };
    into.addEventListener('input', () => { reset(); told.textContent = ''; });
    go.addEventListener('click', () => {
      if (sure) { this.replace(sure); return; }
      if (!into.value.trim()) { tell('Paste a code first.'); return; }
      const r = fromCode(into.value, this.now());
      if ('error' in r) { tell(WRONG[r.error]); return; }
      const n = Object.keys(r.save.fish).length, had = this.w.kinds;
      sure = r.save;
      go.textContent = 'Yes, swap them';
      const many = (k: number, one: string, more: string) => `${k} ${k === 1 ? one : more}`;
      tell(`That lake has ${many(n, 'kind', 'kinds')} of fish and ${many(r.save.pages.length, 'page', 'pages')} of the story. It will take the place of this one, which has ${many(had, 'kind', 'kinds')} and ${many(this.w.save.pages.length, 'page', 'pages')}.`);
    });
    const top = el('button', { class: 'plain back', text: 'Back', on: back }), title = (text: string) => el('h2', { class: 'clear', text });
    const bring = [el('p', { text: 'From another phone, or from before.' }), into, go, told];
    // With nothing here yet there is nothing to keep, so only the way in is shown.
    if (!this.w.kinds) return [top, title('Bring a lake here'), ...bring];
    return [top, title('Keep this lake safe'), el('p', { text: 'Your lake lives on this phone and nowhere else. This code is the whole of it. Send it to yourself now and then, in case.' }), box, copy, said,
      ...(ICON ? [] : [el('p', { class: 'soft', text: 'Putting the game on your home screen? The icon may open to an empty lake. Copy the code first, then choose Bring my lake here.' })]),
      el('h3', { text: 'Bring a lake here' }), ...bring];
  }
}
