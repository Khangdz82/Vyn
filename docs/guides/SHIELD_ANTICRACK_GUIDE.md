# Vyn Anti-Crack Shield v6 Guide (`std::shield`)

100% Pure Vyn, zero-GC (`@no_alloc` hot paths), zero external dependencies. Importing `use std::shield` transitively provides 8 cohesive anti-crack and RASP (Runtime Application Self-Protection) modules built on strict RFC 8032 Ed25519, XChaCha20-Poly1305 AEAD, BLAKE3-256, kernel CSPRNG, and guard-paged locked memory.

## 1. Module Map

| Module | Protection Layer | Key APIs |
|---|---|---|
| `std::shield` | Unified umbrella, Hensel MBA v1, `ShieldMesh`, turnkey session bootstrap | `shield_fortress_bootstrap`, `shield_session_free`, `shield_mba_seal`, `shield_detect_hook_bytes` |
| `std::shield_mba` | 3-round context-bound MBA v2, constant-time Shamir $GF(2^8)$ $(k,n)$ sharing, rolling anti-freeze cell | `shield_mba_seal_v2`, `shield_mba_unseal_v2`, `shield_mba_verify_v2`, `shield_shamir_split`, `shield_shamir_reconstruct`, `ShieldCell` (`shield_cell_*`) |
| `std::shield_vault` | Split-key AEAD heap blob & hardware `PAGE_NOACCESS` + `VirtualLock`/`mlock` + `MADV_DONTDUMP` RAM vault | `ShieldBlob` (`shield_blob_*`), `ShieldVault` (`shield_vault_create`, `shield_vault_read`, `shield_vault_rekey_same_len`, `shield_vault_destroy`) |
| `std::shield_guard` | BLAKE3-256 self-hashing randomized integrity mesh (anti-tag-patch) & x86_64/ARM64 hook/NOP scanner | `ShieldMeshV2` (`shield_mesh2_*`), `shield_scan_code_threats`, `shield_scan_arm64_hooks`, `unsafe shield_scan_raw_code` |
| `std::shield_os` | Cross-platform OS anti-debug (PEB/Win32/NT/TracerPid), DR0..DR7 HWBP, NTDLL hook scan, RE DLL/preload scan, RDTSC median timing oracle & live PE `.text` hash | `shield_os_check_debugger`, `shield_os_check_hwbp`, `shield_os_hide_thread_from_debugger`, `shield_os_check_ntdll_hooks`, `shield_os_check_injection`, `shield_os_check_timing_oracle`, `shield_os_pe_text_hash`, `shield_os_full_audit` |
| `std::shield_vm` | Polymorphic encrypted bytecode VM (per-key Fisher-Yates opcode map + PC-entangled stream + BLAKE3 MAC), opaque predicates & key-entangled CFI chain | `ShieldVmBuilder`, `shield_vm_seal`, `shield_vm_exec`, `ShieldCfiChain` (`shield_cfi_*`), `shield_opaque_true`, `shield_opaque_false` |
| `std::shield_drm` | Strict Ed25519 offline licenses (`VYNLIC1`), Shamir-protected pubkey verify, salted HWID, AEAD anti-rollback & branchless silent key poisoning | `shield_hwid_compute`, `shield_license_issue`, `shield_license_verify`, `shield_license_verify_shamir_pk`, `shield_rollback_seal`/`verify`, `shield_entangle_secret_key`, `shield_entitlement_seal`/`open` |
| `std::shield_wb` | `@whitebox` GF(2^8)+MBA 4-round Feistel PRF, anti-replay nonce gate, split-key encrypted string table & live-memory vs on-disk PE `.text` cross-check | `shield_wb_prf64`, `shield_challenge_answer`/`verify`, `ShieldNonceGuard`, `ShieldStrTable`, `shield_verify_mem_vs_disk_text`, `shield_verify_live_text_sig` |
| `std::shield_unix` | Unix/Linux/macOS core-dump & ptrace hardening (`PR_SET_DUMPABLE=0`, `RLIMIT_CORE=0`, `PT_DENY_ATTACH`, `PR_SET_NO_NEW_PRIVS`), `/proc/self/maps` Frida/RWX scanner & ELF64 `.text` BLAKE3+Ed25519 attestation | `shield_unix_disable_core_dumps`, `shield_unix_no_new_privs`, `shield_unix_check_proc_maps`, `shield_elf_text_hash`, `shield_unix_self_elf_text_hash`, `shield_unix_verify_elf_sig` |

## 2. Production Build Command

Always combine `std::shield` runtime defenses with compiler-level `--shield`, `@shield`, `@whitebox`, and `@secret("...")`:

```bash
bin/vync.exe build app.vyn -O3 --shield -o app.exe
```

## 3. Recommended Defense-in-Depth Flow (No Single-Branch Patch Point)

1. Verify live memory vs on-disk `.text` (`shield_verify_mem_vs_disk_text()`) and/or Ed25519 `.text` signature (`shield_verify_live_text_sig`).
2. Run `shield_fortress_bootstrap(...)` to execute OS anti-debug/HWBP/NTDLL/injection/timing audit, strict Ed25519 + HWID license verification, and key-entangled `ShieldCfiChain` derivation.
3. Keep high-value runtime values in `ShieldCell` (anti-freeze rolling MAC) and keys/tokens in `ShieldVault` (`PAGE_NOACCESS` at rest + XChaCha20-Poly1305).
4. Decrypt critical feature payloads using `shield_entitlement_open(sess.session_key32, ...)` so NOP-ing or patching any check silently yields a poisoned key instead of exposing a single branch to flip.
5. Move critical license/scoring formulas into `ShieldVm` encrypted bytecode sealed with per-release keys.
