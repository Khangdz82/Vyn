# Contributing to Vyn

Thank you for your interest in contributing to the Vyn programming language and toolchain. All changes to `master` must be submitted via Pull Request, reviewed by a code owner (`.github/CODEOWNERS`), and pass automated CI checks (`.github/workflows/ci-protect.yml`).

Participation in this project is governed by the [Code of Conduct](CODE_OF_CONDUCT.md). For security issues, follow [SECURITY.md](SECURITY.md) rather than opening a public issue or PR.

## Engineering Principles

1. **100% Self-Hosted Pure Vyn:** Compiler passes (`compiler/`) and standard library modules (`std/`) must be written in pure Vyn (`.vyn`). Do not add LLVM, GCC, Clang, MSVC, Python, or Node.js dependencies to the compiler or runtime.
2. **Deterministic Builds & Zero Temp Artifacts:** `vync check`, `vync test`, and `vync run` must leave zero leftover temporary files behind. Compiler binaries must remain bit-for-bit reproducible across 3-stage self-hosting bootstrap.
3. **Verifiable Claims Only:** Any performance, binary-size, or security claim added to documentation must be backed by a reproducible command and verbatim measured output in `benchmarks/`.
4. **Safety Invariants:** Never weaken Perceus ownership and borrow checking (`E0201`–`E0216`), capability attenuation (`E0501`/`E0504`), taint tracking (`E0502`), `unsafe` boundaries (`E0503`), or `--shield` runtime traps.

## Development Workflow

1. Fork or branch from `master` using a descriptive branch name (`feat/...`, `fix/...`, `perf/...`, `docs/...`, `chore/...`).
2. Keep pull requests focused and atomic.
3. Run the required verification gates locally before opening a PR.

## Required Verification Gates

The single definition of "done" is the verification ladder in [`.agents/rules/vyn-no-break-rules.md`](.agents/rules/vyn-no-break-rules.md) §0. In short:

```powershell
# L1 - before EVERY commit (docs-only included): must print `findings=0`
.\bin\vync.exe run tools/strict_gate.vyn

# L2 - compiler/, codegen-relevant std/, or any runtime change: full execution differential + byte-identical bin/
.\bin\vync.exe run tools/strict_gate.vyn -- --exec --repro
.\bin\vync.exe run tools/verify_gate.vyn
.\bin\vync.exe run tools/alive_check.vyn
```

### 3-Stage Deterministic Bootstrap (mandatory when editing `compiler/`)

Same flags as `bin/` and `release.yml` (`-Os`, `--verify-ir` on stages 2 and 3); run from the repo root with relative paths:

```powershell
.\bin\vync.exe build compiler/main.vyn -Os -o vync_s1.exe
.\vync_s1.exe build compiler/main.vyn -Os --verify-ir -o vync_s2.exe
.\vync_s2.exe build compiler/main.vyn -Os --verify-ir -o vync_s3.exe
(Get-FileHash vync_s2.exe -Algorithm SHA256).Hash -eq (Get-FileHash vync_s3.exe -Algorithm SHA256).Hash
.\bin\vync.exe run tools/verify_gate.vyn -- --audit-seh=vync_s3.exe --strict-seh
Remove-Item -Force vync_s1.exe, vync_s2.exe, vync_s3.exe
```

`SHA256(vync_s2.exe)` must equal `SHA256(vync_s3.exe)` bit-for-bit, and the rebuilt `bin/` binaries must be committed in the same change (`strict_gate -- --repro` proves it).
