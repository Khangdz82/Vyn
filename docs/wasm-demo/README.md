# Vyn v1.2.6 — WebAssembly 3.0 Studio

Zero-LLVM, zero-Emscripten, zero-Binaryen interactive showcase compiled 100% directly from pure Vyn (`.vyn`) to W3C WebAssembly 3.0.

## Highlights
- **Relativistic Black Hole & 3D SDF Raymarcher (`21,963 B` / `21.4 KB`, `0 imports`, `0 WebGL`)**: Real-time Schwarzschild null-geodesic gravitational lensing (`Gargantua Black Hole` with Doppler-beamed accretion plasma & Einstein rings) + 3 SDF presets (Liquid Chrome Metaballs, Cyber Torus Reactor, Infinite Crystal Vault), rendered zero-copy from WASM linear memory.
- **Interactive Physics Lab (Navier-Stokes Neon Ink Fluid + 65,536-Particle Galaxy)**: Incompressible 2D Navier-Stokes solver (`200×112` grid with vorticity confinement, 10-pass Gauss-Seidel pressure projection & semi-Lagrangian bilinear advection) + 65K SoA particle galaxy with 64-bit SWAR trail fade (`2 px / i64 op`), both inside the same `21.4 KB` binary.
- **Live WebAssembly 3.0 Arena (`0xFD` Relaxed SIMD + `0x12` Tail Calls)**: Live hardware feature probe (`detectWasmFeatures()`), **1,000,000-deep Tail-Call Showdown** (`0x12 return_call` O(1) stack vs live caught JS `RangeError` stack overflow), and 7 CPU benchmark races leading with `i32x4.relaxed_dot_i8x16_i7x16_add_s` (`11–13×` speedup) and `f64x2.relaxed_madd` GEMM (`3×+` speedup).
- **Self-Hosted In-Browser Compiler (`vync.wasm` v1.2.6, `1,006 KB` / `1,030,353 B`)**: Edit pure Vyn code inside the browser and compile live in milliseconds to WebAssembly 3.0 (`-O3` Relaxed SIMD + Tail Calls), WebAssembly 2.0 (`-O2`), W3C Component Model `.wit`, and WebGPU `.wgsl` — including live 60 FPS procedural shader execution, formal SMT `@verified` checks, and 1-click `.wasm`/`.wit` downloads.
- **W3C WebAssembly Threads (`2,679 B` / `2.62 KB`, `0xFE` Atomics + `SharedArrayBuffer`)**: Multi-core lock-free work-stealing Mandelbrot renderer + atomic contention & spinlock slab stress test (enabled on GitHub Pages automatically via `coi-sw.js`).
- **Live W3C Binary X-Ray & WIT Contract Viewer**: Decodes all 5 loaded `.wasm` binaries live (`vyn_studio.wasm`, `-Os`, `scalar`, `vyn_threads.wasm`, `vync.wasm`) with color-coded Relaxed SIMD, Tail Call, Atomic, and SIMD128 tags plus `.wit` / `.d.ts` inspection.

## Local Preview (with COOP/COEP for Real Multi-Core `SharedArrayBuffer`)
```powershell
node docs/wasm-demo/serve.mjs
# Open http://127.0.0.1:4173/
```

## Rebuild All Artifacts Directly with Vyn
```powershell
powershell -ExecutionPolicy Bypass -File docs/wasm-demo/build.ps1
```

## Deploy to GitHub Pages
1. Push changes under `docs/wasm-demo/` to `master` (automatically built & staged without `serve.mjs`/`build.ps1` via `.github/workflows/deploy-wasm-demo.yml`).
2. In GitHub repo **Settings -> Pages -> Build and deployment -> Source**, select **GitHub Actions**.
3. Live URL: `https://khangdz82.github.io/Vyn/`
