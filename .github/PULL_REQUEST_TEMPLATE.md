## Summary
<!-- Concisely describe what this PR changes, why, and the scope of affected files. -->

## Type of Change
- [ ] Compiler (`compiler/`)
- [ ] Standard Library (`std/`)
- [ ] Tooling / Packaging / CI (`.github/`, `packaging/`, `tools/`, `editors/`)
- [ ] Benchmarks / Documentation (`benchmarks/`, `docs/`, `README.md`)

## Verification Evidence
<!-- Paste verbatim verification outputs or check off applicable gates. -->
- [ ] Pure Vyn (`.vyn`) policy respected for compiler & stdlib (no unapproved external runtime/build dependencies)
- [ ] Strict no-break gate: `bin/vync.exe run tools/strict_gate.vyn` -> paste the `[STRICT GATE] findings=0 ...` line
- [ ] **If `compiler/`, codegen-relevant `std/` or runtime behaviour changed:** `strict_gate -- --exec --repro` + `tools/verify_gate.vyn` + `tools/alive_check.vyn` (paste summary lines)
- [ ] **If `compiler/` changed:** 3-stage deterministic bootstrap verified (`SHA256(s2) == SHA256(s3)`, `-Os --verify-ir`), PE SEH audit (`0` S1), rebuilt `bin/` committed
- [ ] **If benchmarks/metrics changed:** Raw reproducible script output & exact commit hash attached
