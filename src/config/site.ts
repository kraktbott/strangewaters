/** True at the game's own address, and not on a private preview or a developer's machine. */
export const atHome = (host: string): boolean => /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(host);
const here = typeof location === 'undefined' ? '' : location.hostname;
export const HOME = atHome(here);
/** Where a stranger can play. Empty away from home; pictures carry it otherwise. */
export const ADDRESS = HOME ? here : '';
