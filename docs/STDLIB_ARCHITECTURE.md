# Vyn v1.2.6 Standard Library Architecture (Two-Tier Design)

Vyn v1.2.6 ships **`218` pure-Vyn standard library modules** (`168` core `std/*.vyn` modules + `50` `std/py/*.vyn` scientific/AI/Python-ecosystem modules, `133,810` total lines) with zero external C/Python runtime dependencies.

To ensure clean ergonomics and SemVer API stability while retaining zero-dependency batteries-included coverage, the standard library is organized into **two tiers**:

## Tier 1 — Stable Core `std` (Recommended Canonical Imports)

Start every application with these minimal, non-overlapping canonical modules:

| Domain | Canonical Import | Unified Modules | Key APIs |
| :--- | :--- | :--- | :--- |
| **Core & Data Structures** | `use std::core` | `str`, `fmt`, `ds`, `algo`, `vec` | `DynIntVec`, `StrVec`, `DynMap`, `StrMap`, `BitSet`, `sort_i64` ($O(N)$), `Box[T]`, `Option[T]` |
| **I/O & Filesystem** | `use std::io` | `fs`, `path`, `shutil`, `glob`, `tempfile` | `fs_read_text`, `fs_atomic_write`, `fs_mkdir_all`, `fs_list_dir`, symlink-safe copies |
| **OS Environment** | `use std::env` | `sys`, `cli` | `sys_env_get`, `sys_env_set`, `sys_cwd`, `sys_pid`, CLI flag parsing |
| **Subprocesses** | `use std::process` | `subprocess` | Zero-shell argument-vector process spawning & capture |
| **Networking & Web** | `use std::net`, `use std::tls`, `use std::http`, `use std::web`, `use std::url`, `use std::ws` | `socket`, `requests`, `fetch` | TCP/UDP, WinHTTP/OpenSSL TLS 1.3, HTTP/1.1, `:param` router, SSRF guard, WebSockets |
| **Data Formats** | `use std::json`, `use std::toml`, `use std::csv`, `use std::regex`, `use std::compress` | `json_dom`, `zlib`, `encoding`, `binary` | SWAR JSON, TOML, CSV, ReDoS-safe regex, gzip/zlib, Base64/Hex |
| **Concurrency** | `use std::threading`, `use std::futures`, `use std::sync`, `use std::async_io` | — | Zero-GIL OS threads, `ThreadPool`/`Future`, mutexes, atomics, channels |
| **Security & Capabilities** | `use std::cap`, `use std::taint`, `use std::crypto`, `use std::auth`, `use std::os_auth` | `secrets`, `jwt`, `shield` | `RootCap`/`FsCap`/`NetCap`, `tainted[str]` (`E0502`), SHA-256, Argon2id, TOTP, DPAPI |
| **Math & Time** | `use std::math`, `use std::decimal`, `use std::time`, `use std::datetime`, `use std::rand` | — | Fixed-point `dec`, high-res clocks, CSPRNG/PRNG |
| **FFI & Testing** | `use std::ffi`, `use std::test_kit`, `use std::bench`, `use std::log` | `logging` | 16-arg Win64/SysV C-ABI FFI, `@test` assertions, micro-benchmark stats |

## Tier 2 — Official First-Party Domain Suites (Bundled Now, Modularized for `vynpm` v2)

Specialized vertical suites remain included out-of-the-box and are grouped cleanly by domain for future `vynpm` package distribution:

- **`vyn-photon` (Zero-Chromium Native Desktop UI):** `photon`, `ui`, `gui`, `html`, `css`, `ui_tailwind`, `ui_layout`, `ui_render`, `ui_js`, `ui_signal`, `webview`
- **`vyn-ai` (Scientific Computing, Data Science & AI/GPU):** `linalg`, `numeric`, `prob`, `bigint`, `dataframe`, `stats`, `ml`, `cuda`, `ai_*`, `faiss`, `llama`, `tiktoken`, `safetensors`
- **`vyn-db` (Databases & Storage Engines):** `postgres`, `sqlite`, `mysql`, `redis`, `kv_acid`, `db_pool`
- **`vyn-sec` (Deep Security Testing & Fuzzing):** `sec_test`, `sec_fuzz`, `sec_sast`, `sec_oracle`, `sec_meta`, `sec_instr`, `sec_mutate`, `sec_corpus`
- **`vyn-mcp` (AI Agent Protocol SDK):** `mcp`, `mcp_python`, `agent_toolkit`
- **`vyn-game` & `vyn-embedded`:** `game_*`, `math3d`, `audio`, `kernel`, `ring_bridge`, `iot`, `semiconductor`

> **Backward Compatibility:** All 147 `std/*.vyn` modules remain 100% compatible with existing `use std::<mod>` imports.
