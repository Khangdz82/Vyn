# Vyn Test Suite (`tests/`)

Automated verification suites for the self-hosted compiler, standard library, security invariants, WebAssembly backend, and stress/fuzz audits.
Every rule below is machine-enforced by [`tools/strict_gate.vyn`](../tools/strict_gate.vyn) — see [`.agents/rules/vyn-no-break-rules.md`](../.agents/rules/vyn-no-break-rules.md).

## Directory Layout

Counts are file counts and are checked by `strict_gate` (SG09): update them in the same change that adds or removes a file.

| Directory | Count | Contract |
| :--- | :---: | :--- |
| [`pass/`](pass/) | 279 | Valid `.vyn` programs: `check --json` clean, every file carries an oracle (assert / `@test` / non-zero exit guard), identical result at `-O0`, `-O3`, `-O3 --shield` |
| [`fail_compile/`](fail_compile/) | 409 | Negative compile-time gates — every file MUST be rejected by `vync check` with exit 1 and exactly its declared diagnostics (`E0001`–`E0838`) |
| [`wasm/`](wasm/) | 10 | WebAssembly 2.0 + SIMD128 + W3C Threads + WASI runtime suite (`node tests/wasm/run_all_wasm_tests.mjs`) |
| [`audit/`](audit/) | 8 | Crypto KAT / OWASP / safety certification runners, parser + MCP JSON-RPC stress fuzzers, Perceus memory-leak soak harness |
| [`fixtures/`](fixtures/) | 1 | Non-`.vyn` test fixtures (`c_demo_header.h` for `@cImport` / JIT FFI tests) |

## Naming Convention

All test files in `pass/` and `fail_compile/` use collision-free **domain-prefixed `snake_case`** (no sub-directories: runners do not recurse):

- Positive tests: `<domain>_<feature>.vyn` (e.g. `core_error_union_or.vyn`, `gpu_std430_abi_gate.vyn`, `sec_attest_ed25519.vyn`)
- Negative tests: `<domain>_<case>[_eNNNN].vyn` (e.g. `perceus_ref_in_struct.vyn`, `smt_refinement_violated_e0701.vyn`, `com_slot_collision_e0616.vyn`)
- Standard domain prefixes: `ai`, `app`, `arena`, `async`, `audit`, `autodiff`, `beyond`, `borrow`, `cap`, `codegen`, `com`, `core`, `dbg`, `deadlock`, `drop`, `ffi`, `fortress`, `frame_arena`, `frame_pure`, `fusion`, `game`, `gpu`, `jit`, `lexer`, `lifetime`, `mcp`, `mem`, `opt`, `perceus`, `pgo`, `py`, `py50`, `py56`, `rust`, `sec`, `sema`, `smt`, `std`, `stdlib`, `systems`, `tooling`, `type`, `typestate`, `ui`, `unsafe`, `wasm`.
- A new prefix is added to this line in the same change that introduces it (SG02).
- Never place non-`.vyn` fixture files inside `pass/` or `fail_compile/` (use `tests/fixtures/`).

## Negative-Test Declaration (`fail_compile/`)

```vyn
// EXPECT_ERR: E0502          <- primary code, first 6 lines (or the `_e0502.vyn` filename suffix; both must agree)
// EXPECT_ALSO: E0401 - <why this cascade is by design, >=4 words>   <- optional (never E0010/E0020/E0030)
```

`check --json` must exit 1, emit the primary code, and emit nothing that is not declared. Parse errors are accepted only when the primary code itself is `E0010`/`E0020`.

## Golden Locks

- [`fail_compile.lock`](fail_compile.lock): exact `code@line:col` sequence of every negative test (SG28).
- [`pass.win-x64.lock`](pass.win-x64.lock): sha256 of the normalised `-O0` stdout of every deterministic positive test (SG29, `--exec`).

A new test is blessed in the same change (`bin/vync.exe run tools/strict_gate.vyn -- --exec --bless`). A changed or dropped value needs a `GATE-CHANGE:` / `TEST-REMOVAL:` trailer (SG27).

## Running Tests

```bash
# Strict conformance gate (static + check-level + git ratchet vs HEAD) — MUST exit 0 before every commit
./bin/vync.exe run tools/strict_gate.vyn

# Compiler / codegen changes: add the -O0/-O3/--shield differential and byte-identical bin/ reproduction
./bin/vync.exe run tools/strict_gate.vyn -- --exec --repro

# Self-tests of the gate itself (mutation fixtures)
./bin/vync.exe test tools/strict_gate.vyn

# Runtime regression gate (runs every pass test, checks every fail_compile code)
./bin/vync.exe run tools/verify_gate.vyn

# Win64 SEH unwind audit only
./bin/vync.exe run tools/verify_gate.vyn -- --audit-seh=bin/vync.exe --strict-seh

# Single test file
./bin/vync.exe test tests/pass/core_pythonic_named_fstr.vyn
```
