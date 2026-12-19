// Vyn v1.2.7 — Ultra-Fast Parallel WebAssembly Full Verification Runner
// Runs all dedicated `tests/wasm/*` suites (WASI, `@test`, Web `--emit-js`, SIMD128 benchmarks,
// W3C Threads / SharedArrayBuffer 4-worker concurrency) + all 75 portable `tests/pass/*.vyn` in parallel!
import { readdirSync, readFileSync, rmSync, mkdirSync, existsSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve, basename } from "node:path";
import { cpus } from "node:os";

const root = process.cwd();
const vync = process.env.VYNC_BIN ? resolve(root, process.env.VYNC_BIN) : resolve(root, "bin/vync.exe");
const tmpDir = resolve(root, "tests/wasm/_tmp_runner");
const maxWorkers = Math.max(4, Math.min(cpus().length, 12));

// Known native-host-only tests requiring OS DLLs (sqlite3/msvcrt/Direct2D/DirectWrite/DXGI/SharedMem), Win32 COM/IOCP/GUI,
// Linux direct syscall6, OS thread_spawn/GoSched, `@extern_callback` JIT, or x86-64 `@repr(std430)` CPU-GPU stack ABI
const NATIVE_ONLY = new Set([
  "systems_multicore_par_iocp.vyn",
  "async_proactor_structured.vyn",
  "ffi_cimport_dll.vyn",
  "com_interface_mock_perceus.vyn",
  "com_windows_dwrite_dxgi.vyn",
  "tooling_lsp_repl.vyn",
  "sec_audit_fixes.vyn",
  "sec_linux_syscall_sandbox.vyn",
  "sec_polyglot_hostile_audit.vyn",
  "ui_web_fidelity_and_sec.vyn",
  "ui_ux_vn_scroll_caret_responsive_audit.vyn",
  "sec_hostile_zero_trust.vyn",
  "stdlib_python_ai_harness_hostile.vyn",
  "sec_test_library_suite.vyn",
  "borrow_v4_verify_diag_suite.vyn",
  "stdlib_ds_math_auth_db_ir.vyn",
  "stdlib_polyglot_suite.vyn",
  "std_perf_sec_opt_round4.vyn",
  "std_perf_sec_opt_round5_sec.vyn",
  "async_threading_socket_requests_hostile.vyn",
  "frame_pure_blake2b_vram_cache.vyn",
  "frame_pure_hostile_stress.vyn",
  "ffi_extern_callback_abi_audio.vyn",
  "ui_fonts_3d_tex_aot_suite.vyn",
  "sec_hardening_hostile_round4.vyn",
  "ui_perf_fidelity_deep_sec_audit.vyn",
  "jit_in_process_hot_reload.vyn",
  "jit_merkle_incr_hotswap.vyn",
  "gpu_std430_layout_parity.vyn",
  "gpu_unified_simd_math_f32_sroa.vyn",
  "arena_codegen_taskgroup_compiled_suite.vyn",
  "mcp_schema_and_test_suite.vyn",
  "py_wave3_orm_soup_rich_aws_suite.vyn",
  "sec_audit_vibe_deep.vyn",
  "app_concurrent_broker_pipeline_stress.vyn",
  "app_fintech_ledger_acid_stress.vyn",
  "mem_deep_allocator_redzone_leak_stress.vyn",
  "app_api_gateway_waf_stress.vyn",
  "app_kv_storage_wal_crash_stress.vyn",
  "app_numeric_ml_data_pipeline_stress.vyn",
  "perceus_memory_leak_stress.vyn",
  "stdlib_db_auth_negotiation.vyn",
  "stdlib_subprocess_relpath_spawn.vyn",
  "rust_miri_v2_tree_borrows_and_atomics_gate.vyn",
  "sec_apex_secret_sandbox_cap.vyn",
  "stdlib_fullstack_net_tls_db_grpc.vyn",
  "opt_rattle_trmc_accum.vyn",
  "sec_postgres_protocol_audit_regression.vyn",
  "ui_gpui_clipboard_input_wrap_suite.vyn",
  "ui_gpui_kit_standardized_suite.vyn",
  "ui_gpui_wave2_polish_correctness_suite.vyn",
]);

function execAsync(cmd, args, timeoutMs = 30000) {
  return new Promise((res) => {
    const t0 = performance.now();
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "", killed = false;
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    const timer = setTimeout(() => { killed = true; p.kill("SIGKILL"); }, timeoutMs);
    p.on("close", (code) => {
      clearTimeout(timer);
      res({ code: killed ? -1 : (code ?? 1), out, err, ms: performance.now() - t0, timeout: killed });
    });
  });
}

async function runPool(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const idx = next++;
        results[idx] = await workerFn(items[idx], idx);
      }
    })
  );
  return results;
}

const tWall0 = performance.now();
mkdirSync(tmpDir, { recursive: true });

try {
  // Phase 1: Dedicated WASM feature suites (run in parallel!)
  const webSimdWasm = resolve(tmpDir, "web_simd.wasm");
  const webSimdMjs = resolve(tmpDir, "web_simd.mjs");
  const webSimdDts = resolve(tmpDir, "web_simd.d.ts");
  const webScalarWasm = resolve(tmpDir, "web_scalar.wasm");
  const webOsWasm = resolve(tmpDir, "web_os.wasm");

  const dedicatedTasks = [
    { name: "01_wasm32_dynamic_growth (vync run)", run: () => execAsync(vync, ["run", "--target", "wasm32", "tests/wasm/01_wasm32_dynamic_growth.vyn"], 30000) },
    { name: "02_wasm32_v2_full_suite (vync run)", run: () => execAsync(vync, ["run", "--target", "wasm32", "tests/wasm/02_wasm32_v2_full_suite.vyn"], 30000) },
    { name: "02_wasm32_v2_full_suite (vync test)", run: () => execAsync(vync, ["test", "--target", "wasm32", "tests/wasm/02_wasm32_v2_full_suite.vyn"], 30000) },
    {
      name: "03_wasm32_web_lib + SIMD128 bench",
      run: async () => {
        const t0 = performance.now();
        const [b1, b2, b3] = await Promise.all([
          execAsync(vync, ["build", "--target", "wasm32-web", "--emit-js", "tests/wasm/03_wasm32_web_lib.vyn", "-o", webSimdWasm], 30000),
          execAsync(vync, ["build", "--target", "wasm32-web", "--simd=scalar", "tests/wasm/03_wasm32_web_lib.vyn", "-o", webScalarWasm], 30000),
          execAsync(vync, ["build", "--target", "wasm32-web", "-Os", "tests/wasm/03_wasm32_web_lib.vyn", "-o", webOsWasm], 30000),
        ]);
        if (b1.code !== 0 || b2.code !== 0 || b3.code !== 0) {
          return { code: 1, out: b1.out + b2.out + b3.out, err: b1.err + b2.err + b3.err, ms: performance.now() - t0 };
        }
        const osSz = statSync(webOsWasm).size;
        const simdSz = statSync(webSimdWasm).size;
        const r = await execAsync(process.execPath, ["--no-warnings", "tests/wasm/test_web_bindings.mjs", webSimdWasm, webSimdMjs, webSimdDts, webScalarWasm], 45000);
        return { code: r.code, out: `${r.out.trim()}\n[SIZE] web_lib -O2=${simdSz}B -Os=${osSz}B`, err: r.err, ms: performance.now() - t0 };
      },
    },
    { name: "04_wasm32_threads + SharedArrayBuffer", run: () => execAsync(process.execPath, ["--no-warnings", "tests/wasm/test_wasm_threads.mjs"], 45000) },
    { name: "05_wasm30_supercharged (Wasm 3.0 + WIT + vync.wasm)", run: () => execAsync(process.execPath, ["--no-warnings", "tests/wasm/test_wasm30_features.mjs"], 60000) },
  ];

  // Phase 2: All portable tests/pass/*.vyn (build + WebAssembly.validate + WASI execute!)
  const passFiles = readdirSync(resolve(root, "tests/pass"))
    .filter((f) => f.endsWith(".vyn") && !f.startsWith("_") && !NATIVE_ONLY.has(f))
    .sort();

  const [dedRes, passRes] = await Promise.all([
    runPool(dedicatedTasks, dedicatedTasks.length, async (t) => {
      const r = await t.run();
      return { name: t.name, ok: r.code === 0, ms: r.ms, out: r.out.trim(), err: r.err.trim() };
    }),
    runPool(passFiles, maxWorkers, async (fn) => {
      const src = resolve(root, "tests/pass", fn);
      const outWasm = resolve(tmpDir, `${fn}.wasm`);
      const b = await execAsync(vync, ["build", "--target", "wasm32", src, "-o", outWasm], 30000);
      if (b.code !== 0) return { name: fn, ok: false, phase: "BUILD", ms: b.ms, size: 0, msg: b.out.slice(0, 140) };
      const bytes = readFileSync(outWasm);
      if (!WebAssembly.validate(bytes)) return { name: fn, ok: false, phase: "VALIDATE", ms: b.ms, size: bytes.length, msg: "WebAssembly.validate=false" };
      const r = await execAsync(process.execPath, ["--no-warnings", resolve(root, "tests/wasm/wasi_run.mjs"), outWasm], 45000);
      return {
        name: fn,
        ok: r.code === 0,
        phase: r.timeout ? "TIMEOUT" : "RUN",
        ms: b.ms + r.ms,
        size: bytes.length,
        msg: r.code === 0 ? "" : (r.out + "\n" + r.err).trim().slice(-180),
      };
    }),
  ]);

  const wallMs = performance.now() - tWall0;
  let failed = 0;

  console.log("=== Dedicated WebAssembly Feature Suites ===");
  for (const r of dedRes) {
    const tag = r.ok ? "PASS" : "FAIL";
    if (!r.ok) failed++;
    const lastLine = r.out.split(/\r?\n/).filter(Boolean).pop() || "";
    console.log(`  [${tag}] ${r.name.padEnd(38)} ${r.ms.toFixed(0).padStart(5)}ms | ${lastLine.slice(0, 90)}`);
    if (!r.ok) console.log(`         ERR: ${r.err.slice(0, 240)}`);
  }

  const passOk = passRes.filter((r) => r.ok).length;
  const totalBytes = passRes.reduce((s, r) => s + r.size, 0);
  const avgKb = passRes.length ? (totalBytes / passRes.length / 1024).toFixed(1) : "0";
  console.log(`\n=== Portable Standard Suites (tests/pass/*.vyn -> wasm32) ===`);
  console.log(`  Passed: ${passOk}/${passRes.length} (skipped ${NATIVE_ONLY.size} native-DLL/socket/subprocess tests) | avg size: ${avgKb} KB | workers: ${maxWorkers}`);
  for (const r of passRes) {
    if (!r.ok) {
      failed++;
      console.log(`  [FAIL/${r.phase}] ${r.name} (${r.size}B, ${r.ms.toFixed(0)}ms): ${r.msg}`);
    }
  }

  const totalTests = dedRes.length + passRes.length;
  const totalPassed = totalTests - failed;
  console.log(`\n[WASM GATE ${failed === 0 ? "PASS" : "FAIL"}] ${totalPassed}/${totalTests} suites passed in ${(wallMs / 1000).toFixed(2)}s!`);
  if (failed > 0) process.exitCode = 1;
} finally {
  if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
  const wasmTmp = resolve(root, ".vyn_wasm_tmp");
  if (existsSync(wasmTmp)) rmSync(wasmTmp, { recursive: true, force: true });
}
