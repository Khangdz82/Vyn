# Vyn Omni-Debugger Guide (`vync debug` & `vync dap`, v1.2.6)

Zero-config, 100% Pure-Vyn native debugger combining live OS process control (Win64 Debug API + Linux `ptrace`), real CPU `DR0..DR3` hardware watchpoints, Omniscient Time-Travel (`sb`/`sf`/`rn`/`rc`), Whyline interrogative causality (`why` / `why-not`), Pernosco variable history, Replay.io retroactive logpoints, automated trace diff, Tracy-style flamegraphs, XSS-safe interactive HTML Time-Travel Notebooks, Debug Adapter Protocol (`vync dap`), and AI-native MCP tools (`vyn_debug_*`).

---

## 1. Quick Start (Zero Configuration)

```bash
# 1. Debug any .vyn source file directly (auto-compiles with `-g -O0` and cleans up temp files on exit)
vync debug app.vyn

# 2. Record an omniscient execution trace, run Whyline, and export an interactive HTML Time-Travel Notebook
vync debug app.vyn --record 128 --save bug.vyntrace --export-html bug.html

# 3. Scripted / CI / AI-agent batch debugging
vync debug app.vyn --batch "b 17 if i == 2; we total * 2 + i; c; hist total; why total; q"

# 4. Replay a saved trace offline (zero re-execution)
vync debug --replay bug.vyntrace --symbols app.exe.vyndbg.json

# 5. Find exact first divergence step between a passing and failing run
vync debug diff good.vyntrace bad.vyntrace --symbols app.exe.vyndbg.json

# 6. Inspect compile-time `-g` symbols (`.vyndbg.json`, DWARF 5, CodeView `.pdb`)
vync build app.vyn -g -O0 -o app.exe
vync debug inspect app.exe

# 7. Attach to a live running process
vync debug --attach <PID> --symbols app.exe.vyndbg.json
```

---

## 2. Interactive TUI Dashboard & Command Matrix

When stopped, the dashboard displays Source (with WhiteBox inline variable inlays and exact `*` breakpoint gutters), scope-aware Locals with delta-change markers (`[was ...]`), Persistent Watch Expressions (`[Watches]`), full Call Stack (preserved across `up`/`down`), Registers (with `*` changed markers), and live x86-64 Disassembly (GPR + SSE2 + AVX2/FMA3).

| Category | Commands |
|---|---|
| **Execution** | `c`/`cont`, `n`/`next` (fast line-range step), `s`/`step`, `fin`/`finish`, `si`/`stepi`, `until <line>` |
| **Breakpoints & Logpoints** | `b <fn\|line\|file:line\|*addr> [if <cond>] [hit <N>]`, `log <loc> "<tmpl>"`, `bl`, `enable`/`disable <id>`, `d <id>` |
| **Hardware Watchpoints (`DR0..DR3`)** | `w <var\|*addr>` (write), `rw <var\|*addr>` (read/write), `wd <0..3>` |
| **Persistent Watch Expressions** | `we <expr>`, `wl`, `wd-expr <idx>` |
| **Time-Travel** | `sb`/`step-back`, `sf`/`step-fwd`, `rn`/`reverse-next`, `rc [line]`, `goto <step\|bookmark>`, `bookmark <name>` |
| **Omniscient Forensics** | `why <var>`, `why-not <line>`, `hist <var>`, `retro <line> "<tmpl>"`, `flame`, `timeline`, `fault`/`explain` |
| **Inspect & Live Mutate** | `p <expr>` (`&var`, `*ptr`, `&&`/`||`), `set <var\|$reg> = <expr>`, `locals`, `regs` (decoded EFLAGS), `bt [full]`, `up`/`down`/`frame <N>`, `dis [N]`, `x`/`mem`/`memdiff <addr> [N]`, `find <i64> <addr> [N]`, `tele <expr>`, `heap`, `threads` |
| **Info, Telemetry & UI** | `info <bp\|wp\|regs\|locals\|fns\|files\|threads\|stats>`, `stats`/`perf`, `color <on\|off>` (respects `NO_COLOR`/`--no-color`), `save <file.vyntrace>`, `export-html <file.html>`, `layout <src\|locals\|stack\|regs\|disasm\|compact\|all>`, `help`, `q` |

### Highlights
- **RADDBG / LLDB-Class Performance & Low-RAM Engine:** True `O(log N)` binary-search PC/line resolvers, `O(1)` FNV-1a symbol & string deduplication tables, `O(K_fn)` per-function local-variable intrusive lists (eliminating `O(N^2)` shadowing scans), 4×4KB user-space memory page cache (90%+ read hit rate, Linux `process_vm_readv` + Win64 cached FFI/slab), 16-step keyframe+delta register compression, zero-re-read in-memory source file line cache, and fast straight-line range-stepping.
- **Whyline (`why <var>` & `why-not <line>`):** Walks the recorded dataflow chain backward across statements and calls to prove *why* a variable holds its value, or locates the enclosing branch/loop guard with live variable values proving *why* a line did not execute.
- **Auto Crash & Safety-Trap Forensics:** On hardware exceptions (`0xC0000005` AV, `0xC0000094` Div0, `0xC000001D` UD2) or Vyn runtime safety traps (`h_sec_trap`, exit code `101`), the debugger automatically rewinds to the last user statement and runs Whyline on the trapping variables.
- **Smart Visualizers & Security Redaction:** Renders `f64`, `dec`, `bool`, `str`, `ByteBuf`, `IntBuf` sparklines, and recursive `struct` trees. Variables annotated `@secret` are unconditionally masked as `[REDACTED @secret]` in the TUI, Time-Travel traces, retro-logpoints, HTML notebooks, DAP, and MCP.
- **Tamper-Proof `.vyntrace` & XSS-Safe HTML Notebooks:** `.vyntrace` v2 files include an FNV-64 integrity checksum and deduplicated string pools; exported HTML notebooks are single-file, zero-CDN, and use `textContent` / DOM builders only (zero `.innerHTML`).
- **Accessible & International TUI Clarity:** Semantic ANSI styling with automatic `NO_COLOR` / `TERM=dumb` / `--no-color` compliance, colorblind-safe ASCII markers (`*`, `=>`, `[was ...]`), aligned line gutters, stop-reason status bar, decoded x86-64 EFLAGS (`[CF PF ZF SF OF]`), and structured expression error diagnostics.

---

## 3. VS Code / Zed / Neovim Debugging (DAP 1.68+)

`vync dap` implements Content-Length framed JSON-RPC **Debug Adapter Protocol 1.68+** with cached zero-alloc stdio framing, `supportsStepBack`, `supportsReverseContinue`, `supportsDataBreakpoints`, `supportsConditionalBreakpoints`, `supportsHitConditionalBreakpoints`, `supportsLogPoints`, `supportsFunctionBreakpoints`, `supportsDisassembleRequest` (with `instructionBytes`, `symbol`, and source `location`), `supportsReadMemoryRequest` / `supportsWriteMemoryRequest` (RFC 4648 Base64), `supportsSetVariable`, `supportsExceptionInfoRequest` (`exceptionBreakpointFilters`: `all`, `uncaught`, `safetyTrap`), `supportsCompletionsRequest`, `supportsModulesRequest`, `supportsSteppingGranularity` (`instruction`/`line`/`statement`), expandable `struct`/`IntBuf`/`ByteBuf` trees, `memoryReference`, `instructionPointerReference`, `hitBreakpointIds`, and spec-compliant multi-breakpoint clear-and-replace.

Example `.vscode/launch.json` (supported natively by [`editors/vscode-vyn`](../../editors/vscode-vyn/package.json)):

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Vyn Omni-Debugger: Debug Active File",
      "type": "vyn",
      "request": "launch",
      "program": "${file}",
      "stopOnEntry": true
    }
  ]
}
```

In the VS Code Debug Console, prefix any Omni-Debugger command with `/` (for example `/why total`, `/why-not 21`, `/hist total`, `/flame`, `/retro 17 "t={total}"`).

---

## 4. AI-Native MCP Debugger Tools

`vync mcp` exposes four debugger tools to AI coding agents over JSON-RPC stdio:
- `vyn_debug_run` — Compile `-g -O0`, launch, optionally record steps, run scripted batch commands, and return live output + automatic crash/trap forensics.
- `vyn_debug_why` — Record execution and run automated Whyline (`var_name` or `why_not_line`) + Pernosco variable history.
- `vyn_debug_inspect` — Inspect `.vyndbg.json` symbol, statement, local, and struct metadata.
- `vyn_debug_diff` — Pinpoint the exact first control-flow or variable divergence between two `.vyntrace` files.

---

## 5. Portable Runtime Library (`std::omni_debug`)

For embedded flight-recording and Andreas Zeller Delta-Debugging (`ddmin`) on any target (Windows, Linux, macOS, WASM32) with zero OS dependencies, import [`std/omni_debug.vyn`](../../std/omni_debug.vyn):

```vyn
use std::omni_debug

fn example() {
    rec := odbg_rec_new(256)
    s0 := odbg_rec_step(rec, 0, 10, 1, 0)
    odbg_rec_var(rec, s0, "total", 100)
    s1 := odbg_rec_step(rec, 0, 11, 1, 0)
    odbg_rec_var(rec, s1, "total", 142)
    assert(odbg_rec_last_write_step(rec, 1, "total") == 1)
    odbg_rec_free(move rec)
}
```

---

## 6. Architecture

| Component | Path | Role |
|---|---|---|
| Compile-time collector | [`compiler/debug/dbg_emit.vyn`](../../compiler/debug/dbg_emit.vyn) | Zero-overhead `-g` statement/local/struct collection, `mc_relax` PC relocation, `.vyndbg.json` v2 |
| DWARF 5 & PDB emitter | [`compiler/linker/debug_info.vyn`](../../compiler/linker/debug_info.vyn) | Multi-file DWARF 5 (`DW_TAG_base_type` + `DW_AT_type` + `DW_AT_language` + `DW_LNS_set_prologue_end` + special opcodes) + O(log N) MSF 7.00 PDB (`VYNS`/`VYNL`) |
| Standalone engine | [`tools/vyndbg.vyn`](../../tools/vyndbg.vyn) | Standalone ~206 KB binary transparently auto-built & dispatched by `vync debug`/`dap`/`mcp` |
| Engine modules | `compiler/debug/` | `dbg_io.vyn`, `dbg_sym.vyn`, `x86_disasm.vyn`, `expr_eval.vyn`, `os_native.vyn`, `omni_trace.vyn`, `tui_cli.vyn`, `dap_mcp.vyn` |
| Portable stdlib | [`std/omni_debug.vyn`](../../std/omni_debug.vyn) | Zero-OS-dep flight recorder, divergence finder, and `ddmin` input minimizer |
