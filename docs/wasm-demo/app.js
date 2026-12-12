// Vyn v1.2.5 WebAssembly 3.0 Studio — Interactive Controller
// Zero external dependencies. 100% Pure Vyn `.wasm` engines + self-hosted `vync.wasm` in-browser compiler.
import { instantiate as initStudio, detectWasmFeatures } from "./dist/vyn_studio.mjs";
import { inspectWasmBinary } from "./wasm_xray.js";

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

const WORKER_COLORS = ["#B83214", "#1B6B3A", "#27536B", "#9A5B13", "#6B3A5E", "#3B6E6C", "#7A4B2A", "#524E47"];
const MANDEL_SPOTS = [
  { name: "Full Set", cx: -0.5, cy: 0.0, scale: 2.55, iter: 180 },
  { name: "Seahorse Valley", cx: -0.7453, cy: 0.1127, scale: 0.052, iter: 280 },
  { name: "Elephant Spiral", cx: 0.2817179, cy: 0.5771052, scale: 0.03, iter: 300 },
  { name: "Triple Spiral", cx: -0.088, cy: 0.654, scale: 0.0042, iter: 360 },
];

const IDE_PRESETS = {
  shader: `// Live 60 FPS Procedural Plasma Shader compiled INSIDE your browser by vync.wasm v1.2.5!
// Edit the wave frequencies or colors below and press Ctrl+Enter -> instant ~1.2 KB Wasm 3.0!
@no_alloc
fn fast_sin(x: f64) -> f64 {
    two_pi := 6.283185307179586
    pi := 3.141592653589793
    k := (x * 0.15915494309189535) as i64
    mut t := x - (k as f64) * two_pi
    if t > pi { t = t - two_pi }
    if t < -pi { t = t + two_pi }
    y := 1.2732395447351628 * t - 0.4052847345693511 * t * abs_f64(t)
    return 0.225 * (y * abs_f64(y) - y) + y
}

@export
fn render_shader(fb: i64, w: i64, h: i64, time: f64) -> i64 {
    inv_w := 6.0 / (w as f64)
    inv_h := 3.4 / (h as f64)
    mut y := 0
    unsafe {
        while y < h {
            ny := ((y as f64) - (h as f64) * 0.5) * inv_h
            row := y * w * 4
            mut x := 0
            while x < w {
                nx := ((x as f64) - (w as f64) * 0.5) * inv_w
                r := sqrt_f64(nx * nx + ny * ny)
                w1 := fast_sin(nx * 2.4 + time * 1.5)
                w2 := fast_sin(ny * 2.8 - time * 1.2)
                w3 := fast_sin((nx + ny) * 2.0 + time * 0.9)
                w4 := fast_sin(r * 5.2 - time * 3.1)
                v := (w1 + w2 + w3 + w4) * 0.25
                cr := ((0.5 + 0.5 * fast_sin(v * 3.4 + 0.3)) * 255.0) as i64
                cg := ((0.5 + 0.5 * fast_sin(v * 3.4 + 2.2)) * 255.0) as i64
                cb := ((0.5 + 0.5 * fast_sin(v * 3.4 + 4.3)) * 255.0) as i64
                off := row + x * 4
                ptr_write_u8(fb, off, cr)
                ptr_write_u8(fb, off + 1, cg)
                ptr_write_u8(fb, off + 2, cb)
                ptr_write_u8(fb, off + 3, 255)
                x += 1
            }
            y += 1
        }
    }
    return w * h
}
`,
  tco: `// WebAssembly 3.0 Native Tail Calls (0x12 return_call) — O(1) Stack at 1,000,000 Depth!
// JavaScript crashes with RangeError at ~10,000 calls; Vyn Wasm 3.0 finishes 1,000,000 in ~2 ms.
fn ping(n: i64, acc: i64) -> i64 {
    if n <= 0 { return acc }
    return pong(n - 1, acc + 1)
}

fn pong(n: i64, acc: i64) -> i64 {
    if n <= 0 { return acc }
    return ping(n - 1, acc + 2)
}

@export
fn deep_tco(depth: i64) -> i64 {
    return ping(depth, 0)
}

fn main() -> i32 {
    res := deep_tco(1000000)
    println(f"Wasm 3.0 Mutual Tail Recursion (depth=1,000,000) = {res}")
    println("Check 'Bytecode X-Ray' tab -> 0x12 return_call opcodes emitted natively!")
    return 0
}
`,
  relaxed: `// WebAssembly 3.0 Relaxed SIMD INT8 Neural Quantized Dot (0xFD 0x113)!
// Toggle Wasm 3.0 (-O3) vs Wasm 2.0 (-O2) above and open 'Bytecode X-Ray' to see 0xFD 0x113 live!
@export
fn quantized_dot_demo(n: i64) -> i64 {
    unsafe {
        a := mem_alloc_aligned(n)
        b := mem_alloc_aligned(n)
        mut i := 0
        while i < n {
            ptr_write_u8(a, i, (i % 11) + 1)
            ptr_write_u8(b, i, (i % 7) + 1)
            i += 1
        }
        res := wasm_dot_i8_s(a, b, n)
        mem_free_aligned(a)
        mem_free_aligned(b)
        return res
    }
}

fn main() -> i32 {
    d := quantized_dot_demo(4096)
    println(f"INT8 Quantized Neural Dot (4096 dims) = {d}")
    println("Open 'Bytecode X-Ray' -> i32x4.relaxed_dot_i8x16_i7x16_add_s!")
    return 0
}
`,
  smt_gpu: `// Compile-Time Formal SMT Verification (@verified) + WebGPU Shader Compilation (@gpu -> WGSL)!
// Try deleting 'if d == 0 { return 0 }' and pressing Ctrl+Enter -> SMT catches division-by-zero (E0702)!
@verified
fn safe_ratio(num: i64, d: i64) -> i64 {
    if d == 0 { return 0 }
    return num / d
}

@gpu
@gpu_tile(16, 16)
fn saxpy_kernel(a: f64, x: f64, y: f64) -> f64 {
    return a * x + y
}

@export
fn main() -> i32 {
    println(f"SMT @verified proof PASSED: safe_ratio(84, 2) = {safe_ratio(84, 2)}, safe_ratio(84, 0) = {safe_ratio(84, 0)}")
    println("Open '.wgsl' and '.wit' tabs to inspect live compiler outputs!")
    return 0
}
`,
};

const RM_MAX_W = 480;
const RM_MAX_H = 270;
const RM_MAX_FB_BYTES = RM_MAX_W * RM_MAX_H * 4;
const MAX_STDOUT_BYTES = 131072;
const RANDOM_CHUNK_BYTES = 65536;
const MAX_IOV_CNT = 1024;
const IDE_RUN_TIMEOUT_MS = 5000;

const state = {
  activeTab: "raymarch",
  visible: new Set(["raymarch"]),
  uiInited: false,
  activeBinKey: "studio",
  activeSrcKey: "studio",
  studioApi: null,
  scalarApi: null,
  bins: {},
  xrayCache: {},
  sources: {},
  // Tab 1: Raymarch & Black Hole state (Defaults to Gargantua Black Hole!)
  rm: {
    w: 360, h: 202, fb: 0, preset: 3,
    yaw: 0.35, pitch: 0.24, autoOrbit: true, pulse: 0,
    dragging: false, lx: 0, ly: 0, lastNow: 0,
    t0: performance.now(), frames: 0, fpsTimer: performance.now(), smoothMs: 18,
    hist: new Array(24).fill(14),
  },
  // Tab 2: Unified Physics Lab (Fluid default + 65K Galaxy)
  physMode: "fluid",
  fl: {
    w: 200, h: 112, fb: 0, st: 0, inited: false, autoJets: true,
    mx: 100, my: 56, pmx: 100, pmy: 56, active: false, down: false,
    t0: performance.now(), frames: 0, fpsTimer: performance.now(), smoothMs: 4,
    hist: new Array(24).fill(4),
  },
  pt: {
    w: 640, h: 360, maxN: 65536, n: 45000, fb: 0, px: 0, py: 0, vx: 0, vy: 0,
    mx: 320, my: 180, repel: false, inited: false,
    frames: 0, fpsTimer: performance.now(), smoothMs: 2,
    hist: new Array(24).fill(2),
  },
  // Tab 3: Wasm 3.0 Arena
  simdDone: false,
  simdRunning: false,
  // Tab 4: Live In-Browser Compiler (`vync.wasm`)
  ide: {
    worker: null,
    runWorker: null,
    ready: false,
    compiling: false,
    pendingRecompile: false,
    reqId: 0,
    pending: new Map(),
    target: "wasm3",
    preset: "shader",
    lastBytes: null,
    lastWit: "",
    lastWgsl: "",
    // Live shader loop inside IDE
    shaderInst: null,
    shaderFb: 0,
    shaderW: 240,
    shaderH: 135,
    shaderT0: performance.now(),
    shaderFrames: 0,
    shaderFpsTimer: performance.now(),
    shaderSmoothMs: 4,
  },
  // Tab 5: Threads state
  mt: {
    w: 720, h: 405,
    workers: [],
    workerCount: Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 8)),
    showWorkers: true,
    cx: -0.5, cy: 0.0, scale: 2.55, maxIter: 180,
    sharedMem: null, fb: 0, qptr: 0, sptr: 0, cptr: 0,
    wasmModule: null, mainApi: null, initPromise: null,
    singleMs: 0,
    busy: false,
    outBuf: null,
    imgData: null,
  },
};

const $ = (id) => document.getElementById(id);

function fmtBytes(b) {
  return b >= 1024 ? `${(b / 1024).toFixed(2)} KB` : `${b} B`;
}

async function fetchBytes(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${url}`);
  return new Uint8Array(await r.arrayBuffer());
}

async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${url}`);
  return r.text();
}

async function compileOptional(bytes) {
  try {
    return await WebAssembly.compile(bytes);
  } catch (err) {
    console.warn("WASM module unsupported on this engine, falling back:", err);
    return null;
  }
}

function inBounds(mem, ptr, len) {
  if (!mem || !mem.buffer) return false;
  const p = ptr >>> 0;
  const l = len >>> 0;
  return p + l <= mem.buffer.byteLength;
}

function fillRandomChunked(mem, ptr, len) {
  const p = ptr >>> 0;
  const l = len >>> 0;
  if (!inBounds(mem, p, l)) return 28;
  let off = 0;
  while (off < l) {
    const step = Math.min(RANDOM_CHUNK_BYTES, l - off);
    const tmp = new Uint8Array(step);
    crypto.getRandomValues(tmp);
    new Uint8Array(mem.buffer, p + off, step).set(tmp);
    off += step;
  }
  return 0;
}

function safeStorageSet(storage, key, val) {
  try {
    storage.setItem(key, val);
  } catch (err) {
    console.warn("Storage write unavailable:", err);
  }
}

function safeStorageRemove(storage, key) {
  try {
    storage.removeItem(key);
  } catch (err) {
    console.warn("Storage remove unavailable:", err);
  }
}

function drawSparkline(canvasId, hist, targetMs = 16.6) {
  const cvs = $(canvasId);
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const w = cvs.width, h = cvs.height;
  ctx.clearRect(0, 0, w, h);
  const isNight = document.documentElement.getAttribute("data-theme") === "night";
  const accentCol = isNight ? "#E85D38" : "#B83214";
  const quietCol = isNight ? "#857E73" : "#787268";
  const maxV = Math.max(targetMs * 2, ...hist, 4);
  const bw = Math.floor(w / hist.length);
  for (let i = 0; i < hist.length; i++) {
    const v = hist[i];
    const bh = Math.max(2, Math.min(h - 1, Math.round((v / maxV) * (h - 2))));
    ctx.fillStyle = (i === hist.length - 1 || v > targetMs * 1.4) ? accentCol : quietCol;
    ctx.fillRect(i * bw, h - bh, Math.max(1, bw - 1), bh);
  }
}

// --- Bootstrapping: Load 4 tiny studio .wasm artifacts in parallel (vync.wasm lazy-loaded on demand!) ---
async function boot() {
  const caps = detectWasmFeatures();
  const [bStudio, bScalar, bOs, bThreads] = await Promise.all([
    fetchBytes("./dist/vyn_studio.wasm"),
    fetchBytes("./dist/vyn_studio_scalar.wasm"),
    fetchBytes("./dist/vyn_studio_os.wasm"),
    fetchBytes("./dist/vyn_threads.wasm"),
  ]);

  const [modStudio, modScalar, modOs, modThreads] = await Promise.all([
    caps.relaxedSimd ? compileOptional(bStudio) : Promise.resolve(null),
    WebAssembly.compile(bScalar),
    compileOptional(bOs),
    compileOptional(bThreads),
  ]);

  state.bins = {
    studio: { bytes: bStudio, mod: modStudio, wasmUrl: "./dist/vyn_studio.wasm", mjsUrl: "./dist/vyn_studio.mjs", dtsUrl: "./dist/vyn_studio.d.ts", witUrl: "./dist/vyn_studio.wit" },
    studio_os: { bytes: bOs, mod: modOs, wasmUrl: "./dist/vyn_studio_os.wasm", mjsUrl: "./dist/vyn_studio.mjs", dtsUrl: "./dist/vyn_studio.d.ts", witUrl: "./dist/vyn_studio.wit" },
    studio_scalar: { bytes: bScalar, mod: modScalar, wasmUrl: "./dist/vyn_studio_scalar.wasm", mjsUrl: "./dist/vyn_studio.mjs", dtsUrl: "./dist/vyn_studio.d.ts", witUrl: "./dist/vyn_studio.wit" },
    threads: { bytes: bThreads, mod: modThreads, wasmUrl: "./dist/vyn_threads.wasm", mjsUrl: "./dist/vyn_threads.mjs", dtsUrl: "./dist/vyn_threads.d.ts", witUrl: null },
  };

  for (const [k, v] of Object.entries(state.bins)) {
    state.xrayCache[k] = inspectWasmBinary(v.bytes, v.mod);
  }

  // Update header live proof chips from ACTUAL binary parse
  const xs = state.xrayCache.studio;
  const xt = state.xrayCache.threads;
  $("hdr-size").textContent = fmtBytes(xs.totalBytes);
  $("hdr-imports").textContent = String(xs.imports.length);
  $("hdr-relaxed").textContent = String(xs.relaxedSimdTotal);
  $("hdr-simd").textContent = String(xs.simdTotal);
  $("hdr-tail").textContent = String(xs.tailCallTotal);
  $("hdr-atomics").textContent = String(xt.atomicTotal);

  const activeStudioMod = modStudio || modOs || modScalar;
  state.studioApi = await initStudio(activeStudioMod);
  state.scalarApi = await initStudio(modScalar);
  state.mt.wasmModule = modThreads;

  renderWasm3Capabilities();
  allocRaymarchFb(state.rm.w, state.rm.h);
  initUI();
  initScrollObserver();
  renderXray("studio");
  loadSourceTab("studio");
  initThreadsBanner();

  requestAnimationFrame(mainLoop);
}

// --- Engine 1: Relativistic Black Hole & 3D SDF Raymarcher ---
function allocRaymarchFb(w, h) {
  const api = state.studioApi;
  if (w * h * 4 > RM_MAX_FB_BYTES) {
    throw new RangeError(`Raymarch resolution ${w}x${h} exceeds max framebuffer (${RM_MAX_W}x${RM_MAX_H})`);
  }
  if (!state.rm.fb) {
    state.rm.fb = api.alloc(RM_MAX_FB_BYTES);
  }
  state.rm.w = w;
  state.rm.h = h;
  const cvs = $("canvas-raymarch");
  cvs.width = w;
  cvs.height = h;
  $("rm-res").textContent = `${w}\u00d7${h}`;
}

function tickRaymarch(now) {
  const rm = state.rm;
  const api = state.studioApi;
  if (!api || !rm.fb) return;
  const dtFrame = rm.lastNow > 0 ? Math.min(Math.max((now - rm.lastNow) * 0.001, 0), 0.1) : 1 / 60;
  rm.lastNow = now;
  const tSec = (now - rm.t0) * 0.001;
  if (rm.autoOrbit && !rm.dragging) rm.yaw += (rm.preset === 3 ? 0.51 : 0.66) * dtFrame;
  if (rm.pulse > 0.002) rm.pulse *= Math.pow(0.92, dtFrame * 60);
  else rm.pulse = 0;

  const t0 = performance.now();
  const hits = api.render_raymarch(BigInt(rm.fb), BigInt(rm.w), BigInt(rm.h), tSec, rm.yaw, rm.pitch, rm.pulse, BigInt(rm.preset));
  const dt = performance.now() - t0;

  const cvs = $("canvas-raymarch");
  if (!rm.ctx) rm.ctx = cvs.getContext("2d");
  if (rm.imgBuf !== api.memory.buffer || rm.imgFb !== rm.fb || rm.imgW !== rm.w || rm.imgH !== rm.h) {
    rm.imgBuf = api.memory.buffer;
    rm.imgFb = rm.fb;
    rm.imgW = rm.w;
    rm.imgH = rm.h;
    rm.imgData = new ImageData(new Uint8ClampedArray(api.memory.buffer, rm.fb, rm.w * rm.h * 4), rm.w, rm.h);
  }
  rm.ctx.putImageData(rm.imgData, 0, 0);

  rm.smoothMs = rm.smoothMs * 0.84 + dt * 0.16;
  rm.hist.push(dt);
  if (rm.hist.length > 24) rm.hist.shift();
  rm.frames++;
  if (now - rm.fpsTimer >= 260) {
    const fps = (rm.frames * 1000) / (now - rm.fpsTimer);
    $("rm-fps").textContent = fps.toFixed(0);
    $("rm-ms").textContent = rm.smoothMs.toFixed(1);
    $("rm-mrays").textContent = ((rm.w * rm.h * fps) / 1e6).toFixed(2);
    $("rm-hits").textContent = `${Number(hits).toLocaleString()} ${rm.preset === 3 ? "geodesic disk/horizon hits" : "surface hits"}`;
    drawSparkline("spark-rm", rm.hist, 16.6);
    rm.frames = 0;
    rm.fpsTimer = now;
  }
}

// --- Engine 2: Interactive Physics Lab (Navier-Stokes Fluid + 65K Particle Galaxy) ---
function ensureFluid() {
  const fl = state.fl;
  if (fl.inited) return;
  const api = state.studioApi;
  fl.fb = api.alloc(fl.w * fl.h * 4);
  fl.st = api.alloc(fl.w * fl.h * 11 * 4);
  api.fluid_init(BigInt(fl.st), BigInt(fl.w), BigInt(fl.h));
  fl.inited = true;
}

function ensureParticles() {
  const pt = state.pt;
  if (pt.inited) return;
  const api = state.studioApi;
  pt.fb = api.alloc(pt.w * pt.h * 4);
  pt.px = api.alloc(pt.maxN * 4);
  pt.py = api.alloc(pt.maxN * 4);
  pt.vx = api.alloc(pt.maxN * 4);
  pt.vy = api.alloc(pt.maxN * 4);
  api.particles_init(BigInt(pt.px), BigInt(pt.py), BigInt(pt.vx), BigInt(pt.vy), BigInt(pt.maxN), BigInt(pt.w), BigInt(pt.h));
  pt.inited = true;
}

function setPhysicsMode(mode) {
  state.physMode = mode;
  $("phys-mode-fluid").classList.toggle("active", mode === "fluid");
  $("phys-mode-galaxy").classList.toggle("active", mode === "galaxy");
  $("ctrl-fluid").style.display = mode === "fluid" ? "block" : "none";
  $("ctrl-galaxy").style.display = mode === "galaxy" ? "block" : "none";
  const cvs = $("canvas-particles");
  if (mode === "fluid") {
    ensureFluid();
    cvs.width = state.fl.w;
    cvs.height = state.fl.h;
    $("pt-count-hud").textContent = `${state.fl.w}\u00d7${state.fl.h}`;
    $("pt-unit-hud").textContent = "grid";
    $("pt-hint").textContent = "Move or drag across the plate to stir turbulent fluid eddies.";
  } else {
    ensureParticles();
    cvs.width = state.pt.w;
    cvs.height = state.pt.h;
    $("pt-count-hud").textContent = state.pt.n.toLocaleString();
    $("pt-unit-hud").textContent = "particles";
    $("pt-hint").textContent = "Move cursor to pull stars; hold click to trigger a repulsive wave.";
  }
}

function tickFluid(now) {
  ensureFluid();
  const fl = state.fl;
  const api = state.studioApi;
  const tSec = (now - fl.t0) * 0.001;
  const mdx = (fl.mx - fl.pmx) * (fl.down ? 2.4 : 1.3);
  const mdy = (fl.my - fl.pmy) * (fl.down ? 2.4 : 1.3);
  fl.pmx = fl.mx;
  fl.pmy = fl.my;
  const isAct = fl.active && (fl.down || Math.abs(mdx) + Math.abs(mdy) > 0.08);

  const t0 = performance.now();
  api.fluid_step_render(
    BigInt(fl.fb), BigInt(fl.st), BigInt(fl.w), BigInt(fl.h),
    tSec, fl.mx, fl.my, mdx, mdy, BigInt(isAct ? 1 : 0), BigInt(fl.autoJets ? 1 : 0)
  );
  const dt = performance.now() - t0;

  const cvs = $("canvas-particles");
  if (cvs.width !== fl.w || cvs.height !== fl.h) { cvs.width = fl.w; cvs.height = fl.h; }
  if (!fl.ctx) fl.ctx = cvs.getContext("2d");
  if (fl.imgBuf !== api.memory.buffer || fl.imgW !== fl.w || fl.imgH !== fl.h) {
    fl.imgBuf = api.memory.buffer;
    fl.imgW = fl.w;
    fl.imgH = fl.h;
    fl.imgData = new ImageData(new Uint8ClampedArray(api.memory.buffer, fl.fb, fl.w * fl.h * 4), fl.w, fl.h);
  }
  fl.ctx.putImageData(fl.imgData, 0, 0);

  fl.smoothMs = fl.smoothMs * 0.85 + dt * 0.15;
  fl.hist.push(dt);
  if (fl.hist.length > 24) fl.hist.shift();
  fl.frames++;
  if (now - fl.fpsTimer >= 260) {
    const fps = (fl.frames * 1000) / (now - fl.fpsTimer);
    $("pt-fps").textContent = fps.toFixed(0);
    $("pt-ms").textContent = fl.smoothMs.toFixed(2);
    $("pt-mpts").textContent = `${((fl.w * fl.h * fps) / 1e6).toFixed(2)} M PDE cells/s`;
    drawSparkline("spark-pt", fl.hist, 16.6);
    fl.frames = 0;
    fl.fpsTimer = now;
  }
}

function tickParticles(now) {
  ensureParticles();
  const pt = state.pt;
  const api = state.studioApi;
  const t0 = performance.now();
  api.particles_step_render(
    BigInt(pt.fb), BigInt(pt.w), BigInt(pt.h),
    BigInt(pt.px), BigInt(pt.py), BigInt(pt.vx), BigInt(pt.vy),
    BigInt(pt.n), pt.mx, pt.my, BigInt(pt.repel ? 1 : 0)
  );
  const dt = performance.now() - t0;

  const cvs = $("canvas-particles");
  if (cvs.width !== pt.w || cvs.height !== pt.h) { cvs.width = pt.w; cvs.height = pt.h; }
  if (!pt.ctx) pt.ctx = cvs.getContext("2d");
  if (pt.imgBuf !== api.memory.buffer || pt.imgW !== pt.w || pt.imgH !== pt.h) {
    pt.imgBuf = api.memory.buffer;
    pt.imgW = pt.w;
    pt.imgH = pt.h;
    pt.imgData = new ImageData(new Uint8ClampedArray(api.memory.buffer, pt.fb, pt.w * pt.h * 4), pt.w, pt.h);
  }
  pt.ctx.putImageData(pt.imgData, 0, 0);

  pt.smoothMs = pt.smoothMs * 0.85 + dt * 0.15;
  pt.hist.push(dt);
  if (pt.hist.length > 24) pt.hist.shift();
  pt.frames++;
  if (now - pt.fpsTimer >= 260) {
    const fps = (pt.frames * 1000) / (now - pt.fpsTimer);
    $("pt-fps").textContent = fps.toFixed(0);
    $("pt-ms").textContent = pt.smoothMs.toFixed(2);
    $("pt-mpts").textContent = `${((pt.n * fps) / 1e6).toFixed(2)} M particles/s`;
    drawSparkline("spark-pt", pt.hist, 16.6);
    pt.frames = 0;
    pt.fpsTimer = now;
  }
}

// --- Live IDE Shader Tick (when user compiles a shader inside Tab 4!) ---
function tickIdeShader(now) {
  const ide = state.ide;
  if (!ide.shaderInst || !ide.shaderInst.exports.render_shader || !ide.shaderFb) return;
  const mem = ide.shaderInst.exports.memory;
  const fbBytes = ide.shaderW * ide.shaderH * 4;
  if (!mem || !inBounds(mem, ide.shaderFb, fbBytes)) {
    throw new RangeError(`Shader framebuffer out of bounds (ptr=${ide.shaderFb}, bytes=${fbBytes})`);
  }
  const tSec = (now - ide.shaderT0) * 0.001;
  const t0 = performance.now();
  ide.shaderInst.exports.render_shader(BigInt(ide.shaderFb), BigInt(ide.shaderW), BigInt(ide.shaderH), tSec);
  const dt = performance.now() - t0;

  if (!inBounds(mem, ide.shaderFb, fbBytes)) {
    throw new RangeError(`Shader framebuffer out of bounds after render (ptr=${ide.shaderFb}, bytes=${fbBytes})`);
  }
  const cvs = $("ide-shader-canvas");
  if (!ide.shaderCtx) ide.shaderCtx = cvs.getContext("2d");
  if (ide.shaderImgBuf !== mem.buffer || ide.shaderImgFb !== ide.shaderFb) {
    ide.shaderImgBuf = mem.buffer;
    ide.shaderImgFb = ide.shaderFb;
    ide.shaderImgData = new ImageData(new Uint8ClampedArray(mem.buffer, ide.shaderFb >>> 0, fbBytes), ide.shaderW, ide.shaderH);
  }
  ide.shaderCtx.putImageData(ide.shaderImgData, 0, 0);

  ide.shaderSmoothMs = ide.shaderSmoothMs * 0.85 + dt * 0.15;
  ide.shaderFrames++;
  if (now - ide.shaderFpsTimer >= 300) {
    const fps = (ide.shaderFrames * 1000) / (now - ide.shaderFpsTimer);
    $("ide-sh-fps").textContent = fps.toFixed(0);
    $("ide-sh-ms").textContent = ide.shaderSmoothMs.toFixed(2);
    ide.shaderFrames = 0;
    ide.shaderFpsTimer = now;
  }
}

function mainLoop(now) {
  try {
    if (state.visible.has("raymarch")) tickRaymarch(now);
    if (state.visible.has("particles")) {
      if (state.physMode === "fluid") tickFluid(now);
      else tickParticles(now);
    }
    if (state.visible.has("compiler")) {
      try {
        tickIdeShader(now);
      } catch (err) {
        state.ide.shaderInst = null;
        state.ide.shaderFb = 0;
        const con = $("ide-console");
        if (con) {
          con.classList.add("err");
          con.textContent = `Shader runtime trap: ${String(err?.message || err)}`;
        }
      }
    }
  } finally {
    requestAnimationFrame(mainLoop);
  }
}

// --- Engine 3: WebAssembly 3.0 Hardware Features + Tail-Call Proof + Tufte Benchmark Table ---
function renderWasm3Capabilities() {
  const caps = detectWasmFeatures();
  const items = [
    ["SIMD128 (0xFD)", caps.simd128],
    ["Relaxed SIMD", caps.relaxedSimd],
    ["Tail Calls (0x12/0x13)", caps.tailCall],
    ["W3C Threads (SAB)", caps.threads && window.crossOriginIsolated],
    ["Streaming Compile", typeof WebAssembly.compileStreaming === "function"],
  ];
  const host = $("wasm3-caps");
  if (!host) return;
  host.replaceChildren();
  for (const [label, ok] of items) {
    const item = makeEl("span", `cap-item${ok ? " on" : ""}`);
    item.append(makeEl("span", "cap-mark", ok ? "\u2713" : "\u2014"), document.createTextNode(label));
    host.appendChild(item);
  }
}

async function runSimdArena() {
  if (state.simdRunning) return;
  state.simdRunning = true;
  const btn = $("simd-run-btn");
  btn.disabled = true;
  btn.textContent = "Racing WebAssembly 3.0 on your CPU...";
  try {
    await new Promise((r) => setTimeout(r, 30));

    const simd = state.studioApi;
    const scal = state.scalarApi;
    if (!simd || !scal) return;
    const results = [];

    // 0. Live Tail-Call Showdown: Vyn Wasm 3.0 (0x12 return_call) vs Browser JS Stack Overflow!
    {
      const DEPTH = 1000000;
      let wRes = null;
      let wMs = 0;
      let wErr = "";
      try {
        const t0 = performance.now();
        wRes = simd.bench_tco_mutual(BigInt(DEPTH));
        wMs = performance.now() - t0;
      } catch (tcoErr) {
        wErr = String(tcoErr?.message || tcoErr);
      }

      let jsDepth = 0;
      let jsErr = "";
      function jsEven(n, acc) {
        jsDepth++;
        if (n <= 0) return acc;
        return jsOdd(n - 1, acc + 1);
      }
      function jsOdd(n, acc) {
        jsDepth++;
        if (n <= 0) return acc;
        return jsEven(n - 1, acc + 2);
      }
      try {
        jsEven(DEPTH, 0);
        jsErr = "Completed without overflow (engine supports PTC)";
      } catch (e) {
        jsErr = `${e.name}: ${e.message}`;
      }

      $("tco-showdown").style.display = "grid";
      if (wErr) {
        $("tco-wasm-res").textContent = "Tail-call fallback active";
        $("tco-wasm-res").style.color = "var(--ochre)";
        $("tco-wasm-detail").textContent = wErr;
      } else {
        $("tco-wasm-res").textContent = `PASS \u00b7 depth ${DEPTH.toLocaleString()} \u2192 ${Number(wRes).toLocaleString()} (${wMs.toFixed(2)} ms)`;
        $("tco-wasm-res").style.color = "var(--forest)";
        $("tco-wasm-detail").textContent = `Exact O(1) stack via 0x12 return_call (decoded live in vyn_studio.wasm)`;
      }
      $("tco-js-res").textContent = jsErr.startsWith("Completed") ? jsErr : `Stack overflow at depth ${jsDepth.toLocaleString()}`;
      $("tco-js-res").style.color = jsErr.startsWith("Completed") ? "var(--forest)" : "var(--vermilion)";
      $("tco-js-detail").textContent = jsErr;
    }

    function allocF32(api, arr) {
      const p = api.alloc(arr.length * 4);
      new Float32Array(api.memory.buffer, p, arr.length).set(arr);
      return p;
    }
    function allocF64(api, arr) {
      const p = api.alloc(arr.length * 8);
      new Float64Array(api.memory.buffer, p, arr.length).set(arr);
      return p;
    }
    function allocU8(api, arr) {
      const p = api.alloc(arr.length);
      new Uint8Array(api.memory.buffer, p, arr.length).set(arr);
      return p;
    }
    function allocI8(api, arr) {
      const p = api.alloc(arr.length);
      new Int8Array(api.memory.buffer, p, arr.length).set(arr);
      return p;
    }

    // 1. HERO: WebAssembly 3.0 Relaxed SIMD INT8 Quantized Neural Dot (`0xFD 0x113`)
    {
      const N = 4096, REPS = 2500;
      const A = new Int8Array(N), B = new Int8Array(N);
      for (let i = 0; i < N; i++) { A[i] = ((i * 7) % 11) - 5; B[i] = (i * 5) % 9; }
      const sa = allocI8(simd, A), sb = allocI8(simd, B);
      const ca = allocI8(scal, A), cb = allocI8(scal, B);

      simd.bench_dot_i8_relaxed(BigInt(sa), BigInt(sb), BigInt(N), 40n);
      const t0 = performance.now();
      const rSimd = simd.bench_dot_i8_relaxed(BigInt(sa), BigInt(sb), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_dot_i8_relaxed(BigInt(ca), BigInt(cb), BigInt(N), 40n);
      const t1 = performance.now();
      const rScal = scal.bench_dot_i8_relaxed(BigInt(ca), BigInt(cb), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      let jsTot = 0;
      for (let r = 0; r < REPS; r++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += A[i] * B[i];
        jsTot += s;
      }
      const msJs = performance.now() - t2;
      const gops = (2 * N * REPS) / (Math.max(msSimd, 0.01) * 1e6);
      simd.free(sa); simd.free(sb); scal.free(ca); scal.free(cb);
      results.push({
        hero: true,
        lead: true,
        barType: "relaxed",
        name: "Wasm 3.0 INT8 LLM Dot (0xFD 0x113)",
        desc: `i32x4.relaxed_dot_i8x16_i7x16_add_s \u00b7 ${gops.toFixed(1)} GIOP/s`,
        msSimd, msScal, msJs,
        ok: rSimd === rScal && Number(rSimd) === jsTot,
      });
    }

    // 2. HERO: WebAssembly 3.0 Double-Precision GEMM f64 (`0xFD 0x107 f64x2.relaxed_madd`)
    {
      const M = 48, K = 48, N = 48, REPS = 45;
      const A = new Float64Array(M * K), B = new Float64Array(K * N), C = new Float64Array(M * N);
      for (let i = 0; i < A.length; i++) A[i] = ((i * 5) % 13 - 6) * 0.125;
      for (let i = 0; i < B.length; i++) B[i] = ((i * 7) % 11 - 5) * 0.125;
      const sa = allocF64(simd, A), sb = allocF64(simd, B), sc = simd.alloc(M * N * 8);
      const ca = allocF64(scal, A), cb = allocF64(scal, B), cc = scal.alloc(M * N * 8);

      simd.bench_gemm_f64(BigInt(sa), BigInt(sb), BigInt(sc), BigInt(M), BigInt(K), BigInt(N), 4n);
      const t0 = performance.now();
      const rSimd = simd.bench_gemm_f64(BigInt(sa), BigInt(sb), BigInt(sc), BigInt(M), BigInt(K), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_gemm_f64(BigInt(ca), BigInt(cb), BigInt(cc), BigInt(M), BigInt(K), BigInt(N), 4n);
      const t1 = performance.now();
      const rScal = scal.bench_gemm_f64(BigInt(ca), BigInt(cb), BigInt(cc), BigInt(M), BigInt(K), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      for (let rep = 0; rep < REPS; rep++) {
        C.fill(0);
        for (let i = 0; i < M; i++) {
          const io = i * K, co = i * N;
          for (let k = 0; k < K; k++) {
            const aik = A[io + k], bo = k * N;
            for (let j = 0; j < N; j++) C[co + j] += aik * B[bo + j];
          }
        }
      }
      const msJs = performance.now() - t2;
      const gflops = (2 * M * K * N * REPS) / (Math.max(msSimd, 0.01) * 1e6);
      simd.free(sa); simd.free(sb); simd.free(sc);
      scal.free(ca); scal.free(cb); scal.free(cc);
      results.push({
        hero: true,
        barType: "relaxed",
        name: "Wasm 3.0 GEMM f64 FMA (0xFD 0x107)",
        desc: `f64x2.relaxed_madd 48x48x48 x ${REPS} \u00b7 ${gflops.toFixed(2)} GFLOP/s`,
        msSimd, msScal, msJs,
        ok: Math.abs(rSimd - rScal) < 1e-6 && Math.abs(rSimd - C[0]) < 1e-6,
      });
    }

    // 3. GEMM f32 64x64x64 (`f32x4.relaxed_madd`)
    {
      const M = 64, K = 64, N = 64, REPS = 60;
      const A = new Float32Array(M * K), B = new Float32Array(K * N), C = new Float32Array(M * N);
      for (let i = 0; i < A.length; i++) A[i] = ((i * 7) % 19 - 9) * 0.1;
      for (let i = 0; i < B.length; i++) B[i] = ((i * 11) % 17 - 8) * 0.1;
      const sa = allocF32(simd, A), sb = allocF32(simd, B), sc = simd.alloc(M * N * 4);
      const ca = allocF32(scal, A), cb = allocF32(scal, B), cc = scal.alloc(M * N * 4);

      simd.bench_gemm_f32(BigInt(sa), BigInt(sb), BigInt(sc), BigInt(M), BigInt(K), BigInt(N), 4n);
      const t0 = performance.now();
      const rSimd = simd.bench_gemm_f32(BigInt(sa), BigInt(sb), BigInt(sc), BigInt(M), BigInt(K), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_gemm_f32(BigInt(ca), BigInt(cb), BigInt(cc), BigInt(M), BigInt(K), BigInt(N), 4n);
      const t1 = performance.now();
      const rScal = scal.bench_gemm_f32(BigInt(ca), BigInt(cb), BigInt(cc), BigInt(M), BigInt(K), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      for (let rep = 0; rep < REPS; rep++) {
        C.fill(0);
        for (let i = 0; i < M; i++) {
          const io = i * K, co = i * N;
          for (let k = 0; k < K; k++) {
            const aik = A[io + k], bo = k * N;
            for (let j = 0; j < N; j++) C[co + j] = Math.fround(C[co + j] + Math.fround(aik * B[bo + j]));
          }
        }
      }
      const msJs = performance.now() - t2;
      const gflops = (2 * M * K * N * REPS) / (Math.max(msSimd, 0.01) * 1e6);
      simd.free(sa); simd.free(sb); simd.free(sc);
      scal.free(ca); scal.free(cb); scal.free(cc);
      results.push({
        barType: "simd",
        name: "GEMM f32 FMA (64x64x64)",
        desc: `2x8 f32x4.relaxed_madd x ${REPS} \u00b7 ${gflops.toFixed(2)} GFLOP/s`,
        msSimd, msScal, msJs,
        ok: Math.abs(rSimd - rScal) < 1e-3 && Math.abs(rSimd - C[0]) < 1e-2,
      });
    }

    // 4. LLM Embedding Dot Product f32 (4096-dim x 6000)
    {
      const N = 4096, REPS = 6000;
      const A = new Float32Array(N), B = new Float32Array(N);
      for (let i = 0; i < N; i++) { A[i] = ((i % 23) - 11) * 0.05; B[i] = ((i % 19) - 9) * 0.05; }
      const sa = allocF32(simd, A), sb = allocF32(simd, B);
      const ca = allocF32(scal, A), cb = allocF32(scal, B);

      simd.bench_dot_f32(BigInt(sa), BigInt(sb), BigInt(N), 50n);
      const t0 = performance.now();
      const rSimd = simd.bench_dot_f32(BigInt(sa), BigInt(sb), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_dot_f32(BigInt(ca), BigInt(cb), BigInt(N), 50n);
      const t1 = performance.now();
      const rScal = scal.bench_dot_f32(BigInt(ca), BigInt(cb), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      let jsAcc = 0;
      for (let r = 0; r < REPS; r++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += A[i] * B[i];
        jsAcc += s;
      }
      const msJs = performance.now() - t2;
      const gbs = (N * 8 * REPS) / (Math.max(msSimd, 0.01) * 1e6);
      simd.free(sa); simd.free(sb); scal.free(ca); scal.free(cb);
      results.push({
        barType: "simd",
        name: "LLM Embedding Dot (f32x4 FMA)",
        desc: `4096-dim x ${REPS} \u00b7 ${gbs.toFixed(1)} GB/s bandwidth`,
        msSimd, msScal, msJs,
        ok: Math.abs(rSimd - rScal) < 1.0 && Math.abs(rSimd - jsAcc) < 2.0,
      });
    }

    // 5. 32B/iter Unrolled Byte Reduction
    {
      const N = 65536, REPS = 1000;
      const U = new Uint8Array(N);
      for (let i = 0; i < N; i++) U[i] = (i * 13 + 7) & 255;
      const sp = allocU8(simd, U), cp = allocU8(scal, U);

      simd.bench_u8_sum(BigInt(sp), BigInt(N), 20n);
      const t0 = performance.now();
      const rSimd = simd.bench_u8_sum(BigInt(sp), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_u8_sum(BigInt(cp), BigInt(N), 20n);
      const t1 = performance.now();
      const rScal = scal.bench_u8_sum(BigInt(cp), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      let jsTot = 0;
      for (let r = 0; r < REPS; r++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += U[i];
        jsTot += s;
      }
      const msJs = performance.now() - t2;
      const gbs = (N * REPS) / (Math.max(msSimd, 0.01) * 1e6);
      simd.free(sp); scal.free(cp);
      results.push({
        barType: "simd",
        name: "Byte Reduction (32B/iter SIMD)",
        desc: `64 KB x ${REPS} \u00b7 ${gbs.toFixed(1)} GB/s scan`,
        msSimd, msScal, msJs,
        ok: rSimd === rScal && Number(rSimd) === jsTot,
      });
    }

    // 6. Auto-Vectorized Elementwise f32 Mul
    {
      const N = 4096, REPS = 4000;
      const A = new Float32Array(N), B = new Float32Array(N), D = new Float32Array(N);
      for (let i = 0; i < N; i++) { A[i] = ((i + 1) % 17) * 0.25; B[i] = (((i + 1) * 3) % 13) * 0.5; }
      const sd = simd.alloc(N * 4), sa = allocF32(simd, A), sb = allocF32(simd, B);
      const cd = scal.alloc(N * 4), ca = allocF32(scal, A), cb = allocF32(scal, B);

      simd.bench_f32_elem_mul(BigInt(sd), BigInt(sa), BigInt(sb), BigInt(N), 40n);
      const t0 = performance.now();
      const rSimd = simd.bench_f32_elem_mul(BigInt(sd), BigInt(sa), BigInt(sb), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_f32_elem_mul(BigInt(cd), BigInt(ca), BigInt(cb), BigInt(N), 40n);
      const t1 = performance.now();
      const rScal = scal.bench_f32_elem_mul(BigInt(cd), BigInt(ca), BigInt(cb), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      for (let r = 0; r < REPS; r++) for (let i = 0; i < N; i++) D[i] = A[i] * B[i];
      const msJs = performance.now() - t2;
      simd.free(sd); simd.free(sa); simd.free(sb);
      scal.free(cd); scal.free(ca); scal.free(cb);
      results.push({
        barType: "simd",
        name: "Auto-Vectorized f32 Mul (8-wide)",
        desc: `4096 floats x ${REPS} \u00b7 Pattern A vectorizer`,
        msSimd, msScal, msJs,
        ok: Math.abs(rSimd - rScal) < 1e-4 && Math.abs(rSimd - D[0]) < 1e-4,
      });
    }

    // 7. Auto-Vectorized Double-Precision Dot (`f64x2.relaxed_madd`)
    {
      const N = 4096, REPS = 2500;
      const A = new Float64Array(N), B = new Float64Array(N);
      for (let i = 0; i < N; i++) { A[i] = ((i % 29) - 14) * 0.125; B[i] = ((i % 31) - 15) * 0.125; }
      const sa = allocF64(simd, A), sb = allocF64(simd, B);
      const ca = allocF64(scal, A), cb = allocF64(scal, B);

      simd.bench_f64_dot(BigInt(sa), BigInt(sb), BigInt(N), 30n);
      const t0 = performance.now();
      const rSimd = simd.bench_f64_dot(BigInt(sa), BigInt(sb), BigInt(N), BigInt(REPS));
      const msSimd = performance.now() - t0;

      scal.bench_f64_dot(BigInt(ca), BigInt(cb), BigInt(N), 30n);
      const t1 = performance.now();
      const rScal = scal.bench_f64_dot(BigInt(ca), BigInt(cb), BigInt(N), BigInt(REPS));
      const msScal = performance.now() - t1;

      const t2 = performance.now();
      let jsAcc = 0;
      for (let r = 0; r < REPS; r++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += A[i] * B[i];
        jsAcc += s;
      }
      const msJs = performance.now() - t2;
      simd.free(sa); simd.free(sb); scal.free(ca); scal.free(cb);
      results.push({
        barType: "simd",
        name: "Auto-Vectorized f64 Dot (FMA)",
        desc: `4096 f64 x ${REPS} \u00b7 Pattern B f64x2.relaxed_madd`,
        msSimd, msScal, msJs,
        ok: Math.abs(rSimd - rScal) < 1e-2 && Math.abs(rSimd - jsAcc) < 1e-2,
      });
    }

    // Render Booktabs / Tufte Benchmark Rows
    const grid = $("simd-grid");
    grid.replaceChildren();
    let geoProd = 1;
    for (const r of results) {
      const spVsScal = r.msScal / Math.max(r.msSimd, 0.01);
      const spVsJs = r.msJs / Math.max(r.msSimd, 0.01);
      geoProd *= spVsScal;
      const maxMs = Math.max(r.msSimd, r.msScal, r.msJs, 0.1);
      const rowEl = makeEl("div", `bench-row${r.lead ? " lead-row" : ""}`);

      const infoBox = makeEl("div");
      infoBox.appendChild(makeEl("div", "bench-name", r.name));
      const desc = makeEl("div", "bench-desc", `${r.desc} \u00b7 `);
      const statusSpan = makeEl("span", "", r.ok ? "verified" : "mismatch");
      statusSpan.style.color = r.ok ? "var(--forest)" : "var(--vermilion)";
      desc.appendChild(statusSpan);
      infoBox.appendChild(desc);

      const barsCol = makeEl("div", "bar-stack");
      const addBar = (labelText, barClass, valText, emphasize) => {
        const brow = makeEl("div", "bar-row");
        const lbl = makeEl("span", "bar-label", labelText);
        if (emphasize) lbl.style.color = r.lead ? "var(--vermilion)" : "var(--ink)";
        const track = makeEl("div", "bar-track");
        const fill = makeEl("div", `bar-fill ${barClass}`);
        const pct = barClass === "scalar" ? (r.msScal / maxMs) * 100 : (barClass === "js" ? (r.msJs / maxMs) * 100 : (r.msSimd / maxMs) * 100);
        fill.style.width = `${Math.max(2.5, pct)}%`;
        track.appendChild(fill);
        const val = makeEl("span", "bar-val", valText);
        if (emphasize) {
          val.style.color = r.lead ? "var(--vermilion)" : "var(--ink)";
          val.style.fontWeight = "600";
        }
        brow.append(lbl, track, val);
        barsCol.appendChild(brow);
      };
      addBar(r.hero ? "Vyn Wasm 3.0" : "Vyn SIMD128", r.barType, `${r.msSimd.toFixed(2)} ms`, true);
      addBar("Vyn Scalar", "scalar", `${r.msScal.toFixed(2)} ms`, false);
      addBar("JS Engine JIT", "js", `${r.msJs.toFixed(2)} ms`, false);

      const spCol = makeEl("div", "speedup-col");
      spCol.appendChild(makeEl("div", "speedup-num", `${spVsJs.toFixed(1)}\u00d7`));
      spCol.appendChild(makeEl("div", "speedup-sub", `vs JS (${spVsScal.toFixed(2)}\u00d7 scal)`));

      rowEl.append(infoBox, barsCol, spCol);
      grid.appendChild(rowEl);
    }

    const passed = results.filter((r) => r.ok).length;
    const geoMean = Math.pow(geoProd, 1 / results.length);
    const sum = $("simd-summary");
    sum.style.display = "flex";
    const sLeft = makeEl("span");
    const summaryLabel = passed === results.length
      ? `Table 1. All ${passed}/${results.length} numerical checksums verified.`
      : `Table 1. ${passed}/${results.length} numerical checksums verified (${results.length - passed} mismatch).`;
    sLeft.appendChild(makeEl("strong", "", summaryLabel));
    sLeft.appendChild(document.createTextNode(" Geometric mean speedup: "));
    sLeft.appendChild(makeEl("strong", "", `${geoMean.toFixed(2)}\u00d7 vs Scalar WASM`));
    sLeft.appendChild(document.createTextNode(" on this CPU."));
    const sRight = makeEl("span", "", `SIMD tier ${simd.get_simd_tier()} vs Scalar tier ${scal.get_simd_tier()}`);
    sRight.style.fontFamily = "var(--mono)";
    sum.replaceChildren(sLeft, sRight);

    state.simdDone = true;
  } catch (err) {
    console.error("SIMD Arena benchmark failed:", err);
    const sum = $("simd-summary");
    sum.style.display = "flex";
    sum.replaceChildren(makeEl("strong", "", `Benchmark error: ${String(err?.message || err)}`));
  } finally {
    state.simdRunning = false;
    btn.disabled = false;
    btn.textContent = state.simdDone ? "Re-Run Benchmarks" : "Run on This CPU";
  }
}

// --- Engine 4: Self-Hosted In-Browser Compiler (`vync.wasm` v1.2.5) ---
const IDE_SANDBOX_WORKER_SRC = `
const MAX_STDOUT_BYTES = ${MAX_STDOUT_BYTES};
const RANDOM_CHUNK_BYTES = ${RANDOM_CHUNK_BYTES};
const MAX_IOV_CNT = ${MAX_IOV_CNT};
const td = new TextDecoder();

function inBounds(mem, ptr, len) {
  if (!mem || !mem.buffer) return false;
  const p = ptr >>> 0;
  const l = len >>> 0;
  return p + l <= mem.buffer.byteLength;
}

function fillRandomChunked(mem, ptr, len) {
  const p = ptr >>> 0;
  const l = len >>> 0;
  if (!inBounds(mem, p, l)) return 28;
  let off = 0;
  while (off < l) {
    const step = Math.min(RANDOM_CHUNK_BYTES, l - off);
    const tmp = new Uint8Array(step);
    crypto.getRandomValues(tmp);
    new Uint8Array(mem.buffer, p + off, step).set(tmp);
    off += step;
  }
  return 0;
}

self.onmessage = async (ev) => {
  try {
    const wasmBytes = ev.data && ev.data.wasmBytes;
    const logs = [];
    let stdoutBytes = 0;
    let stdoutTruncated = false;
    let mem = null;

    const appendLog = (chunk) => {
      if (stdoutBytes >= MAX_STDOUT_BYTES) {
        stdoutTruncated = true;
        return;
      }
      const rem = MAX_STDOUT_BYTES - stdoutBytes;
      if (chunk.length > rem) {
        logs.push(chunk.slice(0, rem));
        stdoutBytes = MAX_STDOUT_BYTES;
        stdoutTruncated = true;
      } else {
        logs.push(chunk);
        stdoutBytes += chunk.length;
      }
    };

    const appendMemSlice = (ptr, len) => {
      const p = ptr >>> 0;
      const l = len >>> 0;
      const rem = MAX_STDOUT_BYTES - stdoutBytes;
      if (rem <= 0) {
        stdoutTruncated = true;
        return;
      }
      const take = l > rem ? rem : l;
      if (l > rem) stdoutTruncated = true;
      if (take > 0) {
        appendLog(td.decode(new Uint8Array(mem.buffer, p, take).slice()));
      }
    };

    const imports = {
      env: {
        vyn_log: (ptr, len) => {
          if (!inBounds(mem, ptr, len)) return;
          appendMemSlice(ptr, len);
        },
        vyn_clock_ns: () => BigInt(Math.round(performance.now() * 1e6)),
        vyn_random_get: (ptr, len) => fillRandomChunked(mem, ptr, len),
      },
      wasi_snapshot_preview1: {
        fd_write: (_fd, iovs, cnt, nwritten) => {
          const c = cnt >>> 0;
          if (!mem || c > MAX_IOV_CNT || !inBounds(mem, iovs, c * 8) || !inBounds(mem, nwritten, 4)) return 8;
          const dv = new DataView(mem.buffer);
          let total = 0;
          for (let i = 0; i < c; i++) {
            const p = dv.getUint32((iovs >>> 0) + i * 8, true);
            const l = dv.getUint32((iovs >>> 0) + i * 8 + 4, true);
            if (!inBounds(mem, p, l)) return 21;
            appendMemSlice(p, l);
            total += l;
          }
          dv.setUint32(nwritten >>> 0, total, true);
          return 0;
        },
        proc_exit: (code) => {
          if ((code | 0) !== 0) throw new Error("Exit status " + (code | 0));
        },
        clock_time_get: (_id, _p, out) => {
          if (!inBounds(mem, out, 8)) return 21;
          new DataView(mem.buffer).setBigUint64(out >>> 0, BigInt(Math.round(performance.now() * 1e6)), true);
          return 0;
        },
        random_get: (ptr, len) => fillRandomChunked(mem, ptr, len),
      },
    };

    const mod = await WebAssembly.compile(wasmBytes);
    const inst = await WebAssembly.instantiate(mod, imports);
    mem = inst.exports.memory || null;
    const rt0 = performance.now();
    let rc = 0;
    if (typeof inst.exports.main === "function") {
      rc = Number(inst.exports.main()) | 0;
    } else if (typeof inst.exports._start === "function") {
      inst.exports._start();
    }
    const runMs = performance.now() - rt0;
    let outText = logs.join("");
    if (stdoutTruncated) outText += "\\n[stdout truncated at 128 KB]";
    self.postMessage({ ok: true, rc, runMs, outText });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};
`;

function runIdeModuleInWorker(wasmBytes) {
  const ide = state.ide;
  if (ide.runWorker) {
    ide.runWorker.terminate();
    ide.runWorker = null;
  }
  const blob = new Blob([IDE_SANDBOX_WORKER_SRC], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);
  ide.runWorker = worker;

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      if (ide.runWorker === worker) ide.runWorker = null;
      URL.revokeObjectURL(url);
      fn(val);
    };
    const timer = setTimeout(() => {
      finish(reject, new Error(`Execution timed out after ${IDE_RUN_TIMEOUT_MS} ms (sandbox worker terminated).`));
    }, IDE_RUN_TIMEOUT_MS);

    worker.addEventListener("message", (ev) => {
      const msg = ev.data || {};
      if (msg.ok) finish(resolve, msg);
      else finish(reject, new Error(msg.error || "Sandboxed execution failed"));
    });
    worker.addEventListener("error", (err) => {
      finish(reject, new Error(err?.message || "Sandboxed worker crashed"));
    });
    worker.addEventListener("messageerror", () => {
      finish(reject, new Error("Sandboxed worker message error"));
    });

    const copy = wasmBytes.slice();
    worker.postMessage({ wasmBytes: copy }, [copy.buffer]);
  });
}

function sendIdeWorker(payload) {
  const ide = state.ide;
  if (!ide.worker) {
    ide.worker = new Worker("./studio_compiler_worker.js", { type: "module" });
    ide.worker.onmessage = (ev) => {
      const msg = ev.data || {};
      const entry = ide.pending.get(msg.id);
      if (entry) {
        ide.pending.delete(msg.id);
        entry.resolve(msg);
      }
    };
    ide.worker.onerror = (err) => {
      const failed = ide.worker;
      ide.worker = null;
      ide.ready = false;
      if (failed) failed.terminate();
      const error = err instanceof Error ? err : new Error(err?.message || "Compiler worker crashed");
      for (const [, p] of ide.pending) p.reject(error);
      ide.pending.clear();
    };
  }
  const id = ++ide.reqId;
  return new Promise((resolve, reject) => {
    ide.pending.set(id, { resolve, reject });
    ide.worker.postMessage({ id, ...payload });
  });
}

async function ensureIdeCompiler() {
  const ide = state.ide;
  if (ide.ready) return;
  $("ide-compiler-status").textContent = "Loading vync.wasm (755 KB)...";
  $("ide-compiler-status").style.color = "";
  const res = await sendIdeWorker({ action: "init" });
  if (res.ok) {
    ide.ready = true;
    $("ide-compiler-status").textContent = `vync.wasm 1.2.5 ready (${fmtBytes(res.compilerBytes)}, ${res.loadMs.toFixed(0)} ms)`;
    $("ide-compiler-status").style.color = "var(--forest)";
    return;
  }
  ide.ready = false;
  $("ide-compiler-status").textContent = "vync.wasm init error";
  $("ide-compiler-status").style.color = "var(--vermilion)";
  throw new Error(res.diagnostics || "vync.wasm failed to initialize");
}

function clearIdeArtifacts(msg) {
  state.ide.lastBytes = null;
  state.ide.lastWit = "";
  state.ide.lastWgsl = "";
  $("ide-dl-wasm").disabled = true;
  $("ide-dl-wit").disabled = true;
  $("ide-xray-strip").replaceChildren();
  $("ide-xray-summary").textContent = msg;
  $("ide-xray-ops").replaceChildren();
  $("ide-wit-code").textContent = msg;
  $("ide-wgsl-code").textContent = msg;
}

function renderOpcodeTags(container, info) {
  container.replaceChildren();
  const relEntries = Object.entries(info.relaxedCounts || {}).sort((a, b) => b[1] - a[1]);
  const tailEntries = Object.entries(info.tailCallCounts || {}).sort((a, b) => b[1] - a[1]);
  const atomEntries = Object.entries(info.atomicCounts || {}).sort((a, b) => b[1] - a[1]);
  const simdEntries = Object.entries(info.simdCounts || {})
    .filter(([k]) => !info.relaxedCounts || !(k in info.relaxedCounts))
    .sort((a, b) => b[1] - a[1]);

  if (!relEntries.length && !tailEntries.length && !atomEntries.length && !simdEntries.length) {
    const note = makeEl("span", "margin-note", "Pure scalar WebAssembly bytecode (0 SIMD128, 0 Relaxed SIMD, 0 Tail Calls, 0 Atomics).");
    container.appendChild(note);
    return;
  }
  for (const [op, cnt] of relEntries) {
    const tag = makeEl("span", "op-tag relaxed", op);
    tag.appendChild(makeEl("span", "", `\u00d7${cnt}`));
    container.appendChild(tag);
  }
  for (const [op, cnt] of tailEntries) {
    const tag = makeEl("span", "op-tag tail", op);
    tag.appendChild(makeEl("span", "", `\u00d7${cnt}`));
    container.appendChild(tag);
  }
  for (const [op, cnt] of atomEntries) {
    const tag = makeEl("span", "op-tag atomic", op);
    tag.appendChild(makeEl("span", "", `\u00d7${cnt}`));
    container.appendChild(tag);
  }
  for (const [op, cnt] of simdEntries) {
    const tag = makeEl("span", "op-tag", op);
    tag.appendChild(makeEl("span", "", `\u00d7${cnt}`));
    container.appendChild(tag);
  }
}

function renderSectionStrip(stripEl, info) {
  stripEl.replaceChildren();
  for (const s of info.sections) {
    const pct = (s.size / Math.max(info.totalBytes, 1)) * 100;
    const seg = makeEl("div", "sec-seg");
    seg.style.width = `${Math.max(pct, 1.5)}%`;
    seg.style.background = s.color;
    seg.title = `${s.name} (id=${s.id}): ${s.size} B (${pct.toFixed(1)}%)`;
    stripEl.appendChild(seg);
  }
}

async function runIdeCompile() {
  const ide = state.ide;
  if (ide.compiling) {
    ide.pendingRecompile = true;
    return;
  }
  ide.compiling = true;
  const runBtn = $("ide-run-btn");
  runBtn.disabled = true;
  runBtn.textContent = "Compiling in browser...";

  // Stop previous shader loop and any in-flight sandbox run before recompiling
  ide.shaderInst = null;
  ide.shaderFb = 0;
  if (ide.runWorker) {
    ide.runWorker.terminate();
    ide.runWorker = null;
  }
  ide.lastBytes = null;

  try {
    await ensureIdeCompiler();
    const src = $("ide-editor").value;
    const res = await sendIdeWorker({ action: "compile", src, target: ide.target });
    const con = $("ide-console");
    con.classList.remove("err");

    if (!res.ok) {
      $("ide-canvas-wrap").style.display = "none";
      $("ide-m-ms").textContent = `${(res.compileMs || 0).toFixed(1)} ms`;
      $("ide-m-bytes").textContent = "ERROR";
      $("ide-m-rel").textContent = "0";
      $("ide-m-tco").textContent = "0";
      clearIdeArtifacts("Compilation failed — fix errors above to inspect bytecode, WIT, and WGSL.");
      con.classList.add("err");
      let formatted = res.diagnostics || "Compilation failed";
      if (typeof formatted === "string" && formatted.trimStart().startsWith("{")) {
        try {
          const j = JSON.parse(formatted);
          if (j.diagnostics && j.diagnostics.length) {
            formatted = j.diagnostics.map((d) =>
              `[${d.code}] ${d.severity.toUpperCase()} at line ${d.line}:${d.column}\n  ${d.message}\n  ${d.source_line || ""}\n  help: ${d.help || ""}`
            ).join("\n\n");
          }
        } catch (parseErr) {
          console.warn("Compiler diagnostic was not valid JSON:", parseErr);
        }
      }
      con.textContent = formatted;
      return;
    }

    const bytes = res.wasmBytes;
    ide.lastBytes = bytes;
    ide.lastWit = res.wit || "";
    ide.lastWgsl = res.wgsl || "";
    $("ide-dl-wasm").disabled = false;
    $("ide-dl-wit").disabled = !ide.lastWit;

    const mod = await WebAssembly.compile(bytes);
    const info = inspectWasmBinary(bytes, mod);

    // Update live metrics strip
    $("ide-m-ms").textContent = `${res.compileMs.toFixed(1)} ms`;
    $("ide-m-bytes").textContent = `${bytes.length.toLocaleString()} B`;
    $("ide-m-rel").textContent = String(info.relaxedSimdTotal);
    $("ide-m-tco").textContent = String(info.tailCallTotal);

    // Update Compiled X-Ray tab
    renderSectionStrip($("ide-xray-strip"), info);
    $("ide-xray-summary").textContent =
      `Target=${res.target === "wasm3" ? "WebAssembly 3.0 (-O3)" : "WebAssembly 2.0 (-O2)"} \u00b7 ${bytes.length.toLocaleString()} B \u00b7 ${info.funcCount} fns \u00b7 ${info.totalInsns} insns \u00b7 ${info.imports.length} imports \u00b7 ${info.exports.length} exports (${info.exports.map((e) => e.name).join(", ")})`;
    renderOpcodeTags($("ide-xray-ops"), info);

    // Update WIT & WGSL tabs
    appendHighlightedVyn($("ide-wit-code"), ide.lastWit || "// No @export functions found.");
    appendHighlightedVyn($("ide-wgsl-code"), ide.lastWgsl || "// Add an @gpu kernel function (see 'SMT @verified + WGSL' preset) to emit WebGPU WGSL.");

    const hasShader =
      info.exports.some((e) => e.kind === "function" && e.name === "render_shader") &&
      info.exports.some((e) => e.kind === "function" && e.name === "vyn_alloc");

    if (hasShader) {
      // Live 60 FPS Shader Mode on main thread with bounded imports & framebuffer checks
      const logs = [];
      let stdoutBytes = 0;
      const td = new TextDecoder();
      let instRef = null;
      const getMem = () => (instRef && instRef.exports ? instRef.exports.memory : null);
      const appendLog = (chunk) => {
        if (stdoutBytes >= MAX_STDOUT_BYTES) return;
        const rem = MAX_STDOUT_BYTES - stdoutBytes;
        const slice = chunk.length > rem ? chunk.slice(0, rem) : chunk;
        logs.push(slice);
        stdoutBytes += slice.length;
      };
      const imports = {
        env: {
          vyn_log: (ptr, len) => {
            const mem = getMem();
            if (!inBounds(mem, ptr, len)) return;
            appendLog(td.decode(new Uint8Array(mem.buffer, ptr >>> 0, len >>> 0).slice()));
          },
          vyn_clock_ns: () => BigInt(Math.round(performance.now() * 1e6)),
          vyn_random_get: (ptr, len) => fillRandomChunked(getMem(), ptr, len),
        },
        wasi_snapshot_preview1: {
          fd_write: (_fd, iovs, cnt, nwritten) => {
            const mem = getMem();
            const c = cnt >>> 0;
            if (!mem || c > MAX_IOV_CNT || !inBounds(mem, iovs, c * 8) || !inBounds(mem, nwritten, 4)) return 8;
            const dv = new DataView(mem.buffer);
            let total = 0;
            for (let i = 0; i < c; i++) {
              const p = dv.getUint32((iovs >>> 0) + i * 8, true);
              const l = dv.getUint32((iovs >>> 0) + i * 8 + 4, true);
              if (!inBounds(mem, p, l)) return 21;
              appendLog(td.decode(new Uint8Array(mem.buffer, p, l).slice()));
              total += l;
            }
            dv.setUint32(nwritten >>> 0, total, true);
            return 0;
          },
          proc_exit: (code) => {
            if ((code | 0) !== 0) throw new Error(`Exit status ${code | 0}`);
          },
          clock_time_get: (_id, _p, out) => {
            const mem = getMem();
            if (!inBounds(mem, out, 8)) return 21;
            new DataView(mem.buffer).setBigUint64(out >>> 0, BigInt(Math.round(performance.now() * 1e6)), true);
            return 0;
          },
          random_get: (ptr, len) => fillRandomChunked(getMem(), ptr, len),
        },
      };
      instRef = await WebAssembly.instantiate(mod, imports);
      const ex = instRef.exports;
      const fbBytes = ide.shaderW * ide.shaderH * 4;
      const fbPtr = Number(ex.vyn_alloc(fbBytes)) >>> 0;
      if (!fbPtr || !ex.memory || !inBounds(ex.memory, fbPtr, fbBytes)) {
        throw new RangeError(`Shader framebuffer allocation failed or out of bounds (ptr=${fbPtr})`);
      }
      $("ide-canvas-wrap").style.display = "block";
      ide.shaderInst = instRef;
      ide.shaderFb = fbPtr;
      ide.shaderT0 = performance.now();
      ide.shaderFrames = 0;
      ide.shaderFpsTimer = performance.now();
      tickIdeShader(performance.now());
      con.textContent =
        `[vync.wasm v1.2.5] Compiled ${bytes.length.toLocaleString()} bytes of ${res.target === "wasm3" ? "WebAssembly 3.0 (-O3)" : "WebAssembly 2.0 (-O2)"} in ${res.compileMs.toFixed(1)} ms.\n` +
        `[LIVE SHADER] Streaming @export fn render_shader(${ide.shaderW}x${ide.shaderH}) directly from fresh WASM linear memory (0 WebGL, ${info.imports.length} host imports)!`;
    } else {
      $("ide-canvas-wrap").style.display = "none";
      const exec = await runIdeModuleInWorker(bytes);
      con.textContent =
        `[vync.wasm v1.2.5] Compiled ${bytes.length.toLocaleString()} B (${res.target === "wasm3" ? "WebAssembly 3.0 -O3" : "WebAssembly 2.0 -O2"}) in ${res.compileMs.toFixed(1)} ms | Executed in ${exec.runMs.toFixed(2)} ms (exit=${exec.rc ?? 0})\n` +
        `----------------------------------------------------------------\n` +
        (exec.outText || "(no stdout output)");
    }
  } catch (err) {
    ide.shaderInst = null;
    ide.shaderFb = 0;
    if (!ide.lastBytes) {
      clearIdeArtifacts("Compiler unavailable — resolve error and retry.");
    }
    const con = $("ide-console");
    con.classList.add("err");
    con.textContent = `Runtime error: ${String(err?.message || err)}`;
  } finally {
    ide.compiling = false;
    runBtn.disabled = false;
    runBtn.textContent = "Compile & Run";
    if (ide.pendingRecompile) {
      ide.pendingRecompile = false;
      queueMicrotask(() => { runIdeCompile(); });
    }
  }
}

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Engine 5: W3C WebAssembly Threads (`SharedArrayBuffer` + `0xFE` Atomics) ---
function initThreadsBanner() {
  const banner = $("mt-status-banner");
  const workerLimit = Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 8));
  $("mt-wcount").max = String(workerLimit);
  $("mt-wcount").value = String(state.mt.workerCount);
  $("mt-wcount-val").textContent = String(state.mt.workerCount);
  $("mt-workers-hud").textContent = String(state.mt.workerCount);

  if (window.crossOriginIsolated && typeof SharedArrayBuffer !== "undefined") {
    banner.className = "coi-notice isolated";
    const msg = makeEl("span");
    msg.appendChild(makeEl("strong", "", "Cross-Origin Isolation active:"));
    msg.appendChild(document.createTextNode(" Real "));
    msg.appendChild(makeEl("code", "", "SharedArrayBuffer"));
    msg.appendChild(document.createTextNode(" shared across up to "));
    msg.appendChild(makeEl("strong", "", `${workerLimit} CPU workers`));
    msg.appendChild(document.createTextNode(" executing "));
    msg.appendChild(makeEl("code", "", "0xFE"));
    msg.appendChild(document.createTextNode(" atomic ops."));
    const tag = makeEl("span", "", "COOP/COEP: ACTIVE");
    tag.style.fontFamily = "var(--mono)";
    banner.replaceChildren(msg, tag);
  } else {
    banner.className = "coi-notice";
    const msg = makeEl("span");
    msg.appendChild(makeEl("strong", "", "SharedArrayBuffer requires Cross-Origin Isolation (HTTPS / COOP+COEP)."));
    msg.appendChild(document.createTextNode(" Run locally via "));
    msg.appendChild(makeEl("code", "", "node docs/wasm-demo/serve.mjs"));
    msg.appendChild(document.createTextNode(" or open on HTTPS with "));
    msg.appendChild(makeEl("code", "", "coi-sw.js"));
    msg.appendChild(document.createTextNode("."));
    const btn = makeEl("button", "ctrl-btn", "Retry COOP");
    btn.addEventListener("click", () => {
      safeStorageRemove(sessionStorage, "vyn_coi_reloaded");
      location.reload();
    });
    banner.replaceChildren(msg, btn);
  }
}

async function ensureThreadsRuntime() {
  const mt = state.mt;
  if (mt.mainApi) return true;
  if (!window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined" || !mt.wasmModule) return false;
  if (!mt.initPromise) {
    mt.initPromise = (async () => {
      const { instantiate } = await import("./dist/vyn_threads.mjs");
      const sharedMem = new WebAssembly.Memory({ initial: 64, maximum: 4096, shared: true });
      const mainApi = await instantiate(mt.wasmModule, { memory: sharedMem });
      const fb = mainApi.alloc(mt.w * mt.h * 4);
      const qptr = mainApi.alloc(64);
      const sptr = mainApi.alloc(128);
      const cptr = mainApi.alloc(64);
      mt.sharedMem = sharedMem;
      mt.mainApi = mainApi;
      mt.fb = fb;
      mt.qptr = qptr;
      mt.sptr = sptr;
      mt.cptr = cptr;
      mt.outBuf = new Uint8ClampedArray(mt.w * mt.h * 4);
      mt.imgData = new ImageData(mt.outBuf, mt.w, mt.h);
      return true;
    })().catch((err) => {
      mt.initPromise = null;
      mt.mainApi = null;
      throw err;
    });
  }
  return mt.initPromise;
}

function ensureWorkerPool(n) {
  const mt = state.mt;
  while (mt.workers.length < n) {
    mt.workers.push(new Worker("./worker_threads.js", { type: "module" }));
  }
  return mt.workers.slice(0, n);
}

function runThreadWorkerTask(w, payload) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      w.removeEventListener("message", onMessage);
      w.removeEventListener("error", onError);
      w.removeEventListener("messageerror", onMessageError);
    };
    const onMessage = (ev) => {
      cleanup();
      const data = ev.data || {};
      if (data.ok) resolve(data);
      else reject(new Error(data.error || "Worker task failed"));
    };
    const onError = (err) => {
      cleanup();
      reject(err instanceof Error ? err : new Error(err?.message || "Worker error"));
    };
    const onMessageError = () => {
      cleanup();
      reject(new Error("Worker message deserialization error"));
    };
    w.addEventListener("message", onMessage);
    w.addEventListener("error", onError);
    w.addEventListener("messageerror", onMessageError);
    w.postMessage(payload);
  });
}

async function renderMandelbrotThreads() {
  const mt = state.mt;
  if (mt.busy) return;
  mt.busy = true;
  const renderBtn = $("mt-render-btn");
  const stressBtn = $("mt-stress-btn");
  renderBtn.disabled = true;
  stressBtn.disabled = true;

  try {
    const ready = await ensureThreadsRuntime();
    if (!ready) return;

    const nWorkers = mt.workerCount;
    const mjsUrl = new URL("./dist/vyn_threads.mjs", import.meta.url).href;
    const pool = ensureWorkerPool(nWorkers);

    mt.mainApi.mt_atomic_store_at(BigInt(mt.qptr), 0n, 0n);
    for (let i = 0; i < 8; i++) mt.mainApi.mt_atomic_store_at(BigInt(mt.sptr), BigInt(i), 0n);

    const t0 = performance.now();
    const workerRes = await Promise.all(
      pool.map((w, wid) =>
        runThreadWorkerTask(w, {
          task: "mandelbrot",
          mjsUrl,
          wasmModule: mt.wasmModule,
          memory: mt.sharedMem,
          fb: mt.fb,
          width: mt.w,
          height: mt.h,
          queuePtr: mt.qptr,
          statsPtr: mt.sptr,
          tileH: 4,
          cx: mt.cx,
          cy: mt.cy,
          scale: mt.scale,
          maxIter: mt.maxIter,
          workerId: wid,
          showWorkers: mt.showWorkers,
        })
      )
    );
    const dt = performance.now() - t0;

    mt.outBuf.set(new Uint8ClampedArray(mt.sharedMem.buffer, mt.fb, mt.w * mt.h * 4));
    $("canvas-threads").getContext("2d").putImageData(mt.imgData, 0, 0);

    if (nWorkers === 1) mt.singleMs = dt;
    const speedupStr = mt.singleMs > 0 && nWorkers > 1 ? `${(mt.singleMs / Math.max(dt, 0.1)).toFixed(2)}x vs 1W` : `${nWorkers}W active`;
    $("mt-time").textContent = dt.toFixed(1);
    $("mt-speedup").textContent = speedupStr;
    $("mt-workers-hud").textContent = String(nWorkers);
    $("mt-coords").textContent = `cx=${mt.cx.toFixed(5)} cy=${mt.cy.toFixed(5)} scale=${mt.scale.toExponential(2)}`;

    const bars = $("mt-worker-bars");
    bars.replaceChildren();
    for (let i = 0; i < nWorkers; i++) {
      const rows = Number(mt.mainApi.mt_atomic_load_at(BigInt(mt.sptr), BigInt(i)));
      const pct = (rows / mt.h) * 100;
      const wMs = workerRes[i] ? workerRes[i].ms.toFixed(1) : "--";
      const row = makeEl("div", "wbar-row");
      const cLbl = makeEl("span", "", `Core #${i}`);
      cLbl.style.color = WORKER_COLORS[i & 7];
      const track = makeEl("div", "bar-track");
      const fill = makeEl("div", "bar-fill");
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.style.background = WORKER_COLORS[i & 7];
      track.appendChild(fill);
      row.append(cLbl, track, makeEl("span", "", `${rows}r (${wMs}ms)`));
      bars.appendChild(row);
    }
  } catch (err) {
    console.error("Mandelbrot worker render failed:", err);
    $("mt-time").textContent = "ERR";
  } finally {
    mt.busy = false;
    renderBtn.disabled = false;
    stressBtn.disabled = false;
  }
}

async function runAtomicStress() {
  const mt = state.mt;
  if (mt.busy) return;
  mt.busy = true;
  const renderBtn = $("mt-render-btn");
  const stressBtn = $("mt-stress-btn");
  renderBtn.disabled = true;
  stressBtn.disabled = true;

  try {
    const ready = await ensureThreadsRuntime();
    if (!ready) {
      $("mt-stress-out").textContent = "Requires Cross-Origin Isolation (SharedArrayBuffer). Serve via node docs/wasm-demo/serve.mjs or HTTPS.";
      return;
    }
    const nWorkers = mt.workerCount;
    const ITERS = 50000;
    const ALLOCS = 400;
    const mjsUrl = new URL("./dist/vyn_threads.mjs", import.meta.url).href;
    const pool = ensureWorkerPool(nWorkers);

    mt.mainApi.mt_atomic_store_at(BigInt(mt.cptr), 0n, 0n);
    const t0 = performance.now();
    await Promise.all(
      pool.map((w, wid) =>
        runThreadWorkerTask(w, {
          task: "stress",
          mjsUrl,
          wasmModule: mt.wasmModule,
          memory: mt.sharedMem,
          counterPtr: mt.cptr,
          iters: ITERS,
          allocCycles: ALLOCS,
          workerId: wid,
        })
      )
    );
    const dt = performance.now() - t0;
    const got = mt.mainApi.mt_atomic_load_at(BigInt(mt.cptr), 0n);
    const want = BigInt(nWorkers * ITERS);
    const ok = got === want;
    const outEl = $("mt-stress-out");
    if (ok) {
      const lead = makeEl("strong", "", `PASS (0 data races in ${dt.toFixed(1)} ms):`);
      lead.style.color = "var(--forest)";
      outEl.replaceChildren(
        lead,
        document.createTextNode(` ${nWorkers} workers \u00d7 ${ITERS.toLocaleString()} `),
        makeEl("code", "", "i64.atomic.rmw.add"),
        document.createTextNode(" = "),
        makeEl("code", "", got.toLocaleString()),
        document.createTextNode(` + ${(nWorkers * ALLOCS).toLocaleString()} concurrent spinlock slab alloc/free cycles.`)
      );
    } else {
      const lead = makeEl("strong", "", "MISMATCH:");
      lead.style.color = "var(--vermilion)";
      outEl.replaceChildren(lead, document.createTextNode(` got ${got}, expected ${want}`));
    }
  } catch (err) {
    console.error("Atomic stress test failed:", err);
    const outEl = $("mt-stress-out");
    const lead = makeEl("strong", "", "ERROR:");
    lead.style.color = "var(--vermilion)";
    outEl.replaceChildren(lead, document.createTextNode(` ${String(err?.message || err)}`));
  } finally {
    mt.busy = false;
    renderBtn.disabled = false;
    stressBtn.disabled = false;
  }
}

// --- Engine 6: Live Binary X-Ray & Source / WIT Viewer ---
async function renderXray(binKey) {
  state.activeBinKey = binKey;
  if (binKey === "vync" && !state.bins.vync) {
    $("xray-total-badge").textContent = "Loading vync.wasm (755 KB)...";
    try {
      const bVync = await fetchBytes("./dist/vync.wasm");
      const modVync = await compileOptional(bVync);
      state.bins.vync = {
        bytes: bVync, mod: modVync,
        wasmUrl: "./dist/vync.wasm", mjsUrl: "./dist/vync.mjs", dtsUrl: "./dist/vync.d.ts", witUrl: "./dist/vync.wit",
      };
      state.xrayCache.vync = inspectWasmBinary(bVync, modVync);
    } catch (err) {
      if (state.activeBinKey !== binKey) return;
      $("xray-total-badge").textContent = `Load error: ${String(err?.message || err)}`;
      $("xray-insn-badge").textContent = "--";
      $("xray-strip").replaceChildren();
      $("xray-sections").replaceChildren();
      $("xray-opcodes").replaceChildren();
      return;
    }
  }
  if (state.activeBinKey !== binKey) return;

  const info = state.xrayCache[binKey];
  const meta = state.bins[binKey];
  if (!info || !meta) return;

  $("xray-total-badge").textContent = `${info.totalBytes.toLocaleString()} B (${fmtBytes(info.totalBytes)}) \u00b7 Valid=${info.valid}`;
  $("xray-insn-badge").textContent = `${info.funcCount} fns \u00b7 ${info.totalInsns.toLocaleString()} insns \u00b7 ${info.relaxedSimdTotal} relaxed \u00b7 ${info.tailCallTotal} TCO`;

  $("dl-wasm").href = meta.wasmUrl;
  $("dl-mjs").href = meta.mjsUrl;
  $("dl-dts").href = meta.dtsUrl;
  if (meta.witUrl) {
    $("dl-wit").href = meta.witUrl;
    $("dl-wit").style.display = "inline-flex";
  } else {
    $("dl-wit").style.display = "none";
  }

  renderSectionStrip($("xray-strip"), info);
  const secList = $("xray-sections");
  secList.replaceChildren();
  for (const s of info.sections) {
    const pct = (s.size / info.totalBytes) * 100;
    const row = makeEl("div", "stat-kv");
    const kSpan = makeEl("span", "k");
    const dot = makeEl("span");
    dot.style.cssText = "display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:7px;";
    dot.style.background = s.color;
    const idTag = makeEl("span", "", `(id ${s.id})`);
    idTag.style.cssText = "color:var(--ink-3);font-family:var(--mono)";
    kSpan.append(dot, document.createTextNode(`${s.name} `), idTag);

    const vSpan = makeEl("span", "v", `${s.size.toLocaleString()} B `);
    const pctSpan = makeEl("span", "", `(${pct.toFixed(1)}%)`);
    pctSpan.style.color = "var(--ink-3)";
    vSpan.appendChild(pctSpan);
    row.append(kSpan, vSpan);
    secList.appendChild(row);
  }
  const impRow = makeEl("div", "stat-kv");
  impRow.append(
    makeEl("span", "k", "Host Imports / Exports"),
    makeEl("span", "v", `${info.imports.length} imports \u00b7 ${info.exports.length} exports`)
  );
  secList.appendChild(impRow);

  renderOpcodeTags($("xray-opcodes"), info);
}

function appendHighlightedVyn(preEl, code) {
  const frag = document.createDocumentFragment();
  const tokRe = /(\/\/[^\n]*|@(?:export|no_alloc|test|verified|gpu|gpu_tile)|\b(?:fn|mut|if|else|while|for|in|return|unsafe|use|and|or|not|break|true|false|as|package|interface|world|export|func)\b|\b(?:i64|i32|f64|f32|u8|s64|bool|str|string|ByteBuf|IntBuf)\b|\b(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)\b)/g;
  let last = 0;
  for (const m of code.matchAll(tokRe)) {
    if (m.index > last) frag.appendChild(document.createTextNode(code.slice(last, m.index)));
    const tok = m[0];
    let cls = "nu";
    if (tok.startsWith("//")) cls = "cm";
    else if (tok.startsWith("@")) cls = "an";
    else if (/^(fn|mut|if|else|while|for|in|return|unsafe|use|and|or|not|break|true|false|as|package|interface|world|export|func)$/.test(tok)) cls = "kw";
    else if (/^(i64|i32|f64|f32|u8|s64|bool|str|string|ByteBuf|IntBuf)$/.test(tok)) cls = "ty";
    frag.appendChild(makeEl("span", cls, tok));
    last = m.index + tok.length;
  }
  if (last < code.length) frag.appendChild(document.createTextNode(code.slice(last)));
  preEl.replaceChildren(frag);
}

async function loadSourceTab(key) {
  const map = {
    studio: "./src/vyn_studio.vyn",
    threads: "./src/vyn_threads.vyn",
    wit: "./dist/vyn_studio.wit",
    dts: "./dist/vyn_studio.d.ts",
    vync_wit: "./dist/vync.wit",
  };
  if (!map[key]) return;
  state.activeSrcKey = key;
  try {
    if (!state.sources[key]) {
      $("xray-source").textContent = `Loading ${map[key]}...`;
      state.sources[key] = await fetchText(map[key]);
    }
    if (state.activeSrcKey !== key) return;
    appendHighlightedVyn($("xray-source"), state.sources[key]);
    $("xray-source").scrollTop = 0;
  } catch (err) {
    if (state.activeSrcKey !== key) return;
    $("xray-source").textContent = `Failed to load ${map[key]}: ${String(err?.message || err)}`;
  }
}

// --- Scroll Visibility & Lazy Chapter Activation (Only visible plates animate!) ---
function syncActiveChapterNav() {
  const sections = document.querySelectorAll(".chapter[data-section]");
  let current = "raymarch";
  for (const s of sections) {
    if (s.getBoundingClientRect().top <= 190) current = s.dataset.section;
  }
  state.activeTab = current;
  document.querySelectorAll(".chap-link").forEach((a) => {
    a.classList.toggle("active", a.dataset.chap === current);
  });
}

function activateChapter(secId) {
  if (secId === "particles" && !state.fl.inited && !state.pt.inited) setPhysicsMode(state.physMode);
  if (secId === "simd" && !state.simdDone) runSimdArena();
  if (secId === "compiler" && !state.ide.ready && !state.ide.compiling) runIdeCompile();
  if (secId === "threads" && !state.mt.mainApi && window.crossOriginIsolated) renderMandelbrotThreads();
  const now = performance.now();
  if (secId === "raymarch") { state.rm.frames = 0; state.rm.fpsTimer = now; state.rm.lastNow = 0; }
  if (secId === "particles") {
    state.fl.frames = 0; state.fl.fpsTimer = now;
    state.pt.frames = 0; state.pt.fpsTimer = now;
  }
  if (secId === "compiler") { state.ide.shaderFrames = 0; state.ide.shaderFpsTimer = now; }
  syncActiveChapterNav();
}

function initScrollObserver() {
  const sections = document.querySelectorAll(".chapter[data-section]");
  let scrollRafPending = false;
  window.addEventListener("scroll", () => {
    if (scrollRafPending) return;
    scrollRafPending = true;
    requestAnimationFrame(() => {
      scrollRafPending = false;
      syncActiveChapterNav();
    });
  }, { passive: true });
  if (!("IntersectionObserver" in window)) {
    state.visible.add("raymarch");
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = e.target.dataset.section;
        if (e.isIntersecting) {
          state.visible.add(id);
          activateChapter(id);
        } else {
          state.visible.delete(id);
        }
      }
      syncActiveChapterNav();
    },
    { threshold: 0.12 }
  );
  sections.forEach((s) => obs.observe(s));
  syncActiveChapterNav();
}

function initUI() {
  if (state.uiInited) return;
  state.uiInited = true;

  // Paper (Light default) <-> Night (Warm Charcoal) Theme Toggle
  const themeBtn = $("theme-toggle");
  const syncThemeLabel = () => {
    const isNight = document.documentElement.getAttribute("data-theme") === "night";
    if (themeBtn) themeBtn.textContent = isNight ? "Paper" : "Night";
  };
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isNight = document.documentElement.getAttribute("data-theme") === "night";
      if (isNight) {
        document.documentElement.removeAttribute("data-theme");
        safeStorageSet(localStorage, "vyn_monograph_theme", "paper");
      } else {
        document.documentElement.setAttribute("data-theme", "night");
        safeStorageSet(localStorage, "vyn_monograph_theme", "night");
      }
      syncThemeLabel();
    });
  }

  document.querySelectorAll(".chap-link").forEach((a) => {
    a.addEventListener("click", () => activateChapter(a.dataset.chap));
  });
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tgt = e.target;
    if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA" || tgt.tagName === "SELECT" || tgt.isContentEditable)) return;
    const ids = ["ch-raymarch", "ch-physics", "ch-benchmarks", "ch-compiler", "ch-threads", "ch-xray"];
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < ids.length) {
      const el = $(ids[idx]);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  });

  // Tab 1: Raymarch & Black Hole Controls
  document.querySelectorAll("[data-rm-preset]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-rm-preset]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      state.rm.preset = Number(b.dataset.rmPreset);
      state.rm.pulse = 0.85;
    });
  });
  document.querySelectorAll("[data-rm-res]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-rm-res]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      const [w, h] = b.dataset.rmRes.split("x").map(Number);
      allocRaymarchFb(w, h);
    });
  });
  $("rm-orbit-btn").addEventListener("click", (e) => {
    state.rm.autoOrbit = !state.rm.autoOrbit;
    e.target.textContent = `Auto-Orbit: ${state.rm.autoOrbit ? "ON" : "OFF"}`;
  });
  $("rm-pulse-btn").addEventListener("click", () => { state.rm.pulse = 1.0; });

  const rmCvs = $("canvas-raymarch");
  rmCvs.addEventListener("pointerdown", (e) => {
    state.rm.dragging = true;
    state.rm.lx = e.clientX;
    state.rm.ly = e.clientY;
    state.rm.pulse = 0.9;
    rmCvs.setPointerCapture(e.pointerId);
  });
  rmCvs.addEventListener("pointermove", (e) => {
    if (!state.rm.dragging) return;
    state.rm.yaw -= (e.clientX - state.rm.lx) * 0.008;
    state.rm.pitch = Math.max(-0.85, Math.min(0.85, state.rm.pitch + (e.clientY - state.rm.ly) * 0.008));
    state.rm.lx = e.clientX;
    state.rm.ly = e.clientY;
  });
  const stopRmDrag = () => { state.rm.dragging = false; };
  rmCvs.addEventListener("pointerup", stopRmDrag);
  rmCvs.addEventListener("pointercancel", stopRmDrag);
  rmCvs.addEventListener("lostpointercapture", stopRmDrag);

  // Tab 2: Unified Physics Lab (Fluid + 65K Galaxy)
  $("phys-mode-fluid").addEventListener("click", () => setPhysicsMode("fluid"));
  $("phys-mode-galaxy").addEventListener("click", () => setPhysicsMode("galaxy"));
  $("fl-jets-btn").addEventListener("click", (e) => {
    state.fl.autoJets = !state.fl.autoJets;
    e.target.textContent = `Harmonic Jets: ${state.fl.autoJets ? "ON" : "OFF"}`;
  });
  $("fl-clear-btn").addEventListener("click", () => {
    ensureFluid();
    state.studioApi.fluid_init(BigInt(state.fl.st), BigInt(state.fl.w), BigInt(state.fl.h));
  });

  const ptCvs = $("canvas-particles");
  function updatePhysCursor(e) {
    const r = ptCvs.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    state.pt.mx = nx * state.pt.w;
    state.pt.my = ny * state.pt.h;
    state.fl.mx = nx * state.fl.w;
    state.fl.my = ny * state.fl.h;
    state.fl.active = true;
  }
  const releasePointerStates = () => {
    state.rm.dragging = false;
    state.pt.repel = false;
    state.fl.down = false;
    state.fl.active = false;
  };
  ptCvs.addEventListener("pointermove", updatePhysCursor);
  ptCvs.addEventListener("pointerleave", () => { state.fl.active = false; });
  ptCvs.addEventListener("pointercancel", releasePointerStates);
  ptCvs.addEventListener("pointerdown", (e) => {
    updatePhysCursor(e);
    state.pt.repel = true;
    state.fl.down = true;
  });
  window.addEventListener("pointerup", () => {
    state.pt.repel = false;
    state.fl.down = false;
  });
  window.addEventListener("pointercancel", releasePointerStates);
  window.addEventListener("blur", releasePointerStates);
  $("pt-slider").addEventListener("input", (e) => {
    state.pt.n = Number(e.target.value);
    $("pt-slider-val").textContent = state.pt.n.toLocaleString();
    if (state.physMode === "galaxy") $("pt-count-hud").textContent = state.pt.n.toLocaleString();
  });
  $("pt-reset-btn").addEventListener("click", () => {
    ensureParticles();
    const pt = state.pt;
    state.studioApi.particles_init(BigInt(pt.px), BigInt(pt.py), BigInt(pt.vx), BigInt(pt.vy), BigInt(pt.maxN), BigInt(pt.w), BigInt(pt.h));
  });
  $("pt-burst-btn").addEventListener("click", () => {
    state.pt.repel = true;
    setTimeout(() => { state.pt.repel = false; }, 220);
  });

  // Tab 3: Wasm 3.0 Arena
  $("simd-run-btn").addEventListener("click", runSimdArena);

  // Tab 4: Live In-Browser Compiler (`vync.wasm`)
  const ed = $("ide-editor");
  ed.value = IDE_PRESETS.shader;
  ed.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runIdeCompile();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const s = ed.selectionStart;
      ed.value = ed.value.slice(0, s) + "    " + ed.value.slice(ed.selectionEnd);
      ed.selectionStart = ed.selectionEnd = s + 4;
    }
  });
  document.querySelectorAll("#ide-presets [data-preset]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#ide-presets [data-preset]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      state.ide.preset = b.dataset.preset;
      ed.value = IDE_PRESETS[state.ide.preset];
      ed.scrollTop = 0;
      runIdeCompile();
    });
  });
  document.querySelectorAll("[data-ide-target]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-ide-target]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      state.ide.target = b.dataset.ideTarget;
      runIdeCompile();
    });
  });
  document.querySelectorAll("#ide-out-tabs [data-ide-out]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#ide-out-tabs [data-ide-out]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      const outId = b.dataset.ideOut;
      document.querySelectorAll(".ide-out-pane").forEach((p) => p.classList.toggle("active", p.id === `ide-pane-${outId}`));
    });
  });
  $("ide-run-btn").addEventListener("click", runIdeCompile);
  $("ide-dl-wasm").addEventListener("click", () => {
    if (state.ide.lastBytes) triggerDownload(`vyn_${state.ide.preset}_${state.ide.target}.wasm`, state.ide.lastBytes, "application/wasm");
  });
  $("ide-dl-wit").addEventListener("click", () => {
    if (state.ide.lastWit) triggerDownload(`vyn_${state.ide.preset}.wit`, state.ide.lastWit, "text/plain");
  });

  // Tab 5: W3C Threads
  $("mt-wcount").addEventListener("input", (e) => {
    state.mt.workerCount = Number(e.target.value);
    $("mt-wcount-val").textContent = String(state.mt.workerCount);
    $("mt-workers-hud").textContent = String(state.mt.workerCount);
  });
  $("mt-render-btn").addEventListener("click", renderMandelbrotThreads);
  $("mt-overlay-btn").addEventListener("click", (e) => {
    state.mt.showWorkers = !state.mt.showWorkers;
    e.target.textContent = `Core Bands: ${state.mt.showWorkers ? "ON" : "OFF"}`;
    renderMandelbrotThreads();
  });
  document.querySelectorAll("[data-mt-spot]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-mt-spot]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      const sp = MANDEL_SPOTS[Number(b.dataset.mtSpot)];
      state.mt.cx = sp.cx; state.mt.cy = sp.cy; state.mt.scale = sp.scale; state.mt.maxIter = sp.iter;
      state.mt.singleMs = 0;
      renderMandelbrotThreads();
    });
  });
  $("canvas-threads").addEventListener("click", (e) => {
    const r = e.target.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    document.querySelectorAll("[data-mt-spot]").forEach((x) => x.classList.remove("selected"));
    const fx = ((e.clientX - r.left) / r.width) * state.mt.w;
    const fy = ((e.clientY - r.top) / r.height) * state.mt.h;
    const step = state.mt.scale / state.mt.h;
    state.mt.cx += (fx - state.mt.w * 0.5) * step;
    state.mt.cy += (fy - state.mt.h * 0.5) * step;
    state.mt.scale *= 0.4;
    state.mt.maxIter = Math.min(800, state.mt.maxIter + 40);
    renderMandelbrotThreads();
  });
  $("mt-stress-btn").addEventListener("click", runAtomicStress);

  // Tab 6: Binary X-Ray & Source
  document.querySelectorAll("#xray-bin-picker [data-bin]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#xray-bin-picker [data-bin]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      renderXray(b.dataset.bin);
    });
  });
  document.querySelectorAll("[data-src]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-src]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      loadSourceTab(b.dataset.src);
    });
  });
}

boot().catch((err) => {
  console.error("Vyn Studio boot error:", err);
  initUI();
  $("hdr-size").textContent = "BOOT ERR";
});
