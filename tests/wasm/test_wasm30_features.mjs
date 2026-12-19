// Vyn v1.2.7 — WebAssembly 3.0 End-to-End Verification & Benchmark Suite
// Runs on BOTH Node.js 24 (V8) and Bun 1.4 (JSC)!
// Verifies:
//   1. Wasm 3.0 Relaxed SIMD (`f32x4.relaxed_madd`, `f64x2.relaxed_madd`, `i32x4.relaxed_dot_i8x16_i7x16_add_s`, `i8x16.relaxed_swizzle`)
//   2. Wasm 3.0 Native Tail Calls (`0x12 return_call` 1M depth + `0x13 return_call_indirect` 200K depth)
//   3. Custom `"name"` section (`--emit-names`) + stripping under `-Os`
//   4. W3C Component Model WIT (`--emit-wit`) + Streaming ESM `.mjs` + `.d.ts` bindings (`--emit-js`)
//   5. Self-Hosted Browser Compiler (`vync.wasm` v1.2.7) compiling & running Vyn -> Wasm 3.0 INSIDE WebAssembly!
//   6. Live speed & binary-size comparison: Wasm 3.0 (`-O3 --wasm-3`) vs Wasm 2.0 (`-O2`) vs Scalar (`--simd=scalar`)

import { readFileSync, writeFileSync, rmSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectWasmBinary } from "../../docs/wasm-demo/wasm_xray.js";

const root = process.cwd();
const vync = process.env.VYNC_BIN ? resolve(root, process.env.VYNC_BIN) : resolve(root, "bin/vync.exe");
const outDir = resolve(root, "tests/wasm/_tmp_w3");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

function extractNameSectionText(bytes) {
  let pos = 8;
  const td = new TextDecoder();
  while (pos < bytes.length) {
    const id = bytes[pos++];
    let sz = 0, shift = 0;
    while (pos < bytes.length) {
      const b = bytes[pos++];
      sz |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    if (id === 0) {
      const payload = bytes.subarray(pos, pos + sz);
      if (payload.length >= 5 && payload[0] === 4 && td.decode(payload.subarray(1, 5)) === "name") {
        return td.decode(payload);
      }
    }
    pos += sz;
  }
  return "";
}

try {
  const srcPath = resolve(root, "tests/wasm/05_wasm30_supercharged.vyn");
  const w3Path = resolve(outDir, "w3.wasm");
  const w2Path = resolve(outDir, "w2.wasm");
  const pureW2Path = resolve(outDir, "pure_w2.wasm");
  const scPath = resolve(outDir, "sc.wasm");
  const osPath = resolve(outDir, "os.wasm");
  const osNamesPath = resolve(outDir, "os_names.wasm");

  // 1. Compile in 6 modes: Wasm 3.0, Wasm 2.0 (--no-relaxed-simd), pure Wasm 2.0 (--wasm-2), Scalar, -Os, -Os --emit-names
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-O3", "--wasm-3", "--emit-js", "--emit-wit", "--emit-names", "-o", w3Path], { stdio: "pipe" });
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-O2", "--no-relaxed-simd", "-o", w2Path], { stdio: "pipe" });
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-O2", "--wasm-2", "-o", pureW2Path], { stdio: "pipe" });
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-O2", "--simd=scalar", "-o", scPath], { stdio: "pipe" });
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-Os", "-o", osPath], { stdio: "pipe" });
  execFileSync(vync, ["build", srcPath, "--target", "wasm32-web", "-Os", "--emit-names", "-o", osNamesPath], { stdio: "pipe" });

  // 2. X-Ray binary inspection
  const w3Bytes = new Uint8Array(readFileSync(w3Path));
  const w2Bytes = new Uint8Array(readFileSync(w2Path));
  const pureW2Bytes = new Uint8Array(readFileSync(pureW2Path));
  const scBytes = new Uint8Array(readFileSync(scPath));
  const osBytes = new Uint8Array(readFileSync(osPath));
  const osNamesBytes = new Uint8Array(readFileSync(osNamesPath));

  const w3Mod = await WebAssembly.compile(w3Bytes);
  const w2Mod = await WebAssembly.compile(w2Bytes);
  const pureW2Mod = await WebAssembly.compile(pureW2Bytes);
  const osMod = await WebAssembly.compile(osBytes);
  const osNamesMod = await WebAssembly.compile(osNamesBytes);
  const w3Info = inspectWasmBinary(w3Bytes, w3Mod);
  const w2Info = inspectWasmBinary(w2Bytes, w2Mod);
  const pureW2Info = inspectWasmBinary(pureW2Bytes, pureW2Mod);
  const osInfo = inspectWasmBinary(osBytes, osMod);
  const osNamesInfo = inspectWasmBinary(osNamesBytes, osNamesMod);

  assert(w3Info.valid, "w3.wasm must validate");
  assert(w2Info.valid, "w2.wasm must validate");
  assert(pureW2Info.valid, "pure_w2.wasm must validate");
  assert(w2Info.relaxedSimdTotal === 0, `expected w2.wasm relaxedSimdTotal === 0, got ${w2Info.relaxedSimdTotal}`);
  assert(pureW2Info.relaxedSimdTotal === 0 && pureW2Info.tailCallTotal === 0, `expected --wasm-2 0 relaxed & 0 tail calls, got relaxed=${pureW2Info.relaxedSimdTotal} tail=${pureW2Info.tailCallTotal}`);
  assert(w3Info.relaxedSimdTotal > 0, `expected Relaxed SIMD opcodes > 0, got ${w3Info.relaxedSimdTotal}`);
  assert(w3Info.tailCallTotal >= 3, `expected Tail Call (0x12/0x13) opcodes >= 3, got ${w3Info.tailCallTotal}`);
  assert(w3Info.simdCounts["f32x4.relaxed_madd"] > 0, "missing f32x4.relaxed_madd");
  assert(w3Info.simdCounts["f64x2.relaxed_madd"] > 0, "missing f64x2.relaxed_madd");
  assert(w3Info.simdCounts["i32x4.relaxed_dot_i8x16_i7x16_add_s"] > 0, "missing i32x4.relaxed_dot_i8x16_i7x16_add_s");
  assert(w3Info.simdCounts["i8x16.relaxed_swizzle"] > 0, "missing i8x16.relaxed_swizzle");
  assert(w3Info.sections.some((s) => s.id === 0), "expected Custom 'name' section under --emit-names");
  assert(!osInfo.sections.some((s) => s.id === 0), "Custom 'name' section should be stripped under -Os");
  assert(osNamesInfo.sections.some((s) => s.id === 0), "Explicit --emit-names must be honored even under -Os");

  // Verify Custom `"name"` section payload contains expected module & function names
  const nameTxt = extractNameSectionText(w3Bytes);
  assert(nameTxt.includes("vyn_module"), "Custom 'name' section missing module name");
  assert(nameTxt.includes("wasm3_verify_all") && nameTxt.includes("wasm3_mutual_tco") && nameTxt.includes("wasm3_dot_f32"), "Custom 'name' section missing expected function names");

  // 3. Verify W3C Component Model WIT + TypeScript declarations
  const witPath = resolve(outDir, "w3.wit");
  const dtsPath = resolve(outDir, "w3.d.ts");
  const mjsPath = resolve(outDir, "w3.mjs");
  assert(existsSync(witPath) && existsSync(dtsPath) && existsSync(mjsPath), "missing .wit / .d.ts / .mjs sidecars");
  const witTxt = readFileSync(witPath, "utf8");
  assert(witTxt.includes("package vyn:w3@1.2.7;"), "invalid WIT package header");
  assert(witTxt.includes("wasm3-mutual-tco: func(depth: s64) -> s64;"), "missing WIT mutual-tco signature");
  assert(witTxt.includes("wasm3-greet: func(name: string) -> string;"), "missing WIT string signature");
  assert(witTxt.includes("world w3 {"), "missing WIT world block");

  const dtsTxt = readFileSync(dtsPath, "utf8");
  assert(dtsTxt.includes("detectWasmFeatures"), "missing detectWasmFeatures in .d.ts");
  assert(dtsTxt.includes("writeF64Array"), "missing writeF64Array in .d.ts");
  assert(dtsTxt.includes("| WebAssembly.Module"), "missing WebAssembly.Module in .d.ts instantiate signature");

  // 3b. WIT sanitization edge cases (leading digits, _digit boundaries, leading/trailing _, WIT keywords)
  const witEdgeAx = resolve(outDir, "05_wit_edge.vyn");
  const witEdgeWasm = resolve(outDir, "05_wit_edge.wasm");
  writeFileSync(witEdgeAx, [
    "@export",
    "fn mat_4x4(from: i64, type: i64, error_context: i64) -> i64 { return from + type + error_context }",
    "@export",
    "fn __leading__trailing__(result: i64) -> i64 { return result }",
    "fn main() -> i32 { return 0 }",
  ].join("\n"));
  execFileSync(vync, ["build", witEdgeAx, "--target", "wasm32-web", "--emit-wit", "-o", witEdgeWasm], { stdio: "pipe" });
  const witEdgeTxt = readFileSync(resolve(outDir, "05_wit_edge.wit"), "utf8");
  assert(witEdgeTxt.includes("package vyn:m05-wit-edge@1.2.7;"), `WIT leading-digit sanitize failed: ${witEdgeTxt}`);
  assert(witEdgeTxt.includes("mat4x4: func(%from: s64, %type: s64, %error-context: s64) -> s64;"), `WIT keyword/digit sanitize failed: ${witEdgeTxt}`);
  assert(witEdgeTxt.includes("leading-trailing: func(%result: s64) -> s64;"), `WIT dash collapse/trim failed: ${witEdgeTxt}`);
  assert(witEdgeTxt.includes("world m05-wit-edge {"), `WIT world sanitize failed: ${witEdgeTxt}`);

  // 3c. C1 regression: fn_call1/2/3 in a module with ZERO fn_addr (no Table 0) must validate & preserve side effects!
  const c1Ax = resolve(outDir, "c1_no_table.vyn");
  const c1Wasm = resolve(outDir, "c1_no_table.wasm");
  writeFileSync(c1Ax, [
    "fn bump(p: i64, v: i64) -> i64 { unsafe { ptr_write_i64(p, 0, v + 7) }; return v }",
    "@export",
    "fn call1_no_tbl(fp: i64, p: i64, x: i64) -> i64 { return unsafe { fn_call1(fp, bump(p, x)) } }",
    "@export",
    "fn call2_no_tbl(fp: i64, p: i64, x: i64) -> i64 { return unsafe { fn_call2(fp, bump(p, x), x + 1) } }",
    "@export",
    "fn call3_no_tbl(fp: i64, p: i64, x: i64) -> i64 { r := unsafe { fn_call3(fp, bump(p, x), 1, 2) }; return r }",
    "fn main() -> i32 { return 0 }",
  ].join("\n"));
  execFileSync(vync, ["build", c1Ax, "--target", "wasm32-web", "-O3", "--wasm-3", "-o", c1Wasm], { stdio: "pipe" });
  const c1Bytes = new Uint8Array(readFileSync(c1Wasm));
  assert(WebAssembly.validate(c1Bytes), "C1 regression: fn_call1/2/3 without fn_addr failed WebAssembly.validate!");
  const { instance: c1Inst } = await WebAssembly.instantiate(c1Bytes);
  const c1Slot = c1Inst.exports.vyn_alloc(16) >>> 0;
  assert(c1Inst.exports.call1_no_tbl(0n, BigInt(c1Slot), 42n) === 0n, "C1 call1_no_tbl(0) != 0");
  assert(new DataView(c1Inst.exports.memory.buffer).getBigInt64(c1Slot, true) === 49n, "C1 call1_no_tbl arg side effect lost");
  assert(c1Inst.exports.call2_no_tbl(0n, BigInt(c1Slot), 100n) === 0n, "C1 call2_no_tbl(0) != 0");
  assert(new DataView(c1Inst.exports.memory.buffer).getBigInt64(c1Slot, true) === 107n, "C1 call2_no_tbl arg side effect lost");
  assert(c1Inst.exports.call3_no_tbl(0n, BigInt(c1Slot), 200n) === 0n, "C1 call3_no_tbl(0) != 0");
  assert(new DataView(c1Inst.exports.memory.buffer).getBigInt64(c1Slot, true) === 207n, "C1 call3_no_tbl arg side effect lost");
  let c1Trapped = false;
  try { c1Inst.exports.call1_no_tbl(1n, BigInt(c1Slot), 42n); } catch (e) { c1Trapped = e instanceof WebAssembly.RuntimeError; }
  assert(c1Trapped, "C1 call1_no_tbl(non-zero) must trap with unreachable");

  // 4. Import generated ES module loader & execute ALL Wasm 3.0 AND Wasm 2.0 exports
  const loader = await import(pathToFileURL(mjsPath).href);
  const feats = loader.detectWasmFeatures();
  assert(feats.simd128 && feats.relaxedSimd && feats.tailCall, `runtime missing Wasm 3.0 features: ${JSON.stringify(feats)}`);

  const w3 = await loader.instantiate(w3Bytes);
  assert(w3.wasm3_simd_tier() === 2n, `expected simd_tier=2, got ${w3.wasm3_simd_tier()}`);
  assert(w3.wasm3_has_relaxed() === true, "expected wasm3_has_relaxed=true");
  assert(w3.wasm3_verify_all() === 0n, `wasm3_verify_all failed with rc=${w3.wasm3_verify_all()}`);
  assert(w3.wasm3_greet("vyn") === "wasm3:vyn", "string interop mismatch");
  assert(w3.memoryPages() >= 3, `expected >= 3 pages after growth, got ${w3.memoryPages()}`);

  const w2 = await loader.instantiate(w2Mod);
  assert(w2.wasm3_simd_tier() === 1n, `expected w2 simd_tier=1, got ${w2.wasm3_simd_tier()}`);
  assert(w2.wasm3_has_relaxed() === false, "expected w2 wasm3_has_relaxed=false");
  assert(w2.wasm3_verify_all() === 0n, `w2 wasm3_verify_all failed with rc=${w2.wasm3_verify_all()}`);

  // 4b. C2 regression: wasm_dot_i8_s with N=1,200,000 worst-case (+/-128 * 127) must NOT overflow 32-bit lanes!
  const N_OVF = 1200000;
  const aOvf = new Uint8Array(N_OVF).fill(127);
  const bOvf = new Uint8Array(N_OVF).fill(127);
  const paOvf = w3.writeBytes(aOvf), pbOvf = w3.writeBytes(bOvf);
  const gotPosOvf = w3.wasm3_dot_i8(paOvf, pbOvf, N_OVF, 1);
  assert(gotPosOvf === BigInt(N_OVF) * 127n * 127n, `C2 positive overflow mismatch: got ${gotPosOvf}, want ${BigInt(N_OVF) * 127n * 127n}`);
  new Uint8Array(w3.memory.buffer, Number(paOvf), N_OVF).fill(0x80); // -128 signed i8
  const gotNegOvf = w3.wasm3_dot_i8(paOvf, pbOvf, N_OVF, 1);
  assert(gotNegOvf === BigInt(N_OVF) * -128n * 127n, `C2 negative overflow mismatch: got ${gotNegOvf}, want ${BigInt(N_OVF) * -128n * 127n}`);
  w3.free(Number(paOvf)); w3.free(Number(pbOvf));

  // 5. Micro-benchmark: Relaxed SIMD (`-O3 --wasm-3`) vs Scalar (`--simd=scalar`) on INT8 dot & f64 GEMM
  const scMod = await WebAssembly.compile(scBytes);
  const sc = await loader.instantiate(scMod);
  const N_I8 = 65536;
  const a8 = new Uint8Array(N_I8);
  const b8 = new Uint8Array(N_I8);
  for (let i = 0; i < N_I8; i++) { a8[i] = ((i % 19) - 9) & 0xFF; b8[i] = (i % 13) + 1; }
  const pa_w3 = w3.writeBytes(a8), pb_w3 = w3.writeBytes(b8);
  const pa_sc = sc.writeBytes(a8), pb_sc = sc.writeBytes(b8);

  const r_w3 = w3.wasm3_dot_i8(pa_w3, pb_w3, N_I8, 5);
  const r_sc = sc.wasm3_dot_i8(pa_sc, pb_sc, N_I8, 5);
  assert(r_w3 === r_sc, `INT8 dot parity mismatch: w3=${r_w3} vs sc=${r_sc}`);

  const t0 = performance.now();
  w3.wasm3_dot_i8(pa_w3, pb_w3, N_I8, 400);
  const msW3I8 = performance.now() - t0;
  const t1 = performance.now();
  sc.wasm3_dot_i8(pa_sc, pb_sc, N_I8, 400);
  const msScI8 = performance.now() - t1;
  const speedupI8 = msScI8 / Math.max(msW3I8, 0.01);

  // f64 GEMM 48x48
  const M = 48;
  const matA = new Float64Array(M * M);
  const matB = new Float64Array(M * M);
  for (let i = 0; i < M * M; i++) { matA[i] = (i % 7) * 0.25; matB[i] = ((i % 5) + 1) * 0.5; }
  const gA_w3 = w3.writeF64Array(matA), gB_w3 = w3.writeF64Array(matB), gC_w3 = w3.writeF64Array(new Float64Array(M * M));
  const gA_sc = sc.writeF64Array(matA), gB_sc = sc.writeF64Array(matB), gC_sc = sc.writeF64Array(new Float64Array(M * M));
  const c0_w3 = w3.wasm3_gemm_f64(gA_w3, gB_w3, gC_w3, M, M, M, 2);
  const c0_sc = sc.wasm3_gemm_f64(gA_sc, gB_sc, gC_sc, M, M, M, 2);
  assert(Math.abs(c0_w3 - c0_sc) < 1e-6, `f64 GEMM parity mismatch: w3=${c0_w3} vs sc=${c0_sc}`);

  const t2 = performance.now();
  w3.wasm3_gemm_f64(gA_w3, gB_w3, gC_w3, M, M, M, 100);
  const msW3Gemm = performance.now() - t2;
  const t3 = performance.now();
  sc.wasm3_gemm_f64(gA_sc, gB_sc, gC_sc, M, M, M, 100);
  const msScGemm = performance.now() - t3;
  const speedupGemm = msScGemm / Math.max(msW3Gemm, 0.01);

  // 6. Self-Hosted Browser Compiler (`vync.wasm` v1.2.7) compiling Vyn -> Wasm 3.0 INSIDE WebAssembly!
  const shSrc = resolve(root, "compiler/backend/wasm/selfhost.vyn");
  const vyncWasmPath = resolve(outDir, "vync_selfhost.wasm");
  execFileSync(vync, ["build", shSrc, "--target", "wasm32-web", "-O3", "--wasm-3", "--emit-js", "-o", vyncWasmPath], { stdio: "pipe" });
  const shLoader = await import(pathToFileURL(resolve(outDir, "vync_selfhost.mjs")).href);
  const shVync = await shLoader.instantiate(new Uint8Array(readFileSync(vyncWasmPath)));
  assert(shVync.vync_wasm_version() === 10207n, `expected vync_wasm_version=10207, got ${shVync.vync_wasm_version()}`);

  const innerSrc = [
    "@export",
    "fn sum_sq(n: i64) -> i64 {",
    "  mut s := 0",
    "  mut i := 1",
    "  while i <= n { s += i * i; i += 1 }",
    "  return s",
    "}",
    "fn main() -> i32 { return 0 }",
  ].join("\n");
  const innerWit = shVync.vync_wasm_emit_wit(innerSrc);
  assert(innerWit.includes("sum-sq: func(n: s64) -> s64;"), `selfhost WIT mismatch: ${innerWit}`);
  const innerHex = shVync.vync_wasm_compile_wasm3_hex(innerSrc);
  assert(innerHex.startsWith("0061736d01000000"), `selfhost compile failed: ${innerHex.slice(0, 80)}`);
  const innerBytes = new Uint8Array(innerHex.length >>> 1);
  for (let i = 0; i < innerBytes.length; i++) innerBytes[i] = Number.parseInt(innerHex.slice(i * 2, i * 2 + 2), 16);
  assert(WebAssembly.validate(innerBytes), "inner selfhost Wasm 3.0 binary failed validation");
  const { instance: innerInst } = await WebAssembly.instantiate(innerBytes);
  assert(innerInst.exports.sum_sq(10n) === 385n, `inner selfhost sum_sq(10) != 385, got ${innerInst.exports.sum_sq(10n)}`);

  console.log(
    `[PASS] WebAssembly 3.0 Supercharged (v1.2.7) | relaxed_ops=${w3Info.relaxedSimdTotal} tail_calls=${w3Info.tailCallTotal} | ` +
    `size(w3=${w3Bytes.length}B, w2=${w2Bytes.length}B, -Os=${osBytes.length}B) | ` +
    `INT8-Relaxed ${speedupI8.toFixed(2)}x (${msW3I8.toFixed(1)}ms vs ${msScI8.toFixed(1)}ms) | ` +
    `GEMM-f64 ${speedupGemm.toFixed(2)}x (${msW3Gemm.toFixed(1)}ms vs ${msScGemm.toFixed(1)}ms) | ` +
    `vync.wasm=${readFileSync(vyncWasmPath).length}B -> inner=${innerBytes.length}B`
  );
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
