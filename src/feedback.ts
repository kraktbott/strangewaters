import './feedback.css';
import { mend } from './game/save';
import { age } from './game/tally';
import { SPECIES } from './config/fish';

type Ask = { id: string; text: string; pick?: string[] };
const ASKS: Ask[] = [
  { id: 'played', text: 'How much did you play?', pick: ['Once', 'A few times', 'Most days', 'Several times a day'] },
  { id: 'stuck', text: 'Did you ever have no idea what to try next?', pick: ['No', 'For a while', 'Yes, and it stopped me'] },
  { id: 'lost', text: 'Did the game ever forget anything you had done?', pick: ['No', 'Yes'] },
  { id: 'story', text: 'What do you think is going on at the lake? Any guess is useful.' },
  { id: 'best', text: 'What stayed with you?' },
  { id: 'worst', text: 'What annoyed, confused or bored you?' },
  { id: 'again', text: 'Will you open it again?', pick: ['Yes', 'Maybe', 'No'] },
];
const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const shelf = (() => { try { return window.localStorage; } catch { return null; } })(), KEY = 'strange-waters:answers';
const read = (k: string): unknown => { try { return JSON.parse(shelf?.getItem(k) ?? 'null'); } catch { return null; } };
const answers: Record<string, string> = Object.fromEntries(Object.entries((read(KEY) as Record<string, unknown> | null) ?? {}).filter((e): e is [string, string] => typeof e[1] === 'string'));

/** What the game can say for itself. Amounts only: nothing about which fish, where, or the lake's own answers. */
function facts(): string[] {
  const s = mend(read('strange-waters'), Date.now()), pace = read('strange-waters:pace') as { fps?: number; low?: number } | null;
  if (!s) return ['The game: no lake on this phone.'];
  const found = Object.keys(s.names).length, { day, opened } = age(s, Date.now());
  return [`The game: day ${day}, opened on ${opened} ${opened === 1 ? 'day' : 'days'}, ${s.casts} casts, ${Object.keys(s.fish).length} of ${SPECIES.length} fish, ${s.papers.length} papers, ${s.pages.length} pages, ${found} hidden ${found === 1 ? 'place' : 'places'}.`,
    `Story ${s.rung === null ? 'not finished' : 'finished'}. Pictures sent: ${s.learned.sent ?? 0}.`,
    ...(pace?.fps ? [`Drawn at about ${Math.round(pace.fps)} frames a second, detail lowered ${pace.low ?? 0} times, on a ${screen.width} by ${screen.height} screen.`] : [])];
}
const out = byId<HTMLTextAreaElement>('out');
// Once someone has changed the message by hand it is theirs, and nothing here touches it again unless asked.
let own = typeof answers.own === 'string';
const again = byId('again');
function write() {
  again.hidden = !own;
  if (own) { if (out.value !== answers.own) out.value = answers.own ?? ''; fit(); try { shelf?.setItem(KEY, JSON.stringify(answers)); } catch { /* full */ } return; }
  out.value = [...ASKS.filter((a) => answers[a.id]?.trim()).map((a) => `${a.text}\n${answers[a.id]!.trim()}\n`), ...facts()].join('\n');
  fit();
  try { shelf?.setItem(KEY, JSON.stringify(answers)); } catch { /* full */ }
}
function fit() { out.style.height = 'auto'; out.style.height = `${out.scrollHeight + 4}px`; }
out.addEventListener('input', () => { own = true; answers.own = out.value; write(); });
byId('rewrite').addEventListener('click', () => { own = false; delete answers.own; write(); });
for (const a of ASKS) {
  const box = document.createElement(a.pick ? 'fieldset' : 'label');
  if (a.pick) {
    box.append(Object.assign(document.createElement('legend'), { textContent: a.text }));
    for (const p of a.pick) {
      const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: a.id, value: p, checked: answers[a.id] === p });
      l.className = 'choice'; i.addEventListener('change', () => { answers[a.id] = p; write(); });
      l.append(i, Object.assign(document.createElement('span'), { textContent: p })); box.append(l);
    }
  } else {
    box.style.cssText = 'display:block;margin-top:30px';
    const t = Object.assign(document.createElement('textarea'), { rows: 3, value: answers[a.id] ?? '' });
    t.addEventListener('input', () => { answers[a.id] = t.value; write(); });
    box.append(Object.assign(document.createElement('span'), { className: 'ask', textContent: a.text }), t);
  }
  byId('form').append(box);
}
void document.fonts?.ready.then(fit);
byId('form').addEventListener('submit', (e) => e.preventDefault());
write();
const said = byId('said');
const copy = () => {
  const byHand = () => { out.focus(); out.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not here */ } said.textContent = ok ? 'Copied. Paste it into a message.' : 'Press and hold your message to copy it.'; };
  const p = navigator.clipboard?.writeText(out.value);
  if (p) p.then(() => { said.textContent = 'Copied. Paste it into a message.'; }, byHand); else byHand();
};
const canShare = typeof navigator.share === 'function';
byId('send').textContent = canShare ? 'Send it' : 'Copy it';
byId('send').addEventListener('click', () => {
  if (!canShare) { copy(); return; }
  navigator.share({ text: out.value }).then(() => { said.textContent = 'Thank you.'; }, (e: unknown) => { if (!(e instanceof Error && e.name === 'AbortError')) copy(); });
});
