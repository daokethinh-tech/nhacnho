// Nhắc Hạn — service worker: chạy offline + bấm thông báo để mở app
const CACHE = 'nhachan-v4';
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'nhachan-share').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Nhận ảnh/chữ chia sẻ từ app khác (Android)
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'POST' || !url.pathname.endsWith('/share-target')) return;
  e.respondWith((async () => {
    try {
      const fd = await e.request.formData();
      const c = await caches.open('nhachan-share');
      const file = fd.get('image');
      if (file && file.size) await c.put('shared-image', new Response(file, { headers: { 'Content-Type': file.type || 'image/jpeg' } }));
      const text = [fd.get('title'), fd.get('text'), fd.get('url')].filter(Boolean).join('\n');
      if (text) await c.put('shared-text', new Response(text));
    } catch (err) {}
    return Response.redirect('./?shared=1', 303);
  })());
});

// Ưu tiên mạng (luôn lấy bản mới nhất), mất mạng thì dùng cache
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});

// Thông báo đẩy từ máy gửi (GitHub Actions)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Nhắc Hạn', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Nhắc Hạn', {
    body: d.body || '', tag: d.tag || undefined, renotify: true, requireInteraction: true,
    icon: './icons/icon-192.png', badge: './icons/icon-192.png', data: { id: d.id }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data && e.notification.data.id;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { await c.focus(); if (id) c.postMessage({ type: 'open', id }); return; }
    }
    await self.clients.openWindow('./' + (id ? '?open=' + encodeURIComponent(id) : ''));
  })());
});
