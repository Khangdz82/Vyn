---
name: vyn-anything
description: Autonomous, zero-drift, 10x+ speedup code migration & porting engine from ANY language (Python/NumPy/Pandas/Scikit-Learn, Rust, C/C++, Go, Java, TypeScript/Node.js, C#, Ruby, PHP, Kotlin, Swift, Zig, Lua) into 100% Pure Vyn (`.vyn` v1.2.7). Activate whenever the user asks to port, rewrite, translate, migrate, or accelerate code/repos into Vyn.
---

# `vyn-anything` v1.2.7 — Zero-Drift, 10x-Speedup Universal Porting Engine (`vync` v1.2.7)

Deterministic **8-Stage Measure-First Porting Pipeline** (`ISOLATE -> ANALYZE -> RECORD -> BRIDGE -> PORT -> VERIFY -> LIFT -> SEAL`) backed by Vyn's **native `std/*.vyn` + `std/py/*.vyn` modules** (live count in `AGENTS.md`), `VynIR` (`-O2`/`-O3`/`-Os`, `SRoA`, `MagicDiv`, `RCE`, `Auto-SIMD` AVX2/NEON/WASM), Perceus 0-GC ownership verifier, and `--shield` runtime safety traps.

**Non-Negotiable Guarantees:**
1. **Zero Code/Logic Corruption:** Legacy files stay **100% untouched** on an isolated branch; Vyn code lives in a dedicated target path until all gates pass.
2. **100% Logic Parity:** Every port is proven bit-for-bit (or documented IEEE-754 `eps`) against a Golden I/O Oracle covering happy paths, boundaries, and error cases.
3. **10x+ Speedup Discipline:** Optimization (`LIFT`) happens **only after** 100% parity passes, and **re-proves parity after every optimization** while measuring real wall-clock speedup.

## Reference Guides (Read On Demand)
- [143-Module Ecosystem Mapping](references/stdlib_map_143.md) — Exact 1-to-1 lookup from Python, Rust, C/C++, Go, Java, TS/JS, and systems libraries to `std::*`.
- [100% Logic Parity & Semantic Traps](references/parity_and_semantics.md) — Division/modulo (`//`, `%`), IEEE-754 floats, UTF-8 vs UTF-16, overflow, error codes, and Golden Oracle spec.
- [10x–200x Speedup Playbook](references/perf_10x_playbook.md) — SoA arenas, zero-alloc loops, `VynIR` `-O3` Auto-SIMD/RCE/SRoA, $O(N)$ radix, and benchmark-reverify protocol.
- [Porting from Python / Data Science](references/from_python_ds.md) — `NumPy`/`SciPy`/`Pandas`/`Polars`/`Statsmodels`/`Scikit-Learn` -> `std::numpy`, `std::linalg`, `std::dataframe`, `std::stats`, `std::ml`, `std::sklearn`.
- [Porting from Rust & C/C++](references/from_rust_cpp.md) — Borrow-checker/RAII/Templates/SIMD/FFI -> Perceus `move`, flat arenas, generics `[T]`, `VynIR` Auto-SIMD, `std::ffi`.
- [Porting from Go, Java & TypeScript](references/from_go_java_ts.md) — Goroutines/Streams/Express/JWT/SQL/Redis/gRPC -> `std::web`, `std::auth`, `std::db_pool`, `std::redis`, `std::kv_acid`, `std::grpc`.
- **Mandatory Contract:** Always obey [`.agents/rules/vyn-porting-rules.md`](../../rules/vyn-porting-rules.md).
- **MCP Lookup:** Query `vyn_port_guide`, `vyn_docs`, `vyn_check`, `vyn_fix` via `vync mcp`.

---

## The 8-Stage `vyn-anything` Workflow

### Stage 0 — `ISOLATE` (Zero-Corruption Git & Workspace Safety)
Before touching a single line of code:
1. Create a dedicated local branch: `git checkout -b port/<module-or-repo>-to-vyn`.
2. **Never overwrite or delete legacy source files in place.** Treat the legacy repo and its test suite as a read-only Ground-Truth Oracle.
3. Place ported Vyn modules in a clean directory (e.g., `vyn_port/` or `<pkg>_vyn/`) and record golden artifacts in `vyn_port/oracles/` (remove temporary scratch outputs before final commit).

### Stage 1 — `ANALYZE` (Recursive DAG, Dependency & Semantic-Risk Audit)
Run the pure-Vyn recursive analyzer on the target file or directory:
```powershell
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- analyze <source_dir_or_file>
```
1. Inventory all source files, LOC, entry points, external dependencies, I/O/FFI seams, and concurrency primitives.
2. Order modules **bottom-up** (DAG topological order):
   `Pure types & math leaves -> Data structures & codecs -> Parsers & business logic -> Storage & networking -> CLI / Server / GUI entrypoint`.
3. Map every external package to Vyn's **built-in `std::*` modules** (see [stdlib_map_143.md](references/stdlib_map_143.md) and [`docs/specs/PY50_CATALOG.md`](../../../docs/specs/PY50_CATALOG.md)) (`0` Python/Node/C helper fallbacks allowed).
4. Tag every **Semantic Risk** upfront using [parity_and_semantics.md](references/parity_and_semantics.md) (e.g., Python `//`/`%` on negatives, JS `Number` 53-bit precision, C unsigned wrap-around, UTF-8 byte vs char indexing, locale/timezone, deterministic RNG seeds).

### Stage 2 — `RECORD` (Capture Golden I/O Oracle BEFORE Porting)
Never write Vyn code from memory or assumptions. Capture deterministic golden test vectors from the legacy code first:
1. **Happy-path vectors:** Representative real workloads and RFC/spec vectors.
2. **Boundary vectors:** Empty input, single element, `0`, `-1`, `1`, max/min integers, trailing whitespace/CRLF, Unicode/UTF-8 multi-byte strings, large `N`.
3. **Error-path vectors:** Malformed input, missing keys, out-of-range indices, non-zero exit codes, exact error codes/messages.
4. **Numeric vectors:** Subnormals, negative zero, rounding ties, matrix condition edge cases (document exact allowed `eps`, e.g., `1e-12`, only where IEEE-754 FMA/reassociation applies; integer/string/JSON/crypto outputs MUST match **bit-for-bit**).

Save deterministic stdout oracles to `oracle.txt` (or per-case fixtures) so Stage 5 can diff automatically.

### Stage 3 — `BRIDGE` (Incremental Seam for Large Codebases)
When porting multi-thousand-line systems, never do a "big-bang" rewrite:
- **C/C++/Rust native libs:** Temporarily call legacy `.dll`/`.so`/`.dylib` via `std::ffi` (`ffi_open`, `ffi_sym`, `ffi_call0..ffi_call8`, `ffi_call_arr`), OR export completed Vyn leaf modules as C-ABI shared libraries (`vync build leaf.vyn --shared -o leaf.dll`) and verify inside the legacy test suite.
- **Services / CLIs / Data Pipelines:** Preserve exact wire/file contracts (HTTP JSON via `std::web`, gRPC via `std::grpc`, Postgres/MySQL/SQLite/Redis via `std::postgres`/`std::mysql`/`std::sqlite`/`std::redis`, CSV/JSONL/IPC via `std::dataframe`).

### Stage 4 — `PORT` (Leaf-Up Pure-Vyn Synthesis)
Translate one module at a time, bottom-up, obeying [`.agents/rules/vyn-porting-rules.md`](../../rules/vyn-porting-rules.md):
1. **Preserve Exact Semantics First:** Implement exact legacy edge-case behavior (e.g., floor division helper for Python `//`, wrapping `+%`/`-%`/`*%` + `ushr64` for bit-math/hashes/PRNGs, `T ! i64` error unions for exceptions).
2. **Data-Oriented Ownership:** Replace pointer-chasing graphs (`Box<Node>`, Python dicts-of-objects, Java object trees) with flat Perceus-clean arenas (`MatF64`, `DataFrame`, `IntBuf`, `StrVec`, `StrMap`, `DynMap`) and deterministic `*_free(move x)`.
3. **Sub-10ms Compiler Loop:** After **every** file edit, run:
   ```powershell
   .\bin\vync.exe check --json path/to/ported.vyn
   ```
   Fix every diagnostic immediately before writing the next module (code dictionary: `docs/internal/MEMORY.md`).
4. **Co-located `@test` Parity Suite:** Write `@test fn test_<case>()` directly in the ported module covering every normal, boundary, and error vector from Stage 2.

### Stage 5 — `VERIFY` (4-Gate Zero-Regression & Differential Proof)
Run the automated verification harness — **ALL gates MUST pass 100% before any optimization**:
```powershell
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- gate path/to/ported.vyn
.\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- diff oracle.txt path/to/ported.vyn
```
What `gate` + `diff` prove automatically:
- **Gate 1 (`check --json`):** Type soundness, Perceus 0-GC ownership/move safety, taint (`E0502`), `unsafe` boundary (`E0503`), `@no_alloc`.
- **Gate 2 (`vync test`):** Every `@test` unit & edge-case assertion passes.
- **Gate 3 (`-O2 --shield`):** Clean production compile with overflow & bounds traps armed.
- **Gate 4 (`-O3 --shield`):** Clean max-optimization compile with zero UB or optimizer divergence.
- **Gate 5 (`diff`):** CRLF-normalized exact output parity against the legacy Golden Oracle (reports exact first differing line on failure).
- **Security Parity (parsers/network/auth/FFI):** Run `std::sec_test` (`sast_scan_dir`, fuzz/oracle checks) to verify zero memory, injection, or SSRF regressions.

> **HARD STOP:** If any diff fails, fix the Vyn logic until output is 100% identical. **NEVER** alter the oracle, weaken assertions, or silently ignore edge cases.

### Stage 6 — `LIFT` (10x–200x Speedup Engineering + Mandatory Parity Re-Check)
Apply [perf_10x_playbook.md](references/perf_10x_playbook.md) **iteratively**, re-running `gate` + `diff` after every change:
1. **Eliminate Algorithmic & Allocation Drag:** Hoist `ByteBuf`/`IntBuf`/`StrVec` outside loops (`buf_clear` + reuse), ban `s = s + chunk` in loops, use `std::algo::sort_i64` ($O(N)$ radix) and SWAR parsing (`std::json`, `std::str`).
2. **SoA & Cache Locality:** Keep hot numeric arrays in contiguous `MatF64` / `IntBuf` / `Table[T]` rather than scattered maps/structs.
3. **Unlock `VynIR` `-O3` Auto-SIMD + RCE + SRoA:**
   - Write dense inner loops as canonical `mut j := 0; while j < n` over contiguous buffers so Pass 7 (`RCE`) strips bounds checks and Pass 8 emits 8-wide `AVX2+FMA3` (`--simd=avx2`), `ARM64 NEON`, or `WASM SIMD128`.
   - Keep hot value aggregates to 1..4 scalar fields (`Complex`, `Vec3`, `Pair`) for Pass 3 (`SRoA`) register promotion.
4. **Prove Both Speedup AND 100% Parity in One Command:**
   ```powershell
   .\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- bench path/to/ported.vyn
   .\bin\vync.exe run .agents/skills/vyn-anything/scripts/vyn_anything.vyn -- speedup "<legacy_cmd>" path/to/ported.vyn 5
   ```
   `speedup` compiles `<ported.vyn>` with `-O3 --shield`, runs both legacy and Vyn for `N` iterations, **aborts with FAIL if stdout differs by even 1 byte**, and prints median latency + exact speedup multiplier (`e.g. 42.3x faster`).

### Stage 7 — `SEAL` (Zero-Garbage Cleanliness & Atomic Local Commit)
1. Verify `git status` shows **zero** modified legacy files and **zero** leftover `.exe`/`.o`/`.obj`/temp files.
2. Build final release binary if requested:
   ```powershell
   .\bin\vync.exe build path/to/ported.vyn -O3 --shield --emit-map -o app.exe
   ```
   (Use `-Os` for minimal binary size, or `--target linux-x64` / `macos-arm64` / `wasm32` for cross-compilation.)
3. Run `bin/vync.exe run tools/strict_gate.vyn` (must print `findings=0`), then commit locally on the port branch with a structured message recording:
   - Ported modules & source language
   - Verification proof (`check`, `@test`, `-O2/-O3 --shield`, Golden Oracle diff = 100%)
   - Measured speedup (`legacy ms` -> `Vyn -O3 ms`, `Nx faster`).
