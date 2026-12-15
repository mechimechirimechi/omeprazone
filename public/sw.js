// Service Worker berversi untuk caching aset statis PWA (didaftarkan khusus di production)
// Naikkan versi setiap kali strategi cache berubah; cache versi lama dihapus saat activate.
const CACHE_VERSION = "omeprazone-pwa-v8";
const PRECACHE_URLS = [
  "/",
  "/main",
  "/pembuka/pembuka.js",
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

  // Jangan pernah meng-cache API dan halaman admin
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  // Cache-first untuk aset statis (sprite, tileset, ikon) dan bundel ber-hash Next.js:
  // setelah termuat sekali, kunjungan berikutnya tidak mengunduh ulang apa pun.
  // Aset yang berubah memakai nama berkas baru atau versi cache baru (CACHE_VERSION).
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const fresh = await fetch(request);
        if (fresh.ok) void cache.put(request, fresh.clone());
        return fresh;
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
        // Abaikan query (?e2e=1 dsb.) agar halaman yang sudah tersimpan tetap ditemukan saat offline.
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        // Halaman game offline jatuh ke salinan /main, bukan ke pembuka (yang akan menautkan
        // kembali ke /main dan berputar-putar).
        if (url.pathname.startsWith("/main")) {
          const game = await caches.match("/main");
          if (game) return game;
        }
        return caches.match("/");
      }),
  );
});
