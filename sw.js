'use strict';
// Cache only public static practice assets. Never cache API, auth, account pages or arbitrary responses.
const CACHE_NAME='ort-math-lab-agartuu-15-beta-2-ui';
const CORE=['/','/index.html','/education14.css','/premium15.css','/premium15.js','/dashboard14.js','/profile12.js','/sync73.js','/pwa.js','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/maskable-192.png','/icons/maskable-512.png','/icons/agartuu-logo.png','/subject15.html','/subject15.js','/subject15-bank.js','/business15.css','/topics.html','/topics.js','/topics-app.js','/role14.js','/topics14.js','/topics.css','/bank7.js','/bank_core.js','/styles.css','/ort7.css','/ort_columns.js','/ort_sections.js','/ort_extra_bank.js','/ort_topic_bank.js','/ort_lang_bank.js','/questions.js','/logic14.html','/logic-page14.js','/logic13.js','/logic-game13.js','/pro13.css','/study-guide.html','/guide12.js'];
const allowed=new Set(CORE);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ort-math-lab-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!allowed.has(u.pathname)||u.search)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(async()=>await caches.match(u.pathname)||new Response('Интернет жок. Алгач онлайн ач.',{status:503})));return;}
 e.respondWith(caches.match(u.pathname).then(c=>c||fetch(r)));
});
