// Offline-Speicher der App. Bei jeder Änderung an den Dateien die Versionsnummer erhöhen.
const CACHE = 'bau-sprachen-v19';
const FILES = ['./', 'index.html', 'app.js', 'manifest.json',
  'data/glossary.js', 'data/phrases.js', 'data/en.js', 'data/es.js', 'data/sv.js', 'data/it.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Erst online versuchen (damit Updates ankommen), sonst aus dem Offline-Speicher
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
