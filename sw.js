// Caches only the app shell so it opens instantly. Audio streams are never cached.
const CACHE = 'radio-v11';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'fonts/sans-latin-400.woff2', 'fonts/sans-latin-700.woff2', 'fonts/sans-latin-ext-400.woff2', 'fonts/sans-latin-ext-700.woff2', 'fonts/serif-latin-600.woff2', 'fonts/serif-latin-ext-600.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache:'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // streams, hls.js: straight to network
  if (url.pathname.includes('/fonts/')) { // fonts never change
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  // Network first, always revalidated ('no-cache' skips GitHub Pages' 10-minute browser cache).
  // The cached copy is used when offline or when the server returns an error.
  e.respondWith(
    fetch(e.request.url, { cache:'no-cache' }).then(async r => {
      if (!r.ok) return (await caches.match(e.request)) || r;
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
      return r;
    }).catch(async () => (await caches.match(e.request)) || Response.error())
  );
});
