import './ui/style.css';
import { TUNING } from './config/tuning';
import { SPECIES } from './config/fish';
import { Input } from './game/input';
import { Session } from './game/session';
import { hourTime, lightAt, skyBrightness, type HourName } from './render/light';
import { Renderer } from './render/renderer';
import { Scene } from './render/scene';
import { makeRng } from './rules/rng';
import { Hud } from './ui/hud';
import { memory } from './ui/memory';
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

async function start() {
  const R = new Renderer(canvas);
  const seed = debug && params.has('seed') ? Number(params.get('seed')) : crypto.getRandomValues(new Uint32Array(1))[0]!;
  const session = new Session(makeRng(seed), memory.bests, () => lightAt(hour).dark);
  session.battles = memory.learned.fought ?? 0;
  let hour: number = memory.hour ?? TUNING.light.startAt;
  let hourLocked = false;
  const sound = new Sound(memory.muted);
  const input = new Input(canvas, () => session, () => sound.wake());
  const scene = new Scene(R, () => session, input);
  const hud = new Hud(() => session, input, memory);
  scene.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fit = () => R.resize(stage.clientWidth, stage.clientHeight, devicePixelRatio || 1);
  fit();
  new ResizeObserver(fit).observe(stage);

  const add = async (n: string) => R.addPicture(n, await picture(n));
  await Promise.all(['dabs', 'shade', 'dock', 'lamp', 'shore', 'steeple', 'heron', 'heronpost', 'reeds', 'bobber', 'minnow', 'bream'].map(add));
  waiting.classList.add('gone');
  hud.showTitle(true);
  // Big fish arrive in the background, well before one can be landed.
  const rest = Promise.all(SPECIES.map((s) => s.id).filter((id) => !R.has(id)).map((id) => add(id).catch(() => add(id))));
  rest.catch(() => undefined);

  const mute = document.getElementById('mute')!;
  const paintMute = () => {
    mute.setAttribute('aria-pressed', String(sound.muted));
    mute.setAttribute('aria-label', sound.muted ? 'Turn sound on' : 'Mute sound');
  };
  paintMute();
  mute.addEventListener('click', () => {
    sound.wake();
    sound.setMuted(!sound.muted);
    memory.muted = sound.muted;
    memory.save();
    paintMute();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      session.release();
      sound.sleep();
    } else if (input.touched) sound.wake();
  });

  const STEP = 1 / 60;
  let last = 0, bank = 0, manual = false, slow = 0, frames = 0;
  const tick = (dt: number) => {
    session.update(dt);
    for (const e of session.drain()) {
      scene.on(e);
      hud.on(e);
      sound.on(e, session);
      buzz(e.type);
      if (e.type === 'hook') memory.learned.fought = session.battles;
      if (e.type === 'reveal' || e.type === 'plop') {
        if (!hourLocked) memory.hour = hour % 1;
        memory.save();
      }
    }
    if (!hourLocked) hour += dt / TUNING.light.cycleSeconds;
  };
  const draw = (dt: number) => {
    R.light = lightAt(hour);
    ui.classList.toggle('pale', skyBrightness(R.light) > 0.4);
    scene.update(dt);
    scene.render(dt);
    hud.update(dt);
    sound.update(dt, session, R.light);
  };
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (manual) return;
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
    if (++frames > 40 && raw < 0.5) {
      slow = slow * 0.96 + (raw > 0.021 ? 1 : 0) * 0.04;
      if (slow > 0.6 && !document.hidden) {
        slow = 0;
        frames = 0;
        R.lowerQuality();
      }
    }
  };
  R.light = lightAt(hour);
  requestAnimationFrame((n) => {
    last = n;
    requestAnimationFrame(frame);
  });

  if (debug) {
    Object.assign(window, {
      sw: {
        session, scene, renderer: R, input, sound, rest,
        hour: (h: HourName | number | null) => { hourLocked = h !== null; if (h !== null) hour = typeof h === 'number' ? h : hourTime[h]; },
        manual: (on: boolean) => { manual = on; if (!on) last = performance.now(); },
        /** Advance by exact steps, for repeatable frame sequences. */
        step: (seconds: number, fps = 60, render = true) => {
          const n = Math.max(1, Math.round(seconds * fps));
          for (let i = 0; i < n; i++) {
            tick(1 / fps);
            if (!render && i >= n - 1) R.refresh();
            if (render || i >= n - 1) draw(1 / fps);
            else { R.light = lightAt(hour); scene.update(1 / fps); hud.update(1 / fps); }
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
