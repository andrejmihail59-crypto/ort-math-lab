'use strict';

const CACHE = 'ort-math-lab-agartuu-17-premium-practice';
const PUBLIC = new Set([
  '/', '/index.html', '/ort-platform.html', '/subject15.html', '/topics.html', '/study-guide.html', '/university.html', '/logic14.html',
  '/join.html', '/scan-invite17.js', '/certificates.js', '/certificate.css',
  '/classic-home.css', '/tutor72.html', '/tutor16.css', '/tutor72.js', '/tutor73-core.js', '/smart-study.html', '/smart-study.css', '/smart-study.js', '/smart-study-i18n.js', '/smart-study-core.js', '/nexus.js', '/live16.css', '/live-sound.js', '/host.js', '/join.js', '/qr-mode.js',
  '/fonts/manrope-latin-wght-normal.woff2', '/fonts/manrope-cyrillic-wght-normal.woff2', '/fonts/manrope-cyrillic-ext-wght-normal.woff2',
  '/icons/nexus-agartuu.svg', '/icons/nexus-core.svg', '/icons/nexus-trophy.svg',
  '/agartuu16.css', '/education14.css', '/premium15.css', '/business15.css', '/styles.css', '/ort7.css', '/pro13.css', '/topics.css',
  '/premium15.js', '/navigation16.js', '/dashboard14.js', '/profile12.js', '/sync73.js', '/pwa.js', '/role14.js', '/math-render.js', '/assets/katex.js',
  '/lesson-book.css', '/lesson-book.js', '/subject-chapters-stem.js', '/subject-chapters-humanities.js', '/subject-chapters-languages.js', '/ort-deep-lessons.js',
  '/subject15.js', '/subject-theory.js', '/subject-lessons-stem.js', '/subject-lessons-humanities.js', '/subject-lessons-languages.js', '/subject-number-practice.js', '/subject15-bank.js', '/questions.js', '/ort_sections.js', '/ort_columns.js', '/ort_extra_bank.js', '/ort_topic_bank.js', '/ort_lang_bank.js',
  '/topics.js', '/topics14.js', '/curriculum16.js', '/bank7.js', '/bank_core.js', '/ru-bank72.js', '/scratch13.js', '/platform-upgrade.js',
  '/topics-app.js', '/guide12.js', '/guide-workshop.js', '/university-data17.js', '/university.js', '/logic-page14.js', '/logic13.js', '/logic-game13.js',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-192.png', '/icons/maskable-512.png', '/icons/agartuu-logo.png'
]);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll([...PUBLIC].filter(url => url !== '/assets/katex.js').map(url => new Request(url, { credentials: 'omit', cache: 'reload' })))
      .then(() => cache.add('/assets/katex.js').catch(() => {}))
  ).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith('ort-math-lab-') && key !== CACHE).map(key => caches.delete(key)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const subjectLink = url.pathname === '/subject15.html' && /^\?subject=(math|physics|chemistry|biology|history|english|kyrgyz|russian)$/.test(url.search);
  const versionedAsset = url.pathname.endsWith('.js') && url.search === '?v=16.0.0-beta.5';
  const roomLink = url.pathname === '/join.html' && /^\?room=[A-HJ-NP-Z2-9]{5}$/i.test(url.search);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
    (url.search && !subjectLink && !versionedAsset && !roomLink) || !PUBLIC.has(url.pathname)) return;
  const cached = () => caches.open(CACHE).then(cache => cache.match(url.pathname));
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => await cached() || new Response('Интернет жок. Алгач онлайн ач.', { status: 503 })));
  } else {
    event.respondWith(cached().then(response => response || fetch(request)));
  }
});
