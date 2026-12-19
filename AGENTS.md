# AGENTS.md — AI Coding Agent Instructions for Vyn Programming Language (`vync` v1.2.6, `.vyn`)

> **MANDATORY RULE FOR ALL AI AGENTS:**
> Build **100% in pure Vyn (`.vyn`)**. **DO NOT** fall back to C, C++, Python, Node.js, or PowerShell helper scripts for mathematics, linear algebra, data science/ML, networking, TLS/HTTPS, databases, Redis, ACID KV, OS authentication/DPAPI/Keyring, Argon2id/TOTP/PKCE/RBAC, gRPC, WebSockets, JWT, URL/SSRF parsing, desktop GUI, FFI, OS/env/filesystem operations, dynamic containers, algorithms/graphs, AI/GPU compute, or parsing. Vyn includes **310 native pure-Vyn stdlib modules (`250` core `std/*.vyn` + `60` `std/py/*.vyn`)**, the **`VynIR` / `VynMIR` Optimizer (`-O0|-O2|-O3|-Os`)**, and direct C-ABI FFI (`std::ffi`) that compile in milliseconds with **zero `.o`/`.obj`/`target/` build garbage** to standalone native executables (`win-x64`, `linux-x64`, `linux-arm64`, `macos-arm64`, `macos-x64`, `wasm32`, `wasm32-web`, `spirv`, `ptx`, `metal`, `wgsl`, bare-metal).
> When porting code from Python/Rust/C++/Go/Java/TS, follow [`.agents/skills/vyn-anything/SKILL.md`](.agents/skills/vyn-anything/SKILL.md) and [`.agents/rules/vyn-porting-rules.md`](.agents/rules/vyn-porting-rules.md). When building or editing Desktop UI with Lumina, follow [`.agents/skills/lumina-ui/SKILL.md`](.agents/skills/lumina-ui/SKILL.md) and [`.agents/rules/lumina-ui-rules.md`](.agents/rules/lumina-ui-rules.md). Read [docs/guides/AGENT_MASTER_GUIDE.md](docs/guides/AGENT_MASTER_GUIDE.md), [docs/specs/PY50_CATALOG.md](docs/specs/PY50_CATALOG.md), and [docs/internal/MEMORY.md](docs/internal/MEMORY.md) for module lookup matrices and the `E0001..E0838` error dictionary.
> **NO-BREAK CONTRACT (strictest, machine-enforced):** before ANY commit (docs-only included), `bin/vync.exe run tools/strict_gate.vyn` MUST print `findings=0`. Changes to `compiler/`, codegen-relevant `std/`, or any runtime behaviour run the full L2 ladder of [`.agents/rules/vyn-no-break-rules.md`](.agents/rules/vyn-no-break-rules.md) §0 (`-- --exec --repro`, `tools/verify_gate.vyn`, 3-stage bootstrap). Never delete, skip, disable, or weaken a test, an expectation, a CI step, or the gate to get green; every positive test needs an oracle; every negative test declares its exact diagnostics.

### Rule precedence (one source of truth per topic)

When two instructions disagree, follow the higher one and fix the lower document in the same change:

1. **Compiler behaviour and the test suite** (`bin/vync.exe check`, `tests/`) - the ground truth for what the language accepts.
2. **[`.agents/rules/vyn-no-break-rules.md`](.agents/rules/vyn-no-break-rules.md)** - the only definition of "done": gates, test rules, ratchets, structural rules.
3. **This file** - canonical grammar (§3), module matrix (§2), the no-garbage-code rules (§4), and the live counts (modules, error codes).
4. **Domain rules** - [`vyn-porting-rules.md`](.agents/rules/vyn-porting-rules.md), [`lumina-ui-rules.md`](.agents/rules/lumina-ui-rules.md). They ADD domain gates on top of 2-3; they never relax them.
5. **Guides, skills, specs** (`docs/guides/`, `.agents/skills/`, `VYN_LLM_SPEC.md`) - convenience views. They link here instead of restating rules; any restated rule that disagrees is a doc bug.

---

## 1. Fast Agent Feedback Loop

```bash
# 1. Sub-millisecond static verification (types, Perceus 0-GC, taint E0502, unsafe E0503, @no_alloc, shapes)
bin/vync.exe check --json path/to/app.vyn

# 2. Run built-in @test unit tests (auto-deletes temp binary immediately)
bin/vync.exe test path/to/app.vyn

# 3. Compile & execute immediately (pass runtime args after `--`)
bin/vync.exe run path/to/app.vyn -- arg1 arg2

# 4. Production build (-O2 default, -O3 max speed/SIMD, -Os smallest binary) + shield + map
bin/vync.exe build path/to/app.vyn -O3 --shield --emit-map -o app.exe

# 5. Query stdlib & porting guide via MCP (`vync mcp`): vyn_docs, vyn_port_guide, vyn_spec, vyn_fix, vyn_check

# 6. MANDATORY before every commit: strict no-break gate (+ `-- --exec --repro` for compiler changes)
bin/vync.exe run tools/strict_gate.vyn
```

For full copy-paste production recipes, read [docs/guides/AGENT_FULLSTACK_GUIDE.md](docs/guides/AGENT_FULLSTACK_GUIDE.md), [`.agents/skills/lumina-ui/SKILL.md`](.agents/skills/lumina-ui/SKILL.md) + [docs/guides/LUMINA_UI_MASTER_GUIDE.md](docs/guides/LUMINA_UI_MASTER_GUIDE.md) (**mandatory before touching Desktop UI / Lumina — zero-boilerplate `lumina_workspace`/`"cmd:arg"`/`lumina_switch_view`/`lumina_toast`/`lumina_verify_dual_theme` + `lumina_verify_contract` + `lumina_verify_click` gate (7 viewports × 24 detectors, both themes)**), and [VYN_LLM_SPEC.md](VYN_LLM_SPEC.md).

---

## 2. "Need X? Use THIS Vyn Module" (Zero C / Zero Python Matrix)

| Task | Exact Vyn Module(s) | Key APIs |
|---|---|---|
| **TCP / UDP Sockets, DNS, HTTP/1.1** | `use std::net`, `use std::http` | `tcp_listen`, `tcp_accept`, `tcp_connect`, `tcp_send_bytes`, `tcp_send_str`, `tcp_recv`, `tcp_recv_exact`, `udp_bind`, `http_fetch_plain`, `http_parse_request` |
| **TLS 1.2/1.3, OpenSSL, HTTPS** | `use std::tls` | `https_get`, `https_post_json`, `https_request` (WinHTTP Schannel out-of-the-box on Windows + OpenSSL on Linux/macOS), `tls_ctx_client`, `tls_ctx_server`, `tls_ctx_set_alpn_h2`, `tls_wrap_client`, `tls_read`, `tls_write_bytes` |
| **PostgreSQL (Wire v3 + SCRAM-SHA-256)** | `use std::postgres` | Pure-Vyn Wire v3.0 + **PG 14–17 `SCRAM-SHA-256`** (`pg_connect`, `pg_query`, `pg_encode_extended_query`, `pg_scram_compute_final`, `pg_close`) + `libpq` FFI (`libpq_load`) |
| **MySQL / MariaDB** | `use std::mysql` | Pure-Vyn Wire v10 (`mysql_connect`, `mysql_query`, `mysql_ping`, `mysql_result_get`, `mysql_close`, `mysql_sha1`) + `libmysql_available` |
| **SQLite3, Pool, SqlBuilder & Migrations** | `use std::sqlite`, `use std::db_pool` | `sqlite_open`, `sqlite_bind_i64`/`f64`/`text`/`blob`/`null`, `sqlite_col_i64`/`f64`/`text`/`blob`/`type`, `sqlb_select`/`insert`/`where_*`, `db_pool_open_sqlite`, `db_migrate_sqlite` |
| **Redis (RESP2/RESP3) & Embedded ACID KV** | `use std::redis`, `use std::kv_acid` | `redis_connect`, `redis_get`/`set`/`hset`/`lpush`, `RedisPipeline`; Zero-DLL `kv_open`, `kv_begin`/`commit`/`rollback`, CRC32 WAL, `kv_scan_prefix`, `kv_compact` |
| **Dense/Sparse Linear Algebra &Numerics** | `use std::linalg`, `use std::numeric`, `use std::prob`, `use std::bigint` | `MatF64`, `CsrMat`, `lu_solve`, `cholesky_solve`, `qr_decomp`, `lstsq_solve`, `eigen_sym_jacobi`, `svd_jacobi`, `csr_cg_solve`; `Complex`, `fft_radix2_inplace`, `quad_gl16_*`, `BrentSolver`, `Rk4State`, `LbfgsState`, `linprog_simplex_max`; `norm_ppf`, `student_t_cdf`, `chi2_sf`, `BigInt`, `Rational` |
| **DataFrames, Hypothesis Tests & ML** | `use std::dataframe`, `use std::stats`, `use std::ml` | `DataFrame` (CSV/JSONL/`AXDF` IPC, `df_groupby_agg`, `df_join`, `df_describe`); `welch_ttest`, `anova_1way`, `ks_2samp`, `ols_fit_summary`, `ts_holt_winters_additive`; `ml_pca_fit`, `ml_lasso_fit`, `ml_rf_fit`, `ml_gbdt_fit`, `ml_kmeans_pp`, `ml_dbscan`, `ml_roc_auc_score` |
| **OS Auth, DPAPI, Keyring & Argon2id/TOTP** | `use std::os_auth`, `use std::auth` | `os_csprng_bytes`, `os_current_user`, `os_user_sid_or_uid`, `os_is_elevated_admin`, `os_dpapi_protect_hex`, `os_cred_write`/`read`/`delete`; `argon2id_hash`/`verify`, `pbkdf2_hmac_sha256_hex`, `hkdf_sha256_hex`, `totp_generate`/`verify`, `oauth2_pkce_generate`, `RbacPolicy` |
| **gRPC + HTTP/2 + Protobuf v3** | `use std::grpc` | `pb_write_i64`, `pb_write_sint64`, `pb_write_str`, `pb_decode`, `pb_get_i64`, `pb_get_str`, `h2_encode_frame`, `h2_recv_frame`, `hpack_encode_grpc_request`, `grpc_connect`, `grpc_unary_call`, `grpc_listen`, `grpc_server_accept_unary`, `grpc_server_reply` |
| **Zero-HTML Native GPU Desktop UI, IDE, Terminal, Canvas, AI Stream & 3D FX (GPUI)** | `use std::gpui`, `use std::gpui_runtime`, `use std::gpui_kit`, `use std::gpui_widgets`, `use std::gpui_widgets_pro`, `use std::gpui_code`, `use std::gpui_dock`, `use std::gpui_term`, `use std::gpui_canvas`, `use std::gpui_ai_stream`, `use std::gpui_css_fx`, `use std::gpui_fx3d`, `use std::gpui_platform` | 300–1000+ FPS Direct3D 11.1 / Metal 2.4 / Vulkan 1.1+ native UI: `gpui_runtime_*`, `gpui_code_*` (1M-LOC SumTree editor/highlighter/folding/diff), `gpui_dock_*` (recursive docking & tear-off windows), `gpui_term_*` (VT100/TrueColor/OSC-8/ConPTY), `gpui_canvas_*` (infinite 2D zoomable DAG node-graph), `gpui_tree_*`/`gpui_sheet_*`/`gpui_kanban_*`/`gpui_color_*`/`gpui_date_*`, `gpui_ai_stream_*`, `gpui_css_fx`, `gpui_fx3d_*`, `gpui_doctor_audit`. See [`.agents/skills/gpui-native/SKILL.md`](.agents/skills/gpui-native/SKILL.md) |
| **Cross-Platform Desktop UI/UX & 3D Web Engine (Lumina)** | `use std::lumina` (unified flagship) / `use std::ui_audit`, `use std::ui_3d`, `use std::ui_svg`, `use std::ui_js_vm`, `use std::ui_aot`, `use std::gui`, `use std::ui` | **Pit-of-Success Agent Kit:** `lumina_workspace`, `lumina_action` / `"cmd:arg"` shorthand on all widgets, `lumina_switch_view`, `lumina_switch_theme`, `lumina_toast`, `lumina_modal_show`/`hide`, `lumina_sync_slider`, `lumina_table`, `lumina_theme_id`, **pre-ship gate** `lumina_verify_dual_theme` + `lumina_verify_contract` + `lumina_verify_click` (7 viewports `390..1920px` × 24 detectors incl. `E_DUPLICATE_ID` & `E_BAD_EVENT_HANDLER`, Dark AND Light — **MUST PASS before shipping UI**, see [`lumina-ui-rules.md`](.agents/rules/lumina-ui-rules.md)); plus `lumina_app`, `lumina_card`, `lumina_stat_card`, `lumina_area_chart_svg`, `lumina_bar_chart_svg`, `lumina_donut_chart_svg`, `lumina_switch`, `lumina_slider`, `lumina_chat_bubble`, `lumina_theme_picker`, `lumina_icon` (159 Lucide names). See [`.agents/skills/lumina-ui/SKILL.md`](.agents/skills/lumina-ui/SKILL.md) & [LUMINA_UI_MASTER_GUIDE.md](docs/guides/LUMINA_UI_MASTER_GUIDE.md) |
| **Bind ANY C DLL/SO/Dylib** | `use std::ffi` | `ffi_open`, `ffi_sym`, `ffi_call0`..`ffi_call8`, `ffi_call_arr` (up to 16 args Win64 + SysV ABI!), `ffi_cstr`, `ffi_wstr`, `ffi_read_cstr`, `ffi_alloc`, `ffi_free`, `ffi_sext32` — the raw calls (`ffi_open*`, `ffi_sym*`, `ffi_call*`, `ffi_read_*`, `ffi_write_*`, `ffi_free`, `ffi_close`) need `unsafe { ... }` (§3 rule 4) |
| **OS Env, CWD, FS, Process** | `use std::sys`, `use std::path`, `use std::cli` | `sys_env_get`, `sys_env_set`, `sys_cwd`, `sys_pid`, `sys_fs_exists`, `sys_fs_mkdir`, `sys_fs_remove`, `sys_fs_size`, `sys_exec_capture`, `fs_read_file`, `fs_write_file` |
| **Rust-Parity Core, Alloc & Safe Sync** | `use std::no_alloc_core`, `use std::alloc`, `use std::safe_sync` | `@no_alloc` `ord_relaxed..ord_seq_cst`, `core_align_up`, `CoreOptionI64`/`CoreResultI64`, `ptr_retag_*`, `atomic_*_ord`; RAII `BoxedI64`, `BumpArena`; `SafeAtomicI64`/`Bool`, `MutexI64`, `RwLockI64`, `ArcI64`, `RcI64`, `OnceCellI64`, `Cell[T]`, `RefCell[T]`, `OnceCell[T]` |
| **Generics (Zero-Cost)** | `use std::vec` | `struct Box[T]`, `Pair[A, B]`, `Option[T]`, `some[T]`, `none_opt[T]`, `unwrap_or`, `min_val`, `max_val`, `clamp_val`, `swap_pair` |
| **JSON, Regex, Compression, Encoding** | `use std::json`, `use std::regex`, `use std::compress`, `use std::encoding` | SWAR JSON parser + `to_json(val)`, regex engine, LZ/RLE compression, Base64/Hex/UTF-8 |
| **Crypto, Hashing, UUID, Security** | `use std::crypto`, `use std::uuid`, `use std::taint`, `use std::cap` | SHA-256, constant-time `ct_eq_str`, `@whitebox`, `tainted[str]` (`E0502`), `RootCap`/`FsCap`/`NetCap` (`E0501`) |
| **Deep Security Testing, Bug Hunting & Oracles (v3.0)** | `use std::sec_test` (`sec_corpus`, `sec_fuzz`, `sec_oracle`, `sec_sast`, `sec_meta`, `sec_instr`, `sec_mutate`) | Greybox 64KB-bitmap fuzzer + REDQUEEN/Range/XOR CmpLog (`fuzz_cmplog_i64`/`str`/`range`/`xor`) + LibAFLGo Directed DGF (`fuzz_report_distance`) + MOpt bandit, Zero-edit Auto-Instrumenter (`sec_instr_source`/`file`), Token+Data-Flow SAST v2 (`sast_scan_dir`/`sec_hunt_sast_dir`, 16 CWE rules), Metamorphic Bypass Oracles (`meta_url_variants`/`path`/`http`/`jwt`), Security Mutation Tester (`sec_mutate_source`), Stateful sequence fuzzer + `ddmin` (`seq_fuzz_*`/`shrink_seq_*`), `Dudect` Welch t-test, Complexity/ReDoS, ASan-lite redzone canary (`rz_*`), Crash Vault + Backtrace Dedup (`sec_vault_*`), `SecReport` (Console/Markdown/JSON/**SARIF 2.1.0**) |
| **Cache-Coalesced Map, AVX2 StrMap, B+Tree, Fused Streams** | `use std::swiss_map`, `use std::btree`, `use std::stream` | `SwissMap` (`swm_*`), AVX2 32-way `SwissStrMap` (`swsm_*`), `SwissSet`, 29-key `BTreeMap` (`bt_*`), zero-alloc `IntStream` (`st_range |> st_filter(|x| ...) |> st_map(|x| ...) |> st_sum()`) |
| **Go M:N Runtime, Lock-Free Channels/Select, Rayon, Java Concurrent** | `use std::goroutine`, `use std::rayon`, `use std::concurrent` | `GoSched` (`go_spawn`), lock-free Vyukov `GoChan` + `gselect_try`/`gselect_wait`, `GoContext`, `GoSyncPool`; `ry_par_sort_ptr`/`map`/`reduce`; 64-shard `ConcurrentSwissMap`, `LruArenaCache`, `TokenBucket`, `CircuitBreaker` |
| **AVX2 SIMD String, `simdjson` & Zero-Copy HTTP/1.1** | `use std::simd_str`, `use std::simd_json` | `sstr_find_byte`/`substr`/`count_byte`/`to_lower_ascii`, `CompactStrBuilder`, `StringInterner`; `sjson_scan_structural`/`get_i64`, `shttp_parse_req`/`query_get_i64` |
| **O(N) Sort, Binary Search, Heap, Union-Find** | `use std::algo` | `sort_i64` ($O(N)$ LSD Radix Sort), `sort_i64_range`, `bsearch_i64`, `lower_bound_i64`, `upper_bound_i64`, `ibuf_dedup_sorted`, `heap_new`/`heap_push_min`/`heap_pop_min`, `heap_kv_new`/`heap_push_kv_min`/`heap_pop_kv_min`, `dsu_new`/`dsu_find`/`dsu_union` |
| **Auto-Growing Vec, Map, StrMap, Deque, BitSet** | `use std::ds` | `DynIntVec` (`dvec_*`), `StrVec` (`svec_*`), `DynMap` (`dmap_*`), `StrMap` (`smap_*`), `IntDeque` (`deque_*`), `BitSet` (`bitset_*`) |
| **Graphs (BFS, Dijkstra, Topological Sort)** | `use std::graph` | `graph_new`, `graph_add_edge`, `graph_bfs`, `graph_dijkstra`, `graph_toposort` (cycle-detecting!), `graph_free` |
| **Web Router, JWT, WebSockets, URL/SSRF Guard** | `use std::web`, `use std::jwt`, `use std::ws`, `use std::url` | `web_route_match`, `web_param`, `web_json`, `web_bearer_token`, `web_serve_static`, `jwt_sign_hs256`, `jwt_verify_hs256`, `ws_accept_key`, `ws_encode_frame`, `ws_decode_frame`, `url_parse`, `url_query_get`, `url_str_is_public_http` |
| **Filesystem, Formatting & Benchmarking** | `use std::fs`, `use std::fmt`, `use std::bench` | `fs_read_text`, `fs_atomic_write`, `fs_mkdir_all`, `fs_read_lines`, `fs_list_dir`, `fmt_hex`, `fmt_bin`, `fmt_commas`, `fmt_f64`, `fmt_bytes_human`, `bench_compute_stats` |
| **AI / LLM / CUDA GPU / Vector DB** | `use std::cuda`, `use std::ai_engine`, `use std::ai_gguf`, `use std::ai_lora`, `use std::faiss`, `use std::llama`, `use std::torch` | Zero-nvcc PTX JIT CUDA (`nvcuda.dll`/`libcuda.so`), GGUF loader, Q4/Q8/BitNet/BNN AVX2 kernels, LoRA, FAISS L2 search |
| **2D / 3D Game Engine & Physics** | `use std::game2d`, `use std::game3d`, `use std::game_ecs`, `use std::game_physics`, `use std::math3d`, `use std::audio` | SoA `Table[T]` SIMD (`AVX2`/`NEON`), ECS, rigid-body physics, `vec3`/`mat4`/`quat`, audio |

---

## 3. Critical Vyn Grammar & Safety Rules (Avoid Common Agent Mistakes)

1. **Boolean operators & reserved keywords:** Use `and`, `or`, `not` (NEVER `&&`, `||`, `!`), and NEVER name a variable `pass` or `let` (reserved keywords -> `E0020`). `x := 10` is the house style; `let` / `var` / `const` also parse. Float literals may be decimal or scientific (`1e-12`, `2.5e3`). Use `+%`, `-%`, `*%` for intentional 64-bit modular wrap-around (`--shield` traps signed overflow on `+`, `-`, `*`).
2. **Error unions (`T ! i64`):**
   - Return: `return ok(val)` / `return err(-1)`.
   - Unwrap: `x := foo() or return` / `x := foo()?` (propagate), `x := foo() or return -1` (return value), or `x := foo() or default_val` (fallback expression).
   - **NEVER** write `or { block }` — `or` takes a single expression or `return [expr]`.
3. **Mutability & Ownership (Perceus 0-GC):**
   - Immutable by default: `x := 10`. Mutable: `mut x := 10`.
   - Named struct fields & args use `=` (not `:`): `Point(x = 1, y = 2)`.
   - Pass mutable params with `mut arg`; pass owned `ByteBuf`/`IntBuf` to `buf_free(move b)` or `buf_to_owned_str(move b)`.
   - Never move an outer variable inside a `while`/`for` loop (`E0203`), and never store/return `&T` (`E0101`/`E0102`).
4. **Enforced `unsafe` Boundary (`E0503` / `@forbid_unsafe` `E0833`):**
   - High-level safe `std::*` APIs (`std::net`, `std::tls`, `std::sqlite`, `std::postgres`, `std::mysql`, `std::grpc`, `std::gui`, `std::sys`, `std::secret_mem` handles) are **100% safe to call** — no `unsafe` block needed in application code!
   - Direct calls to raw intrinsics (`ptr_read_*`, `ptr_write_*`, `mem_alloc_aligned`, `mem_free_aligned`, `dll_load`, `dll_sym`, `c_call_v`, Ring-0/MMIO), raw arbitrary-pointer/FFI/process-memory stdlib helpers (`ffi_read_*`, `ffi_write_*`, `ffi_free`, `ffi_call*`, `ffi_open*`, `ffi_sym*`, `ffi_close`, `mem_open_*`, `mem_read_*`, `mem_write_*`, `mem_virtual_*`, `secret_mem_wipe_raw`, `shield_region_mac`), or `unsafe fn` MUST be inside `unsafe { ... }` or an `unsafe fn` (otherwise rejected with `E0503`, or `E0833` inside `@forbid_unsafe`).
5. **Fixed-Capacity vs Owned Buffers:**
   - `buf_new(cap)` / `ibuf_new(cap)` allocate fixed capacity `cap` (with bounds-trapped `buf_get`/`ibuf_get` and runtime stack backtrace on OOB!). Always size `cap` generously for expected elements, or wrap with `std::collections`.
6. **Zero-Cost Generics:**
   - Declare `struct MyBox[T] { val: T }` or `fn pick[T](a: T, b: T) -> T { ... }`.
   - Instantiate explicitly (`MyBox[i64](42)`, `pick[f64](1.0, 2.0)`) or let Vyn infer generic fn type args (`pick(10, 20)`).
7. **Debugging & Symbols:**
   - Any OOB / overflow / NULL trap automatically prints an exact PIE-safe **Stack Backtrace** (`#0 fn_name -> #1 caller -> #2 main`) with exit code `101`.
   - Use `vync build app.vyn --emit-map -o app.exe` to generate `app.map` with function offsets, sizes, and source lines.

---

## 4. No Garbage Code (what NOT to generate)

Every added line must earn its place. Before writing, search for what already exists (`git grep -w <name>`, §2 matrix) and write the smallest complete change. Rows marked SGnn are machine-enforced by `tools/strict_gate.vyn` on every change; the rest are review rules.

| Do NOT add | Do instead | Gate |
|---|---|---|
| A copy of an existing function or helper | Call it, or move it to a shared module and call it from both places | SG34 |
| A function nobody calls (unused variants, "for later" APIs) | Add it together with its first caller or `tests/pass` test | SG35 |
| A function over 150 lines, growth of one already over 150, a file over 3000 lines | Extract named helpers from the code you are changing (not a drive-by, NB-102) | SG33 |
| A std module without a test | Ship a `tests/pass/<prefix>_<topic>.vyn` that imports it, in the same change | SG38 |
| A std function name another std module already defines | Prefix with the module name (`<module>_get`, not a second bare `get`) | SG37 |
| `unsafe` where a safe `std::*` API exists | Use the safe API; justify unavoidable `unsafe` with an `UNSAFE-REVIEWED:` trailer | SG36 |
| `TODO`/`FIXME`/`HACK`, conflict markers, `// ... rest of code` elisions | Finish the code or leave it out | SG26, SG04 |
| Print-only tests, `assert(true)`, disabled or vacuous `@test` | A real oracle that can fail | SG05-SG07 |
| A count or rule restated in another doc | Link to its canonical place (precedence list at the top) | SG09 |
| Speculative options, flags, config knobs, wrapper layers, re-implemented std functionality | Build only what the task needs, with std (§2) | review |
| Comments that restate the code or advertise it ("100%", "ultra", "blazing", "!") | Comment the *why*: invariants, units, spec references, non-obvious constraints | review |

An override exists only as a commit trailer with a written reason (`STRUCTURE-WAIVER:`, `UNSAFE-REVIEWED:`, `GATE-CHANGE:`, `TEST-REMOVAL:`), stays visible in history, and is never the first resort.
