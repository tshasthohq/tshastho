const CACHE_VER = 'v1';
const STATIC_CACHE = 'tshastho-static-' + CACHE_VER;
const PAGES_CACHE = 'tshastho-pages-' + CACHE_VER;
const OFFLINE_URL = '/offline.html';
const OFFLINE_PAGES = ['/doctor/local-rx/new', '/doctor/local-rx'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((c) => c.add(OFFLINE_URL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tshastho-') && k !== STATIC_CACHE && k !== PAGES_CACHE).map((k) => caches.delete(k))))
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});


self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  const title = data.title || 'Tshastho';
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    list.forEach((c) => c.postMessage({ type: 'push-received' }));
    const focused = list.some((c) => c.visibilityState === 'visible' && c.focused);
    if (focused) return; // page nijei sound bajabe
    await self.registration.showNotification(title, {
      body: data.body || '',
      icon: '/logo.png',
      badge: '/logo.png',
      data: { url: data.url || '/' },
      vibrate: [200, 100, 200],
      tag: data.tag || undefined,
      renotify: true,
      requireInteraction: true,
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) { c.navigate(url); return c.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});

const isAsset = (p) => p.startsWith('/_next/static/') || /\.(png|svg|webp|ico|woff2?)$/i.test(p);

async function networkFirstAsset(req) {
  try {
    const res = await fetch(req);
    if (res && res.status === 200 && res.type === 'basic') {
      const c = await caches.open(STATIC_CACHE);
      c.put(req, res.clone());
    }
    return res;
  } catch (e) {
    const hit = await caches.match(req);
    if (hit) return hit;
    throw e;
  }
}

async function handleNavigate(req, url) {
  const cacheable = OFFLINE_PAGES.includes(url.pathname);
  try {
    const res = await fetch(req);
    if (cacheable && res && res.status === 200 && res.type === 'basic') {
      const c = await caches.open(PAGES_CACHE);
      c.put(url.pathname, res.clone());
    }
    return res;
  } catch (e) {
    if (cacheable) {
      const hit = await caches.match(url.pathname, { cacheName: PAGES_CACHE });
      if (hit) return hit;
    }
    const off = await caches.match(OFFLINE_URL);
    return off || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') { event.respondWith(handleNavigate(req, url)); return; }
  if (isAsset(url.pathname)) event.respondWith(networkFirstAsset(req));
});

self.addEventListener('message', (event) => {
  if (event.data === 'CLEAR_PAGES') event.waitUntil(caches.delete(PAGES_CACHE));
});
