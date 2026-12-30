/* Keeps the app page (never family data) on the phone, so it opens without internet. */
const V = 'ft-20', FILES = ['./', 'index.html', 'app.css', 'config.js', 'core.js', 'base.js', 'tree.js', 'views.js', 'print.js', 'share.js', 'with.js', 'video.js', 'today.js', 'tour.js', 'pages.js', 'papers.js', 'lock.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'fonts/messiri-latin-700-normal.woff2', 'fonts/mukta-latin-400-normal.woff2', 'fonts/mukta-latin-700-normal.woff2', 'fonts/mukta-devanagari-400-normal.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil((async () => {
  let unset = false; /* a copy saved before the app was connected still says "being set up": reload it once */
  for (const k of await caches.keys()) if (k !== V) { const c = await (await caches.open(k)).match('config.js'); if (c && /api: ''/.test(await c.text())) unset = true; await caches.delete(k); }
  await clients.claim(); if (unset) for (const w of await clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => { }); /* not awaited: the reload itself waits for this step to end */
})()));
/* a video being watched: the page itself fetches each piece (after the family's script checked who asks), this only passes it to the player. Nothing is kept here */
async function film(e, key) {
  const m = /bytes=(\d*)-(\d*)/.exec(e.request.headers.get('range') || '') || [], from = +(m[1] || 0), page = await clients.get(e.clientId || e.resultingClientId); if (!page) return new Response('', { status: 404 });
  const a = await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = x => r(x.data); page.postMessage({ film: key, from, to: m[2] ? +m[2] : null }, [c.port2]); setTimeout(r, 120000); });
  return a && a.d && a.d.byteLength ? new Response(a.d, { status: 206, headers: { 'Content-Type': a.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'Content-Length': String(a.d.byteLength), 'Content-Range': `bytes ${from}-${from + a.d.byteLength - 1}/${a.size}` } }) : new Response('', { status: a && a.gone ? 404 : 503 });
}
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.apk')) return; const v = /\/film\/([\w-]+)$/.exec(u.pathname); if (v) { e.respondWith(film(e, v[1])); return; } if (u.pathname.endsWith('/config.js')) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => { const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }); if (hit) { e.waitUntil(net.catch(() => { })); return hit; } return net; })); });
