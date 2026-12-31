// Keeps the lake open without a connection. FILES is filled in by the build: every file and a mark of its contents.
const FILES = /*FILES*/ {};
const BOX = 'strange-waters', key = (f) => new URL(`${f}?${FILES[f]}`, self.registration.scope).href;
const fetchFile = async (f) => {
  const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f);
  // The host sends index.html on to /, and a browser will not open a page from a redirected answer.
  return r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r;
};

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const box = await caches.open(BOX), left = [];
  for (const f of Object.keys(FILES)) if (!(await box.match(key(f)))) left.push(f);
  // A few at a time, so the game's own requests are not held up.
  await Promise.all([0, 1, 2].map(async () => { for (let f; (f = left.shift());) await box.put(key(f), await fetchFile(f)); }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const box = await caches.open(BOX), mine = new Set(Object.keys(FILES).map(key));
  for (const q of await box.keys()) if (!mine.has(q.url)) await box.delete(q);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { request: q } = e, u = new URL(q.url), scope = new URL(self.registration.scope);
  if (q.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  const name = u.pathname.slice(scope.pathname.length), f = q.mode === 'navigate' && name === '' ? 'index.html' : name === 'feedback' ? 'feedback.html' : name;
  if (!(f in FILES)) return;
  const kept = () => caches.open(BOX).then((b) => b.match(key(f)));
  if (q.mode !== 'navigate') { e.respondWith(kept().then((r) => r ?? fetch(q))); return; }
  // Pages come fresh when they can, and from here when the signal is gone or crawling.
  e.respondWith((async () => {
    const fresh = fetch(q), slow = new Promise((ok) => setTimeout(ok, 2500));
    fresh.catch(() => undefined);
    const first = await Promise.race([fresh.catch(() => null), slow]);
    if (first && first.ok) return first;
    return (await kept()) ?? fresh;
  })());
});
