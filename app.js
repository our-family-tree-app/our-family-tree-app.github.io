/* Starting, signing in, tabs and staying up to date. */
const app = document.getElementById('app'); let mainEl, stripEl, navEl, asEl, lastCheck = 0;
const TABS = [['tree', 'Tree', 'tree'], ['home', 'Home', 'home'], ['list', 'List', 'list'], ['time', 'Timeline', 'time'], ['more', 'More', 'more']];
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
  app.className = 'in'; app.replaceChildren(h('header', { cls: 'top' }, h('h1', {}, S.data.settings.appName), h('button', { cls: 'icon', 'aria-label': 'Search', onclick: () => { const s = sheet('Find someone', picker(id => { pop(s); setTab('tree'); Tree.focusOn(id); })); s.el.querySelector('input').focus(); } }, icon('search'))), CFG.demo ? CFG.demoBar() : h('div', { hidden: true }), h('div', { cls: 'bars' }, asEl, stripEl, Install.bar()), navEl, mainEl);
  if (!matchMedia('(min-width:900px)').matches) app.append(navEl); drawStrip(); setTab(S.tab);
}
/* the number of things that wait for this person's answer; all of them are on Home */
const todo = () => S.data.pending.filter(p => !p.mine).length + (S.data.waiting || []).length + (S.data.asks || []).filter(a => !a.mine).length + (S.data.shares || []).filter(x => x.answer).length + Papers.count();
function drawNav() { const n = todo(); navEl.querySelectorAll('button').forEach(b => { const on = b.dataset.tab === S.tab; if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); const d = b.querySelector('.dot'), want = b.dataset.tab === 'home' && n ? String(n) : ''; if (!want) { if (d) d.remove(); } else if (d) d.textContent = want; else b.append(h('span', { cls: 'dot' }, want)); }); }
function drawStrip() { if (!stripEl) return; asEl.hidden = !S.as; if (S.as) asEl.replaceChildren(h('span', {}, 'You see the app as ', h('b', {}, S.as.name), '. Nothing can be changed.'), btn('Stop', stopLooking, 'small')); const u = S.up, t = S.as ? '' : !S.online ? 'No internet. Showing the last saved tree.' + (u ? ` ${u.wait || u.total - u.done} ${u.what || 'photo'}${(u.wait || u.total - u.done) > 1 ? 's' : ''} will be added later.` : '') : u && u.wait ? `${u.wait} ${u.what || 'photo'}${u.wait > 1 ? 's' : ''} waiting for a connection` : u ? u.pct != null ? `Adding video: ${u.pct}%. Please keep the app open.` : `Adding ${u.what || 'photo'} ${u.done + 1} of ${u.total}` : ''; stripEl.hidden = !t; stripEl.replaceChildren(h('span', {}, t)); }
function setTab(t, quiet) {
  S.tab = t; document.body.classList.toggle('ontree', t === 'tree'); drawNav(); mainEl.replaceChildren();
  if (t === 'tree') { if (!S.ix.main || !S.ix.main.kids.length) mainEl.append(h('div', { cls: 'empty' }, mark(), h('h2', {}, 'Start with one row'), h('p', {}, isAdmin() ? 'Type the names of the brothers and sisters, eldest first. Parents, wives, husbands and children come after.' : 'An Admin has not added the family yet.'), isAdmin() && btn('Add brothers and sisters', () => addRow(true), 'main'))); else if (S.view === 'wheel') Views.wheel(mainEl); else if (S.view === 'homes') Views.homes(mainEl); else Tree.mount(mainEl); }
  if (t === 'home') drawHome(mainEl); if (t === 'list') drawList(mainEl); if (t === 'time') drawTime(mainEl); if (t === 'more') drawMore(mainEl);
  if (!quiet && mainEl.firstElementChild && !calm()) mainEl.lastElementChild.classList.add('tabin');
}
function refreshViews() {
  app.querySelector('.top h1').textContent = S.data.settings.appName; drawNav(); drawStrip(); if (S.tab === 'tree' && S.ix.main && S.ix.main.kids.length && mainEl.querySelector('.view,.wheel')) { if (mainEl.querySelector('.wheel')) Views.again(); else Tree.draw(); }
  else if (S.tab !== 'list' || !document.activeElement || document.activeElement.id !== 'search') { const sc = mainEl.querySelector('.scroll'), y = sc ? sc.scrollTop : 0; setTab(S.tab, true); const n = mainEl.querySelector('.scroll'); if (n) n.scrollTop = y; }
  stack.slice().forEach(s => { if (s.live && s.draw) s.draw(); });
}
let refreshing, round = 0;
/* takes in a new state of everything. It comes from a load, or along with the answer to a save */
async function use(d) {
  const had = S.data; lastCheck = Date.now(); if (d.same) return; setData(d); if (!S.as) await DB.set('data', d); if (!S.data) return;
  if (!had || !mainEl) shell(); else refreshViews(); if (S.as) return; newPhones(); if (d.chores) api('chores').catch(() => { }); dropOldPhotos(d);
}
async function take(r) { if (r && r.load && !S.as) { round++; await use(r.load); } else await refresh(); }
async function refresh(all) {
  if (refreshing) { await refreshing.catch(() => { }); }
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

async function forget() { clearTimeout(waitTimer); S.token = null; S.tab = 'tree'; S.data = S.ix = null; S.focus = null; S.root = null; S.open = new Set(); S.up = null; S.as = null; S.view = 'tree'; mainEl = stripEl = null; document.body.classList.remove('ontree'); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); query = ''; document.title = 'Family Tree'; await DB.clear(); }
function gate(kids, msg) { popAll(); app.className = ''; document.body.classList.remove('ontree'); const f = h('form', { onsubmit: e => { e.preventDefault(); const b = f.querySelector('.btn.main'); if (b) b.click(); } }, msg && h('p', { cls: 'note' }, msg), kids, h('button', { type: 'submit', hidden: true })); app.replaceChildren(CFG.demo ? CFG.demoBar(true) : h('span', { hidden: true }), h('div', { cls: 'gate' }, h('div', { style: { width: '100%', maxWidth: '420px' }, cls: 'tabin' }, mark(), f))); return f; }
/* while the tree is on its way: the shape of it, so the wait feels shorter */
function skeleton() { popAll(); app.className = ''; const r = n => h('u', {}, Array.from({ length: n }, (x, i) => h('b', { style: { animationDelay: i * 90 + 'ms' } }))); app.replaceChildren(h('div', { cls: 'skel', role: 'status', 'aria-label': 'Opening the tree' }, h('i'), h('div', {}, r(2), r(5), h('p', {}, 'Opening the tree…')))); }
const val = id => document.getElementById(id).value;
/* this phone's own key: an Admin allows a new phone once, and it stays known after signing out */
const phoneKey = () => { try { let k = localStorage.getItem('phone'); if (!k) localStorage.setItem('phone', k = uid() + uid()); return k; } catch (e) { return null; } };
let waitTimer;
function waitScreen() {
  clearTimeout(waitTimer); gate([h('h1', {}, 'Almost there'), h('p', {}, 'This phone is new. An Admin of your family must allow it. Please ask them to open the app and tap Allow. If you are the Admin, open the app on your other phone or computer.'), h('div', { cls: 'spin' }), h('p', { cls: 'note' }, 'This page opens by itself when they do. You can also come back later today.'), btn('Cancel', async () => { await forget(); start(); })]);
  const look = async () => { if (!S.token) return; try { await refresh(true); api('trust', { dev: phoneKey() }).catch(() => { }); Lock.offer(); } catch (e) { if (S.token && !S.data) waitTimer = setTimeout(look, 5000); } }; waitTimer = setTimeout(look, 4000);
}
async function entered(r, pin) { own('news', '12'); await DB.clear(); S.token = r.token; await DB.set('token', r.token); await Lock.learn(pin); if (r.wait) return waitScreen(); skeleton(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } await refresh(true); Lock.offer(); }
function start(msg) {
  gate([h('h1', {}, 'Family Tree'), h('p', {}, 'This is a private family app. Sign in with your mobile number and PIN.'), field('Mobile number', h('input', { id: 'mobile', type: 'tel', autocomplete: 'tel' })), pinInput('pin', '6-digit PIN'), CFG.demo && h('p', { cls: 'note' }, 'In this preview, use 9000000001 and PIN 246810, or pick a person at the top.'), doBtn('Sign in', async () => { const pin = val('pin'); await entered(await api('signin', { mobile: val('mobile'), pin, device: device(), dev: phoneKey() }), pin); }, 'main'), h('p', { cls: 'note' }, 'New here, or forgot your PIN? Ask an Admin of your family for a link.')], msg); app.querySelector('.gate').before(Install.bar());
}
const device = () => window.FamilyApp ? 'Android app' : /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computer';
/* The private code leaves the address bar at once, and is kept only in this tab until it is used. */
const keepCode = c => { try { c ? sessionStorage.setItem('invite', c) : sessionStorage.removeItem('invite'); } catch (e) { } };
function inviteCode() {
  const m = /^#i=([^&]*)/.exec(location.hash); if (m) { const c = m[1].replace(/%[0-9a-f]{2}/gi, '').replace(/[^a-z0-9]/g, ''); clean(); keepCode(c); return c; }
  try { return sessionStorage.getItem('invite'); } catch (e) { return null; }
}
async function acceptScreen(code) {
  if (code.length < 40) { keepCode(null); return start('This link is not complete. Please copy the whole link and open it again.'); }
  gate(h('div', { cls: 'spin' })); let i; try { i = await api('peek', { code }); } catch (e) { if (e.code !== 'offline') keepCode(null); return start(e.message); }
  const nm = h('input', { id: 'yourname', autocomplete: 'name' }), mob = h('input', { id: 'mobile', type: 'tel', autocomplete: 'tel' }), g = seg([['m', 'Man'], ['f', 'Woman']], 'm');
  gate([h('h1', {}, i.reset ? 'Choose a new PIN' : 'Welcome to ' + i.appName), i.first ? [h('p', {}, 'You are the first Admin.'), field('Your name', nm), field('Your mobile number', mob), g] : h('p', {}, 'This link is for ', h('b', {}, i.name || 'you'), '. If that is not you, please close this page.'), pinInput('pin1', 'Choose a 6-digit PIN'), pinInput('pin2', 'Type it again'), doBtn('Accept', async () => { if (val('pin1') !== val('pin2')) throw new ApiError({ msg: 'The two PINs are not the same.' }); const pin = val('pin1'), r = await api('accept', { code, dev: phoneKey(), pin, name: nm.value, mobile: mob.value, gender: g.value, device: device() }); keepCode(null); await entered(r, pin); }, 'main'), h('p', { cls: 'note' }, 'This phone will be remembered for 90 days.')]);
}
/* a link made for someone outside. The code leaves the address bar too, and stays in this tab only */
function shareCode() { const m = /^#s=([^&]*)/.exec(location.hash); if (m) { const c = m[1].replace(/%[0-9a-f]{2}/gi, '').replace(/[^a-z0-9]/g, ''); clean(); try { sessionStorage.setItem('shared', c); } catch (e) { } return c; } try { if (/^#i=/.test(location.hash)) sessionStorage.removeItem('shared'); return sessionStorage.getItem('shared'); } catch (e) { return null; } }
function clean() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
/* told once, to people who used the app before it changed */
function news() {
  if (CFG.demo || own('news')) return; let n = 0, last = 0; const touch = () => last = Date.now(); addEventListener('pointerdown', touch, true);
  const t = setInterval(() => {
    if (!S.data || ++n > 80) return clearInterval(t); if (S.tab !== 'tree' || stack.length || S.as || Date.now() - last < 1500 || document.querySelector('.applock') || document.visibilityState !== 'visible') return; clearInterval(t); removeEventListener('pointerdown', touch, true); own('news', '12');
    const line = (ic, b, s) => h('div', { cls: 'item' }, h('span', { cls: 'pic1' }, icon(ic)), h('span', { cls: 't' }, h('b', {}, b), h('small', {}, s))), it = sheet('A new look, and more privacy', [h('div', { cls: 'list' }, line('shield', 'You decide who sees what', 'For each thing about you, even for one person'), line('only', 'Share with one person', 'Tap Share on a page, photo or story'), line('video', 'Short videos', 'Add them on a person’s page'), line('wheel', 'Wheel and Homes', 'Two new ways to see the family')), h('p', { cls: 'note' }, 'What was hidden before is still hidden.'), h('div', { cls: 'btns fill' }, btn('Close', () => pop(it)), me().personId && btn('Who can see what', () => { pop(it); privacyScreen(); }, 'main'))]);
  }, 1500);
}
(async function boot() {
  if (CFG.demo) await CFG.demoStart(); const link = shareCode(); if (link !== null) return Outside.open(link); const code = CFG.demo || CFG.api ? inviteCode() : null; if (code !== null) return acceptScreen(code);
  if (!CFG.demo && !CFG.api) { gate([h('h1', {}, 'Family Tree'), h('p', {}, 'This private app is being set up. Please come back later.')]); return; }
  S.token = await DB.get('token'); S.keepOrder = await DB.get('keepOrder'); if (!S.token) return start();
  await Lock.gateway(); if (!S.token) return;
  const d = await DB.get('data'); if (d) { try { setData(d); shell(); } catch (e) { console.error(e); S.data = S.ix = null; } } else skeleton();
  try { await refresh(); if (S.data.secure) { api('trust', { dev: phoneKey() }).catch(() => { }); Lock.begin(); } news(); } catch (e) { if (e.code === 'wait') return waitScreen(); if (S.token && !S.data) { gate([h('p', {}, e.message), btn('Try again', () => location.reload(), 'main')]); } } runQueue();
})();
addEventListener('hashchange', () => { if (/^#i=/.test(location.hash)) { shareCode(); acceptScreen(inviteCode()); } else if (/^#s=/.test(location.hash)) Outside.open(shareCode()); });
if (!CFG.demo && 'serviceWorker' in navigator) (() => {
  /* looks for a new version when the app is opened again, and starts it while the app is put away and nothing is being typed or sent */
  const sw = navigator.serviceWorker, reg = sw.register('sw.js').catch(() => { }); let had = !!sw.controller, fresh = false, last = Date.now();
  sw.addEventListener('controllerchange', () => { if (had) fresh = true; had = true; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (fresh && !stack.length && !S.up) location.reload(); } else if (Date.now() - last > 36e5) { last = Date.now(); reg.then(r => r && r.update()).catch(() => { }); } });
})();
