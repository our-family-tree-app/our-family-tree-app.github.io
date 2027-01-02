/* Small helpers: building the page (always as plain text), icons, storage on the phone, calls to the script. */
'use strict';
const S = { data: null, ix: null, tab: 'home', view: 'tree', as: null, focus: null, open: new Set(), online: navigator.onLine !== false, demo: null };
const CFG = window.FT_CONFIG || { api: '' };

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : e.style[s] = v[s];
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') e[k] = v;
    else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
function add(e, kids) { for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k)); return e; }
const ICONS = {
  pin: 'M12 21c-4.500-5-7-8.200-7-11.500a7 7 0 0 1 14 0c0 3.300-2.500 6.500-7 11.500zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', book: 'M4 5c3-1 5.500-1 8 1 2.500-2 5-2 8-1v13c-3-1-5.500-1-8 1-2.500-2-5-2-8-1zM12 6v13', bag: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', drop: 'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z', chat: 'M12 4a8 8 0 0 0-7 12l-1 4 4-1a8 8 0 1 0 4-15z', text: 'M2.500 18l5-12 5 12M4.300 14h6.400M14.500 18l3.300-8 3.300 8M15.700 15.300h4.200', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6', photos: 'M3 8h14v12H3zM7 8V4h14v12h-4M3 17l4-4 4 4 2-2 4 4',
  print: 'M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7zM17 11h.01', save: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  tree: 'M12 4v5M5 20v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M12 9v11', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', time: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  more: 'M5 12h.01M12 12h.01M19 12h.01', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', edit: 'M4 20l1-5L16 4l4 4L9 19z',
  music: 'M9 18V5l12-2v13M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', play: 'M7 5l12 7-12 7z', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', file: 'M6 3h8l4 4v14H6zM14 3v4h4', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', check: 'M5 13l5 5L20 7', cake: 'M4 20h16v-8H4zM4 15c3 2 5-2 8 0s5-2 8 0M12 12V8M12 5v.01', ring: 'M9 9a6 6 0 1 0 0 11 6 6 0 0 0 0-11zM15 9a6 6 0 1 1 0 11', lamp: 'M4 15c2 5 14 5 16 0zM12 12c-3-3 0-5 0-8 0 3 3 5 0 8z', eye: 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', share: 'M18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8.6 10.6l6.8-3.6M8.6 13.4l6.8 3.6', heart: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z', video: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', wheel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v6M4.500 16.500l5-3M19.500 16.500l-5-3', homes: 'M3 11l5-5 5 5v8H3zM13 13l4-4 4 4v6h-8M7 19v-4h2v4', star: 'M12 2l2.900 4.900H20v5.100l2 0-4 4v4h-4.100L12 22l-1.900-2H6v-4l-4-4 4-0V6.900h5.100z', quiz: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 16.500v.01', shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4', people: 'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5.500a3 3 0 0 1 0 6M18 14.500c2.300.8 3.500 2.600 3.500 5.500', person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.500 21c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7', except: 'M10 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 21c0-4.500 3-7 7-7M16 15l5 5M21 15l-5 5', only: 'M10 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 21c0-4.500 3-7 7-7M14.500 18l2.500 2.500 4.500-5', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', pause: 'M8 5v14M16 5v14', ask: 'M4 5h16v11H11l-4 4v-4H4zM9.500 9a2.500 2 0 1 1 3.500 1.800c-.7.3-1 .6-1 1.200M12 13.500v.01', phone: 'M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4c0 1.700-1.300 3-3 3C10 20.500 3.500 14 3 6c0-1.700 1.300-3 3-3z', palette: 'M12 3a9 9 0 0 0 0 18c2 0 2-1.500 1.300-2.500-.8-1.300 0-2.500 1.700-2.500h2c2.500 0 4-1.500 4-4 0-5-4-9-9-9zM7.500 11v.01M10.500 7.500v.01M15 7.500v.01', bulb: 'M9 18h6M10 21h4M8.500 15c-2-1.300-3-3.200-3-5.500a6.500 6.500 0 0 1 13 0c0 2.300-1 4.200-3 5.500z', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  id: 'M3 5h18v14H3zM8.5 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5.500 16.500c.5-1.600 1.600-2.300 3-2.300s2.500.7 3 2.300M14.500 10h4M14.500 14h4',
  bank: 'M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18M4 17h16',
  car: 'M3 16v-4l2.500-.8L7.500 7h9l2 4.200L21 12v4h-2.200M15 16H9M5.200 16H3M7.100 14.200a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800zM16.900 14.200a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800zM6 11h12',
  cap: 'M2 9l10-5 10 5-10 5zM6 11.500V16c3.500 3 8.500 3 12 0v-4.500M21 9.500V15',
  vote: 'M4 12h16v8H4zM8 12V4h8v8M10.200 8l1.300 1.300L14 6.700M8 16h8',
  finger: 'M5.500 16.500c.8-2 1-3.500 1-5.300a5.500 5.500 0 0 1 9.300-4M17.300 9.500c.5 2.800.2 6-.8 9M9.300 19.500c1-2.500 1.500-5 1.500-8.200a1.300 1.300 0 0 1 2.600 0c0 3.400-.4 6.300-1.500 9.200M4 9.500A8.300 8.300 0 0 1 12 3.500a8.300 8.300 0 0 1 8.200 7.800c0 1.700 0 3.200-.3 4.700',
  cal: 'M4 6h16v14H4zM4 10.500h16M8 3.500V8M16 3.500V8M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM13.500 8H16v2.500M8 13.500V16h2.500M13.500 13.500H16V16h-2.500z'
};
function svg(tag, at) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; }
function icon(n) { const s = svg('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.append(svg('path', { d: ICONS[n] })); if (n === 'more' || n === 'grip') s.style.strokeWidth = 3.4; if (n === 'palette' || n === 'quiz') s.style.strokeLinecap = 'round'; return s; }
/* the app's own mark: a row of brothers and sisters under one couple */
function mark(color) {
  const s = svg('svg', { class: 'mark', viewBox: '0 0 120 84', 'aria-hidden': 'true' });
  s.append(svg('path', { d: 'M46 16h28M60 16v26M14 60V42h92v18M45 60V42M75 60V42', fill: 'none', stroke: color || '#e5ab3d', 'stroke-width': 4 }));
  [[44, 16, 12, '#fff'], [76, 16, 12, '#fff'], [14, 64, 12, '#e5ab3d'], [45, 64, 12, '#e47a6b'], [75, 64, 12, '#7fd0b4'], [106, 64, 12, '#9db4f0']].forEach(c => s.append(svg('circle', { cx: c[0], cy: c[1], r: c[2], fill: c[3], stroke: color || '#06382c', 'stroke-width': 3 })));
  return s;
}
const uid = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches; /* people who asked their phone for less movement get none */
const buzz = n => { try { navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate(n || 10); } catch (e) { } };
const btn = (label, fn, cls, ic) => h('button', { type: 'button', cls: 'btn ' + (cls || ''), onclick: fn }, ic && icon(ic), label);

/* ---------- storage on this phone ---------- */
const DB = (() => {
  let db, mem = {};
  const open = () => db || (db = new Promise(r => { try { const q = indexedDB.open('family-tree' + (CFG.demo ? '-preview' : ''), 1); q.onupgradeneeded = () => { q.result.createObjectStore('kv'); q.result.createObjectStore('queue', { keyPath: 'id' }); }; q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } }));
  const run = async (st, mode, f, fallback) => { const d = await open(); if (!d) return fallback(); return new Promise(r => { try { const q = f(d.transaction(st, mode).objectStore(st)); q.onsuccess = () => r(q.result); q.onerror = () => r(fallback()); } catch (e) { r(fallback()); } }); };
  return {
    get: k => run('kv', 'readonly', s => s.get(k), () => mem[k]), set: (k, v) => { mem[k] = v; return run('kv', 'readwrite', s => s.put(v, k), () => { }); }, del: k => { delete mem[k]; return run('kv', 'readwrite', s => s.delete(k), () => { }); },
    queue: () => run('queue', 'readonly', s => s.getAll(), () => Object.values(mem.q || {})), qput: o => run('queue', 'readwrite', s => s.put(o), () => { (mem.q = mem.q || {})[o.id] = o; }), qdel: id => run('queue', 'readwrite', s => s.delete(id), () => { if (mem.q) delete mem.q[id]; }),
    clear: async () => { mem = {}; await run('kv', 'readwrite', s => s.clear(), () => { }); await run('queue', 'readwrite', s => s.clear(), () => { }); }
  };
})();

/* ---------- colours: the family's choice, or this person's own on this phone ---------- */
const COLOURS = [['green', 'Emerald and gold', '#0a5a48', '#e5ab3d'], ['maroon', 'Maroon and marigold', '#861f41', '#f3a71b'], ['blue', 'Blue and gold', '#1f3f8a', '#f0b13c'], ['plum', 'Plum and gold', '#5f2a75', '#ecae45']];
/* the made-up family lives at the same address, so its choices get names of their own and never touch the real ones */
const ownKey = k => (CFG.demo ? 'look.' : '') + k;
const own = (k, v) => { k = ownKey(k); try { if (v === undefined) return localStorage.getItem(k) || ''; v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { return ''; } };
function paintColours(family) {
  if (family !== undefined) own('familyColour', family); const c = own('colour') || own('familyColour') || 'green', d = document.documentElement, l = own('light'); d.dataset.color = COLOURS.some(x => x[0] === c) ? c : 'green'; if (l) d.dataset.theme = l; else delete d.dataset.theme; if (own('size')) d.dataset.size = own('size'); else delete d.dataset.size;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = COLOURS.find(x => x[0] === d.dataset.color)[2];
}
paintColours();

/* ---------- calls: at most two at once, with growing waits ---------- */
let busy = 0; const waiting = [];
async function slot() { if (busy >= 2) await new Promise(r => waiting.push(r)); busy++; }
function free() { busy--; const n = waiting.shift(); if (n) n(); }
class ApiError extends Error { constructor(r) { super(r.msg); this.code = r.code; this.more = r.more; } }
const SAFE = new Set(['load', 'peek', 'language', 'photo.get', 'photo.put', 'photo.file', 'history', 'export', 'backup.list', 'save', 'chores', 'signout', 'audience', 'share.peek', 'share.open', 'share.file', 'video.start', 'video.part', 'video.put', 'video.get', 'space', 'love', 'see.ask']);
const LOOK = new Set(['load', 'photo.get', 'video.get', 'signout', 'checkPin']); /* all that is allowed while an Admin looks at the app as someone else */
async function api(op, args, quick) {
  if (S.as && !LOOK.has(op)) throw new ApiError({ code: 'look', msg: 'You are only looking. Tap Stop at the top to go back to your own view.' });
  const token = S.token, body = Object.assign({ op, token }, args); if (op === 'save') body.rid = uid();
  await slot();
  try {
    for (let n = 0; ; n++) {
      let r;
      try {
        if (CFG.local) r = await CFG.local(body);
        else {
          const c = new AbortController(), t = setTimeout(() => c.abort(), /^(photo|video)|papers\.(add)?file|share\.file|import|export|backup/.test(op) ? 120000 : 45000);
          try { const f = await fetch(CFG.api, { method: 'POST', body: JSON.stringify(body), credentials: 'omit', redirect: 'follow', signal: c.signal }); r = await f.json(); } finally { clearTimeout(t); }
        }
        setOnline(true);
      } catch (e) { r = { ok: false, code: 'offline', msg: 'No connection. Please check your internet and try again.' }; }
      if (r.ok) return r.r;
      if (r.code === 'signin' && token && token === S.token) { await forget(); start('Please sign in again.'); throw new ApiError(r); }
      const again = r.code === 'busy' || (r.code === 'offline' || r.code === 'server') && SAFE.has(op);
      if (!again || quick || n >= 3) { if (r.code === 'offline') setOnline(false); throw new ApiError(r); }
      body.again = true; await new Promise(z => setTimeout(z, 700 * 2 ** n + Math.random() * 400));
    }
  } finally { free(); }
}
function setOnline(v) { if (S.online !== v) { S.online = v; if (S.data) drawStrip(); if (v && S.data) runQueue(); } }

/* ---------- photos ---------- */
const urls = new Map(), want = new Set(), waitingImg = new Map(); let wantTimer;
function toBlob(f) { const b = atob(f.d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: f.m }); }
async function thumb(id) {
  if (urls.has(id)) return urls.get(id);
  const c = await DB.get('t' + id); if (c) { const u = URL.createObjectURL(c); urls.set(id, u); return u; }
  return new Promise(r => { if (!waitingImg.has(id)) waitingImg.set(id, []); waitingImg.get(id).push(r); want.add(id); clearTimeout(wantTimer); wantTimer = setTimeout(fetchThumbs, 40); });
}
async function fetchThumbs() {
  while (want.size) {
    const ids = [...want].slice(0, 20); ids.forEach(i => want.delete(i)); let files = {};
    try { files = (await api('photo.get', { ids })).files; } catch (e) { }
    ids.forEach(id => { let u = null; if (files[id]) { const b = toBlob(files[id]); DB.set('t' + id, b); u = URL.createObjectURL(b); urls.set(id, u); } (waitingImg.get(id) || []).forEach(r => r(u)); waitingImg.delete(id); });
  }
}
async function full(id) { const k = 'f' + id; if (urls.has(k)) return urls.get(k); const f = (await api('photo.get', { ids: [id], size: 'full' })).files[id]; if (!f) return null; const b = toBlob(f), u = URL.createObjectURL(b); urls.set(k, u); return u; }
function img(id, alt) { const i = h('img', { alt: alt || '', cls: 'ph', decoding: 'async' }), now = urls.get(id); if (now) { i.src = now; return i; } i.classList.add('wait'); thumb(id).then(u => { if (u) { i.onload = () => i.classList.remove('wait'); i.src = u; } }); return i; }

const initials = p => { const w = p.name.replace(/[^\p{L}\p{N}\p{M}\s.]/gu, '').split(/\s+/).filter(Boolean); if (!w.length) return '?'; const f = x => Array.from(x)[0].toUpperCase(); return w.length === 1 ? f(w[0]) : f(w[0]) + (/^\d/.test(w[w.length - 1]) ? w[w.length - 1].slice(0, 3) : f(w[w.length - 1])); };
const shown = p => (p.deceased ? 'Late ' : '') + p.name;
const P = id => S.ix.p[id];
/* one colour per branch: golden-angle steps never repeat closely, however many branches there are */
function hue(i) { return [18, 200, 145, 275, 60, 330, 175, 240, 100, 300][i % 10] + Math.floor(i / 10) * 13; }
function color(id) { const b = S.ix.branch[id]; return b == null ? null : `light-dark(oklch(.5 .125 ${hue(b)}),oklch(.71 .115 ${hue(b)}))`; }
/* for writing on top of a branch colour, and for large areas in that colour */
const ONC = 'light-dark(#fff,#0e1815)'; function deep(id) { const b = S.ix.branch[id]; return b == null ? null : `light-dark(oklch(.47 .115 ${hue(b)}),oklch(.38 .085 ${hue(b)}))`; }
/* who has no photo gets a small drawn picture: man or woman, child, grown-up or elder, as far as this reader may know it. Or the first letters, if this person likes those better */
const grand = id => Core.kidsOf(S.ix, id).some(k => Core.kidsOf(S.ix, k.id).length);
function looks(p) {
  const g = p.gender === 'm' || p.gender === 'f' ? p.gender : 'o', to = p.deceased ? p.death && p.death.y : new Date().getFullYear(), age = p.birth && p.birth.y && to ? to - p.birth.y : null;
  return g === 'o' ? g : age == null ? g + (p.minor ? 1 : grand(p.id) ? 3 : 2) : age < 2 ? 'b' : g + (age < 13 ? 1 : age < 60 ? 2 : 3);
}
const letters = () => own('faces') === 'letters';
/* the class and the inside of a face, for the tree and for everything else */
function faceOf(p, plain) { const pic = p.photo && !plain, l = letters(); return ['face' + (l || pic && urls.has(p.photo) ? '' : ' av av-' + looks(p)), pic ? img(p.photo) : l ? initials(p) : null]; }
function face(id, r, plain) { const p = P(id), c = color(id), f = faceOf(p, plain); return h('span', { cls: f[0], style: { '--c': p.deceased ? null : c, '--r': r ? r + 'px' : null }, 'aria-hidden': 'true' }, f[1]); }
function pill(id) { const n = S.ix.num[id]; return n ? h('span', { cls: 'pill', style: { '--c': color(id), '--cn': ONC } }, n) : null; }
function life(p) { const b = p.birth ? Core.dateText({ q: p.birth.q === 'about' ? 'about' : 'year', y: p.birth.y }) : '', d = p.death ? Core.dateText({ q: p.death.q === 'about' ? 'about' : 'year', y: p.death.y }) : ''; return p.deceased ? (b || d ? (b || '?') + ' to ' + (d || '?') : '') : b ? 'born ' + b : ''; }
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
/* someone who gets only a part of our family */
const few = () => me().role === 'guest' || isRel() && !!me().sees;
/* they may get only some of a row of brothers and sisters. Certainly complete: rows of their own relatives, and of their husband or wife */
const wholeRow = u => u.kids.every(k => !P(k.id).part) || ['names', 'men', 'all'].includes(me().sees || S.data.settings.guestSees) && Core.spousesOf(S.ix, me().personId).some(x => u.kids.some(k => k.id === x));
const sentence = id => Core.sentence(S.ix, id, few() ? wholeRow : null);
function innerLabel() { const s = S.data.settings.innerLabel; if (s) return s; const m = !few() && S.ix.main; return m && m.kids.length ? cap(Core.rowWord(S.ix, m.kids.map(k => k.id))) : 'Brothers and sisters'; }
function roleName(r) { return r === 'admin' ? 'Admin' : r === 'inner' ? ({ Brothers: 'Brother', Sisters: 'Sister', 'Brothers and sisters': 'Brother or sister' }[innerLabel()] || innerLabel()) : r === 'relative' ? 'Relative' : r === 'guest' ? 'In-law' : 'Family viewer'; }
function tierName(t) { return t === 'F' ? 'Family' : t === 'M' ? 'Mahram rule' : t === 'C' ? 'Close family' : t === 'G' ? 'Close family and grandparents' : t === 'B' ? innerLabel() + ' only' : 'Only me'; }
const me = () => S.data.me, isAdmin = () => me().role === 'admin', isInner = () => me().role === 'admin' || me().role === 'inner', isRel = () => me().role === 'relative';
/* may add people: brothers and sisters to their branch, a relative to their own family */
const adds = () => isInner() || isRel();
/* what a relative looks after. The script says it for each page. 3: own family, not of our blood. 2: own family. 1: a husband or wife in it. 0: not theirs */
const careOf = id => isRel() && P(id) && P(id).care || 0;
let branchCache; function myBranch() { if (!branchCache || branchCache.ix !== S.ix) branchCache = { ix: S.ix, s: Core.branchSet(S.ix, me().personId) }; return branchCache.s; }
/* yes, ask or no: only to choose which buttons to show. The script decides again by itself. */
function canEdit(id) { if (isAdmin()) return 'yes'; if (id === me().personId) return 'yes'; if (!adds() || P(id) && P(id).part) return 'no'; return (isRel() ? careOf(id) : myBranch()[id]) ? 'yes' : 'ask'; }
/* may this reader change a photo, video or story? A relative: their own, and those that show their own family */
const mayTouch = x => x.by === me().userId || (x.people || []).some(i => isRel() ? careOf(i) : isInner() && canEdit(i) !== 'no');
/* English unless this person chose another language for themselves */
const lang = () => me().lang == null ? S.data.settings.lang || '' : me().lang;
function rel(a, b) { return Core.relation(S.ix, a, b, lang(), S.data.settings.words); }

/* ---------- screens, sheets, messages ---------- */
const stack = [];
/* Going back. Every open page or sheet, and being on another tab than the first page, is one step in the browser's own history. So the
   phone's back button closes one thing at a time, then comes to the first page, and from there it leaves the app without a question. */
const firstTab = () => own('first') === 'tree' ? 'tree' : 'home';
const Back = (() => {
  let timer = 0, moving = 0; const at = () => { try { return history.state && history.state.d || 0; } catch (e) { return 0; } }, levels = () => stack.length + (S.data && S.tab !== firstTab() ? 1 : 0);
  function settle() {
    timer = 0; if (moving) return; const now = at(), want = levels();
    try { for (let d = now + 1; d <= want; d++) history.pushState({ d }, ''); if (want < now) { moving = setTimeout(() => { moving = 0; try { history.replaceState({ d: levels() }, ''); } catch (e) { } }, 1000); history.go(want - now); } } catch (e) { }
  }
  const sync = () => { if (!timer) timer = setTimeout(settle, 0); };
  addEventListener('popstate', () => {
    if (moving) { clearTimeout(moving); moving = 0; return sync(); }
    const d = at(); if (!document.querySelector('.applock')) while (levels() > d) { const top = stack[stack.length - 1]; if (!top) { setTab(firstTab()); break; } if (top.leave && !top.leave()) break; pop(top); }
    sync();
  });
  return { sync };
})();
addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) { const t = stack[stack.length - 1]; if (!t.leave || t.leave()) pop(); } });
function over() { const b = document.body.classList; b.toggle('over', stack.length > 0); b.toggle('cropping', stack.some(x => x.el.classList.contains('crop'))); }
function pushEl(el, o) { const it = Object.assign({ el, from: document.activeElement }, o); stack.push(it); document.body.append(el); over(); Back.sync(); el.tabIndex = -1; el.focus({ preventScroll: true }); return it; }
/* slides away, then is taken out. For the app it is gone at once */
function leave(el) { if (calm() || document.visibilityState !== 'visible') return el.remove(); el.classList.add('bye'); el.inert = true; el.removeAttribute('role'); setTimeout(() => el.remove(), 190); }
function pop(item) {
  const i = item ? stack.indexOf(item) : stack.length - 1; if (i < 0) return; const off = stack.splice(i).reverse(); off.forEach((x, n) => { if (n === 0) leave(x.el); else x.el.remove(); x.gone && x.gone(); }); over(); Back.sync();
  const back = off[off.length - 1].from; if (back && back.isConnected && back !== document.body && !stack.some(x => x.el.contains(document.activeElement))) back.focus({ preventScroll: true });
}
function popAll() { while (stack.length) pop(); }
function screen(title, draw, o) {
  o = o || {}; const body = h('div', { cls: 'scroll' }), t = h('h1', {}, title), acts = h('div', { style: { display: 'flex' } });
  const el = h('section', { cls: 'screen up', role: 'dialog', 'aria-label': title }, h('header', { cls: 'top', style: { paddingLeft: '4px' } }, h('button', { cls: 'icon', 'aria-label': 'Back', onclick: () => { if (!it.leave || it.leave()) pop(it); } }, icon('back')), t, acts), body);
  const it = pushEl(el, o); it.body = body; it.setTitle = x => t.textContent = x; it.acts = acts;
  it.draw = () => { const y = body.scrollTop; body.replaceChildren(draw(it)); body.scrollTop = y; }; it.draw(); return it;
}
function sheet(title, kids, o) {
  const head = h('div', { cls: 'head' }, h('h2', {}, title), h('button', { cls: 'icon', 'aria-label': 'Close', onclick: () => pop(it) }, icon('close'))), box = h('div', { cls: 'sheet', role: 'dialog', 'aria-label': title }, head);
  document.querySelectorAll('.toast:not(.bye)').forEach(t => { if (Date.now() - t.at > 700) leave(t); }); /* an old message must not lie on top of new buttons */
  const el = h('div', { cls: 'shade', onclick: e => { if (e.target === el) pop(it); } }, box), it = pushEl(el, o); it.box = box; const kidsNow = typeof kids === 'function' ? kids(it) : kids; add(box, [kidsNow]);
  it.draw = o && o.draw ? () => { const y = box.scrollTop; box.replaceChildren(head); add(box, [kids(it)]); box.scrollTop = y; } : undefined;
  /* pull it down by its top edge to close it */
  let y0 = null, d = 0, t0; head.addEventListener('pointerdown', e => { if (e.target.closest('button') || innerWidth >= 700) return; y0 = e.clientY; d = 0; t0 = Date.now(); head.setPointerCapture(e.pointerId); box.style.animation = 'none'; box.style.transition = 'none'; });
  head.addEventListener('pointermove', e => { if (y0 == null) return; d = Math.max(0, e.clientY - y0); box.style.transform = `translateY(${d}px)`; });
  const up = () => { if (y0 == null) return; y0 = null; if (d > 110 || d > 30 && d / (Date.now() - t0) > .6) { box.style.animation = ''; return pop(it); } box.style.transition = 'transform .2s'; box.style.transform = ''; }; head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  return it;
}
function ask(title, text, yes, cls) { return new Promise(r => { let ok = false; sheet(title, it => [h('p', {}, text), h('div', { cls: 'btns fill' }, btn('Cancel', () => pop(it)), btn(yes, () => { ok = true; pop(it); }, cls || 'main'))], { gone: () => r(ok) }); }); }
let toastT; function toast(msg, act, fn) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = h('div', { cls: 'toast', role: 'status' }, h('span', {}, msg), act && h('button', { onclick: () => { t.remove(); fn(); } }, act), h('button', { 'aria-label': 'Dismiss', onclick: () => leave(t) }, 'OK')); t.at = Date.now(); document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => leave(t), act ? 12000 : 5000); }
let busyNow = 0; function busyBar(n) { busyNow += n; document.body.classList.toggle('busy', busyNow > 0); }
/* a button that shows it is working, and cannot be tapped twice */
function working(b, fn) { return async e => { const el = b(); if (el.disabled) return; el.disabled = true; busyBar(1); const t = setTimeout(() => { if (!stack.some(x => x.waits === el)) el.setAttribute('aria-busy', 'true'); }, 180); try { await fn(e); } catch (x) { if (x.code !== 'signin') toast(x instanceof ApiError ? x.message : 'Something went wrong. Please try again.'); if (!(x instanceof ApiError)) console.error(x); } finally { clearTimeout(t); el.removeAttribute('aria-busy'); el.disabled = false; busyBar(-1); } }; }
function doBtn(label, fn, cls, ic) { const b = btn(label, working(() => b, fn), cls, ic); return b; }
const waLink = (num, text) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
function waNum(phone) { let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 ? S.data.settings.country + d : d; }
function wa(label, num, text) { return h('a', { cls: 'btn wa', href: waLink(num, text), target: '_blank', rel: 'noopener noreferrer' }, label); }
async function save(ops, note, msg) { const r = await api('save', { ops, note, fresh: true }); await take(r); if (S.data) saved(r, msg); return r; }
/* what happened to a change, with a way back. batches: several saves that belong together */
function saved(r, msg, batches, after) {
  const l = batches || (r.batch ? [r.batch] : []); if (r.asked) return toast('Sent for approval. It shows after that branch or an Admin says yes.');
  toast(msg || 'Saved.', l.length && 'Undo', async () => { try { let x; for (const b of l.slice().reverse()) x = await api('undo', { batch: b, fresh: true }); await take(x); toast('Undone.'); if (after) after(); } catch (e) { toast(e.message); } });
}
async function download(name, blob) {
  if (CFG.demo && window.claude && claude.use) { const d = await claude.use('downloads').catch(() => null); if (d) { try { await d.save({ filename: name, data: blob }); return true; } catch (e) { toast('The file was not saved.'); return false; } } }
  if (window.FamilyApp) {
    const STEP = 3 * 2 ** 18; let ok = true;
    for (let o = 0; ok && (o < blob.size || !o); o += STEP) { const s = await new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result.split(',')[1] || ''); r.onerror = n; r.readAsDataURL(blob.slice(o, o + STEP)); }); ok = FamilyApp.piece(s, !o); }
    if (ok) ok = await new Promise(r => { window.familyAppSaved = r; FamilyApp.save(name, (blob.type || 'application/octet-stream').split(';')[0]); });
    if (!ok) toast('The file was not saved.'); return ok;
  }
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
}

/* ---------- fields: also used by the sign-in page, which shows before the other files are here ---------- */
function field(label, el, hint) { const i = el.id || (el.id = 'f' + uid().slice(0, 6)); return h('div', { cls: 'field' }, h('label', { for: i }, label), el, hint && h('span', { cls: 'note', style: { fontWeight: 400 } }, hint)); }
function seg(opts, val, on) { const d = h('div', { cls: 'seg', role: 'group' }); d.value = val; opts.forEach(o => d.append(h('button', { type: 'button', 'aria-pressed': String(o[0] === val), onclick: e => { d.value = o[0]; d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on && on(o[0]); } }, o[1]))); return d; }
const pinInput = (id, label, value) => { const i = h('input', { id, value: value || '', type: 'password', inputmode: 'numeric', maxlength: 6, cls: 'pin', autocomplete: id === 'pin' ? 'current-password' : 'new-password', oninput: () => i.value = i.value.replace(/\D/g, '') }); return field(label, i); };
let query = ''; /* what was typed in the search of the list */
/* settled in two steps: `ready` when everything for the first picture has run (with.js is the last of those), `allIn` when documents, video and printing have run too.
   If a file did not arrive, the page says so and offers to try again */
let lost = false, broken = false, whole1 = false, readyNow; addEventListener('error', e => { if (e.target && e.target.tagName === 'SCRIPT') lost = true; }, true);
const ready = new Promise(r => readyNow = () => lost || r());
const allIn = new Promise(r => {
  const done = () => { if (!lost) { whole1 = true; readyNow(); return r(); } broken = whole1 = true; const say = [h('p', {}, 'A part of the app did not arrive. Please check your internet.'), btn('Try again', () => location.reload(), 'main')]; if (typeof gate === 'function') gate(say); else document.getElementById('app').replaceChildren(h('div', { cls: 'scroll' }, h('div', { cls: 'wrap' }, say))); };
  if (document.readyState === 'complete') done(); else document.addEventListener('DOMContentLoaded', done);
});
/* a tap before the last parts are in waits for them, a fraction of a second, and then counts */
document.addEventListener('click', e => { if (whole1 || !S.data) return; const t = e.target.closest && e.target.closest('button,a,label,summary,input,select') || e.target; e.preventDefault(); e.stopImmediatePropagation(); allIn.then(() => t.isConnected && t.click && t.click()); }, true);
