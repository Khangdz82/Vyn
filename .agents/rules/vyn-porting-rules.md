# Vyn Porting Rules for AI Coding Agents (`.agents/rules/vyn-porting-rules.md`)

> **MANDATORY ZERO-FALLBACK, ZERO-DRIFT CONTRACT (`vync` v1.2.7; live module count in [`AGENTS.md`](../../AGENTS.md)):**
> These rules ADD porting gates on top of [`AGENTS.md`](../../AGENTS.md) and [`vyn-no-break-rules.md`](vyn-no-break-rules.md); they never relax them. Grammar below is a porting-focused summary of `AGENTS.md` §3, which wins on any disagreement.
> When translating, migrating, or porting ANY codebase or algorithm from **Python, Rust, C/C++, Go, Java, TypeScript/Node.js, C#, Ruby, PHP, Kotlin, Swift, Zig, or Lua** into Vyn (`.vyn`), you MUST write **100% pure Vyn** using Vyn's built-in 230 `std/*.vyn` modules and `std::ffi`.
> - **NEVER** shell out to Python/Node/C helper scripts to implement ported logic.
> - **NEVER** modify or delete legacy source files in place during migration (always work on an isolated branch and keep legacy code as the read-only oracle).
> - **NEVER** skip differential verification, weaken oracle assertions, or optimize before 100% parity passes.

---

## 1. Seven Mandatory Syntax, Ownership & Safety Laws

1. **Logical Operators, Literals & Keywords:**
   - Translate `&&`, `||`, `!` to **`and`**, **`or`**, **`not`**.
   - NEVER name a variable, field, or parameter `pass` (`pass` is a reserved no-op keyword -> `E0020`; rename to `passwd`, `pass_idx`, or `secret`).
   - Float literals may be decimal or scientific (`0.000000000001`, `1e-12`, `2.5e3` all parse); keep the legacy literal's exact value.
   - Prefer statement-form `if / else if / else`; if chaining `if` expressions inside `else`, parenthesize: `if a { 1 } else { (if b { 2 } else { 3 }) }`.
   - Named struct fields & arguments use `=` (not `:`): `Point(x = 1, y = 2)`.

2. **Error Unions (`T ! i64`) Instead of Exceptions / `Result<T, E>` / `(T, error)`:**
   - Signature: `fn parse_port(s: str) -> i64 ! i64`
   - Return: `return ok(val)` or `return err(400)`.
   - Unwrap: `p := parse_port(raw) or return`, `or return err(400)`, `or return -1`, or fallback `or 8080`.
   - **FORBIDDEN:** `or { ... }` block syntax (`E0020`). `or` takes a single expression or `return [expr]`.
   - **NEVER swallow errors silently** (`or 0`) when the legacy code throws, returns an error, or exits non-zero.

3. **Perceus 0-GC Deterministic Ownership:**
   - Immutable by default (`x := 10`); mutable requires `mut` at BOTH declaration and call site (`fn step(mut st: State)` -> `step(mut st)`).
   - Owned heap containers (`ByteBuf`, `IntBuf`, `MatF64`, `DataFrame`, `StrVec`, `StrMap`, `DynMap`, `DynIntVec`, `KvStore`, `BigInt`) MUST be freed on every exit path via `*_free(move x)` / `buf_free(move b)` / `buf_to_owned_str(move b)`.
   - NEVER move an outer owned variable inside a `while`/`for` loop (`E0203`), and NEVER store or return `&T` references (`E0101`/`E0102`).
   - Prefer **Flat Arena Structs** (`MatF64`, `IntBuf`, `StrVec`, `Table[T]`) over pointer-linked object graphs (`Box<Node>` / Java/Python object trees).

4. **Overflow & Wrapping Semantics (`--shield` Compatibility):**
   - Standard `+`, `-`, `*` on `i64` trap signed overflow under `--shield`.
   - When porting cryptographic hashes, PRNGs, CRCs, or bitwise mixers (SHA-256, BLAKE2b, Argon2id, SplitMix64, FNV-1a, Murmur, C `uint64_t` wrap-around), ALWAYS use modular wrap-around operators **`+%`**, **`-%`**, **`*%`** and unsigned logical shift **`ushr64(x, k)`**.

5. **Exact Cross-Language Semantic Parity (Zero Drift):**
   - **Python `//` & `%` on negatives:** Vyn `/` and `%` truncate toward zero (like C/Rust/Go/Java). When porting Python floor division/modulo on potentially negative integers, use explicit floor-div/floor-mod helpers (see `references/parity_and_semantics.md`).
   - **UTF-8 Strings:** `str_len` / `str_byte` operate on UTF-8 bytes; when porting Python/JS/Java character-indexed logic on non-ASCII text, decode UTF-8 codepoints explicitly.
   - **Float Comparisons:** Match IEEE-754 NaN/Inf/edge behavior; never replace exact integer/decimal logic (`std::decimal`, `std::bigint`) with `f64`.
   - **Subprocess & Path Safety:** Never build shell command strings with unvalidated user/path inputs (`sys_exec_capture` with shell interpolation). Use `std::subprocess` (`subproc_run` with explicit `StrVec` argv) and validate paths.

6. **Closures / Callbacks -> Reverse-Communication Steppers:**
   - When porting Python/Rust/JS higher-order numerical or iterator APIs (`scipy.optimize.brentq`, `odeint`, `L-BFGS`), use Vyn's zero-allocation **Reverse-Communication Stepper Structs** (`BrentSolver`, `Rk4State`, `LbfgsState` in `std::numeric`).

7. **Safe `unsafe` Boundary (`E0503`):**
   - Application code calling high-level `std::*` APIs (`std::net`, `std::tls`, `std::sqlite`, `std::postgres`, `std::mysql`, `std::grpc`, `std::gui`, `std::subprocess`) requires **ZERO `unsafe` blocks**.
   - Raw memory/DLL/FFI helpers (`ptr_read_*`, `ptr_write_*`, `mem_alloc_aligned`, `dll_load`, and the raw `std::ffi` calls `ffi_open*`/`ffi_sym*`/`ffi_call*`/`ffi_read_*`/`ffi_write_*`/`ffi_free`/`ffi_close`) MUST be isolated inside `unsafe { ... }` or `unsafe fn` (full list: `AGENTS.md` §3 rule 4).

---

## 2. Mandatory Verification & 10x Optimization Discipline

1. **Branch Isolation:** Always port on a dedicated git branch (`port/<name>-to-vyn`) and commit locally only after all gates pass: the porting gates below AND `bin/vync.exe run tools/strict_gate.vyn` -> `findings=0`.
2. **Oracle Before Code:** Record Golden I/O vectors (happy path + boundaries + error paths) from the legacy code before writing Vyn code.
3. **Sub-10ms Check Loop:** Run `.\bin\vync.exe check --json <file.vyn>` after every file edit.
4. **4-Gate + Diff Proof:** Run `vyn_anything.vyn -- gate <file.vyn>` AND `vyn_anything.vyn -- diff <oracle> <file.vyn>` before declaring parity.
5. **Optimize ONLY After Parity, Re-Verify After Every Lift:**
   - Never apply `-O3`/SIMD/arena/algorithmic rewrites without first locking in a passing Stage 5 parity baseline.
   - After every optimization pass, re-run `gate` + `diff` + `speedup "<legacy_cmd>" <file.vyn> 5` to prove **both** 100% identical output and real speedup.
6. **Zero Build Garbage:** Never leave temporary `.exe`, `.o`, `.obj`, `.map`, or scratch oracle files in `git status`.
