# MEMORY.md — Persistent Architecture, Compiler, `VynIR`/`VynMIR`, Perceus, Perf & Security Reference (`vync` v1.2.6)

> Canonical engineering memory bank for **Humans** and **AI Coding Agents** working on the Vyn compiler (`compiler/`), standard library (`std/`), `vyn-anything` porting suite, Lumina v4 UI, WebAssembly 3.0 Studio, and native applications.

---

## 1. Golden Project Invariants (`vync v1.2.6`)

1. **100% Pure Vyn Self-Hosting & Zero Legacy Brand Drift:**
   - Every compiler module ([`compiler/`](../../compiler/) — **`94` files, `156,409` LOC**, every file `<= 4,756` LOC, organized in **10 layered subsystems**) and standard library module ([`std/`](../../std/) — **`290` files: `230` core `std/*.vyn` [`176,604` LOC] + `60` `std/py/*.vyn` [`31,036` LOC] = `207,640` LOC**) is 100% pure `.vyn` with zero LLVM/GCC/Clang/MSVC/Python/Node runtime or build dependencies and **zero build/run temp garbage**.
   - **Zero Legacy Brand Lock:** Enforced permanently by `tools/check_repo_hygiene.py` (`check_no_legacy_brand`) — `0` legacy brand tokens across tracked filenames, source/docs, `bin/vync*`, and `docs/wasm-demo/dist/*`. Canonical repo URL: `https://github.com/Khangdz82/Vyn`, Live Studio: `https://khangdz82.github.io/Vyn/`.
2. **Deterministic 3-Stage Bootstrap Gate (`vync v1.2.6`):** Any edit to `compiler/**/*.vyn` MUST pass:
   ```powershell
   .\bin\vync.exe build compiler/main.vyn -Os -o _s1.exe
   .\_s1.exe build compiler/main.vyn -Os --verify-ir -o _s2.exe
   .\_s2.exe build compiler/main.vyn -Os --verify-ir -o _s3.exe
   ```
   - Verified `-Os --shield`: `SHA256(_s2.exe) == SHA256(_s3.exe) == SHA256(bin/vync.exe) = 5425FBDE7310A8AF2D8D8B4C67138382E592762C9575A9A1DC9A8CF3A57B56A5` (`2,872,832` B `win-x64`, `DllCharacteristics=0xC560` real Win64 Control Flow Guard + CETCOMPAT + W^X + High-Entropy ASLR; `0 S1` across `2,509` Win64 SEH `RUNTIME_FUNCTION`s, `166` unique UNWIND_INFOs).
   - Verified `-O2 --shield`: `SHA256(O2_S2) == SHA256(O2_S3) = 2ECDA0A39D8ABEE241B3327AD78CE3749367C8B0D7AD7B167E497E3822D4E779` (`3,847,168` B).
   - Cross-compiled & JIT artifacts:
     - `bin/vync-linux-x64`: `2,861,240` B (`SHA256=4CF947F4D3B0F13659E57F0D19D62E4FE2F7346C86956E18EA5643DFA6AC6803`)
     - `bin/vync-macos-arm64`: `3,533,792` B (`SHA256=7047D1762B93B211339CC90C4F4F1F3514B90F206653C0688AFBC8E90FF0920E`)
     - `bin/vync_jit.dll`: `1,934,848` B (`SHA256=895C028F39CA5151317E1C6BA99BAA0A26F796C6E2BCD1594060C1F89BC2E576`; `0 S1` across `1,723` SEH `RUNTIME_FUNCTION`s, `140` unique UNWIND_INFOs)
3. **Full Regression & Verification Gate:**
   - [`tests/pass/*.vyn`](../../tests/pass/): **`245 / 245`** pass (verified via `verify_gate.vyn`).
   - [`tests/fail_compile/*.vyn`](../../tests/fail_compile/): **`293 / 293`** rejected with exact `E0xxx` enforcement & zero compiler crashes (`rc!=101`).
   - [`tests/wasm/run_all_wasm_tests.mjs`](../../tests/wasm/run_all_wasm_tests.mjs): **`212 / 212`** WebAssembly 3.0 suites (`vync.wasm` `1,036,145` B, `SHA256=74FA5C84A53D584B00952BB8E3921D77714551E679D9E9FD52FC3C873AA529E9`, `vync_wasm_version = 10206`, WIT `@1.2.6` + Relaxed SIMD + Tail Calls + SharedArrayBuffer threads + 206 portable stdlib/test suites; enforced in CI).
   - **International Security & Compliance Automated Test Suites (`tests/audit/cert_*.vyn`, `156 / 156 PASS`):** Pillar 1 NIST FIPS/RFC/PQC KATs (`77/77`), Pillar 2 OWASP ASVS/CWE/Protocol/LLM/Fuzz (`41/41`), Pillar 3 `--shield` FIPS 140-3 Dudect / PCI-DSS / Win64 CFG+CET+W^X / Compiler Gates / Self-SAST `std=0 HIGH, compiler=0 HIGH` (`38/38`).
   - Formal & differential gates: `--verify-ir` (`0` errors on all 3 OS CIs), `tests/audit/deep_security_diff_trap_runner.vyn` (`0/0/0/0`), `tools/alive_check.vyn` (6-config bit-exact `hash=8119821331704840619` incl. signed/non-neg `div`/`mod` & non-monotonic loop regressions), `tools/vynsmith_fuzz.vyn` (`20/20 × 6` configs), `--strict-seh`, `--shield`, `--simd=scalar`, `-O0`/`-O2`/`-O3`/`-Os`, `python tools/check_repo_hygiene.py`, `python tools/migrate_to_vyn.py --verify`.

---

## 2. Layered Compiler Architecture (`compiler/` — 94 Files, 10 Subsystems)

| Subsystem | Files | Key Modules & Responsibilities |
| :--- | ---: | :--- |
| **Root Driver** | 1 | `main.vyn` — CLI (`check`, `run`, `build`, `test`, `fmt`, `doc`, `lsp`, `repl`, `mcp`, `hot-compile`, `targets`, `init/add/remove/audit`), exact import-graph pre-sizer, `--` runtime arg forwarding, auto-cleaned temp `.exe`, `.map` emitter |
| **`frontend/`** | 11 | `ast.vyn` (lossless 32-bit `ty_wrap`/`ty_unwrap`), `lexer.vyn`, `parser.vyn` / `parser_expr.vyn` / `parser_stmt.vyn` (max depth `256` -> `E0020`, bounded `match` arms `1024`), `syntax_v2.vyn` (Flow syntax), `polyglot_lower.vyn`, `c_import.vyn`, `comptime.vyn` (`E0604`), `diagnostics.vyn` (`E0001..E0837`, `--json`) |
| **`sema/`** | 14 | `types.vyn`, `expr_check.vyn`, `generics.vyn`, `borrow.vyn` + `borrow_summary.vyn` (NLL Borrow Checker V3 `E0201`–`E0216`), `fortress.vyn` (`E0830`–`E0837`, `@zeroize`), `perceus.vyn` (`&T` escape `E0101`–`E0102`, `E0301`), `effects.vyn` (`E0501` caps, `E0502` taint, `E0503` unsafe, `E0504` pkg sandbox, `E0601` `@no_alloc`, `E0602` shapes), `effect_lower.vyn`, `smt.vyn`, `typestate.vyn`, `pass_registry.vyn` |
| **`middle/`** | 13 | `vynir_opt.vyn` (`DCE-0`, freq-weighted bottom-up inliner, `SRoA`, shield-safe `ConstProp`/`GVN`/`CSE`, dead-branch folding, trap-free `LICM`), `mir.vyn` (Flat-Arena CFG + Block-Arg SSA `VynMIR` + `--verify-ir`), `mir_opt.vyn`, `mir_egraph.vyn` (`4096`-slot E-Graph), `mir_regalloc.vyn` (Linear-Scan RegAlloc v2), `autodiff_{fwd,rev,gpu}.vyn`, `async_sm.vyn`, `multiversion.vyn`, `pgo_bolt.vyn` |
| **`codegen/`** | 21 | `x86_asm.vyn` (`data_off_slab_lock=0x200`, `data_off_mt_active=0x204`), `runtime_core.vyn` (15-class O(1) slab up to 2 MB + `--shield` Zero-on-Free + Safe-Linking + PIE stack backtrace), `runtime_ai_simd.vyn` (Dekker physical-core AI pool + 2D-sharded `KC=48` 2x-unrolled FMA3 GEMM + fast `h_buf_fill_u32`), `intrinsics_{core,domain}.vyn`, `calls.vyn`, `x86_64/{driver,expr,stmt,reg_scan,loops_opt,loops_simd}.vyn`, `mc_{cfg,peephole,relax}.vyn`, `mir_{x86_64,arm64}.vyn`, `arm64*.vyn`, `rv64.vyn` |
| **`backend/`** | 10 | `wasm.vyn` / `wasm_runtime.vyn` / `wasm_opt.vyn` / `wasm_selfhost.vyn` (WASM 3.0 `Relaxed SIMD`, `Tail Calls`, `0xFE` Atomics, `--emit-js`, `--emit-wit`, `vync.wasm`), `gpu_abi_gate.vyn` (`@repr(std430)`), `gpu_spirv*.vyn` (Vulkan 1.3), `gpu_ptx.vyn`, `gpu_metal_wgsl.vyn`, `gpu_tile.vyn` |
| **`linker/`** | 4 | `pe.vyn` (Win64 `PE32+` `.exe`/`.dll`/`.pyd`, `.idata`, `.edata`, `.pdata` SEH, strict `W^X`, real Control Flow Guard `0xC560` + `IMAGE_LOAD_CONFIG_DIRECTORY64` + `GFIDS` + `.reloc`, `CETCOMPAT`), `unix_bare.vyn` (Linux Static-PIE `ELF64`, macOS `Mach-O 64` 16 KB aligned + native `LC_CODE_SIGNATURE` with `cd_id_len=5` `"vync\0"`, Multiboot2), `debug_info.vyn` (`DWARF5`/`PDB`) |
| **`jit/`** | 4 | `core.vyn` (15-class slab drain in `jit_wx_free_slab`, `W^X` JIT), `dll_api.vyn` (`bin/vync_jit.dll`), `hot_swap.vyn`, `merkle_cache.vyn` |
| **`security/`** | 3 | `sha256.vyn` (FIPS 180-4), `supply_chain.vyn` (Lockfile v2, CycloneDX v1.5 SBOM), `attest.vyn` (Ed25519 SLSA-4 attestation `E0726`–`E0727`) |
| **`tooling/`** | 4 | `vynpm.vyn` (`vyn.toml`/`vyn.lock`), `pkg_mcp.vyn` (22-tool JSON-RPC MCP server + `vync fmt`/`doc`/`advise`), `lsp_doc.vyn` (semantic LSP), `span_patch.vyn` (`vync hot-compile`) |
| **`debug/`** | 9 | `os_native.vyn`, `omni_trace.vyn`, `dap_mcp.vyn`, `tui_cli.vyn`, `expr_eval.vyn`, `x86_disasm.vyn`, `dbg_sym.vyn`, `dbg_emit.vyn`, `dbg_io.vyn` (Omni-Debugger `vyndbg` v1.2.6, Time-Travel, Whyline, DAP + 4 AI-MCP debug tools) |

---

## 3. Optimization Pipeline, Memory Model & Wave 8 Speed Invariants

### 3.1 `VynIR` / `VynMIR` / Machine-Code Pipeline
- **Flags (`sym[35]`):** `0 = -O0`, `1 = -O1`, `2 = -O2`, `3 = -O3` (default hardened `VynMIR` + E-Graph + Linear-Scan RegAlloc v2 + AVX2/NEON/SIMD128 + polyhedral L1D tiling + GEMM microkernels), `4 = -Os` / `-Oz` (compact size, no loop unrolling).
- **`VynIR` (`vynir_opt.vyn`):** `DCE-0` BFS reachability -> frequency-weighted bottom-up inliner -> `SRoA` (1..4 scalar structs) -> Shield-safe `ConstProp`/`GVN`/`CSE`/dead-branch fold (`nk_block()`) -> trap-free `LICM`. Capacity invariant: `ir_collect_muts_stmt` uses `32768`-slot tables.
- **`mc_peephole.vyn`, `mc_cfg.vyn` & `mc_relax.vyn` Invariants:**
  - `ph_flags` bits: `1`=BB leader, `2`=fixup/reloc, `4`=raw/unrecorded jump span (NEVER resize `br_align16` when `(ph_flags[roff] & 4) != 0`), `8`=valid insn boundary (never include `8` in hazard mask — use `54`/`55`), `16`=rewritten, `32`=pre-existing `br_del`, `64`=LIVE rewrite (`br_mov_*`, never treat bit `64` as deleted). Sentinel `ph_flags[flen + 8] = 0xAA` proves complete decode (`flen` itself can be written by jumps targeting `fn_end`).
  - `br_*` kind IDs: `9` (`br_jcc_inv`), `10..15` (`mc_relax.vyn`), `16..19` & `22, 24..31, 33, 35, 36` (`mc_peephole.vyn`: `33 = br_xmm_m64_rbp`, `35 = br_movq_gpr_xmm0`, `36 = br_movq_xmm0_gpr`), `23` (`br_jt_slot`), **`32`** (`br_align16`). NEVER reuse `9..36`.
  - **2-Phase Monotonic Relaxation (`mc_relax.vyn`):** When any record can grow (`br_align16`), `rpass 0..4` shrinks/aligns/widens and `rpass 5..7` is widen-only covering ALL `clen == 2` branches (`br_jcc8`, `br_jcc32`, `br_jmp32`).
  - **3-Byte VEX (`0xC4`) Decoder (`mc_peephole.vyn:136`):** `0x70..0x73`, `0xC2`, `0xC6` take `imm8` under `mp == 1`; `mp == 3` (`0F 3A`) always takes `imm8`.
  - **Wave 10–11 Machine-Code Compaction, Win64 `XMM6..13` Zero-Spill & ARM64 Parity (`calls.vyn`, `mc_{cfg,peephole,relax}.vyn`, `runtime_core.vyn`, `x86_64/*.vyn`, `arm64_peephole.vyn`):**
    - `cg.state[fb + 159]` tracks `max_call_scratch` for reusable `[RSP + shadow]` indirect-ABI `ab_base`/`rb_base` buffers (added to `frame_pad` in `driver.vyn:789`; zero `cg_pin_range` poisoning of scalar locals).
    - `ph_dinfo[sl * 3 + 1]` pin bits: `3` = no-rename & no-DSE (`LEA`/VEX/unknown), `1` = no-rename only, `0` = fully unpinned (incl. `CMP QWORD [rbp+d], imm`, scalar `F2 [44] 0F {10,11,58,59,5C,5E} [rbp+d]` via `kd_m == 5` / `br_xmm_m64_rbp() = 33`, and aligned 16B `MOVUPS [rbp-d], XMMk` — only pin `sl0 + 1` when `(d_val & 7) != 0`).
    - **Wave 11 Epilogue & Outliner:** 1-byte `LEAVE` (`0xC9`, `mc_cfg.vyn` returns `0`), Pass 3c Branch-Over-JMP inversion (`br_jcc_inv() = 9`, guarded by `(fl_ptr[exp_off] & 1) == 0`), exact insn-aligned suffix-fallthrough thunk merging + free 0-byte suffix reuse (`mc_relax.vyn` & `arm64_peephole.vyn`), `-Os` shared epilogue stubs `h_epil_pop3..7 = 10000070..10000074` (matching `mask & 0xFE` and `-Os` heavy-frame `k >= 3` non-self TCO -> `CALL + JMP epil`), plus `+8` RSP-compensated `LEA [RSP+disp]` outlining and Pass 4C return-tail deduplication.
    - **Wave 11 Scalar SSE2 + Unpinned Rule C4 + Atomic Step 6 (`mc_peephole.vyn`, `mc_cfg.vyn`, `driver.vyn`):** `Case X` tracks `xmm0_slot` for Rule C1 (redundant `MOVSD` reload/self-store delete), Rule C2 (`MOVSD->MOV` -> 5B `MOVQ rdst, XMM0`, `br_movq_gpr_xmm0() = 35`), and Rule C3 generalized across `XMM0..15` (`MOV [rbp+d], r64 ; MOVSD XMMk, [rbp+d]` -> 5B `MOVQ XMMk, r64`, `br_movq_xmm0_gpr() = 36`). Rule C4 intra-BB stack-slot copy propagation stays **unpinned** (`ph_alias_*` in `ph_dinfo[3072..3135]`, `c4_cnt` + `(ii, rec_pos, root_sl)` in `ph_dinfo[3136..4093]`, read tag `kd_m == 6` in `mc_cfg.vyn`, patched in-place by `ph_remap_c4_recs`). `relax_recs` caps raised to `49152 / 98304 / 131072` with atomic all-or-nothing Step 6 rollback (`r6_abort`/`r6f_abort`) so large `-O3` functions never partially remap `[rbp]` slots.
    - **Wave 11 Win64 `XMM6..13` Promotion & Codegen Soundness (`reg_scan.vyn`, `driver.vyn`, `calls.vyn`, `expr.vyn`, `stmt.vyn`, `loops_opt.vyn`):** Win64 `XMM6..13` promotion decoupled from `cg.state[96]` (gated only by `fb + 139` on `nk_for_each`/`nk_par_for_each`, `min_fw` `10` `-Os` / `5` `-O2`/`-O3`) with zero-spill `-7` `XMM6..13` and `-1` float-const call args (`calls.vyn`) and `1`-insn `MOVQ RAX, XMM(5+fr)` return (`stmt.vyn`). `f64` comparisons in `expr.vyn` MUST evaluate RHS with `emit_f64_expr_depth_ax(..., 1)` (never `depth = 0`) to preserve LHS in `XMM2`; binary `f64` uses 2-insn 7B `<OP>SD XMM(2+depth), XMM0 ; MOVAPS`; commutative `const <op> expr` folds directly; `@shield` `expr_bound_class_ax` expands provably-safe bounds and Phase 9C `loops_opt.vyn` unwraps `op_and()` guards; `expr_is_nonneg_ax` ONLY trusts verified monotonic/bounded IVs (`fb + 140` or `fb + 148`, NEVER raw candidate `fb + 143`!).
    - **Wave 11 ARM64 Peephole (`arm64_peephole.vyn`):** Suffix-fallthrough thunk merging + free 0-byte suffix reuse, `XZR` (`rc_ptr[31]`) zero-slot forwarding (`STR XZR ; LDR Xt -> MOVZ Xt, #0`), redundant self-store delete, and Branch-Over-`B` inversion (`B.cc/CBZ/CBNZ ; B tgt`).
  - **`mir_arena_near_full` (`compiler/middle/mir.vyn`):** Uses large verification headroom (`31000 / 250000 / 62000 / 15500`) when `st[8] == 0` (`--verify-ir`, `--mir-egraph`, `mir_regalloc`) vs compact codegen cap (`3800 / 28000 / 7500 / 3800`) when `st[8] != 0`.
- **Per-function `cg.state[fb + 140..159]`:** `140=rce_iv`, `141=rce_bsl`, `142=rce_k_bound`, `143=nonneg_iv_sl`, `144=safe_ovf`, `145=has_drops/has_secret` (disables DSE & coloring when `has_secret != 0`), `146=stub_rel`/`far_traps`, `147=epil_rel`, `148=iv_bound_sl`, `149=iv_bound_cls`, `159=max_call_scratch`.

### 3.2 Memory Model: Perceus 0-GC + 15-Class 2 MB O(1) Slab Allocator
- **Owned Linear Types:** `ByteBuf`, `IntBuf`, `Table[T]`, `MatF64`, `CsrMat`, `BigInt`, `DataFrame`, `KvStore`, and any `struct` holding an owned field (`DynIntVec`, `StrVec`, `DynMap`, `StrMap`, `IntDeque`, `BitSet`, `Graph`, `UiDoc`, `RandomForest`, `GbdtModel`, `Rng`). Must be moved/freed on every exit path; outer moves inside loops fail `E0203`; `&T` cannot escape (`E0101`/`E0102`).
- **15-Class O(1) Slab Freelist (`x86_asm.vyn`, `runtime_core.vyn`, `jit/core.vyn`):**
  - Classes `0..14`: `64 B`, `128 B`, `256 B`, `512 B`, `1 KB`, `2 KB`, `4 KB`, `8 KB`, `16 KB`, `32 KB`, `64 KB`, `128 KB`, `256 KB`, `512 KB`, `2 MB`.
  - Adaptive cache cap: `64` entries for classes `<= 64 KB`, `2` entries for `128 KB..2 MB` (prevents RSS bloat while eliminating `VirtualAlloc`/`HeapAlloc` syscalls in `conv2d` im2col scratch buffers).
  - `.data` offsets: `data_off_slab_lock = 0x200`, `data_off_mt_active = 0x204` (skips `LOCK` when single-threaded). Preserves `--shield` Zero-on-Free, Safe-Linking XOR obf, and double-free/UAF canary traps (`[RDX - 24]`).
  - `jit_wx_free_slab` in `compiler/jit/core.vyn` drains all 15 classes cleanly.

### 3.3 x86-64 Register & Wave 8 Speed Invariants (58/58 Sweep)
- **Promoted GPRs (`pr = 1..10`):** `RBX`, `R12`, `R13`, `R14`, `R15`, `RSI`, `RDI`, `R10`, `R11`, `R8` (`RAX`, `RCX`, `RDX`, `R9` NEVER promoted).
- **Promoted `f64` XMMs (`fr = 1..8`):** Win64 callee-saved `XMM6..XMM13`. `YMM0..YMM5` are caller-saved volatile on Win64 & SysV; any kernel touching `YMM6..YMM15` MUST save/restore and emit `VZEROUPPER` (`C5 F8 77`).
- **Wave 8 Verified Hot-Path Kernels (`compiler/` + `std/`):**
  1. **16-wide 4-Accumulator AVX2+FMA3 `f64` Vectorizer (`loops_opt.vyn`):** Uses volatile `YMM0..YMM5` (`4×4 f64/iter`) with zero callee-save spills -> cuts `math.fsum` / `f64` dot-sum latency nearly in half (`1.95 ms -> 1.02 ms`).
  2. **Dekker-Safe Physical-Core AI Thread Pool (`runtime_ai_simd.vyn`):** Sizes workers to physical cores (`threads >> 1` when `> 4`) + adaptive `4096 PAUSE` spin-wait before OS wake -> eliminates SMT/OS convoy spikes.
  3. **Smart 2D-Sharded `KC=48` 2x-Unrolled AVX2+FMA3 GEMM (`runtime_ai_simd.vyn`) + Slab-Backed `im2col` (`std/py/torch_nn.vyn`):** `buf_new` 64B-aligned scratch hits the 2 MB slab -> `torch.nn.functional.conv2d` drops `7.82 ms -> 1.88 ms` (**beating multi-threaded Intel oneDNN C++ JIT `2.16 ms`!**).
  4. **64-bit Short-Span `h_buf_fill_u32` (`runtime_ai_simd.vyn`):** Avoids `REP STOSD` startup penalty on short UI/tile spans (`B21` `0.41 ms -> 0.20 ms`).
  5. **Zero-Scan CSS Theme SSC (`std/css.vyn`) + AVX2 `str_find_byte` Quote-Jump HTML Parser (`std/html.vyn`):** Single `mem_set` SSC init + top-down `_css_node_dark_state` + AVX2 tag-end scan -> `B11` HTML5 DOM+CSS+Flexbox drops `8.09 ms -> 5.16 ms` (**beating C MSVC `6.24 ms`, achieving 30/30 on `suite_30`!**).
  6. **True-Leaf DDA Raycaster (`std/game2d.vyn`):** `g2_raycast_grid_dda` keeps cold OOB path inlined with zero call spills.
  7. **DO NOT Manually Unroll AXPY (`std/linalg.vyn`):** Keep canonical sequential `j += 1` `f64` loops so `loops_opt.vyn` auto-vectorizes to FMA3 (`VFMADD231PD`).
  8. **Wave 9 Zero-Copy AVX2 SplitMix + 32B Loop Alignment (`loops_simd.vyn`, `loops_opt.vyn`, `mc_relax.vyn`, `arm64.vyn`, `wasm.vyn`):** `v0_alias_lane` aliases `mut z := s` directly to `YMM1`/`YMM9`, schedules all 3 independent `VPMULUDQ` upfront, aligns loop entry to exact 32 bytes (`cg_align32_nop`), allows non-owned scalar `nk_var_decl` in 8× scalar pure-ALU unrolling, and fuses `(x >> k) & ushr64(-1, k)` to 1-instruction `LSR` (ARM64) / `i64.shr_u` (WASM32) -> **`fair_suite` 6/6 sweep over Rust (`splitmix20m` `10.83 ms` vs `11.82 ms`)**.

---

## 4. Live Verified `v1.2.6` (Wave 10–11) Benchmarks (Intel i5-10400F, Windows 10 x64)

| Suite | Result | Headline Speedup | Notes |
| :--- | :--- | :--- | :--- |
| **`fair_suite`** (9 langs, `n=7`) | **6/6 SWEEP vs C++20 & Rust** | **`5.58x` / `4.68x`** vs C++20 · **`3.03x` / `2.46x`** vs Rust | `-O3` `22.0 KB` (`15.6 ms` build); Wave 11 A/B min-of-5 `20.33 -> 20.25 ms` (`-0.39%`); `-Os --strip` `11.5 KB` (`1.54x`/`1.08x` vs Rust `-O3`) |
| **`suite_hard`** (7 langs, `n=5`) | **6/6 SWEEP vs Rust · 5/6 + `arx` exact tie vs C** | **`2.88x`** vs C · **`2.76x`** vs Rust | Wave 11 `-O3` **`19.0 KB`** (`19,456 B`, `-512 B`), `5 ms` build; Wave 11 A/B min-of-5 `12.50 -> 12.46 ms` (`-0.32%`: `nbody 1.87`, `matmul64 0.27`, `arx 6.05`, `dijkstra 0.84`, `knapsack 0.49`, `hashmap 2.94`) |
| **`suite_30`** (vs C MSVC) | **`30 / 30` SWEEP** | **`19.44x`** aggregate · **`9.67x`** GeoMean | Wave 11 A/B min-of-5 **`71.05 -> 68.71 ms` (`-3.29%`)** (`b10 -30.3%`, `b14 -25.7%`, `b20 -14.8%`, `b22 -9.7%`, `b26 -8.1%`); `-Os --strip` **`660,480 B`** (`-6,144 B` Win / `-9,328 B` Linux / `-4,780 B` macOS ARM64 `__text`); `leaks = 0` |
| **`py50_bench`** (vs Python 3.11) | **`16 / 16` SWEEP** | **`23.50x`** GeoMean · **`27.15x`** Median · **`3,221.7x`** Peak | Wave 11 A/B min-of-5 **`58.94 -> 56.67 ms` (`-3.85%`)** (`03_math_fsum -17.5%`, `08_scipy_special -15.4%`, `10_xgboost -15.4%`, `07_scipy_edt -9.3%`, `16_gym_cartpole -7.5%`, `09_scipy_kdtree -6.4%`); beats all 10 compiled C/C++/Cython/oneDNN extensions |

Full tables & JSON links: [`benchmarks/BENCHMARK_REPORT.md`](../../benchmarks/BENCHMARK_REPORT.md) · [`docs/specs/PY50_BENCHMARK_REPORT.md`](../specs/PY50_BENCHMARK_REPORT.md).

---

## 5. `std/` 230-Module Ecosystem & Symbol Namespace Rules

Because module merging uses a flat namespace, **every new module MUST prefix helpers** (`la_*`, `num_*`, `prob_*`, `bi_*`, `rat_*`, `df_*`, `stats_*`, `ml_*`, `os_auth_*`, `auth_*`, `redis_*`, `kv_*`, `dbp_*`, `lumina_*`, `s3d_*`, `svg_*`, `js_vm_*`, `tw_*`, `ui_aot_*`, `sec_*`, `swm_*`, `bt_*`, `ry_*`).

### Critical Lumina v4 / Chromium-Lite Web UI Invariants (`std/lumina.vyn`, `std/css.vyn`, `std/html.vyn`, `std/ui_*.vyn`, `std/gui.vyn`)
1. **`StyleCache` Stride = `114` (`std/css.vyn`):** Bitmask `bm` lives at slot `113`. Adding any `ComputedStyle` field MUST update all `style_cache_*` functions.
2. **Margin Sentinel = `-999999` (`std/css.vyn`):** Never `-1` (preserves negative margins `-m-*`).
3. **`line_height` Encoding:** `> 0` = px, `< 0` = unitless permille (`-1500` = `1.5×`), `0` = `1.45×`. Always resolve via `_layout_eff_line_height(fz, lh)`.
4. **`<option value>` & `selected` (`std/html.vyn`):** Store `value` in `extra_attrs`; `is_selected`/`opt_val_l` MUST run AFTER `_dom_capture_extra_attrs`.
5. **Inline Invoke Prefix (`std/ui_js.vyn`):** `"vyn.invoke("` = `11` bytes, `"window.vynInvoke("` = `17` bytes.
6. **Zero-Leak JS Arena Watermark (`std/ui_js_vm.vyn`):** Save `vm.val_count` BEFORE `_jvm_eval_args_to_slots` and restore after `js_vm_call_fn_slots` (`0` leaks over 500+ rAF frames).
7. **Lumina v4 Pit-of-Success & `lumina_verify`:** Build desktop apps with `lumina_workspace`, `"cmd:arg"` shorthand, `lumina_switch_view`, `lumina_switch_theme`, `lumina_toast`, `lumina_modal_*`, `lumina_table`, 12 WCAG-AA themes, 66 Lucide icons, and MUST pass **`lumina_verify`** (7 viewports `390..1920px` × 22 detectors incl. `E_DUPLICATE_ID`, `E_BAD_EVENT_HANDLER`).
8. **Anti-Crash / XSS Caps:** DOM `32,768` nodes, recursion `64`, JS fuel `50,000`, Direct2D COM surface LRU `16`, blocks `__proto__`/`constructor`/`createElement('script')`/`javascript:`/`vbscript:`/`data:text/html`.

---

## 6. WebAssembly 3.0 & Browser Engine Invariants (`compiler/backend/wasm*.vyn`, `docs/wasm-demo/`)

- **Targets & Flags:** `wasm32` (WASI Preview1 + SIMD128 + Bulk-Memory), `wasm32-web` (zero-WASI Browser/Edge + typed JS ABI), `--wasm-3` (`Relaxed SIMD` + `0x12`/`0x13` Tail Calls), `--wasm-threads` (`SharedArrayBuffer` shared `env.memory` + `0xFE` atomics), `--emit-js` (`.mjs` + `.d.ts`), `--emit-wit` (W3C Component Model `.wit`).
- **Self-Hosted Browser Compiler (`docs/wasm-demo/dist/`):** `vync.wasm` (`1,030,353` B), `vyn_studio.wasm` (`21,963` B), `vyn_studio_os.wasm` (`21,366` B), `vyn_studio_scalar.wasm` (`20,334` B), `vyn_threads.wasm` (`2,679` B) + `.mjs`/`.d.ts`/`.wit` — **13/13 artifacts verified `0` legacy brand bytes**, rebuilt via `docs/wasm-demo/build.ps1`.
- **Owned-Local Tracking:** `wc.state[224..255]` (`wst_owned_bits()`) 2048-bit mask prevents double-free/alias drop; `wasm_emit_block_val` handles `nk_block()` from `vynir_opt` dead-branch folding.
- **Browser Demo Security:** `docs/wasm-demo/app.js` uses `textContent`/`replaceChildren` only (`0` `.innerHTML` XSS sinks); `playground/index.html` enforces strict CSP with `#code=` auto-exec disabled.

---

## 7. Security Hardening & Compiler Soundness Ledger (NEVER Regress)

1. **Compiler & AST Soundness:**
   - Any AST walker handling `nk_unsafe_block()` MUST also handle `nk_block()` (emitted by `vynir_opt.vyn` dead-branch folding).
   - Guard boolean `op_or()` short-circuiting with `is_definitely_bool_expr_ax(cg, vars, lhs)`.
   - `PassMode::Indirect` (`pmode_indir() = 4`): promote indirect struct params only to callee-saved GPRs; snapshot mutable args in `emit_direct_fn_call`.
   - `compiler/linker/unix_bare.vyn`: Mach-O ad-hoc `LC_CODE_SIGNATURE` CodeDirectory uses `cd_id_len = 5` for `"vync\0"`.
   - `compiler/backend/gpu_spirv_simd.vyn`: always derive default kernel name length dynamically via `str_len("vyn_gpu_kernel")` (never hardcode byte length).
   - Cross-compile uses space-separated `--target linux-x64` / `--target macos-arm64` (never `--target=...`).
2. **Stdlib Security Guards:**
   - `std/http.vyn` (CWE-444): strict `\r\n\r\n`, reject bare-LF/obs-fold/TE+CL/duplicate CL, validate header names and `0 <= cl_val <= n - body_start`.
   - `std/redis.vyn` (CWE-190/400): `_redis_parse_i64_checked`, `64 MB` bulk cap, `524,288` array cap, depth `64`.
   - `std/db_pool.vyn` (CWE-89): `_sqlb_cols_ok` identifier check + auto-growing `SqlBuilder`.
   - `std/net.vyn` / `std/socket.vyn` / `std/tls.vyn` / `std/grpc.vyn`: single-resolution DNS-rebinding SSRF guards (`*_public`), WinHTTP TLS 1.2/1.3, 30s timeouts, `REDIRECT_POLICY_NEVER`, `ai_serve.vyn` 15s anti-Slowloris timeouts.
   - `std/uuid.vyn` / `std/os_auth.vyn` / `std/webview.vyn` / `std/sec_oracle.vyn`: OS CSPRNG (`BCryptGenRandom`/`getrandom`/`arc4random_buf`) + zeroize + POSIX shell metacharacter guards.
   - **Raw Allocation Null Checks (CWE-476):** Every `ffi_alloc`/`mem_alloc_aligned`/`ffi_cstr`/`ffi_wstr` MUST check `== 0` before writing and free partial allocs on failure.
   - **Constant-Time Crypto:** Always preserve `ct_eq_str` and constant-time MAC/JWT/Argon2id/TOTP comparisons.
   - **IDE & Installer Hardening:** `editors/vscode-vyn` uses zero-shell `vscode.ProcessExecution` + `workspace.isTrusted`; `install.sh`/`install.ps1` guard root/home deletion and verify `SHA256SUMS.txt`.

---

## 8. Critical Vyn Syntax & Agent Pitfalls

1. **Boolean & Reserved Keywords:** Use `and`, `or`, `not` (NEVER `&&`, `||`, `!`). NEVER name an identifier `pass` (`E0020`).
2. **Float Literals:** Decimal only (`0.000000000001` or `num_pow2_int(-40)`), NEVER scientific notation `1e-12` (`E0020`).
3. **Error Unions (`T ! i64`):** Unwrap via `or return`, `or return -1`, or `or fallback_expr` (NEVER `or { block }`).
4. **Wrapping Math (`--shield`):** Use `+%`, `-%`, `*%`, `ushr64` for hashes/PRNGs/SWAR/bit-hacks.
5. **Owned Slices from `StrVec`/`StrMap`:** Materialize independent strings via `"" + svec_get(...)` across mutations/moves.
6. **Struct & Raw Intrinsics:** Named args use `=` (`Point(x = 1, y = 2)`); pass `mut`/`move` explicitly; compute error strings BEFORE `*_free(move x)` (`E0201`); `ptr_read_u8(base, off)` takes 2 args inside `unsafe { ... }` (`E0503`).
7. **Python Patching Pitfall:** Use raw strings (`r"""..."""`) when generating `.vyn` escapes so `\"`/`\n`/`\r` aren't corrupted into `E0010`.

---

## 9. Standard Verification Commands

```powershell
# 1. Fast static JSON check (< 35 ms)
.\bin\vync.exe check --json path/to/file.vyn

# 2. Full regression, SEH, formal, fuzz & WASM gates
.\bin\vync.exe run tools/verify_gate.vyn -- --all
.\bin\vync.exe run tools/verify_gate.vyn -- --audit-seh=bin/vync.exe --strict-seh
.\bin\vync.exe run tools/alive_check.vyn
.\bin\vync.exe run tools/vynsmith_fuzz.vyn -- --vync=bin/vync.exe --count=20
node tests/wasm/run_all_wasm_tests.mjs

# 3. Repo hygiene, zero-legacy-brand & .vyn migration locks
python tools/check_repo_hygiene.py
python tools/migrate_to_vyn.py --verify

# 4. `vyn-anything` v1.2.6 porting harness
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- analyze <source_dir_or_file>
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- gate path/to/ported.vyn
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- speedup "<legacy_cmd>" path/to/ported.vyn 5
```
