// Vyn BT-10a Self-Hosted Browser Compiler Web Worker (`playground/vync_wasm/vync_worker.js`)
// Runs `vync.wasm` off the main thread with zero DOM access, bounded memory/output, and sandboxed inner WASM execution.

const MAX_SRC_BYTES = 65536;
const MAX_STDOUT_BYTES = 262144;
const MAX_RANDOM_BYTES = 65536;
const MAX_IOV_CNT = 1024;
const FETCH_TIMEOUT_MS = 30000;
const WASM_MAGIC_HEX = "0061736d";
const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

class WasiExit {
  constructor(code) {
    this.code = code | 0;
  }
}

const HEX_NIBBLE = new Int8Array(128).fill(-1);
for (let i = 0; i < 10; i++) HEX_NIBBLE[48 + i] = i;
for (let i = 0; i < 6; i++) {
  HEX_NIBBLE[65 + i] = 10 + i;
  HEX_NIBBLE[97 + i] = 10 + i;
}

let modulePromise = null;

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length < 16 || (hex.length & 1) !== 0) {
    throw new Error("Invalid hex payload from vync.wasm");
  }
  if (!hex.slice(0, 8).toLowerCase().startsWith(WASM_MAGIC_HEX)) {
    throw new Error("Invalid WASM magic header in compiler output");
  }
  const n = hex.length >>> 1;
  const out = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 2) {
    const c1 = hex.charCodeAt(j);
    const c2 = hex.charCodeAt(j + 1);
    const hi = c1 < 128 ? HEX_NIBBLE[c1] : -1;
    const lo = c2 < 128 ? HEX_NIBBLE[c2] : -1;
    if ((hi | lo) < 0) {
      throw new Error("Invalid hex payload from vync.wasm");
    }
    out[i] = (hi << 4) | lo;
  }
  if (out[0] !== 0x00 || out[1] !== 0x61 || out[2] !== 0x73 || out[3] !== 0x6d) {
    throw new Error("Corrupted WASM magic header");
  }
  return out;
}

async function ensureModule() {
  if (!modulePromise) {
    modulePromise = (async () => {
      let glue;
      try {
        glue = await import("./vync.mjs");
      } catch (err) {
        throw new Error(`Failed to load ./vync.mjs: ${err && err.message ? err.message : err}`);
      }
      if (typeof glue.instantiate !== "function") {
        throw new Error("./vync.mjs does not export instantiate()");
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      let resp;
      try {
        resp = await fetch(new URL("./vync.wasm", import.meta.url), { signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!resp.ok) {
        throw new Error(`Failed to fetch vync.wasm: HTTP ${resp.status} ${resp.statusText}`);
      }
      const buf = new Uint8Array(await resp.arrayBuffer());
      const mod = await WebAssembly.compile(buf);
      return { mod, instantiate: glue.instantiate };
    })().catch((err) => {
      modulePromise = null;
      throw err;
    });
  }
  return modulePromise;
}

async function createCompilerInstance() {
  const { mod, instantiate } = await ensureModule();
  try {
    return await instantiate(mod);
  } catch (err) {
    modulePromise = null;
    throw err;
  }
}

function resetCompiler() {
  modulePromise = null;
}

async function runCompiledWasm(wasmBytes) {
  let mem = null;
  let stdout = "";
  let stdoutTruncated = false;

  const appendOut = (chunk) => {
    if (stdout.length >= MAX_STDOUT_BYTES) {
      stdoutTruncated = true;
      return;
    }
    const rem = MAX_STDOUT_BYTES - stdout.length;
    if (chunk.length > rem) {
      stdout += chunk.slice(0, rem);
      stdoutTruncated = true;
    } else {
      stdout += chunk;
    }
  };

  const inBounds = (ptr, len) => {
    if (!mem) return false;
    const p = ptr >>> 0;
    const l = len >>> 0;
    return p + l <= mem.buffer.byteLength;
  };

  const appendMemSlice = (ptr, len) => {
    const p = ptr >>> 0;
    const l = len >>> 0;
    const rem = MAX_STDOUT_BYTES - stdout.length;
    if (rem <= 0) {
      stdoutTruncated = true;
      return;
    }
    const take = l > rem ? rem : l;
    if (l > rem) stdoutTruncated = true;
    if (take > 0) {
      appendOut(textDecoder.decode(new Uint8Array(mem.buffer, p, take).slice()));
    }
  };

  const env = {
    vyn_log: (ptr, len) => {
      if (!inBounds(ptr, len)) return;
      appendMemSlice(ptr, len);
    },
    vyn_clock_ns: () => BigInt(Math.round(performance.now() * 1e6)),
    vyn_random_get: (ptr, len) => {
      const l = len >>> 0;
      if (l > MAX_RANDOM_BYTES || !inBounds(ptr, l)) return 28;
      const tmp = new Uint8Array(l);
      crypto.getRandomValues(tmp);
      new Uint8Array(mem.buffer, ptr >>> 0, l).set(tmp);
      return 0;
    },
  };
  const wasi = {
    fd_write: (_fd, iovs, cnt, nwritten) => {
      const c = cnt >>> 0;
      if (!mem || c > MAX_IOV_CNT || !inBounds(iovs, c * 8) || !inBounds(nwritten, 4)) return 8;
      const dv = new DataView(mem.buffer);
      let total = 0;
      for (let i = 0; i < c; i++) {
        const p = dv.getUint32((iovs >>> 0) + i * 8, true);
        const l = dv.getUint32((iovs >>> 0) + i * 8 + 4, true);
        if (!inBounds(p, l)) return 21;
        appendMemSlice(p, l);
        total += l;
      }
      dv.setUint32(nwritten >>> 0, total, true);
      return 0;
    },
    proc_exit: (code) => {
      throw new WasiExit(code);
    },
    clock_time_get: (_id, _prec, out) => {
      if (!inBounds(out, 8)) return 21;
      new DataView(mem.buffer).setBigUint64(out >>> 0, env.vyn_clock_ns(), true);
      return 0;
    },
    random_get: (ptr, len) => env.vyn_random_get(ptr, len),
  };

  const mod = await WebAssembly.compile(wasmBytes);
  const inst = await WebAssembly.instantiate(mod, { env, wasi_snapshot_preview1: wasi });
  mem = inst.exports.memory || null;
  let exitCode = 0;
  try {
    if (typeof inst.exports.main === "function") {
      exitCode = Number(inst.exports.main()) | 0;
    } else if (typeof inst.exports._start === "function") {
      inst.exports._start();
    }
  } catch (e) {
    if (e instanceof WasiExit) {
      exitCode = e.code;
    } else {
      throw e;
    }
  }
  if (stdoutTruncated) stdout += "\n[truncated at 256 KB]";
  return { exitCode, stdout };
}

self.addEventListener("message", async (ev) => {
  if (ev.origin && ev.origin !== self.location.origin) return;
  const req = ev.data || {};
  const id = req.id || 0;
  const action = String(req.action || "");
  const src = typeof req.src === "string" ? req.src : "";

  try {
    const vync = await createCompilerInstance();
    if (action === "init") {
      const ver = Number(vync.vync_wasm_version());
      self.postMessage({ id, ok: true, action, version: ver });
      return;
    }
    const utf8Len = textEncoder.encode(src).byteLength;
    if (utf8Len === 0 || utf8Len > MAX_SRC_BYTES) {
      self.postMessage({ id, ok: false, action, text: "Source UTF-8 length must be 1..65536 bytes." });
      return;
    }

    const t0 = performance.now();
    if (action === "check") {
      const jsonStr = vync.vync_wasm_check_json(src);
      const parsed = JSON.parse(jsonStr);
      const ms = (performance.now() - t0).toFixed(2);
      self.postMessage({ id, ok: Boolean(parsed.ok), action, ms, text: JSON.stringify(parsed, null, 2) });
      return;
    }
    if (action === "wgsl") {
      const wgsl = vync.vync_wasm_compile_wgsl(src);
      const ms = (performance.now() - t0).toFixed(2);
      const ok = !wgsl.startsWith("ERR:") && !wgsl.startsWith("{\"ok\":false");
      self.postMessage({ id, ok, action, ms, text: wgsl });
      return;
    }
    if (action === "metal") {
      const msl = vync.vync_wasm_compile_metal(src);
      const ms = (performance.now() - t0).toFixed(2);
      const ok = !msl.startsWith("ERR:") && !msl.startsWith("{\"ok\":false");
      self.postMessage({ id, ok, action, ms, text: msl });
      return;
    }
    if (action === "wit") {
      if (typeof vync.vync_wasm_emit_wit !== "function") {
        self.postMessage({ id, ok: false, action, ms: "0.00", text: "vync_wasm_emit_wit is not exported by this vync.wasm build." });
        return;
      }
      const wit = vync.vync_wasm_emit_wit(src);
      const ms = (performance.now() - t0).toFixed(2);
      const ok = wit.includes("package vyn:");
      self.postMessage({ id, ok, action, ms, text: wit });
      return;
    }
    if (action === "run" || action === "run3") {
      const useWasm3 = action === "run3" && typeof vync.vync_wasm_compile_wasm3_hex === "function";
      const hex = useWasm3 ? vync.vync_wasm_compile_wasm3_hex(src) : vync.vync_wasm_compile_wasm_hex(src);
      const compileMs = (performance.now() - t0).toFixed(2);
      if (hex.startsWith("{\"ok\":false") || hex.startsWith("ERR:")) {
        self.postMessage({ id, ok: false, action, ms: compileMs, text: hex });
        return;
      }
      const bytes = hexToBytes(hex);
      const t1 = performance.now();
      let exec;
      try {
        exec = await runCompiledWasm(bytes);
      } catch (userErr) {
        const runMs = (performance.now() - t1).toFixed(2);
        const detail = String(userErr && userErr.message ? userErr.message : userErr);
        self.postMessage({
          id,
          ok: false,
          action,
          ms: compileMs,
          text: `[vync.wasm v1.2.7] Compiled ${bytes.length} bytes in ${compileMs} ms\n[sandbox]         Trapped after ${runMs} ms: ${detail}`,
        });
        return;
      }
      const runMs = (performance.now() - t1).toFixed(2);
      const summary = [
        `[vync.wasm v1.2.7] Compiled ${bytes.length} bytes of ${useWasm3 ? "WebAssembly 3.0 (-O3 Relaxed SIMD + Tail Calls)" : "WebAssembly 2.0 (-O2 SIMD128)"} in ${compileMs} ms`,
        `[sandbox]         Executed main() -> exit=${exec.exitCode} in ${runMs} ms`,
        "--- stdout ---",
        exec.stdout || "(no output)",
      ].join("\n");
      self.postMessage({ id, ok: exec.exitCode === 0, action, ms: compileMs, text: summary });
      return;
    }
    self.postMessage({ id, ok: false, action, text: `Unknown action: ${action}` });
  } catch (err) {
    // Discard cached WASM module/init promise after runtime, link, or compile failures
    if (
      err instanceof WebAssembly.RuntimeError ||
      err instanceof WebAssembly.CompileError ||
      err instanceof WebAssembly.LinkError
    ) {
      resetCompiler();
    }
    self.postMessage({ id, ok: false, action, text: String(err && err.message ? err.message : err) });
  }
});
