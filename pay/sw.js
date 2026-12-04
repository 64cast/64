// 64CAST Pay — offline support. Bump VERSION whenever the app files change.
const VERSION = '64cast-pay-v2';
const FILES = ['/pay/', '/pay/manifest.webmanifest', '/pay/icon-180.png', '/pay/icon-192.png', '/pay/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('64cast-pay') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/pay/')) return;

  // The app page: open instantly from the cache, refresh it in the background when online.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const cached = await cache.match('/pay/');
        const update = fetch('/pay/', { cache: 'no-store' })
          .then((res) => { if (res.ok && !res.redirected) cache.put('/pay/', res.clone()); return res; })
          .catch(() => null);
        return cached || (await update) || new Response('Offline', { status: 503 });
      })
    );
    return;
  }

  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
