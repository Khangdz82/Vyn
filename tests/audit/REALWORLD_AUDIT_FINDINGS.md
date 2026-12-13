# Real-World Security, Memory & Compiler Audit Findings

> **Resolution Status (`v1.2.6`, commit `4d6f4d5`):** **All 9 / 9 findings below are RESOLVED and verified fixed** (`./bin/vync.exe run tests/audit/deep_security_diff_trap_runner.vyn` -> `opt_diff_fails=0 | trap_fails=0 | compiler_crashes=0 | active_vuln_findings=0`).

Empirical bugs and vulnerabilities originally discovered by the real-world test, memory-check, adversarial security, optimizer-differential, and compiler-soundness suites on branch `test/realworld-security-memory-stress` against `vync 1.2.5-selfhosted` (commit `b2bd7b4`).

All 9 findings below are dynamically reproduced on demand via:

```bash
./bin/vync.exe run tests/audit/deep_security_diff_trap_runner.vyn
```

---

## Summary Matrix

| # | Severity | CWE / Class | Location | Summary |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **CRITICAL (P0)** | CWE-416 (Safe-Vyn UAF Read/Write) | `compiler/sema/types.vyn:1501` | Same-call borrow+move alias `killer(x, move x)` compiles with 0 errors and silently reads & overwrites a newly allocated `ByteBuf` in 100% safe Vyn (0 `unsafe`, 0 traps, exit 0) |
| 2 | **CRITICAL (P0)** | CWE-415 / CWE-416 | `compiler/sema/perceus.vyn:1023` | `move struct.field` (`buf_free(move h.b)`) is not tracked by Perceus linear move state — UAF and double-free on struct fields pass `vync check` with 0 errors |
| 3 | **CRITICAL (P0)** | Compiler Miscompilation / Hang | `compiler/codegen/x86_64/stmt.vyn:386` | `emit_temporal_tiled_simd_ax` on `while s < N { for b in t { ... }; s += 1 }` silently skips the entire loop at `-O0` (`s=0`, data untouched) and enters an infinite loop (hangs) at `-O2`/`-O3`/`-Os` |
| 4 | **HIGH** | CWE-841 (Typestate Auth Bypass) | `compiler/sema/typestate.vyn` | Passing an inline constructor `close_s(move Sess(id = 1))` to a `@transition(Authed -> Closed)` function skips `Authed` entirely, bypassing both `E0720` and `E0722` |
| 5 | **HIGH** | CWE-190 (Financial Overflow) | `std/decimal.vyn:86` | `checked_dec_mul` checks `aa > 300000d and bb > 300000d`; asymmetric operands (`1000000000.00d * 200000.00d`) bypass the check, returning corrupted `37294240988.46` under `-O2` or crashing under `--shield` instead of `err(703)` |
| 6 | **HIGH** | CWE-444 (HTTP Parser Differential) | `std/simd_json.vyn:341` | `shttp_parse_req` accepts missing HTTP/1.1 `Host`, negative/non-numeric `Content-Length: -5`, standalone `Transfer-Encoding: chunked`, and `/../../etc/passwd` traversal — diverging from `std/http.vyn` `http_parse_request` |
| 7 | **MEDIUM** | State Divergence / Memory Leak | `std/kv_acid.vyn:532` | `kv_compact(mut db, now_unix)` purges expired keys from disk and `key_log`, but leaves them in `db.live_vals`/`db.live_exps` (returning stale expired data on `kv_get(db, k, 0)`) |
| 8 | **MEDIUM** | CWE-190 (Signed Wrap-Around) | `std/graph.vyn:146` | `graph_dijkstra` computes unchecked `nd := d + w`; large positive edge weights wrap to negative distances (`-9223372036854775716`) under `-O2` or trap under `--shield` |
| 9 | **LOW** | Broken Regression Test | `tests/pass/perceus_memory_leak_stress.vyn:76` | Asserts `total_len != 500000 * 21` for 20-byte string `"vyn_zero_gc_stress_" + digit`; fails `vync test` (exit 1) while silently exiting 0 under `vync run` because `fn main()` returns void |

---

## Detailed Findings & Minimal Reproducers

### Finding #1 — Safe-Vyn Silent Heap Use-After-Free Read & Corruption (`compiler/sema/types.vyn:1501-1555`)
- **Impact**: Arbitrary silent cross-object heap read and write corruption in 100% safe Vyn without any `unsafe` block, bypassing both `vync check` and runtime `--shield`.
- **Root Cause**: `E0205` aliasing checks in `compiler/sema/types.vyn:1501` only activate for `mut`/`&` parameters (`need_alias`), ignoring `pmode_move()` aliasing a borrowed parameter in the same call expression. Left-to-right Perceus evaluation checks argument 0 (`x`) before argument 1 (`move x`) marks `x` moved.
- **Minimal Reproducer**:
  ```vyn
  fn killer(a: ByteBuf, move b: ByteBuf) -> i64 {
      buf_free(move b)
      v1 := buf_new(4096)
      buf_push_str(v1, "SECRET_A")
      if buf_len(a) > 0 { buf_set(a, 0, 88) } // silently overwrites v1[0] 'S'(83) -> 'X'(88)!
      c0 := buf_get(v1, 0)
      buf_free(move v1)
      return c0
  }
  fn main() -> i32 {
      x := buf_new(4096)
      buf_push_str(x, "INIT")
      println(f"{killer(x, move x)}") // prints 88, exits 0!
      return 0
  }
  ```
- **Remediation**: Extend `E0205` in `compiler/sema/types.vyn` so any `pmode_move()` argument forbids the same root variable from appearing in any other argument (borrowed, `mut`, or `move`) of the same call.

### Finding #2 — Struct-Field `move h.b` UAF & Double-Free Bypass (`compiler/sema/perceus.vyn:1023`)
- **Impact**: Moving an owned field out of a struct (`buf_free(move h.b)`) does not invalidate `h.b` or `h`, permitting compile-time-accepted double-frees and use-after-frees in safe Vyn.
- **Minimal Reproducer**:
  ```vyn
  struct Holder { b: ByteBuf }
  fn main() -> i32 {
      h := Holder(b = buf_new(64))
      buf_free(move h.b)
      buf_free(move h.b) // passes `vync check` with 0 diagnostics!
      return 0
  }
  ```
- **Remediation**: Track moved field paths (or invalidate the owning struct binding on partial field move) in `compiler/sema/perceus.vyn`.

### Finding #3 — Temporal Tiled AVX2 SIMD Miscompilation & Infinite Loop (`compiler/codegen/x86_64/stmt.vyn:386-571`)
- **Impact**: Any SoA loop matching `try_plan_temporal_while_simd` (`while s < steps { for b in table { ... }; s += 1 }`) silently executes 0 iterations at `-O0` (data left untouched, `s == 0`) and hangs in an infinite loop at `-O2`/`-O3`/`-Os`. Running with `--simd=scalar` produces the exact expected result (`s == 10`, `px == 13.75`).
- **Root Cause**: `emit_temporal_tiled_simd_ax` loads `steps_slot` / `s_slot` directly via raw `mc_load_rax`/`mc_load_rcx` stack offsets, failing to materialize constant `steps_e` at `-O0` and reading uninitialized stack memory for register-promoted `s` under `-O2`/`-O3`/`-Os`.
- **Remediation**: Materialize `steps_e` and `s_slot` via register-promotion-aware load/store helpers (or flush/exclude `s_slot` from `fpromo` when `tplan` is active) and add a non-multiple-of-8 differential test across `-O0`, `-O2`, `-O3`, and `--simd=scalar`.

### Finding #4 — Typestate Inline Constructor Protocol Skip (`compiler/sema/typestate.vyn`)
- **Impact**: Passing `move Sess(id = 1)` inline to a `@transition(Authed -> Closed)` function skips the `Authed` state entirely (`Init -> Closed`) without raising `E0720`, and leaks unclosed obligations when assigned from an inline transition call.
- **Remediation**: In `ts_check_expr`, evaluate inline constructor expressions (`nk_struct_lit` / `nk_call` producing a `@typestate` struct) as having state `0` (`Init`) and enforce `from_state == 0` when consumed by a `@transition` parameter.

### Finding #5 — `checked_dec_mul` Asymmetric Overflow Bypass (`std/decimal.vyn:86-94`)
- **Impact**: `checked_dec_mul(1000000000.00d, 200000.00d)` returns silent garbage `37294240988.46` under `-O2` (and crashes under `--shield`) instead of `err(703)`.
- **Root Cause**: `if aa > 300000.00d and bb > 300000.00d` only triggers when *both* operands exceed `300_000.00d`.
- **Remediation**: Check `if bb != 0.00d and aa > (MAX_RAW / bb_raw)` (using exact scaled integer overflow bounds before multiplication).

### Finding #6 — Zero-Copy HTTP Parser Security Differential (`std/simd_json.vyn:341-425` vs `std/http.vyn:243`)
- **Impact**: `shttp_parse_req` accepts HTTP/1.1 requests with missing `Host`, duplicate `Host`, negative/malformed `Content-Length: -5`, standalone `Transfer-Encoding: chunked`, and `/../../etc/passwd` traversal that `http_parse_request` rejects (CWE-444 desync risk).
- **Remediation**: Enforce `Host` presence/uniqueness on HTTP/1.1, strict decimal `Content-Length` parsing matching `body_len`, reject standalone `Transfer-Encoding`, and validate request-target safety consistently with `std/http.vyn`.

### Finding #7 — `kv_compact` Retains Expired Keys in Memory (`std/kv_acid.vyn:532-576`)
- **Impact**: After `kv_compact(mut db, now_unix)`, expired keys are deleted from disk and `db.key_log` but remain inside `db.live_vals` and `db.live_exps`, leaking memory and causing `kv_get(db, expired_key, 0)` to return stale expired values while a reopened DB returns 404.
- **Remediation**: Evict expired keys from `db.live_vals` and `db.live_exps` during `kv_compact` when `now_unix > 0`.

### Finding #8 — `graph_dijkstra` Unchecked Distance Overflow (`std/graph.vyn:146`)
- **Impact**: `nd := d + w` overflows when `d + w > i64::MAX`, wrapping to a negative distance (`< inf`) and corrupting shortest-path outputs under `-O2`, or trapping under `--shield`.
- **Remediation**: Guard with `if w < inf - d { nd := d + w; ... }` before adding.

### Finding #9 — Existing Silent Broken Test (`tests/pass/perceus_memory_leak_stress.vyn:76`)
- **Impact**: `test_explicit_move_and_owned_str_500k_no_leak` asserts `total_len != 500000 * 21` while pushing 20 bytes (`"vyn_zero_gc_stress_"` + 1 byte), failing `vync test` with exit 1; `fn main()` has `void` return type so `verify_gate.vyn` (`vync run`) exits 0 despite printing `FAIL: r1=0 r2=1 ...`.
- **Remediation**: Update expected length to `500000 * 20` and change `fn main()` to `fn main() -> i32` returning `1` on any non-zero test status.
