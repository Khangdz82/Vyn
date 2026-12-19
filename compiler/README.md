# Vyn Self-Hosted Compiler (`compiler/`)

100% pure-Vyn self-hosted compiler organized in Rust-style layered subsystems with [`main.vyn`](main.vyn) as the CLI driver.

## Subsystem Map

| Directory | Rust Equivalent | Modules |
| :--- | :--- | :--- |
| [`main.vyn`](main.vyn) | `rustc_driver` | CLI commands (`build`, `run`, `check`, `test`, `miri`, `fmt`, `doc`, `lsp`, `mcp`, `verify-attest`), module loader & pass pipeline |
| [`frontend/`](frontend/) | `rustc_ast`, `rustc_errors` | `ast`, `diagnostics` |
| [`frontend/parse/`](frontend/parse/) | `rustc_lexer`, `rustc_parse` | `unicode_guard`, `lexer`, `parser`, `expr`, `stmt`, `c_import` |
| [`frontend/expand/`](frontend/expand/) | `rustc_expand` | `derive_macro` (`@derive`, hygienic declarative `macro`) |
| [`frontend/hir/`](frontend/hir/) | `rustc_ast_lowering` | `lower_adt` (`enum`/`match`/`defer` + E0504 cap sandbox), `lower_closure`, `lower_polyglot`, `lower_effects` |
| [`sema/`](sema/) | `rustc_hir_analysis`, `rustc_const_eval` | `driver`, `const_eval`, `effects`, `limits`, `pass_registry` |
| [`sema/ty/`](sema/ty/) | `rustc_middle::ty`, `rustc_trait_selection`, `rustc_monomorphize`, `rustc_ty_utils::layout` | `types`, `layout`, `traits`, `generics`, `expr_check` |
| [`sema/borrow/`](sema/borrow/) | `rustc_borrowck` (NLL / Polonius / dropck) | `check`, `drop_check`, `lifetimes`, `summary`, `oracle` |
| [`sema/verify/`](sema/verify/) | Static safety gates | `smt`, `typestate`, `fortress`, `deadlock` |
| [`middle/mir/`](middle/mir/) | `rustc_mir_build`, `rustc_mir_transform`, `miri` | `build`, `opt`, `egraph`, `fusion_opt`, `rattle_passes`, `validate`, `borrow_perceus`, `vectorize`, `regalloc`, `coroutine`, `miri` |
| [`middle/opt/`](middle/opt/) | High-level & PGO opt | `vynir_opt`, `pgo_bolt`, `multiversion` |
| [`middle/autodiff/`](middle/autodiff/) | Differentiable IR | `fwd`, `rev`, `gpu` |
| [`codegen/`](codegen/) | `rustc_codegen_ssa` | `x86_asm`, `runtime_core`, `runtime_ai_simd`, `intrinsics_{core,domain}`, `calls`, [`x86_64/`](codegen/x86_64/), `mir_x86_64`, `mir_arm64`, `arm64*`, `rv64`, `mc_{cfg,peephole,relax}` |
| [`backend/`](backend/) | GPU & WASM backends | `gpu_{abi_gate,tile,metal_wgsl,spirv,spirv_simd,ptx}`, `wasm_{runtime,opt,selfhost}`, `wasm` |
| [`linker/`](linker/) | Native object/exe linkers | `pe`, `unix_bare`, `obj_emit`, `debug_info` (DWARF5/PDB) |
| [`jit/`](jit/) | Incremental & W^X JIT | `core`, `dll_api`, `hot_swap`, `merkle_cache` (`.vyncache` / `.vyni`) |
| [`debug/`](debug/) | Omni Debugger | `dbg_{flags,emit,io,sym}`, `x86_disasm`, `expr_eval`, `os_native`, `omni_trace`, `tui_cli`, `dap_mcp` |
| [`security/`](security/) | Supply chain & SLSA-4 | `sha256`, `supply_chain`, `attest` |
| [`tooling/`](tooling/) | Package & IDE tooling | `vynpm`, `pkg_mcp`, `lsp_doc`, `span_patch` |

## x86-64 Codegen Package (`compiler/codegen/x86_64/`)

| File | Responsibility |
| :--- | :--- |
| `reg_scan.vyn` | LValues, GPR/FPR promotion, AST pre-scan, 64-bit magic division & bounds analysis |
| `expr.vyn` | Integer/float/SIMD tree emitters, fused branches, COM/Perceus drops & `emit_expr_ax` |
| `stmt.vyn` | SoA `Table[T]` SIMD, CET-hardened jump tables, `emit_stmt_ax` & block emitters |
| `loops_simd.vyn` | AVX2/FMA3 auto-vectorizers (AXPY, DP-max, L2, N-body, for-range, Mandelbrot) |
| `loops_opt.vyn` | Safe RCE loops, packed 4x12/4x16 GEMM, blocked sieve, `emit_while_core_ax` & 4x unroller |
| `driver.vyn` | `compile_single_fn_ax`, `@extern_callback` trampolines, reachability DCE & `compile_module_x86_64_v7` |

## Verification & Bootstrap

```bash
# Static check (< 1s)
./bin/vync.exe check compiler/main.vyn

# 3-stage deterministic bootstrap (must satisfy SHA256(s2) == SHA256(s3))
./bin/vync.exe build compiler/main.vyn -Os -o vync_s1.exe
./vync_s1.exe  build compiler/main.vyn -Os -o vync_s2.exe
./vync_s2.exe  build compiler/main.vyn -Os -o vync_s3.exe

# Auxiliary entry points
./vync_s3.exe build compiler/jit/dll_api.vyn --shared -Os -o bin/vync_jit.dll
./vync_s3.exe build compiler/backend/wasm_selfhost.vyn --target wasm32-web --emit-js -o playground/vync_wasm/vync.wasm
```
