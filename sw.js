/* Keeps the app page (never family data) on the phone, so it opens at once, also without internet.
   Change V with every new version of the app: that, and only that, brings the new files to everybody's phone, all of them together. */
const V = 'ft-22', FILES = ['./', 'index.html', 'app.css', 'config.js', 'core.js', 'base.js', 'tree.js', 'views.js', 'keep.js', 'ways.js', 'print.js', 'share.js', 'with.js', 'video.js', 'today.js', 'tour.js', 'pages.js', 'papers.js', 'lock.js', 'app.js', 'whole.js', 'manifest.webmanifest', 'icon-192.png', 'fonts/messiri-latin-700-normal.woff2', 'fonts/mukta-latin-400-normal.woff2', 'fonts/mukta-latin-700-normal.woff2'];
/* no-cache: asks "is mine still right?" for each file, so what the page has just fetched is not sent a second time */
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => skipWaiting())));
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
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.apk')) return;
  const v = /\/film\/([\w-]+)$/.exec(u.pathname); if (v) { e.respondWith(film(e, v[1])); return; }
  e.respondWith((async () => {
    const all = await caches.open(V), hit = await all.match(e.request, { ignoreSearch: true }), conf = u.pathname.endsWith('/config.js');
    /* what is on the phone is used at once. Nothing is asked again until V changes */
    if (hit && !conf) return hit;
    const was = hit && await hit.clone().text(), net = fetch(e.request, { cache: 'no-cache' }).then(async r => {
      if (!r.ok) return r; await all.put(e.request, r.clone());
      /* only the address of the family's script is looked up each time, in the background. If it moved, the page starts again with the new one */
      if (conf && hit && await r.clone().text() !== was) for (const w of await clients.matchAll({ type: 'window' })) w.postMessage({ moved: true });
      return r;
    });
    if (!hit) return net; e.waitUntil(net.catch(() => { })); return hit;
  })());
});
