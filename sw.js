/* Offline support. Raise VERSION whenever any file of the app changes, so phones fetch the new one. */
const VERSION = 'v24';
const APP = 'gt-app-' + VERSION, PHOTOS = 'gt-photos', STATE = 'gt-state';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/data/exercises.js', 'js/data/exercise-text.js', 'js/data/foods.js', 'js/data/reference.js', 'js/data/supplements.js', 'js/data/programs.js',
  'js/core.js', 'js/engine.js', 'js/nutrition.js', 'js/charts.js', 'js/ui.js', 'js/screen-today.js', 'js/screen-train.js', 'js/screen-workout.js', 'js/screen-progress.js', 'js/screen-fuel.js', 'js/screen-me.js', 'js/notify.js', 'js/app.js', 'js/demo.js', 'js/vendor/html5-qrcode.min.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gt-app-') && k !== APP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); if (e.data === 'show-day') e.waitUntil(showDay()); if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); });
/* Morning notification: the push carries no plan, the texts per weekday were stored by js/notify.js. It must always show something. */
async function showDay(pushed) {
  let x = null; try { const c = await caches.open(STATE), r = await c.match('days'); if (r) x = (await r.json())[(new Date().getDay() + 6) % 7]; if (pushed) await c.put('last', new Response(String(Date.now()))); } catch (e) {}
  return self.registration.showNotification(x ? x.t : 'Gym Tracker', { body: x ? x.b : 'Open the app to see today\u2019s workout.', icon: 'icons/icon-192.png', tag: 'gym-day' });
}
self.addEventListener('push', (e) => e.waitUntil(showDay(true)));
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((c) => c.url.startsWith(self.registration.scope)); return w ? w.focus() : self.clients.openWindow('./#/today'); })); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // food search goes straight to the internet
  if (u.pathname.includes('/img/ex/')) { // exercise photos: kept after the first view
    e.respondWith(caches.open(PHOTOS).then(async (c) => { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.pathname.includes('/designs/')) { // trial copies in other designs: newest first, the saved one without internet
    e.respondWith(caches.open('gt-designs').then(async (c) => { try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (x) { return (await c.match(e.request, { ignoreSearch: true })) || Response.error(); } }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
