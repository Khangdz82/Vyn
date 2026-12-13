// Theme restoration & GitHub Pages COOP/COEP Service Worker bootstrap (externalized for strict CSP).
(function () {
  try {
    if (localStorage.getItem("vyn_monograph_theme") === "night") {
      document.documentElement.setAttribute("data-theme", "night");
    }
  } catch (err) {
    console.warn("Theme preference unavailable:", err);
  }
})();

// Enable SharedArrayBuffer + W3C WASM Threads on GitHub Pages via COOP/COEP Service Worker
(function () {
  if (window.crossOriginIsolated) return;
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;

  function getFlag(key) {
    try {
      return sessionStorage.getItem(key);
    } catch (err) {
      console.warn("sessionStorage read unavailable:", err);
      return null;
    }
  }

  function setFlag(key, val) {
    try {
      sessionStorage.setItem(key, val);
      return true;
    } catch (err) {
      console.warn("sessionStorage write unavailable:", err);
      return false;
    }
  }

  navigator.serviceWorker.register("./coi-sw.js").then(function (reg) {
    if (reg.active && !navigator.serviceWorker.controller && !getFlag("vyn_coi_reloaded")) {
      if (setFlag("vyn_coi_reloaded", "1")) {
        location.reload();
      }
    }
    reg.addEventListener("updatefound", function () {
      var sw = reg.installing;
      if (!sw) return;
      sw.addEventListener("statechange", function () {
        if (sw.state === "activated" && !window.crossOriginIsolated && !getFlag("vyn_coi_reloaded")) {
          if (setFlag("vyn_coi_reloaded", "1")) {
            location.reload();
          }
        }
      });
    });
  }).catch(function (err) {
    console.warn("COOP/COEP service worker registration skipped:", err);
  });
})();
