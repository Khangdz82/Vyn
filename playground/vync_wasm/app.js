// Vyn BT-10a Browser Playground UI Controller (`playground/vync_wasm/app.js`)
// Strictly uses `.textContent` (zero `.innerHTML` / XSS sinks) under strict CSP with 5s execution timeout.

const EXEC_TIMEOUT_MS = 5000;

const PRESETS = {
  hello: `fn fib(n: i64) -> i64 {
    mut a := 0
    mut b := 1
    mut i := 0
    while i < n {
        nxt := a + b
        a = b
        b = nxt
        i += 1
    }
    return a
}

fn main() -> i32 {
    println(f"fib(20) = {fib(20)}")
    return 0
}
`,
  smt: `@verified
fn safe_div(a: i64, b: i64) -> i64 {
    if b != 0 {
        return a / b
    }
    return 0
}

fn main() -> i32 {
    println(f"safe_div(84, 2) = {safe_div(84, 2)}")
    return 0
}
`,
  autodiff: `@adjoint
fn loss(x: f64, w: f64) -> f64 {
    d := x * w - 6.0
    return 0.5 * d * d
}

fn main() -> i32 {
    g := rev_grad(loss, 2.0, 4.0)
    println(f"dL/dx = {g.0}, dL/dw = {g.1}")
    return 0
}
`,
  effects: `effect Logger {
    fn emit(v: i64) -> i64
}

fn compute(x: i64) -> i64 {
    return Logger::emit(x * 2) + 1
}

fn main() -> i32 {
    res := handle {
        compute(20)
    } with {
        Logger::emit(v) => resume(v + 1)
    }
    println(f"effect result = {res}")
    return 0
}
`,
  gpu: `@gpu
@gpu_tile(16, 16)
fn k_saxpy(a: f64, x: f64, y: f64) -> f64 {
    return a * x + y
}

fn main() -> i32 {
    return 0
}
`,
};

const editor = document.getElementById("editor");
const output = document.getElementById("output");
const outTitle = document.getElementById("outTitle");
const statusText = document.getElementById("statusText");
const charCount = document.getElementById("charCount");
const versionBadge = document.getElementById("versionBadge");
const presetSelect = document.getElementById("presetSelect");
const buttons = [
  document.getElementById("btnCheck"),
  document.getElementById("btnRun"),
  document.getElementById("btnWgsl"),
  document.getElementById("btnMetal"),
];

const textEncoder = new TextEncoder();
let worker = null;
let reqId = 0;
let activeTimer = null;

function setBusy(busy) {
  for (const b of buttons) b.disabled = busy;
}

function clearTimer() {
  if (activeTimer !== null) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
}

function spawnWorker(preserveOutput = false) {
  if (worker) worker.terminate();
  worker = new Worker("./vync_worker.js", { type: "module" });
  const handleWorkerCrash = (detail) => {
    clearTimer();
    versionBadge.textContent = "vync.wasm error";
    statusText.textContent = "worker error";
    statusText.className = "status-err";
    output.textContent = `Worker failed: ${detail}\n\nBuild vync.wasm first:\nvync build compiler/backend/wasm_selfhost.vyn --target wasm32-web --emit-js -o playground/vync_wasm/vync.wasm`;
    setBusy(false);
  };
  worker.addEventListener("error", (ev) => {
    handleWorkerCrash(ev && ev.message ? ev.message : "Failed to initialize ./vync_worker.js");
  });
  worker.addEventListener("messageerror", () => {
    handleWorkerCrash("Worker message deserialization error");
  });
  worker.addEventListener("message", (ev) => {
    const msg = ev.data || {};
    if (msg.action === "init") {
      clearTimer();
      if (msg.ok) {
        versionBadge.textContent = `vync.wasm v${msg.version}`;
        statusText.textContent = preserveOutput ? "ready (recovered)" : "ready";
        statusText.className = "status-ok";
      } else {
        versionBadge.textContent = "vync.wasm not built";
        statusText.textContent = "missing vync.wasm";
        statusText.className = "status-err";
        output.textContent = `Build vync.wasm first:\nvync build compiler/backend/wasm_selfhost.vyn --target wasm32-web --emit-js -o playground/vync_wasm/vync.wasm\n\nDetails: ${msg.text || ""}`;
      }
      setBusy(false);
      return;
    }
    if (msg.id !== reqId) return;
    clearTimer();
    setBusy(false);
    output.textContent = msg.text || "";
    statusText.textContent = msg.ok ? `OK (${msg.ms || "0"} ms)` : `FAILED (${msg.ms || "0"} ms)`;
    statusText.className = msg.ok ? "status-ok" : "status-err";
  });
}

function updateByteCount() {
  const bytes = textEncoder.encode(editor.value).byteLength;
  charCount.textContent = `${bytes} bytes`;
}

function dispatch(action, title) {
  reqId += 1;
  const myId = reqId;
  outTitle.textContent = title;
  statusText.textContent = "running...";
  statusText.className = "";
  setBusy(true);
  clearTimer();
  activeTimer = setTimeout(() => {
    if (myId !== reqId) return;
    reqId += 1;
    setBusy(true);
    statusText.textContent = `TIMEOUT (${EXEC_TIMEOUT_MS} ms) — restarting...`;
    statusText.className = "status-err";
    output.textContent = "Execution exceeded 5000 ms sandbox limit; Web Worker terminated and restarting...";
    spawnWorker(true);
    worker.postMessage({ id: 0, action: "init" });
  }, EXEC_TIMEOUT_MS);
  worker.postMessage({ id: myId, action, src: editor.value });
}

presetSelect.addEventListener("change", () => {
  editor.value = PRESETS[presetSelect.value] || PRESETS.hello;
  updateByteCount();
});

editor.addEventListener("input", updateByteCount);
document.getElementById("btnCheck").addEventListener("click", () => dispatch("check", "Static Check (JSON)"));
document.getElementById("btnRun").addEventListener("click", () => dispatch("run", "WASM Compile & Execute"));
document.getElementById("btnWgsl").addEventListener("click", () => dispatch("wgsl", "WebGPU WGSL Output"));
document.getElementById("btnMetal").addEventListener("click", () => dispatch("metal", "Apple Metal MSL 3.1 Output"));

editor.value = PRESETS.hello;
updateByteCount();
setBusy(true);
spawnWorker();
worker.postMessage({ id: 0, action: "init" });
