/* Service worker — Elezioni Padova */
const VERSION = "elezioni-padova-v1";
const CACHE = VERSION;
const BASE = self.registration.scope;

const PRECACHE = [
  BASE,
  BASE + "index.html",
  BASE + "manifest.json",
  BASE + "icons/icon-192.png",
  BASE + "icons/icon-512.png",
  BASE + "database_sezioni_chirurgico.csv",
  BASE + "mappa_sezioni.geojson",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("elezioni-padova-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, cache) {
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, cache, fallback) {
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = (await cache.match(request)) || (fallback ? await cache.match(fallback) : undefined);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, cache) {
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || (await network);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  const cachePromise = caches.open(CACHE);

  if (request.mode === "navigate") {
    event.respondWith(cachePromise.then((cache) => networkFirst(request, cache, BASE + "index.html")));
    return;
  }

  if (url.pathname.includes("/assets/") || /\.(png|ico|svg|woff2?|css|js)$/.test(url.pathname)) {
    event.respondWith(cachePromise.then((cache) => cacheFirst(request, cache)));
    return;
  }

  if (/\.(csv|geojson|json)$/.test(url.pathname)) {
    event.respondWith(cachePromise.then((cache) => staleWhileRevalidate(request, cache)));
    return;
  }

  event.respondWith(cachePromise.then((cache) => networkFirst(request, cache)));
});
