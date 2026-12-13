# Deep Research, Adversarial Parity & Benchmark Report: Pure Vyn vs Python 3.11

- **Branch:** `feat/mcp-testing-py-parity` (base `2ecd276`, Vyn `v1.2.6`)
- **Python Baseline:** `Python 3.11.0` (`jsonschema 4.26.0`, `pydantic 2.13.5` [Rust `pydantic-core`], `pytest 9.2.0`, official `mcp` `FastMCP` SDK, `scipy.stats`, `botocore`, `httpx`, C-backed `lxml`, `sqlite3`, `rich`, `typer`)
- **Reproduce Core Suite:** `python benchmarks/vs_python_mcp_test/run_vs_python_mcp_test.py`
- **Reproduce Adversarial Proof (Parity + Large-N + Live FastMCP + 100K Soak + Parallel Fail-Fast):** `python benchmarks/vs_python_mcp_test/run_adversarial_proof.py`
- **Reproduce Wave-3 PyPI Head-to-Head (`botocore`/`httpx`/`lxml`/`sqlite3`/`rich`/`typer` + `vyn_mcp_gen` E2E):** `python benchmarks/vs_python_mcp_test/run_wave3_vs_python.py`

---

## 1. Delivered Pure-Vyn Modules & CLI (Zero C/Python Fallbacks, 0 Symbol Collisions Across 65 Concurrent Modules)

| # | Pure-Vyn Module / Tool | Prefix | Replaces Python Ecosystem | Key Capabilities |
|---|---|---|---|---|
| 1 | [`std/mcp_schema.vyn`](../../std/mcp_schema.vyn) | `mcps_` | `jsonschema`, `pydantic`, `json-repair`, `instructor` | Full Draft 2020-12 (`$defs`/`$ref` w/ cycle guard, `pattern`, 10 strict RFC `format`s incl. IPv4-mapped IPv6, `1.0` int semantics, `if`/`then`/`else`, `multipleOf`, `prefixItems`, `uniqueItems`, `dependentRequired`), **O(1) FNV-1a hash-indexed `McpsCompiledSchema` + 8-slot compiled `Regex` pool**, single-pass LLM JSON repairer, schema coercion + defaults, MCP schema linter & BPE token estimator, zero-alloc `*_into` APIs |
| 2 | [`std/mcp_test.vyn`](../../std/mcp_test.vyn) | `mcpt_` | `mcp` test client, MCP Inspector, `vcrpy` | JSON-RPC 2.0 + anti-stack-leak validator, `tools/list` schema & token auditor, 12-point in-memory conformance suite, live subprocess stdio client (`McptStdioClient`), schema-driven contract fuzzer, JSONL MCP-VCR cassette recorder/replayer |
| 3 | [`std/mcp_codegen.vyn`](../../std/mcp_codegen.vyn) | `mcpc_` | FastMCP `@mcp.tool`, Pydantic `model_json_schema()` | `.vyn` introspector deriving Draft 2020-12 JSON Schema (`$defs`, `$ref`, `required`, `default`, `@param` docs) directly from Vyn `struct` & `/// @mcp_tool` `fn` signatures + MCP registration emitter |
| 4 | [`std/py/arena_str.vyn`](../../std/py/arena_str.vyn) | `ar_` | CPython refcounting GC for ephemeral strings | O(1) bump-resettable scoped `StrArena` (`ar_mark`/`ar_reset`/`ar_clear`) reclaiming 100K+ loop strings with `0.00 MB` RSS growth |
| 5 | [`std/py/pytest_kit.vyn`](../../std/py/pytest_kit.vyn) | `pt_` | `pytest`, `unittest.mock`, `freezegun`, `syrupy`, `pytest-benchmark` | Test runner (`-k`, skip/xfail/xpass, unified diff, RFC 6901 JSON DeepDiff, NaN-safe `isclose`, zero-alloc JUnit XML / TAP v14 / JSON), Spy/Mock/FIFO `side_effect`, `PtClock`, `PtSnapshot`, `PtBench` (MAD/IQR + Welch's t-test verified against `scipy.stats.ttest_ind`) |
| 6 | [`std/py/hypothesis.vyn`](../../std/py/hypothesis.vyn) | `hyp_` | `hypothesis`, `polyfactory`, `faker` | `--shield`-safe Xoshiro256\*\* PRNG, edge-case strategies, zero-alloc shrinkers (`i64`, `str`, `ddmin` `IntVec`), JSON Schema generator, single-buffer deterministic `Faker` |
| 7 | [`std/py/jsonpatch.vyn`](../../std/py/jsonpatch.vyn) | `jp_` | `jsonpatch`, `jsonpointer`, `deepdiff` | Doubly-linked mutable arena JSON tree w/ O(1) root index, O(N) single-map diff & streaming flat-patch apply fast-path, atomic RFC 6902 (`add`/`remove`/`replace`/`move` w/ prefix-cycle guard/`copy`/`test`), RFC 7396 Merge Patch, `jp_deep_diff` |
| 8 | [`std/py/resilience.vyn`](../../std/py/resilience.vyn) | `res_` | `croniter`, `tenacity`, `structlog` | O(1) 64-bit bitmask POSIX cron + `@macros` + leap-year Feb 29 jump + impossible-date (`Feb 31`) termination, 6 backoff/jitter retry strategies w/ deadline cap, clock-injectable 3-state circuit breaker, PII-redacting JSONL logger (CWE-117 CRLF defense) |
| 9 | [`std/py/taskgroup.vyn`](../../std/py/taskgroup.vyn) | `tg_` | `anyio.CancelScope`, `asyncio.TaskGroup`, `aiolimiter` | Hierarchical `TgCancelTree` (cancel propagation, `shielded` sub-scopes, deadlines), token-bucket `TgRateLimiter`, bounded-concurrency OS process pool (`TgProcGroup` w/ fail-fast Job-Object tree kill) |
| 10 | [`tools/vyn_test_runner.vyn`](../../tools/vyn_test_runner.vyn) | CLI | `pytest` + `pytest-xdist` | `81 KB` native parallel multi-file test runner (`-k`, `--exclude`, `-j`, `--timeout`, `--fail-fast`, `--junit-xml`, `--tap`, `--json`) |
| 11 | [`std/py/aws_sigv4_http.vyn`](../../std/py/aws_sigv4_http.vyn) | `aws_`, `hx_` | `boto3`/`botocore` SigV4 + `httpx` | Exact AWS SigV4 header & S3/R2/MinIO presigned URL signing (**20/20 byte-for-byte parity vs `botocore`**), stateful 24h-key-cached `AwsSigV4Signer` w/ memory wipe, RFC 6265 `HxCookieJar`, `HxHeaders` (CRLF-safe + `Link`/`Cache-Control`), `HxQuery`, `HxMultipart` |
| 12 | [`std/py/soup_lxml.vyn`](../../std/py/soup_lxml.vyn) | `soup_` | `BeautifulSoup4` + C `lxml` | Zero-copy byte-span arena HTML5/XML DOM, **XXE & Billion-Laughs immune by design** (CWE-611/776), 256-depth cap, CSS selectors (`#id`, `.cls`, `[attr^=$*=]`, `A B`, `A > B`, `,`), zero-alloc `soup_text_into`, LLM-ready `soup_to_markdown_into`, `soup_extract_links_json_into` |
| 13 | [`std/py/sqlalchemy_orm.vyn`](../../std/py/sqlalchemy_orm.vyn) | `orm_` | `SQLAlchemy` + `Alembic` | Declarative `OrmTable` DDL + additive `ALTER TABLE` migration diff, CWE-89 strict ident allowlist + `?` typed bindings (`SELECT`/`JOIN`/`UPSERT`/`UPDATE`/`DELETE`), `OrmSession` prepared-statement cache, zero-per-row-alloc `orm_query_stmt_json_into` |
| 14 | [`std/py/rich_cli.vyn`](../../std/py/rich_cli.vyn) | `rc_` | `Rich` + `Typer`/`Click` | ANSI markup (`NO_COLOR`-safe), UTF-8/ANSI-stripped width, Rounded/Heavy/Double/ASCII `RcTable`/`RcPanel`/`RcTree`, declarative typed `RcApp` subcommands/flags/required checks/auto-aligned `--help` |
| 15 | [`tools/vyn_mcp_gen.vyn`](../../tools/vyn_mcp_gen.vyn) | CLI | `FastMCP` (`@mcp.tool`) | Turnkey CLI turning `/// @mcp_tool` `.vyn` files into standalone `~175 KB` JSON-RPC 2.0 MCP stdio servers with pre-compiled Draft 2020-12 schemas, automatic coercion+defaults, and Rich lint tables |

---

## 2. Measured Benchmarks: Core 10 Workloads + Adversarial Large-N & Live MCP Proof

### 2.1 Core 10-Workload Head-to-Head (Vyn `-O3` vs Python 3.11.0 — 11/11 `EXACT` Parity)

- **Cold Start:** `3.3 ms` (`2.5 KB` native bin) vs Python `import jsonschema, pydantic, mcp, pytest` `1,119.3 ms` (**337.1x faster**) / `pytest --version` `287.5 ms` (**86.6x faster**).
- **Standalone Binary:** `326,656 B` (`319.0 KB`, built in `143.6 ms`).
- **Peak RSS:** `18.34 MB` (all 10 benchmarks combined) vs Python `35.54 MB` (**1.9x lighter**); `3.04–3.25 MB` steady-state (**11.0x+ lighter**).

| # | Workload | Python 3.11 (ms) | Vyn `-O3` (ms) | Speedup | Parity |
|---|---|---:|---:|---:|---|
| 1a | Draft 2020-12 Schema (`$ref`+format+pattern, 5K) vs `jsonschema 4.26` | 455.05 | 7.55 | **60.3x** | EXACT |
| 1b | Draft 2020-12 Schema (5K) vs **Rust-backed `pydantic 2.13`** | 22.20 | 7.55 | **2.9x** | EXACT |
| 2 | LLM JSON Repair + Schema Coercion + Defaults (3K) | 43.74 | 20.71 | **2.1x** | EXACT |
| 3 | MCP 12-Point Protocol Conformance (2,400 RPC checks) | 544.98 | 8.20 | **66.4x** | EXACT |
| 4 | RFC 6902 JSON Diff + Atomic Patch Round-Trip (3K) | 49.32 | 36.26 | **1.4x** | EXACT |
| 5 | Test Runner + 10K Spy/Mock Calls + JUnit XML (2K cases) | 68.06 | 4.12 | **16.5x** | EXACT |
| 6 | Faker (20K User JSONs) + Hypothesis Shrinking (500 runs) | 124.68 | 11.71 | **10.6x** | EXACT |
| 7 | Cron Next-Occurrence Schedule Jump (50K jumps) | 82.53 | 10.74 | **7.7x** | EXACT |
| 8 | PII-Redacting Structured JSONL Logger (50K lines) | 596.30 | 56.41 | **10.6x** | EXACT |
| 9 | Scoped Ephemeral String Alloc+Escape (`StrArena` 100K ops) | 50.13 | 7.04 | **7.1x** | EXACT |
| 10 | Auto-Derive JSON Schema (`$defs`) from Model/Tool (1K) | 520.77 | 3.98 | **130.7x** | EXACT |

- **Primary 10-Workload Summary:** **13.14x Geometric Mean** | **10.61x Median** | **130.7x Peak** | **11/11 `EXACT` Parity**.

### 2.2 Adversarial Proof Results (`run_adversarial_proof.py`)

| Adversarial Proof | Python 3.11 | Pure Vyn `-O3 --shield` | Result |
|---|---:|---:|---|
| **Draft 2020-12 Differential Parity** (30 tricky spec corner cases: `1.0`/`-0.0` int, `[1, 1.0]` vs `[1, true]` `uniqueItems`, `prefixItems`+`items:false`, `patternProperties`+`additionalProperties:false`, IPv4-mapped IPv6 `::ffff:192.0.2.1`, 10-regex overflow) | `jsonschema 4.26` ref | Both `mcps_validate` & `mcps_is_valid_compiled` | **30/30 EXACT MATCH** |
| **Large-N Scaling: 100-Property Schema (500x)** | `381.39 ms` (`jsonschema`) / `9.43 ms` (**Rust `pydantic`**) | **`7.65 ms`** | **49.9x** vs `jsonschema` / **1.23x** vs **Rust `pydantic`** |
| **Large-N Scaling: 500-Key JSON Diff+Apply+Dump (20x)** | `7.10 ms` (C `json`) | **`6.05 ms`** | **1.17x faster** (upgraded from `42.57 ms` O(N²)) |
| **LIVE Stdio MCP Server: Cold Start -> `initialize`** | `1,009.1 ms` (Official `FastMCP`) | **`8.5 ms`** (`154.5 KB` standalone bin) | **119.0x faster** |
| **LIVE Stdio MCP Server: 300 Live `tools/call` RPCs** | `855.46 ms` (`2,852 µs/call`) | **`19.58 ms` (`65 µs/call`)** | **43.7x faster** |
| **LIVE Stdio MCP Server: Server Process Peak RSS** | `56.70 MB` | **`3.77 MB`** | **15.0x lighter** |
| **100,000-Iteration Memory-Leak Soak** (`10K` vs `100K` iters) | N/A | `3.25 MB` -> `3.04 MB` (`delta -0.21 MB`) | **0.00 MB leak** |
| **Parallel Runner Fail-Fast + Job-Object Kill** (`8,000 ms` hang) | N/A | Killed in **`58 ms`** (valid JUnit XML + JSON) | **PASS** |

### 2.3 Wave-3 Head-to-Head vs Real PyPI Stack (`run_wave3_vs_python.py`)

- **AWS SigV4 Differential Proof:** **20/20 EXACT 64-hex matches** vs real `botocore.auth.SigV4Auth` / `S3SigV4Auth` across `s3`, `sts`, `dynamodb`, `iam` (+ official AWS IAM & S3 Presigned GET URL vectors).
- **CLI Cold Start & RSS:** Compiled `vyn_mcp_gen --version` **`8.4 ms` (`3.26 MB` RSS)** vs Python `import typer, rich` `183.7 ms` (`18.27 MB` RSS) -> **`21.9x` faster, `5.6x` lighter**.
- **Turnkey `vyn_mcp_gen` E2E Generated Server:** **5/5 live JSON-RPC 2.0 checks PASS** (Draft 2020-12 schema, `"25"`->`25` coercion, default argument fill, `-32601` unknown method) in **`174.5 KB`** standalone binary and **`3.41 MB`** RSS.
- **Wave-3 Combined Peak RSS:** **`7.30 MB`** across all 6 benchmarks.

| # | Wave-3 Workload (vs Real Installed PyPI) | Python 3.11 (ms) | Vyn `-O3 --shield` (ms) | Speedup | Parity |
|---|---|---:|---:|---:|---|
| W3-1 | AWS SigV4 Signing (5,000x vs `botocore`) | 599.14 | 74.45 | **8.05x** | EXACT |
| W3-2 | S3 Presigned URL Gen (5,000x vs `botocore`) | 510.65 | 70.57 | **7.24x** | EXACT |
| W3-3 | CookieJar + Query + Multipart (5,000x vs `httpx`) | 1,126.58 | 15.54 | **72.51x** | EXACT |
| W3-4 | HTML5 Parse + CSS Select + Links (200x200 vs **C `lxml`**) | 627.27 | 102.03 | **6.15x** | EXACT |
| W3-5 | SQLite JOIN + JSON Hydrate (100x250 vs **C `sqlite3`+`json`**) | 80.77 | 37.88 | **2.13x** | EXACT |
| W3-6 | Rich Unicode ANSI Table Render (500x50 vs `rich`) | 14,587.35 | 26.64 | **547.64x** | EXACT |

- **Wave-3 Summary:** **17.66x Geometric Mean** | **547.64x Peak** | **2.13x Minimum** (beats even C-backed `botocore`, `lxml`, and `sqlite3` on every workload!).

---

## 3. Honest Engineering Boundaries: Where Python Still Holds Platform Advantages

Even with Vyn beating Python across all 16 Wave-1/2/3 workloads (MCP, JSON Schema, testing, SigV4, HTTP ergonomics, HTML/XML scraping, SQLite ORM, Rich/Typer CLI), four platform-level realities remain outside what pure stdlib modules alone can change:

1. **Non-Arena Heap `str` Concatenation in Tight Loops:** As verified during our soak test, raw `a + b` / `f"..."` inside a 100K loop grows heap RSS (`67.4 MB` at 100K iters) until compiler/runtime Perceus automatic `str` drop lands; hot loops should use `StrArena` (`ar_mark`/`ar_reset`) or `*_into(mut DynByteBuf)` to hold flat `~3.1 MB` RSS.
2. **Compiler-Native Macro Reflection:** `std/mcp_codegen.vyn` + `tools/vyn_mcp_gen.vyn` generate turnkey servers `130.7x` faster than Pydantic, but currently run as an explicit CLI/library step rather than a built-in compiler macro in `compiler/frontend/` (untouched here to preserve zero-conflict isolation from concurrent compiler worktrees).
3. **`bin/vync.exe mcp` `-32601` Gap:** `compiler/tooling/pkg_mcp.vyn` (actively modified on a sibling worktree) still omits `-32601` on unknown JSON-RPC methods; standalone servers built with `std::mcp` + `std::mcp_schema` or `tools/vyn_mcp_gen.vyn` pass 100% conformance.
4. **Long-Tail Third-Party Ecosystem:** Python retains decades of niche cloud/enterprise SaaS SDKs, headless browser automation (`Playwright`), interactive Jupyter notebooks, and `pdb` live REPL debugging.
