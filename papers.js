/* Family documents: Aadhaar, PAN, policies, certificates and so on, with their numbers and scans.
   Everything is locked on this phone before it is sent (AES-256-GCM, a new key for every document). A document's key is wrapped once for each person who
   may open it (ECDH P-256, HKDF). Each person's private key stays on their own phone, itself locked with a half that the family's script gives out only
   after the PIN. So a lost phone alone, or the Google account alone, opens nothing. A recovery code brings the key to a new phone. */
const Papers = (() => {
  /* ---------- the kinds of documents and what is worth keeping for each ----------
     field: key, label, how it is written, m = shown as dots until tapped */
  const F = (k, l, t, m) => ({ k, l, t: t || 'text', m: !!m }), exp = F('exp', 'Valid until', 'date'), on = F('on', 'Date of issue', 'date'), by = F('by', 'Issued by'), nom = F('nominee', 'Nominee'), nameOn = F('name', 'Name as printed'), ph = F('phone', 'Linked mobile number', 'tel'), help = F('help', 'Helpline or agent', 'tel');
  const GROUPS = [
    ['Identity', 'person', [
      ['aadhaar', 'Aadhaar card', [F('no', 'Aadhaar number', 'aadhaar', 1), nameOn, F('dob', 'Date of birth on it', 'date'), ph, F('addr', 'Address on it', 'area')], 0, 'For hotels, SIM cards and the like, give a masked Aadhaar or use the Aadhaar app instead of a full copy. A child’s Aadhaar needs new fingerprints and photo at 5 and at 15.'],
      ['pan', 'PAN card', [F('no', 'PAN', 'pan', 1), nameOn, F('father', 'Father’s name on it'), F('dob', 'Date of birth on it', 'date')]],
      ['passport', 'Passport', [F('no', 'Passport number', 'passport', 1), nameOn, F('file', 'File number'), F('place', 'Place of issue'), on, exp], 270, 'Many countries want at least six months left on it.'],
      ['voter', 'Voter ID', [F('no', 'Voter ID (EPIC) number', 'voter', 1), nameOn, F('seat', 'Constituency and part number')]],
      ['licence', 'Driving licence', [F('no', 'Licence number', 'upper', 1), F('for', 'Vehicle classes'), F('place', 'RTO'), on, exp], 60],
      ['ration', 'Ration card', [F('no', 'Card number', 'upper', 1), F('type', 'Type of card'), F('head', 'Head of family'), F('shop', 'Fair price shop')]]]],
    ['Birth, family and community', 'people', [
      ['birth', 'Birth certificate', [F('no', 'Registration number', 'text', 1), nameOn, F('dob', 'Date of birth', 'date'), F('place', 'Place of birth'), by, on], 0, 'For anyone born from October 2023, this is the main proof of date and place of birth.'],
      ['caste', 'Caste certificate', [F('no', 'Certificate number', 'text', 1), F('caste', 'Caste and category (SC, ST, OBC, BC)'), by, on, exp], 45, 'An OBC non-creamy layer certificate is usually asked for afresh for the current financial year.'],
      ['income', 'Income or EWS certificate', [F('no', 'Certificate number', 'text', 1), F('sum', 'Yearly income'), by, on, exp], 45],
      ['domicile', 'Domicile or residence', [F('no', 'Certificate number', 'text', 1), F('state', 'State'), by, on, exp], 45],
      ['marriage', 'Marriage certificate', [F('no', 'Registration number', 'text', 1), F('with', 'Married to'), F('date', 'Date of marriage', 'date'), by, on], 0, 'The nikah nama can be added here as a scan too.'],
      ['disability', 'Disability card (UDID)', [F('no', 'UDID number', 'upper', 1), F('type', 'Type and percentage'), on, exp], 60],
      ['death', 'Death certificate', [F('no', 'Registration number', 'text', 1), F('date', 'Date', 'date'), F('place', 'Place'), by, on], 0, 'Banks, insurers and EPFO each ask for certified copies. Ask for several when you register.']]],
    ['Health', 'heart', [
      ['abha', 'ABHA card', [F('no', 'ABHA number', 'abha', 1), F('addr', 'ABHA address'), ph]],
      ['ayushman', 'Ayushman card (PM-JAY)', [F('no', 'Card number', 'upper', 1), F('fam', 'Family ID'), help]],
      ['healthins', 'Health insurance', [F('no', 'Policy number', 'text', 1), F('co', 'Company'), F('sum', 'Cover amount'), F('who', 'People covered'), F('tpa', 'TPA and member ID'), exp, help], 30, 'In a hospital, the policy number, the member ID and the helpline are asked for first.'],
      ['medical', 'Medical summary', [F('blood', 'Blood group'), F('allergy', 'Allergies', 'area'), F('ill', 'Illnesses and operations', 'area'), F('med', 'Regular medicines', 'area'), F('doc', 'Doctor and phone')]],
      ['vaccine', 'Vaccination record', [F('no', 'Card or reference number'), F('next', 'Next one due', 'date')]]]],
    ['Education', 'file', [
      ['x', '10th certificate', [F('roll', 'Roll number', 'text', 1), F('board', 'Board'), F('school', 'School'), F('year', 'Year of passing'), F('mark', 'Marks or grade')], 0, 'The 10th certificate is widely used as proof of date of birth.'],
      ['xii', '12th certificate', [F('roll', 'Roll number', 'text', 1), F('board', 'Board'), F('school', 'School or college'), F('year', 'Year of passing'), F('mark', 'Marks or grade'), F('stream', 'Subjects')]],
      ['degree', 'Degree or diploma', [F('course', 'Course'), F('no', 'Enrolment or roll number', 'text', 1), F('uni', 'University'), F('college', 'College'), F('year', 'Year of passing'), F('mark', 'Marks or CGPA')]],
      ['school', 'Transfer or bonafide certificate', [F('no', 'Certificate number'), F('school', 'School or college'), on, F('apaar', 'APAAR ID', 'text', 1)]],
      ['course', 'Other certificate', [F('course', 'Course or exam'), F('no', 'Certificate number', 'text', 1), by, on, exp], 45]]],
    ['Bank, savings and tax', 'lock', [
      ['bank', 'Bank account', [F('bank', 'Bank and branch'), F('no', 'Account number', 'digits', 1), F('ifsc', 'IFSC', 'ifsc'), F('type', 'Type (savings, current, joint)'), F('cif', 'Customer ID (CIF)', 'text', 1), F('upi', 'UPI ID'), ph, nom], 0, 'A scan of a cancelled cheque or the first passbook page is what most offices ask for.'],
      ['pf', 'Provident fund (EPF)', [F('no', 'UAN', 'uan', 1), F('member', 'Member ID', 'upper', 1), F('co', 'Employer'), nom, ph], 0, 'Check that the e-nomination is done on the EPFO website. Without it the family’s claim takes much longer.'],
      ['nps', 'NPS', [F('no', 'PRAN', 'uan', 1), F('co', 'Bank or office where opened'), nom, ph]],
      ['fd', 'Fixed deposit, PPF or post office', [F('no', 'Account or receipt number', 'text', 1), F('co', 'Bank or post office'), F('sum', 'Amount'), F('rate', 'Interest'), exp, nom], 15],
      ['invest', 'Shares or mutual funds', [F('no', 'Demat account or folio number', 'text', 1), F('co', 'Broker or fund house'), F('client', 'Client ID', 'text', 1), nom]],
      ['pension', 'Pension', [F('no', 'PPO number', 'text', 1), F('co', 'Bank or office'), F('life', 'Life certificate due', 'date'), nom]],
      ['loan', 'Loan or locker', [F('no', 'Loan or locker number', 'text', 1), F('co', 'Bank and branch'), F('sum', 'Amount and instalment'), F('key', 'Where the key and papers are'), F('end', 'Ends on', 'date'), nom]],
      ['tax', 'Income tax return', [F('year', 'Year'), F('no', 'Acknowledgement number', 'text', 1), F('ca', 'Accountant and phone')]]]],
    ['Insurance', 'shield', [
      ['lifeins', 'Life insurance', [F('no', 'Policy number', 'text', 1), F('co', 'Company'), F('plan', 'Plan'), F('sum', 'Sum assured'), F('prem', 'Premium and how often'), F('due', 'Next premium due', 'date'), F('mat', 'Matures on', 'date'), nom, help], 0, 'The family needs the policy number, the company and the nominee to make a claim.'],
      ['motor', 'Vehicle insurance', [F('no', 'Policy number', 'text', 1), F('co', 'Company'), F('reg', 'Vehicle number', 'upper'), exp, help], 30]]],
    ['Home, vehicle and work', 'home', [
      ['rc', 'Vehicle registration (RC)', [F('no', 'Vehicle number', 'upper'), F('model', 'Make and model'), F('chassis', 'Chassis number', 'upper', 1), F('engine', 'Engine number', 'upper', 1), exp, F('puc', 'Pollution certificate until', 'date')], 60],
      ['property', 'House or land papers', [F('what', 'What and where', 'area'), F('no', 'Document or survey number', 'text', 1), F('owner', 'Owners'), F('reg', 'Sub-registrar office'), on, F('orig', 'Where the originals are')]],
      ['bill', 'Electricity, water or gas', [F('no', 'Consumer number', 'text', 1), F('co', 'Company'), F('name', 'In whose name'), help]],
      ['work', 'Work or business papers', [F('co', 'Employer or business'), F('no', 'Employee, GST or Udyam number', 'text', 1), F('from', 'From', 'date'), F('to', 'Until', 'date')]]]],
    ['Other', 'edit', [
      ['will', 'Will (wasiyat)', [F('orig', 'Where the original is'), F('who', 'Who carries it out'), on, F('law', 'Lawyer and phone')], 0, 'For the family, knowing where the original is matters most.'],
      ['other', 'Something else', [F('no', 'Number', 'text', 1), by, on, exp], 45]]]
  ];
  const KIND = Object.create(null); GROUPS.forEach(g => g[2].forEach(k => KIND[k[0]] = { id: k[0], name: k[1], fields: k[2], soon: k[3] || 45, tip: k[4], ic: g[1], group: g[0] })); const kindOf = k => KIND[k] || KIND.other;
  const DUE = { exp: 'Valid until', due: 'Premium due', next: 'Due', life: 'Life certificate due', puc: 'Pollution certificate until', mat: 'Matures' };
  const FILES = 4, PDF_MAX = 3e6, IDLE = 3e5, HIDDEN = 18e4;

  /* ---------- locks ---------- */
  const C = crypto.subtle, te = new TextEncoder(), rnd = n => crypto.getRandomValues(new Uint8Array(n)), hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const to64 = b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), glue = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.byteLength, 0)); let i = 0; l.forEach(x => { o.set(new Uint8Array(x), i); i += x.byteLength; }); return o; };
  const aes = raw => C.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(raw, data, aad) { const iv = rnd(12); return glue(iv, await C.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, await aes(raw), data)); }
  async function unseal(raw, box, aad) { try { return new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12), additionalData: te.encode(aad) }, await aes(raw), box.subarray(12))); } catch (e) { throw new ApiError({ code: 'damaged', msg: 'This could not be opened. It may be damaged.' }); } }
  const stretch = async (bits, salt, info) => C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, await C.importKey('raw', bits, 'HKDF', false, ['deriveBits']), 256);
  const EC = { name: 'ECDH', namedCurve: 'P-256' }, kidOf = async pub => hex(await C.digest('SHA-256', pub)).slice(0, 32);
  async function wrapFor(pub64, kid, pid, uid, keys) {
    const pub = un64(pub64); if (await kidOf(pub) !== kid) throw new ApiError({ msg: 'This person’s key does not match. Nothing was shared.' });
    const e = await C.generateKey(EC, false, ['deriveBits']), ep = await C.exportKey('raw', e.publicKey), bits = await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', pub, EC, false, []) }, e.privateKey, 256);
    return to64(glue(ep, await seal(await stretch(bits, glue(ep, pub), 'family-papers-1|' + pid + '|' + uid), te.encode(JSON.stringify(keys)), pid + '|' + uid)));
  }
  async function unwrap(w, pid) {
    const b = un64(w), ep = b.slice(0, 65), bits = await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', ep, EC, false, []) }, K.priv, 256), uid = me().userId;
    return JSON.parse(new TextDecoder().decode(await unseal(await stretch(bits, glue(ep, K.pub), 'family-papers-1|' + pid + '|' + uid), b.subarray(65), pid + '|' + uid)));
  }
  /* the recovery code: 20 letters and numbers without look-alikes, 100 bits, so it can't be guessed even by someone who has the whole Google account */
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newCode = () => Array.from(rnd(20), b => ABC[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-'), cleanCode = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const codeKey = async (code, uid) => C.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('family-papers-code|' + uid), iterations: 6e5 }, await C.importKey('raw', te.encode(cleanCode(code)), 'PBKDF2', false, ['deriveBits']), 256);

  /* kept apart from the rest of the app's storage, so that signing out does not throw the key away. It is of no use without the PIN */
  const Box = (() => {
    let db, mem = {}; const open = () => db || (db = new Promise(r => { try { const q = indexedDB.open('family-tree-keys' + (CFG.demo ? '-preview' : ''), 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } }));
    const run = async (mode, f, fb) => { const d = await open(); if (!d) return fb(); return new Promise((y, n) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => y(q.result); t.onabort = t.onerror = () => n(new ApiError({ msg: 'This phone could not keep the key. Please free some space and try again.' })); }); };
    return { get: k => run('readonly', s => s.get(k), () => mem[k]), set: (k, v) => run('readwrite', s => s.put(v, k), () => { mem[k] = v; }) };
  })();

  /* ---------- open and shut ---------- */
  let K = null, L = null, root = null, seen = 0, hid = 0; const pics = new Map();
  ['papers.open', 'papers.list', 'papers.get', 'papers.file', 'papers.put', 'papers.addfile', 'papers.share', 'papers.setup', 'papers.answer'].forEach(o => SAFE.add(o));
  function shut(msg) { const had = !!K; K = L = null; pics.forEach(u => URL.revokeObjectURL(u)); pics.clear(); if (root) { const r = root; root = null; pop(r); } if (had && msg) toast(msg); }
  ['pointerdown', 'keydown', 'input'].forEach(n => addEventListener(n, () => seen = Date.now(), true));
  document.addEventListener('visibilitychange', () => { hid = document.visibilityState === 'hidden' ? Date.now() : 0; });
  function stale() { return !S.token || !S.data || K.uid !== S.data.me.userId || S.as || Date.now() - seen > IDLE || (hid && Date.now() - hid > HIDDEN); }
  setInterval(() => { if (K && stale()) shut(S.data && !S.as ? 'Documents are locked again.' : ''); }, 2000);
  /* back after a long time away: shut before anything can be seen */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && K && Date.now() - seen > HIDDEN) shut('Documents are locked again.'); });
  let asking = null;
  async function call(op, args) {
    try { return await api(op, Object.assign({ ticket: K && K.ticket }, args)); }
    catch (e) { if (e.code !== 'pin' || !K) throw e; await (asking = asking || pinAgain().finally(() => asking = null)); return api(op, Object.assign({ ticket: K.ticket }, args)); }
  }
  function pinAgain() { return new Promise((y, n) => { let ok = false; const p = pinInput('ppin2', '6-digit PIN'), s = sheet('Type your PIN again', [h('p', {}, 'It has been a while. Nothing you typed is lost.'), p, doBtn('Continue', async () => { const r = await api('papers.open', { pin: p.querySelector('input').value }); K.ticket = r.ticket; ok = true; pop(s); }, 'main')], { gone: () => ok ? y() : n(new ApiError({ msg: 'Not saved. The documents need your PIN.' })) }); p.querySelector('input').focus(); }); }

  async function useKey(pk8, kid, ticket) {
    const priv = await C.importKey('pkcs8', pk8, EC, true, ['deriveBits']), j = await C.exportKey('jwk', priv), pub = glue(new Uint8Array([4]), un64(j.x.replace(/-/g, '+').replace(/_/g, '/')), un64(j.y.replace(/-/g, '+').replace(/_/g, '/'))); if (await kidOf(pub) !== kid) throw new ApiError({ msg: 'This key does not fit. Please try again.' });
    seen = Date.now(); K = { uid: me().userId, priv: await C.importKey('pkcs8', pk8, EC, false, ['deriveBits']), pub, kid, ticket };
  }
  const boxKey = half => stretch(un64(half), te.encode('family-papers-phone'), 'phone');
  async function keepKey(pk8, kid, half) { await Box.set(me().userId, { kid, box: await seal(await boxKey(half), pk8, kid) }); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } }

  /* the way in. After it, then() shows what was asked for */
  function open(pid, ask) {
    if (S.as) return toast('You are only looking. Documents can’t be opened this way.'); if (!S.online) return toast('Documents need the internet. They are never kept on the phone.'); if (!me().personId) return toast('This sign-in is not linked to a person.');
    const then = () => { drawRoot(); if (ask) askFor(pid); else if (pid) personPage(pid); }; if (K && !stale()) return load().then(then).catch(e => toast(e.message)); K = null;
    const pin = pinInput('ppin', 'Your 6-digit PIN'), inp = pin.querySelector('input'), msg = h('p', { cls: 'note', role: 'alert' });
    const go = doBtn('Open', async () => { msg.textContent = ''; try { const v = inp.value; inp.value = ''; if (!/^\d{6}$/.test(v)) throw new ApiError({ msg: 'Please type your 6-digit PIN.' }); const r = await api('papers.open', { pin: v }); await enter(r, () => { pop(s); }, then); } catch (e) { if (!(e instanceof ApiError)) throw e; msg.textContent = e.message; } }, 'main');
    inp.addEventListener('input', () => { if (inp.value.length === 6) go.click(); });
    const s = sheet('Family documents', [h('div', { cls: 'pgate' }, h('span', { cls: 'pic1' }, icon('lock')), h('p', {}, 'Your PIN is asked for here every time, also right after opening the app.')), h('form', { cls: 'sec', onsubmit: e => { e.preventDefault(); go.click(); } }, pin, msg, go, h('button', { type: 'submit', hidden: true }))]); inp.focus();
  }
  async function enter(r, done, then) {
    if (!r.key) { done(); return firstTime(r, then); }
    const mine = await Box.get(me().userId); let pk8 = null; if (mine && mine.kid === r.key.kid) try { pk8 = await unseal(await boxKey(r.key.half), mine.box, mine.kid); } catch (e) { }
    if (!pk8) { done(); return newPhone(r, then); } await useKey(pk8, r.key.kid, r.ticket); await load(); done(); then();
  }
  const line = (ic, b, s) => h('div', { cls: 'item' }, h('span', { cls: 'pic1' }, icon(ic)), h('span', { cls: 't' }, h('b', {}, b), h('small', {}, s)));
  function codeBox(code) { const text = 'Family Tree, recovery code for documents of ' + ((P(me().personId) || {}).name || 'me') + ': ' + code; return [h('p', { cls: 'pcode', translate: 'no' }, code), h('div', { cls: 'btns fill' }, btn('Copy', () => copyText(code, 'Copied. Paste it where you keep passwords.', true), 'small'), btn('Save as a file', () => download('Family documents recovery code.txt', new Blob([text], { type: 'text/plain' })), 'small'))]; }
  function firstTime(r, then, replace) {
    const code = newCode(), last = h('input', { maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', cls: 'pin', 'aria-label': 'Last 4 letters of the code' });
    const it = screen(replace ? 'Start again' : 'Set up documents', () => h('div', { cls: 'wrap' }, !replace && h('div', { cls: 'list' }, line('lock', 'Locked on your phone', 'Numbers and scans are locked before they leave it. Not even an Admin can read them.'), line('people', 'You choose who opens each one', 'For always or for a few days'), line('ask', 'Others can ask', 'You say yes or no')),
      h('div', { cls: 'sec' }, h('h2', {}, 'Your recovery code'), h('p', {}, 'If you lose this phone, only this code opens your documents on a new one. Write it on paper, or keep it with your passwords. Don’t send it to anyone.'), codeBox(code)),
      field('Type the last 4 letters or numbers of the code', last, 'This shows that you have kept it.'),
      doBtn('I have kept it. Continue', async () => {
        if (cleanCode(last.value) !== cleanCode(code).slice(-4)) throw new ApiError({ msg: 'That does not match the last 4 of the code.' });
        const k = await C.generateKey(EC, true, ['deriveBits']), pub = await C.exportKey('raw', k.publicKey), pk8 = new Uint8Array(await C.exportKey('pkcs8', k.privateKey)), kid = await kidOf(pub), half = to64(rnd(32));
        await keepKey(pk8, kid, half); await api('papers.setup', { ticket: r.ticket, kid, pub: to64(pub), half, back: to64(await seal(await codeKey(code, me().userId), pk8, kid)), replace });
        await useKey(pk8, kid, r.ticket); await load(); pop(it); then();
      }, 'main')));
  }
  function newPhone(r, then) {
    const code = h('input', { autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 40 });
    const it = screen('Documents on this phone', () => h('div', { cls: 'wrap' }, h('p', {}, 'Your documents were set up on another phone or browser. Please type your recovery code once to open them here too.'), field('Recovery code, 20 letters and numbers', code),
      doBtn('Open', async () => { if (cleanCode(code.value).length !== 20) throw new ApiError({ msg: 'The code has 20 letters and numbers. Please check it.' }); let pk8; try { pk8 = await unseal(await codeKey(code.value, me().userId), un64(r.key.back), r.key.kid); } catch (e) { throw new ApiError({ msg: 'That code is not right.' }); } await keepKey(pk8, r.key.kid, r.key.half); await useKey(pk8, r.key.kid, r.ticket); await load(); pop(it); then(); }, 'main'),
      h('section', { cls: 'sec' }, h('h2', {}, 'If you have lost the code'), h('p', {}, 'If your old phone still works, open the documents there and choose “New recovery code”. Otherwise you can start again. Then the relatives who hold a document with you can give it back. What nobody else has is lost for good and must be added again.'),
        btn('Start again', async () => { if (await ask('Start again with a new key?', 'Documents that only you could open can never be opened again, not by anyone. Relatives can give back what they also have.', 'Start again', 'bad')) { pop(it); firstTime(r, then, r.key.kid); } }, 'bad small'))));
  }

  /* ---------- the list ---------- */
  async function load() {
    const l = await call('papers.list'); if (l.kid !== K.kid) { shut('Your documents were set up again on another phone. Please open them once more.'); throw new ApiError({ msg: 'Please open the documents again.' }); }
    for (const p of l.papers) { if (!p.w) continue; try { p.keys = await unwrap(p.w, p.id); p.d = un64(p.keys.d); p.label = new TextDecoder().decode(await unseal(p.d, un64(p.lab), p.id + '|label')); } catch (e) { p.broken = true; } }
    L = l; return l;
  }
  const again = async () => { await load(); refresh().catch(() => { }); drawAll(); };
  function drawAll() { stack.slice().forEach(s => { if (s.papers && s.draw) s.draw(); }); }
  const whoIs = x => x.p && P(x.p) ? P(x.p).name : x.name || 'A relative', firstName = id => P(id) ? P(id).name : 'someone no longer in the tree', userFor = pid => Object.keys(L.people).find(u => L.people[u].p === pid), isMe = id => id === me().personId, whose = id => isMe(id) ? 'your' : firstName(id) + '’s';
  const until = t => { const d = new Date(t), s = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), tm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'until ' + tm + ' today' : 'until ' + s + ', ' + tm; };
  const day = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? `${+m[3]} ${Core.MON[m[2] - 1]} ${m[1]}` : v || ''; };
  /* dates that matter are remembered on this phone as day and kind only, after a document was opened here */
  const dues = () => { try { return JSON.parse(own('due' + me().userId) || '{}'); } catch (e) { return {}; } };
  function noteDue(p, f) { const d = dues(), l = kindOf(p.kind).fields.filter(x => DUE[x.k] && /^\d{4}-/.test(f[x.k] || '')).map(x => [x.k, f[x.k]]); delete d[p.id]; if (l.length) d[p.id] = l; own('due' + me().userId, JSON.stringify(d)); }
  function dueList() { const d = dues(), o = []; L.papers.forEach(p => (d[p.id] || []).forEach(x => { const n = Math.ceil((new Date(x[1]) - Date.now()) / 864e5); if (n <= (x[0] === 'exp' ? kindOf(p.kind).soon : 30) && n > -400) o.push({ p, n, k: x[0], v: x[1] }); })); return o.sort((a, b) => a.n - b.n); }

  function paperRow(p) {
    const k = kindOf(p.kind), sub = !p.w ? 'You can’t open it yet. ' + whoIs(p.from) + ' can give it to you.' : p.broken ? 'Can’t be opened with this key' : [p.label !== k.name && p.label, p.exp ? 'Yours ' + until(p.exp) : '', p.keep ? (p.has || []).length > 1 ? 'With ' + ((p.has || []).length - 1) + ' other' + (p.has.length > 2 ? 's' : '') : 'Only you' : 'From ' + whoIs(p.from)].filter(Boolean).join(' · ');
    return h('button', { type: 'button', cls: 'item', disabled: !p.w && !p.keep, onclick: () => p.w && !p.broken ? paperPage(p.id) : p.keep && removeBroken(p) }, h('span', { cls: 'pic1' }, icon(k.ic)), h('span', { cls: 't' }, h('b', {}, k.name), h('small', {}, sub)), p.w && icon('next'));
  }
  async function removeBroken(p) { if (await ask('Delete this document?', 'It can’t be opened with your key any more. Deleting it can’t be undone.', 'Delete', 'bad')) try { await call('papers.del', { id: p.id }); await again(); } catch (e) { toast(e.message); } }
  function page(title, draw) { const it = screen(title, draw, { papers: true }); return it; }
  function drawRoot() {
    if (root) return root.draw(); root = page('Family documents', () => {
      const w = h('div', { cls: 'wrap' }), by = {}; if (!L) return w; w.append(...requests());
      const due = dueList(); if (due.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Coming up'), h('div', { cls: 'list' }, due.slice(0, 5).map(x => h('button', { type: 'button', cls: 'item', onclick: () => paperPage(x.p.id) }, h('span', { cls: 'pic1' }, icon('time')), h('span', { cls: 't' }, h('b', {}, `${kindOf(x.p.kind).name}, ${firstName(x.p.about)}`), h('small', {}, `${DUE[x.k]} ${day(x.v)}` + (x.n < 0 ? '. This date has passed' : x.n === 0 ? '. Today' : `. ${x.n} day${x.n > 1 ? 's' : ''} left`))), icon('next'))))));
      w.append(h('div', { cls: 'btns fill' }, btn('Add a document', () => choosePerson('Whose document is it?', addable(), id => addTo(id)), 'main', 'plus'), btn('Ask for one', () => askFor(), '', 'ask')));
      L.papers.forEach(p => { const id = p.about || 'gone'; (by[id] = by[id] || []).push(p); }); const order = Object.keys(by).sort((a, b) => isMe(b) - isMe(a) || (P(a) ? numKey(a) : '~~').localeCompare(P(b) ? numKey(b) : '~~'));
      if (!order.length) w.append(h('div', { cls: 'box' }, h('p', {}, 'Nothing here so far. A good start is your own Aadhaar, PAN and one bank account.')));
      else w.append(h('section', { cls: 'sec' }, h('h2', {}, 'People'), h('div', { cls: 'list' }, order.map(id => { const n = by[id].length, s = n + ' document' + (n > 1 ? 's' : ''); return P(id) ? row(id, isMe(id) ? 'You. ' + s : s, () => personPage(id), icon('next')) : by[id].map(paperRow); }))));
      const wait = L.asks.filter(a => a.mine && !a.yes); if (wait.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'You asked for'), h('div', { cls: 'list' }, wait.map(a => h('div', { cls: 'item' }, h('span', { cls: 't' }, h('b', {}, `${kindOf(a.kind).name}, ${firstName(a.about)}`), h('small', {}, 'No answer so far')), doBtn('Take back', async () => { await call('papers.answer', { id: a.id }); await again(); }, 'small'))))));
      w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Safety'), h('div', { cls: 'list' }, h('button', { type: 'button', cls: 'item', onclick: safety }, h('span', { cls: 'pic1' }, icon('shield')), h('span', { cls: 't' }, h('b', {}, 'How safe is this?'), h('small', {}, 'What is protected, and what is not')), icon('next')), h('button', { type: 'button', cls: 'item', onclick: renewCode }, h('span', { cls: 'pic1' }, icon('edit')), h('span', { cls: 't' }, h('b', {}, 'New recovery code'), h('small', {}, 'If you lost the old one or someone saw it')), icon('next'))), btn('Lock now', () => shut('Documents are locked.'), '', 'lock')));
      return w;
    }); root.gone = () => { root = null; if (K) { const ticket = K.ticket; K = L = null; pics.forEach(u => URL.revokeObjectURL(u)); pics.clear(); api('papers.close', { ticket }, true).catch(() => { }); } };
  }
  function safety() {
    page('How safe is this?', () => h('div', { cls: 'wrap' }, h('h2', {}, 'What protects you'), h('ul', { cls: 'steps' }, ['Numbers, names and scans are locked on your phone before they are sent. The family’s Google account holds only locked files.', 'An Admin, or someone who gets into the Google account, can’t read them.', 'A stolen phone does not open them without your PIN. Five wrong tries lock the PIN for 15 minutes.', 'You see who opened each document and when.', 'Nothing is kept on the phone for reading without internet.'].map(t => h('li', {}, t))), h('h2', {}, 'What it can’t do'), h('ul', { cls: 'steps' }, ['Someone who has opened a document can keep a copy or a screenshot. When their time is over or you take it back, they can’t open it here any more, but what they kept stays with them.', 'What kind of document it is, whose it is and who may open it can be seen in the family’s Google account.', 'The app itself comes from the family’s web page. Whoever controls that page or the Google account could change the app. Keep both accounts on 2-step verification.', 'If you lose your phone and your recovery code, only a relative who also has the document can give it back.', 'This is not an official proof. For that use DigiLocker, the Aadhaar app or the original.'].map(t => h('li', {}, t))), h('h2', {}, 'Never put these here'), h('p', {}, 'Bank or app passwords, ATM, UPI or card PINs, the CVV on a card, or any OTP. No relative and no office ever needs them.')));
  }
  function renewCode() {
    const pin = pinInput('ppin3', 'Your 6-digit PIN'), s = sheet('New recovery code', [h('p', {}, 'The old code stops working as soon as you continue.'), pin, doBtn('Make a new code', async () => {
      const r = await api('papers.open', { pin: pin.querySelector('input').value }), m = await Box.get(me().userId), pk8 = await unseal(await boxKey(r.key.half), m.box, m.kid), code = newCode(); K.ticket = r.ticket; await call('papers.back', { kid: K.kid, back: to64(await seal(await codeKey(code, me().userId), pk8, K.kid)) }); pop(s);
      page('Your new recovery code', () => h('div', { cls: 'wrap' }, h('p', {}, 'Write it down now. It is shown only once.'), codeBox(code)));
    }, 'main')]);
  }

  /* ---------- people ---------- */
  const near = () => Core.nearSet(S.ix, me().personId), addable = () => Object.keys(near()).filter(id => P(id) && !P(id).part).sort((a, b) => isMe(b) - isMe(a) || near()[a] - near()[b]);
  function choosePerson(title, ids, fn) { const s = sheet(title, h('div', { cls: 'list' }, ids.map(id => row(id, isMe(id) ? 'You' : cap((rel(me().personId, id) || {}).short || ''), () => { pop(s); fn(id); }, icon('next'))))); }
  function personPage(id) {
    page(firstName(id), () => { if (!L) return h('div'); const l = L.papers.filter(p => p.about === id), can = isMe(id) || near()[id], w = h('div', { cls: 'wrap' }); w.append(row(id, isMe(id) ? 'You' : cap((rel(me().personId, id) || {}).short || ''), () => { }, null));
      w.append(h('div', { cls: 'btns fill' }, can && btn('Add a document', () => addTo(id), 'main', 'plus'), !isMe(id) && btn('Ask for one', () => askFor(id), '', 'ask')));
      GROUPS.forEach(g => { const m = l.filter(p => kindOf(p.kind).group === g[0]); if (m.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, g[0]), h('div', { cls: 'list' }, m.map(paperRow)))); });
      if (!l.length) w.append(h('p', { cls: 'note' }, isMe(id) ? 'You have not added anything so far.' : `You have no documents of ${firstName(id)}. You can ask for the one you need.`)); return w; });
  }
  function kindPicker(title, fn) { const s = sheet(title, GROUPS.map(g => h('section', { cls: 'sec' }, h('h3', {}, g[0]), h('div', { cls: 'pkinds' }, g[2].map(k => h('button', { type: 'button', onclick: () => { pop(s); fn(k[0]); } }, icon(g[1]), k[1])))))); }
  const addTo = id => kindPicker('Which document?', k => editPaper({ about: id, kind: k }));

  /* ---------- numbers ---------- */
  const V = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]], W = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]; for (let i = 1; i < 8; i++) { const a = [1, 5, 7, 6, 2, 8, 3, 0, 9, 4]; W.push(W[i - 1].map(x => a[x])); }
  const verhoeff = s => [...s].reverse().reduce((c, d, i) => V[c][W[i % 8][+d]], 0) === 0, luhn = s => [...s].reverse().reduce((n, d, i) => n + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : +d), 0) % 10 === 0;
  const tight = v => v.replace(/[\s-]/g, ''), CHECK = { aadhaar: v => /^[2-9]\d{11}$/.test(tight(v)) && verhoeff(tight(v)), pan: v => /^[A-Z]{5}\d{4}[A-Z]$/.test(tight(v)), passport: v => /^[A-Z]\d{7}$/.test(tight(v)), voter: v => /^[A-Z]{3}\d{7}$/.test(tight(v)), ifsc: v => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(tight(v)), abha: v => /^\d{14}$/.test(tight(v)), uan: v => /^\d{12}$/.test(tight(v)), digits: v => /^\d{6,20}$/.test(tight(v)) };
  const UP = { pan: 1, passport: 1, voter: 1, ifsc: 1, upper: 1 }, nice = (t, v) => t === 'aadhaar' ? tight(v).replace(/(.{4})(?=.)/g, '$1 ') : t === 'abha' ? tight(v).replace(/^(.{2})(.{4})(.{4})(.{4})$/, '$1-$2-$3-$4') : t === 'date' ? day(v) : v, plain = (t, v) => ['aadhaar', 'abha', 'uan', 'digits', 'pan', 'ifsc', 'voter', 'passport'].includes(t) ? tight(v) : t === 'date' ? day(v) : v;
  const dots = v => v.length <= 4 ? '••••' : '•••• •••• ' + tight(v).slice(-4);

  /* ---------- adding and changing ---------- */
  async function small(file) {
    let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new ApiError({ msg: `“${file.name}” is not a picture this phone can open.` }); }
    let side = 2000, q = .84, out; for (let n = 0; n < 6; n++) { const k = Math.min(1, side / Math.max(b.width, b.height)), c = h('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); out = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (out && out.size <= 9e5) break; side *= .86; q = Math.max(.6, q - .06); }
    b.close && b.close(); if (!out) throw new ApiError({ msg: 'This picture could not be read.' }); return new Uint8Array(await out.arrayBuffer());      /* drawn again, so place and camera data are gone */
  }
  async function editPaper(o, ask) {     /* o: {about, kind} for a new one, or an opened paper */
    const k = kindOf(o.kind), isNew = !o.id, id = o.id || uid(), old = o.data || { f: {}, files: [] }, inputs = {}, files = old.files.filter(f => isNew || o.have.includes(f.id)).map(f => Object.assign({}, f)); let dirty = false;
    const label = h('input', { maxlength: 60, value: old.label || '', placeholder: 'For example: SBI savings, old passport' }), notes = h('textarea', { maxlength: 1500, value: old.notes || '' }), scans = h('div', { cls: 'photos pscans' });
    k.fields.forEach(f => { const v = old.f[f.k] || ''; inputs[f.k] = f.t === 'area' ? h('textarea', { maxlength: 600, value: v }) : h('input', { value: v, maxlength: 160, type: f.t === 'date' ? 'date' : f.t === 'tel' ? 'tel' : 'text', autocomplete: 'off', spellcheck: 'false', inputmode: ['aadhaar', 'abha', 'uan', 'digits'].includes(f.t) ? 'numeric' : null, autocapitalize: UP[f.t] ? 'characters' : null }); });
    const inp = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, hidden: true }), cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    async function take(list) { dirty = true; for (const f of [...list]) { if (files.length >= FILES) { toast(`A document can have up to ${FILES} scans.`); break; } try { if (f.type === 'application/pdf') { if (f.size > PDF_MAX) throw new ApiError({ msg: 'This PDF is larger than 3 MB. Please choose a smaller one, or take photos of the pages.' }); files.push({ id: uid(), m: f.type, raw: new Uint8Array(await f.arrayBuffer()), src: f }); } else files.push({ id: uid(), m: 'image/jpeg', raw: await small(f), src: f }); } catch (e) { toast(e instanceof ApiError ? e.message : 'This file could not be read.'); } } paint(); }
    [inp, cam].forEach(x => x.addEventListener('change', () => { take(x.files); }));
    function paint() {
      scans.replaceChildren(...files.map((f, i) => h('div', {}, h('button', { type: 'button', 'aria-label': f.raw && f.m !== 'application/pdf' ? 'Crop or turn scan ' + (i + 1) : 'Scan ' + (i + 1), onclick: async () => { if (!f.raw || f.m === 'application/pdf') return; try { const c = await cropPhoto(new File([f.raw], 'scan.jpg', { type: 'image/jpeg' })); if (c) { f.raw = await small(c); f.url = null; paint(); } } catch (e) { toast('This picture could not be cropped.'); } } }, f.m === 'application/pdf' ? h('span', { cls: 'ppdf' }, icon('file'), 'PDF') : f.raw ? h('img', { src: f.url = f.url || URL.createObjectURL(new Blob([f.raw], { type: f.m })), alt: '' }) : scanImg(o, f)), h('button', { type: 'button', cls: 'btn small bad', onclick: () => { files.splice(i, 1); dirty = true; paint(); } }, 'Remove'))));
      hint.hidden = !files.some(f => f.raw && f.m !== 'application/pdf');
    }
    const hint = h('p', { cls: 'note', hidden: true }, 'Tap a picture to crop or turn it.');
    /* who gets it at once. The person it is about and whoever adds it always have it */
    const always = new Set([me().userId, userFor(o.about)].filter(Boolean)), give = new Set(), more = [];
    if (isNew) { const kid = P(o.about).minor || Core.isMinor(P(o.about), Core.today(Date.now(), 330)); Core.spousesOf(S.ix, o.about).concat(kid ? Core.parentsOf(S.ix, o.about) : []).forEach(p => { const u = userFor(p); if (u && !always.has(u)) { more.push(u); give.add(u); } }); }
    const who = h('div', { cls: 'list' }), paintWho = () => who.replaceChildren(...[...always].map(u => h('div', { cls: 'item' }, face(L.people[u].p), h('span', { cls: 't' }, h('b', {}, L.people[u].p === me().personId ? 'You' : firstName(L.people[u].p)), h('small', {}, u === me().userId ? 'Always' : 'It is about them, so always')))), ...more.map(u => h('label', { cls: 'item' }, face(L.people[u].p), h('span', { cls: 't' }, h('b', {}, firstName(L.people[u].p)), h('small', {}, L.people[u].kid ? 'Always, until you take it back' : 'Gets it after opening Documents once')), h('input', { type: 'checkbox', checked: give.has(u), onchange: e => e.target.checked ? give.add(u) : give.delete(u) }))), btn('Someone else', () => pickUser(u => { if (!more.includes(u)) more.push(u); give.add(u); paintWho(); }, [...always, ...more]), 'small', 'plus'));
    const go = doBtn(isNew ? 'Lock and save' : 'Save', async () => {
      const f = {}, bad = [], all = []; k.fields.forEach(x => { let v = inputs[x.k].value.trim(); if (UP[x.t]) v = v.toUpperCase(); if (!v) return; if (CHECK[x.t] && !CHECK[x.t](v)) bad.push(x.l); f[x.k] = CHECK[x.t] ? tight(v) : v; all.push(v); });
      if (!Object.keys(f).length && !files.length && !notes.value.trim()) throw new ApiError({ msg: 'Please fill in something or add a scan.' });
      if (o.kind !== 'loan' && [label.value, notes.value].concat(k.fields.filter(x => !CHECK[x.t]).map(x => f[x.k] || '')).some(v => (v.match(/(?:\d[ -]?){15,16}/g) || []).some(n => /^[3-6]/.test(tight(n)) && luhn(tight(n)))) && !await window.ask('Is this a card number?', 'It looks like the number on a debit or credit card. Please don’t keep card numbers here.', 'Save anyway')) return;
      if (bad.length && !await window.ask('Please check', bad.join(', ') + (bad.length > 1 ? ' don’t look' : ' doesn’t look') + ' right. There may be a typing mistake.', 'Save anyway')) return;
      await savePaper({ id, isNew, o, k, f, label: label.value.trim() || k.name, notes: notes.value.trim(), files, users: [...always, ...give], want: isNew }); dirty = false; await again(); pop(it); toast('Locked and saved.'); if (isNew && ask) answerWith(ask, id);
    }, 'main');
    const it = page((isNew ? '' : 'Change ') + k.name, () => h('div', { cls: 'wrap' }, h('p', { cls: 'note' }, cap(whose(o.about)) + ' document. Fill in only what you have.'), k.tip && h('div', { cls: 'box' }, h('p', {}, k.tip)),
      h('section', { cls: 'sec' }, h('h2', {}, 'Scan or photo'), scans, hint, inp, cam, h('div', { cls: 'btns fill' }, btn('Take a photo', () => cam.click(), 'small', 'camera'), btn('Choose a file', () => inp.click(), 'small', 'file')), h('p', { cls: 'note' }, 'Up to 4. Photos are made smaller, PDFs can be up to 3 MB.')),
      h('section', { cls: 'sec' }, h('h2', {}, 'Details'), k.fields.map(f => field(f.l, inputs[f.k])), field('Your own label', label), field('Notes', notes, 'No passwords, PINs, CVV or OTP.')), isNew ? h('section', { cls: 'sec' }, h('h2', {}, 'Who can open it'), who) : h('p', { cls: 'note' }, 'The same people keep access.'), go));
    it.draw = () => { }; it.leave = leaveCheck(() => dirty, () => it); it.body.addEventListener('input', () => dirty = true); paint(); paintWho();
  }
  async function savePaper(x) {
    const p = x.o, d = rnd(32), fkey = p.keys && p.keys.f ? un64(p.keys.f) : p.newKey = p.newKey || rnd(32), users = x.isNew ? x.users.filter(u => L.people[u] && L.people[u].kid) : [me().userId].concat((p.has || []).map(y => y.u).filter(u => u !== me().userId && L.people[u] && L.people[u].kid));
    /* the scans first get their locked form, so that nothing half made is sent */
    const fresh = []; for (const f of x.files) if (f.raw) fresh.push({ id: f.id, d: to64(await seal(fkey, f.raw, x.id + '|' + f.id)) });
    const enc = to64(await seal(d, te.encode(JSON.stringify({ f: x.f, label: x.label, notes: x.notes, files: x.files.map(f => ({ id: f.id, m: f.m })) })), x.id + '|details')), lab = to64(await seal(d, te.encode(x.label), x.id + '|label')), grants = {}; if (enc.length > 14000) throw new ApiError({ msg: 'There is too much text. Please make the notes shorter.' });
    await checkKeys(users); for (const u of users) { const had = (p.has || []).find(y => y.u === u), all = x.isNew || u === me().userId || !had || had.f; grants[u] = { w: await wrapFor(L.people[u].pub, L.people[u].kid, x.id, u, all ? { d: to64(d), f: to64(fkey) } : { d: to64(d) }), kid: L.people[u].kid, f: all ? 1 : 0, exp: had ? had.exp : 0 }; }
    const want = {}; if (x.isNew) x.users.filter(u => !grants[u]).forEach(u => want[u] = { f: 1 });
    const r = await call('papers.put', { id: x.id, create: x.isNew, v: p.v, about: p.about, kind: p.kind, enc, lab, keep: x.files.filter(f => !f.raw).map(f => f.id), grants, want }); p.v = r.v; for (const f of fresh) await call('papers.addfile', { id: x.id, fid: f.id, d: f.d });
    noteDue({ id: x.id, kind: p.kind }, x.f);
  }
  /* a key that differs from the one this phone saw before means a new phone, or someone pretending. A person has to decide */
  async function checkKeys(users) {
    const n = 'pins' + me().userId, pins = await Box.get(n) || {}, odd = users.filter(u => u !== me().userId && pins[u] && pins[u] !== L.people[u].kid);
    if (odd.length && !await window.ask('Please check first', odd.map(u => firstName(L.people[u].p)).join(', ') + (odd.length > 1 ? ' have' : ' has') + ' a new key. That happens after losing a phone and the recovery code. Call them and ask before you continue.', 'I have asked them', 'main')) throw new ApiError({ msg: 'Nothing was shared.' });
    users.forEach(u => pins[u] = L.people[u].kid); await Box.set(n, pins);
  }

  /* ---------- one document ---------- */
  async function getScan(p, f) { const key = p.id + f.id; if (pics.has(key)) return pics.get(key); const r = await call('papers.file', { id: p.id, fid: f.id }), b = new Blob([await unseal(un64(p.keys.f), un64(r.d), p.id + '|' + f.id)], { type: f.m === 'application/pdf' ? f.m : 'image/jpeg' }), u = URL.createObjectURL(b); u && pics.set(key, u); blobs.set(u, b); return u; }
  const blobs = new Map();
  function scanImg(p, f) { const i = h('img', { alt: 'Scan', cls: 'ph wait' }); getScan(p, f).then(u => { i.onload = () => i.classList.remove('wait'); i.src = u; }).catch(e => toast(e.message)); return i; }
  async function openData(id) {
    const p = L.papers.find(x => x.id === id), r = await call('papers.get', { id }), data = JSON.parse(new TextDecoder().decode(await unseal(p.d, un64(r.enc), id + '|details'))); data.f = data.f || {}; data.files = (Array.isArray(data.files) ? data.files : []).filter(f => /^[a-z0-9]+$/.test(f.id)); return Object.assign({}, p, { data, have: r.have });
  }
  async function paperPage(id) {
    let p; busyBar(1); try { p = await openData(id); } catch (e) { if (['stale', 'gone', 'damaged'].includes(e.code)) again().catch(() => { }); return toast(e instanceof ApiError ? e.message : 'This could not be opened.'); } finally { busyBar(-1); } noteDue(p, p.data.f);
    const k = kindOf(p.kind), show = new Set(), it = page(k.name, () => {
      const now = L && L.papers.find(x => x.id === id); if (!now || !now.w) { setTimeout(() => pop(it)); return h('div'); } if (now.v !== p.v) { openData(id).then(x => { p = x; it.draw(); }).catch(() => pop(it)); return h('div', { cls: 'wrap' }, h('div', { cls: 'spin' })); } p = Object.assign({}, p, now, { data: p.data, have: p.have });
      const w = h('div', { cls: 'wrap' }), fs = k.fields.filter(f => p.data.f[f.k]), files = p.data.files.filter(f => p.have.includes(f.id)), text = () => [k.name + (p.about ? ', ' + firstName(p.about) : '')].concat(fs.map(f => f.l + ': ' + nice(f.t, p.data.f[f.k])), p.data.notes ? ['Notes: ' + p.data.notes] : []).join('\n');
      w.append(p.about ? row(p.about, p.data.label !== k.name ? p.data.label : isMe(p.about) ? 'You' : '', () => { }, null) : h('h2', {}, p.data.label)); if (p.exp) w.append(h('div', { cls: 'box' }, h('p', {}, 'You can open this ' + until(p.exp) + '.')));
      if (fs.length) w.append(h('section', { cls: 'sec' }, h('div', { cls: 'kv pkv' }, fs.map(f => { const v = p.data.f[f.k], hide = f.m && !show.has(f.k); return h('div', {}, h('span', {}, h('small', {}, f.l), h('b', { cls: f.m ? 'num' : '' }, hide ? dots(v) : nice(f.t, v))), h('span', { cls: 'btns' }, f.m && h('button', { type: 'button', cls: 'icon', 'aria-label': (hide ? 'Show ' : 'Hide ') + f.l, onclick: () => { hide ? show.add(f.k) : show.delete(f.k); it.draw(); } }, icon('eye')), btn('Copy', () => copyText(plain(f.t, v), f.l + ' copied.', f.m), 'small'))); })), fs.length > 1 && btn('Copy all details', () => copyText(text(), 'All details copied.', true), 'small')));
      if (p.data.notes) w.append(h('div', { cls: 'box' }, h('p', { style: { whiteSpace: 'pre-wrap' }, dir: 'auto' }, p.data.notes)));
      if (files.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Scans'), p.f ? [h('div', { cls: 'pfull' }, files.map((f, i) => f.m === 'application/pdf' ? doBtn('Save PDF ' + (i + 1) + ' to open it', async () => { const u = await getScan(p, f); await download(k.name + '.pdf', blobs.get(u)); }, '', 'file') : h('button', { type: 'button', 'aria-label': 'See scan ' + (i + 1) + ' in full', onclick: () => bigScan(p, f) }, scanImg(p, f)))), btn('Send or save a copy', () => sendCopy(p, k, files), 'small', 'share')] : h('p', { cls: 'note' }, 'There is a scan too, but only the details were shared with you. You can ask for it.')));
      if (k.tip && !p.exp) w.append(h('p', { cls: 'note' }, k.tip));
      if (p.keep) {
        w.append(h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Who can open it'), btn('Give access', () => shareWith(p), 'small', 'plus')), h('div', { cls: 'list' }, (p.has || []).map(x => { const own_ = p.about && x.p === p.about, mine = x.u === me().userId; return h('div', { cls: 'item' }, x.p && P(x.p) ? face(x.p) : h('span', { cls: 'pic1' }, icon('person')), h('span', { cls: 't' }, h('b', {}, mine ? 'You' : whoIs(x)), h('small', {}, [x.exp ? cap(until(x.exp)) : 'Always', !x.f && 'details only'].filter(Boolean).join(', '))), !own_ && !mine && doBtn('Take back', async () => { if (await window.ask('Take it back?', whoIs(x) + ' can’t open it here any more. A copy they kept stays with them.', 'Take back', 'bad')) { await call('papers.stop', { id: p.id, u: x.u }); await again(); } }, 'small')); }), (p.want || []).map(x => h('div', { cls: 'item' }, x.p && P(x.p) ? face(x.p) : null, h('span', { cls: 't' }, h('b', {}, whoIs(x)), h('small', {}, L.people[x.u] && L.people[x.u].kid ? 'Ready. Waiting for you on the first page' : 'Gets it after opening Documents once')), doBtn('Cancel', async () => { await call('papers.stop', { id: p.id, u: x.u }); await again(); }, 'small'))))));
        w.append(h('div', { cls: 'btns fill' }, btn('Change', () => editPaper(Object.assign({}, p)), 'small', 'edit'), doBtn('Delete', async () => { if (await window.ask('Delete this document?', 'It is removed for everyone at once, with its scans. This can’t be undone.', 'Delete', 'bad')) { await call('papers.del', { id: p.id }); await again(); toast('Deleted.'); } }, 'small bad', 'bin')));
        if ((p.log || []).length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Who opened it'), h('div', { cls: 'kv' }, p.log.slice().reverse().slice(0, 12).map(x => h('div', {}, h('dt', {}, new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), h('dd', {}, (x.me ? 'You' : whoIs(x)) + (x.a === 'scan' ? ', the scan' : '')))))));
      } else w.append(doBtn('I don’t need this any more', async () => { if (await window.ask('Remove it from your list?', 'You can ask for it again later.', 'Remove')) { await call('papers.stop', { id: p.id, u: me().userId }); await again(); } }, 'small'));
      return w;
    });
  }
  function bigScan(p, f) { page('Scan', () => h('div', { cls: 'pbig' }, scanImg(p, f))); }
  function copyText(t, msg, wipe) {
    const old = () => { const a = h('textarea', { value: t, style: { position: 'fixed', opacity: 0 } }); (stack.length ? stack[stack.length - 1].el : document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok; };
    const done = ok => { toast(ok ? msg + (wipe ? ' It is cleared from the clipboard after a minute if the app stays open.' : '') : 'This phone did not allow copying.'); if (ok && wipe) setTimeout(() => { if (document.hasFocus() && navigator.clipboard) navigator.clipboard.writeText('').catch(() => { }); }, 6e4); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => done(true), () => done(old())); else done(old());
  }
  /* a copy for an office carries its purpose across the picture, so it is of little use for anything else */
  async function stamped(blob, words) {
    if (!words) return blob; const b = await createImageBitmap(blob), c = h('canvas', { width: b.width, height: b.height }), g = c.getContext('2d'), s = Math.max(16, Math.round(b.width / 26)), t = `${words} · ${day(new Date().toLocaleDateString('en-CA'))}`; g.drawImage(b, 0, 0); g.translate(b.width / 2, b.height / 2); g.rotate(-.42); g.font = `700 ${s}px sans-serif`; g.textAlign = 'center'; g.lineWidth = s / 9; const r = Math.hypot(b.width, b.height), step = g.measureText(t).width + s * 3;
    for (let y = -r / 2, i = 0; y < r / 2; y += s * 5.5, i++) for (let x = -r; x < r; x += step) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.strokeText(t, x + (i % 2) * step / 2, y); g.fillStyle = 'rgba(150,20,20,.42)'; g.fillText(t, x + (i % 2) * step / 2, y); } return new Promise(y => c.toBlob(y, 'image/jpeg', .86));
  }
  function sendCopy(p, k, files) {
    const why = h('input', { maxlength: 50, placeholder: 'For example: for school admission only' }), make = async () => { const o = []; for (const f of files) { const b = blobs.get(await getScan(p, f)), pdf = f.m === 'application/pdf'; o.push(new File([pdf ? b : await stamped(b, why.value.trim())], `${k.name}${files.length > 1 ? ' ' + (o.length + 1) : ''}.${pdf ? 'pdf' : 'jpg'}`, { type: pdf ? f.m : 'image/jpeg' })); } return o; };
    let ready = null; const can = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }));
    const s = sheet('Send or save a copy', [h('p', {}, 'A copy outside the app is not locked any more. Writing what it is for across the picture makes it hard to misuse.'), field('What is it for?', why, files.some(f => f.m === 'application/pdf') ? 'It is not written on PDF files.' : null),
      h('div', { cls: 'btns fill' }, can && doBtn('Send', async () => { const l = ready || await make(); try { await navigator.share({ files: l }); pop(s); } catch (e) { if (e.name === 'NotAllowedError') { ready = l; toast('Ready. Tap Send once more.'); } else if (e.name !== 'AbortError') toast('It could not be sent. Please save it instead.'); } }, 'main', 'share'), doBtn('Save to this phone', async () => { for (const f of await make()) await download(f.name, f); pop(s); }, can ? '' : 'main', 'down'))]); why.addEventListener('input', () => ready = null);
  }

  /* ---------- giving ---------- */
  function pickUser(fn, except) {
    const ok = Object.keys(L.people).filter(u => !except.includes(u)).map(u => L.people[u].p), n = near(), l = ok.filter(id => P(id)).sort((a, b) => (n[a] || 9) - (n[b] || 9) || P(a).name.localeCompare(P(b).name)), list = h('div', { cls: 'list' }), q = h('input', { type: 'search', placeholder: 'Search by name', 'aria-label': 'Search', autocomplete: 'off', oninput: () => paint() });
    const paint = () => list.replaceChildren(...l.filter(id => matches(P(id), q.value)).map(id => row(id, cap((rel(me().personId, id) || {}).short || ''), () => { pop(s); fn(userFor(id)); }, icon('next')))), s = sheet('Choose a relative', [h('p', { cls: 'note' }, 'Only relatives who can sign in are listed.'), l.length > 6 && q, list]); paint(); if (!l.length) list.append(h('p', {}, 'Nobody else can sign in so far. An Admin can invite them.'));
  }
  const DAYS = [['0', 'Always'], ['1', '1 day'], ['7', '7 days'], ['30', '30 days']];
  function shareWith(p, u, preset, after) {
    if (!u) return pickUser(x => shareWith(p, x), (p.has || []).map(x => x.u)); const t = L.people[u], nm = firstName(t.p), days = seg(DAYS, String(preset ? preset.days : 7)), what = seg([['1', 'Details and scans'], ['0', 'Details only']], preset && !preset.f ? '0' : '1');
    const s = sheet('Give access to ' + nm, [h('p', {}, h('b', {}, kindOf(p.kind).name), ', ' + firstName(p.about) + '.'), h('div', { cls: 'field' }, h('span', {}, 'For how long'), days), p.files > 0 && h('div', { cls: 'field' }, h('span', {}, 'What'), what), !t.kid && h('div', { cls: 'box' }, h('p', {}, nm + ' has not opened Documents so far. They get it after they have, and you confirm it once more. It is then for always.')),
      doBtn(t.kid ? 'Give access' : 'Keep it ready', async () => { await give(p, u, { f: what.value === '1' ? 1 : 0, exp: +days.value ? Date.now() + days.value * 864e5 : 0 }); if (after) await after(); await again(); pop(s); toast(t.kid ? nm + ' can open it now.' : 'It is waiting for ' + nm + '.'); }, 'main')]);
  }
  async function give(p, u, g) {
    const t = L.people[u]; if (!t.kid) return call('papers.share', { id: p.id, v: p.v, grants: {}, want: { [u]: { f: g.f } } }); await checkKeys([u]); const keys = g.f && p.keys.f ? { d: p.keys.d, f: p.keys.f } : { d: p.keys.d };
    return call('papers.share', { id: p.id, v: p.v, grants: { [u]: { w: await wrapFor(t.pub, t.kid, p.id, u, keys), kid: t.kid, f: g.f, exp: g.exp || 0 } } });
  }
  /* what waits for me: questions from others, and people who are now ready to receive */
  function requests() {
    const l = []; L.asks.filter(a => !a.mine).forEach(a => l.push(h('article', { cls: 'notice' }, h('div', { cls: 'seen' }, a.who.p && P(a.who.p) ? face(a.who.p, 23) : null, h('span', { cls: 't' }, h('b', {}, whoIs(a.who)), ` asks for ${whose(a.about)} ${kindOf(a.kind).name}${a.f ? '' : ', details only'}, ${a.days ? 'for ' + a.days + ' day' + (a.days > 1 ? 's' : '') : 'for always'}.`)), a.note && h('p', { cls: 'note', dir: 'auto' }, '“' + a.note + '”'), h('div', { cls: 'btns fill' }, doBtn('No', async () => { await call('papers.answer', { id: a.id, yes: false }); await again(); toast('Kept private. They are not told.'); }, 'small'), btn('Give access', () => answerAsk(a), 'main small')))));
    L.asks.filter(a => a.mine && a.yes).forEach(a => l.push(h('article', { cls: 'notice' }, h('p', {}, `You now have ${whose(a.about)} ${kindOf(a.kind).name}.`), doBtn('OK', async () => { await call('papers.answer', { id: a.id }); await again(); }, 'small'))));
    const ready = {}; L.papers.forEach(p => { if (p.w && !p.broken) (p.want || []).forEach(x => { if (L.people[x.u] && L.people[x.u].kid && (p.f || !x.f)) (ready[x.u] = ready[x.u] || []).push([p, x]); }); });
    Object.keys(ready).forEach(u => { const n = ready[u].length, nm = firstName(L.people[u].p), back = ready[u].some(x => x[1].again); l.push(h('article', { cls: 'notice' }, h('div', { cls: 'seen' }, face(L.people[u].p, 23), h('span', { cls: 't' }, h('b', {}, nm), back ? ` has a new key and can get back ${n} document${n > 1 ? 's' : ''}.` : ` is ready to receive ${n} document${n > 1 ? 's' : ''}.`)), h('p', { cls: 'note' }, ready[u].map(x => kindOf(x[0].kind).name + ', ' + firstName(x[0].about)).join('; ')), h('p', { cls: 'note' }, 'Please call and check that it is really ' + nm + ' first.'), doBtn('Give access', async () => { for (const x of ready[u]) await give(x[0], u, { f: x[1].f, exp: x[1].exp }); await again(); toast('Done. ' + nm + ' can open ' + (n > 1 ? 'them' : 'it') + ' now.'); }, 'main small'))); });
    return l;
  }
  function answerAsk(a) {
    const l = L.papers.filter(p => p.about === a.about && p.kind === a.kind && p.keep && p.w && !p.broken); if (l.length === 1) return answerWith(a, l[0].id);
    if (l.length) { const s = sheet('Which one?', h('div', { cls: 'list' }, l.map(p => h('button', { type: 'button', cls: 'item', onclick: () => { pop(s); answerWith(a, p.id); } }, h('span', { cls: 't' }, h('b', {}, p.label)), icon('next'))))); return; }
    if (!isMe(a.about) && !near()[a.about]) return toast('You don’t have this document, and only close family can add it.'); const s = sheet('Not here so far', [h('p', {}, `${cap(whose(a.about))} ${kindOf(a.kind).name} has not been added. Add it now, and then choose who gets it.`), btn('Add it', () => { pop(s); editPaper({ about: a.about, kind: a.kind }, a); }, 'main')]);
  }
  function answerWith(a, id) { const p = L.papers.find(x => x.id === id); if (p) shareWith(p, a.u, { days: a.days, f: a.f }, () => call('papers.answer', { id: a.id, yes: true })); }

  /* ---------- asking ---------- */
  function askFor(pid, kind) {
    if (!pid) { const s = sheet('Whose document do you need?', picker(id => { pop(s); askFor(id); }, [me().personId])); return; } if (!kind) return kindPicker('Which document of ' + firstName(pid) + '?', k => askFor(pid, k));
    const days = seg(DAYS, '7'), what = seg([['1', 'Details and scan'], ['0', 'Details only']], '1'), note = h('input', { maxlength: 200, placeholder: 'For example: for the school form' });
    const s = sheet('Ask for ' + kindOf(kind).name, [h('p', {}, firstName(pid) + (userFor(pid) ? ' decides' : '’s closest relatives decide') + '. You only hear about it if it is a yes.'), h('div', { cls: 'field' }, h('span', {}, 'For how long'), days), h('div', { cls: 'field' }, h('span', {}, 'What'), what), field('What is it for?', note), doBtn('Ask', async () => { await call('papers.ask', { about: pid, kind, days: +days.value, f: what.value === '1' ? 1 : 0, note: note.value }); await again(); pop(s); toast('Asked. It shows here if the answer is yes.'); }, 'main')]);
  }

  /* before the PIN: only how many things wait */
  function notice() {
    const n = S.data && S.data.papers, l = []; if (!n || S.as) return l; const add = (t, k) => l.push(h('button', { type: 'button', cls: 'notice', style: { textAlign: 'start' }, onclick: () => open() }, h('div', { cls: 'seen' }, h('span', { cls: 'pic1' }, icon(k)), h('span', { cls: 't' }, t))));
    if (n.ask) add(n.ask === 1 ? 'Someone asks you for a family document.' : n.ask + ' requests for family documents.', 'ask'); if (n.give) add('A relative is ready to receive documents from you.', 'people'); if (n.got) add(n.got === 1 ? 'You were given a family document.' : 'You were given ' + n.got + ' family documents.', 'file'); return l;
  }
  return { open, shut, notice, count: () => { const n = S.data && S.data.papers; return n && !S.as ? n.ask + n.give : 0; }, get isOpen() { return !!K; } };
})();
