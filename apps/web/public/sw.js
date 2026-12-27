/* TOAN1 Offline Service Worker — chỉ cache static assets & /giai-toan/*, tuyệt đối bỏ qua /api/* */
const CACHE_NAME = 'toan1-offline-v1';
const PRECACHE_URLS = ['/giai-toan/', '/favicon.svg', '/site.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {
        /* ignore precache error on flaky network */
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_astro/') ||
    /\.(?:woff2?|ttf|otf|svg|png|jpg|jpeg|webp|css|js)$/i.test(pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Static assets (JS/CSS/KaTeX fonts/SVG): Cache-First + cập nhật nền
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      }),
    );
    return;
  }

  // Các trang /giai-toan/*: Network-First, fallback Cache khi offline
  if (url.pathname === '/giai-toan/' || url.pathname.startsWith('/giai-toan/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.status === 200) {
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch {
          const cached = (await cache.match(request)) || (await cache.match('/giai-toan/'));
          if (cached) return cached;
          throw new Error('Offline and no cached response');
        }
      }),
    );
  }
});
