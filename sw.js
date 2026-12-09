const C = 'bitacora-9lrw-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    // Red primero (3 s), si no hay señal: copia guardada
    e.respondWith(Promise.race([fetch(r), timeout(3000)])
      .then(res => { const cp = res.clone(); caches.open(C).then(c => c.put('./index.html', cp)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok && (r.url.startsWith(self.location.origin) || /fonts\.(googleapis|gstatic)\.com/.test(r.url))) {
      const cp = res.clone(); caches.open(C).then(c => c.put(r, cp));
    }
    return res;
  }).catch(() => m)));
});
