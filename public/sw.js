// Mehrab offline support.
// - App shell pages are cached on install, so prayer times work offline after the first visit.
// - Every page or file you open (surahs, notes, fonts) is cached as you go.
const VERSION = 'mehrab-v3';
const SHELL = ['/', '/offline/', '/quran/', '/timetable/', '/settings/', '/bookmarks/', '/about/', '/manifest.webmanifest', '/icons/icon.svg'];

// Cache the shell pages plus every script, stylesheet and font they use, so the site works offline
// after a single visit.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    const assets = new Set();
    const find = (text) => { for (const m of text.matchAll(/\/_astro\/[^"'()\s>]+/g)) assets.add(m[0]); };
    for (const page of SHELL.filter((p) => p.endsWith('/'))) find(await (await cache.match(page)).text());
    for (const css of [...assets].filter((a) => a.endsWith('.css'))) {
      try { find(await (await fetch(css)).text()); } catch {}
    }
    // Only woff2 fonts are needed by browsers that run service workers.
    await cache.addAll([...assets].filter((a) => !a.endsWith('.woff')));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Hashed build assets and fonts never change: cache first.
  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }
  // Pages and data: network first (fresh content), fall back to cache when offline.
  e.respondWith(
    fetch(req)
      .then((res) => put(req, res))
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/offline/') : Response.error()))),
  );
});

function put(req, res) {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(req, copy));
  }
  return res;
}
