const PAGE_CACHE = "quickconvert-pages-v4";
const STATIC_CACHE = "quickconvert-static-v4";
const ACTIVE_CACHES = [PAGE_CACHE, STATIC_CACHE];

const PRECACHE_STATIC_ASSETS = [
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
];

// Install: precache core static icons/manifest and activate immediately
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_STATIC_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

// Activate: purge outdated caches and take control of open clients right away
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isHtmlOrNavigationRequest(request, url) {
  if (request.mode === "navigate") return true;
  if (request.destination === "document") return true;
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    return true;
  }
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html");
}

function isNextStaticOrImmutableAsset(request, url) {
  const pathname = url.pathname;
  // All hashed Next.js static bundles (JS, CSS, media, fonts) are immutable -> cacheFirst
  if (pathname.startsWith("/_next/static/")) {
    return true;
  }
  if (
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/og-image-v2.") ||
    pathname.startsWith("/pdf.worker-")
  ) {
    return true;
  }

  const dest = request.destination;
  if (dest === "style" || dest === "image" || dest === "font") {
    return true;
  }

  return /\.(?:css|png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|ttf|otf)$/i.test(
    pathname
  );
}

// Cache First strategy for /_next/static/ and immutable static assets
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);
  if (
    networkResponse &&
    networkResponse.status === 200 &&
    networkResponse.type === "basic"
  ) {
    cache.put(request, networkResponse.clone()).catch(() => {});
  }
  return networkResponse;
}

// Stale-While-Revalidate strategy for HTML pages & App Router navigations
async function staleWhileRevalidate(request, cacheName, event) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);

  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (
        networkResponse &&
        networkResponse.status === 200 &&
        networkResponse.type === "basic"
      ) {
        cache.put(request, networkResponse.clone()).catch(() => {});
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cachedResponse) {
    event.waitUntil(networkPromise);
    return cachedResponse;
  }

  const freshResponse = await networkPromise;
  if (freshResponse) {
    return freshResponse;
  }

  if (request.mode === "navigate") {
    const fallbackHome = await cache.match("/");
    if (fallbackHome) return fallbackHome;
  }

  return new Response("Offline — please reconnect to load this page.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Skip cross-origin requests (AdSense, GTM, HuggingFace models, FFmpeg CDN, etc.)
  if (url.origin !== self.location.origin) return;

  // Never cache API endpoints, local AI model weights, FFmpeg WASM, or the service worker script itself
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/models/") ||
    url.pathname.startsWith("/ffmpeg/") ||
    url.pathname.startsWith("/background-removal/") ||
    url.pathname === "/sw.js"
  ) {
    return;
  }

  // 1. /_next/static/ & static assets (JS/CSS/images/fonts/versioned workers) -> Cache First
  if (isNextStaticOrImmutableAsset(request, url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // 2. HTML pages & App Router navigations -> Stale-While-Revalidate
  if (isHtmlOrNavigationRequest(request, url)) {
    event.respondWith(staleWhileRevalidate(request, PAGE_CACHE, event));
    return;
  }

  // 3. Fallback for other same-origin GETs -> Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request, PAGE_CACHE, event));
});
