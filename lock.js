/* App lock: a fingerprint, face or PIN each time the app is opened, or after a minute away. It guards the screen of a phone that is
   signed in. The PIN itself is never kept, only a slow salted hash of it; five wrong tries sign this phone out. */
const Lock = (() => {
  const AWAY = 6e4, b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), rnd = n => crypto.getRandomValues(new Uint8Array(n));
  let cover = null, left = 0, done = null, busyKey = false;
  const on = () => !CFG.demo && !!S.token;
  async function hash(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations: 250000 }, k, 256)); }
  async function learn(pin) { const salt = b64(rnd(16)); await DB.set('lock', Object.assign({}, await DB.get('lock'), { salt, hash: await hash(pin, salt), bad: 0 })); }
  const finger = async () => { try { if (window.FamilyApp) return FamilyApp.finger(); return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } };
  const native = () => new Promise(r => { window.familyAppFinger = r; FamilyApp.askFinger(); });
  async function addFinger() {
    if (window.FamilyApp) { if (!await native()) throw 0; return DB.set('lock', Object.assign({}, await DB.get('lock'), { key: 'app' })); }
    const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Family Tree' }, user: { id: rnd(16), name: 'Family Tree app lock', displayName: 'Family Tree app lock' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
    await DB.set('lock', Object.assign({}, await DB.get('lock'), { key: b64(c.rawId) }));
  }
  async function useFinger(l) { if (busyKey) return; busyKey = true; try { if (window.FamilyApp) { if (await native()) open(); return; } await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: raw(l.key), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } }); open(); } catch (e) { } finally { busyKey = false; } }
  const still = v => [...document.body.children].forEach(e => { if (e !== cover) e.inert = v; });
  function off() { const c = cover; cover = done = null; left = 0; still(false); if (c) c.remove(); }
  function open() { const d = done; off(); mem(Date.now()); if (d) d(); }
  const mem = v => { try { if (v === undefined) return +sessionStorage.getItem(ownKey('open')) || 0; sessionStorage.setItem(ownKey('open'), v); } catch (e) { return 0; } };
  async function check(l, pin) {
    if (!/^\d{6}$/.test(pin)) throw new ApiError({ msg: 'Please type your 6-digit PIN.' });
    if (!l.hash) { await api('checkPin', { pin }); await learn(pin); return; }
    if (await hash(pin, l.salt) === l.hash) { if (l.bad) await DB.set('lock', Object.assign({}, l, { bad: 0 })); return; }
    l.bad = (l.bad || 0) + 1; await DB.set('lock', l); if (l.bad >= 5) { const out = api('signout', {}, true).catch(() => { }); off(); await forget(); await out; start('Too many wrong tries. Please sign in again.'); return 'out'; }
    throw new ApiError({ msg: `That PIN is not right. ${5 - l.bad} ${l.bad === 4 ? 'try' : 'tries'} left.` });
  }
  /* covers everything at once; the tree underneath is kept as it was */
  function hide() { if (cover) return; document.querySelectorAll('video').forEach(v => v.pause()); if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => { }); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); cover = h('div', { cls: 'applock', role: 'dialog', 'aria-label': 'Locked' }, mark()); document.body.append(cover); still(true); }
  async function ask() {
    hide(); const l = await DB.get('lock') || {}, pin = pinInput('lockpin', 'Your 6-digit PIN'), inp = pin.querySelector('input'), msg = h('p', { cls: 'note', role: 'alert' });
    const go = btn('Open', async () => { go.disabled = true; msg.textContent = ''; try { if (await check(l, inp.value) !== 'out') { open(); offer(); } } catch (e) { inp.value = ''; msg.textContent = e.message; } finally { go.disabled = false; } }, 'main');
    const f = h('form', { onsubmit: e => { e.preventDefault(); go.click(); } }, h('h1', {}, 'Family Tree is locked'), l.key && btn('Use fingerprint or face', () => useFinger(l), 'main'), pin, msg, go, h('p', { cls: 'note' }, 'Forgot your PIN? Ask an Admin for a new PIN link.'), h('button', { type: 'submit', hidden: true }));
    inp.addEventListener('input', () => { if (inp.value.length === 6) go.click(); });
    if (cover) { cover.replaceChildren(h('div', {}, mark(), f)); if (l.key) useFinger(l); else inp.focus(); }
  }
  async function offer() { const l = await DB.get('lock') || {}; if (l.key || l.asked || !await finger()) return; await DB.set('lock', Object.assign({}, l, { asked: 1 })); sheet('Open with your fingerprint?', it => [h('p', {}, 'Next time you can open Family Tree with your fingerprint or face instead of the PIN. It stays on this phone and is never sent to anyone.'), h('div', { cls: 'btns fill' }, btn('Not now', () => pop(it)), doBtn('Turn on', async () => { try { await addFinger(); toast('Fingerprint is on.'); } catch (e) { toast('That did not work. You can try again under More.'); } pop(it); }, 'main'))]); }
  /* when the app starts: resolves once it may be shown */
  async function gateway() { if (!on() || Date.now() - mem() < AWAY) return; const l = await DB.get('lock'); if (!l || !l.hash) return; const p = new Promise(r => done = r); ask(); return p; }
  async function away() { if (!on() || !S.data) return; const l = await DB.get('lock'); return !!(l && l.hash); }
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { if (on() && S.data && !cover && ready) { left = Date.now(); mem(left); hide(); } }
    else if (cover && left) { if (Date.now() - left < AWAY || !await away()) open(); else { left = 0; ask(); } }
  });
  let ready = false; const refreshReady = async () => ready = !!((await DB.get('lock') || {}).hash);
  setInterval(() => { if (on() && !cover && document.visibilityState === 'visible') mem(Date.now()); }, 5000);
  async function settings() {
    const l = await DB.get('lock') || {}, can = await finger(), it = screen('App lock', () => h('div', { cls: 'wrap' }, h('p', {}, 'The app asks for your PIN each time it is opened, and after a minute away. Five wrong tries sign this phone out.'), can ? l.key ? doBtn('Turn off fingerprint', async () => { const n = Object.assign({}, l); delete n.key; await DB.set('lock', n); pop(it); toast('Fingerprint is off. Use your PIN.'); }) : doBtn('Turn on fingerprint or face', async () => { try { await addFinger(); } catch (e) { throw new ApiError({ msg: 'That did not work. Please check that a fingerprint or screen lock is set on this phone.' }); } pop(it); toast('Fingerprint is on.'); }, 'main') : h('p', { cls: 'note' }, 'This phone or browser can’t offer fingerprint here, so the PIN is used.'), btn('Lock now', () => { popAll(); ask(); })));
  }
  /* phones signed in before the lock existed: confirm the PIN once, then keep its hash */
  async function begin() { await refreshReady(); if (ready || !on() || cover || !S.data || !S.data.secure) return; done = refreshReady; ask(); }
  return { gateway, learn: async p => { await learn(p); await refreshReady(); mem(Date.now()); }, offer, settings, begin };
})();
