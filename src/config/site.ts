/** Where the game lives. A copy of the project elsewhere changes this one line. */
export const SITE = 'https://kraktbott.github.io/strangewaters';

/** True at the game's own address, and not on a developer's machine. */
export const atHome = (url: string): boolean => url === SITE || url.startsWith(`${SITE}/`);
export const HOME = typeof location !== 'undefined' && atHome(location.origin + location.pathname);
/** The address as people write it. Empty away from home, so tests and previews never give out the real one. */
export const ADDRESS = HOME ? SITE.slice(8) : '';
