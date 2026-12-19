# Vyn Programming Language v1.2.7 Compact Language Specification (`VYN_LLM_SPEC.md`)

Vyn (`.vyn`) is a zero-GC, zero-lifetime-annotation (`0 'a`), self-hosted native systems & data-science language featuring **Vyn Flow Syntax** (cleaner and easier to learn than Python, yet uniquely Vyn), sub-millisecond static verification (`vync check --json <file.vyn>`), a pure-Vyn standard library (live module count: [`AGENTS.md`](AGENTS.md)), and an embedded JSON-RPC 2.0 MCP server (`vync mcp`).

> **Precedence:** this is a compact summary. Canonical grammar: [`AGENTS.md` §3](AGENTS.md); definition of done and mandatory gates: [`.agents/rules/vyn-no-break-rules.md`](.agents/rules/vyn-no-break-rules.md) (`bin/vync.exe run tools/strict_gate.vyn` before every commit). If this file disagrees with them, they win.

## 1. Fast Feedback Loop
- Verify syntax, types, Perceus ownership, taint, `@no_alloc`, `par_for` data races, and tensor shapes in `< 1 ms`:
  `vync check --json path/to/file.vyn`
- Run, test, format, and build:
  `vync run path/to/file.vyn`
  `vync test path/to/file.vyn`
  `vync fmt path/to/file.vyn -w`
  `vync build path/to/file.vyn -O3 --shield --emit-map -o app.exe --target win-x64`
- 11 native targets (`--target`): `win-x64`, `linux-x64`, `linux-arm64`, `macos-arm64`, `macos-x64`, `wasm32`, `unikernel-x64`, `freestanding-x64`, `freestanding-riscv64`, `spirv`, `ptx`.

## 2. Vyn Flow Syntax (Distinct, Zero-Ceremony, 100% Static)
1. **Zero-Boilerplate Top-Level Scripts & Output:**
   - Top-level executable statements auto-synthesize `fn main() -> i32 { <stmts>; return 0 }` when no explicit `fn main` is present.
   - `show "x =", x, "y =", y` prints space-separated values + newline (zero parens required); `print(...)` / `println(...)` also supported.
2. **Bindings, Constants & Parallel Swap:**
   - Immutable by default: `x := 42` or `x: int = 42` or `let x = 42`
   - Mutable: `var total = 0` or `mut total := 0` (mutating without `var`/`mut` triggers `E0301`)
   - Compile-time constant: `const LIMIT = 1000` or `comptime LIMIT := 1000`
   - Paren-free unpack & swap: `a, b := 10, 20`, `lo, hi := min_max(x, y)`, `a, b = b, a`
3. **Strings & Numeric Literals:**
   - Backtick template interpolation (multi-line native): `` `Hello {name}, sum={a + b}` `` (plus `f"..."`, `f"""..."""`)
   - Literal `"..."`, single-quoted `'{"ok":true}'`, raw `r"C:\Users\dev"`, triple-quoted `"""..."""`
   - Numbers: `1_000_000`, `0xFF`, `0b1010_0101`, `0o755`, `3.14`, `2.5e-3`, `1e6`, `19.99d` (exact 4-decimal `dec`)
4. **Block Styles (Zero Indentation Bugs):**
   - Brace blocks `{ ... }`, brace-free `do ... end` blocks, and single-statement/expression `=>` flow arrow (`if x < 0 => return 0`, `repeat 3 => show "hi"`).
5. **Functions, Grouped Params & Auto-Inferred `=>` Return Types:**
   - Grouped param types: `fn clamp(x, lo, hi: int) -> int { ... }`
   - Arrow expression functions (auto-infers static return type if `-> T` omitted):
     `fn double(x: int) => x * 2`
     `fn greet(name: str) => show `Hi {name}``
   - Named/default args ALWAYS use `=`: `connect(host = "vyn.io", port = 443)`
   - Pass modes: `mut acc: int` (in-place mutable), `move buf: ByteBuf` (linear move), `isolated x: T` (spawn-safe)
6. **1-Line `data` Records, `struct`, `enum`, `impl`, `interface`:**
   - `enum Status { Ok, Retry = 10, Failed = -1 }` -> accessed as `Status.Ok` or `Status::Ok`, usable as type `s: Status` (zero-cost compile-time integer folding across all 11 targets).
   - `data Point(x, y: float)` / `data Box[T](value: T)` (desugars directly to `struct`, supports `impl`, `to_json`, `Table[Point]`).
   - `use std.{str, math, ds}` / `use std.str` / `use std::str` (grouped & dot-path imports).
7. **Pattern Matching `when`, Flat `guard`, `unless` & Loops:**
   - Value `when`: `grade := when score { 90..=100 => "A", 80..=89 => "B", 0, 1 => "Low", else => "F" }`
   - Condition `when`: `when { x < 0 => show "neg", x == 0 => show "zero", else => show "pos" }`
   - Flat early exit: `guard b != 0 else return err(400)` / `unless ready => return -1`
   - Loops: `for i in 0..n`, `for i in 1..=n`, `for i in 0..20 step 2`, `for i in 10 down 1 [step 2]`, `for i in range(a, b, s)`, `repeat n => ...`, `while cond`, `until cond`, `loop { ... }`, `par_for p in table`
8. **List Literals, Operators & Comparisons:**
   - List literals (Perceus auto-freed!): `nums := [10, 20, 30]` (`IntList`/`IntBuf`), `raw := ByteList[65, 66, 67]` or `raw: ByteList = [65, 66, 67]` (`ByteList`/`ByteBuf`), `len(nums)`, `nums[i]`, `return [1, 2, 3]`
   - Booleans: `and`, `or`, `not` (`true`/`false`/`True`/`False`); NEVER `&&`, `||`, `!` for booleans
   - Arithmetic & wrapping: `+`, `-`, `*`, `/`, `%`, `**`, `+%`, `-%`, `*%`; compound `+=`, `-=`, `*=`, `/=`, `%=`, `**=`, `&=`, `|=`, `^=`, `<<=`, `>>=`
   - Chained comparisons & ranges: `0 <= x <= 100`, `x in 1..=10`, `x not in 0..10`
   - Pipeline: `val |> step1 |> step2(arg)`
9. **Zero-Cost Register Error Unions (`T ! Error`):**
   - `return ok(val)` / `return err(code)`
   - Unwrap: `x := foo() or 8080` (fallback), `x := foo() or return` (propagate), `x := foo() or return -1`, or `x := foo()?`
10. **Types:**
    - Primitives: `int`/`i64`, `float`/`f64`, `i32`, `i16`, `i8`, `u64`, `u32`, `u16`, `u8`/`byte`, `usize`, `f32`, `bool`, `str`, `dec` (`10.25d`), `None`/`NoneType`/`void`
    - Owned Containers & SIMD: `IntList`/`IntBuf`, `ByteList`/`ByteBuf`, `Table[T]`, `vec3`, `vec4`, `quat`, `mat4`, `tainted[str]`, `Tensor[f32, [B, S, D]]`

## 3. Perceus 0-GC Ownership, `comptime`, FFI & Security
- Never store `&T` in a `struct` (`E0101`) or return `&T` (`E0102`).
- After `move x`, reading `x` is rejected (`E0201`). Moving an outer variable inside a loop is rejected (`E0203`). Mutating outer vars inside `par_for` is rejected (`E0204`).
- `comptime fn`, `const`/`comptime` constants, `comptime { comptime_assert(...) }`, zero-reflection `to_json(val)`.
- Direct C header import: `@cImport("sqlite3.h", link = "sqlite3.dll")`; shared lib export: `@py_export` / `@export` (`--shared`).
- Decorators: `@no_alloc` (`E0601`), `@nan_guard`, `@gpu_kernel`, `@tile`, `@pipeline_stages`, `@shield`, `@whitebox`, `@secret`, `@inline`, `@frame_arena`, `@reactive`, `@test`.
- Enforced `unsafe` boundary (`E0503`): raw pointers, Ring-0/MMIO, `dll_*`/`c_call_v`, atomics, raw FFI (`ffi_open*`/`ffi_sym*`/`ffi_call*`/`ffi_read_*`/`ffi_write_*`/`ffi_free`/`ffi_close`), and `unsafe fn` require `unsafe { ... }` (full list: `AGENTS.md` §3 rule 4). High-level `std::*` APIs (`std::net`, `std::fs`, `std::sqlite`, ...) are safe to call directly.
- **Diagnostics:** `E0010`/`E0020` (Lex/Parse), `E0030` (Module not found), `E0101`–`E0102` (Second-class refs), `E0201`–`E0204` (Perceus move/spawn/loop/`par_for`), `E0301` (Immutability), `E0401`–`E0408` (Types/return/unresolved/arity/missing-return/div0/break/recursive-struct), `E0501` (Capability), `E0502` (Taint sink), `E0503` (Unsafe boundary), `E0601` (`@no_alloc`), `E0602` (Tensor shape), `E0603`–`E0604` (`comptime`), `E0605` (`@cImport`).
- **Stdlib Reference:** See [`docs/STDLIB_FULL_REFERENCE.md`](docs/STDLIB_FULL_REFERENCE.md).
