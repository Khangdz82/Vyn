# Vyn Documentation Index (`v1.2.7`)

Canonical engineering documentation for the Vyn programming language (`.vyn`), self-hosted 9-subsystem compiler ([`compiler/`](../compiler/README.md)), and pure-Vyn standard library ([`std/`](../std/README.md)).

## Architecture & Language Specification

| Document | Audience | Description |
| :--- | :--- | :--- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Contributors / Architects | Repository layout, 9-subsystem compiler pipeline (`compiler/`), and structural invariants |
| [`SPECIFICATION.md`](SPECIFICATION.md) | Language / Systems Engineers | Normative core EBNF grammar, static type/Perceus ownership rules, security gates (`E0501`–`E0727`), ABI & SemVer policy |
| [`TRUST_AND_BOOTSTRAP.md`](TRUST_AND_BOOTSTRAP.md) | Security / OSPO Reviewers | Self-hosted bootstrap verification, SLSA provenance, known trust-chain limitations & Stage-0 seed roadmap |
| [`MEMORY_ARCHITECTURE.md`](MEMORY_ARCHITECTURE.md) | Compiler & Runtime | Perceus linear ownership (0-GC), `@no_alloc`, `FrameArena`, `ObjectPool`, and Ring 0/3 safety |
| [`VYN_LLM_SPEC.md`](../VYN_LLM_SPEC.md) | Tooling / AI Agents | Compact syntax and safety quick reference |

## Learning & Agent Guides (`docs/guides/`)

| Document | Audience | Description |
| :--- | :--- | :--- |
| [`guides/LEARN_VYN_EN.md`](guides/LEARN_VYN_EN.md) | Developers (English) | Comprehensive language tutorial covering Flow Syntax, types, Perceus 0-GC, and systems workflows |
| [`guides/LEARN_VYN_VI.md`](guides/LEARN_VYN_VI.md) | Developers (Vietnamese) | Full Vietnamese Vyn language curriculum |
| [`guides/LEARN_VYN_HUMAN.md`](guides/LEARN_VYN_HUMAN.md) | Developers | Concise developer handbook from scripts to native apps |
| [`guides/AGENT_MASTER_GUIDE.md`](guides/AGENT_MASTER_GUIDE.md) | AI Coding Agents | Module lookup matrix, error code dictionary, and grammar rules |
| [`guides/AGENT_FULLSTACK_GUIDE.md`](guides/AGENT_FULLSTACK_GUIDE.md) | AI Coding Agents | End-to-end pure-Vyn networking, TLS, database, gRPC, GUI, and FFI patterns |

## Standard Library & Domain Specs (`docs/specs/`)

| Document | Scope | Description |
| :--- | :--- | :--- |
| [`STDLIB_ARCHITECTURE.md`](STDLIB_ARCHITECTURE.md) | `std/` (`229` modules) | Two-tier standard library architecture (`179` core `std/*.vyn` + `50` `std/py/*.vyn`) |
| [`STDLIB_FULL_REFERENCE.md`](STDLIB_FULL_REFERENCE.md) | `std/*.vyn` | Core standard library API index (run `vync doc std` for live source signatures) |
| [`specs/COMPILER_SUBSYSTEMS.md`](specs/COMPILER_SUBSYSTEMS.md) | `compiler/` (`71` files) | SMT refinement types, reverse-mode autodiff, E-Graph MIR, GPU Tile-IR/Metal/WGSL, algebraic effects, PGO/BOLT, DWARF5/PDB & Ed25519 attestation |
| [`specs/PY50_CATALOG.md`](specs/PY50_CATALOG.md) | `std/py/*.vyn` (`50` modules) | Catalog of pure-Vyn scientific, ML, serialization, and utility libraries |
| [`specs/PY50_BENCHMARK_REPORT.md`](specs/PY50_BENCHMARK_REPORT.md) | `benchmarks/py50_bench/` | Live-measured PY50 pure-Vyn vs Python 3.11 + C/C++/Cython parity and timing report |
| [`specs/SEMICONDUCTOR_IOT_AI_SPEC.md`](specs/SEMICONDUCTOR_IOT_AI_SPEC.md) | Hardware & AI | Bare-metal IoT, semiconductor register interfaces, NPU, and quantized inference specs |

## Benchmarks, Examples & Demos

| Resource | Description |
| :--- | :--- |
| [`benchmarks/README.md`](../benchmarks/README.md) | Benchmark methodology, statistical protocol, algorithmic/codegen disclosures, and reproduction commands |
| [`benchmarks/BENCHMARK_REPORT.md`](../benchmarks/BENCHMARK_REPORT.md) | Reproducible multi-language benchmark report (`fair_suite`, `suite_hard`, `suite_30`, binary sizes) |
| [`examples/README.md`](../examples/README.md) | Categorized runnable examples (`basics`, `ui`, `systems`, `integrations`) |
| [`tests/README.md`](../tests/README.md) | Test suite layout, domain-prefixed naming conventions, and verification commands |
| [`wasm-demo/README.md`](wasm-demo/README.md) | Zero-LLVM WebAssembly 2.0 + SIMD128 + W3C Threads interactive showcase |

## Governance & Internal Records

- **Governance:** [`SECURITY.md`](../SECURITY.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](../CHANGELOG.md) · [`LICENSE`](../LICENSE) · [`AGENTS.md`](../AGENTS.md)
- **Internal Notes & Historical Archive:** [`docs/internal/README.md`](internal/README.md)
