// Zero-dependency local HTTP server for Vyn WebAssembly 3.0 Studio
// Sets COOP + COEP headers so SharedArrayBuffer & W3C WebAssembly Threads work on localhost.
import http from "node:http";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const IS_WIN = process.platform === "win32";
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ROOT_REAL = await fs.realpath(ROOT);
const ROOT_PREFIX = ROOT_REAL.endsWith(path.sep) ? ROOT_REAL : ROOT_REAL + path.sep;
const ROOT_CMP = IS_WIN ? ROOT_REAL.toLowerCase() : ROOT_REAL;
const ROOT_PREFIX_CMP = IS_WIN ? ROOT_PREFIX.toLowerCase() : ROOT_PREFIX;

const rawPort = process.env.PORT || process.argv[2] || "8080";
const PORT = /^\d+$/.test(String(rawPort)) ? Number(rawPort) : NaN;
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error(`[Vyn Wasm 3.0 Studio] Invalid PORT "${rawPort}": must be an integer in 1..65535.`);
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".wit": "text/plain; charset=utf-8",
  ".vyn": "text/plain; charset=utf-8",
  ".ts": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const BLOCKED_FILES = new Set(["serve.mjs", "build.ps1"]);

const SECURITY_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-cache",
};

function sendText(res, status, text, method, extraHeaders = {}) {
  const body = Buffer.from(text, "utf8");
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": body.byteLength,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...extraHeaders,
  });
  if (method === "HEAD") {
    res.end();
  } else {
    res.end(body);
  }
}

function isWithinRoot(candidate) {
  const cmp = IS_WIN ? candidate.toLowerCase() : candidate;
  return cmp === ROOT_CMP || cmp.startsWith(ROOT_PREFIX_CMP);
}

function hasUnsafePathChars(p) {
  if (/[\x00-\x1f\x7f\\:]/.test(p)) return true;
  for (const seg of p.split("/")) {
    if (seg === ".." || seg.endsWith(".") || seg.endsWith(" ")) return true;
  }
  return false;
}

function sanitizeForLog(s) {
  return String(s).slice(0, 256).replace(/[\r\n\x00-\x1f\x7f]/g, "?");
}

function isBlockedPath(candidate) {
  const relFromRoot = path.relative(ROOT_REAL, candidate);
  if (relFromRoot && !relFromRoot.startsWith("..") && !path.isAbsolute(relFromRoot)) {
    for (const seg of relFromRoot.split(path.sep)) {
      if (seg.startsWith(".")) return true;
    }
  }
  const base = path.basename(candidate);
  return base.startsWith(".") || BLOCKED_FILES.has(base.toLowerCase());
}

const server = http.createServer(async (req, res) => {
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    sendText(res, 405, "Method Not Allowed", method, { Allow: "GET, HEAD" });
    return;
  }

  const rawPath = (req.url || "/").split("?")[0];
  if (hasUnsafePathChars(rawPath)) {
    sendText(res, 400, "Bad Request", method);
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch (err) {
    console.warn("[serve] Rejected malformed URL encoding:", sanitizeForLog(rawPath), err.message);
    sendText(res, 400, "Bad Request", method);
    return;
  }

  if (hasUnsafePathChars(decodedPath)) {
    sendText(res, 400, "Bad Request", method);
    return;
  }

  const rel = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  const abs = path.resolve(ROOT_REAL, rel);
  if (!isWithinRoot(abs) || isBlockedPath(abs)) {
    sendText(res, 403, "Forbidden", method);
    return;
  }

  try {
    const real = await fs.realpath(abs);
    if (!isWithinRoot(real) || isBlockedPath(real)) {
      sendText(res, 403, "Forbidden", method);
      return;
    }
    const st = await fs.stat(real);
    if (!st.isFile()) {
      sendText(res, 404, "Not Found", method);
      return;
    }
    const ext = path.extname(real).toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(MIME, ext)) {
      sendText(res, 403, "Forbidden", method);
      return;
    }
    const contentType = MIME[ext];
    if (method === "HEAD") {
      res.writeHead(200, {
        "Content-Type": contentType,
        "Content-Length": st.size,
        ...SECURITY_HEADERS,
      });
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": st.size,
      ...SECURITY_HEADERS,
    });
    const stream = createReadStream(real);
    stream.on("error", (streamErr) => {
      console.error("[serve] Stream read error:", streamErr.message);
      if (!res.headersSent) {
        sendText(res, 500, "Internal Server Error", method);
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  } catch (err) {
    if (err && (err.code === "ENOENT" || err.code === "ENOTDIR")) {
      sendText(res, 404, "Not Found", method);
    } else if (err && err.code === "EACCES") {
      sendText(res, 403, "Forbidden", method);
    } else {
      console.error("[serve] Unexpected filesystem error:", err);
      sendText(res, 500, "Internal Server Error", method);
    }
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[Vyn Wasm 3.0 Studio] http://127.0.0.1:${PORT}/ (COOP+COEP enabled)`);
});
