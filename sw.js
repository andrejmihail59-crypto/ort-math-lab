const CACHE_NAME = 'ort-math-lab-v10-1-materials';
const CORE = [
  '/', '/index.html', '/ort-platform.html', '/topics.html', '/ort-info.html',
  '/multiplayer.html', '/join.html', '/materials.html', '/study-guide.html', '/materials.css', '/materials.js', '/source-catalog.js', '/qr-mode.js', '/online-setup.html', '/styles.css', '/topics.css', '/mp.css',
  '/smart10.html', '/smart10.js', '/smart10-core.js', '/smart10.css', '/tutor72.html', '/tutor72.js', '/tutor73-core.js', '/sync73.js', '/ru-bank72.js', '/bank7.js', '/ort7.css', '/questions.js', '/ort_sections.js', '/ort_columns.js', '/ort_extra_bank.js',
  '/ort_topic_bank.js', '/ort_lang_bank.js', '/topics.js', '/bank_core.js',
  '/platform-upgrade.js', '/account.html', '/account.js', '/pwa.js', '/app.js', '/topics-app.js', '/host.js', '/join.js', '/manifest.webmanifest',
  '/icons/icon-192.png', '/icons/icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ort-math-lab-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/socket.io/') || url.pathname.startsWith('/api/')) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && (request.destination === 'script' || request.destination === 'style' || request.destination === 'image' || request.mode === 'navigate')) {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match('/index.html'))));
});
