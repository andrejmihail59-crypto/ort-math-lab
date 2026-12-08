const CACHE_NAME = 'ort-math-lab-v14-edu-1';
const CORE = [
 '/education14.css','/dashboard14.js','/topics14.js','/logic14.html','/logic-page14.js','/role14.js',
  '/', '/index.html', '/ort-platform.html', '/topics.html', '/ort-info.html',
  '/auth13.js','/logic13.js','/logic-game13.js','/classroom13.js','/scratch13.js','/pro13.css','/profile12.js','/guide12.js','/ultra-tools.js','/ultra.css', '/join.html', '/study-guide.html', '/qr-mode.js', '/online-setup.html', '/styles.css', '/topics.css', '/mp.css',
   '/smart10.js', '/smart10-core.js', '/smart10.css',  '/tutor72.js', '/tutor73-core.js', '/sync73.js', '/ru-bank72.js', '/bank7.js', '/ort7.css', '/questions.js', '/ort_sections.js', '/ort_columns.js', '/ort_extra_bank.js',
  '/ort_topic_bank.js', '/ort_lang_bank.js', '/topics.js', '/bank_core.js',
  '/platform-upgrade.js',  '/account.js', '/pwa.js', '/app.js', '/topics-app.js', '/host.js', '/join.js', '/manifest.webmanifest',
  '/manifest.webmanifest'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll([...new Set(CORE)]).then(()=>Promise.allSettled(['/icons/icon-192.png','/icons/icon-512.png'].map(u=>cache.add(u))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ort-math-lab-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/socket.io/') || url.pathname.startsWith('/api/') || ['/teacher14.html','/multiplayer.html','/login14.html','/account.html','/classroom13.html'].includes(url.pathname)) return;
  // Versioned offline cache. Pages refresh from network; no account/API response cached.
  const cacheName=CACHE_NAME;
  if(request.mode==='navigate') {event.respondWith(fetch(request).then(r=>{if(r.ok){const c=r.clone();caches.open(cacheName).then(k=>k.put(request,c));}return r}).catch(async()=>await caches.match(request)||await caches.match(url.pathname)||new Response('Интернет жок. Адегенде сайтты онлайн ач.',{status:503})));return;}
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(r=>{if(r.ok&&['script','style','image'].includes(request.destination)){const c=r.clone();caches.open(cacheName).then(k=>k.put(request,c));}return r;}).catch(()=>new Response('Offline resource unavailable',{status:503}))));
});
