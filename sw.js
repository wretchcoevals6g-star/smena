// Офлайн: сначала сеть (чтобы приходили обновления), без сети берём из кэша
const C = 'smena-23';
const FILES = ['./', 'index.html', 'app.js', 'uk.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fonts/cyrillic-ext.woff2', 'fonts/cyrillic.woff2', 'fonts/latin-ext.woff2', 'fonts/latin.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('smena-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    net.catch(() => {});
    const slow = new Promise(r => setTimeout(r, 2500));
    try { const r = await Promise.race([net, slow]); if (r) return r; } catch (x) { /* нет сети */ }
    return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || net;
  })());
});
