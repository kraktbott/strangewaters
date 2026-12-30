// Renders scenes through the real mix into WAV files. node tools/audio/render.mjs outDir [scene ...]
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2], only = process.argv.slice(3);
mkdirSync(out, { recursive: true });
const v = await createServer({ server: { port: 0 }, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true } });
await v.listen();
v.middlewares.use((q, r, n) => (q.url === '/blank' ? (r.setHeader('content-type', 'text/html'), r.end('<!doctype html>')) : n()));
const url = `http://localhost:${v.httpServer.address().port}`;
const b = await chromium.launch(), scenes = {
  golden: { sec: 40, hour: 0.05 }, night: { sec: 60, hour: 0.6 }, dawn: { sec: 30, hour: 0.82 }, quiet: { sec: 24, hour: 0.6, quiet: 1 },
  minnow: { sec: 14, hour: 0.05, fish: 'minnow' }, lantern: { sec: 26, hour: 0.6, fish: 'lantern' }, pike: { sec: 38, hour: 0.82, fish: 'pike' }, sexton: { sec: 62, hour: 0.33, fish: 'sexton' },
  careless: { sec: 34, hour: 0.33, fish: 'sexton', careless: true },
};
await Promise.all(Object.entries(scenes).filter(([n]) => !only.length || only.includes(n)).map(async ([name, sc]) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.error(name, e)); await p.goto(url + '/blank');
  const b64 = await p.evaluate(async (sc) => {
    const S = await import('/src/audio/sound.ts'), { Session } = await import('/src/game/session.ts'), { makeRng } = await import('/src/rules/rng.ts'), { lightAt } = await import('/src/render/light.ts');
    const sr = 44100, ctx = new OfflineAudioContext(2, sc.sec * sr, sr), rig = S.buildRig(ctx), L = lightAt(sc.hour), s = new Session(makeRng(5), {}, () => L.dark);
    s.force = sc.fish; rig.master.gain.value = (await import("/src/audio/mix.ts")).MIX.master;
    const step = 0.1;
    const run = (now) => {
      if (sc.quiet) s.quiet = 1;
      for (let i = 0; i < 6; i++) {
        if (sc.fish) {
          if (s.phase === 'ready' && s.clock > 0.6 && s.landed === 0) s.cast(0.8, 0);
          if (s.phase === 'bite' && s.t > 0.35) s.press();
          if (s.phase === 'fight') s.holding = (sc.careless || (!s.fight.tell && !s.fight.hard)) && s.fight.tension < s.fight.spec.band[1] - 0.09;
          if (s.phase === 'reveal' && s.t > s.caught.species.revealTime + 1.5) s.press();
        }
        s.update(step / 6);
        for (const e of s.drain()) S.react(rig.effects, e, s, now + (i * step) / 6 + 0.005);
      }
      S.drive(rig, now, 0.18, s, L, S.danger(s));
    };
    for (let t = 0; t < sc.sec - 0.2; t += step) ctx.suspend(t).then(() => { run(ctx.currentTime); ctx.resume(); });
    const a = await ctx.startRendering(), n = a.length, x = new DataView(new ArrayBuffer(44 + n * 8)), w = (o, t) => [...t].forEach((c, i) => x.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); x.setUint32(4, 36 + n * 8, true); w(8, 'WAVEfmt '); x.setUint32(16, 16, true); x.setUint16(20, 3, true); x.setUint16(22, 2, true); x.setUint32(24, sr, true); x.setUint32(28, sr * 8, true); x.setUint16(32, 8, true); x.setUint16(34, 32, true); w(36, 'data'); x.setUint32(40, n * 8, true);
    const l = a.getChannelData(0), r = a.getChannelData(1); for (let i = 0; i < n; i++) { x.setFloat32(44 + i * 8, l[i], true); x.setFloat32(48 + i * 8, r[i], true); }
    const u = new Uint8Array(x.buffer); let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(q);
  }, sc);
  writeFileSync(`${out}/${name}.wav`, Buffer.from(b64, 'base64')); await p.close();
}));
await b.close(); await v.close();
