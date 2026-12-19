# Vyn Core Standard Library Reference (`v1.2.7`)

> **Core API Reference Snapshot:** Documents core `std/*.vyn` modules. The full `v1.2.7` repository ships **`229` total pure-Vyn modules** (`179` core `std/*.vyn` + `50` `std/py/*.vyn`, `140,182` lines). See [`std/README.md`](../std/README.md) and [`specs/PY50_CATALOG.md`](specs/PY50_CATALOG.md) for the 50 `std/py/*` libraries, or run `vync doc std` to inspect live source signatures.
>
> Import any module cleanly using Vyn Flow dot-path (`use std.str`), classic path (`use std::str`), or grouped import (`use std.{str, math, ds}`).

## Table of Contents

- [1. Core, Strings, Formatting, Regex & Time](#1-core-strings-formatting-regex-time) (`10` modules)
- [2. Dynamic Containers, Algorithms, Graphs & Generics](#2-dynamic-containers-algorithms-graphs-generics) (`11` modules)
- [3. OS, Filesystem, Process, CLI, Terminal & Universal C FFI](#3-os-filesystem-process-cli-terminal-universal-c-ffi) (`15` modules)
- [4. Mathematics, Linear Algebra, Numerics, Probability & BigInt](#4-mathematics-linear-algebra-numerics-probability-bigint) (`7` modules)
- [5. Data Science, DataFrame, Statistics, Machine Learning & Data Formats](#5-data-science-dataframe-statistics-machine-learning-data-formats) (`13` modules)
- [6. Networking, HTTP/TLS, Web Router, WebSockets, gRPC & MCP SDK](#6-networking-httptls-web-router-websockets-grpc-mcp-sdk) (`13` modules)
- [7. Databases, Connection Pools & Embedded ACID Storage](#7-databases-connection-pools-embedded-acid-storage) (`6` modules)
- [8. Security, Cryptography, OS Auth, Capabilities & Deep SecTest v3.0](#8-security-cryptography-os-auth-capabilities-deep-sectest-v30) (`16` modules)
- [9. Concurrency, Zero-GIL Threading, Atomics & CRDTs](#9-concurrency-zero-gil-threading-atomics-crdts) (`4` modules)
- [10. Native Desktop GUI (Photon-D2D), HTML/CSS/Tailwind/JS & WebView](#10-native-desktop-gui-photon-d2d-htmlcsstailwindjs-webview) (`11` modules)
- [11. AI, LLM Inference, Quantization, CUDA GPU, Vector DB & Agent Harness](#11-ai-llm-inference-quantization-cuda-gpu-vector-db-agent-harness) (`25` modules)
- [12. 2D/3D Game Engine, Physics, Audio, Kernel & Hardware/IoT](#12-2d3d-game-engine-physics-audio-kernel-hardwareiot) (`12` modules)
- [Alphabetical Quick Index (All 143 Modules)](#alphabetical-quick-index-all-143-modules)

---

## 1. Core, Strings, Formatting, Regex & Time

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.prelude`](../std/prelude.vyn) | 125 | — | `abs_i64`, `abs_f64`, `min_i64`, `max_i64`, `clamp_i64`, `clamp_f64` *(+9 more)* | Vyn Beginner-Friendly Ergonomic Starter Kit (`std/prelude.vyn`) |
| [`std.str`](../std/str.vyn) | 533 | — | `buf_to_owned_str`, `str_cmp`, `str_find`, `str_rfind`, `str_contains`, `is_ascii_ws` *(+23 more)* | Vyn v1.0.0 Production String, Encoding & URL Utilities (`std/str.vyn`) |
| [`std.fmt`](../std/fmt.vyn) | 219 | — | `fmt_hex`, `fmt_bin`, `fmt_oct`, `fmt_commas`, `fmt_f64`, `fmt_pad_left` *(+5 more)* | Vyn Standard Library — Rich Formatting, Radix, Units & Tables (`std/fmt.vyn`) |
| [`std.regex`](../std/regex.vyn) | 937 | `RegexMatch`, `Regex`, `RxBuild` | `rx_is_digit`, `rx_is_word`, `rx_is_space`, `rx_match_class`, `rx_class_op_for_escape`, `rx_find_close_bracket` *(+15 more)* | Vyn Standard Library: Production Regular Expression Engine (`std/regex.vyn`) |
| [`std.encoding`](../std/encoding.vyn) | 298 | — | `crc32_byte_step`, `crc32_bytes`, `crc32_str`, `b64url_enc_char`, `b64url_dec_val`, `base64url_encode` *(+9 more)* | Vyn v1.0.0 Portable Encoding, Checksums & Sanitization (`std/encoding.vyn`) |
| [`std.binary`](../std/binary.vyn) | 101 | — | `bw_u8`, `bw_u16_le`, `bw_u16_be`, `bw_u32_le`, `bw_u32_be`, `bw_u64_le` *(+11 more)* | Vyn Binary Protocol & Packed C-Struct Codec (`std/binary.vyn`) |
| [`std.difflib`](../std/difflib.vyn) | 272 | — | `diff_unified`, `diff_stats`, `diff_similarity_pct` | Vyn Standard Library — Unified Diff & Sequence Matcher (`std/difflib.vyn`) |
| [`std.uuid`](../std/uuid.vyn) | 185 | `Uuid` | `uuid_hex_val`, `uuid_hex_byte`, `uuid_nil`, `uuid_is_nil`, `uuid_eq`, `uuid_to_str` *(+5 more)* | Vyn Standard Library: UUID v4 & UUID v7 RFC-4122 / RFC-9562 (`std/uuid.vyn`) |
| [`std.time`](../std/time.vyn) | 49 | `Stopwatch` | `sw_start`, `sw_elapsed_ns`, `sw_elapsed_us`, `sw_elapsed_ms`, `sw_lap`, `ns_to_us` *(+4 more)* | Vyn v1.0.0 Portable Monotonic Stopwatch & Time Conversions (`std/time.vyn`) |
| [`std.datetime`](../std/datetime.vyn) | 154 | `DateTime` | `dt_is_leap_year`, `dt_days_in_month`, `dt_days_from_civil`, `dt_from_unix`, `dt_to_unix`, `dt_day_of_week` *(+4 more)* | Vyn Standard Civil Calendar, Timestamp & ISO-8601 Date/Time Library (`std/datetime.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{prelude, str, fmt, time}

t0 := stopwatch_ns()
raw := "  vyn-flow  "
clean := str_trim(raw)
show `clean='{clean}' | len={len(clean)} | hex=0x{fmt_hex(255, true, 4)} | commas={fmt_commas(1234567)}`
show `elapsed={elapsed_ms(t0)} ms`
```

---

## 2. Dynamic Containers, Algorithms, Graphs & Generics

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.ds`](../std/ds.vyn) | 722 | `DynIntVec`, `StrVec`, `DynMap`, `StrMap` *(+2)* | `dvec_new`, `dvec_free`, `dvec_len`, `dvec_clear`, `dvec_push`, `dvec_pop` *(+42 more)* | Vyn Standard Library — Dynamic Auto-Growing Data Structures (`std/ds.vyn`) |
| [`std.algo`](../std/algo.vyn) | 522 | — | `isort_raw_i64`, `qsort_raw_i64`, `radix_sort_raw_i64`, `sort_i64`, `sort_i64_range`, `ptr_from_ibuf_data_sort` *(+22 more)* | Vyn Standard Library — High-Speed Algorithms (`std/algo.vyn`) |
| [`std.graph`](../std/graph.vyn) | 165 | `Graph` | `graph_new`, `graph_free`, `graph_add_edge`, `graph_add_undirected`, `graph_bfs`, `graph_dijkstra` *(+1 more)* | Vyn Standard Library — Directed/Weighted Graph Algorithms (`std/graph.vyn`) |
| [`std.vec`](../std/vec.vyn) | 63 | `Box[T]`, `Pair[A, B]`, `Option[T]` | `some`, `none_opt`, `unwrap_or`, `min_val`, `max_val`, `clamp_val` *(+1 more)* | Vyn Standard Library - Zero-Cost Monomorphized Generics (`std/vec.vyn`) |
| [`std.collections`](../std/collections.vyn) | 168 | — | `hash_i64_slot`, `map_new`, `map_len`, `map_put`, `map_get`, `map_contains` *(+5 more)* | Vyn v6.0 Standard Collections (`std/collections.vyn`) |
| [`std.itertools`](../std/itertools.vyn) | 199 | — | `iter_range`, `iter_repeat`, `iter_chain`, `iter_slice`, `iter_accumulate`, `iter_unique` *(+7 more)* | Vyn Standard Library: Functional Iterators & Combinators (`std/itertools.vyn`) |
| [`std.linq`](../std/linq.vyn) | 334 | — | `linq_range`, `linq_repeat`, `linq_sum`, `linq_min`, `linq_max`, `linq_mean_f64` *(+18 more)* | Vyn Standard Library: C# LINQ + C++ `<algorithm>` & `<numeric>` Zero-GC Engine (`std/linq.vyn`) |
| [`std.ringbuf`](../std/ringbuf.vyn) | 88 | `SpscRing` | `spsc_new`, `spsc_len`, `spsc_try_push`, `spsc_try_pop`, `spsc_free` | Vyn v7.0 Lock-Free Cache-Line Padded SPSC Ring Buffer (`std/ringbuf.vyn`) |
| [`std.cache`](../std/cache.vyn) | 203 | `LruCache`, `BloomFilter` | `lru_new`, `lru_put`, `lru_get`, `lru_hits`, `lru_misses`, `lru_free` *(+4 more)* | Vyn High-Throughput O(1) LRU Cache & 64-Bit Multi-Hash Bloom Filter (`std/cache.vyn`) |
| [`std.bench`](../std/bench.vyn) | 86 | `BenchStats` | `bench_blackbox_i64`, `bench_compute_stats`, `bench_format_summary` | Vyn Standard Library — Statistical Microbenchmarking & Profiling (`std/bench.vyn`) |
| [`std.test_kit`](../std/test_kit.vyn) | 74 | `TestSuite` | `suite_new`, `assert_true`, `assert_eq_i64`, `assert_eq_str`, `assert_near_f64`, `suite_finish` *(+2 more)* | Vyn v1.0.0 Production Assertions & Microbenchmark Harness (`std/test_kit.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{ds, algo, vec}

// Auto-growing vector & string map
var v = dvec_new()
for i in 1..=5 => dvec_push(mut v, i * 10)
show `dvec len={dvec_len(v)}, first={dvec_get(v, 0)}`
dvec_free(move v)

// O(N) LSD Radix Sort + Binary Search on IntList literal
nums := [500, -42, 1024, 7, 99]
sort_i64(nums)
show `sorted[0]={nums[0]}, idx(99)={bsearch_i64(nums, 99)}`

// Zero-cost generics
p := Pair[int, str](first = 200, second = "OK")
show `Pair: {p.first} {p.second}`
```

---

## 3. OS, Filesystem, Process, CLI, Terminal & Universal C FFI

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.fs`](../std/fs.vyn) | 229 | — | `fs_read_text`, `fs_write_text`, `fs_append_text`, `fs_read_lines`, `fs_is_dir`, `fs_is_file` *(+6 more)* | Vyn Standard Library — Ergonomic Cross-Platform Filesystem (`std/fs.vyn`) |
| [`std.os`](../std/os.vyn) | 138 | — | `fnv1a_64`, `str_starts_with`, `str_ends_with`, `str_find_byte`, `parse_i64`, `buf_append_i64` | Vyn v6.0 Core String, Formatting & OS Utilities (`std/os.vyn`) |
| [`std.sys`](../std/sys.vyn) | 196 | — | `sys_pid`, `sys_env_get`, `sys_env_set`, `sys_cwd`, `sys_fs_exists`, `sys_fs_mkdir` *(+3 more)* | Vyn Production OS, Environment, Filesystem & Process Utilities (`std/sys.vyn`) |
| [`std.path`](../std/path.vyn) | 260 | — | `path_is_sep`, `path_is_abs`, `path_normalize`, `path_join`, `path_join_safe`, `path_last_sep` *(+6 more)* | Vyn v1.0.0 Portable Path Normalization, Joining & CWE-22 Anti-Traversal Guards (`std/path.vyn`) |
| [`std.shutil`](../std/shutil.vyn) | 634 | `FileStat` | `shutil_stat`, `shutil_home_dir`, `shutil_expanduser`, `shutil_abspath`, `shutil_which`, `shutil_mkdir_all` *(+9 more)* | Vyn Standard Library — High-Level File Operations, Stat, Which & Streaming Hashing (`std/shutil.vyn`) |
| [`std.glob`](../std/glob.vyn) | 416 | — | `fnmatch`, `glob_match`, `glob_is_default_ignore`, `glob_walk`, `glob_find`, `glob_tree` | Vyn Standard Library — Fast Non-Backtracking Glob, Fnmatch, UTF-16 Directory Walk & Tree (`std/glob.vyn`) |
| [`std.tempfile`](../std/tempfile.vyn) | 222 | — | `tempfile_gettempdir`, `tempfile_mkstemp`, `tempfile_mkdtemp`, `tempfile_write_temp` | Vyn Standard Library: Secure Temporary Files & Directories (`std/tempfile.vyn`) |
| [`std.subprocess`](../std/subprocess.vyn) | 603 | `Subproc`, `SubprocResult` | `subproc_quote_win`, `subproc_build_win_cmdline`, `subproc_quote_posix`, `subproc_spawn`, `subproc_spawn_shell`, `subproc_write` *(+10 more)* | Vyn Standard Library — Native Process Spawning, Pipes, Timeouts & Job-Object Tree Kill (`std/subprocess.vyn`) |
| [`std.cli`](../std/cli.vyn) | 59 | — | `cli_get_i64`, `cli_require_opt`, `cli_pos_count`, `cli_pos_get` | Vyn v1.0.0 Native CLI Parsing Helpers (`std/cli.vyn`) |
| [`std.terminal`](../std/terminal.vyn) | 81 | — | `term_esc`, `term_reset`, `term_bold`, `term_dim`, `term_italic`, `term_underline` *(+17 more)* | Vyn Standard Library: Terminal Colors, ANSI TrueColor & CLI UX (`std/terminal.vyn`) |
| [`std.log`](../std/log.vyn) | 76 | — | `log_sanitize`, `log_format`, `log_kv`, `log_info`, `log_warn`, `log_error` | Vyn v1.0.0 CWE-117 Anti-Injection Structured Logger (`std/log.vyn`) |
| [`std.logging`](../std/logging.vyn) | 189 | `Logger` | `LOG_DEBUG`, `LOG_INFO`, `LOG_WARN`, `LOG_ERROR`, `LOG_CRITICAL`, `logger_new` *(+9 more)* | Vyn Standard Library: Thread-Safe Structured & Rotating Logger (`std/logging.vyn`) |
| [`std.ffi`](../std/ffi.vyn) | 495 | — | `ffi_sext32`, `ffi_open_one`, `ffi_open`, `ffi_sym`, `ffi_sym2`, `ffi_close` *(+31 more)* | Vyn Production C-ABI FFI Toolkit (`std/ffi.vyn`) |
| [`std.memory`](../std/memory.vyn) | 1137 | `ProcessMem`, `SharedMem`, `Win32ProcApi`, `Win32ToolApi` *(+1)* | `proc_all_access`, `proc_vm_read`, `proc_vm_write`, `proc_vm_operation`, `proc_query_information`, `page_noaccess` *(+74 more)* | Vyn Standard Process, Virtual & Shared Memory Subsystem (`std/memory.vyn`) |
| [`std.mem_guard`](../std/mem_guard.vyn) | 434 | `LeakGuard`, `FrameArena`, `ObjectPool` | `leak_guard_new`, `leak_guard_alloc`, `leak_guard_free`, `leak_guard_active_blocks`, `leak_guard_active_bytes`, `leak_guard_total_allocs` *(+17 more)* | Vyn Standard Memory Leak Prevention, Arena & Slab Pool Subsystem (`std/mem_guard.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{fs, sys, path}

cwd := sys_cwd()
pid := sys_pid()
show `PID={pid} | CWD={cwd} | base={path_basename("a/b/demo.vyn")}`

tmp := fs_temp_dir() + "/vyn_ref_demo.txt"
fs_atomic_write(tmp, "hello from vyn flow")
text := fs_read_text(tmp) or ""
show `read back: {text}`
```

---

## 4. Mathematics, Linear Algebra, Numerics, Probability & BigInt

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.math`](../std/math.vyn) | 283 | — | `min_i64`, `max_i64`, `clamp_i64`, `abs_i64`, `sign_i64`, `gcd` *(+22 more)* | Vyn v1.0.0 Portable Integer, Fixed-Point & Geometry Math (`std/math.vyn`) |
| [`std.decimal`](../std/decimal.vyn) | 129 | — | `dec_abs`, `dec_min`, `dec_max`, `round_half_even`, `checked_dec_add`, `checked_dec_sub` *(+5 more)* | Vyn v7.0 Exact Fixed-Point Financial & HFT Decimal Library (`std/decimal.vyn`) |
| [`std.bigint`](../std/bigint.vyn) | 661 | `BigInt`, `BigDivMod`, `Rational` | `bi_base`, `bi_trim_mut`, `bi_zero`, `bi_free`, `bi_clone`, `bi_is_zero` *(+31 more)* | Vyn Standard Library — Arbitrary-Precision `BigInt`, Primality & Exact `Rational` (`std/bigint.vyn`) |
| [`std.linalg`](../std/linalg.vyn) | 1164 | `MatF64`, `CsrMat`, `QrResult`, `EigenResult` *(+1)* | `la_abs`, `mat_zeros`, `mat_new`, `mat_eye`, `mat_free`, `mat_clone` *(+31 more)* | Vyn Standard Library — Double-Precision Dense & Sparse Linear Algebra (`std/linalg.vyn`) |
| [`std.numeric`](../std/numeric.vyn) | 1093 | `Complex`, `CubicSpline`, `BrentSolver`, `Rk4State` *(+2)* | `num_pi`, `num_two_pi`, `num_half_pi`, `num_abs`, `num_floor`, `num_ceil` *(+50 more)* | Vyn Standard Library — Numerical Analysis, FFT, Quadrature, Root-Finding, ODEs & Optimization (`std/numeric.vyn`) |
| [`std.prob`](../std/prob.vyn) | 486 | `ProbRng` | `prob_lgamma`, `prob_tgamma`, `prob_lbeta`, `prob_beta`, `prob_gammainc_series`, `prob_gammainc_cf` *(+36 more)* | Vyn Standard Library — Probability Distributions, Special Functions & Exact P-Values (`std/prob.vyn`) |
| [`std.rand`](../std/rand.vyn) | 102 | `Rng` | `rng_read_u64`, `rng_write_u64`, `rng_splitmix_step`, `rng_new`, `rng_free`, `rng_rotl64` *(+4 more)* | Vyn v1.0.0 Portable Deterministic PRNG (`std/rand.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{decimal, bigint, prob}

// Exact IEEE-free fixed-point financial decimal
subtotal := 25.00d * 4
total := apply_tax(subtotal, rate_pct = 0.08d)
show `Invoice total = {total}`

// Arbitrary-precision BigInt
a := bi_from_i64(1000000000)
b := bi_mul(a, a)
show `10^9 * 10^9 = {bi_to_str(b)}`
bi_free(move a)
bi_free(move b)
```

---

## 5. Data Science, DataFrame, Statistics, Machine Learning & Data Formats

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.dataframe`](../std/dataframe.vyn) | 1302 | `DataFrame` | `df_type_i64`, `df_type_f64`, `df_type_bool`, `df_type_str`, `df_new`, `df_free` *(+38 more)* | Vyn Standard Library — Columnar Arrow-Style `DataFrame` & `Series` (`std/dataframe.vyn`) |
| [`std.stats`](../std/stats.vyn) | 769 | `TestResult`, `OlsSummary` | `stats_mean`, `stats_var`, `stats_std`, `stats_skewness`, `stats_kurtosis`, `stats_quantile` *(+20 more)* | Vyn Standard Library — Statistical Inference, Hypothesis Tests, Econometrics & Time-Series (`std/stats.vyn`) |
| [`std.ml`](../std/ml.vyn) | 1233 | `TrainTestSplit`, `PcaModel`, `CartTree`, `RandomForest` *(+3)* | `ml_standard_scale`, `ml_minmax_scale`, `ml_robust_scale`, `ml_one_hot_encode`, `ml_train_test_split`, `ml_split_free` *(+35 more)* | Vyn Standard Library — Classical Machine Learning, Ensembles, Clustering & Metrics (`std/ml.vyn`) |
| [`std.numpy`](../std/numpy.vyn) | 608 | `NdArray`, `PidController` | `np_zeros`, `np_ones`, `np_full`, `np_arange`, `np_linspace`, `np_eye` *(+34 more)* | Vyn NumPy Reimplementation (`std/numpy.vyn`) |
| [`std.sklearn`](../std/sklearn.vyn) | 452 | `LinearRegression`, `LogisticRegression`, `KMeans`, `StandardScaler` | `sklearn_linear_regression_new`, `sklearn_linear_regression_fit`, `sklearn_linear_regression_free`, `sklearn_linear_regression_predict`, `sklearn_logistic_regression_new`, `sklearn_sigmoid` *(+12 more)* | Vyn Scikit-Learn Machine Learning Toolkit (`std/sklearn.vyn`) |
| [`std.csv`](../std/csv.vyn) | 148 | `CsvTable` | `csv_parse`, `csv_get`, `csv_get_i64`, `csv_sum_col_i64`, `csv_free` | Vyn High-Speed Zero-GC RFC-4180 CSV & TSV Analytics Library (`std/csv.vyn`) |
| [`std.json`](../std/json.vyn) | 430 | — | `json_skip_ws`, `json_is_delim`, `json_locate_key_val`, `json_unescape`, `json_get_str`, `json_get_raw` *(+9 more)* | Vyn v6.0 Zero-Allocation JSON Scanner & Compact Builder (`std/json.vyn`) |
| [`std.json_dom`](../std/json_dom.vyn) | 636 | `JsonDoc` | `JVAL_NULL`, `JVAL_BOOL`, `JVAL_INT`, `JVAL_FLOAT`, `JVAL_STR`, `JVAL_ARRAY` *(+17 more)* | Vyn Standard Library — Full RFC-8259 Zero-GC JSON DOM Parser & Canonical Serializer (`std/json_dom.vyn`) |
| [`std.toml`](../std/toml.vyn) | 185 | `TomlDoc` | `toml_parse`, `toml_get_str`, `toml_get_i64`, `toml_get_bool`, `toml_free` | Vyn Standard TOML, INI & `.env` Configuration Parser (`std/toml.vyn`) |
| [`std.configparser`](../std/configparser.vyn) | 261 | `IniConfig` | `ini_new`, `ini_free`, `ini_set`, `ini_parse`, `ini_parse_file`, `ini_has_option` *(+7 more)* | Vyn Standard Library: INI ConfigParser & `.env` Loader (`std/configparser.vyn`) |
| [`std.data`](../std/data.vyn) | 430 | `KvStore` | `csv_escape_cell`, `csv_get_cell`, `cli_has_flag`, `cli_get_opt`, `log_json_event`, `kv_new` *(+11 more)* | Vyn v1.0.0 Production CSV, CLI Options, Structured Logger & Checksummed KV Store (`std/data.vyn`) |
| [`std.compress`](../std/compress.vyn) | 386 | `CompressResult` | `lz_read_u32_le`, `lz_hash4`, `compress_bytes`, `decompress_bytes`, `compress_str`, `decompress_to_str` | Vyn Standard Library: High-Speed Lossless Byte Compression (`std/compress.vyn`) |
| [`std.zlib`](../std/zlib.vyn) | 668 | `ZOut`, `BitReader`, `HuffTable`, `BitWriter` | `adler32_bytes`, `adler32_str`, `deflate_decompress_range`, `deflate_decompress`, `deflate_compress`, `zlib_compress` *(+7 more)* | Vyn Standard Library: RFC-1950 `zlib`, RFC-1951 `DEFLATE`, & RFC-1952 `gzip` (`std/zlib.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{json, toml, stats}

cfg := toml_parse('host = "127.0.0.1"\nport = 8080\ndebug = true\n')
show `host={toml_get_str(cfg, "", "host")}:{toml_get_i64(cfg, "", "port")}`
toml_free(move cfg)

data Point(x, y: int)
show `JSON = {to_json(Point(3, 4))}`
```

---

## 6. Networking, HTTP/TLS, Web Router, WebSockets, gRPC & MCP SDK

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.net`](../std/net.vyn) | 487 | `NetApi`, `TcpListener`, `TcpStream`, `UdpSocket` | `net_init`, `net_parse_ipv4`, `net_resolve_ipv4`, `tcp_listen`, `tcp_accept`, `tcp_connect` *(+14 more)* | Vyn Production Cross-Platform TCP/UDP Networking & DNS (`std/net.vyn`) |
| [`std.socket`](../std/socket.vyn) | 991 | `SockApi`, `Socket`, `SockAddr`, `UdpPacket` *(+2)* | `af_inet`, `sock_stream`, `sock_dgram`, `shut_rd`, `shut_wr`, `shut_rdwr` *(+41 more)* | Vyn Standard Library: Production Cross-Platform Sockets, Multiplexing & ThreadingTCPServer (`std/socket.vyn`) |
| [`std.tls`](../std/tls.vyn) | 497 | `OpenSslApi`, `TlsCtx`, `TlsStream`, `HttpsResponse` | `tls_load_openssl`, `tls_openssl_available`, `tls_ctx_client`, `tls_ctx_set_insecure_skip_verify`, `tls_ctx_server`, `tls_ctx_set_verify_peer` *(+15 more)* | Vyn Production TLS 1.2/1.3 & HTTPS Binding (`std/tls.vyn`) |
| [`std.http`](../std/http.vyn) | 528 | `HttpRequest` | `http_is_safe_header_val`, `http_is_valid_hdr_name`, `http_is_safe_path`, `http_are_safe_extra_headers`, `http_status_reason`, `http_mime_type` *(+9 more)* | Vyn v1.0.0 Production HTTP/1.1 Parser, Router, Security Headers & SSE (`std/http.vyn`) |
| [`std.requests`](../std/requests.vyn) | 1158 | `RequestsResponse`, `MultipartPayload`, `RequestsSession` | `requests_basic_auth`, `requests_bearer_auth`, `requests_multipart_build`, `session_new`, `session_set_header`, `session_set_bearer_auth` *(+22 more)* | Vyn Standard Library: Production Python `requests` Replacement (`std/requests.vyn`) |
| [`std.fetch`](../std/fetch.vyn) | 412 | `FetchResponse` | `fetch_url_encode`, `fetch_urlencode`, `fetch_append_params`, `fetch_response_header`, `fetch_request`, `fetch_get` *(+3 more)* | Vyn Standard Library — Unified HTTP/HTTPS Client, Query Encoder & SSE Parser (`std/fetch.vyn`) |
| [`std.url`](../std/url.vyn) | 492 | `Url` | `url_default_port`, `url_parse`, `url_build`, `url_query_parse`, `url_query_get`, `url_is_public_http` *(+1 more)* | Vyn Standard Library — RFC-3986 URL Parser, Query Builder & SSRF Guard (`std/url.vyn`) |
| [`std.ws`](../std/ws.vyn) | 155 | `WsFrame` | `ws_op_cont`, `ws_op_text`, `ws_op_bin`, `ws_op_close`, `ws_op_ping`, `ws_op_pong` *(+5 more)* | Vyn Standard Library — RFC-6455 WebSocket Protocol (`std/ws.vyn`) |
| [`std.web`](../std/web.vyn) | 177 | — | `web_route_match`, `web_param`, `web_status_text`, `web_response`, `web_json`, `web_html` *(+5 more)* | Vyn Standard Library — Ergonomic Web Router, Params, Auth & Static Server (`std/web.vyn`) |
| [`std.grpc`](../std/grpc.vyn) | 600 | `PbParsed`, `H2Frame`, `GrpcChannel`, `GrpcResponse` *(+2)* | `pb_write_varint`, `pb_read_varint`, `pb_zigzag_encode`, `pb_zigzag_decode`, `pb_write_i64`, `pb_write_sint64` *(+33 more)* | Vyn Production gRPC + HTTP/2 + Protobuf v3 Wire Stack (`std/grpc.vyn`) |
| [`std.mcp`](../std/mcp.vyn) | 3194 | `McpBuf`, `McpSchema`, `McpToolResult`, `McpServer` *(+6)* | `mcp_err_parse`, `mcp_err_invalid_request`, `mcp_err_method_not_found`, `mcp_err_invalid_params`, `mcp_err_internal`, `mcp_err_resource_not_found` *(+129 more)* | Vyn Standard Library — Model Context Protocol (MCP) SDK (`std/mcp.vyn`) |
| [`std.mcp_python`](../std/mcp_python.vyn) | 4968 | `PyLibIndex`, `PyParsedDoc`, `_PyWinFs`, `PyMcpServer` | `py_flag_async`, `py_flag_method`, `py_flag_classmethod`, `py_flag_staticmethod`, `py_flag_property`, `py_flag_overload` *(+41 more)* | Vyn Standard Library — Deep Python Library Source Reader & MCP Generator (`std/mcp_python.vyn`) |
| [`std.async_io`](../std/async_io.vyn) | 40 | `AsyncReactor` | `reactor_new`, `reactor_post`, `reactor_poll`, `reactor_close`, `async_submit_and_wait` | Vyn v7.0 Native OS Async I/O Reactor & Stackless Coroutines (`std/async_io.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{url, web, jwt}

// SSRF guard blocks cloud metadata & private IPs
assert(not url_str_is_public_http("http://169.254.169.254/latest/meta-data/"))
assert(url_str_is_public_http("https://api.github.com/repos"))

// Route matching & JSON HTTP response
assert(web_route_match("GET", "/users/42", "GET", "/users/:id"))
resp := web_json(200, '{"status":"ok"}')
show `HTTP response len={len(resp)}`
```

---

## 7. Databases, Connection Pools & Embedded ACID Storage

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.sqlite`](../std/sqlite.vyn) | 290 | `SqliteApi`, `SqliteDb`, `SqliteStmt` | `sqlite_load`, `sqlite_open`, `sqlite_exec`, `sqlite_prepare`, `sqlite_bind_null`, `sqlite_bind_i64` *(+17 more)* | Vyn Production SQLite3 Binding (`std/sqlite.vyn`) |
| [`std.postgres`](../std/postgres.vyn) | 629 | `PgScramState`, `PgConn`, `PgResult`, `LibPqApi` | `pg_encode_startup`, `pg_encode_query`, `pg_encode_password`, `pg_encode_sasl_initial`, `pg_encode_sasl_response`, `pg_scram_compute_final` *(+8 more)* | Vyn Production PostgreSQL Driver (`std/postgres.vyn`) |
| [`std.mysql`](../std/mysql.vyn) | 412 | `MysqlConn`, `MysqlResult` | `mysql_sha1`, `mysql_native_auth_token`, `mysql_connect`, `mysql_ping`, `mysql_query`, `mysql_result_get` *(+2 more)* | Vyn Production MySQL / MariaDB Driver (`std/mysql.vyn`) |
| [`std.redis`](../std/redis.vyn) | 445 | `RedisConn`, `RedisReply`, `RedisPipeline` | `redis_kind_status`, `redis_kind_error`, `redis_kind_int`, `redis_kind_bulk`, `redis_kind_null`, `redis_kind_array` *(+27 more)* | Vyn Standard Library — Pure-Vyn Redis Wire Driver (RESP2 / RESP3 + Pipeline + ACL Auth) (`std/redis.vyn`) |
| [`std.kv_acid`](../std/kv_acid.vyn) | 406 | `KvStore` | `kv_open`, `kv_close`, `kv_begin`, `kv_rollback`, `kv_commit`, `kv_put_ttl` *(+5 more)* | Vyn Standard Library — Zero-DLL Embedded ACID Key-Value Engine with CRC32 WAL (`std/kv_acid.vyn`) |
| [`std.db_pool`](../std/db_pool.vyn) | 308 | `SqlBuilder`, `SqlitePool` | `sql_dialect_sqlite`, `sql_dialect_mysql`, `sql_dialect_postgres`, `sqlb_select`, `sqlb_insert`, `sqlb_free` *(+13 more)* | Vyn Standard Library — SQL-Injection-Proof `SqlBuilder`, Connection Pool & Schema Migrations (`std/db_pool.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{sqlite, db_pool}

db := sqlite_open(":memory:") or return
_ := sqlite_exec(db, "CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT);")
_ := sqlite_exec(db, "INSERT INTO users (name) VALUES ('Ada');")
stmt := sqlite_prepare(db, "SELECT id, name FROM users WHERE id = ?1;") or return
_ := sqlite_bind_i64(stmt, 1, 1)
if sqlite_step(stmt) == 100 => show `Row: {sqlite_col_i64(stmt, 0)} - {sqlite_col_text(stmt, 1)}`
sqlite_finalize(stmt)
sqlite_close(db)
```

---

## 8. Security, Cryptography, OS Auth, Capabilities & Deep SecTest v3.0

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.crypto`](../std/crypto.vyn) | 491 | `Sha256Ctx` | `whitebox_round`, `whitebox_mac_str`, `fnv1a_str`, `ct_eq_i64`, `verify_tag`, `ct_eq_str` *(+13 more)* | Vyn v6.0 AV-Clean White-Box Cryptography & Constant-Time Integrity Primitives (`std/crypto.vyn`) |
| [`std.auth`](../std/auth.vyn) | 974 | `PkcePair`, `RbacPolicy` | `hmac_sha256_raw`, `pbkdf2_hmac_sha256_bytes`, `pbkdf2_hmac_sha256_hex`, `hkdf_sha256_bytes`, `hkdf_sha256_hex`, `blake2b_bytes` *(+17 more)* | Vyn Standard Library — Cryptographic Authentication, Argon2id, KDFs, TOTP, PKCE & RBAC (`std/auth.vyn`) |
| [`std.os_auth`](../std/os_auth.vyn) | 449 | — | `os_csprng_bytes`, `os_csprng_hex`, `os_current_user`, `os_is_elevated_admin`, `os_user_sid_or_uid`, `os_verify_win_credentials` *(+5 more)* | Vyn Standard Library — Native OS Authentication, DPAPI, Keyring & Kernel CSPRNG (`std/os_auth.vyn`) |
| [`std.secrets`](../std/secrets.vyn) | 125 | — | `secrets_urandom`, `secrets_rand_u64`, `secrets_randbelow`, `secrets_token_hex`, `secrets_token_urlsafe`, `secrets_compare_digest` | Vyn Standard Library — Cryptographically Secure Randomness (`std/secrets.vyn`) |
| [`std.jwt`](../std/jwt.vyn) | 80 | — | `jwt_sign_hs256`, `jwt_verify_hs256`, `password_hash_sha256`, `password_verify_sha256` | Vyn Standard Library — JWT (RFC-7519 HS256) & Password/Token Security (`std/jwt.vyn`) |
| [`std.cap`](../std/cap.vyn) | 144 | `RootCap`, `FsCap`, `NetCap` | `acquire_root_cap`, `attenuate_fs`, `attenuate_net`, `is_safe_subpath`, `cap_join_root`, `cap_read_file` *(+1 more)* | Vyn v7.0 Object-Capability Security Standard Library (`std/cap.vyn`) |
| [`std.taint`](../std/taint.vyn) | 86 | — | `sanitize_sql_id`, `sanitize_shell_arg`, `sanitize_subpath` | Vyn v7.0 Compile-Time Taint Sanitization Library (`std/taint.vyn`) |
| [`std.shield`](../std/shield.vyn) | 216 | `ShieldMesh` | `shield_hensel_inv64`, `shield_mba_add`, `shield_mba_sub`, `shield_mba_seal`, `shield_mba_unseal`, `shield_mba_verify_eq` *(+11 more)* | Vyn Standard Library: Expert Anti-Crack, 2-Adic Hensel MBA Vault & Integrity Mesh (`std/shield.vyn`) |
| [`std.sec_test`](../std/sec_test.vyn) | 564 | `SecReport` | `SEC_SEV_INFO`, `SEC_SEV_LOW`, `SEC_SEV_MEDIUM`, `SEC_SEV_HIGH`, `SEC_SEV_CRITICAL`, `SEC_CONF_MEDIUM` *(+28 more)* | Vyn Deep Security & Bug-Finding Testing Library — Umbrella API & Detailed Reporter (`std/sec_test.vyn`) |
| [`std.sec_fuzz`](../std/sec_fuzz.vyn) | 1508 | `SecFuzzer`, `SecGen`, `SecSeqFuzzer`, `ShrinkSeq` *(+2)* | `fuzz_mutate_bytes`, `fuzz_splice_bytes`, `fuzz_new`, `fuzz_free`, `fuzz_add_seed`, `fuzz_add_corpus` *(+71 more)* | Vyn Deep Security Testing Library — Bug Hunter v1.2.7 Engine (`std/sec_fuzz.vyn`) |
| [`std.sec_oracle`](../std/sec_oracle.vyn) | 983 | `DudectCtx`, `DudectResult`, `ComplexityCtx`, `ComplexityResult` *(+6)* | `sec_log2_f64`, `dudect_new`, `dudect_free`, `dudect_rdtsc`, `dudect_next_class`, `dudect_record` *(+27 more)* | Vyn Deep Security Testing Library — Statistical, Complexity, Memory & Process Oracles (`std/sec_oracle.vyn`) |
| [`std.sec_sast`](../std/sec_sast.vyn) | 861 | `SastResults` | `SAST_CONF_MEDIUM`, `SAST_CONF_HIGH`, `sast_results_new`, `sast_results_free`, `sast_scan_source`, `sast_scan_file` *(+1 more)* | Vyn Deep Security Testing Library — Token & Intra-Procedural Data-Flow SAST v2 (`std/sec_sast.vyn`) |
| [`std.sec_corpus`](../std/sec_corpus.vyn) | 457 | — | `corpus_i64_boundaries`, `sec_f64_from_bits`, `sec_f64_to_bits`, `corpus_f64_edge_bits`, `corpus_sqli`, `corpus_cmd_injection` *(+10 more)* | Vyn Deep Security Testing Library — Adversarial Attack Corpora & Boundary Generators (`std/sec_corpus.vyn`) |
| [`std.sec_meta`](../std/sec_meta.vyn) | 114 | — | `meta_is_bypass`, `meta_url_variants`, `meta_path_variants`, `meta_http_variants`, `meta_jwt_claim_variants` | Vyn Deep Security Testing Library — Metamorphic Security Oracle Engine (`std/sec_meta.vyn`) |
| [`std.sec_instr`](../std/sec_instr.vyn) | 296 | `InstrResult` | `sec_instr_source`, `sec_instr_file` | Vyn Deep Security Testing Library — Zero-Edit Source-to-Source Auto-Instrumenter (`std/sec_instr.vyn`) |
| [`std.sec_mutate`](../std/sec_mutate.vyn) | 244 | `MutationReport` | `mutation_report_free`, `sec_mutate_source` | Vyn Deep Security Testing Library — Security Mutation Testing Engine (`std/sec_mutate.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{crypto, auth, os_auth}

// SHA-256 + constant-time comparison + OS CSPRNG
h1 := sha256_str("vyn-flow")
h2 := sha256_str("vyn-flow")
assert(ct_eq_str(h1, h2))
show `user={os_current_user()} | sha256={h1}`
```

---

## 9. Concurrency, Zero-GIL Threading, Atomics & CRDTs

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.threading`](../std/threading.vyn) | 948 | `ThreadApi`, `Thread`, `Mutex`, `RLock` *(+6)* | `thread_init`, `thread_cpu_count`, `thread_current_id`, `thread_yield`, `thread_spawn`, `thread_ident` *(+52 more)* | Vyn Standard Library: True Zero-GIL OS Multithreading & Blocking Queues (`std/threading.vyn`) |
| [`std.futures`](../std/futures.vyn) | 329 | `Future`, `ThreadPool` | `future_status_pending`, `future_status_running`, `future_status_done`, `future_status_cancelled`, `future_done`, `future_running` *(+8 more)* | Vyn Standard Library: Zero-GIL Multi-Core ThreadPoolExecutor & Futures (`std/futures.vyn`) |
| [`std.sync`](../std/sync.vyn) | 311 | `AtomicI64`, `SpinLock`, `RwLock`, `WaitGroup` *(+1)* | `atomic_i64_new`, `atomic_i64_load`, `atomic_i64_store`, `atomic_i64_add`, `atomic_i64_sub`, `atomic_i64_cas` *(+27 more)* | Vyn Production Synchronization & Concurrency Primitives (`std/sync.vyn`) |
| [`std.crdt`](../std/crdt.vyn) | 68 | `GCounter4`, `LWWReg` | `max_i64`, `gcounter_new`, `gcounter_inc`, `gcounter_merge`, `gcounter_value`, `lww_merge` | Vyn v5.0 Mathematically Verified Join-Semilattice CRDTs (`std/crdt.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{crdt, sync}

var r0 = gcounter_new()
r0 = gcounter_inc(r0, 0, 5)
var r1 = gcounter_new()
r1 = gcounter_inc(r1, 0, 3)
r1 = gcounter_inc(r1, 1, 9)
merged := gcounter_merge(r0, r1)
show `CRDT GCounter merged = {gcounter_value(merged)}`  // max(5,3) + max(0,9) = 14
```

---

## 10. Native Desktop GUI (Photon-D2D), HTML/CSS/Tailwind/JS & WebView

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.photon`](../std/photon.vyn) | 452 | `PhotonInvoke`, `PhotonMetrics`, `PhotonApp` | `photon_escape_html`, `photon_precompile_html`, `photon_create`, `photon_from_file`, `photon_open`, `photon_step` *(+10 more)* | ============================================================================== |
| [`std.ui`](../std/ui.vyn) | 743 | `UiApp` | `ui_app_free`, `ui_app_new`, `ui_set_html`, `ui_set_css`, `ui_load_html_file`, `ui_load_css_file` *(+47 more)* | Vyn Standard Library: Breakthrough Native HTML/CSS/JS UI & UX Framework (`std/ui.vyn`) |
| [`std.gui`](../std/gui.vyn) | 2555 | `GuiWindow`, `GuiFontCache`, `PhotonD2D` | `gui_build_vyn_icon_bgra`, `gui_open`, `gui_get_dpi`, `gui_set_title`, `gui_set_window_theme`, `gui_wait_event` *(+18 more)* | Vyn Production Cross-Platform Native GUI & Desktop Backend (`std/gui.vyn`) |
| [`std.html`](../std/html.vyn) | 1467 | `DomTree` | `dom_tree_new`, `dom_tree_free`, `dom_get_placeholder`, `dom_node_count`, `dom_get_tag`, `dom_get_id` *(+29 more)* | Vyn Standard Library: High-Performance Native HTML DOM Parser & Dynamic DOM (`std/html.vyn`) |
| [`std.css`](../std/css.vyn) | 1780 | `ComputedStyle`, `Stylesheet` | `style_pad_top`, `style_pad_right`, `style_pad_bottom`, `style_pad_left`, `style_mar_top`, `style_mar_right` *(+22 more)* | Vyn Standard Library: Native CSS Parser & Style Engine (`std/css.vyn`) |
| [`std.ui_tailwind`](../std/ui_tailwind.vyn) | 928 | — | `tw_apply_token`, `tw_apply_classes` | Vyn Standard Library: Tailwind CSS v3/v4 & Bootstrap 5 Native Utility Engine (`std/ui_tailwind.vyn`) |
| [`std.ui_layout`](../std/ui_layout.vyn) | 899 | `LayoutTree` | `layout_tree_new`, `layout_get_x`, `layout_get_y`, `layout_get_w`, `layout_get_h`, `layout_set_box` *(+9 more)* | Vyn Standard Library: Native Flexbox & Box Layout Engine (`std/ui_layout.vyn`) |
| [`std.ui_render`](../std/ui_render.vyn) | 712 | `Canvas` | `canvas_new`, `canvas_free`, `canvas_clear`, `canvas_blend_pixel`, `canvas_draw_rect`, `canvas_draw_rounded_rect` *(+11 more)* | Vyn Standard Library: Native UI Software Rasterizer & Framebuffer (`std/ui_render.vyn`) |
| [`std.ui_js`](../std/ui_js.vyn) | 1519 | `JsStateStore` | `document_get_element_by_id`, `document_set_inner_text`, `document_get_inner_text`, `js_has_class_token`, `document_add_class`, `document_remove_class` *(+25 more)* | Vyn Standard Library: Native DOM Scripting & JS Event Dispatcher (`std/ui_js.vyn`) |
| [`std.ui_signal`](../std/ui_signal.vyn) | 771 | `SignalGraph` | `signal_target_text`, `signal_target_class`, `signal_target_style`, `signal_target_attr`, `signal_val_int`, `signal_val_str` *(+35 more)* | Vyn Standard Library: Zero-Virtual-DOM Static Reactive Signal Graph (`std/ui_signal.vyn`) |
| [`std.webview`](../std/webview.vyn) | 1335 | `WebviewConfig`, `WebviewApp`, `WebviewReq`, `WebviewLaunchResult` | `webview_engine_photon`, `webview_engine_native_host`, `webview_build_favicon_ico`, `webview_brand_win32_window`, `webview_run_photon`, `webview_find_browser` *(+21 more)* | ============================================================================== |

### Quick Flow Syntax Recipe

```vyn
use std.{ui, gui}

// Build a < 12 MB native Direct2D HTML5 + Tailwind + JS desktop window (zero Electron!)
// See full interactive dashboard in `examples/ui/antigravity_ui.vyn` and `examples/ui/responsive_dashboard.vyn`.
```

---

## 11. AI, LLM Inference, Quantization, CUDA GPU, Vector DB & Agent Harness

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.ai`](../std/ai.vyn) | 38 | — | `ai_toolkit_version` | Vyn v7.0 Complete AI, ML, Deep Learning, LoRA/QLoRA, Local & Public Serving Standard Library (`std/ai.vyn`) |
| [`std.ai_math`](../std/ai_math.vyn) | 956 | — | `clamp_f64`, `max_f64`, `min_f64`, `pow2_i64_f64`, `exp_f64`, `exp2_f64` *(+40 more)* | Vyn v7.0 AI High-Precision Zero-Alloc Math, Activations, Losses, GEMM & FlashAttention (`std/ai_math.vyn`) |
| [`std.ai_nn`](../std/ai_nn.vyn) | 702 | `LinearLayer`, `EmbeddingTable`, `TransformerBlock` | `linear_layer_new`, `linear_layer_free`, `linear_layer_zero_grad`, `linear_layer_fwd`, `linear_layer_bwd`, `linear_layer_step_adamw` *(+17 more)* | Vyn v7.0 Deep Learning Layers, Transformer (GQA + SwiGLU + RoPE + FlashAttention), MoE, Sampling & Classical ML (`std/ai_nn.vyn`) |
| [`std.ai_autograd`](../std/ai_autograd.vyn) | 657 | `AiRng`, `ParamTensor`, `GradScaler`, `AutogradTape` | `ai_rng_new`, `ai_rng_free`, `ai_rng_next_u64`, `ai_rng_uniform_01`, `ai_rng_normal`, `init_kaiming_normal_f32` *(+45 more)* | Vyn v7.0 AI Autograd, Activation Checkpointing, Mixed-Precision GradScaler & Optimizers (`std/ai_autograd.vyn`) |
| [`std.ai_engine`](../std/ai_engine.vyn) | 575 | `VramArena`, `PagedKvCache` | `vram_arena_new`, `vram_arena_used_bytes`, `vram_arena_alloc_f32`, `vram_arena_reset`, `vram_arena_free`, `paged_kv_new` *(+15 more)* | Vyn v7.0 AI / LLM Supremacy Engine (`std/ai_engine.vyn`) |
| [`std.ai_gguf`](../std/ai_gguf.vyn) | 597 | `GgufFile` | `gguf_magic`, `ggml_type_f32`, `ggml_type_f16`, `ggml_type_q4_0`, `ggml_type_q4_1`, `ggml_type_q8_0` *(+27 more)* | Vyn Complete GGUF v2/v3 Model Parser & Dequantization Kernels (std/ai_gguf.vyn) |
| [`std.ai_quant`](../std/ai_quant.vyn) | 599 | `QuantTensor` | `quant_dtype_fp32`, `quant_dtype_bf16`, `quant_dtype_fp16`, `quant_dtype_q8`, `quant_dtype_q4`, `quant_dtype_nf4` *(+20 more)* | Vyn v7.0 AI Quantization & Memory Compression Engine (`std/ai_quant.vyn`) |
| [`std.ai_lora`](../std/ai_lora.vyn) | 636 | `LoraAdapter`, `Adamw8bitState` | `lora_new`, `lora_free`, `lora_param_count`, `lora_zero_grad`, `lora_fwd_f32`, `qlora_fwd_f32` *(+16 more)* | Vyn v7.0 LoRA, DoRA & QLoRA Parameter-Efficient Fine-Tuning Engine (`std/ai_lora.vyn`) |
| [`std.ai_local`](../std/ai_local.vyn) | 628 | `GgufHeader`, `AxmArchiveBuilder`, `AxmLoadedModel`, `AiTokenizer` *(+2)* | `axm_read_u32_le`, `axm_read_u64_le`, `axm_fnv1a_bytes`, `gguf_parse_header`, `axm_builder_new`, `axm_builder_free` *(+19 more)* | Vyn v7.0 Local AI Model Runtime (`std/ai_local.vyn`) |
| [`std.ai_serve`](../std/ai_serve.vyn) | 788 | `PromptCache`, `AiModelRouter` | `sanitize_ai_prompt`, `verify_ai_endpoint_cap`, `compress_prompt_lossless`, `estimate_prompt_tokens`, `ai_build_openai_chat_req`, `ai_build_gemini_req` *(+30 more)* | Vyn v7.0 Public & Hybrid AI Serving Gateway (`std/ai_serve.vyn`) |
| [`std.ai_agent`](../std/ai_agent.vyn) | 575 | `AgentMemory`, `AgentPlan`, `AgentMessage`, `AgentBus` *(+2)* | `agent_mem_new`, `agent_mem_free`, `agent_mem_put`, `agent_mem_get`, `agent_mem_search`, `agent_mem_save` *(+23 more)* | Vyn Production Autonomous AI Agent Runtime (`std/ai_agent.vyn`) |
| [`std.ai_harness`](../std/ai_harness.vyn) | 1514 | `AgentContext`, `ToolRegistry`, `ToolCall`, `ToolCallBatch` *(+6)* | `harness_push_json_escaped`, `harness_truncate_middle`, `harness_role_name`, `agent_ctx_new`, `agent_ctx_free`, `agent_ctx_push` *(+54 more)* | Vyn Production AI Agent & Evaluation Harness Core (`std/ai_harness.vyn`) |
| [`std.ai_eval`](../std/ai_eval.vyn) | 348 | `EvalBenchmark` | `grade_exact`, `grade_exact_ci`, `grade_contains_all`, `grade_not_contains`, `grade_regex`, `grade_json_str_eq` *(+16 more)* | Vyn Production AI Agent Evaluation & Regression Gate Library (`std/ai_eval.vyn`) |
| [`std.agent_toolkit`](../std/agent_toolkit.vyn) | 622 | — | `tk_read`, `tk_write`, `tk_edit`, `tk_multi_edit`, `tk_glob`, `tk_tree` *(+5 more)* | Vyn Standard Library — Native High-Speed AI Coding Agent Toolkit (`std/agent_toolkit.vyn`) |
| [`std.cuda`](../std/cuda.vyn) | 864 | `CudaCtx` | `cuda_device_count`, `cuda_available`, `cuda_init`, `cuda_ready`, `cuda_last_err`, `cuda_device_name` *(+24 more)* | Vyn Native NVIDIA CUDA Driver & Runtime PTX JIT Engine (`std/cuda.vyn`) |
| [`std.npu`](../std/npu.vyn) | 225 | `SystolicGrid`, `NpuCommandQueue` | `systolic_grid_new`, `systolic_load_weights`, `systolic_reset_accum`, `systolic_step_gemv`, `systolic_grid_free`, `bit_serial_mac` *(+7 more)* | Vyn Edge NPU & Systolic Array Accelerator Library (`std/npu.vyn`) |
| [`std.faiss`](../std/faiss.vyn) | 183 | `IndexFlat`, `FaissSearchResult` | `faiss_metric_l2`, `faiss_metric_ip`, `faiss_index_flat_new`, `faiss_index_flat_add`, `faiss_compute_distance`, `faiss_search_flat` *(+1 more)* | Vyn FAISS (Facebook AI Similarity Search) Reimplementation (`std/faiss.vyn`) |
| [`std.llama`](../std/llama.vyn) | 353 | `LlamaGgufHeader`, `LlamaKvCache` | `llama_read_u32_le`, `llama_read_u64_le`, `llama_parse_gguf_header`, `llama_rmsnorm`, `llama_apply_rope`, `llama_swiglu` *(+6 more)* | Vyn LLaMA.cpp & llama-cpp-python Reimplementation (`std/llama.vyn`) |
| [`std.vllm`](../std/vllm.vyn) | 263 | `VllmBlockTable`, `VllmRequest`, `VllmEngine` | `vllm_block_table_new`, `vllm_alloc_block`, `vllm_share_block`, `vllm_free_block`, `vllm_paged_kv_write`, `vllm_request_new` *(+4 more)* | Vyn vLLM High-Throughput Serving Engine Reimplementation (`std/vllm.vyn`) |
| [`std.transformers`](../std/transformers.vyn) | 164 | `TransformerConfig`, `CausalLM` | `transformer_config_llama_7b`, `transformer_config_tiny_edge`, `causal_lm_new`, `causal_lm_forward_token`, `pipeline_text_generation`, `causal_lm_free` | Vyn Hugging Face Transformers Reimplementation (`std/transformers.vyn`) |
| [`std.torch`](../std/torch.vyn) | 584 | `Tensor`, `TorchLinear`, `SgdOptimizer`, `AdamWOptimizer` | `op_leaf`, `op_add`, `op_mul`, `op_matmul`, `op_relu`, `op_sigmoid` *(+25 more)* | Vyn PyTorch-Style Tensor & Autograd Module (`std/torch.vyn`) |
| [`std.onnx`](../std/onnx.vyn) | 293 | `OnnxNode`, `OnnxSession` | `onnx_op_gemm`, `onnx_op_matmul`, `onnx_op_add`, `onnx_op_relu`, `onnx_op_softmax`, `onnx_op_layernorm` *(+9 more)* | Vyn ONNX Runtime Implementation (`std/onnx.vyn`) |
| [`std.safetensors`](../std/safetensors.vyn) | 275 | `SafetensorsFile` | `st_read_u64_le`, `st_write_u64_le`, `safetensors_parse_buffer`, `safetensors_find_offsets`, `safetensors_get_tensor`, `safetensors_get_tensor_view` *(+2 more)* | Vyn Hugging Face SafeTensors Implementation (`std/safetensors.vyn`) |
| [`std.tiktoken`](../std/tiktoken.vyn) | 620 | `BpeVocabTable`, `TokenizerOutput` | `tiktoken_vocab_new`, `tiktoken_hash_token`, `tiktoken_hash_span`, `tiktoken_slot_matches_str`, `tiktoken_add_token`, `tiktoken_get_rank` *(+8 more)* | Vyn OpenAI TikToken & BPE Tokenizer Engine (`std/tiktoken.vyn`) |
| [`std.quant`](../std/quant.vyn) | 604 | — | `dtype_fp32`, `dtype_fp16`, `dtype_bf16`, `dtype_q8_0`, `dtype_q4_0`, `dtype_nf4` *(+28 more)* | Vyn Complete Multi-Precision & Ultra-Low-Bit Quantization Engine (`std/quant.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.{ai_eval, ai_math}

// Grade model outputs & compute pure-Vyn activation functions
assert(grade_exact("Vyn", "Vyn"))
show `sigmoid(0.0) = {sigmoid_f64(0.0)}`
```

---

## 12. 2D/3D Game Engine, Physics, Audio, Kernel & Hardware/IoT

| Module (`use std.<name>`) | Lines | Structs / Interfaces | Key Public Functions (`std/<name>.vyn`) | Purpose |
| :--- | ---: | :--- | :--- | :--- |
| [`std.game`](../std/game.vyn) | 10 | — | — | Vyn Unified 2D & 3D Game Engine Umbrella Module (`std/game.vyn`) |
| [`std.game2d`](../std/game2d.vyn) | 1092 | `Vec2`, `Aabb2`, `Circle2`, `Hit2D` *(+9)* | `g2_abs`, `g2_min`, `g2_max`, `g2_clamp`, `g2_wrap_angle`, `g2_sin` *(+44 more)* | Vyn 2D Game Engine Standard Library (`std/game2d.vyn`) |
| [`std.game3d`](../std/game3d.vyn) | 836 | `Frustum6`, `Aabb3`, `Ray3`, `RayHit3` *(+3)* | `g3_mat4_alloc`, `g3_mat4_set_identity`, `g3_mat4_mul_ptr`, `g3_mat4_transform_pt`, `g3_mat4_look_at`, `g3_mat4_perspective_ptr` *(+31 more)* | Vyn 3D Game Engine & ECS Standard Library (`std/game3d.vyn`) |
| [`std.game_ecs`](../std/game_ecs.vyn) | 1027 | `EcsWorld` | `comp_none`, `comp_position`, `comp_velocity`, `comp_renderable`, `comp_collider`, `comp_rigid_body` *(+29 more)* | Vyn Archetype-Based Entity Component System (ECS) (std/game_ecs.vyn) |
| [`std.game_physics`](../std/game_physics.vyn) | 1019 | `Circle2D`, `Ray2D`, `RayHit2D`, `CollisionManifold2D` *(+4)* | `p2_wrap_angle`, `p2_sin`, `p2_cos`, `p2_abs`, `p2_sqrt`, `p2_dot` *(+27 more)* | Vyn 2D & 3D High-Performance Physics Engine (std/game_physics.vyn) |
| [`std.game_render`](../std/game_render.vyn) | 432 | `Framebuffer`, `RenderSpriteBatch`, `RenderCamera2D`, `RenderVec2` *(+1)* | `fb_new`, `fb_free`, `fb_clear`, `fb_set_pixel`, `fb_get_pixel`, `fb_get_depth` *(+13 more)* | Vyn Software Rasterizer, 2D/3D Camera & Sprite Batcher (std/game_render.vyn) |
| [`std.math3d`](../std/math3d.vyn) | 101 | `FrameArena`, `Transform3D` | `frame_arena_new`, `frame_arena_used`, `frame_arena_alloc`, `frame_arena_reset`, `frame_arena_free`, `transform3d_identity` *(+3 more)* | Vyn v7.0 3D Game Engine SIMD Math & FrameArena Library (`std/math3d.vyn`) |
| [`std.audio`](../std/audio.vyn) | 367 | `WasapiPlayer` | `aud_sin`, `aud_calc_samples`, `aud_clamp_vol`, `aud_push_i16_le`, `aud_read_i16_le`, `aud_set_i16_le` *(+13 more)* | Vyn Native Audio PCM Synthesizer & Windows WASAPI Interface (std/audio.vyn) |
| [`std.kernel`](../std/kernel.vyn) | 486 | — | `ring_kernel`, `ring_drivers`, `ring_services`, `ring_user`, `gdt_sel_null`, `gdt_sel_kernel_cs` *(+71 more)* | Vyn Standard Kernel & Hardware Ring Subsystem (`std/kernel.vyn`) |
| [`std.ring_bridge`](../std/ring_bridge.vyn) | 309 | `IoRingBridge` | `method_buffered`, `method_in_direct`, `method_out_direct`, `method_neither`, `file_any_access`, `file_read_access` *(+25 more)* | Vyn Standard Library: Ring 0 <-> Ring 3 High-Speed Shared-Memory & IOCTL Bridge (`std/ring_bridge.vyn`) |
| [`std.iot`](../std/iot.vyn) | 573 | `GpioPort`, `UartDevice`, `SpiDevice`, `I2cDevice` *(+4)* | `gpio_mode_input`, `gpio_mode_output`, `gpio_mode_alt`, `gpio_mode_analog`, `gpio_pull_none`, `gpio_pull_up` *(+38 more)* | Vyn IoT & Embedded Microcontroller Standard Library (`std/iot.vyn`) |
| [`std.semiconductor`](../std/semiconductor.vyn) | 403 | `DmaRing`, `NvicController`, `PowerManager` | `mmio_read8`, `mmio_write8`, `mmio_read16`, `mmio_write16`, `mmio_read32`, `mmio_write32` *(+32 more)* | Vyn Semiconductor & Deep Hardware Systems Library (`std/semiconductor.vyn`) |

### Quick Flow Syntax Recipe

```vyn
use std.math3d

a := vec3_new(1.0, 2.0, 3.0)
b := vec3_new(4.0, 5.0, 6.0)
c := a + b
show `vec3 sum = ({c.x}, {c.y}, {c.z})`
```

---

## Alphabetical Quick Index (All 143 Modules)

| Module | File | Lines | Public Fns | Structs |
| :--- | :--- | ---: | ---: | ---: |
| `std.agent_toolkit` | [`std/agent_toolkit.vyn`](../std/agent_toolkit.vyn) | 622 | 11 | 0 |
| `std.ai` | [`std/ai.vyn`](../std/ai.vyn) | 38 | 1 | 0 |
| `std.ai_agent` | [`std/ai_agent.vyn`](../std/ai_agent.vyn) | 575 | 29 | 6 |
| `std.ai_autograd` | [`std/ai_autograd.vyn`](../std/ai_autograd.vyn) | 657 | 51 | 4 |
| `std.ai_engine` | [`std/ai_engine.vyn`](../std/ai_engine.vyn) | 575 | 21 | 2 |
| `std.ai_eval` | [`std/ai_eval.vyn`](../std/ai_eval.vyn) | 348 | 22 | 1 |
| `std.ai_gguf` | [`std/ai_gguf.vyn`](../std/ai_gguf.vyn) | 597 | 33 | 1 |
| `std.ai_harness` | [`std/ai_harness.vyn`](../std/ai_harness.vyn) | 1514 | 60 | 10 |
| `std.ai_local` | [`std/ai_local.vyn`](../std/ai_local.vyn) | 628 | 25 | 6 |
| `std.ai_lora` | [`std/ai_lora.vyn`](../std/ai_lora.vyn) | 636 | 22 | 2 |
| `std.ai_math` | [`std/ai_math.vyn`](../std/ai_math.vyn) | 956 | 46 | 0 |
| `std.ai_nn` | [`std/ai_nn.vyn`](../std/ai_nn.vyn) | 702 | 23 | 3 |
| `std.ai_quant` | [`std/ai_quant.vyn`](../std/ai_quant.vyn) | 599 | 26 | 1 |
| `std.ai_serve` | [`std/ai_serve.vyn`](../std/ai_serve.vyn) | 788 | 36 | 2 |
| `std.algo` | [`std/algo.vyn`](../std/algo.vyn) | 522 | 28 | 0 |
| `std.async_io` | [`std/async_io.vyn`](../std/async_io.vyn) | 40 | 5 | 1 |
| `std.audio` | [`std/audio.vyn`](../std/audio.vyn) | 367 | 19 | 1 |
| `std.auth` | [`std/auth.vyn`](../std/auth.vyn) | 974 | 23 | 2 |
| `std.bench` | [`std/bench.vyn`](../std/bench.vyn) | 86 | 3 | 1 |
| `std.bigint` | [`std/bigint.vyn`](../std/bigint.vyn) | 661 | 37 | 3 |
| `std.binary` | [`std/binary.vyn`](../std/binary.vyn) | 101 | 17 | 0 |
| `std.cache` | [`std/cache.vyn`](../std/cache.vyn) | 203 | 10 | 2 |
| `std.cap` | [`std/cap.vyn`](../std/cap.vyn) | 144 | 7 | 3 |
| `std.cli` | [`std/cli.vyn`](../std/cli.vyn) | 59 | 4 | 0 |
| `std.collections` | [`std/collections.vyn`](../std/collections.vyn) | 168 | 11 | 0 |
| `std.compress` | [`std/compress.vyn`](../std/compress.vyn) | 386 | 6 | 1 |
| `std.configparser` | [`std/configparser.vyn`](../std/configparser.vyn) | 261 | 13 | 1 |
| `std.crdt` | [`std/crdt.vyn`](../std/crdt.vyn) | 68 | 6 | 2 |
| `std.crypto` | [`std/crypto.vyn`](../std/crypto.vyn) | 491 | 19 | 1 |
| `std.css` | [`std/css.vyn`](../std/css.vyn) | 1780 | 28 | 2 |
| `std.csv` | [`std/csv.vyn`](../std/csv.vyn) | 148 | 5 | 1 |
| `std.cuda` | [`std/cuda.vyn`](../std/cuda.vyn) | 864 | 30 | 1 |
| `std.data` | [`std/data.vyn`](../std/data.vyn) | 430 | 17 | 1 |
| `std.dataframe` | [`std/dataframe.vyn`](../std/dataframe.vyn) | 1302 | 44 | 1 |
| `std.datetime` | [`std/datetime.vyn`](../std/datetime.vyn) | 154 | 10 | 1 |
| `std.db_pool` | [`std/db_pool.vyn`](../std/db_pool.vyn) | 308 | 19 | 2 |
| `std.decimal` | [`std/decimal.vyn`](../std/decimal.vyn) | 129 | 11 | 0 |
| `std.difflib` | [`std/difflib.vyn`](../std/difflib.vyn) | 272 | 3 | 0 |
| `std.ds` | [`std/ds.vyn`](../std/ds.vyn) | 722 | 48 | 6 |
| `std.encoding` | [`std/encoding.vyn`](../std/encoding.vyn) | 298 | 15 | 0 |
| `std.faiss` | [`std/faiss.vyn`](../std/faiss.vyn) | 183 | 7 | 2 |
| `std.fetch` | [`std/fetch.vyn`](../std/fetch.vyn) | 412 | 9 | 1 |
| `std.ffi` | [`std/ffi.vyn`](../std/ffi.vyn) | 495 | 37 | 0 |
| `std.fmt` | [`std/fmt.vyn`](../std/fmt.vyn) | 219 | 11 | 0 |
| `std.fs` | [`std/fs.vyn`](../std/fs.vyn) | 229 | 12 | 0 |
| `std.futures` | [`std/futures.vyn`](../std/futures.vyn) | 329 | 14 | 2 |
| `std.game` | [`std/game.vyn`](../std/game.vyn) | 10 | 0 | 0 |
| `std.game2d` | [`std/game2d.vyn`](../std/game2d.vyn) | 1092 | 50 | 13 |
| `std.game3d` | [`std/game3d.vyn`](../std/game3d.vyn) | 836 | 37 | 7 |
| `std.game_ecs` | [`std/game_ecs.vyn`](../std/game_ecs.vyn) | 1027 | 35 | 1 |
| `std.game_physics` | [`std/game_physics.vyn`](../std/game_physics.vyn) | 1019 | 33 | 8 |
| `std.game_render` | [`std/game_render.vyn`](../std/game_render.vyn) | 432 | 19 | 5 |
| `std.glob` | [`std/glob.vyn`](../std/glob.vyn) | 416 | 6 | 0 |
| `std.graph` | [`std/graph.vyn`](../std/graph.vyn) | 165 | 7 | 1 |
| `std.grpc` | [`std/grpc.vyn`](../std/grpc.vyn) | 600 | 39 | 6 |
| `std.gui` | [`std/gui.vyn`](../std/gui.vyn) | 2555 | 24 | 3 |
| `std.html` | [`std/html.vyn`](../std/html.vyn) | 1467 | 35 | 1 |
| `std.http` | [`std/http.vyn`](../std/http.vyn) | 528 | 15 | 1 |
| `std.iot` | [`std/iot.vyn`](../std/iot.vyn) | 573 | 44 | 8 |
| `std.itertools` | [`std/itertools.vyn`](../std/itertools.vyn) | 199 | 13 | 0 |
| `std.json` | [`std/json.vyn`](../std/json.vyn) | 430 | 15 | 0 |
| `std.json_dom` | [`std/json_dom.vyn`](../std/json_dom.vyn) | 636 | 23 | 1 |
| `std.jwt` | [`std/jwt.vyn`](../std/jwt.vyn) | 80 | 4 | 0 |
| `std.kernel` | [`std/kernel.vyn`](../std/kernel.vyn) | 486 | 77 | 0 |
| `std.kv_acid` | [`std/kv_acid.vyn`](../std/kv_acid.vyn) | 406 | 11 | 1 |
| `std.linalg` | [`std/linalg.vyn`](../std/linalg.vyn) | 1164 | 37 | 5 |
| `std.linq` | [`std/linq.vyn`](../std/linq.vyn) | 334 | 24 | 0 |
| `std.llama` | [`std/llama.vyn`](../std/llama.vyn) | 353 | 12 | 2 |
| `std.log` | [`std/log.vyn`](../std/log.vyn) | 76 | 6 | 0 |
| `std.logging` | [`std/logging.vyn`](../std/logging.vyn) | 189 | 15 | 1 |
| `std.math` | [`std/math.vyn`](../std/math.vyn) | 283 | 28 | 0 |
| `std.math3d` | [`std/math3d.vyn`](../std/math3d.vyn) | 101 | 9 | 2 |
| `std.mcp` | [`std/mcp.vyn`](../std/mcp.vyn) | 3194 | 135 | 10 |
| `std.mcp_python` | [`std/mcp_python.vyn`](../std/mcp_python.vyn) | 4968 | 47 | 4 |
| `std.mem_guard` | [`std/mem_guard.vyn`](../std/mem_guard.vyn) | 434 | 23 | 3 |
| `std.memory` | [`std/memory.vyn`](../std/memory.vyn) | 1137 | 80 | 5 |
| `std.ml` | [`std/ml.vyn`](../std/ml.vyn) | 1233 | 41 | 7 |
| `std.mysql` | [`std/mysql.vyn`](../std/mysql.vyn) | 412 | 8 | 2 |
| `std.net` | [`std/net.vyn`](../std/net.vyn) | 487 | 20 | 4 |
| `std.npu` | [`std/npu.vyn`](../std/npu.vyn) | 225 | 13 | 2 |
| `std.numeric` | [`std/numeric.vyn`](../std/numeric.vyn) | 1093 | 56 | 6 |
| `std.numpy` | [`std/numpy.vyn`](../std/numpy.vyn) | 608 | 40 | 2 |
| `std.onnx` | [`std/onnx.vyn`](../std/onnx.vyn) | 293 | 15 | 2 |
| `std.os` | [`std/os.vyn`](../std/os.vyn) | 138 | 6 | 0 |
| `std.os_auth` | [`std/os_auth.vyn`](../std/os_auth.vyn) | 449 | 11 | 0 |
| `std.path` | [`std/path.vyn`](../std/path.vyn) | 260 | 12 | 0 |
| `std.photon` | [`std/photon.vyn`](../std/photon.vyn) | 452 | 16 | 3 |
| `std.postgres` | [`std/postgres.vyn`](../std/postgres.vyn) | 629 | 14 | 4 |
| `std.prelude` | [`std/prelude.vyn`](../std/prelude.vyn) | 125 | 15 | 0 |
| `std.prob` | [`std/prob.vyn`](../std/prob.vyn) | 486 | 42 | 1 |
| `std.quant` | [`std/quant.vyn`](../std/quant.vyn) | 604 | 34 | 0 |
| `std.rand` | [`std/rand.vyn`](../std/rand.vyn) | 102 | 10 | 1 |
| `std.redis` | [`std/redis.vyn`](../std/redis.vyn) | 445 | 33 | 3 |
| `std.regex` | [`std/regex.vyn`](../std/regex.vyn) | 937 | 21 | 3 |
| `std.requests` | [`std/requests.vyn`](../std/requests.vyn) | 1158 | 28 | 3 |
| `std.ring_bridge` | [`std/ring_bridge.vyn`](../std/ring_bridge.vyn) | 309 | 31 | 1 |
| `std.ringbuf` | [`std/ringbuf.vyn`](../std/ringbuf.vyn) | 88 | 5 | 1 |
| `std.safetensors` | [`std/safetensors.vyn`](../std/safetensors.vyn) | 275 | 8 | 1 |
| `std.sec_corpus` | [`std/sec_corpus.vyn`](../std/sec_corpus.vyn) | 457 | 16 | 0 |
| `std.sec_fuzz` | [`std/sec_fuzz.vyn`](../std/sec_fuzz.vyn) | 1508 | 77 | 6 |
| `std.sec_instr` | [`std/sec_instr.vyn`](../std/sec_instr.vyn) | 296 | 2 | 1 |
| `std.sec_meta` | [`std/sec_meta.vyn`](../std/sec_meta.vyn) | 114 | 5 | 0 |
| `std.sec_mutate` | [`std/sec_mutate.vyn`](../std/sec_mutate.vyn) | 244 | 2 | 1 |
| `std.sec_oracle` | [`std/sec_oracle.vyn`](../std/sec_oracle.vyn) | 983 | 33 | 10 |
| `std.sec_sast` | [`std/sec_sast.vyn`](../std/sec_sast.vyn) | 861 | 7 | 1 |
| `std.sec_test` | [`std/sec_test.vyn`](../std/sec_test.vyn) | 564 | 34 | 1 |
| `std.secrets` | [`std/secrets.vyn`](../std/secrets.vyn) | 125 | 6 | 0 |
| `std.semiconductor` | [`std/semiconductor.vyn`](../std/semiconductor.vyn) | 403 | 38 | 3 |
| `std.shield` | [`std/shield.vyn`](../std/shield.vyn) | 216 | 17 | 1 |
| `std.shutil` | [`std/shutil.vyn`](../std/shutil.vyn) | 634 | 15 | 1 |
| `std.sklearn` | [`std/sklearn.vyn`](../std/sklearn.vyn) | 452 | 18 | 4 |
| `std.socket` | [`std/socket.vyn`](../std/socket.vyn) | 991 | 47 | 6 |
| `std.sqlite` | [`std/sqlite.vyn`](../std/sqlite.vyn) | 290 | 23 | 3 |
| `std.stats` | [`std/stats.vyn`](../std/stats.vyn) | 769 | 26 | 2 |
| `std.str` | [`std/str.vyn`](../std/str.vyn) | 533 | 29 | 0 |
| `std.subprocess` | [`std/subprocess.vyn`](../std/subprocess.vyn) | 603 | 16 | 2 |
| `std.sync` | [`std/sync.vyn`](../std/sync.vyn) | 311 | 33 | 5 |
| `std.sys` | [`std/sys.vyn`](../std/sys.vyn) | 196 | 9 | 0 |
| `std.taint` | [`std/taint.vyn`](../std/taint.vyn) | 86 | 3 | 0 |
| `std.tempfile` | [`std/tempfile.vyn`](../std/tempfile.vyn) | 222 | 4 | 0 |
| `std.terminal` | [`std/terminal.vyn`](../std/terminal.vyn) | 81 | 23 | 0 |
| `std.test_kit` | [`std/test_kit.vyn`](../std/test_kit.vyn) | 74 | 8 | 1 |
| `std.threading` | [`std/threading.vyn`](../std/threading.vyn) | 948 | 58 | 10 |
| `std.tiktoken` | [`std/tiktoken.vyn`](../std/tiktoken.vyn) | 620 | 14 | 2 |
| `std.time` | [`std/time.vyn`](../std/time.vyn) | 49 | 10 | 1 |
| `std.tls` | [`std/tls.vyn`](../std/tls.vyn) | 497 | 21 | 4 |
| `std.toml` | [`std/toml.vyn`](../std/toml.vyn) | 185 | 5 | 1 |
| `std.torch` | [`std/torch.vyn`](../std/torch.vyn) | 584 | 31 | 4 |
| `std.transformers` | [`std/transformers.vyn`](../std/transformers.vyn) | 164 | 6 | 2 |
| `std.ui` | [`std/ui.vyn`](../std/ui.vyn) | 743 | 53 | 1 |
| `std.ui_js` | [`std/ui_js.vyn`](../std/ui_js.vyn) | 1519 | 31 | 1 |
| `std.ui_layout` | [`std/ui_layout.vyn`](../std/ui_layout.vyn) | 899 | 15 | 1 |
| `std.ui_render` | [`std/ui_render.vyn`](../std/ui_render.vyn) | 712 | 17 | 1 |
| `std.ui_signal` | [`std/ui_signal.vyn`](../std/ui_signal.vyn) | 771 | 41 | 1 |
| `std.ui_tailwind` | [`std/ui_tailwind.vyn`](../std/ui_tailwind.vyn) | 928 | 2 | 0 |
| `std.url` | [`std/url.vyn`](../std/url.vyn) | 492 | 7 | 1 |
| `std.uuid` | [`std/uuid.vyn`](../std/uuid.vyn) | 185 | 11 | 1 |
| `std.vec` | [`std/vec.vyn`](../std/vec.vyn) | 63 | 7 | 3 |
| `std.vllm` | [`std/vllm.vyn`](../std/vllm.vyn) | 263 | 10 | 3 |
| `std.web` | [`std/web.vyn`](../std/web.vyn) | 177 | 11 | 0 |
| `std.webview` | [`std/webview.vyn`](../std/webview.vyn) | 1335 | 27 | 4 |
| `std.ws` | [`std/ws.vyn`](../std/ws.vyn) | 155 | 11 | 1 |
| `std.zlib` | [`std/zlib.vyn`](../std/zlib.vyn) | 668 | 13 | 4 |
