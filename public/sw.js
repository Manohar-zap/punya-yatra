// Punya Yatra Offline Service Worker (dependency-free, read-only caching)
// Never caches /api/* mutation/auth endpoints or third-party auth traffic.
const APP_SHELL_CACHE = "punya-yatra-shell-v1";
const OFFLINE_PACK_CACHE = "punya-yatra-offline-v1";

const SHELL_URLS = ["/", "/manifest.webmanifest", "/privacy", "/terms"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          SHELL_URLS.map((url) =>
            fetch(url, { credentials: "same-origin" })
              .then((res) => (res && res.ok ? cache.put(url, res) : undefined))
              .catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([APP_SHELL_CACHE, OFFLINE_PACK_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key.startsWith("punya-yatra-") && !keep.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Strictly same-origin only; never touch Clerk, Google OAuth, or external requests
  if (url.origin !== self.location.origin) return;

  // Never cache API routes (progress, checkin, leaderboard, geocode, OG)
  if (url.pathname.startsWith("/api/")) return;

  // HTML navigations: network-first, fall back to cached route or "/" when offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches
              .open(APP_SHELL_CACHE)
              .then((cache) => cache.put(req, copy))
              .catch(() => undefined);
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((cached) => cached || caches.match("/"))
            .then(
              (fallback) =>
                fallback ||
                new Response(
                  "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Punya Yatra Offline</title></head><body style='font-family:system-ui,sans-serif;background:#160508;color:#fff;padding:2rem;text-align:center'><h1>Offline Mode</h1><p>Reconnect briefly and open the home page once to cache Punya Yatra for offline access.</p></body></html>",
                  { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
                )
            )
        )
    );
    return;
  }

  // Static Next.js assets & sacred circuit artwork: cache-first, populate on miss
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname === "/icon" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            const targetCache = url.pathname.startsWith("/images/")
              ? OFFLINE_PACK_CACHE
              : APP_SHELL_CACHE;
            caches
              .open(targetCache)
              .then((cache) => cache.put(req, copy))
              .catch(() => undefined);
          }
          return res;
        });
      })
    );
  }
});
