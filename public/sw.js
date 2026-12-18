const CACHE = "dapur-mamoyy-v1";
const HALAMAN = ["/", "/bahan", "/resep", "/resep/lihat", "/favorit", "/kode-keluarga"];

async function simpanHalaman(cache, path, res) {
  const html = await res.clone().text();
  await cache.put(path, res);
  const aset = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
  await Promise.all(
    aset.map((u) => cache.match(u).then((hit) => hit || cache.add(u).catch(() => {}))),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(["/manifest.json", "/icons/icon.svg", "/icons/icon-192.png"]);
      await Promise.all(
        HALAMAN.map((path) =>
          fetch(path, { cache: "no-store" })
            .then((res) => (res.ok ? simpanHalaman(cache, path, res) : null))
            .catch(() => null),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    const kunci = url.pathname;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && HALAMAN.includes(kunci)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => simpanHalaman(c, kunci, copy));
          }
          return res;
        })
        .catch(() => caches.match(kunci).then((hit) => hit || caches.match("/"))),
    );
  }
});
