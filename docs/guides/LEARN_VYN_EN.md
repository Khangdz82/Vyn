# The Official Vyn Programming Guide — From Zero to Expert (`LEARN_VYN_EN.md`)

> **Vyn Flow Syntax Edition (`v1.2.6`)** — A sleek, distinctive native language that is **easier to learn than Python**, eliminates indentation bugs, compiles in ~15 ms to bare-metal **AVX2 / FMA3 / NEON / WASM-SIMD128** machine code with **Perceus 0-GC**, enforces **fail-closed compile-time security**, and ships a **143-module (`3,208`-API) pure-Vyn standard library**.

---

## Table of Contents

### Part I — Pure Core Syntax (Zero to Productive in 1 Hour)
- [Chapter 1: Installation, CLI & 1-Line Zero-Boilerplate Scripts](#chapter-1-installation-cli--1-line-zero-boilerplate-scripts)
- [Chapter 2: Bindings, Constants, Types, Strings & Numeric Literals](#chapter-2-bindings-constants-types-strings--numeric-literals)
- [Chapter 3: Operators, Chained Comparisons & Range Membership](#chapter-3-operators-chained-comparisons--range-membership)
- [Chapter 4: Branching, `guard`, `unless` & Pattern Matching `when`](#chapter-4-branching-guard-unless--pattern-matching-when)
- [Chapter 5: Intuitive Loops (`for`, `..=`, `step`, `down`, `repeat`, `until`, `loop`)](#chapter-5-intuitive-loops-for--step-down-repeat-until-loop)
- [Chapter 6: Functions, Grouped Params, Arrow `=>`, `do ... end`, Tuples & Pipelines `|>`](#chapter-6-functions-grouped-params-arrow--do--end-tuples--pipelines-)
- [Chapter 7: List Literals `[...]`, `enum`, `data`, `struct`, `impl` & Duck `interface`](#chapter-7-list-literals--enum-data-struct-impl--duck-interface)

### Part II — Intermediate & Advanced Pure Syntax (Systems, SIMD & Security)
- [Chapter 8: Zero-Cost Register Error Unions (`T ! E`)](#chapter-8-zero-cost-register-error-unions-t--e)
- [Chapter 9: Perceus 0-GC Linear Ownership, `move`, FBIP & Second-Class References](#chapter-9-perceus-0-gc-linear-ownership-move-fbip--second-class-references)
- [Chapter 10: Zero-Cost Monomorphized Generics](#chapter-10-zero-cost-monomorphized-generics)
- [Chapter 11: Data-Oriented `Table[T]` SoA, Auto-SIMD AVX2 & Concurrency (`par_for`, `spawn`, `async`/`await`)](#chapter-11-data-oriented-tablet-soa-auto-simd-avx2--concurrency-par_for-spawn-asyncawait)
- [Chapter 12: Compile-Time Execution (`comptime`, `to_json`) & Direct C FFI (`@cImport`, `std.ffi`, `--shared`)](#chapter-12-compile-time-execution-comptime-to_json--direct-c-ffi-cimport-stdffi---shared)
- [Chapter 13: Fail-Closed Security (`tainted[str]`, `std.cap`, `unsafe`, `@no_alloc`, `@nan_guard`, `--shield`)](#chapter-13-fail-closed-security-taintedstr-stdcap-unsafe-no_alloc-nan_guard---shield)
- [Chapter 14: GPU Compute (`@gpu_kernel`), WebAssembly (`wasm32`), 11-Target Cross-Compilation & Debugging](#chapter-14-gpu-compute-gpu_kernel-webassembly-wasm32-11-target-cross-compilation--debugging)

### Part III — Mastering All 143 Standard Library Modules (`std.*`)
- [Chapter 15: Core, Strings, Formatting, Regex & Time (10 Modules)](#chapter-15-core-strings-formatting-regex--time-10-modules)
- [Chapter 16: Dynamic Containers, Algorithms, Graphs & Generics (11 Modules)](#chapter-16-dynamic-containers-algorithms-graphs--generics-11-modules)
- [Chapter 17: OS, Filesystem, Process, CLI, Terminal & Universal C FFI (15 Modules)](#chapter-17-os-filesystem-process-cli-terminal--universal-c-ffi-15-modules)
- [Chapter 18: Mathematics, Linear Algebra, Data Science & Machine Learning (20 Modules)](#chapter-18-mathematics-linear-algebra-data-science--machine-learning-20-modules)
- [Chapter 19: Networking, HTTP/TLS, Web, WebSockets, gRPC, MCP & Databases (19 Modules)](#chapter-19-networking-httptls-web-websockets-grpc-mcp--databases-19-modules)
- [Chapter 20: Auth, OS Identity, Cryptography, Deep SecTest v3.0 & Concurrency (20 Modules)](#chapter-20-auth-os-identity-cryptography-deep-sectest-v30--concurrency-20-modules)
- [Chapter 21: Native Desktop GUI (Photon-D2D & WebView), 2D/3D Games & Hardware (23 Modules)](#chapter-21-native-desktop-gui-photon-d2d--webview-2d3d-games--hardware-23-modules)
- [Chapter 22: AI, LLM Inference, CUDA GPU, Quantization & Agent Harness (25 Modules)](#chapter-22-ai-llm-inference-cuda-gpu-quantization--agent-harness-25-modules)

### Appendices
- [Appendix A: Complete Keyword & Built-In Intrinsics Reference](#appendix-a-complete-keyword--built-in-intrinsics-reference)
- [Appendix B: Complete Compile-Time Error Reference (`E0010`–`E0605`)](#appendix-b-complete-compile-time-error-reference-e0010e0605)
- [Appendix C: 4-Week Mastery Roadmap & Full 143-Module Reference Link](#appendix-c-4-week-mastery-roadmap--full-143-module-reference-link)

---

# PART I — PURE CORE SYNTAX

## Chapter 1: Installation, CLI & 1-Line Zero-Boilerplate Scripts

### 1.1. The Philosophy of Vyn Flow Syntax
Vyn Flow gives you **zero-ceremony clarity** with **zero indentation fragility** and **full static native speed**:
- Write a 1-line script without `fn main() -> i32 { ... return 0 }` boilerplate.
- Never hit a Python `IndentationError` when copy-pasting blocks.
- Catch type, mutability, ownership, and taint bugs in `< 1 ms` before your program ever runs.

### 1.2. Your First 1-Line Native Program
Create `hello.vyn`:

```vyn
show "Hello, Vyn Flow!"
```

Compile and execute in ~15 ms with zero leftover build files:

```powershell
.\bin\vync.exe run hello.vyn
```

### 1.3. Three Harmonious Block Styles (100% Interoperable)
1. **Single-line Flow Arrow (`=>`):** `if x > 0 => show "positive"`
2. **Classic Braces (`{ ... }`):** `if x > 0 { show "positive" }`
3. **Brace-Free `do ... end`:**
   ```vyn
   x := 5
   if x > 0 do
       show "positive"
   end
   ```

### 1.4. Essential `vync` Commands

```powershell
.\bin\vync.exe check app.vyn              # Sub-millisecond static check
.\bin\vync.exe check --json app.vyn       # Structured JSON diagnostics for IDEs/agents
.\bin\vync.exe run app.vyn -- arg1 arg2   # Compile in memory & run with CLI args
.\bin\vync.exe test app.vyn               # Run all @test unit tests
.\bin\vync.exe build app.vyn -O3 -o a.exe # Production native binary (-O0|-O2|-O3|-Os)
.\bin\vync.exe fmt app.vyn -w             # Format source code
.\bin\vync.exe repl                      # Interactive REPL
```

---

## Chapter 2: Bindings, Constants, Types, Strings & Numeric Literals

### 2.1. Immutable (`:=`), Mutable (`var`/`mut`), Constants (`const`) & Parallel Swap

```vyn
// Immutable by default (mutation rejected at compile time with E0301!)
name := "Vyn"
year: int = 2026
let legacy_ok = true

// Explicit mutability with `var` (or `mut`)
var score = 10
mut bonus := 5
score += bonus

// Compile-time constant (`const` or `comptime`)
const MAX_CONNECTIONS = 10_000
const TAX_RATE: dec = 0.08d

// Paren-free tuple binding & zero-temp parallel swap
x, y := 10, 20
var a = 1
var b = 2
a, b = b, a       // a = 2, b = 1

show `name={name} score={score} a={a} b={b}`
```

### 2.2. Primitive & Core Types

| Flow Alias | Systems Type | Description | Examples |
| :--- | :--- | :--- | :--- |
| `int` | `i64` *(also `i32`, `i16`, `i8`, `u64`, `u32`, `u16`, `u8`, `usize`)* | 64-bit signed integer | `42`, `1_000_000`, `0xFF`, `0b1010`, `0o755` |
| `float` | `f64` *(also `f32`, `f16`, `bf16`)* | 64-bit IEEE-754 float | `3.14`, `1e6`, `2.5e-3` |
| `dec` | `dec` | Exact 4-decimal fixed-point financial decimal | `19.99d`, `0.10d + 0.20d == 0.30d` |
| `bool` | `bool` | Boolean | `true`/`false` *(or `True`/`False`)* |
| `str` | `str` | Immutable UTF-8 string | `"Vyn"`, `'JSON'`, `` `Hi {x}` `` |
| `byte` | `u8` | Single byte | `65` |
| `IntList` | `IntBuf` | Owned integer list | `[10, 20, 30]` |
| `ByteList` | `ByteBuf` | Owned byte buffer | `ByteList[65, 66, 67]` |
| `None`/`NoneType` | `void` | Unit / no return value | `fn log(s: str)` |

### 2.3. Five Ergonomic String Forms

```vyn
lang := "Vyn"
tpl   := `Hello {lang}! 2 + 2 = {2 + 2}`       // Backtick template (no `f` prefix, multi-line native!)
lit   := "literal {braces} untouched"           // Standard literal (ideal for JSON/SQL/regex)
squot := '{"ok": true}'                         // Single-quoted (no \" escapes needed)
raw   := r"C:\Users\dev\project\main.vyn"        // Raw string (zero backslash escaping)
multi := """Line 1
Line 2"""                                       // Triple-quoted multi-line (`f"""..."""` also works)
```

### 2.4. Explicit Casting (`as`) & Comments
- Cast explicitly: `x := 42 as float`, `n := 3.9 as int`.
- Comments: `// line`, `# line`, and `/* block */`.

---

## Chapter 3: Operators, Chained Comparisons & Range Membership

- **Arithmetic:** `+`, `-`, `*`, `/`, `%`, `**` (`2 ** 10 == 1024`).
- **Intentional 64-bit Wrapping (for hashes/PRNGs under `--shield`):** `+%`, `-%`, `*%`.
- **Compound Assignments:** `+=`, `-=`, `*=`, `/=`, `%=`, `**=`, `&=`, `|=`, `^=`, `<<=`, `>>=`.
- **Boolean Logic:** Always English `and`, `or`, `not` (never `&&`, `||`, `!`).
- **Chained Comparisons & Range Membership:**

```vyn
x := 42
if 0 <= x <= 100   => show "In [0, 100]"
if 10 < x < 50     => show "Strictly between 10 and 50"
if x in 1..=50     => show "Inclusive range match"
if x not in 0..10  => show "Outside [0, 10)"
```

---

## Chapter 4: Branching, `guard`, `unless` & Pattern Matching `when`

### 4.1. `if / elif / else`, `guard` & `unless`

```vyn
fn classify(n: int) -> str {
    guard n >= 0 else return "negative"
    unless n > 0 => return "zero"
    if n < 10 => return "small"
    elif n < 100 => return "medium"
    else => return "large"
}

// Inline conditional expressions:
tag := "even" if 10 % 2 == 0 else "odd"
```

### 4.2. Pattern Matching `when` (Expression & Statement)

```vyn
// Value-matching `when` expression (multi-values, `..`, `..=`, `else`/`_`)
fn status_text(code: int) -> str => when code {
    200, 201, 204 => "OK"
    301, 302      => "Redirect"
    400..=499     => "Client Error"
    500..=599     => "Server Error"
    else          => "Unknown"
}

// Guardless condition `when` expression
fn clamp_val(x, lo, hi: int) => when {
    x < lo => lo
    x > hi => hi
    else   => x
}

// Statement `when` with single-line or block arms
when "start" {
    "start" => show "Booting..."
    "stop"  => {
        show "Shutting down..."
    }
    _ => show "Unknown"
}
```

---

## Chapter 5: Intuitive Loops (`for`, `..=`, `step`, `down`, `repeat`, `until`, `loop`)

```vyn
// Exclusive range `0..n` (auto-vectorizes to 8x i64 AVX2!)
for i in 0..5 => show i

// Inclusive range `1..=n` (zero off-by-one confusion!)
var sum = 0
for i in 1..=10 => sum += i

// Stepped & countdown loops (100% safe with `continue` and `break`!)
for i in 0..=10 step 2 {
    if i == 4 => continue
    show i
}
for k in 5 down 1 => show k
for k in 10 down 0 step 2 => show k

// Repeat N times without dummy `_` variables
repeat 3 => show "Vyn!"

// `while`, `until`, `loop`, and `range(...)`
var v = 1
until v >= 16 => v *= 2

var steps = 0
loop {
    steps += 1
    if steps == 3 => break
}
```

> Never name a variable `pass` — `pass` is a reserved no-op keyword.

---

## Chapter 6: Functions, Grouped Params, Arrow `=>`, `do ... end`, Tuples & Pipelines `|>`

```vyn
// Grouped parameter types + `=>` arrow expression + auto-inferred static return type!
fn double(x: int) => x * 2
fn sum3(a, b, c: int) => a + b + c
fn banner(msg: str) => show `*** {msg} ***`

// Default & out-of-order named arguments (always use `=`)
fn endpoint(host: str, port: int = 8080, tls: bool = true) -> str do
    scheme := "https" if tls else "http"
    return `{scheme}://{host}:{port}`
end
url := endpoint(port = 443, host = "vyn.io")

// Explicit in-place mutable parameter (`mut` at both decl and call site)
fn bump(mut acc: int, delta: int) { acc += delta }
var n = 10
bump(mut n, 5)

// Tuple return & paren-free destructuring
fn min_max(a, b: int) -> (int, int) {
    if a <= b => return (a, b)
    return (b, a)
}
lo, hi := min_max(30, 12)

// Left-to-right Pipeline `|>`
res := 5 |> double |> sum3(10, 20)   // sum3(double(5), 10, 20) = 40
```

---

## Chapter 7: List Literals `[...]`, `enum`, `data`, `struct`, `impl` & Duck `interface`

```vyn
use std.{str, prelude}

// Owned list literals (automatically freed by Perceus 0-GC!)
nums := [10, 20, 30, 40]
raw  := ByteList[65, 66, 67]
show `len={len(nums)}, nums[0]={nums[0]}, raw[2]={raw[2]}`

// Zero-cost compile-time `enum` (usable as type, `Status.Ok` or `Status::Ok`)
enum Status { Ok, Retry = 10, Failed = -1 }

// 1-line `data` record with grouped types (desugars to zero-overhead `struct`)
data Vec2(x, y: float)

impl Vec2 do
    fn dot(self, other: Vec2) -> float => self.x * other.x + self.y * other.y
end

// Structural duck-typed `interface` (zero heap boxing!)
interface Measurable {
    fn mag_sq(self) -> float
}
impl Vec2 {
    fn mag_sq(self) -> float => self.x * self.x + self.y * self.y
}
fn report(m: Measurable) => show `mag_sq = {m.mag_sq()}`
report(Vec2(3.0, 4.0))
```

---

# PART II — INTERMEDIATE & ADVANCED PURE SYNTAX

## Chapter 8: Zero-Cost Register Error Unions (`T ! E`)

No exceptions, no hidden unwinding, zero heap allocations — `T ! E` packs `(tag, value)` in CPU registers:

```vyn
fn divide(a, b: int) -> int ! int do
    guard b != 0 else return err(400)
    return ok(a / b)
end

fn pipeline(x: int) -> int ! int {
    q1 := divide(100, 0) or 0         // Fallback default
    q2 := divide(100, x) or return    // Propagate error
    q3 := divide(50, x)?              // Shorthand propagate
    return ok(q1 + q2 + q3)
}

ans := pipeline(5) or -1
show `ans = {ans}`
```

---

## Chapter 9: Perceus 0-GC Linear Ownership, `move`, FBIP & Second-Class References

- **Scalar & small value structs** copy freely in registers/stack.
- **Heap-owned buffers** (`ByteBuf`, `IntBuf`, `Table[T]`, `std.ds` containers) have one owner:
  - Non-escaping local allocations (including `[10, 20, 30]` and `buf_new(n)`) are **automatically freed by Perceus** at scope exit and reused in-place across loop iterations (**Loop Self-FBIP**).
  - Transfer ownership explicitly with `move` (`buf_free(move b)`, `buf_to_owned_str(move b)`). Using a moved variable triggers **`E0201`**; moving an outer variable inside a loop triggers **`E0203`**.
- **Second-Class References:** `&T` cannot be stored in structs (**`E0101`**) or returned from functions (**`E0102`**), giving memory safety with zero `'a` lifetime syntax.

---

## Chapter 10: Zero-Cost Monomorphized Generics

```vyn
use std.vec

data Boxed[T](item: T)
fn pick_max[T](a, b: T) -> T {
    if a >= b => return a
    return b
}

b := Boxed[str]("zero-cost")
m := pick_max(10, 99)              // Inferred T = int
o := some[int](7)
show `{b.item} | max={m} | opt={unwrap_or(o, 0)}`
```

---

## Chapter 11: Data-Oriented `Table[T]` SoA, Auto-SIMD AVX2 & Concurrency

```vyn
struct Body {
    x: f32
    y: f32
    vx: f32
    vy: f32
}

// Columnar SoA storage + Dead-Column Elimination + Multi-core AVX2/NEON SIMD
fn integrate(world: Table[Body], dt: f32) {
    par_for b in world {
        b.x += b.vx * dt
        b.y += b.vy * dt
    }
}
```

- `par_for` rejects outer-variable data races at compile time (**`E0204`**).
- `spawn { ... }` enforces `isolated` move isolation (**`E0202`**).
- `async fn` / `await` compiles to zero-heap stackless coroutines backed by Win64 `IOCP` (`std.async_io`).
- True OS threads without a GIL: `std.threading`, `std.futures`, `std.sync`, and lock-free `std.crdt`.

---

## Chapter 12: Compile-Time Execution (`comptime`, `to_json`) & Direct C FFI

```vyn
comptime fn fact(n: int) -> int {
    if n <= 1 => return 1
    return n * fact(n - 1)
}
const FACT6 = fact(6)
comptime { comptime_assert(FACT6 == 720, "6! must be 720") }

data Event(id: int, label: str)
show to_json(Event(FACT6, "ready"))   // Zero-reflection compile-time JSON!
```

- **Direct C header import:** `@cImport("sqlite3.h", link = "sqlite3.dll")`
- **Dynamic C DLL/SO/Dylib calls (0–16 args Win64 + SysV ABI):** `use std.ffi` (`ffi_open`, `ffi_sym`, `ffi_call0`..`ffi_call8`, `ffi_call_arr`)
- **Build shared libraries / Python DLPack extensions:** `@py_export fn kernel(...)` + `vync build file.vyn --shared -o mod.dll`

---

## Chapter 13: Fail-Closed Security (`tainted[str]`, `std.cap`, `unsafe`, `@no_alloc`, `--shield`)

- **Taint Tracking (`E0502`):** `tainted[str]` values cannot reach `sql_exec`, `shell_exec`, `os_exec`, `fs_read_file`, `fs_write_file`, or `dll_load` until sanitized via `std.taint`.
- **Object Capabilities (`E0501`):** `std.cap` (`RootCap`, `FsCap`, `NetCap`) prevents ambient I/O.
- **Strict `unsafe` Boundary (`E0503`):** Raw pointer intrinsics (`ptr_read_*`/`ptr_write_*`, `mem_*`), Ring-0/MMIO, raw `dll_*`/`c_call_v`, and `unsafe fn` require `unsafe { ... }`. All 143 `std.*` modules are 100% safe to call directly.
- **Domain Guarantees:** `@no_alloc` (`E0601` for HFT/audio/kernel), `@nan_guard` (IEEE-754 hardware `NaN`/`Inf` trap, exit `254`), `@shield` / `@whitebox` / `@secret("...")` / `--shield` (overflow traps, polymorphic `.text` MAC, anti-debug).

---

## Chapter 14: GPU Compute, WebAssembly, 11-Target Cross-Compilation & Debugging

- Decorate compute kernels with `@gpu_kernel`, `@tile(64, 4, 1)`, `@pipeline_stages(3)` and emit native **Khronos SPIR-V 1.6** (`.spv`) or **NVIDIA PTX 8.0** (`.ptx`) with `--emit-gpu --target spirv|ptx`.
- Target `wasm32` for WASI + `0xFD SIMD128` `.wasm` modules with zero external SDKs.
- Target `win-x64`, `linux-x64`, `linux-arm64`, `macos-arm64`, `macos-x64`, `unikernel-x64`, `freestanding-x64`, `freestanding-riscv64` in one command.
- Every OOB/overflow/NULL trap prints a PIE-safe stack backtrace (`exit 101`); pass `--emit-map` for `<out>.map` symbol tables.

---

# PART III — MASTERING ALL 143 STANDARD LIBRARY MODULES (`std.*`)

> **Complete verified catalog of all 143/143 modules (`81,008` lines, `304` structs, `3,208` public functions):** see [**`docs/STDLIB_FULL_REFERENCE.md`**](../STDLIB_FULL_REFERENCE.md).

## Chapter 15: Core, Strings, Formatting, Regex & Time (10 Modules)
`use std.{prelude, str, fmt, regex, encoding, binary, difflib, uuid, time, datetime}`
- Beginner ergonomics (`prelude`), fast UTF-8 string ops (`str`), comma/hex/bin/bytes formatting (`fmt`), ReDoS-bounded regex (`regex`), Base64/Hex/UTF-8 (`encoding`), endian binary pack/unpack (`binary`), unified text diff (`difflib`), UUIDv4 (`uuid`), nanosecond stopwatches (`time`), and civil/Unix timestamps (`datetime`).

## Chapter 16: Dynamic Containers, Algorithms, Graphs & Generics (11 Modules)
`use std.{ds, algo, graph, vec, collections, itertools, linq, ringbuf, cache, bench, test_kit}`
- Auto-growing `DynIntVec`, `StrVec`, `DynMap`, `StrMap`, `IntDeque`, `BitSet` (`ds`); $O(N)$ signed LSD Radix Sort, binary search, heaps, DSU (`algo`); weighted BFS, Dijkstra & cycle-detecting TopoSort (`graph`); zero-cost `Box[T]`, `Pair[A,B]`, `Option[T]` (`vec`); `LruCache` & `BloomFilter` (`cache`); lock-free `ringbuf`; functional combinators (`itertools`, `linq`); percentile benchmarking (`bench`) & unit assertions (`test_kit`).

## Chapter 17: OS, Filesystem, Process, CLI, Terminal & Universal C FFI (15 Modules)
`use std.{fs, os, sys, path, shutil, glob, tempfile, subprocess, cli, terminal, log, logging, ffi, memory, mem_guard}`
- Crash-safe `fs_atomic_write` & directory listing (`fs`), path manipulation (`path`), symlink-safe file ops (`shutil`, `glob`, `tempfile`), env/cwd/pid (`sys`, `os`), shell-injection-free process spawning (`subprocess`), CLI flags (`cli`), ANSI styling (`terminal`), structured logging (`log`, `logging`), universal 16-arg Win64/SysV C-ABI loader (`ffi`), and custom `FrameArena`/`ObjectPool`/`LeakGuard` (`memory`, `mem_guard`).

## Chapter 18: Mathematics, Linear Algebra, Data Science & Machine Learning (20 Modules)
`use std.{math, decimal, bigint, linalg, numeric, prob, rand, dataframe, stats, ml, numpy, sklearn, csv, json, json_dom, toml, configparser, data, compress, zlib}`
- Dense `MatF64` (LU, Cholesky, QR, Eigen, SVD) & sparse `CsrMat` (`linalg`); `Complex`, FFT/IFFT, Gauss-Legendre, CubicSpline, Brent, RK4, L-BFGS, Simplex LP (`numeric`); 8 probability distributions (`prob`); arbitrary-precision `BigInt`/`Rational` (`bigint`); exact `dec` (`decimal`).
- Arrow-style columnar `DataFrame` with CSV/JSONL/`AXDF` IPC, `groupby_agg`, hash `join` (`dataframe`); Welch t-test, ANOVA, KS, OLS, Holt-Winters (`stats`); PCA, Ridge, Lasso, Logistic, DecisionTree, RandomForest, GBDT, KMeans++, DBSCAN, KNN, GaussianNB, ROC-AUC (`ml`, `sklearn`, `numpy`); SWAR `json` & `json_dom`, `csv`, `toml`, `configparser`, `compress`, `zlib`.

## Chapter 19: Networking, HTTP/TLS, Web, WebSockets, gRPC, MCP & Databases (19 Modules)
`use std.{net, socket, tls, http, requests, fetch, url, ws, web, grpc, mcp, mcp_python, async_io, sqlite, postgres, mysql, redis, kv_acid, db_pool}`
- TCP/UDP/DNS (`net`, `socket`), out-of-the-box HTTPS via WinHTTP Schannel + OpenSSL 3.x TLS 1.2/1.3 (`tls`), HTTP/1.1 (`http`, `requests`, `fetch`), RFC-4291 IPv6 SSRF firewall (`url`), `:param` router (`web`), RFC 6455 WebSockets (`ws`), Protobuf v3 + HTTP/2 + HPACK Unary RPC (`grpc`), JSON-RPC 2.0 MCP SDK & Python AST reader (`mcp`, `mcp_python`), IOCP async reactor (`async_io`).
- Embedded SQLite3 (`sqlite`), pure-Vyn PostgreSQL Wire v3 + PG 14–17 `SCRAM-SHA-256` (`postgres`), MySQL v10 (`mysql`), Redis RESP2/3 + pipeline (`redis`), zero-DLL CRC32-WAL ACID KV store (`kv_acid`), SQLi-proof `SqlBuilder` + `SqlitePool` + migrations (`db_pool`).

## Chapter 20: Auth, OS Identity, Cryptography, Deep SecTest v3.0 & Concurrency (20 Modules)
`use std.{crypto, auth, os_auth, secrets, jwt, cap, taint, shield, sec_test, sec_fuzz, sec_oracle, sec_sast, sec_corpus, sec_meta, sec_instr, sec_mutate, threading, futures, sync, crdt}`
- RFC 9106 `Argon2id` `v=19`, `BLAKE2b`, `PBKDF2`, `HKDF`, `TOTP`/`HOTP`, `OAuth2 PKCE`, `RbacPolicy` (`auth`); Kernel CSPRNG, Win32 DPAPI & Credential Vault (`os_auth`); SHA-256 & constant-time `ct_eq_str` (`crypto`, `secrets`); HS256 JWT (`jwt`); greybox 64KB-bitmap fuzzer + REDQUEEN CmpLog + LibAFLGo DGF + 16-CWE SAST v2 + SARIF 2.1.0 + Dudect + Mutation Tester (`sec_test` suite); zero-GIL OS threads (`threading`, `futures`), atomics/locks (`sync`), and join-semilattice CRDTs (`crdt`).

## Chapter 21: Native Desktop GUI (Photon-D2D & WebView), 2D/3D Games & Hardware (23 Modules)
`use std.{photon, ui, gui, html, css, ui_tailwind, ui_layout, ui_render, ui_js, ui_signal, webview, game, game2d, game3d, game_ecs, game_physics, game_render, math3d, audio, kernel, ring_bridge, iot, semiconductor}`
- Build `< 12 MB` RAM HiDPI Direct2D desktop apps in pure HTML5 + CSS3 + Tailwind + JS (`photon`, `ui`, `gui`, `examples/ui/antigravity_ui.vyn`) or launch ultra-lean Chromium WebView (`webview`).
- Build SoA SIMD 2D/3D games with ECS, rigid-body physics, `vec3`/`vec4`/`quat`/`mat4`, and WASAPI audio (`game*`, `math3d`, `audio`), or program Ring-0/MMIO/IoT/semiconductor hardware (`kernel`, `ring_bridge`, `iot`, `semiconductor`).

## Chapter 22: AI, LLM Inference, CUDA GPU, Quantization & Agent Harness (25 Modules)
`use std.{ai, ai_math, ai_nn, ai_autograd, ai_engine, ai_gguf, ai_quant, ai_lora, ai_local, ai_serve, ai_agent, ai_harness, ai_eval, agent_toolkit, cuda, npu, faiss, llama, vllm, transformers, torch, onnx, safetensors, tiktoken, quant}`
- Zero-`nvcc` PTX JIT CUDA (`cuda`), GGUF/Safetensors/ONNX loaders, 1-bit BitNet/BNN + Q4/Q8 AVX2 kernels, LoRA + 8-bit AdamW, `PagedKvCache` vLLM serving, FAISS L2 vector search, BPE `tiktoken`, and hardened sandboxed AI Agent Harness + evaluation suites (`ai_harness`, `agent_toolkit`, `ai_eval`).

---

# APPENDICES

## Appendix A: Complete Keyword & Built-In Intrinsics Reference

- **Keywords:** `fn`/`def`, `struct`, `data`/`record`, `enum`, `interface`, `impl`, `use`, `const`/`comptime`, `var`/`mut`/`let`, `move`, `isolated`, `if`, `elif`, `else`, `unless`, `guard`, `when`, `for`, `par_for`, `in`, `step`, `down`, `repeat`, `while`, `until`, `loop`, `break`, `continue`, `return`, `pass`, `do`, `end`, `and`, `or`, `not`, `as`, `where`, `true`/`false`/`True`/`False`, `spawn`, `async`, `await`, `unsafe`, `show`, `Table`.
- **Core Built-In Intrinsics:** `show`, `print`, `println`, `assert`, `len`, `str_len`, `str_byte`, `str_slice`, `str_eq`, `buf_new`, `buf_push`, `buf_push_str`, `buf_get`, `buf_set`, `buf_len`, `buf_free`, `ibuf_new`, `ibuf_push`, `ibuf_get`, `ibuf_set`, `ibuf_len`, `ok`, `err`, `to_json`, `fs_read_file`, `fs_write_file`, `clock_ns`, `sleep_ms`, `sqrt_f64`, `abs_f64`, `ushr64`, `popcnt64`, `args_count`, `args_get`, `stdin_read_line`, `cpu_threads`, `cpu_simd_tier`.

## Appendix B: Complete Compile-Time Error Reference (`E0010`–`E0605`)

| Code | Meaning | Fix |
| :---: | :--- | :--- |
| `E0010` / `E0020` | Lexical / Syntax error | Close strings/comments; check reserved keywords (`pass`) & `:` in `struct` |
| `E0030` | Missing `use` module or `@cImport` header | Check `use std.<module>` spelling or `.h` path |
| `E0101` / `E0102` | Reference `&T` in `struct` / returned from fn | Return by value or `T ! E` |
| `E0201` / `E0202` / `E0203` / `E0204` | Use-after-move / unisolated `spawn` / loop-outer move / `par_for` race | Respect linear ownership & disjoint parallel writes |
| `E0301` | Mutating immutable binding (`:=` / `let`) | Declare with `var` or `mut` |
| `E0401`–`E0408` | Type / return / unresolved / arity / missing return / div-by-0 / bad `break` / cyclic struct | Match types, import module, add `else`/return path |
| `E0501` / `E0502` / `E0503` | Capability violation / unsanitized `tainted[str]` sink / `unsafe` outside block | Pass `Cap`, sanitize via `std.taint`, or wrap in `unsafe { ... }` |
| `E0601`–`E0605` | `@no_alloc` heap alloc / `Tensor` shape mismatch / `comptime` VM or assert fail / `@cImport` | Remove heap allocs, align tensor dims, fix compile-time expression |

## Appendix C: 4-Week Mastery Roadmap & Full 143-Module Reference Link

1. **Week 1 (Core Flow Syntax):** Run `examples/basics/flow_syntax_showcase.vyn`; master `:=`/`var`, `data`, `enum`, `fn =>`, `when`, `guard`, `1..=n`, `step`/`down`, `repeat`, `[...]`, `|>`, `T ! E`, and build a CLI tool using `std.{fs, cli, str, fmt}`.
2. **Week 2 (Perceus 0-GC, Containers & Algorithms):** Master `move`, `std.ds`, `std.algo`, `std.graph`, Generics (`std.vec`), and `Table[T]` SIMD loops.
3. **Week 3 (Web, Databases, Security & Native GUI):** Build an HTTP + SQLite/Postgres + JWT service (`std.{net, web, sqlite, postgres, jwt, url}`), run `std.sec_test`, and build a `< 12 MB` Photon-D2D desktop app (`examples/ui/antigravity_ui.vyn`).
4. **Week 4 (Data Science, AI/LLM, GPU & Hardened Shipping):** Analyze data with `std.{dataframe, stats, linalg, ml}`, explore `std.{ai_gguf, cuda, ai_harness, mcp}`, benchmark with `std.bench`, and ship `-O3 --shield --emit-map` binaries across 11 targets.

> **Full 143-Module / 3,208-API Alphabetical & Domain Reference:** [**`docs/STDLIB_FULL_REFERENCE.md`**](../STDLIB_FULL_REFERENCE.md).
