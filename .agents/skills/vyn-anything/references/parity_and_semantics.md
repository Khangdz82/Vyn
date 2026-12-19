# 100% Logic Parity & Cross-Language Semantic Traps (`references/parity_and_semantics.md`)

> **Prime Directive:** A 50x faster port that diverges on 1 edge case is a **broken port**. Use this checklist during **Stage 1 (ANALYZE)**, **Stage 2 (RECORD)**, and **Stage 4 (PORT)** to guarantee zero behavioral drift.

---

## 1. Cross-Language Semantic Trap Matrix

| Semantic Area | Legacy Behavior | Vyn `v1.2.7` Behavior | Exact Parity Fix |
|---|---|---|---|
| **Integer Division (`/` vs `//`)** | **Python/Ruby:** `(-7) // 2 == -4` (floor toward $-\infty$). **JS:** `/` is always `f64`. | `i64 / i64` truncates toward `0` (`-7 / 2 == -3`, like C/Rust/Go/Java). | For Python `//`: `fn py_floordiv(a: i64, b: i64) -> i64 { q := a / b; r := a % b; if r != 0 and ((r < 0) != (b < 0)) { return q - 1 }; return q }` |
| **Integer Modulo (`%`)** | **Python/Ruby:** `(-7) % 2 == 1` (sign of divisor). **C/Rust/Go/Java/JS:** `(-7) % 2 == -1` (sign of dividend). | `i64 % i64` takes sign of dividend (`-7 % 2 == -1`). | For Python `%`: `fn py_mod(a: i64, b: i64) -> i64 { r := a % b; if r != 0 and ((r < 0) != (b < 0)) { return r + b }; return r }` |
| **Integer Overflow** | **Python:** arbitrary precision `BigInt`. **C/C++:** unsigned wraps, signed is UB. **Java/Go:** 2's complement wraps silently. **Rust:** panics in debug, wraps in release. | `+`, `-`, `*` trap signed overflow under `--shield`; `+%`, `-%`, `*%` wrap modulo $2^{64}$. | Use `std::bigint` for arbitrary-precision Python ints; use `+%`, `-%`, `*%` + `ushr64` for wrapping bit-math/hashes/PRNGs/C `uint64_t`. |
| **Right Shift (`>>` vs `>>>`)** | **C/Rust/Go:** arithmetic for signed, logical for unsigned. **Java/JS:** `>>` arithmetic, `>>>` logical. | `>>` is arithmetic on `i64`; `ushr64(x, k)` is unsigned logical shift. | Always use `ushr64(x, k)` when porting unsigned right shifts (`>>>` or C/Rust `u64 >> k`). |
| **String Indexing & Length** | **Python:** Unicode codepoints (`len("é") == 1`). **JS/Java/C#:** UTF-16 code units. **Go/Rust/C:** UTF-8 bytes. | `str_len(s)` and `str_byte(s, i)` are **UTF-8 bytes** (`O(1)`). | Keep byte-level for ASCII/protocols; for Unicode character semantics, decode UTF-8 codepoints via `std::encoding` / `std::str`. |
| **Floating-Point Precision & Ties** | **Python `Decimal` / Java `BigDecimal`:** exact base-10 arithmetic. **IEEE-754 `f64`:** FMA contraction can shift last ULP. | `f64` is IEEE-754 binary64; `std::decimal` provides exact decimal arithmetic. | Never replace `Decimal`/`BigDecimal` money/tax math with `f64` — use `std::decimal`! For `f64` scientific math, check `abs(a - b) <= eps` (e.g., `0.000000000001`). |
| **Short-Circuit & Truthiness** | **Python/JS:** `0`, `""`, `[]`, `None`/`null` are falsy; `a or b` returns operand value. | `and`/`or`/`not` short-circuit on `bool` ONLY (no implicit int/str truthiness). | Write explicit comparisons (`x != 0`, `str_len(s) > 0`, `svec_len(v) > 0`). |
| **Map Iteration Order** | **Python 3.7+ `dict` / JS `Map`:** insertion order preserved. **Go `map` / Rust `HashMap`:** randomized order. | `StrMap`/`DynMap` hash order is NOT insertion order. | If output order matters (JSON keys, deterministic reports), track keys in a parallel `StrVec` or sort keys with `std::algo` before emitting. |
| **Line Endings (Windows vs Unix)** | Windows tools emit `\r\n`; Unix/Python `newline="\n"` emits `\n`. | `println` emits `\n`. | Normalize `\r\n` -> `\n` in differential diff (`vyn_anything.vyn diff` does this automatically) unless binary wire format requires exact `\r\n` (HTTP/SMTP/RESP). |
| **Mutating Aliased Slices/Lists** | **Python/JS/Go:** `b = a` aliases the same list/slice; mutating `b` mutates `a`. | Perceus ownership forbids hidden mutable aliasing. | Explicitly pass `mut` or clone when legacy code relies on independent copies vs shared mutation; audit every slice/list assignment. |
| **Error & Exit Code Parity** | Exceptions, `Result::Err`, non-zero exit codes, `stderr` messages. | `T ! i64` error unions + `main() -> i32`. | Map every legacy failure path to `err(code)` and preserve exact exit code & error contract. |

---

## 2. Golden Oracle Protocol (Stage 2 -> Stage 5)

Every port MUST define a **Golden Oracle** before writing Vyn code:

1. **Minimum Vector Coverage (5 Buckets):**
   - **Bucket A — Nominal:** 3–5 realistic production inputs.
   - **Bucket B — Empty & Minimal:** Empty string `""`, empty file, `N = 0`, `N = 1`, all-zero vector.
   - **Bucket C — Numeric & Index Boundaries:** Negative numbers, `0`, `-1`, `1`, large values (`10^9`, `i64` extremes), off-by-one boundaries (`n - 1`, `n`).
   - **Bucket D — Encoding & Formatting:** Whitespace, tabs, quotes, UTF-8 multi-byte chars, trailing newlines, precision rounding (`0.5`, `-0.5`, `1e-9`).
   - **Bucket E — Error & Adversarial:** Invalid syntax, missing required fields, division by zero, out-of-bounds indices, malformed inputs -> verify identical error/exit behavior without crashing.

2. **Tolerance Rules:**
   - **Strings, JSON, Integers, Crypto/Hashes, Compression, Binary Wire Formats, Exit Codes:** **0 tolerance — MUST match bit-for-bit.**
   - **Floating-Point Scientific / ML / Linear Algebra:** Relative + absolute tolerance `|got - exp| <= atol + rtol * |exp|` (typical `atol = 1e-12, rtol = 1e-9` for `f64` linear algebra; `1e-6` for iterative ML/SGD with fixed RNG seed).
   - **Stochastic Algorithms (Monte Carlo, RF, K-Means):** Pin identical deterministic PRNG sequences or compare distribution invariants (mean, variance, AUC within tolerance) using `std::prob` / `std::stats`.

3. **Property & Fuzz Parity (High-Risk Modules):**
   For parsers, codecs, auth, URL/path validators, or network protocols, add `std::sec_test` differential fuzzing & metamorphic checks (`meta_url_variants`, `meta_path_variants`, `sast_scan_dir`) to guarantee no hidden crashes or bypasses.

---

## 3. Zero-Drift Verification Checklist

Before moving from Stage 5 (`VERIFY`) to Stage 6 (`LIFT`), confirm:
- [ ] Legacy files untouched (`git diff` shows 0 edits to original source).
- [ ] `vync check --json <file.vyn>` returns `"ok":true` with 0 diagnostics.
- [ ] `vync test <file.vyn>` passes 100% of `@test` cases (Buckets A–E).
- [ ] `vync build -O2 --shield` and `-O3 --shield` both succeed cleanly.
- [ ] `vyn_anything.vyn diff <oracle> <file.vyn>` reports `[PASS]`.
- [ ] Every optimization in Stage 6 re-runs `gate` + `diff` and remains 100% `[PASS]`.
