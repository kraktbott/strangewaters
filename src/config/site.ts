/** The game's public addresses. GitHub Pages serves files only, so its visits are added up by the counter on Cloudflare. */
export const PAGES = 'https://kraktbott.github.io/strangewaters', CLOUDFLARE = 'https://strangewaters.example.workers.dev';

const onWorkers = (host: string) => /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(host);
/** True at one of the game's own addresses, and not on a private preview or a developer's machine. */
export const atHome = (host: string): boolean => onWorkers(host) || host === new URL(PAGES).hostname;
/** Where a stranger can play, as people write it: no https, no slash at the end. Empty away from home. */
export const addressOf = (host: string, path: string): string => (atHome(host) ? host + path.replace(/\/[^/]*$/, '') : '');
/** Where the totals are kept. */
export const counterFor = (host: string): string => (onWorkers(host) ? './count' : `${CLOUDFLARE}/count`);

const here = typeof location === 'undefined' ? { hostname: '', pathname: '/' } : location;
export const HOME = atHome(here.hostname);
export const ADDRESS = addressOf(here.hostname, here.pathname);
export const COUNTER = counterFor(here.hostname);
