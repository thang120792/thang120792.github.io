// TGeo LIS Offline Service Worker (Android & iPhone iOS PWA) - Tác giả: Lê Đức Thắng (0965357768)
// Lưu đệm khung ứng dụng và bản đồ đường OpenFreeMap / CARTO; KHÔNG lưu đệm ảnh vệ tinh Esri.
const OSM_TILE_CACHE = 'tgeolis-offline-osm-v1';
const APP_SHELL_CACHE = 'tgeolis-app-shell-v4';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      for (const k of keys) {
        if (k.startsWith('tgeolis-app-shell-') && k !== APP_SHELL_CACHE) {
          await caches.delete(k);
        }
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Tuyệt đối KHÔNG chặn tệp cấu hình iOS .mobileconfig và trang cai-dat.html để Safari xử lý cài đặt gốc
  if (url.pathname.endsWith('.mobileconfig') || url.pathname.endsWith('/cai-dat.html')) {
    return;
  }

  if (
    url.hostname === 'tiles.openfreemap.org' ||
    url.pathname.includes('/World_Street_Map/') ||
    url.pathname.includes('/Reference/World_')
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(OSM_TILE_CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        } catch {
          return new Response('', { status: 404 });
        }
      })(),
    );
  } else if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(APP_SHELL_CACHE);
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        } catch {
          return (
            (await cache.match(req)) ||
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            new Response('', { status: 504 })
          );
        }
      })(),
    );
  }
});
