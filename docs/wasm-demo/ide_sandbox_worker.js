// Same-origin WebAssembly execution sandbox worker for Vyn WebAssembly 3.0 Studio (strict worker-src 'self').
// Runs user-compiled headless programs and live procedural shaders off the UI main thread.

const MAX_STDOUT_BYTES = 131072;
const RANDOM_CHUNK_BYTES = 65536;
const MAX_IOV_CNT = 1024;
const td = new TextDecoder();

class WasiExit {
  constructor(code) {
    this.code = code | 0;
  }
}

function inBounds(mem, ptr, len) {
  if (!mem || !mem.buffer) return false;
  const p = ptr >>> 0;
  const l = len >>> 0;
  return p + l <= mem.buffer.byteLength;
}

function fillRandomChunked(mem, ptr, len) {
  const p = ptr >>> 0;
  const l = len >>> 0;
  if (!inBounds(mem, p, l)) return 28;
  let off = 0;
  while (off < l) {
    const step = Math.min(RANDOM_CHUNK_BYTES, l - off);
    const tmp = new Uint8Array(step);
    crypto.getRandomValues(tmp);
    new Uint8Array(mem.buffer, p + off, step).set(tmp);
    off += step;
  }
  return 0;
}

function createWasiEnv(getMem, onChunk) {
  return {
    env: {
      vyn_log: (ptr, len) => {
        const mem = getMem();
        if (!inBounds(mem, ptr, len)) return;
        onChunk(mem, ptr, len);
      },
      vyn_clock_ns: () => BigInt(Math.round(performance.now() * 1e6)),
      vyn_random_get: (ptr, len) => fillRandomChunked(getMem(), ptr, len),
    },
    wasi_snapshot_preview1: {
      fd_write: (_fd, iovs, cnt, nwritten) => {
        const mem = getMem();
        const c = cnt >>> 0;
        if (!mem || c > MAX_IOV_CNT || !inBounds(mem, iovs, c * 8) || !inBounds(mem, nwritten, 4)) return 8;
        const dv = new DataView(mem.buffer);
        let total = 0;
        for (let i = 0; i < c; i++) {
          const p = dv.getUint32((iovs >>> 0) + i * 8, true);
          const l = dv.getUint32((iovs >>> 0) + i * 8 + 4, true);
          if (!inBounds(mem, p, l)) return 21;
          onChunk(mem, p, l);
          total += l;
        }
        dv.setUint32(nwritten >>> 0, total, true);
        return 0;
      },
      proc_exit: (code) => {
        throw new WasiExit(code);
      },
      clock_time_get: (_id, _p, out) => {
        const mem = getMem();
        if (!inBounds(mem, out, 8)) return 21;
        new DataView(mem.buffer).setBigUint64(out >>> 0, BigInt(Math.round(performance.now() * 1e6)), true);
        return 0;
      },
      random_get: (ptr, len) => fillRandomChunked(getMem(), ptr, len),
    },
  };
}

let shaderState = null;

self.onmessage = async (ev) => {
  const msg = ev.data || {};
  const mode = msg.mode || "run";

  try {
    if (mode === "shader_init") {
      shaderState = null;
      const w = msg.w | 0;
      const h = msg.h | 0;
      const fbBytes = w * h * 4;
      let instRef = null;
      const imports = createWasiEnv(
        () => (instRef && instRef.exports ? instRef.exports.memory : null),
        () => {}
      );
      const mod = await WebAssembly.compile(msg.wasmBytes);
      instRef = await WebAssembly.instantiate(mod, imports);
      const ex = instRef.exports;
      if (typeof ex.render_shader !== "function" || typeof ex.vyn_alloc !== "function") {
        throw new Error("Module does not export render_shader and vyn_alloc");
      }
      const fbPtr = Number(ex.vyn_alloc(fbBytes)) >>> 0;
      if (!fbPtr || !ex.memory || !inBounds(ex.memory, fbPtr, fbBytes)) {
        throw new RangeError(`Shader framebuffer allocation failed or out of bounds (ptr=${fbPtr})`);
      }
      shaderState = { inst: instRef, fbPtr, w, h, fbBytes };
      self.postMessage({ ok: true, mode: "shader_init" });
      return;
    }

    if (mode === "shader_frame") {
      if (!shaderState) {
        self.postMessage({ ok: false, mode: "shader_frame", error: "Shader not initialized" });
        return;
      }
      const { inst, fbPtr, w, h, fbBytes } = shaderState;
      const mem = inst.exports.memory;
      if (!mem || !inBounds(mem, fbPtr, fbBytes)) {
        throw new RangeError(`Shader framebuffer out of bounds (ptr=${fbPtr}, bytes=${fbBytes})`);
      }
      const t0 = performance.now();
      try {
        inst.exports.render_shader(BigInt(fbPtr), BigInt(w), BigInt(h), Number(msg.tSec || 0));
      } catch (e) {
        if (e instanceof WasiExit) {
          throw new Error(`Shader called proc_exit(${e.code})`);
        }
        throw e;
      }
      const dt = performance.now() - t0;
      if (!inBounds(mem, fbPtr, fbBytes)) {
        throw new RangeError(`Shader framebuffer out of bounds after render (ptr=${fbPtr}, bytes=${fbBytes})`);
      }
      const pixels = new Uint8ClampedArray(mem.buffer, fbPtr, fbBytes).slice();
      self.postMessage({ ok: true, mode: "shader_frame", dt, pixels }, [pixels.buffer]);
      return;
    }

    // Default headless `run` mode
    const wasmBytes = msg.wasmBytes;
    const logs = [];
    let stdoutBytes = 0;
    let stdoutTruncated = false;
    let mem = null;

    const appendLog = (chunk) => {
      if (stdoutBytes >= MAX_STDOUT_BYTES) {
        stdoutTruncated = true;
        return;
      }
      const rem = MAX_STDOUT_BYTES - stdoutBytes;
      if (chunk.length > rem) {
        logs.push(chunk.slice(0, rem));
        stdoutBytes = MAX_STDOUT_BYTES;
        stdoutTruncated = true;
      } else {
        logs.push(chunk);
        stdoutBytes += chunk.length;
      }
    };

    const appendMemSlice = (m, ptr, len) => {
      const p = ptr >>> 0;
      const l = len >>> 0;
      const rem = MAX_STDOUT_BYTES - stdoutBytes;
      if (rem <= 0) {
        stdoutTruncated = true;
        return;
      }
      const take = l > rem ? rem : l;
      if (l > rem) stdoutTruncated = true;
      if (take > 0) {
        appendLog(td.decode(new Uint8Array(m.buffer, p, take).slice()));
      }
    };

    const imports = createWasiEnv(() => mem, appendMemSlice);
    const mod = await WebAssembly.compile(wasmBytes);
    const inst = await WebAssembly.instantiate(mod, imports);
    mem = inst.exports.memory || null;
    const rt0 = performance.now();
    let rc = 0;
    try {
      if (typeof inst.exports.main === "function") {
        rc = Number(inst.exports.main()) | 0;
      } else if (typeof inst.exports._start === "function") {
        inst.exports._start();
      }
    } catch (e) {
      if (e instanceof WasiExit) {
        rc = e.code;
      } else {
        throw e;
      }
    }
    const runMs = performance.now() - rt0;
    let outText = logs.join("");
    if (stdoutTruncated) outText += "\n[stdout truncated at 128 KB]";
    self.postMessage({ ok: true, mode: "run", rc, runMs, outText });
  } catch (err) {
    self.postMessage({ ok: false, mode, error: String(err && err.message ? err.message : err) });
  }
};
