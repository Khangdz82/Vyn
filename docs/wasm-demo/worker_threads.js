// Vyn v1.2.6 — Real Multi-Core Web Worker (`SharedArrayBuffer` + W3C `0xFE` Atomics)
import { instantiate } from "./dist/vyn_threads.mjs";

let cachedApi = null;
let cachedMem = null;

self.onmessage = async (ev) => {
  const msg = ev.data;
  try {
    if (!cachedApi || cachedMem !== msg.memory) {
      cachedApi = await instantiate(msg.wasmModule, { memory: msg.memory });
      cachedMem = msg.memory;
    }
    const api = cachedApi;
    if (msg.task === "mandelbrot") {
      const t0 = performance.now();
      const rows = api.mt_mandelbrot_worksteal(
        BigInt(msg.fb),
        BigInt(msg.width),
        BigInt(msg.height),
        BigInt(msg.queuePtr),
        BigInt(msg.statsPtr),
        BigInt(msg.tileH),
        msg.cx,
        msg.cy,
        msg.scale,
        BigInt(msg.maxIter),
        BigInt(msg.workerId),
        BigInt(msg.showWorkers ? 1 : 0)
      );
      self.postMessage({ ok: true, workerId: msg.workerId, rows: Number(rows), ms: performance.now() - t0 });
    } else if (msg.task === "stress") {
      const t0 = performance.now();
      const acc = api.mt_atomic_stress(
        BigInt(msg.counterPtr),
        BigInt(msg.iters),
        BigInt(msg.allocCycles),
        BigInt(msg.workerId)
      );
      self.postMessage({ ok: true, workerId: msg.workerId, acc: acc.toString(), ms: performance.now() - t0 });
    }
  } catch (err) {
    self.postMessage({ ok: false, workerId: msg.workerId, error: String(err && err.message ? err.message : err) });
  }
};
