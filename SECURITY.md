# Security Policy

## Supported Versions

| Version | Status | Security Fixes |
| :--- | :--- | :--- |
| `v1.2.7` (`master`) | Active | Supported |
| `< v1.2.7` | End of life | Unsupported |

## Reporting a Vulnerability

**Do not report security vulnerabilities via public GitHub Issues or Pull Requests.**

If you discover a vulnerability in the Vyn compiler (`compiler/`), generated machine code or `--shield` runtime protections, static safety gates (`E0101`–`E0605`), `vynpm` capability sandboxing (`E0504`), in-process W^X JIT (`bin/vync_jit.dll`), `vync mcp`/`vync lsp`, or standard library modules (`std/`):

1. Submit a **private Security Advisory** on GitHub:
   [https://github.com/Khangdz82/Vyn/security/advisories/new](https://github.com/Khangdz82/Vyn/security/advisories/new)
2. Include:
   - Exact `vync version` output and target architecture (`win-x64`, `linux-x64`, `macos-arm64`, `wasm32`, `spirv`, etc.).
   - Minimal reproducible `.vyn` input or command line.
   - Expected behavior, observed behavior, and security impact (e.g., sandbox escape, memory corruption, CWE classification).

Maintainers aim to acknowledge valid reports within **72 hours** and coordinate remediation before public disclosure.

## Built-In Security Guarantees & Verification

Vyn enforces defense-in-depth at both compile time and runtime:

- **Compile-Time Safety Gates (`173/173` negative regression tests in `tests/fail_compile/`):**
  - Borrow escape prevention (`E0101`/`E0102`) and Perceus linear ownership (`E0201`–`E0205`).
  - Explicit capability attenuation (`E0501`) and `vyn.toml` package capability sandboxing (`E0504`).
  - Static taint flow enforcement (`tainted[str]`, `E0502`) across SQL/shell/FFI/buffer sinks.
  - Strict `unsafe { ... }` boundary enforcement (`E0503`) for raw memory, FFI, direct Linux kernel syscalls (`sys_linux_syscall6`), and Ring-0 intrinsics.
- **OS-Enforced Kernel Sandboxing & Hardened Binaries:**
  - Linux zero-libc `FsCap` confinement via atomic `openat2` (`RESOLVE_BENEATH | RESOLVE_NO_SYMLINKS | RESOLVE_NO_MAGICLINKS`) + iterative `O_NOFOLLOW` fallback, plus direct kernel `PR_SET_NO_NEW_PRIVS` and Landlock ABI v1–v3 (`std/cap.vyn`, `std/sandbox.vyn`).
  - Native ad-hoc Mach-O `LC_CODE_SIGNATURE` (`0x1D`, SHA-256 4 KB page digests, `CS_ADHOC | CS_LINKER_SIGNED`) for Apple Silicon binaries with zero external `codesign`.
  - Strict `W^X` memory permissions in native outputs and in-process JIT (`VirtualAlloc(RW)` -> `VirtualProtect(RX)`).
  - `--shield` signed-overflow trapping and integrity verification, plus bounds-trapped buffers (`exit 101` with PIE-safe stack backtrace).
  - Deterministic 3-stage self-hosted bootstrap (`SHA256(Stage2) == SHA256(Stage3)`) verified on both Windows x64 and Apple Silicon ARM64 on every CI run.
  - Release archives ship with `SHA256SUMS.txt` and SLSA Build Provenance attestations verified automatically by `install.sh` and `install.ps1`.
