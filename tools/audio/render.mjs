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
  golden: { sec: 40, hour: 0.56 }, night: { sec: 60, hour: 0.85 }, dawn: { sec: 30, hour: 0.05 }, quiet: { sec: 24, hour: 0.85, quiet: 1 },
  rain: { sec: 30, hour: 0.3, weather: 'rain' }, storm: { sec: 40, hour: 0.68, weather: 'storm', thunder: [4, 17, 28] }, fog: { sec: 30, hour: 0.05, weather: 'fog', spot: 'chapel' }, reeds: { sec: 30, hour: 0.3, spot: 'reeds' },
  panels: { sec: 16, hour: 0.3, ui: ['paper', 'tap', 'oar', 'oar', 'oar', 'found'] }, epic: { sec: 50, hour: 0.68, fish: 'choir' }, mythic: { sec: 62, hour: 0.85, fish: 'bell' },
  minnow: { sec: 14, hour: 0.56, fish: 'minnow' }, lantern: { sec: 26, hour: 0.85, fish: 'lantern' }, pike: { sec: 38, hour: 0.05, fish: 'pike' }, sexton: { sec: 62, hour: 0.68, fish: 'sexton' },
  shop: { sec: 14, hour: 0.3, ui: ['coins', 'sink', 'coins', 'sink'] }, wireless: { sec: 40, hour: 0.85, extra: ['wireless'] }, ending: { sec: 78, hour: 0.62, spot: 'chapel', bell: true },
  careless: { sec: 34, hour: 0.68, fish: 'sexton', careless: true },
};
await Promise.all(Object.entries(scenes).filter(([n]) => !only.length || only.includes(n)).map(async ([name, sc]) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.error(name, e)); await p.goto(url + '/blank');
  const b64 = await p.evaluate(async (sc) => {
    const S = await import('/src/audio/sound.ts'), { Session } = await import('/src/game/session.ts'), { makeRng } = await import('/src/rules/rng.ts'), { lightAt, under } = await import('/src/render/light.ts'), { World } = await import('/src/game/world.ts'), { newSave } = await import('/src/game/save.ts');
    const sr = 44100, ctx = new OfflineAudioContext(2, sc.sec * sr, sr), rig = S.buildRig(ctx), mix = { clear: 1, rain: 0, fog: 0, storm: 0 }; if (sc.weather) { mix.clear = 0; mix[sc.weather] = 1; }
    const L = under(lightAt(sc.hour), mix, 'half'), world = new World(newSave(99, 1e12), makeRng(9), () => 1e12), s = new Session(makeRng(5), world); if (sc.spot) world.save.spot = sc.spot; world.save.learned.fought = 9; if (sc.extra) world.save.own.extra = sc.extra; s.battles = 9;
    const ui = [...(sc.ui ?? [])], claps = [...(sc.thunder ?? [])];
    s.force = sc.fish; rig.master.gain.value = (await import("/src/audio/mix.ts")).MIX.master;
    const step = 0.1;
    const run = (now) => {
      if (claps[0] < now) { claps.shift(); rig.effects.thunder(now + 0.01, 0.9); }
      if (ui.length && now > (sc.ui.length - ui.length) * (now < 5 ? 1 : 1.4)) { const n = ui.shift(), at = now + 0.01; n === 'tap' ? rig.effects.tick(at, 0, 0.25) : rig.effects[n](at); }
      if (sc.quiet) s.quiet = 1;
      if (sc.bell) { const k = Math.round(now * 10); if ([10, 32, 54, 76].includes(k)) S.react(rig.effects, { type: 'toll', n: 1 }, s, now + 0.01); if (k === 112) { s.phase = 'finale'; S.react(rig.effects, { type: 'finale' }, s, now + 0.01); } s.t = 0; }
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
