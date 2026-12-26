const CACHE_NAME = "halaqahid-offline-cache-v3";
const OFFLINE_URL = "/offline.html";
const APP_SHELL_URLS = [OFFLINE_URL, "/", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL_URLS).catch(() => cache.add(OFFLINE_URL));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Network-first with cache fallback for public Quran corpus and static fonts only.
  // Authenticated endpoints (e.g., sync bootstrap) must never be stored in shared SW cache.
  if (
    event.request.method === "GET" &&
    (url.pathname.startsWith("/api/quran/") || url.pathname.startsWith("/fonts/"))
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkResponse = await fetch(event.request);
          if (networkResponse && networkResponse.status === 200) {
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cachedResponse = await cache.match(event.request);
          if (cachedResponse) return cachedResponse;
          return new Response(
            JSON.stringify({
              success: false,
              message: "Offline dan data belum tersedia di cache",
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
      })
    );
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const offlinePage = await cache.match(OFFLINE_URL);
        if (offlinePage) return offlinePage;
        return new Response(
          "<!doctype html><html lang='id'><body><h1>Koneksi Terputus</h1><p>Silakan periksa jaringan internet Anda.</p></body></html>",
          {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }
        );
      })
    );
  }
});
