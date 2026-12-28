// Service worker: cache vo ung dung (giao dien) de mo nhanh; nhac va API luon lay online.
const CACHE = 'soundwave-v5-next1';
const SHELL = ['/', '/static/app.css', '/static/app.js', '/static/extras.js', '/static/extras.css', '/static/fx.js', '/static/search.js', '/static/studio-engine.js', '/static/studio.js', '/static/studio-audio.js', '/static/cover.js', '/static/create.js', '/static/create.css', '/static/spotify.css', '/static/shell.js', '/static/plus.js', '/static/plus.css', '/static/studio-fl.js', '/static/studio-fl.css', '/static/mvmaker.js', '/static/next.css', '/static/next-core.js', '/static/next-skins.js', '/static/next-links.js', '/static/next-ai.js', '/static/next-mv.js', '/static/icon.svg', '/manifest.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/media/') || u.pathname.startsWith('/auth/')) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
