/* Starting, signing in, tabs and staying up to date. */
const app = document.getElementById('app'); let mainEl, stripEl, navEl, asEl, lastCheck = 0;
const TABS = [['home', 'Home', 'home'], ['tree', 'Tree', 'tree'], ['list', 'People', 'people'], ['time', 'Timeline', 'time'], ['more', 'More', 'more']];
function setData(d) { S.data = d; S.ix = Core.index({ people: d.people, units: d.units, settings: d.settings }); document.title = d.settings.appName; paintColours(d.settings.theme); }
/* ---------- the notice that helps people install ---------- */
const Install = (() => {
  const UA = navigator.userAgent, ios = /iPhone|iPad/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1), android = /Android/.test(UA);
  const inside = () => !!window.FamilyApp || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  let ready = null, late = false; const bars = new Set();
  const can = () => !CFG.demo && !inside() && (ready || (ios || android) && late && !mem('installed'));
  const want = () => can() && Date.now() > (+mem('installLater') || 0);
  async function go() {
    if (ready) { const q = ready; ready = null; q.prompt(); const a = await q.userChoice; if (a.outcome !== 'accepted') mem('installLater', Date.now() + 7 * 864e5); draw(); return; }
    const steps = ios ? ['Open this page in Safari.', 'Tap the Share button (a square with an arrow).', 'Tap “Add to Home Screen”, then Add.', 'Open Family Tree from the home screen and sign in with your mobile number and PIN.'] : ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap “Add to Home screen” or “Install app”, then Install.'];
    sheet('Install the app', [h('ol', { cls: 'steps' }, steps.map(x => h('li', {}, x))), android && CFG.apk && apkLink()]);
  }
  const apkLink = () => [h('a', { cls: 'btn', href: CFG.apk, download: 'FamilyTree.apk' }, 'Download the app file (APK)'), h('p', { cls: 'note' }, 'For Android only. Your phone may ask you to allow installing from this source.')];
  function draw() { bars.forEach(b => { if (!b.isConnected && b.used) return bars.delete(b); b.used = b.isConnected; b.hidden = !want(); }); }
  function bar() {
    const b = h('div', { cls: 'install', hidden: !want() }, h('span', {}, 'Put Family Tree on your phone’s home screen'), btn('Install', go, 'small'), h('button', { type: 'button', cls: 'icon', 'aria-label': 'Not now', onclick: () => { mem('installLater', Date.now() + 7 * 864e5); draw(); } }, icon('close')));
    bars.add(b); return b;
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ready = e; draw(); });
  addEventListener('appinstalled', () => { ready = null; mem('installed', '1'); draw(); toast('Installed. Open Family Tree from your home screen.'); });
  setTimeout(() => { late = true; draw(); }, 3000);
  return { bar, can, screen: () => ready ? sheet('Install the app', [h('p', {}, 'Family Tree gets its own icon on your home screen.'), btn('Install', () => { popAll(); go(); }, 'main'), android && CFG.apk && apkLink()]) : go() };
})();

function shell() {
  mainEl = h('main'); stripEl = h('div', { cls: 'strip', hidden: true, role: 'status' }); asEl = h('div', { cls: 'asbar', hidden: true, role: 'status' });
  navEl = h('nav', { cls: 'tabs', 'aria-label': 'Main' }, TABS.map(t => h('button', { 'data-tab': t[0], onclick: () => { touchCheck(); if (S.tab !== t[0]) buzz(6); if (t[0] === 'tree' && S.tab === 'tree') { if (S.view === 'tree') Tree.whole(); else setTab('tree'); } else setTab(t[0]); } }, icon(t[2]), t[1])));
  app.className = 'in'; app.replaceChildren(h('header', { cls: 'top' }, h('h1', {}, S.data.settings.appName), h('button', { cls: 'icon', 'aria-label': 'Search', onclick: () => { const s = sheet('Find someone', picker(id => { pop(s); inTree(id); })); s.el.querySelector('input').focus(); } }, icon('search'))), CFG.demo ? CFG.demoBar() : h('div', { hidden: true }), h('div', { cls: 'bars' }, asEl, stripEl, Install.bar()), navEl, mainEl);
  if (!matchMedia('(min-width:900px)').matches) app.append(navEl); drawStrip(); setTab(S.tab);
}
const paperAsks = () => { const n = S.data && S.data.papers; return n && !S.as ? n.ask + n.give : 0; }; /* documents somebody asks for, or that are ready to be given */
/* the number of things that wait for this person's answer; all of them are on Home */
const todo = () => S.data.pending.filter(p => !p.mine).length + (S.data.waiting || []).length + (S.data.asks || []).filter(a => !a.mine).length + (S.data.shares || []).filter(x => x.answer).length + paperAsks();
function drawNav() { const n = todo(); navEl.querySelectorAll('button').forEach(b => { const on = b.dataset.tab === S.tab; if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); const d = b.querySelector('.dot'), want = b.dataset.tab === 'home' && n ? String(n) : ''; if (!want) { if (d) d.remove(); } else if (d) d.textContent = want; else b.append(h('span', { cls: 'dot' }, want)); }); }
function drawStrip() { if (!stripEl) return; asEl.hidden = !S.as; if (S.as) asEl.replaceChildren(h('span', {}, 'You see the app as ', h('b', {}, S.as.name), '. Nothing can be changed.'), btn('Stop', stopLooking, 'small')); const u = S.up, t = S.as ? '' : !S.online ? 'No internet. Showing the last saved tree.' + (u ? ` ${u.wait || u.total - u.done} ${u.what || 'photo'}${(u.wait || u.total - u.done) > 1 ? 's' : ''} will be added later.` : '') : u && u.wait ? `${u.wait} ${u.what || 'photo'}${u.wait > 1 ? 's' : ''} waiting for a connection` : u ? u.pct != null ? `Adding video: ${u.pct}%. Please keep the app open.` : `Adding ${u.what || 'photo'} ${u.done + 1} of ${u.total}` : ''; stripEl.hidden = !t; stripEl.replaceChildren(h('span', {}, t)); }
const beginCard = () => h('div', { cls: 'empty' }, mark(), h('h2', {}, 'Start with one row'), h('p', {}, isAdmin() ? 'Type the names of the brothers and sisters, eldest first. Parents, wives, husbands and children come after.' : 'An Admin has not added the family yet.'), isAdmin() && btn('Add brothers and sisters', () => addRow(true), 'main'));
function setTab(t, quiet) {
  S.tab = t; document.body.classList.toggle('ontree', t === 'tree'); Back.sync(); drawNav(); mainEl.replaceChildren();
  if (t === 'tree') { if (!S.ix.main || !S.ix.main.kids.length) mainEl.append(beginCard()); else Ways.mount(mainEl); }
  if (t === 'home') drawHome(mainEl); if (t === 'list') drawList(mainEl); if (t === 'time') drawTime(mainEl); if (t === 'more') drawMore(mainEl);
  if (!quiet && mainEl.firstElementChild && !calm()) mainEl.lastElementChild.classList.add('tabin');
}
/* one person in the tree itself, whatever way of looking was chosen before */
function inTree(id) { popAll(); S.view = 'tree'; setTab('tree'); Tree.focusOn(id); }
function refreshViews() {
  app.querySelector('.top h1').textContent = S.data.settings.appName; drawNav(); drawStrip(); if (S.tab === 'tree' && S.ix.main && S.ix.main.kids.length && mainEl.querySelector('.view,.wheel')) { if (mainEl.querySelector('.wheel')) Views.again(); else Tree.draw(); }
  else if (S.tab !== 'list' || !document.activeElement || document.activeElement.id !== 'search') { const sc = mainEl.querySelector('.scroll'), y = sc ? sc.scrollTop : 0; setTab(S.tab, true); const n = mainEl.querySelector('.scroll'); if (n) n.scrollTop = y; }
  stack.slice().forEach(s => { if (s.live && s.draw) s.draw(); });
}
let refreshing, round = 0;
/* takes in a new state of everything. It comes from a load, or along with the answer to a save */
async function use(d) {
  if (broken) return; const had = S.data; lastCheck = Date.now(); if (d.same) return; setData(d); if (!S.as) await DB.set('data', d); if (!S.data) return;
  if (!had || !mainEl) shell(); else refreshViews(); if (S.as) return; newPhones(); if (d.chores) api('chores').catch(() => { }); dropOldPhotos(d);
}
async function take(r) { if (r && r.load && !S.as) { round++; await use(r.load); } else await refresh(); }
async function refresh(all) {
  await ready; if (refreshing) { await refreshing.catch(() => { }); }
  refreshing = (async () => { const n = round, d = await api('load', S.as ? { as: S.as.as } : { since: !all && S.data ? S.data.rev : null }); if (n === round) await use(d); })();
  try { await refreshing; } finally { refreshing = null; }
}
/* an Admin is asked about each new phone once by itself; it also stays under More */
const askedPhones = new Set();
async function answerPhone(w, yes) { await take(await api('phone', { id: w.id, yes, fresh: true })); toast(yes ? 'Phone allowed.' : 'Phone refused.'); }
function newPhones() { const w = (S.data.waiting || []).find(x => !askedPhones.has(x.id)); if (!w) return; askedPhones.add(w.id); sheet('Allow a new phone?', it => [h('p', {}, h('b', {}, w.who), ` wants to sign in on a new phone or browser (${w.device || 'unknown'}). Allow it only if they have told you so themselves, for example by a call.`), h('div', { cls: 'btns fill' }, doBtn('Refuse', async () => { await answerPhone(w, false); pop(it); }, 'bad'), doBtn('Allow', async () => { await answerPhone(w, true); pop(it); }, 'main'))]); }
function phonesScreen() { screen('New phones', () => { const l = S.data.waiting || []; return h('div', { cls: 'wrap' }, h('p', { cls: 'note' }, 'Allow a phone only if that person has told you themselves.'), l.length ? l.map(w => h('article', { cls: 'box' }, h('b', {}, w.who), h('span', { cls: 'note' }, (w.device || 'Unknown') + ' · ' + new Date(w.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })), h('div', { cls: 'btns fill' }, doBtn('Refuse', () => answerPhone(w, false), 'bad small'), doBtn('Allow', () => answerPhone(w, true), 'main small')))) : h('p', {}, 'No phone is waiting.')); }, { live: true }); }
function dropOldPhotos(d) { const ok = new Set(d.photos.map(p => p.id)); [...urls.keys()].forEach(k => { const id = k.replace(/^f(?=.{20}$)/, ''); if (!ok.has(id) && !ok.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); DB.del('t' + k); } }); }
/* every tap also checks, quietly, that this person may still use the app and that nothing changed */
function touchCheck() { if (S.token && S.data && !S.as && Date.now() - lastCheck > 3000) { lastCheck = Date.now(); refresh().catch(() => { }); } }
document.addEventListener('click', touchCheck, true);
let lastTouch = Date.now(); addEventListener('pointerdown', () => lastTouch = Date.now(), true);
/* near real time: every 5 seconds while someone is using the app, slower when the phone is lying open, none after 10 minutes */
const pace = () => { const idle = Date.now() - lastTouch; return idle < 9e4 ? 5000 : idle < 24e4 ? 12000 : idle < 6e5 ? 30000 : Infinity; };
let looking = false; setInterval(async () => { if (looking || S.as || !S.token || !S.data || document.visibilityState !== 'visible' || Date.now() - lastCheck < pace()) return; looking = true; lastCheck = Date.now(); try { await refresh(); } catch (e) { lastCheck = Date.now() + 8000; } finally { looking = false; } }, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.token && S.data && !S.as) { lastTouch = Date.now(); refresh().catch(() => { }); runQueue(); } });
addEventListener('online', () => { if (S.token && !S.as) { refresh().then(runQueue).catch(() => { }); } }); addEventListener('offline', () => setOnline(false));

async function forget() { clearTimeout(waitTimer); if (S.data && typeof Papers !== 'undefined') { Papers.forget(S.data.me.userId); Keep.forget(S.data.me.userId); Today.forget(S.data.me.userId); } S.token = null; S.mobile = ''; S.tab = firstTab(); S.data = S.ix = null; S.focus = null; S.root = null; S.open = new Set(); S.up = null; S.bad = null; S.as = null; if (typeof Ways !== 'undefined') Ways.forget(); S.view = 'tree'; mainEl = stripEl = null; document.body.classList.remove('ontree'); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); query = ''; document.title = 'Family Tree'; await DB.clear(); }
/* a made-up family, drawn. It is the first thing anybody sees, and shows nobody real */
function portrait() {
  const s = svg('svg', { viewBox: '0 0 300 176' }); s.append(svg('path', { d: 'M118 34h64M150 34v44M34 112V94q0-16 16-16h200q16 0 16 16v18M111 112V78M189 112V78', fill: 'none', stroke: '#e5ab3d', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  const all = [['m3', 118, 36, 33, '#b4553f'], ['f3', 182, 36, 33, '#7d5fa8'], ['f2', 34, 112, 27, '#c2574b'], ['m2', 111, 112, 27, '#2f6fb0'], ['f2', 189, 112, 27, '#a8741a'], ['m2', 266, 112, 27, '#3f8a5f'], ['m1', 66, 150, 19, '#c98f22'], ['f1', 147, 150, 19, '#b0517f'], ['b', 226, 152, 17, '#4f8fb8']];
  const box = h('div', { cls: 'portrait', 'aria-hidden': 'true' }, s); requestAnimationFrame(() => setTimeout(() => box.append(...all.map(([k, x, y, r, c], i) => h('span', { cls: 'face av av-' + k, style: { left: x / 3 + '%', top: y / 1.76 + '%', '--r': r / 3 + 'cqw', '--c': c, animationDelay: i * 45 + 'ms' } }))))); return box; /* the boxes to type in come first, the faces a blink later */
}
function gate(kids, msg, art, after) { popAll(); app.className = ''; document.body.classList.remove('ontree'); const f = h('form', { onsubmit: e => { e.preventDefault(); const b = f.querySelector('.btn.main'); if (b) b.click(); } }, msg && h('p', { cls: 'note' }, msg), kids, h('button', { type: 'submit', hidden: true })); app.replaceChildren(CFG.demo ? CFG.demoBar(true) : h('span', { hidden: true }), h('div', { cls: 'gate' }, h('div', { style: { width: '100%', maxWidth: '420px' }, cls: 'tabin' }, art || mark(), f, after || null))); return f; }
/* while the tree is on its way: the shape of it, so the wait feels shorter */
function skeleton() { popAll(); app.className = ''; const r = n => h('u', {}, Array.from({ length: n }, (x, i) => h('b', { style: { animationDelay: i * 90 + 'ms' } }))); app.replaceChildren(h('div', { cls: 'skel', role: 'status', 'aria-label': 'Opening the tree' }, h('i'), h('div', {}, r(2), r(5), h('p', {}, 'Opening the tree…')))); }
const val = id => document.getElementById(id).value;
/* this phone's own key: an Admin allows a new phone once, and it stays known after signing out */
const phoneKey = () => { try { const n = ownKey('phone'); let k = localStorage.getItem(n); if (!k) localStorage.setItem(n, k = uid() + uid()); return k; } catch (e) { return null; } };
let waitTimer;
function waitScreen() {
  clearTimeout(waitTimer); gate([h('h1', {}, 'Almost there'), h('p', {}, 'This phone is new. An Admin of your family must allow it. Please ask them to open the app and tap Allow. If you are the Admin, open the app on your other phone or computer.'), h('div', { cls: 'spin' }), h('p', { cls: 'note' }, 'This page opens by itself when they do. You can also come back later today.'), btn('Cancel', async () => { await forget(); start(); })]);
  const look = async () => { if (!S.token) return; try { await refresh(true); api('trust', { dev: phoneKey() }).catch(() => { }); Lock.offer(); } catch (e) { if (S.token && !S.data) waitTimer = setTimeout(look, 5000); } }; waitTimer = setTimeout(look, 4000);
}
async function entered(r, pin, first, mobile) { await DB.clear(); S.token = r.token; await DB.set('token', r.token); S.mobile = mobile || ''; if (mobile) await DB.set('mobile', mobile); await Lock.learn(pin); if (r.wait) return waitScreen(); S.view = own('view') || 'tree'; skeleton(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } await refresh(true); if (first && !CFG.demo && !Tour.seen()) Tour.welcome(Lock.offer); else Lock.offer(); }
function start(msg) {
  const opt = (ic, t, fn) => h('button', { type: 'button', onclick: fn }, h('i', {}, icon(ic)), t), fact = (ic, t) => h('p', {}, icon(ic), h('span', {}, t));
  gate([CFG.demo && h('p', {}, 'This is a made-up family. A number and a PIN are filled in already, just tap Sign in. Or choose a person at the top.'), field('Mobile number', h('input', { id: 'mobile', type: 'tel', autocomplete: 'tel', value: CFG.demo ? '+44 7700 900001' : '' })), pinInput('pin', '6-digit PIN', CFG.demo ? '246810' : ''), doBtn('Sign in', async () => { const pin = val('pin'), mobile = val('mobile'); await entered(await api('signin', { mobile, pin, device: device(), dev: phoneKey() }), pin, false, mobile); }, 'main')], msg,
    [portrait(), h('h1', {}, 'Family Tree'), h('p', { cls: 'sub' }, 'Our people, photos and stories, in one private place')],
    [h('div', { cls: 'gopts' }, !CFG.demo && opt('eye', 'Look around', lookAround), opt('link', 'I have a link', pasteLink), opt('ask', 'I can’t sign in', noEntry)), h('div', { cls: 'gfacts' }, fact('lock', 'Only people invited by the family can look inside.'), fact('check', 'No ads. Nothing is sold or shown to others.'))]); app.querySelector('.gate').before(Install.bar());
}
/* for anybody who is curious: another page with a made-up family. Nothing of the real one is there */
function lookAround() { sheet('Look around', [h('p', {}, 'You can try everything with a made-up family. Nothing there is about real people, and nothing of our family is shown.'), h('a', { cls: 'btn main', href: 'look.html' }, 'Open the made-up family')]); }
/* only the code in the link is used, always with this app's own address. Whatever else was pasted is left out */
function pasteLink() {
  const box = h('textarea', { dir: 'ltr', style: { minHeight: '92px' }, 'aria-label': 'The link', placeholder: 'Paste the link here' }), read = navigator.clipboard && navigator.clipboard.readText;
  const go = () => { const find = /#([is])=([a-z0-9]{40,})/i, m = find.exec(box.value) || find.exec(box.value.replace(/\s+/g, '')); if (!m) throw new ApiError({ msg: 'This is not a complete link from the family app. Please copy the whole message again.' }); popAll(); location.hash = m[1].toLowerCase() + '=' + m[2].toLowerCase(); };
  const s = sheet('I have a link', [h('p', {}, 'Tap the link in the message you got, and it opens here by itself. If that does not work, copy the message and paste it here.'), box, read && btn('Paste', async () => { try { box.value = await navigator.clipboard.readText(); } catch (e) { box.focus(); toast('Press long on the box, then tap Paste.'); } }), doBtn('Open the link', go, 'main')]); return s;
}
function noEntry() {
  const q = (t, ...l) => h('details', { cls: 'fold' }, h('summary', {}, h('span', { cls: 't' }, t)), h('div', { cls: 'sec' }, l.map(x => h('p', {}, x))));
  sheet('I can’t sign in', [q('I forgot my PIN', 'Ask an Admin of your family for a new link. They find it under More, People who can sign in. Nobody can tell you the old PIN, because it is not kept anywhere.'), q('I have a new phone', 'Sign in here with your mobile number and PIN. An Admin must allow the new phone once.'), q('I changed my mobile number', 'Ask an Admin to change it. Until then, sign in with the old number.'), q('I am not invited yet', 'Only an Admin of the family can invite you. Ask them for a link on WhatsApp.'), q('It says “too many wrong PINs”', 'Wait 15 minutes, then try again. This protects the family from people who guess.')]);
}
const device = () => window.FamilyApp ? 'Android app' : /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computer';
/* The private code leaves the address bar at once, and is kept only in this tab until it is used. */
const keepCode = c => { try { c ? sessionStorage.setItem(ownKey('invite'), c) : sessionStorage.removeItem(ownKey('invite')); } catch (e) { } };
function inviteCode() {
  const m = /^#i=([^&]*)/.exec(location.hash); if (m) { const c = m[1].replace(/%[0-9a-f]{2}/gi, '').replace(/[^a-z0-9]/g, ''); clean(); keepCode(c); return c; }
  try { return sessionStorage.getItem(ownKey('invite')); } catch (e) { return null; }
}
async function acceptScreen(code) {
  if (code.length < 40) { keepCode(null); return start('This link is not complete. Please copy the whole link and open it again.'); }
  gate(h('div', { cls: 'spin' })); let i; try { i = await api('peek', { code }); } catch (e) { if (e.code !== 'offline') keepCode(null); return start(e.message); }
  const nm = h('input', { id: 'yourname', autocomplete: 'name' }), mob = h('input', { id: 'mobile', type: 'tel', autocomplete: 'tel' }), g = seg([['m', 'Man'], ['f', 'Woman']], 'm');
  gate([h('h1', {}, i.reset ? 'Choose a new PIN' : 'Welcome to ' + i.appName), i.first ? [h('p', {}, 'You are the first Admin.'), field('Your name', nm), field('Your mobile number', mob), g] : h('p', {}, 'This link is for ', h('b', {}, i.name || 'you'), '. If that is not you, please close this page.'), pinInput('pin1', 'Choose a 6-digit PIN'), pinInput('pin2', 'Type it again'), doBtn('Accept', async () => { if (val('pin1') !== val('pin2')) throw new ApiError({ msg: 'The two PINs are not the same.' }); const pin = val('pin1'), r = await api('accept', { code, dev: phoneKey(), pin, name: nm.value, mobile: mob.value, gender: g.value, device: device() }); keepCode(null); await entered(r, pin, !i.reset, mob.value); }, 'main'), h('p', { cls: 'note' }, 'This phone will be remembered for 90 days.')]);
}
/* a link made for someone outside. The code leaves the address bar too, and stays in this tab only */
function shareCode() { const m = /^#s=([^&]*)/.exec(location.hash); if (m) { const c = m[1].replace(/%[0-9a-f]{2}/gi, '').replace(/[^a-z0-9]/g, ''); clean(); try { sessionStorage.setItem(ownKey('shared'), c); } catch (e) { } return c; } try { if (/^#i=/.test(location.hash)) sessionStorage.removeItem(ownKey('shared')); return sessionStorage.getItem(ownKey('shared')); } catch (e) { return null; } }
function clean() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
/* long press on the app's icon: straight to the phone book, the emergency page and so on. Only these words count, and only after signing in and the app lock */
function goThere() {
  const w = new URLSearchParams(location.search).get('go'); if (!w) return; try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { }
  const f = { book: () => Keep.book(), sos: () => Keep.sos(), docs: () => Papers.open(), tree: () => setTab('tree') }[w]; if (f && S.data) f();
}
(async function boot() {
  S.tab = firstTab(); S.view = own('view') || 'tree'; if (CFG.demo) await CFG.demoStart(); const link = shareCode(); if (link !== null) { await allIn; return Outside.open(link); } const code = CFG.demo || CFG.api ? inviteCode() : null; if (code !== null) return acceptScreen(code);
  if (!CFG.demo && !CFG.api) { gate([h('h1', {}, 'Family Tree'), h('p', {}, 'This private app is being set up. Please come back later.')]); return; }
  S.token = await DB.get('token'); S.keepOrder = await DB.get('keepOrder'); S.mobile = await DB.get('mobile'); if (!S.token) return start();
  await Lock.gateway(); await ready; if (!S.token) return;
  const d = await DB.get('data'); if (broken) return; if (d) { try { setData(d); shell(); allIn.then(goThere); } catch (e) { console.error(e); S.data = S.ix = null; } } else skeleton();
  try { await refresh(); if (broken) return; if (S.data.secure) { api('trust', { dev: phoneKey() }).catch(() => { }); Lock.begin(); } } catch (e) { if (e.code === 'wait') return waitScreen(); if (S.token && !S.data) { gate([h('p', {}, e.message), btn('Try again', () => location.reload(), 'main')]); } } runQueue();
})();
addEventListener('hashchange', () => { if (/^#i=/.test(location.hash)) { shareCode(); acceptScreen(inviteCode()); } else if (/^#s=/.test(location.hash)) { const c = shareCode(); allIn.then(() => Outside.open(c)); } });
if (!CFG.demo && 'serviceWorker' in navigator) (() => {
  /* looks for a new version when the app is opened again, and starts it while the app is put away and nothing is being typed or sent */
  const sw = navigator.serviceWorker, reg = new Promise(r => { const go = () => r(sw.register('sw.js').catch(() => { })); if (document.readyState === 'complete') go(); else addEventListener('load', go); }); let had = !!sw.controller, fresh = false, last = Date.now();
  sw.addEventListener('controllerchange', () => { if (had) fresh = true; had = true; });
  /* the script of the family has a new address */
  sw.addEventListener('message', e => { if (e.data && e.data.moved && !stack.length && !S.up) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (fresh && !stack.length && !S.up) location.reload(); } else if (Date.now() - last > 36e5) { last = Date.now(); reg.then(r => r && r.update()).catch(() => { }); } });
})();
