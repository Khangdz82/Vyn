// Minimal COOP/COEP Service Worker for GitHub Pages (`SharedArrayBuffer` + W3C WASM Threads!)
// Injects Cross-Origin-Opener-Policy & Cross-Origin-Embedder-Policy headers on static hosting.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;
  let reqUrl;
  try {
    reqUrl = new URL(req.url);
  } catch {
    return;
  }
  if (reqUrl.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (!res || res.status === 0 || res.type === "opaque") return res;
        const headers = new Headers(res.headers);
        headers.set("Cross-Origin-Embedder-Policy", "credentialless");
        headers.set("Cross-Origin-Opener-Policy", "same-origin");
        return new Response(res.body, {
          status: res.status,
          statusText: res.statusText,
          headers,
        });
      })
      .catch(() => Response.error())
  );
});
