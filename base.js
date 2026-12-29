/* Small helpers: building the page (always as plain text), icons, storage on the phone, calls to the script. */
'use strict';
const S = { data: null, ix: null, tab: 'tree', focus: null, open: new Set(), online: navigator.onLine !== false, demo: null };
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
  tree: 'M12 4v5M5 20v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M12 9v11', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', time: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  more: 'M5 12h.01M12 12h.01M19 12h.01', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', edit: 'M4 20l1-5L16 4l4 4L9 19z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', play: 'M7 5l12 7-12 7z', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', file: 'M6 3h8l4 4v14H6zM14 3v4h4', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', check: 'M5 13l5 5L20 7', cake: 'M4 20h16v-8H4zM4 15c3 2 5-2 8 0s5-2 8 0M12 12V8M12 5v.01', ring: 'M9 9a6 6 0 1 0 0 11 6 6 0 0 0 0-11zM15 9a6 6 0 1 1 0 11', lamp: 'M4 15c2 5 14 5 16 0zM12 12c-3-3 0-5 0-8 0 3 3 5 0 8z', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1'
};
function svg(tag, at) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; }
function icon(n) { const s = svg('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.append(svg('path', { d: ICONS[n] })); if (n === 'more' || n === 'grip') s.style.strokeWidth = 3.4; return s; }
/* the app's own mark: a row of brothers and sisters under one couple */
function mark(color) {
  const s = svg('svg', { class: 'mark', viewBox: '0 0 120 84', 'aria-hidden': 'true' });
  s.append(svg('path', { d: 'M46 16h28M60 16v26M14 60V42h92v18M45 60V42M75 60V42', fill: 'none', stroke: color || '#f3a71b', 'stroke-width': 4 }));
  [[44, 16, 12, '#fff'], [76, 16, 12, '#fff'], [14, 64, 12, '#f3a71b'], [45, 64, 12, '#e2607f'], [75, 64, 12, '#4fb0a5'], [106, 64, 12, '#8d9be8']].forEach(c => s.append(svg('circle', { cx: c[0], cy: c[1], r: c[2], fill: c[3], stroke: color || '#861f41', 'stroke-width': 3 })));
  return s;
}
const uid = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); };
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

/* ---------- calls: at most two at once, with growing waits ---------- */
let busy = 0; const waiting = [];
async function slot() { if (busy >= 2) await new Promise(r => waiting.push(r)); busy++; }
function free() { busy--; const n = waiting.shift(); if (n) n(); }
class ApiError extends Error { constructor(r) { super(r.msg); this.code = r.code; this.more = r.more; } }
const SAFE = new Set(['load', 'peek', 'language', 'photo.get', 'photo.put', 'photo.file', 'history', 'export', 'backup.list', 'save', 'chores', 'signout']);
async function api(op, args, quick) {
  const token = S.token, body = Object.assign({ op, token }, args); if (op === 'save') body.rid = uid();
  await slot();
  try {
    for (let n = 0; ; n++) {
      let r;
      try {
        if (CFG.local) r = await CFG.local(body);
        else {
          const c = new AbortController(), t = setTimeout(() => c.abort(), op.startsWith('photo') || /import|export|backup/.test(op) ? 120000 : 45000);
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
function setOnline(v) { if (S.online !== v) { S.online = v; if (S.data) drawStrip(); if (v) runQueue(); } }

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
function img(id, alt) { const i = h('img', { alt: alt || '' }); i.style.visibility = 'hidden'; thumb(id).then(u => { if (u) { i.src = u; i.style.visibility = ''; } }); return i; }

const initials = p => { const w = p.name.replace(/[^\p{L}\p{N}\p{M}\s.]/gu, '').split(/\s+/).filter(Boolean); if (!w.length) return '?'; const f = x => Array.from(x)[0].toUpperCase(); return w.length === 1 ? f(w[0]) : f(w[0]) + (/^\d/.test(w[w.length - 1]) ? w[w.length - 1].slice(0, 3) : f(w[w.length - 1])); };
const shown = p => (p.deceased ? 'Late ' : '') + p.name;
const P = id => S.ix.p[id];
/* one colour per branch: golden-angle steps never repeat closely, however many branches there are */
function hue(i) { return [18, 200, 145, 275, 60, 330, 175, 240, 100, 300][i % 10] + Math.floor(i / 10) * 13; }
function color(id) { const b = S.ix.branch[id]; return b == null ? null : `oklch(.5 .13 ${hue(b)})`; }
function face(id, r) { const p = P(id), c = color(id); return h('span', { cls: 'face', style: { '--c': p.deceased ? null : c, '--r': r ? r + 'px' : null }, 'aria-hidden': 'true' }, p.photo ? img(p.photo) : initials(p)); }
function pill(id) { const n = S.ix.num[id]; return n ? h('span', { cls: 'pill', style: { '--c': color(id), '--cn': '#fff' } }, n) : null; }
function life(p) { const b = p.birth ? Core.dateText({ q: p.birth.q === 'about' ? 'about' : 'year', y: p.birth.y }) : '', d = p.death ? Core.dateText({ q: p.death.q === 'about' ? 'about' : 'year', y: p.death.y }) : ''; return p.deceased ? (b || d ? (b || '?') + ' to ' + (d || '?') : '') : b ? 'born ' + b : ''; }
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
function innerLabel() { const s = S.data.settings.innerLabel; if (s) return s; const m = S.ix.main; return m && m.kids.length ? cap(Core.rowWord(S.ix, m.kids.map(k => k.id))) : 'Brothers and sisters'; }
function roleName(r) { return r === 'admin' ? 'Admin' : r === 'inner' ? ({ Brothers: 'Brother', Sisters: 'Sister', 'Brothers and sisters': 'Brother or sister' }[innerLabel()] || innerLabel()) : r === 'guest' ? 'In-law' : 'Family viewer'; }
function tierName(t) { return t === 'F' ? 'Family' : t === 'C' ? 'Close family' : t === 'G' ? 'Close family and grandparents' : t === 'B' ? innerLabel() + ' only' : 'Only me'; }
const me = () => S.data.me, isAdmin = () => me().role === 'admin', isInner = () => me().role === 'admin' || me().role === 'inner';
let branchCache; function myBranch() { if (!branchCache || branchCache.ix !== S.ix) branchCache = { ix: S.ix, s: Core.branchSet(S.ix, me().personId) }; return branchCache.s; }
/* yes, ask or no: only to choose which buttons to show. The script decides again by itself. */
function canEdit(id) { if (isAdmin()) return 'yes'; if (id === me().personId) return 'yes'; if (!isInner() || P(id) && P(id).part) return 'no'; return myBranch()[id] ? 'yes' : 'ask'; }
/* English unless this person chose another language for themselves */
const lang = () => me().lang == null ? S.data.settings.lang || '' : me().lang;
function rel(a, b) { return Core.relation(S.ix, a, b, lang(), S.data.settings.words); }

/* ---------- screens, sheets, messages ---------- */
const stack = []; let guard = false;
function arm() { if (!guard) { try { history.pushState({ g: 1 }, ''); guard = true; } catch (e) { } } }
addEventListener('popstate', () => { guard = false; if (stack.length) { const top = stack[stack.length - 1]; if (top.leave && !top.leave()) { arm(); return; } pop(); if (stack.length) arm(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) { const t = stack[stack.length - 1]; if (!t.leave || t.leave()) pop(); } });
function pushEl(el, o) { const it = Object.assign({ el, from: document.activeElement }, o); stack.push(it); document.body.append(el); arm(); el.tabIndex = -1; el.focus({ preventScroll: true }); return it; }
function pop(item) { const i = item ? stack.indexOf(item) : stack.length - 1; if (i < 0) return; stack.splice(i).reverse().forEach(x => { x.el.remove(); x.gone && x.gone(); }); const f = stack[stack.length] || null; }
function popAll() { while (stack.length) pop(); }
function screen(title, draw, o) {
  o = o || {}; const body = h('div', { cls: 'scroll' }), t = h('h1', {}, title), acts = h('div', { style: { display: 'flex' } });
  const el = h('section', { cls: 'screen up', role: 'dialog', 'aria-label': title }, h('header', { cls: 'top', style: { paddingLeft: '4px' } }, h('button', { cls: 'icon', 'aria-label': 'Back', onclick: () => { if (!it.leave || it.leave()) pop(it); } }, icon('back')), t, acts), body);
  const it = pushEl(el, o); it.body = body; it.setTitle = x => t.textContent = x; it.acts = acts;
  it.draw = () => { const y = body.scrollTop; body.replaceChildren(draw(it)); body.scrollTop = y; }; it.draw(); return it;
}
function sheet(title, kids, o) {
  const box = h('div', { cls: 'sheet', role: 'dialog', 'aria-label': title }, h('div', { style: { display: 'flex', alignItems: 'center' } }, h('h2', { style: { flex: 1 } }, title), h('button', { cls: 'icon', 'aria-label': 'Close', onclick: () => pop(it) }, icon('close'))));
  const el = h('div', { cls: 'shade', onclick: e => { if (e.target === el) pop(it); } }, box), it = pushEl(el, o); add(box, [typeof kids === 'function' ? kids(it) : kids]); return it;
}
function ask(title, text, yes, cls) { return new Promise(r => { let ok = false; sheet(title, it => [h('p', {}, text), h('div', { cls: 'btns fill' }, btn('Cancel', () => pop(it)), btn(yes, () => { ok = true; pop(it); }, cls || 'main'))], { gone: () => r(ok) }); }); }
let toastT; function toast(msg, act, fn) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = h('div', { cls: 'toast', role: 'status' }, h('span', {}, msg), act && h('button', { onclick: () => { t.remove(); fn(); } }, act), h('button', { 'aria-label': 'Dismiss', onclick: () => t.remove() }, 'OK')); document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), act ? 12000 : 5000); }
function working(b, fn) { return async e => { const el = b(); if (el.disabled) return; el.disabled = true; try { await fn(e); } catch (x) { if (x.code !== 'signin') toast(x instanceof ApiError ? x.message : 'Something went wrong. Please try again.'); if (!(x instanceof ApiError)) console.error(x); } finally { el.disabled = false; } }; }
function doBtn(label, fn, cls, ic) { const b = btn(label, working(() => b, fn), cls, ic); return b; }
const waLink = (num, text) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
function waNum(phone) { let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 ? S.data.settings.country + d : d; }
function wa(label, num, text) { return h('a', { cls: 'btn wa', href: waLink(num, text), target: '_blank', rel: 'noopener noreferrer' }, label); }
async function save(ops, note, msg) {
  const r = await api('save', { ops, note }); await refresh();
  if (r.asked) toast('Sent for approval. It shows after that branch or an Admin says yes.');
  else toast(msg || 'Saved.', r.batch && 'Undo', async () => { try { await api('undo', { batch: r.batch }); await refresh(); toast('Undone.'); } catch (e) { toast(e.message); } });
  return r;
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
