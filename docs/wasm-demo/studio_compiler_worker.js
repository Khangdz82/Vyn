// Vyn v1.2.7 Self-Hosted In-Browser Compiler Worker (`vync.wasm`)
// Compiles pure Vyn source directly to WebAssembly 3.0, WebAssembly 2.0, W3C WIT & WebGPU WGSL off the main thread.
import { instantiate } from "./dist/vync.mjs";

const WASM_MAGIC_HEX = "0061736d";
const MAX_MEMORY_PAGES = 512; // 32 MiB
const MAX_SRC_BYTES = 1048576; // 1 MiB source cap
const FETCH_TIMEOUT_MS = 30000;

const HEX_NIBBLE = new Int8Array(128).fill(-1);
for (let i = 0; i < 10; i++) HEX_NIBBLE[48 + i] = i;
for (let i = 0; i < 6; i++) {
  HEX_NIBBLE[65 + i] = 10 + i;
  HEX_NIBBLE[97 + i] = 10 + i;
}

let modulePromise = null;
let compilerBytes = 0;

function hexToBytes(hex) {
  if (
    typeof hex !== "string" ||
    hex.length < 16 ||
    (hex.length & 1) !== 0 ||
    !hex.slice(0, 8).toLowerCase().startsWith(WASM_MAGIC_HEX)
  ) {
    return null;
  }
  const n = hex.length >>> 1;
  const out = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 2) {
    const c1 = hex.charCodeAt(j);
    const c2 = hex.charCodeAt(j + 1);
    const hi = c1 < 128 ? HEX_NIBBLE[c1] : -1;
    const lo = c2 < 128 ? HEX_NIBBLE[c2] : -1;
    if ((hi | lo) < 0) return null;
    out[i] = (hi << 4) | lo;
  }
  if (out[0] !== 0x00 || out[1] !== 0x61 || out[2] !== 0x73 || out[3] !== 0x6d) {
    return null;
  }
  return out;
}

async function ensureModule() {
  if (!modulePromise) {
    modulePromise = (async () => {
      const t0 = performance.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      let resp;
      try {
        resp = await fetch(new URL("./dist/vync.wasm", import.meta.url), { signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!resp.ok) {
        throw new Error(`Failed to fetch vync.wasm: HTTP ${resp.status} ${resp.statusText}`);
      }
      const buf = new Uint8Array(await resp.arrayBuffer());
      compilerBytes = buf.length;
      const mod = await WebAssembly.compile(buf);
      return { mod, loadMs: performance.now() - t0 };
    })().catch((err) => {
      modulePromise = null;
      throw err;
    });
  }
  return modulePromise;
}

async function freshInstance(mod) {
  try {
    return await instantiate(mod);
  } catch (err) {
    modulePromise = null;
    throw err;
  }
}

self.onmessage = async (ev) => {
  const { id, action, src, target } = ev.data || {};
  try {
    const { mod, loadMs } = await ensureModule();
    if (action === "init") {
      const api = await freshInstance(mod);
      self.postMessage({
        id,
        ok: true,
        version: Number(api.vync_wasm_version()),
        loadMs,
        compilerBytes,
      });
      return;
    }

    if (action === "compile") {
      if (typeof src !== "string") {
        self.postMessage({ id, ok: false, compileMs: 0, diagnostics: "Expected string source.", wit: "", wgsl: "" });
        return;
      }
      if (src.length > MAX_SRC_BYTES) {
        self.postMessage({ id, ok: false, compileMs: 0, diagnostics: `Source exceeds ${MAX_SRC_BYTES} byte limit.`, wit: "", wgsl: "" });
        return;
      }
      const t0 = performance.now();
      let api = await freshInstance(mod);
      const useWasm3 = target !== "wasm2";
      const hexOrErr = useWasm3
        ? api.vync_wasm_compile_wasm3_hex(src)
        : api.vync_wasm_compile_wasm_hex(src);
      const compileMs = performance.now() - t0;

      const bytes = hexToBytes(hexOrErr);
      if (!bytes) {
        self.postMessage({
          id,
          ok: false,
          compileMs,
          diagnostics: hexOrErr,
          wit: "",
          wgsl: "",
        });
        return;
      }

      if (typeof api.memoryPages === "function" && api.memoryPages() > MAX_MEMORY_PAGES) {
        api = await freshInstance(mod);
      }

      const wit = typeof api.vync_wasm_emit_wit === "function" ? api.vync_wasm_emit_wit(src) : "";
      let wgsl = "";
      if (src.includes("@gpu") && typeof api.vync_wasm_compile_wgsl === "function") {
        if (typeof api.memoryPages === "function" && api.memoryPages() > MAX_MEMORY_PAGES) {
          api = await freshInstance(mod);
        }
        try {
          wgsl = api.vync_wasm_compile_wgsl(src);
        } catch (wgslErr) {
          console.warn("WGSL emission failed:", wgslErr);
          wgsl = "";
        }
      }

      self.postMessage(
        {
          id,
          ok: true,
          target: useWasm3 ? "wasm3" : "wasm2",
          compileMs,
          wasmBytes: bytes,
          wit,
          wgsl,
        },
        [bytes.buffer]
      );
      return;
    }

    self.postMessage({ id, ok: false, diagnostics: `Unknown action: ${action}` });
  } catch (err) {
    if (
      err instanceof WebAssembly.RuntimeError ||
      err instanceof WebAssembly.CompileError ||
      err instanceof WebAssembly.LinkError
    ) {
      modulePromise = null;
    }
    self.postMessage({ id, ok: false, diagnostics: String(err && err.message ? err.message : err) });
  }
};
