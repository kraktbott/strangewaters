// A contact sheet of finished art. Usage: node tools/art/sheet.mjs out.png columns name...
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, cols, ...names] = process.argv.slice(2), art = new URL('../../public/art/', import.meta.url).pathname;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 400 } });
const imgs = await Promise.all(names.map(async (n) => `<figure><img src="data:image/webp;base64,${(await readFile(`${art}${n}.webp`)).toString('base64')}"><figcaption>${n}</figcaption></figure>`));
await p.setContent(`<style>body{margin:0;background:#6f9296;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;font:15px serif}figure{margin:0}img{width:100%;display:block}</style>${imgs.join('')}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
