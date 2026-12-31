import './ui/style.css';
import { SPECIES } from './config/fish';
import type { ShoreId } from './config/story';
import type { Moon, Spot, Time, Weather } from './config/world';
import { Input } from './game/input';
import { load, onShelf, store, swap } from './game/save';
import { arrive, firstDay, send, visit } from './game/tally';
import { ICON } from './ui/safe';
import { HOME } from './config/site';
import { Session } from './game/session';
import { World } from './game/world';
import { hourTime, lightAt, skyBrightness, under, type HourName } from './render/light';
import { Renderer } from './render/renderer';
import { Scene } from './render/scene';
import { makeRng } from './rules/rng';
import { Hud } from './ui/hud';
import { Panels } from './ui/panels';
import { Sound } from './audio/sound';

const params = new URLSearchParams(location.search);
/** Tools for tests and art checks. Off unless asked for. */
const debug = params.has('debug');

const canvas = document.getElementById('lake') as HTMLCanvasElement;
const stage = document.getElementById('stage')!;
const ui = document.getElementById('ui')!;
const waiting = document.getElementById('wait')!;

async function picture(name: string): Promise<ImageBitmap | HTMLImageElement> {
  const img = new Image();
  img.src = `./art/${name}.webp`;
  await img.decode();
  return img;
}

/** Always in memory: the place, the rod, the furniture. Fish come and go. */
const CORE = ['dabs', 'shade', 'dock', 'lamp', 'shore', 'steeple', 'heron', 'heronpost', 'reeds', 'bobber'];
const SOON = ['minnow', 'walk', 'bow', 'bottle', 'chapel', 'apple', 'streetlamp'];
const WHO: Partial<Record<ShoreId, string>> = { boathouse: 'p_pyke', mill: 'p_wren', pump: 'p_alder' };
const NEEDS: Partial<Record<Spot, string[]>> = { reeds: ['walk'], still: ['bow'], chapel: ['bow', 'chapel'], hidA: ['bow', 'apple'], hidB: ['bow', 'streetlamp'] };

async function start() {
  // Asked for before the brushes are made, which keeps a slow phone busy for most of a second.
  const early = new Map(CORE.map((n) => [n, picture(n)] as const));
  for (const p of early.values()) p.catch(() => undefined);
  const R = new Renderer(canvas);
  const pick = () => crypto.getRandomValues(new Uint32Array(1))[0]!;
  const fixed = debug && params.has('seed') ? Number(params.get('seed')) : null;
  const shelf = (() => { try { return window.localStorage; } catch { return null; } })();
  const save = load(shelf, Date.now(), () => fixed ?? pick());
  let wrote = onShelf(shelf), stale = false, warned = false;
  // Test hooks work on a throwaway lake and never write over a real one.
  let frozen = false;
  /** The same lake open in another tab has moved on. Theirs is the newer one, so take it up rather than write over it. */
  const behind = () => {
    const there = onShelf(shelf);
    // An empty shelf is a phone that cleared it: this copy is then the only one left.
    if (!frozen && there !== null && there !== wrote) { frozen = true; stale = true; }
    if (stale && !document.hidden) location.reload();
    return stale;
  };
  const keep = () => {
    if (frozen) return;
    world.settle(); save.seenAt = world.clock;
    if ((debug && !params.has('keep')) || behind()) return;
    if (!store(shelf, save) && !warned && world.kinds) { warned = true; hud.note('This phone will not let the game save. Copy the code in your book before you go', 9); }
    wrote = onShelf(shelf);
  };
  let ahead = 0;
  const world = new World(save, makeRng(fixed ?? pick()), () => (debug ? ahead : 0) + Date.now());
  const session = new Session(makeRng(fixed ?? pick()), world);
  session.battles = save.learned.fought ?? 0;
  world.maybeBottle();
  world.tale.comeBack(world.clock);
  const sound = new Sound(save.muted);
  const input = new Input(canvas, () => session, () => sound.wake());
  const scene = new Scene(R, () => session, input);
  const hud = new Hud(() => session, input, save, keep);
  hud.papers = (id) => world.papersOf(id).length > 0;
  scene.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.thunder = (delay, power) => sound.thunder(delay, power);
  const panels = new Panels({ world, session, input, hud, save: keep, sound: (n) => sound.ui(n), now: () => world.clock,
    fetch: (names) => { for (const n of names) void add(n).catch(() => undefined); },
    replace: (s) => { if (!swap(shelf, s)) { hud.note('This phone will not let the game save anything', 6); return; } frozen = true; arrive(shelf, Date.now(), s.learned.since, Object.keys(s.fish).length > 0); waiting.textContent = 'Opening that lake…'; waiting.classList.remove('gone'); location.reload(); } });
  input.tapped = (x, y) => {
    const box = canvas.getBoundingClientRect(), c = scene.corkAt();
    if (c && Math.hypot(x - box.left - c[0], y - box.top - c[1]) < Math.max(34, R.w * 0.09)) { panels.lift(); return true; }
    if (save.shore && y - box.top < R.horizon * 1.12 && y - box.top > R.horizon * 0.2 && panels.knock()) return true;
    const b = scene.bottleAt();
    if (!b || Math.hypot(x - box.left - b[0], (y - box.top - b[1]) * 1.2) > Math.max(48, R.w * 0.14)) return false;
    panels.read();
    return true;
  };

  const fit = () => R.resize(stage.clientWidth, stage.clientHeight, devicePixelRatio || 1);
  fit();
  new ResizeObserver(fit).observe(stage);

  const coming = new Map<string, Promise<void>>();
  const add = (n: string): Promise<void> => {
    if (R.has(n)) return Promise.resolve();
    let p = coming.get(n);
    if (!p) { p = (early.get(n) ?? picture(n)).then((i) => { R.addPicture(n, i); }).finally(() => { coming.delete(n); early.delete(n); }); coming.set(n, p); }
    return p;
  };
  const fishIds = new Set(SPECIES.map((s) => s.id));
  /** Has a fish's picture ready before it can be seen, and lets go of ones not met for a while. */
  const recent: string[] = [];
  const ready = (id: string) => {
    const i = recent.indexOf(id);
    if (i >= 0) recent.splice(i, 1);
    recent.push(id);
    void add(id).catch(() => add(id)).catch(() => undefined);
    while (recent.length > 6) R.dropPicture(recent.shift()!);
  };
  const place = () => (save.shore ? [`s_${save.shore}`, ...(WHO[save.shore] ? [WHO[save.shore]!] : []), save.gear.boat ? 'bow' : 'walk'] : NEEDS[save.spot] ?? []);
  const extras = () => [...(save.traps.length ? ['marker'] : []), ...(save.float !== 'red' ? [`bobber_${save.float}`] : []), ...(world.tale.canRing || session.owed ? ['rower'] : []), ...(save.own.extra.includes('wireless') ? ['wireless'] : [])];
  await Promise.all([...CORE, ...place()].map(add));
  for (const n of extras()) void add(n).catch(() => undefined);
  waiting.classList.add('gone');
  if (session.owed) { await add('rower').catch(() => undefined); session.again(); } else hud.showTitle(!save.shore);
  setTimeout(() => stage.classList.add('up'), 400);
  // The rest arrive in the background: places first, then each fish into the phone's own cache.
  const rest = Promise.all(SOON.map((n) => add(n).catch(() => add(n)))).then(async () => {
    for (const s of SPECIES) await fetch(`./art/${s.id}.webp`).then((r) => r.blob()).catch(() => undefined);
  });
  rest.catch(() => undefined);
  void navigator.storage?.persist?.().catch(() => undefined);
  // Only at the game's own address: totals, and opening without a connection.
  function tally() {
    // An icon that opens to an empty lake is probably someone about to bring theirs.
    if (!HOME || debug || (ICON && !world.kinds)) return;
    send(visit(shelf, Date.now(), world.kinds > 0));
    const d = firstDay(shelf); if (d !== undefined) save.learned.since = Math.min(d, save.learned.since ?? d);
  }
  tally();
  if (HOME && !debug && 'serviceWorker' in navigator) void rest.catch(() => undefined).then(() => navigator.serviceWorker.register('./sw.js')).catch(() => undefined);

  const mute = document.getElementById('mute')!;
  const paintMute = () => {
    mute.setAttribute('aria-pressed', String(sound.muted));
    mute.setAttribute('aria-label', sound.muted ? 'Turn sound on' : 'Mute sound');
  };
  paintMute();
  mute.addEventListener('click', () => {
    sound.wake();
    sound.setMuted(!sound.muted);
    save.muted = sound.muted;
    keep();
    paintMute();
  });
  const pause = () => {
    session.release(); world.stand(); keep(); sound.sleep();
    // For the feedback page only, where the player sees it before sending anything.
    if (spent > 20 && !debug) try { shelf?.setItem('strange-waters:pace', JSON.stringify({ fps: drawn / spent, low: R.lowered })); } catch { /* full */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if ((!debug || params.has('keep')) && behind()) return; else { tally(); if (session.phase === 'ready') { world.tale.comeBack(world.clock); } if (input.touched) sound.wake(); } });
  addEventListener('pagehide', pause);
  addEventListener('storage', () => { if (!debug || params.has('keep')) behind(); });

  const STEP = 1 / 60;
  let spent = 0, drawn = 0, last = 0, bank = 0, manual = false, slow = 0, frames = 0, spot = `${save.spot}${save.shore}`, had = '', asked = '';
  const light = () => { const k = world.sky; return under(lightAt(k.u), k.mix, k.moon); };
  const tick = (dt: number) => {
    if (debug && manual) ahead += dt * 1000;
    session.update(dt);
    const id = session.hooked?.species.id ?? '';
    if (id !== asked) { asked = id; if (id && fishIds.has(id)) ready(id); }
    // Wait at the last moment rather than show an empty line.
    if (session.phase === 'landing' && id && !R.has(id)) session.t = Math.min(session.t, 0.4);
    for (const e of session.drain()) {
      scene.on(e);
      hud.on(e);
      sound.on(e, session);
      buzz(e.type);
      if (e.type === 'hook') save.learned.fought = session.battles;
      if (e.type === 'reveal' || e.type === 'plop' || e.type === 'finale') keep();
      if (e.type === 'reveal') tally();
    }
  };
  const draw = (dt: number) => {
    panels.update(dt);
    const at = `${save.spot}${save.shore}`;
    if (at !== spot) { spot = at; for (const n of place()) void add(n).then(() => R.refresh()).catch(() => undefined); scene.arrive(); }
    const more = extras().join();
    if (more !== had) { had = more; for (const n of extras()) void add(n).catch(() => undefined); }
    R.hurry = world.sitting ? 22 : 1;
    R.light = light();
    ui.classList.toggle('ashore', !!save.shore);
    ui.classList.toggle('ending', session.phase === 'finale');
    ui.classList.toggle('pale', skyBrightness(R.light) > 0.4);
    scene.update(dt);
    scene.render(dt);
    hud.update(dt);
    sound.update(dt, session, R.light);
  };
  const sideways = matchMedia('(orientation: landscape) and (max-height: 480px) and (pointer: coarse)');
  sideways.addEventListener('change', () => { if (sideways.matches) session.release(); });
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (manual) return;
    if (sideways.matches) { last = now; return; }
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    bank += dt;
    while (bank >= STEP) {
      tick(STEP);
      bank -= STEP;
    }
    draw(dt);
    // If a phone can't keep up, paint the water on a smaller canvas.
    if (raw > 0 && raw < 0.5) { spent += raw; drawn++; }
    if (++frames > 40 && raw < 0.5) {
      slow = slow * 0.96 + (raw > 0.021 ? 1 : 0) * 0.04;
      if (slow > 0.6 && !document.hidden) {
        slow = 0;
        frames = 0;
        R.lowerQuality();
      }
    }
  };
  R.light = light();
  requestAnimationFrame((n) => {
    last = n;
    requestAnimationFrame(frame);
  });

  if (debug) {
    const CLEAR = { clear: 1, rain: 0, fog: 0, storm: 0 };
    const at = (u: number) => ({ u, time: (u < 0.14 ? 'dawn' : u < 0.5 ? 'day' : u < 0.7 ? 'dusk' : 'night') as Time });
    Object.assign(window, {
      sw: {
        session, scene, renderer: R, input, sound, rest, world, panels, add, species: SPECIES,
        /** Holds the sky still: an hour, and any weather or moon. */
        hour: (h: HourName | number | null, weather?: Weather, moon?: Moon) => {
          world.pinned = h === null ? null : { ...at(typeof h === 'number' ? h : hourTime[h]), weather: weather ?? 'clear', mix: weather ? { ...CLEAR, clear: 0, [weather]: 1 } : CLEAR, moon: moon ?? 'half' };
        },
        manual: (on: boolean) => { manual = on; if (!on) last = performance.now(); },
        /** Advance by exact steps, for repeatable frame sequences. */
        step: (seconds: number, fps = 60, render: boolean | 'never' = true) => {
          const n = Math.max(1, Math.round(seconds * fps));
          for (let i = 0; i < n; i++) {
            tick(1 / fps);
            const paint = render === true || (render === false && i >= n - 1);
            if (paint && !render) R.refresh();
            if (paint) draw(1 / fps);
            else { panels.update(1 / fps); R.light = light(); scene.update(1 / fps); hud.update(1 / fps); }
          }
        },
      },
    });
  }
}

function buzz(type: string) {
  const p = type === 'bite' ? [35, 40, 60] : type === 'hook' ? 25 : type === 'tell' ? 30 : type === 'snatched' ? 70 : type === 'lost' ? 90 : 0;
  if (p && 'vibrate' in navigator) {
    try { navigator.vibrate(p); } catch { /* not allowed here */ }
  }
}

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  waiting.textContent = 'The picture slipped. Bringing it back…';
  waiting.classList.remove('gone');
});
canvas.addEventListener('webglcontextrestored', () => location.reload());

start().catch((e: unknown) => {
  console.error(e);
  waiting.textContent = e instanceof Error && e.message === 'no-webgl2' ? 'This browser can’t draw the lake. A recent version of Safari or Chrome will.' : 'The lake didn’t load. Check your connection and reopen the page.';
  waiting.classList.remove('gone');
});
