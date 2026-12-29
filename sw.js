/* Keeps the app page (never family data) on the phone, so it opens without internet. */
const V = 'ft-10', FILES = ['./', 'index.html', 'app.css', 'config.js', 'core.js', 'base.js', 'tree.js', 'pages.js', 'lock.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'fonts/mukta-latin-400-normal.woff2', 'fonts/mukta-latin-700-normal.woff2', 'fonts/mukta-devanagari-400-normal.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil((async () => {
  let unset = false; /* a copy saved before the app was connected still says "being set up": reload it once */
  for (const k of await caches.keys()) if (k !== V) { const c = await (await caches.open(k)).match('config.js'); if (c && /api: ''/.test(await c.text())) unset = true; await caches.delete(k); }
  await clients.claim(); if (unset) for (const w of await clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => { }); /* not awaited: the reload itself waits for this step to end */
})()));
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.apk')) return; if (u.pathname.endsWith('/config.js')) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => { const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }); if (hit) { e.waitUntil(net.catch(() => { })); return hit; } return net; })); });
