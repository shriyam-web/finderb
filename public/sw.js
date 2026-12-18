/**
 * FinderB PWA service worker.
 *
 * Never cache Next.js build assets (`/_next/`) or HTML/RSC documents.
 * Caching those after deploys causes version skew (stale shell + new chunks),
 * which shows up as intermittent "This page couldn't load" until a hard refresh.
 */
const CACHE_NAME = "finderb-v7";
const PRECACHE = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

function isDocumentRequest(request) {
  return (
    request.mode === "navigate" ||
    request.destination === "document" ||
    (request.headers.get("accept") || "").includes("text/html")
  );
}

function isCacheableStaticAsset(url) {
  const path = url.pathname;
  return (
    PRECACHE.includes(path) ||
    path === "/favicon.ico" ||
    path.startsWith("/icon-")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  event.waitUntil(clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  let requestUrl;
  try {
    requestUrl = new URL(event.request.url);
  } catch {
    return;
  }

  // Leave cross-origin (CDN photos, etc.) to the browser.
  if (requestUrl.origin !== self.location.origin) return;

  // App HTML, RSC, APIs, and hashed Next bundles: network only — never Cache Storage.
  if (
    isDocumentRequest(event.request) ||
    requestUrl.pathname.startsWith("/_next/") ||
    requestUrl.pathname.startsWith("/api/") ||
    !isCacheableStaticAsset(requestUrl)
  ) {
    if (
      isDocumentRequest(event.request) ||
      requestUrl.pathname.startsWith("/_next/") ||
      requestUrl.pathname.startsWith("/api/")
    ) {
      event.respondWith(
        fetch(event.request).catch(() => {
          if (isDocumentRequest(event.request)) {
            return new Response(
              "<!doctype html><title>Offline</title><body style='font-family:system-ui;padding:2rem'><h1>You're offline</h1><p>Reconnect and reload FinderB.</p></body>",
              {
                headers: { "Content-Type": "text/html; charset=utf-8" },
                status: 503,
              }
            );
          }
          return Response.error();
        })
      );
    }
    // Non-cacheable non-critical assets: do not intercept (browser default).
    return;
  }

  // Icons / manifest only: network-first, cache for offline install UI.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
