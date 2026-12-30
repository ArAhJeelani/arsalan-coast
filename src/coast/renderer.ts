import { birdFragment, birdVertex, boatFragment, boatVertex, landFragment, landVertex, seaFragment, seaVertex, skyFragment, skyVertex } from './shaders.ts';
import { afloat, boats, CX, FOCAL, H, HORIZON, type Stop, type StopName, stops, W } from './scenes.ts';

export interface Overrides { depth: number; sea: number; relief: number; show: number }
export interface Stats { fps: number; frameMs: number; triangles: number; drawCalls: number; scale: number; running: boolean }
interface View { eye: [number, number, number]; yaw: number; pitch: number; zoom: number; dusk: number }
interface Mesh { vao: WebGLVertexArrayObject; count: number }
interface Program { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }

export const defaults: Overrides = { depth: 1, sea: 1, relief: 1, show: 0 };
const images = ['base.webp', 'land.webp', 'boats.webp', 'depth.png', 'water.webp'];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const breathe = () => new Promise<void>((done) => { setTimeout(done); });

/** Large screens get the boats at twice the detail. */
export async function loadPaint(small: boolean) {
  return Promise.all(images.map(async (n) => {
    const url = `/assets/coast/${n === 'boats.webp' && !small ? 'boats-large.webp' : n}`, r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  }));
}

export class Coast {
  readonly stats: Stats;
  readonly overrides: Overrides = { ...defaults };

  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private programs: Record<'sky' | 'sea' | 'land' | 'boats' | 'birds', Program>;
  private meshes: Record<'sky' | 'sea' | 'land' | 'boats' | 'birds', Mesh>;
  private buffers: WebGLBuffer[] = [];
  private textures: WebGLTexture[] = [];
  private birdBuffer: WebGLBuffer;
  private birds = new Float32Array(9 * 8 * 18);
  private mooring: StopName = 'hero';
  private underway = 0;
  private view: View | null = null;
  private share = afloat.map(() => 0);
  private pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  private rings = new Float32Array(32);
  private ring = 0;
  private wake: [number, number] = [0, 0];
  private rock = boats.map(() => ({ angle: 0, speed: 0 }));
  private night: number;
  private nightTo: number;
  private calm: boolean;
  private raf = 0;
  private last = 0;
  private clock = 20;
  private hidden = false;
  private opened: number | null;
  private scale: number;
  private frames: number[] = [];
  private touched = 0;
  private detail: number;
  private loaded = false;
  private gone = false;
  private observer: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, options: { small: boolean; calm: boolean; intro: boolean; night: boolean }) {
    const gl = canvas.getContext('webgl2', { antialias: !options.small, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    this.canvas = canvas;
    this.calm = options.calm;
    this.night = this.nightTo = options.night ? 1 : 0;
    this.scale = Math.min(devicePixelRatio, options.small ? 1.5 : 1.75);
    this.opened = options.intro ? performance.now() : null;
    this.detail = options.small ? 0.6 : 1;

    this.programs = {
      sky: this.compile(skyVertex, skyFragment), sea: this.compile(seaVertex, seaFragment), land: this.compile(landVertex, landFragment),
      boats: this.compile(boatVertex, boatFragment), birds: this.compile(birdVertex, birdFragment),
    };
    this.birdBuffer = gl.createBuffer()!;
    const birdVao = gl.createVertexArray()!;
    gl.bindVertexArray(birdVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.birdBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.birds, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const sky = gl.createVertexArray()!;
    this.meshes = { sky: { vao: sky, count: 3 }, sea: { vao: sky, count: 0 }, land: { vao: sky, count: 0 }, boats: { vao: sky, count: 0 }, birds: { vao: birdVao, count: this.birds.length / 3 } };
    gl.bindVertexArray(null);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.stats = { fps: 0, frameMs: 0, triangles: 0, drawCalls: 5, scale: this.scale, running: false };
    this.observer = new ResizeObserver(() => this.resize());
  }

  /** Setup in small steps, so a slow phone can still scroll and tap while the harbour is being built. */
  async load(paint: ImageBitmap[]) {
    const gl = this.gl, k = this.detail, parallel = gl.getExtension('KHR_parallel_shader_compile');
    for (const [i, image] of paint.entries()) {
      const t = gl.createTexture()!;
      this.textures.push(t);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
      if (sharp && i !== 3) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      if (i === 4) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      image.close();
      await breathe();
    }
    this.meshes.sea = this.grid(Math.round(240 * k), Math.round(260 * k));
    await breathe();
    this.meshes.land = this.grid(Math.round(420 * k), Math.round(180 * k));
    this.meshes.boats = this.grid(48, 48);
    gl.bindVertexArray(null);
    const { sea, land, boats: fleet } = this.meshes;
    this.stats.triangles = (sea.count + land.count + fleet.count * boats.length) / 3;
    for (const { program } of Object.values(this.programs)) {
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await breathe();
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Shader failed: ${gl.getAttachedShaders(program)?.map((x) => gl.getShaderInfoLog(x)).join(' ') ?? ''}`);
      await breathe();
    }
    if (this.gone) return;
    if (this.opened !== null) this.opened = performance.now();
    this.loaded = true;
    this.observer.observe(this.canvas);
    this.resize();
  }

  private compile(vertex: string, fragment: string): Program {
    const gl = this.gl, program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return { program, at: (name) => { if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name)); return cache.get(name)!; } };
  }

  private grid(cols: number, rows: number): Mesh {
    const gl = this.gl, points = new Float32Array(cols * rows * 2), index = new Uint32Array((cols - 1) * (rows - 1) * 6);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++) { points[i++] = c / (cols - 1); points[i++] = r / (rows - 1); }
    for (let r = 0, i = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++, i += 6) { const a = r * cols + c, b = a + cols; index.set([a, b, a + 1, a + 1, b, b + 1], i); }
    const vao = gl.createVertexArray()!, p = gl.createBuffer()!, e = gl.createBuffer()!;
    this.buffers.push(p, e);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, p);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    return { vao, count: index.length };
  }

  /** Cast off for another stop. */
  sail(to: StopName) { if (to !== this.mooring) this.underway = 0; this.mooring = to; this.start(); }
  setNight(night: boolean) { this.nightTo = night ? 1 : 0; this.start(); }
  setCalm(calm: boolean) { this.calm = calm; if (calm) this.opened = null; this.start(); }
  setHidden(hidden: boolean) { this.hidden = hidden; if (hidden) this.stop(); else this.start(); }
  skipIntro() { if (this.opened !== null) this.opened = Math.min(this.opened, performance.now() - 1700); this.start(); }
  setPointer(x: number, y: number, inside: boolean) {
    this.pointer.inside = inside;
    if (inside) {
      const { w, h } = this.frameOf();
      this.pointer.tx = (x / w) * 2 - 1; this.pointer.ty = (y / h) * 2 - 1;
      const p = this.onWater(x, y);
      if (p && !this.calm && Math.hypot(p[0] - this.wake[0], p[1] - this.wake[1]) > 0.35) { this.wake = p; this.ripple(p, 0.016); }
    }
    this.start();
  }
  /** The nearest boat under this point of the screen, or -1. */
  boatAt(x: number, y: number) {
    const { place: at } = this.lens();
    return boats.findIndex((b) => {
      const p = at([(b.px - CX) / b.d, 0, -FOCAL / b.d]);
      return p !== null && Math.abs(p[0] - x) < p[2] * b.half && y - p[1] < p[2] * 12 && p[1] - y < p[2] * (HORIZON + b.d - b.top);
    });
  }
  /** Touch the water and it ripples. Touch a boat and it rocks. */
  tap(x: number, y: number) {
    if (this.calm) return;
    const boat = this.boatAt(x, y);
    if (boat >= 0) this.push(boat);
    const p = this.onWater(x, y);
    if (p) this.ripple(p, 0.075);
    this.start();
  }
  private push(i: number) {
    const b = boats[i]!;
    this.rock[i]!.speed += 0.34;
    this.ripple([(b.px - CX) / b.d, -FOCAL / b.d + 0.3], 0.07);
  }
  private ripple(p: [number, number], strength: number) { this.rings.set([p[0], p[1], this.clock, strength], this.ring * 4); this.ring = (this.ring + 1) % 8; }

  start() {
    this.touched = performance.now();
    if (!this.raf && !this.hidden && this.loaded) { this.last = 0; this.raf = requestAnimationFrame(this.frame); }
  }
  private stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.stats.running = false; this.frames = []; }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const width = Math.max(1, Math.round(w * this.scale)), height = Math.max(1, Math.round(h * this.scale));
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.stats.scale = this.scale;
    this.start();
  }
  /** Follows the real frame budget: if a device cannot keep up, trade resolution for smoothness. */
  private measure(delta: number, cpu: number) {
    this.frames.push(delta);
    if (this.frames.length < 45) return;
    const median = this.frames.sort((a, b) => a - b)[22]!;
    this.stats.fps = Math.round(1000 / median);
    this.stats.frameMs = cpu;
    this.frames = [];
    if (median > 22 && this.scale > 0.7) { this.scale = Math.max(0.7, this.scale * 0.82); this.resize(); }
  }

  /** The painting covers the canvas the way `background-size: cover` would, with a little to spare at the edges. */
  private frameOf() {
    const { clientWidth: w, clientHeight: h } = this.canvas, tall = w < h * 0.8;
    const s = Math.max(w / W, h / H) * 1.04;
    return { w, h, s, tall, cx: (w / 2 - (w - W * s) * (tall ? 0.41 : 0.5)) / s, cy: (h / 2 - (h - H * s) * (tall ? 0.5 : 0.66)) / s };
  }
  private aim(stop: Stop): View {
    const { w, h, s, tall, cx, cy } = this.frameOf();
    if (!stop.look) return { eye: stop.eye, yaw: 0, pitch: 0, zoom: stop.zoom, dusk: stop.dusk };
    const { at, wide, tall: high } = stop.look, [sx, sy] = tall ? high : wide, f = FOCAL * stop.zoom;
    const dx = at[0] - stop.eye[0], dy = at[1] - stop.eye[1], dz = stop.eye[2] - at[2];
    // Turn the head until the subject lands on the chosen spot of this screen.
    return {
      eye: stop.eye, zoom: stop.zoom, dusk: stop.dusk,
      yaw: Math.atan2(dx, dz) - Math.atan(((sx - 0.5) * w / s - (CX - cx)) / f),
      pitch: Math.atan2(dy, Math.hypot(dx, dz)) + Math.atan(((sy - 0.5) * h / s - (HORIZON - cy)) / f),
    };
  }
  private turn(v: View) {
    const p = this.pointer, yaw = v.yaw + p.x * 0.012, pitch = v.pitch - p.y * 0.006;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Rows of the world-to-eye rotation: right, up, back.
    return { yaw, rows: [[cy, 0, sy], [-sy * sp, cp, cy * sp], [-sy * cp, -sp, cy * cp]] as [number[], number[], number[]] };
  }
  private eye(v: View): [number, number, number] {
    const p = this.pointer;
    return [v.eye[0] + p.x * 0.42, Math.max(0.45, v.eye[1] - p.y * 0.16), v.eye[2]];
  }
  private lens() {
    const v = this.view ?? this.aim(stops.hero), f = this.frameOf(), e = this.eye(v), { rows } = this.turn(v), focal = FOCAL * v.zoom;
    return {
      place: (q: [number, number, number]) => {
        const d = q.map((n, i) => n - e[i]!), [x, y, z] = rows.map((r) => r[0]! * d[0]! + r[1]! * d[1]! + r[2]! * d[2]!) as [number, number, number];
        return z > -0.3 ? null : [((focal * x) / -z + CX - f.cx) * f.s + f.w / 2, ((focal * y) / z + HORIZON - f.cy) * f.s + f.h / 2, (focal / -z) * f.s / boatScale(q)] as const;
      },
      ray: (x: number, y: number) => {
        const q = [((x - f.w / 2) / f.s + f.cx - CX) / focal, -((y - f.h / 2) / f.s + f.cy - HORIZON) / focal, -1];
        return { e, d: [0, 1, 2].map((i) => rows[0][i]! * q[0]! + rows[1][i]! * q[1]! + rows[2][i]! * q[2]!) as [number, number, number] };
      },
    };
  }
  private onWater(x: number, y: number): [number, number] | null {
    const { e, d } = this.lens().ray(x, y);
    if (d[1] > -0.012) return null;
    const t = -e[1] / d[1];
    return [e[0] + d[0] * t, e[2] + d[2] * t];
  }

  private frame = (time: number) => {
    this.raf = 0;
    const started = performance.now(), delta = this.last ? time - this.last : 16.7;
    this.last = time;
    const dt = Math.min(delta, 50) / 1000;
    if (!this.calm) this.clock += dt;
    const ease = (rate: number) => (this.calm ? 1 : 1 - Math.exp(-dt * rate));

    const goal = this.aim(stops[this.mooring]);
    const v = (this.view ??= structuredClone(goal)), k = ease(Math.min(2.8, (this.underway += dt) * 3.4)); // gathers way, then glides in
    let moving = 0;
    const toward = (from: number, to: number, rate: number) => { moving = Math.max(moving, Math.abs(to - from)); return mix(from, to, rate); };
    for (let i = 0; i < 3; i++) v.eye[i] = toward(v.eye[i]!, goal.eye[i]!, k);
    for (const key of ['yaw', 'pitch', 'zoom', 'dusk'] as const) v[key] = toward(v[key], goal[key], k);
    afloat.forEach((n, i) => { this.share[i] = toward(this.share[i]!, this.mooring === n ? 1 : 0, k); });
    const p = this.pointer;
    if (this.calm) p.x = p.y = 0;
    else { p.x = toward(p.x, p.tx, ease(3)); p.y = toward(p.y, p.ty, ease(3)); }
    this.night = toward(this.night, this.nightTo, ease(2.2));
    if (Math.abs(this.night - this.nightTo) < 0.004) this.night = this.nightTo;
    for (const r of this.rock) { r.speed += (-r.angle * 9 - r.speed * 0.75) * dt; r.angle += r.speed * dt; }

    let reveal = 1;
    if (this.opened !== null) {
      const n = (performance.now() - this.opened) / 1900;
      reveal = Math.min(1, n * (0.55 + 0.45 * n));
      if (n >= 1) this.opened = null;
    }
    this.draw(v, reveal);
    this.measure(delta, performance.now() - started);
    this.stats.running = true;
    if (!this.calm || moving > 0.001 || performance.now() - this.touched < 300) this.raf = requestAnimationFrame(this.frame);
    else { this.stats.running = false; this.frames = []; }
  };

  private draw(v: View, reveal: number) {
    const gl = this.gl, { width, height } = this.canvas, f = this.frameOf(), { yaw, rows } = this.turn(v), eye = this.eye(v), o = this.overrides;
    if (reveal < 1) eye[2] += 0.7 * (1 - reveal) ** 2;
    const turn = [0, 1, 2].flatMap((c) => rows.map((r) => r[c]!));
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const bind = (key: keyof Coast['programs']) => {
      const { program, at: u } = this.programs[key];
      gl.useProgram(program);
      gl.uniform2f(u('uRes'), width, height);
      gl.uniform2f(u('uCentre'), f.cx, f.cy);
      gl.uniform1f(u('uScale'), (f.s * width) / f.w);
      gl.uniform1f(u('uZoom'), v.zoom);
      gl.uniform3fv(u('uEye'), eye);
      gl.uniformMatrix3fv(u('uTurn'), false, turn);
      gl.uniform1f(u('uTime'), this.clock);
      gl.uniform1f(u('uSea'), o.sea);
      gl.uniform1f(u('uDepth'), o.depth);
      gl.uniform4fv(u('uRings'), this.rings);
      ['uBase', 'uLand', 'uBoats', 'uMap'].forEach((n, i) => { const l = u(n); if (l) gl.uniform1i(l, i); });
      gl.uniform1f(u('uNight'), this.night);
      gl.uniform1f(u('uDusk'), v.dusk);
      gl.uniform1f(u('uReveal'), reveal);
      gl.uniform1f(u('uRelief'), o.relief);
      gl.uniform1f(u('uShow'), o.show);
      gl.uniform2f(u('uRake'), this.pointer.x * 0.8, this.pointer.y * 0.8);
      return u;
    };
    const mesh = (key: keyof Coast['meshes']) => { const m = this.meshes[key]; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0); };

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    bind('sky');
    gl.bindVertexArray(this.meshes.sky.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const sea = bind('sea'), spots = afloat.map((n) => this.aim(stops[n])), open = Math.min(1, this.share.reduce((a, b) => a + b, 0));
    gl.uniform1f(sea('uHeading'), yaw);
    gl.uniform1i(sea('uWater'), 4);
    gl.uniform4fv(sea('uSpot'), spots.flatMap((s) => [...s.eye, s.zoom]));
    gl.uniform2fv(sea('uOpen'), spots.flatMap((s, i) => [s.yaw, this.share[i]!]));
    mesh('sea');
    gl.enable(gl.BLEND);
    const fleet = (mirror: number) => {
      const u = bind('boats');
      gl.uniform1fv(u('uRock'), this.rock.map((r) => r.angle));
      gl.uniform1f(u('uMirror'), mirror);
      gl.bindVertexArray(this.meshes.boats.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.meshes.boats.count, gl.UNSIGNED_INT, 0, boats.length);
    };
    if (open > 0.01) fleet(open);
    if (reveal >= 1) this.drawBirds(bind('birds'));
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(bind('land')('uAway'), open);
    mesh('land');
    fleet(0);
    gl.bindVertexArray(null);
  }

  /** The gulls from the first version of the site, flying the same course at real distances. */
  private drawBirds(u: Program['at']) {
    const gl = this.gl, t = this.clock;
    let n = 0;
    for (let i = 0; i < 9; i++) {
      const z = -26 - (i % 4) * 6, x = (((i * 9.7 + t * (0.55 + (i % 3) * 0.16)) % 56) - 28), y = 8.6 + (i % 4) * 2.1 + Math.sin(t * 0.42 + i * 2.3) * 0.3;
      const flap = Math.sin(t * 2.7 + i * 2.3), size = 0.24 + (i % 3) * 0.09, thick = 0.018;
      const wing = (k: number): [number, number] => { const a = Math.abs(k); return [k * size, size * (a * (1 - a) * (1.1 + flap * 0.9) * 1.5 + a * a * (0.28 + flap * 0.3))]; };
      for (let s = 0; s < 8; s++) {
        const [ax, ay] = wing(s / 4 - 1), [bx, by] = wing((s + 1) / 4 - 1), l = x + ax, r = x + bx, a = y + ay, b = y + by;
        this.birds.set([l, a - thick, z, r, b - thick, z, r, b + thick, z, l, a - thick, z, r, b + thick, z, l, a + thick, z], n);
        n += 18;
      }
    }
    const day = 1 - this.night;
    gl.uniform4f(u('uInk'), 0.21 + this.night * 0.4, 0.25 + this.night * 0.38, 0.22 + this.night * 0.36, 0.3 + day * 0.38);
    gl.bindVertexArray(this.meshes.birds.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.birdBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.birds);
    gl.drawArrays(gl.TRIANGLES, 0, this.meshes.birds.count);
  }

  dispose() {
    this.gone = this.hidden = true;
    this.stop();
    this.observer.disconnect();
    const gl = this.gl;
    for (const { program } of Object.values(this.programs)) gl.deleteProgram(program);
    for (const b of [...this.buffers, this.birdBuffer]) gl.deleteBuffer(b);
    for (const { vao } of Object.values(this.meshes)) gl.deleteVertexArray(vao);
    for (const t of this.textures) gl.deleteTexture(t);
  }
}

/** Screen pixels per painted pixel for something standing at this distance. */
const boatScale = (q: [number, number, number]) => FOCAL / -q[2];
