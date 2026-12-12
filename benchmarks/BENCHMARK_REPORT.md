# Vyn v1.2.5 Multi-Language Benchmark Report

Strict, reproducible cross-language benchmark comparing **Vyn v1.2.5** (3-stage bit-exact self-bootstrapped on both `-Os` and `-O2`, `--verify-ir` verified across `2,928` fns / `78,438` BBs / `596,158` SSA insts with `0` IR errors, default-`-O3` `VynMIR` + E-Graph + Linear-Scan RegAlloc v2 + Wave 7–11 compiler/stdlib pass suite) against **C / C++20 (MSVC `/O2 /arch:AVX2`)**, **Rust 1.100 (`-C opt-level=3 -C target-cpu=native`)**, **Go 1.26.4**, **C# (.NET 10)**, **Java 21 LTS**, **Node.js (V8)**, **Bun (JSC)**, and **Python 3.11**.

## Methodology & Fairness Rules

1. **Bit-Identical Checksum Parity**: Every language runs the exact same algorithms and must match all checksums bit-for-bit before any timing is accepted.
2. **Safe-vs-Safe Idiomatic Code (`fair_suite`)**: Zero `unsafe` blocks in Vyn, Rust, Go, C#, or Java; zero memoization tricks on `fib35` (`std::hint::black_box(35)` in Rust, `volatile int64_t` in C++20).
3. **100% General Pure-Vyn Optimizations (`v1.2.5` — Wave 11 Zero-Spill `XMM6..13` / SSE2+C4 / Epilogue+Suffix Compaction / ARM64 Parity + Wave 10 Deep Compaction + Wave 9 Core Soundness & AVX2/Align + Wave 8 58/58 Sweep + Wave 7 PeakCommit/Codegen/Stdlib + Wave 6 `VynMIR`/E-Graph)**:
   - **Wave 11 (`v1.2.5` — Epilogue/Suffix Compaction, Scalar SSE2/C4 Peepholes, Win64 `XMM6..13` Zero-Spill Float Calls & ARM64 Parity)**:
     - **1B `LEAVE`, Branch-Over-JMP Inversion, Suffix-Fallthrough Thunk Merging & `-Os` Shared Epilogue Stubs (`reg_scan.vyn`, `mc_cfg.vyn`, `mc_relax.vyn`, `runtime_core.vyn`, `x86_asm.vyn`, `driver.vyn`, `stmt.vyn`)**: Replaced 4B `MOV RSP, RBP; POP RBP` with 1B `LEAVE` (`0xC9`), inverted `Jcc +jmp_end; JMP tgt -> Jcc_inv tgt` (`br_jcc_inv() = 9`), merged exact insn-aligned suffix-fallthrough call thunks + free 0-byte suffix reuse, and added `-Os` shared epilogue stubs `h_epil_pop3..7` (`52 B` total, matching `mask & 0xFE` incl. volatile-GPR functions + `-Os` heavy-frame `k >= 3` non-self TCO -> `CALL + JMP epil`).
     - **Scalar SSE2 `MOVQ` Peepholes (Rules C1–C3) & Unpinned Intra-BB Stack-Slot Copy Propagation (Rule C4) (`mc_peephole.vyn`, `mc_cfg.vyn`, `mc_relax.vyn`)**: Added `Case X` `xmm0_slot` tracking (`MOVQ rdst, XMM0` / generalized `XMM0..15` `MOVQ XMMk, r64` / redundant `MOVSD` delete), **unpinned** intra-BB stack-slot copy propagation (`kd_m == 6` + `ph_remap_c4_recs` keeping Pass 15A DSE & Pass 15C `disp8` coloring intact), aligned `MOVUPS` pin fix, and atomic all-or-nothing Step 6 `relax_recs` rollback with raised caps (`49152/98304/131072`).
     - **Decoupled Win64 `XMM6..13` Promotion, Zero-Spill `f64` Call Args & ARM64 Parity (`reg_scan.vyn`, `driver.vyn`, `calls.vyn`, `expr.vyn`, `stmt.vyn`, `loops_opt.vyn`, `arm64_peephole.vyn`)**: Decoupled Win64 `XMM6..13` promotion from `cg.state[96]` with zero-spill `-7` `XMM6..13` & `-1` float-const call args, 2-insn 7B binary `<OP>SD`, commutative `const <op> expr`, expanded `@shield` `expr_bound_class_ax`, `op_and()` unwrap in Phase 9C `loops_opt.vyn`, `f64` comparison `depth = 1` `XMM2` soundness fix, plus AArch64 suffix-fallthrough thunk merge, `XZR` zero-slot forwarding, and branch-over-`B` inversion (`suite_30` macOS ARM64 `__text` `-4,780 B` / `-1,195` insns).
     - **Verified Wave 11 Gains (Min-of-5 Idle A/B vs Wave 10, 100% Bit-Exact Checksums, `leaks = 0`)**: Further shrinks `bin/vync.exe` **`-45,568 B`** (`2,263,552 -> 2,217,984 B`, `-33.66%` vs `2dae3b5`), `vync.exe -Os --strip` **`-46,080 B`** (`2,182,144 B`), `bin/vync-linux-x64` **`-45,248 B`** (`2,216,296 B`), `bin/vync_jit.dll` **`-30,208 B`** (`1,431,040 B`), `vyn_bench_30.exe -Os --strip` **`-6,144 B`** (`660,480 B` Win / `-9,328 B` Linux), and `vyn_hard.exe` **`-512 B`** (`19,456 B`), while cutting **`suite_30` `-3.29%`** (`71.05 -> 68.71 ms`: `b10 -30.3%`, `b14 -25.7%`, `b20 -14.8%`, `b22 -9.7%`, `b26 -8.1%`), **`py50_bench` `-3.85%`** (`58.94 -> 56.67 ms`: `03_math_fsum -17.5%`, `08_scipy_special -15.4%`, `10_xgboost -15.4%`, `07_scipy_edt -9.3%`, `16_gym_cartpole -7.5%`, `09_scipy_kdtree -6.4%`), `fair_suite` `20.33 -> 20.25 ms` (`-0.39%`), and `suite_hard` `12.50 -> 12.46 ms` (`-0.32%`).
   - **Wave 10 (`v1.2.5` — Deep Machine-Code Compaction, Unpinned XMM/CMP Coloring & `[RSP+shadow]` Call Scratch)**:
     - **Reusable `[RSP + shadow]` Indirect-ABI Call Scratch (`calls.vyn`, `x86_asm.vyn`, `driver.vyn`)**: Relocated indirect-ABI `ab_base`/`rb_base` buffers out of `[RBP - ...]` slots to `[RSP + shadow]` (`LEA` shrinks `10 B -> 4–5 B`), eliminating `cg_pin_range` poisoning of scalar locals across functions and slashing `disp32` `[rbp+disp32]` accesses across the compiler by nearly **50%** (`16,398 -> 8,586`).
     - **Global Frequency-First Chaitin-Briggs `1..16` `disp8` Coloring + CMP/Scalar-`f64` XMM Unpinning (`mc_cfg.vyn`, `mc_peephole.vyn`, `mc_relax.vyn`)**: Decoded `CMP QWORD [rbp+d], imm` and scalar `F2 [44] 0F {10,11,58,59,5C,5E} [rbp+d]` for exact Pass 15A DSE, Pass 15B AvailNN, and Pass 15C global frequency-first coloring (`br_xmm_m64_rbp() = 33`), plus raised tier 1–2 arena caps so large functions never bail out of peephole/CFG/outlining.
     - **Outliner Supercharge + Intra-Function Return-Tail Merging + `OR r64, -1` (`mc_relax.vyn`, `mc_peephole.vyn`, `mc_cfg.vyn`)**: Decremented unchosen sub-prefix counts in Pass 1 (halving 1-use thunks), enabled `+8` RSP-compensated `LEA [RSP+disp]` + wider safe prefix opcodes (`MOV [reg+d], r`, SIB `LEA`, `MOVZX`, `MOVSD`, `ADD/SUB/AND/OR/XOR r,r`), raised `-Os` outliner capacity (`524K` HT / `2M` meta), added Pass 4C canonical return-tail deduplication across deleted-insn gaps, and lowered `MOV r64, -1` (`7 B`) -> `OR r64, -1` (`4 B`) when flags are dead.
     - **Non-Negative `div`/`mod` Strength Reduction, Boolean/Zero/AND Peepholes, Compact Frames & Micro-Fused AVX2 `VPSADBW` (`reg_scan.vyn`, `expr.vyn`, `driver.vyn`, `loops_simd.vyn`, `loops_opt.vyn`)**: Overflow-proof `expr_is_nonneg_ax` lowers proven non-negative `/ 2^k` -> `SHR`, `% 2^k` -> `AND`, and skips negative-dividend fixups in Granlund-Montgomery constant `div`/`mod`; `uop_not`/`op_and`/`op_or` fold strict `{0,1}` booleans; `frame_pad` compacted `96 -> 32 B` (`16 B` leaf/SysV); 47-byte zero-SIB micro-fused `[RDX+0/32/64/96]` AVX2 `VPSADBW` byte-sum loop (`bytesum64m`); **`bin/vync.exe` shrinks `-61,952 B` (`2,325,504 -> 2,263,552 B`), `vync.exe -O2` `-74,752 B`, `vync_jit.dll` `-43,520 B`, `vyn_bench_30.exe` `-30,720 B` (`-O3`) / `-27,648 B` (`-Os --strip`), while `suite_hard` jumps to `2.76x` vs Rust / `2.88x` vs C and `suite_30` to `19.44x` aggregate / `9.67x` GeoMean!**
   - **Wave 9 (`v1.2.5` — Compiler Core Soundness, Exact 32B Alignment & Zero-Copy AVX2 SplitMix)**:
     - **Whole-Compiler `VynMIR` Verification (`mir.vyn`)**: Fixed `mir_arena_near_full` headroom for `st[8] == 0` so `--verify-ir` verifies all `2,907` compiler functions (`77,513` BBs, `591,251` SSA insts) with **`0` IR errors** (enforced in Linux, Windows, macOS, and Release CI).
     - **3-Byte VEX Decoder Fix + Post-Relaxation 16B/32B Loop Alignment (`mc_peephole.vyn`, `mc_relax.vyn`, `reg_scan.vyn`)**: Fixed `0xC4` `mp == 1` `0x71..0x73` vector-shift `imm8` decoding and added 2-phase monotonic relaxation alignment (`br_align16() = 32`, guarded by `ph_flags[flen + 8] == 0xAA` and unrecorded-span hazard `ph_flags & 4`), landing AVX2 loops at exact 32-byte cache-line boundaries with `0` S1 SEH issues and deterministic `-Os` / `-O2` 3-stage builds.
     - **Zero-Copy AVX2 SplitMix Lane Aliasing & 3-VPMULUDQ Scheduling (`loops_simd.vyn`, `loops_opt.vyn`)**: Scheduled all 3 independent `VPMULUDQ` upfront, aliased `mut z := s` directly to `YMM1`/`YMM9` (eliminating `vmovdqu` copies), and unlocked 8× scalar pure-ALU unrolling -> **`splitmix20m` `10.89 ms`**, achieving a **complete 6/6 sweep over Rust `-O3 native` (`11.89 ms`) AND C++20 (`17.64 ms`)**!
     - **ARM64 & WASM Logical Shift Fusion (`arm64.vyn`, `wasm.vyn`)**: Lowered `(x >> k) & ushr64(-1, k)` to 1-instruction `LSR` on ARM64 and `i64.shr_u` on WASM32, verified bit-exact by `Alive2-lite`.
   - **Wave 8 (`v1.2.4` — 58/58 Sweep Kernel & Runtime Upgrades)**:
     - **15-Class 2 MB O(1) Slab Freelist (`x86_asm.vyn`, `runtime_core.vyn`, `jit/core.vyn`)**: Extends O(1) zero-atomic single-threaded slab caching up to `2 MB` (adaptive cap `64` for `<= 64 KB`, `2` for `128 KB..2 MB`) while preserving `--shield` Zero-on-Free, Safe-Linking, and double-free/UAF traps — eliminating OS alloc/free overhead for `conv2d` im2col scratch buffers (`std/py/torch_nn.vyn`).
     - **Dekker-Safe Physical-Core AI Pool + Smart 2D-Sharded `KC=48` 2x-Unrolled FMA3 GEMM (`runtime_ai_simd.vyn`)**: Physical-core thread sizing (`threads >> 1` when `> 4`) + `4096 PAUSE` spin-wait eliminates SMT/OS convoy spikes -> **`torch.nn.functional.conv2d` `2.09 ms`** (beating multi-threaded Intel oneDNN C++ JIT `2.69 ms` at `EXACT` parity, sweeping **16/16 on `py50_bench`**!).
     - **16-Wide 4-Accumulator `f64` AVX2+FMA3 Vectorizer (`loops_opt.vyn`)**: Uses volatile `YMM0..YMM5` with zero callee-save spills -> `math.fsum` `1.03 ms` (`2.5x` faster than CPython C).
     - **Zero-Scan CSS Theme SSC (`std/css.vyn`) + AVX2 `str_find_byte` Quote-Jump HTML Parser (`std/html.vyn`) + 64-bit Short-Span `h_buf_fill_u32` + True-Leaf DDA Raycaster (`std/game2d.vyn`)**: `B11` HTML5 DOM+CSS+Flexbox `5.15 ms` (beating C MSVC `6.30 ms`), achieving **`30/30` wins** on `suite_30` at **`19.44x`** aggregate speedup (`71.37 ms` vs `1,387.25 ms`) with `leaks: 0`.
   - **Wave 7 (`v1.2.4`)**:
     - **23× Compiler PeakCommit Cut & Fast Codegen/Sema/Lexer (`compiler/`)**: Exact import-graph pre-sizer + deferred post-parse `sym_cap`, `br_raw3`/`br_cmp_r_i32` MC peephole + NEG/`buf_len` fastpaths, ARM64 peephole compaction, lossless 32-bit `ty_wrap`/`ty_unwrap` wrapper type encoding.
     - **Stdlib Rounds 1–4 Extreme Optimization & Hardening (52+ modules)**: `mulhi_u64` crypto, `avx_gemm_f64`, zero-copy parsing, zero-alloc `StyleCache` for Lumina v4 UI auditing, and slab double-free/UAF traps.
   - **Wave 6 (`v1.2.3`)**:
     - Default-`-O3` hardened `VynMIR` + `O(1)` 4096-slot E-Graph + fixed-point multi-level loop liveness linear-scan RegAlloc v2, 16-byte loop-header alignment, 4-cycle Granlund-Montgomery constant signed `div`/`mod`, constrained-before-unconstrained GPR coloring (`prefer_vol_first`), 1-insn memory-operand ALU fusion, `while true` exit-block sinking, non-faulting `PREFETCHT0` gather prefetching, and 8× pure-ALU loop unrolling.
   - **Wave 4–5**: Polyhedral L1D `24 KB` cache-strip loop tiling (`sieve2m`), L1D-packed `4×12` FMA3 `f64` & `4×16` `VPMADDWD` `i64` GEMM microkernels (`matmul192`, `matmul64`), 32B-aligned 4×-unrolled AVX2 DP-Max/Min (`knapsack`), symmetric pairwise N-Body with 12-pair unsigned aliasing proof (`nbody`).
   - **Safety Invariants Preserved**: Full `--shield`, Perceus 0-GC (`leaks = 0`), `--verify-ir` (`2,928` fns / `78,438` BBs / `596,158` SSA insts, `0` IR errors), `--strict-seh` (`0` under-described S1 prologues across `2,085` `RUNTIME_FUNCTION`s in `bin/vync.exe` & `1,399` in `bin/vync_jit.dll`), `Alive2-lite` (6-config bit-exact `hash=8119821331704840619` incl. signed/non-neg `div`/`mod` & non-monotonic loop regressions), `VynSmith` (`20/20` programs matched across 6 configs), 3-stage bit-exact self-bootstrap on both `-Os` (`SHA256=1BB483D7...`) and `-O2` (`SHA256=87FFE96B...`), `185/185` `fail_compile` gates, `186/186` `pass` checks (default & `-O3`), and `163/163` WebAssembly 3.0 suites.
4. **Statistical Rigor**: `1` warmup discard + `n = 7` independent OS process invocations per target (`fair_suite`, recording median/min/p95/stdev in [`results_fair.json`](fair_suite/results_fair.json)) and `1` warmup + `n = 5` median (`suite_hard`, [`results_hard.json`](suite_hard/results_hard.json), and `suite_30`, [`results_30.json`](suite_30/results_30.json)); cold build latency = median of `3` clean builds.
5. **Transparent Aggregation**: Reports Geometric Mean speedup against both **C/C++20** and **Rust (`-O3 native`)** across **all 6 workloads** AND across the **5 non-recursive workloads** (`excluding fib35`).

### Environment & Toolchains

- **CPU**: `Intel(R) Core(TM) i5-10400F CPU @ 2.90GHz` (6C/12T Comet Lake, AVX2 + FMA3, L1D 32 KB / L2 256 KB / L3 12 MB)
- **OS**: `Windows-10-10.0.19044-SP0` (`AMD64`)
- **Vyn**: `vync v1.2.5` (Wave 10 cross-lang baseline + Wave 11 A/B verified, 3-stage bit-exact self-bootstrapped, `SHA256=1BB483D7...`), `-O3` and `-Os --strip`
- **C / C++20**: `MSVC 19.51.36247 for x64` (`cl /O2 /EHsc /std:c++20 /arch:AVX2`)
- **Rust**: `rustc 1.100.0 (0ef1bc386 2026-11-09)` (`-C opt-level=3 -C target-cpu=native -C strip=symbols`)
- **Go**: `go1.26.4 windows/amd64` (`-ldflags="-s -w"`)
- **C#**: `.NET 10.0.301` (`-c Release`, `TieredPGO=true`)
- **Java**: `21.0.12.1 LTS` (HotSpot C2 JIT)
- **Bun**: `1.4.3` (JavaScriptCore FTL)
- **Node.js**: `v24.15.0` (V8 TurboFan)
- **Python**: `3.11.0` (CPython, 1 trial)

---

## 1. Fair Suite (9 Popular Languages, 10 Targets, `n = 7` Median)

Reproduce: `python benchmarks/fair_suite/run_fair_benchmarks.py --trials 7 --include-python`

| Language | Cold Build | Binary Size | `sieve2m` | `splitmix20m` | `bytesum64m` | `sort200k` | `fib35` | `matmul192` | GeoMean vs C++ (6 / 5*) | GeoMean vs Rust (6 / 5*) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Vyn v1.2.5 (`-O3`)** | **`15.6 ms`** | **`22.0 KB`** | **`1.20 ms`** | **`10.89 ms`** | **`4.16 ms`** | **`1.62 ms`** | **`2.66 ms`** | **`0.23 ms`** | **`5.58x` / `4.68x`** | **`3.03x` / `2.46x`** |
| **Vyn v1.2.5 (`-Os --strip`)** | **`14.3 ms`** | **`11.5 KB`** | `4.55 ms` | `20.39 ms` | **`4.20 ms`** | **`1.63 ms`** | **`2.56 ms`** | `1.91 ms` | **`2.84x` / `2.06x`** | **`1.54x` / `1.08x`** |
| **Rust (`-O3 native`)** | `488.4 ms` | `165.5 KB` | `4.10 ms` | `11.89 ms` | `6.62 ms` | `2.99 ms` | `23.05 ms` | `1.88 ms` | `1.84x` / `1.91x` | `1.00x` / `1.00x` |
| **C++20 (`MSVC /O2 AVX2`)** | `2,023.1 ms` | `156.0 KB` | `3.99 ms` | `17.64 ms` | `12.69 ms` | `12.59 ms` | `35.65 ms` | `4.05 ms` | `1.00x` / `1.00x` | `0.54x` / `0.52x` |
| **Go 1.26.4** | `438.5 ms` | `1,659.0 KB` | `7.00 ms` | `42.00 ms` | `38.57 ms` | `13.03 ms` | `43.06 ms` | `5.53 ms` | `0.60x` / `0.56x` | `0.33x` / `0.29x` |
| **C# (.NET 10)** | `1,865.8 ms` | `7.0 KB†` | `19.66 ms` | `52.31 ms` | `34.51 ms` | `47.97 ms` | `56.54 ms` | `13.28 ms` | `0.33x` / `0.29x` | `0.18x` / `0.15x` |
| **Java 21 (HotSpot)** | `912.8 ms` | `2.8 KB†` | `21.93 ms` | `23.95 ms` | `25.32 ms` | `64.76 ms` | `36.23 ms` | `14.59 ms` | `0.39x` / `0.32x` | `0.21x` / `0.17x` |
| **Node.js v24 (V8)** | — | — | `12.97 ms` | `296.33 ms` | `73.19 ms` | `12.27 ms` | `105.31 ms` | `19.93 ms` | `0.25x` / `0.23x` | `0.13x` / `0.12x` |
| **Bun 1.4.3 (JSC)** | — | — | `11.55 ms` | `9,191.24 ms` | `84.59 ms` | `1.45 ms` | `71.81 ms` | `18.28 ms` | `0.21x` / `0.18x` | `0.12x` / `0.09x` |
| **Python 3.11** | — | — | `15.51 ms` | `23,406.78 ms` | `1,091.46 ms` | `31.79 ms` | `1,755.59 ms` | `691.67 ms` | `0.02x` / `0.02x` | `0.01x` / `0.01x` |

- `5*`: Geometric Mean excluding `fib35` (`sieve2m`, `splitmix20m`, `bytesum64m`, `sort200k`, `matmul192`).
- `†`: C# `.dll` and Java `.class` require the `.NET` / `JVM` runtime (~70–200 MB). Vyn (`11.5 KB` / `22.0 KB`), Rust (`165.5 KB`), C++20 (`156.0 KB`), and Go (`1,659.0 KB`) are standalone native executables.
- **Verified Bit-Identical Checksums**: `sieve2m=148933`, `splitmix20m=4915533668758309965`, `bytesum64m=8556380160`, `sort200k=6002479`, `fib35=9227465`, `matmul192=9223372036854775745`.

### Key Takeaways (`fair_suite`)

- **vs Rust 1.100 (`-O3 target-cpu=native`)**: Vyn `-O3` **sweeps 6 of 6** workloads (`sieve2m` **`3.42x`**, `splitmix20m` **`1.09x`**, `bytesum64m` **`1.59x`**, `sort200k` **`1.85x`**, `fib35` **`8.67x`**, `matmul192` **`8.17x`**) -> **`3.03x`** GeoMean all-6 (**`2.46x`** excluding `fib35`), compiles **`31.3x` faster** (`15.6 ms` vs `488.4 ms`), and emits **`7.5x`–`14.4x` smaller** native binaries. Even Vyn `-Os --strip` (`11.5 KB`) beats Rust `-O3 native` (`1.54x` all-6, `1.08x` non-fib).
- **vs C++20 (`MSVC /O2 /arch:AVX2`)**: Vyn `-O3` **sweeps 6 of 6** workloads (`5.58x` GeoMean all-6, `4.68x` non-fib), compiles **`129.7x` faster** (`15.6 ms` vs `2,023.1 ms`), and emits **`7.1x`–`13.6x` smaller** binaries.
- **vs Go / C# / Java / Node.js / Bun / Python**: Vyn `-O3` leads Go by **`8.4x`–`9.3x`** (with `28.1x` faster builds and `75x`–`144x` smaller binaries), Java 21 by **`14.3x`–`14.6x`**, C# .NET 10 by **`16.1x`–`16.9x`**, Node.js by **`20.3x`–`22.3x`**, Bun by **`26.0x`–`26.6x`**, and Python 3 by **`> 250x`**.

---

## 2. Algorithmic Stress Suite (`benchmarks/suite_hard`, 7 Languages, `n = 5` Median)

Reproduce: `python benchmarks/suite_hard/run_hard_benchmarks.py` (1 warmup + 5 independent trials median; C built with `MSVC /O2 /arch:AVX2`, Rust built with `-C opt-level=3 -C target-cpu=native`; all 6 checksums verified bit-identical across all 7 languages: `[9920, 2273, 1344114536, 1000006105906, 39726, 60001700000]`).

| Language / Runtime | `nbody` | `matmul64` | `arx` | `dijkstra` | `knapsack` | `hashmap` | GeoMean vs Rust | GeoMean vs C |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Vyn v1.2.5 (`-O3`, `19.5 KB`, `5 ms` build)** | **`1.91 ms`** | **`0.28 ms`** | **`6.03 ms`** | **`0.92 ms`** | **`0.51 ms`** | **`3.74 ms`** | **`2.76x`** | **`2.88x`** |
| **Rust (`rustc -O3 native`)** | `12.16 ms` | `1.09 ms` | `6.15 ms` | `1.07 ms` | `2.75 ms` | `10.37 ms` | `1.00x` | `1.04x` |
| **C (`MSVC /O2 AVX2`)** | `9.49 ms` | `3.42 ms` | **`6.03 ms`** | `1.29 ms` | `2.12 ms` | `6.04 ms` | `0.96x` | `1.00x` |
| **Go 1.26.4** | `16.70 ms` | `4.16 ms` | `6.25 ms` | `2.00 ms` | `2.51 ms` | `6.00 ms` | `0.76x` | `0.79x` |
| **Bun 1.4.3 (JSC)** | `16.72 ms` | `12.88 ms` | `45.59 ms` | `3.88 ms` | `5.74 ms` | `79.06 ms` | `0.23x` | `0.24x` |
| **Node.js v24 (V8)** | `21.56 ms` | `24.34 ms` | `25.03 ms` | `6.23 ms` | `7.82 ms` | `92.90 ms` | `0.19x` | `0.19x` |
| **Python 3.11** | `896.34 ms` | `672.85 ms` | `1,868.46 ms` | `45.94 ms` | `249.99 ms` | `186.76 ms` | `0.01x` | `0.01x` |

- **vs Rust `-O3 native` & C (`MSVC /O2 AVX2`)**: On `suite_hard`, Vyn `-O3` **sweeps 6 of 6 vs Rust** (`nbody` **`6.37x`**, `matmul64` **`3.89x`**, `arx` **`1.02x`**, `dijkstra` **`1.16x`**, `knapsack` **`5.39x`**, `hashmap` **`2.77x`** -> **`2.76x`** GeoMean) and beats C on **5 of 6 + exact `1.00x` tie on `arx`** (`nbody` **`4.97x`**, `matmul64` **`12.21x`**, `arx` `1.00x`, `dijkstra` **`1.40x`**, `knapsack` **`4.16x`**, `hashmap` **`1.61x`** -> **`2.88x`** GeoMean).

---

## 3. Production 30-Workload Suite (`benchmarks/suite_30`, vs C MSVC `/O2 /arch:AVX2`)

- **Vyn v1.2.5 (`-O3`, `825,344 B`) vs C (`MSVC /O2 /arch:AVX2`)**: **`30 / 30` SWEEP** (min **`1.22x`** on security-hardened `B11` HTML5 DOM+CSS+Flexbox `5.15 ms` vs C `6.30 ms`, max **`75.42x`** on `B25` binary-heap A* `5.19 ms` vs `391.41 ms`), **`9.67x` GeoMean** speedup, **`71.37 ms` total** vs **`1,387.25 ms`** (**`19.44x`** aggregate speedup; Easy `22.38` vs `304.57 ms`, Medium `19.54` vs `258.31 ms`, Extreme `29.45` vs `824.37 ms`), **`2.67x` faster compile** (`256.7 ms` vs `686.1 ms`), **30/30 bit-exact checksums**, and **`leaks: 0`**.
- **Vyn v1.2.5 (`-Os --strip`, `645.0 KB` / `660,480 B`)**: compact standalone binary (`-76.59%` vs baseline `2dae3b5`, `-6,144 B` vs Wave 10; Linux `-9,328 B`, macOS ARM64 `__text` `-4,780 B`) with identical checksums and `leaks: 0`; Wave 11 `-O3` A/B cuts `suite_30` total further by **`-3.29%`** (`71.05 -> 68.71 ms`).

---

## 4. PY50 Scientific & Python-Ecosystem Parity Suite (`benchmarks/py50_bench`)

- **Vyn v1.2.5 (`-O3`, `186,368 B`, `123.2 ms` compile) vs Python `3.11.0` (`NumPy`, `SciPy`, `scikit-learn`, `PyTorch CPU`, `NetworkX`, `msgpack`, `Jinja2`)**: **`16 / 16` SWEEP** — **`23.50x` GeoMean** | **`27.15x` Median** | **`3,221.7x` Peak** (`Levenshtein`) across 16 workloads (Wave 11 A/B accelerates total Vyn execution a further **`-3.85%`**, `58.94 -> 56.67 ms`, led by `03_math_fsum -17.5%`, `08_scipy_special -15.4%`, `10_xgboost -15.4%`); beats **all 10 of 10** compiled C/C++/Cython/oneDNN extensions, including **`torch.nn.functional.conv2d`** (`2.09 ms` vs multi-threaded Intel oneDNN C++ JIT `2.69 ms` = **`1.3x`**, `EXACT` parity). Full 16-row table: [`docs/specs/PY50_BENCHMARK_REPORT.md`](../docs/specs/PY50_BENCHMARK_REPORT.md).

---

## 5. Standalone Binary Size Progression (`2dae3b5` → `v1.2.5` Wave 11)

| Artifact | Original (`2dae3b5`) | Wave 1 (`449682d`) | Wave 2 (`bc2da8c`) | `v1.2.2` (`7cc3903`) | `v1.2.4` | `v1.2.5` (W10) | **`v1.2.5` (W11)** | Reduction vs Original |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `vync.exe -Os --strip` | `3,210,752 B` | `2,828,800 B` | `1,905,664 B` | `2,314,240 B` | `2,287,616 B` | `2,228,224 B` | **`2,182,144 B`** | **`-32.04%`** |
| `vync_jit.dll -Os --strip` | `2,331,136 B` | `2,035,712 B` | `1,338,368 B` | `1,538,048 B` | `1,478,656 B` | `1,437,696 B` | **`1,407,488 B`** | **`-39.62%`** |
| `vyn_bench_30.exe -Os --strip` | `2,821,120 B` | `784,896 B` | `522,240 B` | `598,016 B` | `694,272 B` | `666,624 B` | **`660,480 B`** | **`-76.59%`** |
| `vyn_fair.exe -Os --strip` | — | `17,408 B` | `10,240 B` | `11,776 B` | `12,288 B` | `11,776 B` | **`11,776 B`** | **`-32.35%`** |
| `bin/vync.exe` (release `-Os`) | `3,343,360 B` | `2,970,624 B` | `2,431,488 B` | `2,348,032 B` | `2,322,944 B` | `2,263,552 B` | **`2,217,984 B`** | **`-33.66%`** |

> Note: Combined Waves 10–11 shrink `bin/vync.exe` by **`-107,520 B`** (`-45,568 B` in Wave 11: `2,263,552 -> 2,217,984 B`), `bin/vync-linux-x64` by **`-106,352 B`** (`-45,248 B` in Wave 11: `2,261,544 -> 2,216,296 B`), `bin/vync_jit.dll` by **`-73,728 B`** (`-30,208 B` in Wave 11: `1,461,248 -> 1,431,040 B`), and `vyn_bench_30.exe -Os --strip` by **`-33,792 B`** (`-6,144 B` Win / `-9,328 B` Linux / `-4,780 B` macOS ARM64 `__text` in Wave 11), while Wave 11 accelerates `suite_30` by **`-3.29%`** (`71.05 -> 68.71 ms`) and `py50_bench` by **`-3.85%`** (`58.94 -> 56.67 ms`).
