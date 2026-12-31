// The picture shown when the link is sent in a message. Taken from the game itself.
import { createRequire } from 'node:module';
import { serve } from '../play/browser.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1200, height: 2000 } });
await p.goto(`${s.url}?debug&seed=7`); await p.waitForSelector('#wait.gone', { state: 'attached' });
await p.addStyleTag({ content: '#stage{max-width:none!important}#hint,#mute,#bar,#sky{display:none!important}#title{opacity:1!important;top:500px!important;font-size:104px!important;transition:none!important}' });
await p.evaluate(() => { sw.hour('dusk'); sw.hud.showTitle?.(true); }).catch(() => undefined);
await p.waitForTimeout(2500);
await p.screenshot({ path: process.argv[2] ?? 'public/preview.jpg', type: 'jpeg', quality: 84, clip: { x: 0, y: 380, width: 1200, height: 630 } });
await b.close(); s.close();
