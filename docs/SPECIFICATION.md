# Vyn Language Specification & Stability Policy (`v1.2.6`)

This document defines the normative core grammar, static type and ownership model, security boundaries, ABI guarantees, and SemVer stability tiers of the Vyn programming language (`.vyn`).

---

## 1. Lexical Structure & Core Grammar (EBNF)

Vyn source files are UTF-8 encoded. Whitespace separates tokens; statement termination is newline- or semicolon-delimited (indentation is **not** semantically significant). Both brace blocks (`{ ... }`), `do ... end` blocks, and single-statement `=>` arrows are accepted.

```ebnf
Program       ::= { TopItem } ;
TopItem       ::= UseDecl | ConstDecl | StructDecl | DataDecl | EnumDecl
                | InterfaceDecl | FnDecl | Stmt ;

UseDecl       ::= "use" ModulePath ;
ModulePath    ::= Ident { ("::" | ".") Ident }
                | Ident "." "{" Ident { "," Ident } "}" ;

ConstDecl     ::= ("const" | "comptime") Ident [ ":" Type ] (":=" | "=") Expr ;
StructDecl    ::= [ "pub" ] [ Attrs ] "struct" Ident [ TypeParams ] "{" { FieldDecl } "}" ;
DataDecl      ::= [ "pub" ] "data" Ident "(" [ ParamList ] ")" ;
EnumDecl      ::= [ "pub" ] "enum" Ident "{" { VariantDecl } "}" ;
VariantDecl   ::= Ident [ "(" ParamList ")" ] [ "," ] ;

FnDecl        ::= [ "pub" ] [ "unsafe" ] [ Attrs ] ("fn" | "def") Ident
                  [ TypeParams ] "(" [ ParamList ] ")" [ "->" ReturnType ]
                  ( Block | "=>" Expr ) ;

ReturnType    ::= Type [ "!" Type ] ;
Block         ::= "{" { Stmt } "}" | "do" { Stmt } "end" ;

Stmt          ::= LetStmt | AssignStmt | IfStmt | WhenStmt | MatchStmt
                | WhileStmt | ForStmt | DeferStmt | GuardStmt
                | ReturnStmt | BreakStmt | ContinueStmt | ExprStmt ;

LetStmt       ::= [ "mut" | "var" | "let" ] Ident [ ":" Type ] (":=" | "=") Expr ;
GuardStmt     ::= "guard" Expr "else" Stmt ;
DeferStmt     ::= "defer" ( Block | Stmt ) ;
```

### Reserved Operators & Literals
- **Boolean operators:** `and`, `or`, `not` (`&&`, `||`, `!` are rejected).
- **Arithmetic:** `+`, `-`, `*`, `/`, `%` (signed overflow traps under `--shield`); intentional 64-bit wrapping arithmetic uses `+%`, `-%`, `*%`.
- **Reserved keyword:** `pass` (no-op statement; cannot be used as an identifier).
- **Strings:** `"..."`, `'...'`, `r"..."`, `"""..."""`, `f"..."`, and backtick template literals `` `...{expr}...` ``.

---

## 2. Static Type System

| Category | Types | Representation |
| :--- | :--- | :--- |
| **Integers** | `i64` (`int`), `i32`, `u8`, `u32`, `u64` | Two's-complement native machine words |
| **Floating-Point** | `f64` (`float`), `f32`, `dual_f32` | IEEE-754 binary64/binary32; `dual_f32` = `(val: f32, deriv: f32)` |
| **Fixed-Point** | `dec` | Scaled 4-decimal exact fixed-point integer |
| **Primitives** | `bool`, `str`, `void` | `str` = `{ ptr, len }` fat slice |
| **Error Unions** | `T ! E` | Register-carried tagged result (`ok(v)` / `err(e)`); unwrapped via `expr or fallback` or `expr or return [v]` |
| **Owned Containers** | `ByteBuf`, `IntBuf`, `Table[T]` | Bounds-checked heap buffers & SoA tables; trap with `exit 101` + stack backtrace on OOB |
| **Generics** | `struct S[T]`, `fn f[T](...)` | Zero-cost compile-time monomorphization (`compiler/sema/generics.vyn`) |
| **Algebraic Types** | `enum` + `match` | Tagged flat structs (SRoA-eligible); exhaustive pattern checking |

---

## 3. Memory Model & Perceus Linear Ownership (0-GC)

Vyn performs **no stop-the-world garbage collection**. Ownership and lifetimes are verified statically in `compiler/sema/perceus.vyn`:

1. **Immutability by Default (`E0301`):** Bindings created with `:=` or `let` cannot be mutated unless declared `mut` or `var`.
2. **Linear Ownership & Move Semantics (`E0201`–`E0205`):**
   - Owned resources (`ByteBuf`, `IntBuf`, `@com_interface` handles) follow linear move rules (`move x`).
   - Use-after-move (`E0201`) and moving outer variables inside loops (`E0203`) are compile-time errors.
   - Mutable COM/aliased exclusivity violations are rejected (`E0205`).
3. **Non-Escaping Borrows (`E0101`–`E0102`):** Borrowed references `&T` cannot be stored in structs (`E0101`) or returned from functions (`E0102`).
4. **Zero-Allocation Hot Paths (`@no_alloc`, `E0601`):** Functions annotated `@no_alloc` fail compilation if they invoke any allocating intrinsic or callee.
5. **Deterministic Cleanup (`defer`):** `defer` statements execute in strict LIFO order along every exit path at zero heap cost.

---

## 4. Security & Isolation Model (`E0501`–`E0504`)

| Code | Enforcement Rule | Mechanism |
| :--- | :--- | :--- |
| **`E0501`** | Capability Attenuation | Ambient I/O rejected in capability-scoped functions unless explicit `RootCap`/`FsCap`/`NetCap` token is passed |
| **`E0502`** | Static Taint Tracking | Values of type `tainted[str]` cannot reach SQL, shell, FFI (`dll_load`/`dll_sym`), or unsanitized sinks without explicit sanitizer |
| **`E0503`** | Enforced `unsafe` Boundary | Raw pointers (`ptr_read_*`, `ptr_write_*`), raw aligned allocations, `dll_load`/`dll_sym`/`c_call_v`, and Ring-0 intrinsics require `unsafe { ... }` or `unsafe fn` |
| **`E0504`** | Package Capability Sandbox & `@frame_pure` | Dependencies in `vyn.toml` receive `caps = []` by default; undeclared OS/FS/Net/`unsafe` calls fail compilation. `@frame_pure` functions reject non-deterministic I/O |

---

## 5. ABI, GPU Layout & Runtime Invariants

- **C FFI (`std::ffi` & `@cImport`):** Direct calling-convention lowering for Win64 x64 and System V AMD64 ABI (up to 16 arguments via `ffi_call_arr`).
- **GPU Struct Layout (`@repr(std430)` & `@align(N)`):** Enforced exact byte offset/stride parity between CPU structs and Khronos `SPIR-V` / Vulkan 1.3 `std430` storage buffers (`compiler/backend/gpu_abi_gate.vyn`), validated in CI against `spirv-val --target-env vulkan1.3`.
- **Win64 SEH Unwind Tables:** All generated `PE32+` executables emit `.pdata` `RUNTIME_FUNCTION` and `.xdata` `UNWIND_INFO` descriptors audited by `tools/verify_gate.vyn -- --strict-seh` (`0` under-described prologues).
- **W^X Memory Protection:** Native executables and in-process JIT slabs (`bin/vync_jit.dll`) never map pages simultaneously writable and executable (`RW` -> `RX`).

---

## 6. SemVer Stability Tiers & Evolution Process (RFCs)

Vyn follows [Semantic Versioning 2.0.0](https://semver.org/):

| Tier | Scope | Stability Commitment |
| :--- | :--- | :--- |
| **Tier 1 — Stable Core** | Core syntax, `vync` CLI flags, `E0101`–`E0605` safety gates, and canonical `std` core modules (`core`, `str`, `fmt`, `ds`, `algo`, `fs`, `path`, `net`, `tls`, `http`, `json`, `crypto`, `ffi`, `threading`, `sync`, `cap`, `taint`) | Backward-compatible across minor releases (`1.x`); deprecations require at least one minor release cycle |
| **Tier 2 — Official Domain Suites** | Bundled vertical suites (`std/py/*`, Lumina/Photon desktop UI, databases, AI/GPU, SecTest, game/physics) | Active evolution; planned modular distribution via `vynpm` packages in `v2.0` |
| **Experimental** | Bare-metal freestanding targets, in-process JIT ABI internals, `@frame_pure` cache internals | May evolve between minor versions with changelog notice |

### Proposing Changes (RFCs)
Substantial changes to grammar, type/ownership rules, ABI, or Tier 1 APIs should be proposed via a [Feature Request / RFC](https://github.com/Khangdz82/Vyn/issues/new?template=feature_request.yml) detailing:
1. Motivation and real-world use case
2. Exact semantics and safety-gate impact (`E0101`–`E0605`)
3. Target backend coverage (`win-x64`, `linux-x64`, `macos-arm64`, `wasm32`, `spirv`)
4. Verification tests (`tests/pass/` and `tests/fail_compile/`)
