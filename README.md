# Vyn Programming Language (`.vyn`) — v1.2.6

**Self-hosted multi-OS native systems, WebAssembly 3.0 (`Relaxed SIMD` + `Tail Calls` + `WIT` + `vync.wasm`), Zero-HTML Native GPU UI (`std::gpui`) & Lumina v7 Desktop UI, Omni-Debugger (DWARF5/PDB + Time-Travel + Whyline + DAP/MCP), MIR-Primary Backend, Rust+Vyn Fusion Core + Vyn Fortress (`E0830–E0837`, `@zeroize`), Strict Borrow Checker V3 (`E0201–E0216`), GPU (`SPIR-V` / `PTX` / `Metal` / `WGSL`), and scientific/AI programming language — direct machine-code emission, Perceus deterministic memory management (0-GC), compile-time capability sandboxing (`E0504`), in-process `W^X` JIT, semantic `vync lsp`, and 22-tool `vync mcp`.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release: v1.2.6](https://img.shields.io/badge/Release-v1.2.6-blue.svg)](https://github.com/Khangdz82/Vyn/releases/tag/v1.2.6)
[![CI Protect](https://github.com/Khangdz82/Vyn/actions/workflows/ci-protect.yml/badge.svg)](https://github.com/Khangdz82/Vyn/actions/workflows/ci-protect.yml)
[![WASM Studio](https://img.shields.io/badge/Demo-WebAssembly_3.0_Studio-orange.svg)](https://khangdz82.github.io/Vyn/)
[![Compiler: Self-Hosted Vyn](https://img.shields.io/badge/compiler-100%25%20self--hosted%20Vyn%20(94%20files)-blueviolet.svg)](compiler/README.md)
[![Stdlib: 308 Modules](https://img.shields.io/badge/stdlib-308%20pure--Vyn%20modules-brightgreen.svg)](std/README.md)
[![Targets: 14 Backends](https://img.shields.io/badge/targets-14%20native%20%2B%20WASM3%20%2B%20GPU-orange.svg)](#cross-compilation-targets)

**Vyn** compiles `.vyn` source files (with transitional `.ax` fallback) and `.h` C headers directly in memory into standalone executables, shared libraries (`--shared` / `--py-ext`), relocatable objects (`--emit-obj` COFF/ELF64), WebAssembly 3.0 modules (`0xFD` SIMD128 & Relaxed SIMD, `0x12`/`0x13` Tail Calls, `0xFE` Atomics, W3C Component Model `--emit-wit`), and GPU compute kernels (`SPIR-V` / `PTX` / `Metal` / `WGSL`) across **14 direct backends** — with **zero** dependency on LLVM, Clang, GCC, MSVC, `link.exe`, `lld`, Emscripten, Binaryen, or external SDKs.

---

## Core Architecture

- **100% Self-Hosted Compiler ([`compiler/`](compiler/README.md)):** `94` pure-Vyn files (`156,409` LOC, every file `<= 4.6k` LOC) organized into **10 layered subsystems** (`frontend`, `sema`, `middle`, `codegen`, `backend`, `linker`, `jit`, `debug`, `security`, `tooling`) featuring **MIR-Primary Dual-Bank x86-64 & ARM64 Codegen** (`-O2`/`-O3`/`-Os`) with E-Graph + Linear-Scan RegAlloc v2 + MIR Fusion Optimizer + SHA-256 authenticated incremental `.vyncache` + Miri-Lite UB verifier (`vync miri`), **Rust+Vyn Fusion Core** (traits/supertraits, capturing closures, compact niche enums, RAII `Drop` glue, `Send`/`Sync`, SemVer 2.0 `vync lock`), **Vyn Omni-Debugger** (`vync debug`, `vync dap`, `tools/vyndbg.vyn`, DWARF5/PDB, Win64/Linux native debug, DR0 hardware watchpoints, Time-Travel `.vyntrace`, Whyline causality & 4 MCP debug tools), and **3-stage deterministic self-hosting** (`-Os` & `-O2` in `1.54–2.12s`).
- **Strict Memory Safety & Vyn Fortress Security (0-GC):** **Hyper-Polonius + SMT Deep-View Borrow Checker V3** (`E0201`–`E0216`: NLL slices/views, relational & modular-congruence disjointness, partial/nested field moves, 104+-field struct safety, static bounds `E0216`, leak & data-race detection), **Vyn Fortress (`--fortress`, `E0830`–`E0837`)** (compile-time `@constant_time`, secret exfiltration prevention, `@forbid_unsafe` transitive graph check, `@must_use`, narrowing-cast/credential guards, hardware `@zeroize` stack/param scrubbing), enforced `unsafe { ... }` boundaries (`E0503`), static taint flow (`tainted[str]`, `E0502`), `@no_alloc` verification (`E0601`), Linux zero-libc `openat2` + Landlock ABI v1–v3 (`std/cap.vyn`, `std/sandbox.vyn`), Static-PIE ELF64 + Intel CET + ARM64 `BTI`/`PAC` + native Mach-O `LC_CODE_SIGNATURE`, `--shield` Zero-on-Free + Safe-Linking, and Ed25519 SLSA-4 attestation (`E0726`–`E0727`).
- **Compile-Time Package Capability Sandbox (`E0504`):** Dependencies declared in `vyn.toml` receive zero ambient OS/FS/Net/`unsafe` capabilities unless explicitly granted.
- **Batteries-Included Pure-Vyn Standard Library ([`std/`](std/README.md)):** `308` modules (`248` core `std/*.vyn` + `60` `std/py/*.vyn`, `210,800+` LOC) covering **Zero-HTML Native GPU Desktop UI (`std::gpui*`, Hardening v2)** (Direct3D 11 / Metal / Vulkan, DirectWrite subpixel + color emoji, 1M-row SumTree editor + IME, 120Hz AI Markdown streaming, CSS/3D HLSL/MSL/GLSL FX, GPUI-lite reactive elements) & **Lumina v5–v7 Desktop UI** (Direct2D 1.1, 12 WCAG-AA themes, 155+ Lucide SVG icons, 7-viewport × 24-detector UI Doctor), `std::fortress`, `std::safe_sync`, `std::omni_debug`, TCP/UDP/TLS 1.2–1.3/HTTP/WebSockets/gRPC, PostgreSQL/MySQL/SQLite/Redis/ACID KV, AEAD/Ed25519/PQC/Argon2id/TOTP/DPAPI, linear algebra/ML/DataFrames, Wave-3 Python parity (ORM, AWS SigV4, httpx, soup/lxml, Rich/Typer CLI, FastMCP), and 16-arg Win64/SysV C-ABI FFI.
- **WebAssembly 3.0, GPU, Autodiff, COM & W^X JIT:** Direct `--target wasm32` / `wasm32-web` emission (`--wasm-3`, `--wasm-threads`, `--emit-js`, `--emit-wit`) plus self-hosted in-browser `vync.wasm` ([Live Studio](https://khangdz82.github.io/Vyn/)), `@repr(std430)` CPU-GPU layout validation + `spirv-val --target-env vulkan1.3` CI gate, forward-mode `dual_f32` autodiff, Perceus-managed `@com_interface`, `@frame_pure` + BLAKE2b frame caching, in-process W^X JIT (`bin/vync_jit.dll`), and byte-span `vync hot-compile`.

---

## Verified Engineering Status (`v1.2.6`)

Every verification gate below is directly reproducible from this repository (verified live on `v1.2.6`, Intel Core i5-10400F, Windows 10 x64):

| Verification Gate | Command | Verified Result |
| :--- | :--- | :--- |
| **3-Stage Deterministic Bootstrap** | `vync build compiler/main.vyn -Os` & `-O2` (Stage 1 -> 2 -> 3) | **PASS** — `SHA256(S2) == SHA256(S3)` on `-Os` (`2.12s`, `2.71 MiB`) & `-O2` (`1.54s`, `3.63 MiB`) + cross `linux-x64`, `macos-arm64`, `vync_jit.dll` |
| **Full Native Regression Gate** | `vync run tools/verify_gate.vyn` | **PASS** — **`242 / 242` pass** + **`293 / 293` fail_compile** = **`535 / 535`** (`0` unexpected failures) |
| **Win64 PE32+ SEH Unwind Audit** | `vync run tools/verify_gate.vyn -- --audit-seh=bin/vync.exe --strict-seh` | **PASS** — `0` under-described prologues (`S1`) across `2,502` `RUNTIME_FUNCTION`s |
| **Deep Red-Team, Trap & Diff Audit** | `vync run tests/audit/deep_security_diff_trap_runner.vyn` | **PASS** — `opt_diff_fails=0 \| trap_fails=0 \| compiler_crashes=0 (20/20) \| active_vuln_findings=0 (9/9)` |
| **Vyn Fortress & Miri-Lite Gates** | `vync check --fortress` & `vync miri` | **PASS** — `E0830–E0837` + `@zeroize` clean, `0` UB (`47` MIR blocks), `-O3 --shield` clean |
| **Optimization & Fuzz Gates** | `tools/alive_check.vyn`, `tools/vynsmith_fuzz.vyn` | **PASS** (`Alive2-lite` 6-config bit-exact + `VynSmith` `20/20 × 6` differential) |
| **WebAssembly 3.0 & Studio Gate** | `node tests/wasm/run_all_wasm_tests.mjs` & `docs/wasm-demo/dist/` | **PASS** — **`208 / 208`** WASM suites (`vync_wasm_version = 10206`, WIT `@1.2.6`) |
| **Hygiene, Zero-Legacy & Audit** | `check_repo_hygiene.py`, `migrate_to_vyn.py --verify`, `vync audit` | **PASS** — `0` errors across `1,152` files, `0` legacy `.ax` files, `0` compiler audit errors |

---

## Reproducible Benchmarks

Full protocol, raw JSON statistics (`median`, `min`, `p95`, `stdev`), and **explicit algorithmic/codegen transparency disclosures** are documented in [`benchmarks/README.md`](benchmarks/README.md) and [`benchmarks/BENCHMARK_REPORT.md`](benchmarks/BENCHMARK_REPORT.md).

### 1. Safe-vs-Safe 9-Language Suite (`benchmarks/fair_suite/`, `n = 7` Median)

Zero `unsafe` blocks in Vyn, Rust, Go, C#, and Java; bit-identical checksums verified across all 10 targets on Intel Core i5-10400F (Windows 10 x64, live `v1.2.5`).  
Reproduce: `python benchmarks/fair_suite/run_fair_benchmarks.py --trials 7 --include-python`

| Language / Toolchain | Cold Build | Binary Size | `sieve2m` | `splitmix20m` | `bytesum64m` | `sort200k`¹ | `matmul192` | `fib35`² | GeoMean vs Rust (`5*` / all-6) | GeoMean vs C++ (`5*` / all-6) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Vyn v1.2.5 (`-O3`)** | **`15.6 ms`** | **`22.0 KB`** | **`1.20 ms`** | **`10.89 ms`** | **`4.16 ms`** | **`1.62 ms`** | **`0.23 ms`** | **`2.66 ms`** | **`2.46x` / `3.03x`** | **`4.68x` / `5.58x`** |
| **Vyn v1.2.5 (`-Os --strip`)** | **`14.3 ms`** | **`11.5 KB`** | `4.55 ms` | `20.39 ms` | **`4.20 ms`** | **`1.63 ms`** | `1.91 ms` | **`2.56 ms`** | **`1.08x` / `1.54x`** | **`2.06x` / `2.84x`** |
| **Rust 1.100 (`-O3 native`)** | `488.4 ms` | `165.5 KB` | `4.10 ms` | `11.89 ms` | `6.62 ms` | `2.99 ms` | `1.88 ms` | `23.05 ms` | `1.00x` / `1.00x` | `1.91x` / `1.84x` |
| **C++20 (`MSVC /O2 AVX2`)** | `2,023.1 ms` | `156.0 KB` | `3.99 ms` | `17.64 ms` | `12.69 ms` | `12.59 ms` | `4.05 ms` | `35.65 ms` | `0.52x` / `0.54x` | `1.00x` / `1.00x` |
| **Go 1.26.4** | `438.5 ms` | `1,659.0 KB` | `7.00 ms` | `42.00 ms` | `38.57 ms` | `13.03 ms` | `5.53 ms` | `43.06 ms` | `0.29x` / `0.33x` | `0.56x` / `0.60x` |
| **C# (.NET 10)** | `1,865.8 ms` | `7.0 KB†` | `19.66 ms` | `52.31 ms` | `34.51 ms` | `47.97 ms` | `13.28 ms` | `56.54 ms` | `0.15x` / `0.18x` | `0.29x` / `0.33x` |
| **Java 21 (HotSpot C2)** | `912.8 ms` | `2.8 KB†` | `21.93 ms` | `23.95 ms` | `25.32 ms` | `64.76 ms` | `14.59 ms` | `36.23 ms` | `0.17x` / `0.21x` | `0.32x` / `0.39x` |
| **Node.js v24 (V8)** | — | — | `12.97 ms` | `296.33 ms` | `73.19 ms` | `12.27 ms` | `19.93 ms` | `105.31 ms` | `0.12x` / `0.13x` | `0.23x` / `0.25x` |
| **Bun 1.4.3 (JSC)** | — | — | `11.55 ms` | `9,191.24 ms` | `84.59 ms` | `1.45 ms` | `18.28 ms` | `71.81 ms` | `0.09x` / `0.12x` | `0.18x` / `0.21x` |
| **Python 3.11** *(1 trial)* | — | — | `15.51 ms` | `23,406.78 ms` | `1,091.46 ms` | `31.79 ms` | `691.67 ms` | `1,755.59 ms` | `0.01x` / `0.01x` | `0.02x` / `0.02x` |

**Additional `v1.2.5` Suites ([`benchmarks/BENCHMARK_REPORT.md`](benchmarks/BENCHMARK_REPORT.md)):**
- **Algorithmic Stress (`benchmarks/suite_hard/`, 7 languages, `n = 5` median):** Vyn `-O3` (`19.0 KB`, `5 ms` build) **sweeps 6/6 vs Rust (`-O3 native`, `2.76x` GeoMean)** and leads C (`MSVC /O2 AVX2`, **`2.88x`** GeoMean: `nbody` `1.91 ms`, `matmul64` `0.28 ms`, `arx` `6.03 ms` exact tie, `dijkstra` `0.92 ms`, `knapsack` `0.51 ms`, `hashmap` `3.74 ms`).
- **Production 30-Workload Suite (`benchmarks/suite_30/`, vs C `MSVC /O2 AVX2`):** Vyn `-O3` (`826,880 B`; `-Os --strip` `660,480 B`, `-76.59%` vs original) sweeps **`30/30`** (**`9.67x`** GeoMean, **`71.37 ms`** vs **`1,387.25 ms`** = **`19.44x`** aggregate speedup, **`2.67x`** faster compile at `256.7 ms` vs `686.1 ms`, `30/30` bit-exact checksums, `leaks: 0`; Wave 11 A/B cuts `suite_30` a further `-3.29%` to `68.71 ms`).

**Methodology Notes (Full details in [`benchmarks/README.md`](benchmarks/README.md)):**
- `5*` is the primary **non-recursive** Geometric Mean across `sieve2m`, `splitmix20m`, `bytesum64m`, `sort200k`, and `matmul192`.
- `†` C# `.dll` and Java `.class` require the `.NET` / `JVM` runtime (~70–200 MB); Vyn, Rust, C++20, and Go outputs are standalone native executables.
- ¹ `sort200k` compares each language's standard-library integer sort (`std::algo::sort_i64` $O(N)$ LSD radix sort in Vyn vs $O(N \log N)$ comparison sorts in Rust/C++/Go).
- ² `fib35` triggers `vync`'s binary-recursion shrink-wrap + small-`n` unrolling (`n <= 7`) + tail-accumulator pass (`try_emit_fast_rec_fn_ax`), which Rust/MSVC do not apply; use `5*` when comparing general non-recursive codegen.
- At `-O3`, `vync` also applies polyhedral `24 KB` L1D cache-strip tiling (`sieve2m`), 32B-aligned zero-copy AVX2 SplitMix64 lane aliasing (`splitmix20m`), and L1D-packed `4×12` FMA3 / `4×16` `VPMADDWD` AVX2 GEMM synthesis (`matmul192`).

### 2. PY50 Scientific & Python-Ecosystem Parity Suite (`benchmarks/py50_bench/`)

Live-measured on `v1.2.5` (`186,368 B` standalone `-O3` binary built in `123.2 ms`) against Python `3.11.0` (`NumPy 1.23.5`, `SciPy 1.15.3`, `scikit-learn 1.7.2`, `PyTorch 2.14.1+cpu`, `NetworkX 3.6.1`, `msgpack 1.2.3`, `Jinja2 3.1.6`).  
**Summary:** **`16 / 16` SWEEP** — **`23.50x` Geometric Mean** | **`27.15x` Median Speedup** | **`3,221.7x` Peak Speedup** across 16 workloads (Wave 11 A/B cuts total Vyn runtime a further **`-3.85%`**, `58.94 -> 56.67 ms`, led by `03_math_fsum -17.5%`, `08_scipy_special -15.4%`, `10_xgboost -15.4%`); beats **all 10 of 10** compiled C/C++/Cython/oneDNN extensions, including `torch.nn.functional.conv2d` (`2.09 ms` vs multi-threaded Intel oneDNN C++ JIT `2.69 ms` = **`1.3x`**, `EXACT` parity).  
Full 16-row table & reproduction: [`docs/specs/PY50_BENCHMARK_REPORT.md`](docs/specs/PY50_BENCHMARK_REPORT.md) (`python benchmarks/py50_bench/run_py50_benchmarks.py`).

---

## Language Overview

Vyn supports both **Flow Syntax** (`data`, `var`, `when`, `guard`, `=>`, `do ... end`, backtick templates) and **Classic Syntax** (`struct`, `mut`, `let`, `match`, `{ ... }`, `f"..."`, `use std::mod`):

```vyn
use std.{str, prelude}

const MAX_SCORE = 100
enum Priority { Low, Medium, High, Critical }
data Task(title: str, priority: Priority, minutes: int)

/// Algebraic Data Type + Exhaustive `match` + LIFO `defer` + Perceus 0-GC
pub enum Shape {
    Point,
    Circle(r: f64),
    Rect(w: f64, h: f64),
}

// Grouped parameter types + `=>` arrow expression + inferred static return type
fn clamp_min(x, lo, hi: int) => when {
    x < lo => lo
    x > hi => hi
    else   => x
}

// Flat `guard` clauses + zero-cost register error union (`T ! E`)
fn average(total, count: int) -> int ! int do
    guard count > 0 else return err(400)
    return ok(total / count)
end

// Zero-boilerplate top-level execution
show "=== Vyn ==="
times := [45, 30, 25]                  // Owned list literal (Perceus auto-freed, 0-GC)
var total = 0                          // Explicit mutability (`:=` immutable, `var` mutable)
for i in 0..len(times) => total += times[i]
avg := average(total, len(times)) or 0 // Explicit error fallback without exceptions
if 0 < avg <= 60 => show `Total={total}m | Avg={avg}m`
```

---

## Capability-Sandboxed Dependencies (`E0504`)

Dependencies declared in `vyn.toml` cannot access the filesystem, network, processes, or `unsafe` APIs unless explicitly granted:

```toml
[dependencies]
pure_math  = { path = "packages/pure_math",  caps = [] }      # Pure computation only
trusted_io = { path = "packages/trusted_io", caps = ["fs"] }  # Explicitly granted filesystem access
```

Verbatim compiler output from `./bin/vync.exe check examples/systems/capability_sandbox_demo/blocked_supply_chain.vyn`:

```text
[SAFETY ERROR E0504] error[E0504]: Security/purity violation: ungranted package capability (`vyn.toml`) or non-deterministic I/O inside `@frame_pure`
  --> evil_dep/steal.vyn:4:10
   |
 4 |     b := fs_read_file("vyn.toml") or buf_new(0)
   |          ^~~~~~~~~~~~
   |
   = help: Grant explicit capability in `vyn.toml` (e.g. `caps = ["fs"]`), or remove wall-clock/RNG/net/unsafe/external-FS calls from `@frame_pure`.
Compilation aborted for `examples/systems/capability_sandbox_demo/blocked_supply_chain.vyn`
```

---

## Quickstart & Toolchain CLI

```powershell
# Run examples directly in memory (zero temporary build files left behind)
.\bin\vync.exe run examples/hello.vyn
.\bin\vync.exe run examples/basics/flow_syntax_showcase.vyn

# Sub-millisecond static verification (types, Perceus 0-GC, taint, unsafe, capabilities)
.\bin\vync.exe check --json examples/basics/flow_syntax_showcase.vyn

# Built-in @test runner
.\bin\vync.exe test tests/pass/core_flow_syntax.vyn

# Hardened production build (-O3, overflow/integrity --shield, debug info, symbol map)
.\bin\vync.exe build examples/basics/flow_syntax_showcase.vyn -O3 --shield -g --emit-map -o app.exe

# Native Python C-extension (.pyd / .so)
.\bin\vync.exe build examples/integrations/python_bridge/fast_kernel.vyn --py-ext -O3
```

| Command | Description |
| :--- | :--- |
| `vync init [name]` / `vync add` / `vync remove` / `vync audit` | Capability-sandboxed project scaffolding (`vyn.toml` + `main.vyn` + `vyn.lock`) & supply-chain audit (`E0504`) |
| `vync check <file.vyn> [--json]` | Static verification (types, Perceus 0-GC, `match` exhaustiveness, taint, `unsafe`, caps) |
| `vync run <file.vyn> [-- args...]` | Compile and execute directly (auto-cleans temp executable) |
| `vync test <file.vyn> [-O0\|-O3]` | Discover and execute all `@test` functions |
| `vync build <file.vyn> [flags] -o <out>` | Build standalone native, shared, WASM, or GPU outputs (`-O0\|-O2\|-O3\|-Os`, `--target`, `--shield`, `-g`) |
| `vync hot-compile` / `vync fmt` / `vync doc` | AST byte-span hot-patching, formatter, and Markdown API doc generator |
| `vync lsp` / `vync repl` / `vync mcp` | Semantic JSON-RPC 2.0 LSP, interactive REPL, and 18-tool AI MCP server ([`vyn_mcp.json`](vyn_mcp.json)) |

**Editor Integrations:** [`editors/vscode-vyn/`](editors/vscode-vyn/) (VS Code / Cursor / Antigravity) · [`editors/tree-sitter-vyn/`](editors/tree-sitter-vyn/) (Neovim / Zed / Helix).

---

## Cross-Compilation Targets

Verify locally with `vync targets` (**14** built-in direct backends, zero external cross-toolchains):

| Support Tier | Target (`--target`) | Output Format | Notes |
| :--- | :--- | :--- | :--- |
| **Tier 1 (CI-Verified)** | `win-x64` *(default)* | Win64 `PE32+` (`.exe`, `--shared` `.dll`/`.pyd`) | Multi-DLL `.idata`/`.edata`, `.pdata` SEH (`0` S1), `W^X`, IOCP, AVX2/AVX-512 |
| **Tier 1 (CI-Verified)** | `linux-x64` | Linux x86_64 `ELF64` | Direct `SYSCALL` zero-CRT runtime, `.eh_frame`, `W^X`, SSE2/AVX2/AVX-512 |
| **Tier 1 (CI-Verified)** | `macos-arm64` | Apple Silicon `Mach-O 64` | 16 KB page-aligned `LC_MAIN`, native `LC_CODE_SIGNATURE`, ARM64 `NEON`, DCE |
| **Tier 1 (CI-Verified)** | `wasm32` | W3C WebAssembly 3.0 (`.wasm`) | `wasi_snapshot_preview1`, `0xFD` SIMD128/Relaxed SIMD, `0x12`/`0x13` Tail Calls, bulk-memory |
| **Tier 1 (CI-Verified)** | `wasm32-web` | W3C WebAssembly 3.0 + JS/TS/WIT (`--emit-js --emit-wit`) | Zero-WASI browser/edge modules + `--wasm-3` + `--wasm-threads` (`0xFE` Atomics) |
| **Tier 1 (CI-Verified)** | `spirv` | Khronos Binary `SPIR-V 1.3` (`.spv`) | Bindless Vulkan 1.3, `@repr(std430)`, `dual_f32`; validated by `spirv-val` in CI |
| **Tier 2 (Cross-Compiled)** | `linux-arm64` | Linux AArch64 `ELF64` | Native ARM64 machine code + 128-bit `NEON` |
| **Tier 2 (Cross-Compiled)** | `macos-x64` | Intel macOS `Mach-O 64` | Direct Darwin BSD `SYSCALL` |
| **Tier 2 (GPU)** | `ptx` | NVIDIA CUDA `PTX 8.0` (`sm_80`) | Direct PTX emission without `nvcc` |
| **Tier 2 (GPU)** | `metal` | Apple Metal Shading Language 3.1 (`.metal`) | Direct MSL compute shader emission |
| **Tier 2 (GPU)** | `wgsl` | W3C WebGPU Compute Shader (`.wgsl`) | Direct WGSL emission (also available in-browser via `vync.wasm`) |
| **Bare-Metal / Embedded** | `unikernel-x64` | Multiboot2 `ELF` | QEMU `-kernel` / GRUB2, COM1 UART |
| **Bare-Metal / Embedded** | `freestanding-x64` | Zero-OS `ELF64` | Direct `port_in`/`port_out` + MMIO |
| **Bare-Metal / Embedded** | `freestanding-riscv64` | `RV64GC` `ELF64` | Bare-metal & Linux RISC-V 64-bit |

---

## Installation & Packaging

Installers verify SHA-256 checksums against `SHA256SUMS.txt` on release downloads and install all `308` standard library modules (`std/*.vyn` and `std/py/*.vyn`):

```bash
# Linux / macOS (release download or local checkout)
curl -fsSL https://raw.githubusercontent.com/Khangdz82/Vyn/master/install.sh -o install.sh && sh install.sh
```

```powershell
# Windows x64 (release download or local checkout)
Invoke-WebRequest -Uri https://raw.githubusercontent.com/Khangdz82/Vyn/master/install.ps1 -OutFile install.ps1; .\install.ps1
```

Additional packaging manifests: [Dockerfile](packaging/Dockerfile) · [Homebrew](packaging/homebrew/vyn.rb) · [Scoop](packaging/scoop/vyn.json) · [Nix Flakes](flake.nix).

---

## Repository Layout

```text
.
├── compiler/       # Self-hosted compiler in 9 layered subsystems (76 .vyn files, 126,488 LOC, <= 4.6k LOC/file)
│   ├── frontend/   # ast, diagnostics, lexer, parser_{expr,stmt}, parser, syntax_v2, polyglot_lower, c_import, comptime
│   ├── sema/       # generics, effects, effect_lower, types, expr_check, perceus, smt, typestate, pass_registry
│   ├── middle/     # vynir_opt, mir, mir_egraph, mir_regalloc, autodiff_*, async_sm, multiversion, pgo_bolt
│   ├── codegen/    # x86_asm, runtime_{core,ai_simd}, intrinsics_*, calls, x86_64/* (6 files), arm64*, rv64, mc_*
│   ├── backend/    # gpu_abi_gate, gpu_tile, gpu_metal_wgsl, gpu_spirv*, gpu_ptx, wasm_runtime, wasm, wasm_opt, wasm_selfhost
│   ├── linker/     # pe, unix_bare, debug_info (DWARF5/PDB)
│   ├── jit/        # core, dll_api, hot_swap, merkle_cache
│   ├── security/   # sha256 (shared FIPS 180-4), supply_chain (Lock-v2/SBOM), attest (Ed25519 SLSA-4)
│   └── tooling/    # vynpm, pkg_mcp, lsp_doc, span_patch
├── std/            # Pure-Vyn standard library (180 core std/*.vyn + 50 std/py/*.vyn, 155,014 LOC)
├── tests/          # 186 pass/, 185 fail_compile/ (domain-prefixed), wasm/ (163 suites), audit/, fixtures/
├── benchmarks/     # 7 reproducible suites (fair_suite, py50_bench, suite_30, suite_hard, suite_multilang, vs_rust_*)
├── examples/       # Runnable demos grouped by domain (hello.vyn, basics/, ui/, systems/, integrations/)
├── docs/           # Architecture map, specifications, guides/, specs/, wasm-demo/, internal/, VYN_MERGE_PLAYBOOK.md
├── playground/     # Browser WASM playgrounds (index.html, vync_wasm/)
├── editors/        # VS Code extension (vscode-vyn/) & Tree-sitter grammar (tree-sitter-vyn/)
├── packaging/      # Docker, Homebrew & Scoop manifests
├── tools/          # Pure-Vyn regression/SEH gate, Alive2-lite verifier, VynSmith fuzzer, migrate_to_vyn.py, hygiene & packager
└── bin/            # Self-hosted bootstrap binaries (vync.exe, vync-linux-x64, vync-macos-arm64, vync_jit.dll)
```

## Documentation & Governance

- **Architecture & Documentation Hub:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/README.md`](docs/README.md) · [`docs/SPECIFICATION.md`](docs/SPECIFICATION.md) · [`docs/TRUST_AND_BOOTSTRAP.md`](docs/TRUST_AND_BOOTSTRAP.md) · [`VYN_LLM_SPEC.md`](VYN_LLM_SPEC.md)
- **Subsystem Indexes:** [`compiler/README.md`](compiler/README.md) · [`std/README.md`](std/README.md) · [`examples/README.md`](examples/README.md) · [`tests/README.md`](tests/README.md)
- **Tutorials:** [`docs/guides/LEARN_VYN_EN.md`](docs/guides/LEARN_VYN_EN.md) · [`docs/guides/LEARN_VYN_VI.md`](docs/guides/LEARN_VYN_VI.md)
- **Project Governance:** [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](CHANGELOG.md)
- **License:** MIT — see [`LICENSE`](LICENSE).
