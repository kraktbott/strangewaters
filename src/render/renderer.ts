import { dropTarget, makeDataTexture, makeFloatTexture, makePicture, makeTarget, Program, type GL, type Picture, type Target } from './gl';
import { BATCH_FRAG, BATCH_VERT, BLIT_FRAG, QUAD_VERT, SKY_FRAG, SPRITE_FRAG, SPRITE_VERT, WATER_FRAG } from './shaders';
import { noiseMap, strokeMap, STROKE_SIZE } from './strokes';
import type { RGB, Sky } from './light';

export interface View { x: number; y: number; zoom: number }
export interface SpriteOpts {
  x: number; y: number; w: number; h?: number;
  rot?: number; pivot?: readonly [number, number]; swim?: number; swimAmp?: number; sway?: number; flip?: boolean;
  alpha?: number; glow?: number; paint?: number; paintDir?: number; ink?: RGB; par?: number; tint?: RGB;
  /** Treat the picture as a value study and colour it from these. */
  low?: RGB; high?: RGB; fog?: number;
  flat?: boolean;
  /** 1 albino, 2 golden, 3 glowing, 4 two-headed, 5 ancient. */
  mut?: number;
}
export interface Ring { x: number; s: number; age: number; power: number }

export interface WaterState {
  calm: number;
  rings: readonly Ring[];
  shadow: { x: number; s: number; len: number; dark: number; dx: number; dy: number };
  beacon: { x: number; s: number; r: number; power: number };
  cloud: { x: number; s: number; r: number; power: number };
  windowX: number;
  chop: number;
}

const GRID = 28;
const QUALITY = [0.8, 0.62, 0.48, 0.36] as const;

export class Renderer {
  readonly gl: GL;
  /** CSS pixels. */
  w = 390;
  h = 844;
  /** Horizon, CSS pixels from the top. */
  horizon = 300;
  quality = 0;
  light!: Sky;
  /** Distant lightning: whole part says where, fraction how bright. */
  flash = 0;
  /** Clouds hurry while time does. */
  hurry = 1;
  lampPos: readonly [number, number] = [0, 0];
  lampPower = 0;
  view: View = { x: 0, y: 0, zoom: 1 };
  private dpr = 1;
  private sky: Program;
  private water: Program;
  private blit: Program;
  private sprite: Program;
  private batch: Program;
  private strokes: WebGLTexture;
  private noise: WebGLTexture;
  private far!: Target;
  private lake!: Target;
  private quadVao: WebGLVertexArrayObject;
  private gridVao: WebGLVertexArrayObject;
  private gridCount: number;
  private batchVao: WebGLVertexArrayObject;
  private batchBuf: WebGLBuffer;
  private verts = new Float32Array(8 * 6 * 1400);
  private vn = 0;
  private pics = new Map<string, Picture>();
  private drift = 0;
  /** Seconds between repaints of the sky. */
  private skyEvery = 1 / 13;
  private skyAge = 99;
  private waterAge = 99;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'default', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no-webgl2');
    this.gl = gl;
    this.sky = new Program(gl, QUAD_VERT, SKY_FRAG);
    this.water = new Program(gl, QUAD_VERT, WATER_FRAG);
    this.blit = new Program(gl, QUAD_VERT, BLIT_FRAG);
    this.sprite = new Program(gl, SPRITE_VERT, SPRITE_FRAG);
    this.batch = new Program(gl, BATCH_VERT, BATCH_FRAG);
    this.strokes = makeFloatTexture(gl, STROKE_SIZE, strokeMap(5, 1250, [120, 350], [26, 60]));
    this.noise = makeDataTexture(gl, 256, noiseMap(9), true);

    const vao = (data: Float32Array) => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      return v;
    };
    this.quadVao = vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const grid: number[] = [];
    const rows = 10;
    for (let j = 0; j < rows; j++) {
      const y0 = (j / rows) * 2 - 1, y1 = ((j + 1) / rows) * 2 - 1;
      for (let i = 0; i < GRID; i++) {
        const x0 = (i / GRID) * 2 - 1, x1 = ((i + 1) / GRID) * 2 - 1;
        grid.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
      }
    }
    this.gridCount = grid.length / 2;
    this.gridVao = vao(new Float32Array(grid));

    this.batchVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.batchVao);
    this.batchBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.batchBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW);
    [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, n, off]) => {
      gl.enableVertexAttribArray(i!);
      gl.vertexAttribPointer(i!, n!, gl.FLOAT, false, 32, off!);
    });
    gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  addPicture(name: string, img: ImageBitmap | HTMLImageElement) {
    this.pics.set(name, makePicture(this.gl, img));
  }
  dropPicture(name: string) {
    const p = this.pics.get(name);
    if (!p) return;
    this.gl.deleteTexture(p.tex);
    this.pics.delete(name);
  }
  has(name: string) {
    return this.pics.has(name);
  }
  ratio(name: string) {
    const p = this.pics.get(name);
    return p ? p.h / p.w : 1;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.horizon = Math.round(h * 0.365);
    this.dpr = Math.min(2, dpr, 1500 / h);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.makeTargets();
  }

  private makeTargets() {
    if (this.far) {
      dropTarget(this.gl, this.far);
      dropTarget(this.gl, this.lake);
    }
    const q = QUALITY[this.quality]! * this.dpr;
    this.far = makeTarget(this.gl, Math.round(this.w * q), Math.round(this.horizon * q));
    this.lake = makeTarget(this.gl, Math.round(this.w * q), Math.round((this.h - this.horizon) * q));
    this.skyAge = this.waterAge = 99;
  }

  /** Repaint everything on the next frame. */
  refresh() {
    this.skyAge = this.waterAge = 99;
  }

  get lowered(): number { return this.quality; }
  /** Steps down when a phone struggles. Returns false at the bottom. */
  lowerQuality(): boolean {
    if (this.quality >= QUALITY.length - 1) return false;
    this.quality++;
    this.skyEvery = 1 / (13 - this.quality * 2.5);
    this.makeTargets();
    return true;
  }

  private common(p: Program, time: number) {
    const L = this.light;
    p.tex('uStrokes', 0, this.strokes).tex('uNoise', 1, this.noise);
    p.v3('uSkyTop', L.skyTop).v3('uSkyMid', L.skyMid).v3('uSkyLow', L.skyLow).v3('uCloudLit', L.cloudLit).v3('uCloudShade', L.cloudShade);
    p.v3('uHills', L.hills).v3('uSun', L.sun).v3('uGlint', L.glint).v3('uDeep', L.deep).v3('uNear', L.near).v3('uInk', L.ink);
    p.f('uSunPos', L.sunX, L.sunY).f('uTime', time).f('uMist', L.mist).f('uDark', L.dark);
    p.f('uCover', L.cover).f('uFog', L.fog).f('uPhase', L.phase).f('uFlash', this.flash);
  }

  /** Repaints sky and far shore a few times a second; drawFar adds the distant sprites. */
  background(time: number, dt: number, state: WaterState, drawFar: () => void) {
    const gl = this.gl;
    this.skyAge += dt;
    this.waterAge += dt;
    gl.disable(gl.BLEND);
    // Clouds slide on a high wind, and nearly stop when the lake goes quiet.
    this.drift += dt * 0.0046 * (1 - 0.88 * state.calm) * this.hurry;
    if (this.skyAge > this.skyEvery) {
      this.skyAge = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.far.fbo);
      gl.viewport(0, 0, this.far.w, this.far.h);
      gl.bindVertexArray(this.quadVao);
      const p = this.sky.use();
      this.common(p, time);
      p.f('uAspect', this.w / this.horizon).f('uDrift', this.drift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      this.drawingFar = true;
      drawFar();
      this.drawingFar = false;
      gl.disable(gl.BLEND);
    }
    // The lake is painted "on twos": about 24 pictures a second.
    if (this.waterAge > 1 / 26) {
      this.waterAge = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.lake.fbo);
      gl.viewport(0, 0, this.lake.w, this.lake.h);
      gl.bindVertexArray(this.quadVao);
      const p = this.water.use();
      this.common(p, time);
      const lh = this.h - this.horizon;
      p.tex('uFar', 2, this.far.tex);
      p.f('uAspect', this.w / lh).f('uFarRatio', lh / this.horizon).f('uCalm', state.calm).f('uWindow', state.windowX).f('uChop', state.chop);
      const rings = new Float32Array(32);
      state.rings.slice(-8).forEach((r, i) => rings.set([r.x, r.s, r.age, r.power], i * 4));
      p.v4s('uRings', rings);
      const S = state.shadow, B = state.beacon, C = state.cloud;
      p.f('uShadow', S.x, S.s, S.len, S.dark).f('uShadowDir', S.dx, S.dy);
      p.f('uBeacon', B.x, B.s, B.r, B.power).f('uCloud', C.x, C.s, C.r, C.power);
      p.f('uLamp', 1, 0.72, 0.36, this.lampPower);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private drawingFar = false;

  begin(dim: number) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.quadVao);
    const p = this.blit.use(), split = 1 - this.horizon / this.h;
    p.f('uDim', dim).v3('uDimCol', this.light.ink).f('uView', this.view.x, this.view.y, this.view.zoom, 0);
    p.tex('uTex', 0, this.far.tex).f('uSpan', split, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    p.tex('uTex', 0, this.lake.tex).f('uSpan', 0, split);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  draw(name: string, o: SpriteOpts) {
    const pic = this.pics.get(name);
    if (!pic) return;
    this.flush();
    const gl = this.gl, p = this.sprite.use(), h = o.h ?? (o.w * pic.h) / pic.w;
    gl.enable(gl.BLEND);
    gl.bindVertexArray(this.gridVao);
    p.tex('uTex', 0, pic.tex).tex('uStrokes', 1, this.strokes);
    p.f('uRect', o.x, o.y, o.w, h).f('uRot', o.rot ?? 0).f('uSwim', o.swim ?? 0).f('uSwimAmp', o.swimAmp ?? 0).f('uSway', o.sway ?? 0).f('uFlip', o.flip ? 1 : 0);
    p.f('uPivot', o.pivot?.[0] ?? 0, o.pivot?.[1] ?? 0);
    const far = this.drawingFar;
    p.f('uRes', this.w, far ? this.horizon : this.h).f('uPar', far ? 0 : (o.par ?? 1)).f('uView', this.view.x, this.view.y, this.view.zoom, 0);
    p.v3('uTint', o.tint ?? this.light.ambient).f('uLampPos', this.lampPos[0], this.lampPos[1], this.w * 0.52, o.flat ? 0 : this.lampPower);
    p.f('uAlpha', o.alpha ?? 1).f('uGlow', o.glow ?? 0).f('uPaint', o.paint ?? 1).f('uPaintDir', o.paintDir ?? 0).f('uMut', o.mut ?? 0).v3('uInkCol', o.ink ?? this.light.ink);
    p.f('uStrokeScale', Math.max(0.3, o.w / 900), Math.max(0.22, h / 620));
    if (o.low && o.high) p.f('uMode', 1).v3('uLow', o.low).v3('uHigh', o.high).v3('uLampCol', this.light.skyLow).f('uFogBase', o.fog ?? 0);
    else p.f('uMode', 0).f('uLampCol', 1.15, 0.74, 0.34);
    gl.drawArrays(gl.TRIANGLES, 0, this.gridCount);
  }

  private vert(x: number, y: number, u: number, v: number, c: RGB, a: number) {
    const o = this.vn * 8, V = this.verts;
    V[o] = x; V[o + 1] = y; V[o + 2] = u; V[o + 3] = v; V[o + 4] = c[0]; V[o + 5] = c[1]; V[o + 6] = c[2]; V[o + 7] = a;
    this.vn++;
  }
  private room(n: number) {
    if ((this.vn + n) * 8 > this.verts.length) this.flush();
  }

  /** Feathered line through points. width(t) and alpha(t) take 0..1 along it. */
  strip(pts: readonly (readonly [number, number])[], width: (t: number) => number, col: RGB, alpha: (t: number) => number) {
    this.room(pts.length * 6);
    let px = 0, py = 0, pa = 0, qx = 0, qy = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, [x, y] = pts[i]!;
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (pts.length - 1), w = width(t) / 2 + 0.5;
      const nx = (-dy / l) * w, ny = (dx / l) * w, al = alpha(t);
      const x0 = x + nx, y0 = y + ny, x1 = x - nx, y1 = y - ny;
      if (i) {
        this.vert(px, py, -1, 1, col, pa); this.vert(qx, qy, -1, -1, col, pa); this.vert(x0, y0, -1, 1, col, al);
        this.vert(qx, qy, -1, -1, col, pa); this.vert(x1, y1, -1, -1, col, al); this.vert(x0, y0, -1, 1, col, al);
      }
      px = x0; py = y0; qx = x1; qy = y1; pa = al;
    }
  }

  private quad(x: number, y: number, w: number, h: number, rot: number, uv: readonly [number, number, number, number], c: RGB, a: number) {
    this.room(6);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const at = (i: number, j: number) => {
      const X = (i - 0.5) * w, Y = (j - 0.5) * h;
      this.vert(x + X * cs - Y * sn, y + X * sn + Y * cs, uv[0] + (uv[2] - uv[0]) * i, uv[1] + (uv[3] - uv[1]) * j, c, a);
    };
    at(0, 0); at(1, 0); at(0, 1); at(1, 0); at(1, 1); at(0, 1);
  }
  dab(kind: 0 | 1 | 2 | 3, x: number, y: number, w: number, h: number, rot: number, c: RGB, a: number) {
    this.quad(x, y, w, h, rot, [kind / 4, 0, (kind + 1) / 4, 1], c, a);
  }
  glow(x: number, y: number, r: number, c: RGB, a: number) {
    this.quad(x, y, r * 2, r * 2, 0, [-4, -1, -2, 1], c, a);
  }

  flush() {
    if (!this.vn) return;
    const gl = this.gl, p = this.batch.use();
    gl.enable(gl.BLEND);
    gl.bindVertexArray(this.batchVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.batchBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.verts.subarray(0, this.vn * 8));
    const dabs = this.pics.get('dabs');
    if (dabs) p.tex('uTex', 0, dabs.tex);
    p.f('uRes', this.w, this.h).f('uView', this.view.x, this.view.y, this.view.zoom, 0).f('uPar', this.batchPar);
    gl.drawArrays(gl.TRIANGLES, 0, this.vn);
    this.vn = 0;
  }
  /** 1 moves with the camera, 0 stays put. */
  /** Draws only what is above a height in the picture: things half out of the water. */
  above(y: number, draw: () => void) {
    const gl = this.gl, v = this.view;
    this.flush();
    const cut = (0.5 + (y / this.h - 0.5) * v.zoom - v.y) * this.canvas.height;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, Math.max(0, Math.round(this.canvas.height - cut)), this.canvas.width, this.canvas.height);
    draw();
    this.flush();
    gl.disable(gl.SCISSOR_TEST);
  }
  batchPar = 1;
}
