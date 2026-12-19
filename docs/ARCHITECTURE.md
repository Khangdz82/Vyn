# Vyn Repository & Compiler Architecture (`v1.2.7`)

## Top-Level Layout

```text
.
├── compiler/        # Self-hosted pure-Vyn compiler (74 files, 117,596 LOC, 9 subsystems, max <= 4.3k LOC/file)
├── std/             # Pure-Vyn standard library (229 modules: 179 core + 50 std/py, 142,491 LOC)
├── tests/           # Compiler & runtime verification (171 pass, 172 fail_compile, wasm, audit, fixtures)
├── benchmarks/      # Reproducible multi-language & ecosystem benchmark suites (7 suites)
├── examples/        # Runnable demos organized by domain (hello.vyn, basics, ui, systems, integrations)
├── tools/           # Self-hosted verification gates (verify_gate, alive_check, check_repo_hygiene, packaging)
├── docs/            # Specifications, architecture, guides/, specs/, wasm-demo/, internal/
├── playground/      # Browser WASM playgrounds (index.html, vync_wasm/)
├── editors/         # VS Code extension & Tree-sitter grammar
├── packaging/       # Homebrew & Scoop manifests
└── bin/             # Multi-OS bootstrap compiler binaries & vync_jit.dll
```

## Compiler Pipeline (`compiler/`)

Compilation flows strictly left-to-right across 9 isolated subsystems driven by [`compiler/main.vyn`](../compiler/main.vyn):

```text
Source (.vyn/.h)
  │
  ▼  1. compiler/frontend/     ast, diagnostics, parse/{lexer,parser,expr,stmt,c_import}, expand/, hir/
  ▼  2. compiler/sema/         driver, const_eval, effects, pass_registry, ty/, borrow/, verify/
  ▼  3. compiler/mir/          build, lower_str, opt, egraph, fusion_opt, vectorize, regalloc, borrow_perceus, coroutine, miri, opt/, autodiff/
  ▼  4. compiler/backend/      x86_64/{mir_emit,mir_intr,asm,mc_*,runtime_*,legacy/}, arm64/{mir_emit,mir_intr,peephole,runtime,legacy_ast}, rv64/, wasm/, gpu/
  ▼  5. compiler/linker/       pe (Win64 PE32+/COFF), unix_bare (ELF64 Static-PIE/Mach-O/Multiboot2), debug_info (DWARF5/PDB)
  │
  ├── compiler/jit/            core (W^X RAM JIT), dll_api (vync_jit.dll), hot_swap, merkle_cache
  ├── compiler/security/       sha256 (shared FIPS 180-4), supply_chain (Lock-v2, CycloneDX SBOM), attest (Ed25519 SLSA-4)
  └── compiler/tooling/        vynpm (sandboxed pkg mgr), pkg_mcp (MCP server), lsp_doc (LSP/fmt/doc), span_patch
```

## Architectural Invariants

1. **Zero external build toolchains:** `compiler/main.vyn` self-hosts directly to native machine code across 14 targets (`win-x64`, `linux-x64`, `linux-arm64`, `macos-arm64`, `macos-x64`, `wasm32`, `wasm32-web`, `unikernel-x64`, `freestanding-x64`, `freestanding-riscv64`, `spirv`, `ptx`, `metal`, `wgsl`).
2. **Modular file-size ceiling:** No file under `compiler/**/*.vyn` may exceed `4,800` LOC (enforced in CI by `tools/check_repo_hygiene.py`).
3. **Deterministic 3-stage bootstrap:** Any change to `compiler/` must satisfy `SHA256(Stage2) == SHA256(Stage3)` plus `tools/verify_gate.vyn --strict-seh` and `tools/alive_check.vyn`.
4. **Stable public stdlib paths:** All `std/*.vyn` and `std/py/*.vyn` import paths (`use std::*`) remain backward-compatible; see [`std/README.md`](../std/README.md) for domain grouping.
5. **Domain-prefixed test naming:** Every test in `tests/pass/` and `tests/fail_compile/` uses collision-free `<domain>_<case>[_eNNNN].vyn` naming; non-`.vyn` fixtures live in `tests/fixtures/`.
6. **Automated enforcement:** `python tools/check_repo_hygiene.py` enforces link integrity, manifest/version parity, benchmark security (no `shell=True`), and directory/size invariants in CI.
