// Dedicated Web Worker for executing compiled headless Vyn WASM off the UI main thread.
// Enforces bounded stdout, WASI memory bounds checking, and WASI proc_exit no-return semantics.

const MAX_STDOUT = 262144;
const MAX_IOVS = 1024;
const dec = new TextDecoder();

class WasiExit {
  constructor(code) {
    this.code = code | 0;
  }
}

self.onmessage = async (ev) => {
  try {
    const bytes = ev.data && ev.data.bytes;
    const logs = [];
    let outBytes = 0;
    let outTruncated = false;
    let wasmMem = null;

    const inBounds = (ptr, len) => {
      if (!wasmMem) return false;
      const p = ptr >>> 0;
      const l = len >>> 0;
      return p + l <= wasmMem.buffer.byteLength;
    };

    const wasiImports = {
      wasi_snapshot_preview1: {
        fd_write(fd, iovsPtr, iovsLen, nwrittenPtr) {
          const c = iovsLen >>> 0;
          if (!wasmMem || c > MAX_IOVS || !inBounds(iovsPtr, c * 8) || !inBounds(nwrittenPtr, 4)) return 8;
          const dv = new DataView(wasmMem.buffer);
          const u8 = new Uint8Array(wasmMem.buffer);
          let total = 0;
          for (let i = 0; i < c; i++) {
            const p = dv.getUint32((iovsPtr >>> 0) + i * 8, true);
            const l = dv.getUint32((iovsPtr >>> 0) + i * 8 + 4, true);
            if (!inBounds(p, l)) return 21;
            if (fd === 1 || fd === 2) {
              const rem = MAX_STDOUT - outBytes;
              if (rem <= 0) {
                outTruncated = true;
              } else {
                const take = l > rem ? rem : l;
                if (l > rem) outTruncated = true;
                if (take > 0) {
                  logs.push(dec.decode(u8.subarray(p, p + take)));
                  outBytes += take;
                }
              }
            }
            total += l;
          }
          dv.setUint32(nwrittenPtr >>> 0, total, true);
          return 0;
        },
        proc_exit(code) {
          throw new WasiExit(code);
        },
        clock_time_get(_id, _precision, outPtr) {
          if (!inBounds(outPtr, 8)) return 21;
          const dv = new DataView(wasmMem.buffer);
          const ns = BigInt(Math.round(performance.now() * 1e6));
          dv.setBigUint64(outPtr >>> 0, ns, true);
          return 0;
        },
      },
    };

    const { instance } = await WebAssembly.instantiate(bytes, wasiImports);
    wasmMem = instance.exports.memory || null;
    const tRun0 = performance.now();
    let rc = 0;
    try {
      if (typeof instance.exports.main === "function") {
        rc = Number(instance.exports.main()) | 0;
      }
    } catch (e) {
      if (e instanceof WasiExit) {
        rc = e.code;
      } else {
        throw e;
      }
    }
    const runMs = performance.now() - tRun0;

    let aiProbs = null;
    if (wasmMem && instance.exports.__ai_probs) {
      const pPtr = instance.exports.__ai_probs.value >>> 0;
      if (pPtr && (pPtr & 7) === 0 && pPtr + 72 <= wasmMem.buffer.byteLength) {
        aiProbs = new Float64Array(wasmMem.buffer, pPtr, 9).slice();
      }
    }

    const stdout = logs.join("") + (outTruncated ? "\n[stdout truncated at 256 KB]" : "");
    const transfer = aiProbs ? [aiProbs.buffer] : [];
    self.postMessage({ ok: true, rc, runMs, stdout, aiProbs }, transfer);
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};
