// Keeps the whole game on this device. Shared pages, pictures and accounts (/api/) are never stored here.
const CACHE = 'after-class-__VERSION__', FILES = [/* files */], scope = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('after-class-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.includes('/api/')) return;
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request, { signal: AbortSignal.timeout(5000) }).then(r => r.status >= 500 ? Promise.reject(r) : r).catch(() => caches.match(scope, { ignoreSearch: true })));
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
