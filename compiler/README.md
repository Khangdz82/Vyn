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
| [`mir/`](mir/) | `rustc_mir_build`, `rustc_mir_transform`, `miri` | `build`, `lower_str`, `opt`, `egraph`, `fusion_opt`, `llvm_passes`, `rattle_passes`, `validate`, `borrow_perceus`, `vectorize`, `regalloc`, `coroutine`, `miri`, [`opt/`](mir/opt/), [`autodiff/`](mir/autodiff/) |
| [`backend/x86_64/`](backend/x86_64/) | `rustc_codegen_ssa` (x86-64) | `mir_emit`, `mir_intr`, `asm`, `mc_{cfg,peephole,relax}`, `runtime_{core,ai_simd}`, [`legacy/`](backend/x86_64/legacy/) |
| [`backend/arm64/`](backend/arm64/) | `rustc_codegen_ssa` (AArch64) | `mir_emit`, `mir_intr`, `peephole`, `runtime`, `legacy_ast` |
| [`backend/rv64/`](backend/rv64/) | RISC-V 64 backend | `emit` |
| [`backend/wasm/`](backend/wasm/) | WebAssembly backend | `emit`, `opt`, `runtime`, `selfhost` |
| [`backend/gpu/`](backend/gpu/) | GPU compute/shader backends | `abi_gate`, `tile`, `metal_wgsl`, `spirv`, `spirv_simd`, `ptx` |
| [`linker/`](linker/) | Native object/exe linkers | `pe`, `unix_bare`, `obj_emit`, `debug_info` (DWARF5/PDB) |
| [`jit/`](jit/) | Incremental & W^X JIT | `core`, `dll_api`, `hot_swap`, `merkle_cache` (`.vyncache` / `.vyni`) |
| [`debug/`](debug/) | Omni Debugger | `dbg_{flags,emit,io,sym}`, `x86_disasm`, `expr_eval`, `os_native`, `omni_trace`, `tui_cli`, `dap_mcp` |
| [`security/`](security/) | Supply chain & SLSA-4 | `sha256`, `supply_chain`, `attest` |
| [`tooling/`](tooling/) | Package & IDE tooling | `vynpm`, `pkg_mcp`, `lsp_doc`, `span_patch` |

## Single-Pipeline x86-64 Backend (`compiler/backend/x86_64/`)

| File | Responsibility |
| :--- | :--- |
| `mir_emit.vyn` | Primary direct SSA MIR -> x86-64 backend (all `-O0..-Os`, dual-bank GPR+XMM, Win64 SEH, TCO) |
| `mir_intr.vyn` | MIR x86-64 string/I/O/OS intrinsics, large-frame `__chkstk` prologue & 2-slot returns |
| `asm.vyn` | Low-level x86-64 machine-code encoder & `CodegenCtx` |
| `mc_{cfg,peephole,relax}.vyn` | Post-emit machine-code CFG opt, peephole, branch relaxation & ICF |
| `runtime_{core,ai_simd}.vyn` | On-demand core & AVX2/AI runtime helpers |
| `legacy/{driver,expr,stmt,calls,intrinsics_*,reg_scan}.vyn` | Isolated fallback for non-MIR cold/special constructs (COM, `@extern_callback`, `@shield`, ADT) |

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
./vync_s3.exe build compiler/backend/wasm/selfhost.vyn --target wasm32-web --emit-js -o playground/vync_wasm/vync.wasm
```
