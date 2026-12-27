/* Loop service worker: makes the app open offline after the first visit.
 * Pages: network first, cached copy when offline.
 * Static files (JS, CSS, fonts, icons): cache first, they have hashed names.
 * /api/*: never cached here. */

const CACHE = "loop-v6";
const PAGES = ["/", "/mes", "/historico", "/ajustes", "/manifest.webmanifest", "/pwa-192.png", "/favicon.svg"];

// Pre-cache every page plus the JS/CSS/font files they reference, so the
// app works offline right after the first visit.
async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set(PAGES);
  for (const page of PAGES) {
    const res = await fetch(page, { cache: "no-cache" });
    if (!res.ok || res.redirected) continue; // e.g. not logged in yet: sent to /login
    await cache.put(page, res.clone());
    const text = await res.text();
    for (const m of text.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
  }
  const rest = [...assets].filter((u) => u.startsWith("/_next/") || !PAGES.includes(u));
  await Promise.all(rest.map((u) => cache.add(u).catch(() => {})));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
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
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Data and login always go to the network: the app keeps its own offline copy.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          // never keep error pages or a redirect to /login as the offline copy
          if (res.ok && !res.redirected && url.pathname !== "/login") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(request, { ignoreSearch: true })) || caches.match("/")),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        }),
    ),
  );
});
