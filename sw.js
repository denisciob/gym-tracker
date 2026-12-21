/* Offline support. Raise VERSION whenever any file of the app changes, so phones fetch the new one. */
const VERSION = 'v19';
const APP = 'gt-app-' + VERSION, PHOTOS = 'gt-photos';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/data/exercises.js', 'js/data/exercise-text.js', 'js/data/foods.js', 'js/data/reference.js', 'js/data/supplements.js', 'js/data/programs.js',
  'js/core.js', 'js/engine.js', 'js/nutrition.js', 'js/charts.js', 'js/ui.js', 'js/screen-today.js', 'js/screen-train.js', 'js/screen-workout.js', 'js/screen-progress.js', 'js/screen-fuel.js', 'js/screen-me.js', 'js/calendar.js', 'js/app.js', 'js/demo.js', 'js/vendor/html5-qrcode.min.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gt-app-') && k !== APP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // food search goes straight to the internet
  if (u.pathname.includes('/img/ex/')) { // exercise photos: kept after the first view
    e.respondWith(caches.open(PHOTOS).then(async (c) => { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
