'use strict';

const RELEASE = '__AGARTUU_RELEASE__';
const CACHE = 'ort-math-lab-agartuu-' + RELEASE;
const INSTALL_ICONS = new Set(['/icons/agartuu-app22-16.png', '/icons/agartuu-app22-32.png', '/icons/agartuu-app22-48.png', '/icons/agartuu-app22-72.png', '/icons/agartuu-app22-96.png', '/icons/agartuu-app22-128.png', '/icons/agartuu-app22-144.png', '/icons/agartuu-app22-152.png', '/icons/agartuu-app22-167.png', '/icons/agartuu-app22-180.png', '/icons/agartuu-app22-192.png', '/icons/agartuu-app22-256.png', '/icons/agartuu-app22-384.png', '/icons/agartuu-app22-512.png', '/icons/agartuu-app22-maskable-192.png', '/icons/agartuu-app22-maskable-512.png', '/icons/agartuu-app22-apple.png', '/icons/agartuu-app22.ico']);
const PUBLIC = new Set([
  '/premium31.js','/premium31.css',
  '/atlas27-entry.js','/atlas27.js','/atlas27-catalog.js','/atlas27-notes.js','/atlas27-links.js',
  '/artwork/atlas27-bones.glb','/artwork/atlas27-muscle.glb','/artwork/atlas27-heart.glb','/artwork/atlas27-lung.glb','/artwork/atlas27-gut.glb',
  '/artwork/atlas27-nerve.glb','/artwork/atlas27-renal.glb','/artwork/atlas27-hormone.glb','/artwork/atlas27-lymph.glb','/artwork/atlas27-sense.glb',
  ...INSTALL_ICONS,
  '/challenge23.html','/challenge23.js','/challenge23.css','/journey23.html','/journey23.js','/journey23.css','/artwork/journey23.webp','/artwork/tian31.webp',
  '/board25.css','/board25.js','/interactive25.js','/artwork/heart26.glb','/artwork/circulation26.glb','/artwork/digestion26.glb','/artwork/visualPath26.glb','/artwork/lungs26.glb','/artwork/skeleton26.glb','/artwork/brain26.glb','/artwork/brain25.glb','/artwork/earth24.webp','/lab23-webgl.js','/assets/three-r180/three.module.min.js','/assets/three-r180/three.core.min.js',
  '/lab23.html','/lab31.js','/lab-formulas26.js','/lab23-lessons.js','/geometry23.js','/lab23-models.js','/lab23.js','/lab23.css',
  '/', '/index.html', '/ort-platform.html', '/subject15.html', '/topics.html', '/study-guide.html', '/university.html', '/logic14.html',
  '/join.html', '/support181.html', '/legal181.html', '/i18n181.js', '/footer-contacts.js', '/mobile181.js', '/mobile181.css', '/scan-invite17.js', '/certificates.js', '/certificate.css',
  '/brand21.js', '/icons/agartuu-standard.png', '/exam21.css', '/exam21.js', '/short-result213.js', '/winter21.css', '/winter21.js', '/artwork/winter21.webp', '/artwork/winter217-banner.webp', '/artwork/winter217-footer.webp', '/agartuu-theme.css', '/premium-shell17.css', '/classic-home.css', '/education-stage2.css', '/tutor16.css', '/tutor72.js', '/tutor73-core.js', '/smart-study.html', '/learning20.html', '/learning20.js', '/learning20.css', '/ai20.html', '/ai20.js', '/ai20.css', '/ai-entry20.js', '/smart-study.css', '/smart-study.js', '/smart-study-i18n.js', '/smart-study-core.js', '/nexus.js', '/live16.css', '/live-sound.js', '/host.js', '/join.js', '/qr-mode.js',
  '/fonts/manrope-latin-wght-normal.woff2', '/fonts/manrope-cyrillic-wght-normal.woff2', '/fonts/manrope-cyrillic-ext-wght-normal.woff2',
  '/icons/nexus-agartuu.svg', '/icons/nexus-cup24.svg',
  '/agartuu16.css', '/education14.css', '/premium15.css', '/business15.css', '/styles.css', '/ort7.css', '/pro13.css', '/topics.css',
  '/premium15.js', '/navigation16.js','/cabinet23.js', '/dashboard14.js', '/dashboard18.js', '/dashboard18.css', '/motion18.js', '/agartuu-motion18.css', '/profile12.js', '/sync73.js', '/pwa.js', '/role14.js', '/math-render.js', '/assets/katex.js', '/assets/jsqr.js',
  '/lesson-book.css', '/lesson-book.js', '/subject-chapters-stem.js', '/subject-chapters-humanities.js', '/subject-chapters-languages.js', '/ort-deep-lessons.js',
  '/subject15.js','/subject-studio23.js', '/subject-theory.js', '/subject-lessons-stem.js', '/subject-lessons-humanities.js', '/subject-lessons-languages.js', '/subject-number-practice.js', '/subject-syllabus17.js', '/subject-foundations21.js', '/subject-practice213.js', '/subject-practice214.js', '/subject23.js','/subject31.js','/subject32.js','/subject33.js','/subject-additions33.js','/replay23.js', '/subject15-bank.js', '/questions.js', '/ort_sections.js', '/ort_columns.js', '/ort_extra_bank.js', '/ort_topic_bank.js', '/ort_lang_bank.js',
  '/topics.js', '/topics14.js', '/curriculum16.js', '/curriculum193.js', '/bank7.js', '/bank_core.js', '/ru-bank72.js', '/scratch13.js', '/platform-upgrade.js', '/legacy-archive17.js', '/practice-exposure194.js', '/managed-practice17.js', '/ort191-math.js', '/ort192-math.js', '/ort193-questions.js', '/ort194-questions.js', '/ort194-rotation.js', '/ort1942-ky.js', '/ort213-practice.js', '/ort214-math.js', '/ort214-kyrgyz.js', '/ort215-math.js', '/ort215-kyrgyz.js', '/ort216-math.js', '/ort216-kyrgyz.js', '/ort217-math.js', '/ort217-kyrgyz.js', '/ort217b-math.js', '/ort217b-verbal.js', '/ort217c-math.js', '/ort217c-verbal.js', '/ort217d-math.js', '/ort217d-verbal.js', '/ort217e-reading.js', '/ort217f-math.js', '/ort217f-verbal.js','/ort23.js','/ort25.js','/ort25-reading.js','/ort26.js', '/question-format1942.js', '/answer-explanation1944.js', '/answer-review1944.js', '/ort1944-explanations.js', '/ort1945-comparisons.js', '/ort1945-mathematics.js', '/ort1945-verbal.js', '/ort1945-reading.js', '/ort1945-grammar.js', '/ceatm192.js', '/question-selection19.js',
  '/topics-app.js', '/ort-lessons193.js', '/topic-learning193.js', '/topic-visual193.js', '/topic-catalog17.js', '/topic-worked17.js', '/topic-titles-ru17.js', '/topic-catalog17.css', '/guide12.js', '/guide-workshop.js', '/guide-progress17.js', '/catalog16.js', '/university-data17.js', '/university-registry17.js', '/university-verified17.js', '/university.js', '/logic-page14.js', '/logic13.js', '/sudoku17.js',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-192.png', '/icons/maskable-512.png', '/icons/agartuu-logo.png', '/icons/google-sign-in.svg', '/icons/agartuu-winter.png', '/icons/agartuu-standard-192.png', '/icons/agartuu-standard-512.png', '/icons/agartuu-winter-192.png', '/icons/agartuu-winter-512.png'
]);

const DOCUMENTS = new Set([...PUBLIC].filter(path => path === '/' || path.endsWith('.html')));
const CORE = new Set([
  '/premium31.js', '/premium31.css', '/artwork/tian31.webp',
  '/fonts/manrope-latin-wght-normal.woff2', '/fonts/manrope-cyrillic-wght-normal.woff2', '/fonts/manrope-cyrillic-ext-wght-normal.woff2',
  '/brand21.js', '/icons/agartuu-standard.png', '/exam21.css', '/exam21.js', '/short-result213.js', '/winter21.css', '/winter21.js', '/index.html', '/i18n181.js', '/footer-contacts.js', '/mobile181.js', '/mobile181.css', '/agartuu-theme.css', '/premium-shell17.css', '/education14.css', '/premium15.css', '/classic-home.css',
  '/profile12.js', '/sync73.js', '/premium15.js', '/navigation16.js','/cabinet23.js', '/dashboard14.js', '/dashboard18.js', '/dashboard18.css', '/motion18.js', '/agartuu-motion18.css', '/pwa.js',
  '/manifest.webmanifest', '/icons/agartuu-app22-192.png', '/icons/agartuu-app22-512.png',
  '/icons/agartuu-app22-maskable-192.png', '/icons/agartuu-app22-maskable-512.png', '/icons/agartuu-app22-apple.png',
  // The first ORT visit can load before this worker controls the page.
  // Preload its shell and dependencies so an in-progress test can still reopen offline.
  '/ort-platform.html', '/agartuu16.css', '/education-stage2.css', '/ort7.css', '/pro13.css', '/styles.css',
  '/questions.js', '/ort_sections.js', '/ort_columns.js', '/ort_extra_bank.js', '/ort_topic_bank.js', '/ort_lang_bank.js',
  '/topics.js', '/bank7.js', '/topics14.js', '/curriculum16.js', '/curriculum193.js', '/bank_core.js', '/ru-bank72.js', '/scratch13.js',
  '/legacy-archive17.js', '/practice-exposure194.js', '/managed-practice17.js', '/ort191-math.js', '/ort192-math.js', '/ort193-questions.js', '/ort194-questions.js', '/ort194-rotation.js', '/ort1942-ky.js', '/ort213-practice.js', '/ort214-math.js', '/ort214-kyrgyz.js', '/ort215-math.js', '/ort215-kyrgyz.js', '/ort216-math.js', '/ort216-kyrgyz.js', '/ort217-math.js', '/ort217-kyrgyz.js', '/ort217b-math.js', '/ort217b-verbal.js', '/ort217c-math.js', '/ort217c-verbal.js', '/ort217d-math.js', '/ort217d-verbal.js', '/ort217e-reading.js', '/ort217f-math.js', '/ort217f-verbal.js','/ort23.js','/ort25.js','/ort25-reading.js','/ort26.js', '/question-format1942.js', '/answer-explanation1944.js', '/answer-review1944.js', '/ort1944-explanations.js', '/ort1945-comparisons.js', '/ort1945-mathematics.js', '/ort1945-verbal.js', '/ort1945-reading.js', '/ort1945-grammar.js', '/ceatm192.js', '/question-selection19.js',
  '/learning20.html', '/learning20.js', '/learning20.css', '/ai-entry20.js',
  '/smart-study-core.js', '/assets/katex.js', '/math-render.js', '/platform-upgrade.js', '/role14.js',
  '/topics.html', '/topics.css', '/lesson-book.css', '/topic-catalog17.css', '/lesson-book.js',
  '/ort-deep-lessons.js', '/topic-worked17.js', '/topic-catalog17.js', '/topic-titles-ru17.js',
  '/ort-lessons193.js', '/topic-learning193.js', '/topic-visual193.js', '/topics-app.js']);

const versioned = path => (INSTALL_ICONS.has(path) || /\.(css|js)$/.test(path)) ? path + '?v=' + RELEASE : path;

function valid(response, path) {
  if (!response?.ok || response.redirected || response.headers.get('X-AGARTUU-Release') !== RELEASE) return false;
  const type = response.headers.get('Content-Type') || '';
  if (DOCUMENTS.has(path)) return type.startsWith('text/html');
  if (path.endsWith('.glb')) return type.startsWith('model/gltf-binary');
  if (path.endsWith('.css')) return type.startsWith('text/css');
  if (path.endsWith('.js')) return /^(?:text|application)\/(?:java|ecma)script/i.test(type);
  if (/\.(ico|png|svg|webp)$/.test(path)) return type.startsWith('image/');
  if (path.endsWith('.woff2')) return type.startsWith('font/woff2');
  return type.startsWith('application/manifest+json') || type.startsWith('application/json');
}

async function preload(cache, path) {
  const key = versioned(path);
  const response = await fetch(new Request(key, { credentials: 'omit', cache: 'reload' }));
  if (!valid(response, path)) throw new Error('AGARTUU cache: ' + path);
  await cache.put(key, response);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([...CORE].map(path => preload(cache, path)));
  })());
});
self.addEventListener('message', event => {
  if (event.source?.type === 'window' && event.data?.type === 'AGARTUU_ACTIVATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith('ort-math-lab-agartuu-') && key !== CACHE).map(key => caches.delete(key)))
  ).then(() => self.clients.claim()));
});

async function navigate(request, path) {
  const key = path === '/' ? '/index.html' : path;
  const cache = await caches.open(CACHE);
  const fallback = async () => {
    const saved = await cache.match(key);
    return valid(saved, key) ? saved : null;
  };
  try {
    // Public page shells are fetched without account cookies. Private pages and APIs bypass the worker.
    const response = await fetch(new Request(request.url, { credentials:'omit', cache:'no-store' }));
    if (valid(response, path)) await cache.put(key, response.clone());
    if (response.status < 500) return response;
    return await fallback() || response;
  } catch {
    return await fallback() || new Response('Интернет жок. Алгач онлайн ач.', { status: 503 });
  }
}

async function asset(request, path, cacheFirst) {
  const cache = await caches.open(CACHE);
  const key = versioned(path);
  if (cacheFirst) {
    const saved = await cache.match(key);
    if (valid(saved, path)) return saved;
  }
  try {
    const response = await fetch(path === '/manifest.webmanifest' ? new Request(request, { cache:'no-store' }) : request);
    if (valid(response, path)) {
      await cache.put(key, response.clone());
      return response;
    }
    // A still-active previous worker must not mask the browser's manifest update.
    if (path==='/manifest.webmanifest' && response.ok && /application\/(manifest\+)?json/.test(response.headers.get('Content-Type')||'')) return response;
    // Do not mix old HTML with assets from a newly deploying server when a matching copy exists.
    const saved = await cache.match(key);
    return valid(saved, path) ? saved : (cacheFirst ? Response.error() : response);
  } catch (error) {
    const saved = await cache.match(key);
    if (valid(saved, path)) return saved;
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const path = url.pathname;
  if (request.method !== 'GET' || url.origin !== self.location.origin || !PUBLIC.has(path)) return;
  if (request.mode === 'navigate' && DOCUMENTS.has(path)) {
    const subjectLink = path === '/subject15.html' && /^\?subject=(math|physics|chemistry|biology|history|english|kyrgyz|russian|geography)$/.test(url.search);
    const roomLink = path === '/join.html' && /^\?room=[A-HJ-NP-Z2-9]{5}$/i.test(url.search);
    const similarLink = path === '/topics.html' && /^\?from=[A-Za-z0-9_-]{1,120}&language=(ky|ru)$/u.test(url.search);
    const setupLink = path === '/ort-platform.html' && /^\?mode=(?:short|practice|full)(&section=[A-E])?$/.test(url.search);
    if (!url.search || setupLink || subjectLink || roomLink || similarLink) event.respondWith(navigate(request, path));
    return;
  }
  if (DOCUMENTS.has(path)) return;
  const matchesRelease = url.search === '?v=' + RELEASE && (path.startsWith('/artwork/atlas27-') || INSTALL_ICONS.has(path) || /\.(css|js)$/.test(path));
  if (!url.search || matchesRelease || path==='/manifest.webmanifest' && url.search===('?v='+RELEASE)) event.respondWith(asset(request, path, matchesRelease));
});
