# MEMORY.md — Persistent Architecture, Compiler, `VynIR`/`VynMIR`, Perceus, Perf & Security Reference (`vync` v1.2.6)

> Canonical engineering memory bank for **Humans** and **AI Coding Agents** working on the Vyn compiler (`compiler/`), standard library (`std/`), `vyn-anything` porting suite, Lumina v4 UI, WebAssembly 3.0 Studio, and native applications.

---

## 1. Golden Project Invariants (`vync v1.2.6`)

1. **100% Pure Vyn Self-Hosting & Zero Legacy Brand Drift:**
   - Every compiler module ([`compiler/`](../../compiler/) — **`102` files**, every file `<= 4,797` LOC, organized in **Rust-style layered subsystems**) and standard library module ([`std/`](../../std/) — **`310` files: `250` core `std/*.vyn` + `60` `std/py/*.vyn`**) is 100% pure `.vyn` with zero LLVM/GCC/Clang/MSVC/Python/Node runtime or build dependencies and **zero build/run temp garbage**.
   - **Zero Legacy Brand Lock:** Enforced permanently by `tools/check_repo_hygiene.py` (`check_no_legacy_brand`) — `0` legacy brand tokens across tracked filenames, source/docs, `bin/vync*`, and `docs/wasm-demo/dist/*`. Canonical repo URL: `https://github.com/Khangdz82/Vyn`, Live Studio: `https://khangdz82.github.io/Vyn/`.
2. **Deterministic 3-Stage Bootstrap Gate (`vync v1.2.6`, `master` `bb6bc4d`):** Any edit to `compiler/**/*.vyn` MUST pass:
   ```powershell
   .\bin\vync.exe build compiler/main.vyn -Os -o s1.exe
   .\s1.exe build compiler/main.vyn -Os --verify-ir -o s2.exe
   .\s2.exe build compiler/main.vyn -Os --verify-ir -o s3.exe
   ```
   - Verified `-Os --verify-ir` (`4,029` fns, `113,560` BBs, `853,279` SSA insts, **`0` IR errors**, `722,400` MIR+E-Graph rewrites, `12,273` RegAlloc spills down `-80.8%` from `63,894`): `SHA256(s2.exe) == SHA256(s3.exe) == SHA256(bin/vync.exe) = 90825793DCC61D0DF507EA41BBE0C42B171716379078EEECD141D6D0721B6AE9` (`3,477,504` B `win-x64`, `~2.85s` self-host build; `0 S1` across `3,039` Win64 SEH `RUNTIME_FUNCTION`s, `159` unique UNWIND_INFOs).
   - Cross-compiled & JIT artifacts (rebuilt from deterministic Stage 3 `s3.exe`):
     - `bin/vync_jit.dll`: `2,204,160` B (`SHA256=0722B17F60DBA53CC7E7ADDACD5B3A952E3A9786A783D1D730EB9E6739082812`)
     - `bin/vync-linux-x64`: `3,429,720` B (`SHA256=C021FE287593871C819CAC86C0480B52BB67687DB6AEE4F451C3039F2DA7389B`)
     - `bin/vync-macos-arm64`: `4,045,664` B (`SHA256=A3AD39FBEA881FA97818B437E495B6C2B98575AAA13CE40B103FD167A6874131`)
3. **Full Regression & Verification Gate:**
   - [`tests/pass/*.vyn`](../../tests/pass/): **`291 / 291`** pass (verified via `verify_gate.vyn` + `strict_gate.vyn -- --exec --repro`, `findings=0`, incl. all Rust-parity & architecture upgrade suites, 25 GPUI D3D11 suites serialized post-shard, and 51 wired security `@test`s).
   - [`tests/fail_compile/*.vyn`](../../tests/fail_compile/): **`429 / 429`** rejected with exact `E0xxx` enforcement & zero compiler crashes (`rc!=101`), locked verbatim (`code@line:col`, emission order) in `tests/fail_compile.lock`.
   - [`tests/wasm/run_all_wasm_tests.mjs`](../../tests/wasm/run_all_wasm_tests.mjs): **`230 / 230`** WebAssembly 3.0 suites (6/6 dedicated + 224/224 portable stdlib/test suites, incl. `ui_gpui_code_dock_term_suite.vyn` & `ui_gpui_canvas_widgets_pro_suite.vyn`).
   - **1.1M+ Vibe-Safe Stress, Security & Leak Suite (Pure Vyn):** `1,100,000` real cases × 2 configs (`-O2 --shield` `17.0s`, Final RSS `54.8 MB`, Cat 1 RSS delta `+16 KB`; `-O3` `12.5s`, Cat 1 RSS delta `+40 KB`) -> **`2,200,000` executions, `0` fails**.
   - **VynProbe `vyn_check` (`security_audit` + `review`):** **`674 / 674`** files across `compiler/` (97), `std/` (303), `tools/` (8), `tests/pass/` (266) -> **`APPROVED_100%` (`100/100`, `0` C/H/M/L bugs)**.
   - **International Security & Compliance Automated Test Suites (`tests/audit/cert_*.vyn`, `156 / 156 PASS`):** Pillar 1 NIST FIPS/RFC/PQC KATs (`77/77`), Pillar 2 OWASP ASVS/CWE/Protocol/LLM/Fuzz (`41/41`), Pillar 3 `--shield` FIPS 140-3 Dudect / PCI-DSS / Win64 CFG+CET+W^X / Compiler Gates / Self-SAST (`38/38`).
   - Formal & differential gates: `--verify-ir` (`0` errors), `tools/alive_check.vyn` (6-config bit-exact `hash=8119821331704840619`), `tools/vynsmith_fuzz.vyn` (**`100/100 × 6` configs = `600` builds+runs**), `--gpu-abi-gate`, `--strict-seh`, `python tools/check_repo_hygiene.py` (`0` errors), `python tools/migrate_to_vyn.py --verify`.

---

## 2. Rust-Layered Compiler Architecture (`compiler/` — 102 Files, 10 Subsystems)

| Subsystem | Files | Key Modules & Responsibilities |
| :--- | ---: | :--- |
| **Root Driver** | 1 | `main.vyn` — CLI (`check`, `run`, `build`, `test`, `miri`, `fmt`, `doc`, `lsp`, `repl`, `mcp`, `hot-compile`, `targets`, `init/add/remove/audit`), O(1) decl-dedup module loader, geometric 2x probe buffer, `--` runtime arg forwarding, `.map` emitter |
| **`frontend/`** | 12 | `ast.vyn` + `diagnostics.vyn` (`E0001..E0838`, `--json`); `parse/{lexer,parser,expr,stmt,c_import}.vyn` (max depth `256`, concrete specialized `impl Trait for Box[T]` mangling); `expand/derive_macro.vyn` (`@derive`, hygienic declarative `macro`, runs before HIR lowering); `hir/{lower_adt,lower_closure,lower_polyglot,lower_effects}.vyn` (`enum`/niche/`match`/`defer` + E0504 hash-indexed cap sandbox, closures, lists, effects) |
| **`sema/`** | 17 | `driver.vyn` (master orchestrator, early `bt_diag_ring_ensure(sym)`), `const_eval.vyn` (`E0604`, O(1) `sym_find_fn_idx`), `effects.vyn` (`E0501`–`E0602`), `pass_registry.vyn`; `ty/{types,layout,traits,generics,expr_check}.vyn` (`LayoutTable`, blankets, assoc types, concrete generic trait impls, enum payload `Send`/`Sync`, `dyn Trait` object-safety & upcasting); `borrow/{check,drop_check,lifetimes,summary,oracle}.vyn` (NLL/Polonius `E0201`–`E0216`, explicit `'a` BFS outlives `E0101`–`E0102`, RAII `Drop`/dropck `E0806`–`E0810`, full-depth field-chain aliasing); `verify/{smt,typestate,fortress,deadlock}.vyn` |
| **`middle/`** | 15 | `mir/{build,opt,egraph,fusion_opt,borrow_perceus,vectorize,regalloc,coroutine,miri}.vyn` (O(1) callee lookup, `op_wrap_add`+`len()` RCE, pre-loop LICM, Rules 3/4 E-Graph extraction, alias-sound `borrow_perceus`, O(I) SLP/loop vectorizer, `mir_regalloc_v3` with local liveness spill-slot reuse & last-use coalescing, zero-state await-free inline coroutine CF, Miri-v2 Tree Borrows per-`aid` index + MIR cache); `opt/{vynir_opt,pgo_bolt,multiversion}.vyn`; `autodiff/{fwd,rev,gpu}.vyn` |
| **`codegen/`** | 21 | `x86_asm.vyn` (`data_off_ai_pool_lock=0x180`, `data_off_slab_lock=0x200`, `data_off_mt_active=0x204`), `runtime_core.vyn` (15-class O(1) slab up to 2 MB + `--shield` Zero-on-Free + Safe-Linking + PIE stack backtrace), `runtime_ai_simd.vyn` (Dekker physical-core AI pool + 2D-sharded `KC=48` 2x-unrolled FMA3 GEMM + fast `h_buf_fill_u32`), `intrinsics_{core,domain}.vyn`, `calls.vyn`, `x86_64/{driver,expr,stmt,reg_scan,loops_opt,loops_simd}.vyn`, `mc_{cfg,peephole,relax}.vyn`, `mir_{x86_64,arm64}.vyn`, `arm64*.vyn` (incl. native AArch64 `bswap32`/`rotl32`/`rotr32`), `rv64.vyn` |
| **`backend/`** | 10 | `wasm.vyn` / `wasm_runtime.vyn` / `wasm_opt.vyn` / `wasm_selfhost.vyn` (WASM 3.0 `Relaxed SIMD`, `Tail Calls`, `0xFE` Atomics, `--emit-js`, `--emit-wit`, `vync.wasm`), `gpu_abi_gate.vyn` (`@repr(std430)`), `gpu_spirv*.vyn` (Vulkan 1.3), `gpu_ptx.vyn`, `gpu_metal_wgsl.vyn`, `gpu_tile.vyn` |
| **`linker/`** | 4 | `pe.vyn` (Win64 `PE32+` `.exe`/`.dll`/`.pyd`, `.idata`, `.edata`, `.pdata` SEH, strict `W^X`, real Control Flow Guard `0xC560` + `IMAGE_LOAD_CONFIG_DIRECTORY64` + `GFIDS` + `.reloc`, `CETCOMPAT`), `unix_bare.vyn` (Linux Static-PIE `ELF64`, macOS `Mach-O 64` 16 KB aligned + native `LC_CODE_SIGNATURE` with `cd_id_len=5` `"vync\0"`, Multiboot2), `debug_info.vyn` (`DWARF5`/`PDB`) |
| **`jit/`** | 4 | `core.vyn` (15-class slab drain in `jit_wx_free_slab` with `--shield` Safe-Linking demangle, `W^X` JIT), `dll_api.vyn` (`bin/vync_jit.dll`), `hot_swap.vyn`, `merkle_cache.vyn` |
| **`security/`** | 3 | `sha256.vyn` (FIPS 180-4), `supply_chain.vyn` (Lockfile v2, CycloneDX v1.5 SBOM), `attest.vyn` (Ed25519 SLSA-4 attestation `E0726`–`E0727` + CWE-226 key/nonce wipe) |
| **`tooling/`** | 4 | `vynpm.vyn` (`vyn.toml`/`vyn.lock`, symlink & fail-closed hashing), `pkg_mcp.vyn` (22-tool JSON-RPC MCP server + `vync fmt`/`doc`/`advise`), `lsp_doc.vyn` (semantic LSP), `span_patch.vyn` (`vync hot-compile`) |
| **`debug/`** | 10 | `os_native.vyn`, `omni_trace.vyn`, `dap_mcp.vyn`, `tui_cli.vyn`, `expr_eval.vyn`, `x86_disasm.vyn`, `dbg_sym.vyn`, `dbg_emit.vyn`, `dbg_io.vyn`, `dbg_flags.vyn` (Omni-Debugger `vyndbg` v1.2.6, Time-Travel, Whyline, DAP + 4 AI-MCP debug tools, `@secret` CWE-200 redaction) |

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
   - **`.data` Layout Reservation (`x86_asm.vyn`):** `0x38` = Win64 CFG `SecurityCookie`, `0x40..0x15F` = `h_par_soa_worker`, **`0x180..0x1BF` = `data_off_ai_pool_lock()`** (64B aligned, NEVER `0x38` or `0x1D0`!), `0x1C0..0x1D7` = `@frame_arena` (`0x1D0` is capacity), `0x1E0` = `vram_cache_slot`, `0x200..0x317` = 15-class slab allocator.
   - **`nk_or_return()` Slot 4 (`cblk`) Rule:** Every AST walker (`syntax_v2.vyn`, `perceus.vyn`, `smt.vyn`, `typestate.vyn`, `deadlock.vyn`, `fortress.vyn`, `attest.vyn`) MUST scan slot 4 (`ast_get(nodes, nid, 4)`) where `defer` cleanup blocks attach.
   - **Borrow / Sema V8 Soundness Locks (`tests/fail_compile/*_v8_*.vyn`):** Keep `smt_node_preserves_buf_param` fail-closed on alias mutators (C1); `smt_set_lo`/`hi` must preserve `i64::MIN`/`MAX` singletons without false `UNSAT`; `borrow.vyn` must enforce `mpm != apm` + `sub_moves` branch snapshots (H1), hybrid `ok`/struct/tuple/`or return` `E0207` (C3–C4) while allowing direct owned `ByteBuf`/`IntBuf` returns (`frame_arena_basic`), and `drop_borrow.vyn` must reject composite Drop field moves & loop-`continue` outer-Drop moves (`E0806`).
   - **Omni-Debugger `@secret` & Sandbox Invariants (`compiler/debug/`):** Cross-frame RBP-walk redaction (`OevalCtx.regs[20..22]`) across `disassemble`, time-travel GPRs, `variables`, and watchpoints; MCP sandbox (`ctrl[26] >= 2`) blocks `tele`/`w`/`rw`/`b *addr` and detaches Win64 stdout (`ctrl[26] >= 1`); `odbg_is_safe_source_path` enforces `.vyn` + rejects Windows DOS devices (`CON.vyn`..`LPT9`).
   - **Rust-Parity & Layered Architecture Invariants (`50ef4d2`..`bb6bc4d`):**
     - `sema/driver.vyn` MUST call `bt_diag_ring_ensure(sym)` before building `s_meta_base`/`f_meta_base` so early `E0101`/`E0412` never clobber `sym` field tables into `@1:1`.
     - `main.vyn` & `wasm_selfhost.vyn` MUST run `bt_derive_macro_prepare` BEFORE `polyglot_lower_program` and `bt_effects_lower_program`.
     - `std/no_alloc_core.vyn` owns `ord_relaxed..ord_seq_cst` & `unsafe fn atomic_{load,store}_ord`; `std/safe_sync.vyn` MUST route `SafeAtomicI64`/`SafeAtomicBool` through them (`order >= ord_seq_cst()` -> `atomic_store_i64` SeqCst, `< 4` -> `atomic_store_rel_i64`) so Miri-v2 `E0824` validates ordering.
     - `merkle_cache.vyn` MUST normalize `pmode_indir`/`pmode_mut_indir` via `mk_norm_pmode` so pre- and post-`mark_indirect_struct_params_ax` layout salts match.
     - `std/gpui_stream.vyn` uses `D3D11_USAGE_DEFAULT` + `UpdateSubresource` (slot 48) for BGRA video rings (avoids NVIDIA 235-frame `Map(WRITE_DISCARD)` rename-ring stalls); `tools/strict_gate.vyn` runs `ui_gpui_*` serially post-shard to avoid DXBC cache / GPU contention races.
2. **Stdlib Security & Zero-Leak Guards:**
   - **Zero Temp-`str` Leaks on Hot Crypto/Auth/WS Paths:** Avoid discarding `buf_to_owned_str` / `str_from_i64` / `+` temporaries inside verification helpers (`hmac_sha256_verify`, `totp_verify`, `jwt_verify_*`, `oauth2_pkce_*`, `argon2id_hash_new`, `ws_accept_key`); format into a local `ByteBuf`, slice with `buf_slice_str`, wipe (`_crypto_wipe_buf`), and `buf_free` (`0 B` leaked/call, eliminates CWE-316 residue).
   - **ARM64 Portable Crypto:** `std/auth.vyn`, `std/mysql.vyn`, `std/crypto.vyn` use portable bit-ops + native AArch64 `bswap32`/`rotl32`/`rotr32` (`REV`/`RORV`) so TOTP/SHA-1/SHA-256 never zero-collapse on ARM64.
   - **Test Harness (`tools/verify_gate.vyn`, `tools/vyn_test_runner.vyn`):** Always detect `fn main(` via `_vg_has_top_level_main` (brace-depth 0 outside strings/comments), never raw `str_contains(src, "fn main(")`.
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

# 2. Full regression, SEH, GPU/ABI, formal, fuzz & WASM gates
.\bin\vync.exe run tools/verify_gate.vyn
.\bin\vync.exe run tools/verify_gate.vyn -- --gpu-abi-gate
.\bin\vync.exe run tools/verify_gate.vyn -- --audit-seh=bin/vync.exe --strict-seh
.\bin\vync.exe run tools/verify_gate.vyn -- --audit-seh=bin/vync_jit.dll --strict-seh
.\bin\vync.exe run tools/alive_check.vyn
.\bin\vync.exe run tools/vynsmith_fuzz.vyn -- --vync=bin/vync.exe --count=100
node tests/wasm/run_all_wasm_tests.mjs

# 3. Repo hygiene, zero-legacy-brand & .vyn migration locks
python tools/check_repo_hygiene.py
python tools/migrate_to_vyn.py --verify

# 4. `vyn-anything` v1.2.6 porting harness
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- analyze <source_dir_or_file>
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- gate path/to/ported.vyn
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- speedup "<legacy_cmd>" path/to/ported.vyn 5
```

---

## 10. Progress & Hardening Ledger (as of `master` `bb6bc4d`)

### Completed Milestones
- **Rust-Parity Integration & Rust-Layered Architecture Upgrade (`50ef4d2` -> `4101480` -> `bb6bc4d`):**
  - Reviewed and hardened `feat/rust-parity` (7 commits `ebfa901..d24d64c`: `dyn Trait` fat pointers + supertrait upcasting, explicit `'a` lifetimes & Polonius CFG loans, `@derive` + hygienic declarative `macro`, true union & multi-level enum niche, MIR coroutines, SLP/loop auto-vectorizer, Miri-v2 Tree Borrows, `.vyni` v2, `std/no_alloc_core`, `std/alloc`, `std/safe_sync`), fixed all CRITICAL/HIGH/MEDIUM audit + 48 SG33/SG34/SG35 findings, and merged into `master` (`50ef4d2`; `0` unmerged branches remaining).
  - Reorganized `compiler/` into Rust-style sub-layers (`41` `git mv` renames, `0` circular imports, deleted dead `compiler/middle/async_sm.vyn`, replaced `syntax_v2.vyn` with `frontend/hir/lower_adt.vyn`, moved `comptime` -> `sema/const_eval.vyn` and `ty_layout` -> `sema/ty/layout.vyn`).
  - Eliminated P0 soundness & performance bottlenecks across Stdlib, Frontend, Sema, MIR, RegAlloc, Codegen, ICF, and Merkle Cache: self-host `bin/vync.exe` build `4,415 ms -> 2,853 ms` (`-35.4%`), `s2 --verify-ir` `8,704 ms -> 5,209 ms` (`-40.2%`), `SSA RegAlloc spills` `63,894 -> 12,273` (`-80.8%`), `bin/vync.exe` size `-53.2 KB`, `verify_gate` `160.8s -> 109.0s` (`-32.2%`), `strict_gate --exec --repro` `findings=0`, `verify_gate` `291/291` + `429/429`, `SEH` `0 S1`, `Alive2` `PASS`, `hygiene` `0 errors`.
- **Branch Unification (`5363d9f` -> `1286d3b` -> `aeb09d0` -> `4e3cda9`):** Merged `feat/borrow-verify-diag-v4` (Borrow V4–V7.1, RAII Drop, Deadlock `E0838`, Fortress, SMT, Typestate) + `audit/full-code-review` (400/405 remediations) cleanly into `master` with `0` unmerged branches remaining (`git branch --no-merged master` empty).
- **Architecture Standardization:** Extracted `compiler/sema/borrow_oracle.vyn` (`786` LOC) -> all `97/97` `compiler/**/*.vyn` files `<= 4,788` LOC (`< 4,800` hygiene cap), `0` hygiene errors, `0` legacy `.ax`/brand drift.
- **Deep Red-Team Hardening & Leak Elimination (`aeb09d0`):**
  - Closed **16 compiler/sema soundness bypasses** (`C1–C6`, `H1–H9`, `E0504`) + locked with 16 permanent `tests/fail_compile/*_v8_*.vyn` tests + C1 `-O3` runtime OOB trap proof (`rc=101`).
  - Fixed **18 codegen/MIR/JIT/linker/security/tooling defects** (`.data + 0x180` AI spinlock, Unix `--shield` OOB, AArch64 `bswap32`/`rotl32`/`rotr32` + `nk_table_alloc`, WASM/x86 tensor CWE-190/OOB, `ushr64 >= 64`, JIT Safe-Linking demangle, SLSA-4 `nk_or_return` + Ed25519 nonce wipe, Lockfile v2 dup key, PDB/DWARF count validation, MCP/vynpm fail-closed).
  - Fixed **13 Omni-Debugger v2 defects** (4 `@secret` CWE-200 bypasses, MCP sandbox + Win64 detached launch, CWE-22/DOS devices, OOB/overflow/DLL leaks/ANSI) + 39/39 debugger `@test`s passing (28/28 under `--shield` & WASM).
  - Fixed **47+ stdlib bugs + 8 temp-`str` heap leaks** (`std/{crypto,auth,jwt,ws}.vyn`, cutting 1.1M suite Final RSS `94.1 MB -> 54.8 MB`, `-41.8%`) + locked with `tests/pass/sec_vibe_safe_audit_v5_regression.vyn` (12/12 PASS on Win64 & standalone WASI).
  - Fixed **10 silent-pass test suites** (51 skipped security `@test`s + 3 void `main()`s + 2 `DomTree` leaks) and `verify_gate.vyn`/`vyn_test_runner.vyn` top-level `fn main(` detection (restoring 5 GPUI `@test`s).
- **Full Verification Proof on Deterministic Stage 3 `bin/*`:** `S2 == S3` (`0` IR errors), `verify_gate` `266/266` + `395/395` (`661/661`), WASM `227/227`, VynSmith `100/100 × 6`, Alive2 `PASS`, strict SEH (`vync.exe` + `vync_jit.dll`), GPU/ABI `PASS`, `1,100,000` cases × 2 (`-O2 --shield` & `-O3`, `0` fails), `vyn_check` `674/674` `APPROVED_100%`.

### Pending Next Steps (Prioritized Backlog)
1. **MIR Coverage & SSA Phi Mem2Reg:** Implement true SSA Phi (`mop_blk_arg`) in `compiler/middle/mir/opt.vyn::mir_pass_mem2reg`, lower `mop_stack_buf`/`T ! E`/`dyn Trait`/`str` expressions & ARM64 `pmode_indir` natively in MIR to raise MIR codegen coverage and cut remaining AST fallbacks.
2. **Single Unified `LayoutTable`:** Consolidate remaining `sym[36]`/`raw_type_info`/`ct_layout_typespec` layout paths into `compiler/sema/ty/layout.vyn` and expand enum niche optimization to `ty_niche_null_ptr` / `ty_niche_str_len`.
3. **Workspace Hygiene & LOC Headroom:** Prune stale merged local worktrees (`Languague-{anti-crack,borrow-v4,code-review,dbg-v2,egraph-rules,gpui-fix,prodfix,rust-parity}`) and merged local branches when ready; split `compiler/codegen/x86_64/expr.vyn` (`4,797/4,800` LOC) before adding new x86-64 AST features.
4. **ARM64 & WASI Parity:** Implement `emit_test_runner_entry` (`@test` / `vync test`) on ARM64; delegate `odbg_remove_file` (`compiler/debug/dbg_io.vyn`) to `sys_fs_remove` for WASI temp cleanup.
