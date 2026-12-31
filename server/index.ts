/**
 * The only thing that runs on the host: it adds one to a daily total.
 * It keeps a day, a word and a number. No address, phone, browser or cookie is read or stored.
 */
export const COUNTED = ['new', 'visit', 'day', 'fish', 'week', 'fortnight'] as const;
export type Counted = (typeof COUNTED)[number];

interface Rows { toArray(): Record<string, unknown>[] }
interface State { storage: { sql: { exec(q: string, ...v: unknown[]): Rows } } }
interface Env { COUNTS: { idFromName(n: string): unknown; get(id: unknown): { fetch(url: string, init?: RequestInit): Promise<Response> } } }
type Row = { day: string; what: string; n: number };

/** The game's other home, which has no counter of its own. */
const FRIENDS = ['https://kraktbott.github.io'];
const from = (q: Request) => { const o = q.headers.get('origin') ?? ''; return o === new URL(q.url).origin || FRIENDS.includes(o) ? o : null; };

/** What a request asks to add. Null when it is not from the game itself, or not a word we know. */
export async function wanted(q: Request): Promise<Counted[] | null> {
  if (q.method !== 'POST' || !from(q)) return null;
  if (Number(q.headers.get('content-length') ?? 0) > 80) return null;
  const words = [...new Set((await q.text()).slice(0, 80).split(','))];
  return words.length && words.every((w) => (COUNTED as readonly string[]).includes(w)) ? (words as Counted[]) : null;
}

export class Counts {
  private state: State;
  constructor(state: State) {
    this.state = state;
    state.storage.sql.exec('CREATE TABLE IF NOT EXISTS totals (day TEXT, what TEXT, n INTEGER, PRIMARY KEY (day, what))');
  }
  async fetch(q: Request): Promise<Response> {
    const { sql } = this.state.storage;
    if (q.method === 'POST') {
      const day = new Date().toISOString().slice(0, 10);
      for (const w of (await q.text()).split(',')) sql.exec('INSERT INTO totals VALUES (?, ?, 1) ON CONFLICT (day, what) DO UPDATE SET n = n + 1', day, w);
      return new Response(null, { status: 204 });
    }
    return Response.json(sql.exec('SELECT day, what, n FROM totals ORDER BY day DESC').toArray());
  }
}

const HEAD = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" };

const first = (rows: Row[]) => rows.map((r) => r.day).sort()[0]!;

/** The totals as a plain page. */
export function sheet(rows: Row[]): string {
  const sum = (w: Counted) => rows.filter((r) => r.what === w).reduce((a, r) => a + Number(r.n), 0), of = (d: string, w: Counted) => Number(rows.find((r) => r.day === d && r.what === w)?.n ?? 0);
  const days = [...new Set(rows.map((r) => r.day))].filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().reverse().slice(0, 60);
  const age = days.length ? (Date.parse(days[0]!) - Date.parse(first(rows))) / 86400e3 : 0;
  // No share of people coming back until there has been time to.
  const all = sum('new'), part = (n: number, after: number) => (all && age >= after ? ` <small>${Math.round((100 * n) / all)}% of phones</small>` : after ? ' <small>too early to say</small>' : '');
  const top: [string, string][] = [['Phones that opened it', String(all)], ['Caught a first fish', sum('fish') + part(sum('fish'), 0)], ['Came back a week or more later', sum('week') + part(sum('week'), 7)], ['Came back two weeks or more later', sum('fortnight') + part(sum('fortnight'), 14)], ['Visits', String(sum('visit'))]];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Strange Waters: totals</title>
<style>body{font:18px/1.5 Georgia,serif;background:#efe3bf;color:#24322f;margin:0 auto;padding:28px 20px 60px;max-width:34em}h1{font-size:28px}dl{display:grid;grid-template-columns:1fr auto;gap:8px 20px}dd{margin:0;text-align:right;font-weight:700}small{font-weight:400;display:block;color:#5b5a41}table{width:100%;border-collapse:collapse;margin-top:28px}th,td{text-align:right;padding:7px 4px;border-bottom:1px solid #cbb98a}th:first-child,td:first-child{text-align:left}p{color:#5b5a41}</style>
<h1>Strange Waters: totals</h1>${rows.length ? '' : '<p>Nobody has been yet.</p>'}
<dl>${top.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<table><tr><th>Day</th><th>Phones</th><th>New</th><th>Visits</th></tr>${days.map((d) => `<tr><td>${d}</td><td>${of(d, 'day')}</td><td>${of(d, 'new')}</td><td>${of(d, 'visit')}</td></tr>`).join('')}</table>
<p>Totals only. Someone who clears their browser is counted again as new. Phones that ask not to be tracked are not counted.</p></html>`;
}

export default {
  async fetch(q: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(q.url), book = () => env.COUNTS.get(env.COUNTS.idFromName('all'));
    if (pathname === '/count') {
      const words = await wanted(q);
      if (!words) return new Response('No.', { status: 400 });
      await book().fetch('https://counts/', { method: 'POST', body: words.join() });
      return new Response(null, { status: 204, headers: { 'access-control-allow-origin': from(q)!, vary: 'origin' } });
    }
    if (pathname === '/counts' && q.method === 'GET') return new Response(sheet((await (await book().fetch('https://counts/')).json()) as Row[]), { headers: HEAD });
    return new Response('There is nothing here but water.', { status: 404 });
  },
};
