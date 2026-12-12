// Service Worker berversi untuk caching aset statis PWA (didaftarkan khusus di production)
// Naikkan versi setiap kali strategi cache berubah; cache versi lama dihapus saat activate.
const CACHE_VERSION = "omeprazone-pwa-v5";
const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/assets/ui/icon-64.png",
  "/assets/ui/icon-192.png",
  "/assets/ui/icon-512.png",
  "/assets/ui/game-icon-strip.png",
  "/assets/ui/ui-icons.png",
  "/assets/ui/stat-icons.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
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
            .filter((key) => key !== CACHE_VERSION)
            .map((staleKey) => caches.delete(staleKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jangan pernah meng-cache endpoint API skor/leaderboard
  if (url.pathname.startsWith("/api/")) return;

  // Stale-while-revalidate untuk aset statis (sprite, tileset, ikon, font, dan bundel ber-hash Next.js):
  // jawab langsung dari cache bila ada, lalu perbarui cache di latar belakang.
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        const segar = fetch(request)
          .then((fresh) => {
            if (fresh.ok) void cache.put(request, fresh.clone());
            return fresh;
          })
          .catch(() => cached ?? Response.error());
        if (cached) {
          event.waitUntil(segar.then(() => undefined));
          return cached;
        }
        return segar;
      }),
    );
    return;
  }

  // Network-first dengan fallback cache untuk halaman & bundel Next.js agar update tidak pernah tersangkut
  event.respondWith(
    fetch(request)
      .then((fresh) => {
        if (fresh.ok) {
          const copy = fresh.clone();
          void caches
            .open(CACHE_VERSION)
            .then((cache) => cache.put(request, copy));
        }
        return fresh;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return caches.match("/");
      }),
  );
});
