/* Family documents: Aadhaar, PAN, policies, certificates and so on, with their numbers and scans.
   Everything is locked on this phone before it is sent (AES-256-GCM, a new key for every document). A document's key is wrapped once for each person who
   may open it (ECDH P-256, HKDF). Each person's private key stays on their own phone, itself locked with a half that the family's script gives out only
   after the PIN. So a lost phone alone, or the Google account alone, opens nothing. A recovery code brings the key to a new phone. */
const Papers = (() => {
  /* ---------- the kinds of documents and what is worth keeping for each ----------
     field: key, label, how it is written, m = shown as dots until tapped. The first boxes are what an office or the family really asks for.
     more = useful at times, so it waits under "More details". gone = no longer asked, because the scan shows it: seen only where it was filled in before */
  const F = (k, l, t, m) => ({ k, l, t: t || 'text', m: !!m }), more = f => Object.assign({}, f, { more: true }), gone = f => Object.assign({}, f, { gone: true });
  const exp = F('exp', 'Valid until', 'date'), on = more(F('on', 'Date of issue', 'date')), by = more(F('by', 'Issued by')), nom = F('nominee', 'Nominee'), nameOn = more(F('name', 'Name as printed', 'name')), dob = l => F('dob', l || 'Date of birth on it', 'dob'), ph = F('phone', 'Linked mobile number', 'tel'), help = F('help', 'Helpline or agent', 'tel');
  /* group: name, icon, colour, kinds. kind: id, name, boxes, how many days before its end it counts as coming up, a hint, its own icon */
  const GROUPS = [
    ['Identity', 'id', 200, [
      ['aadhaar', 'Aadhaar card', [F('no', 'Aadhaar number', 'aadhaar', 1), ph, nameOn, more(dob()), more(F('addr', 'Address on it', 'area'))], 0, 'For hotels, SIM cards and the like, give a masked Aadhaar or use the Aadhaar app instead of a full copy.', 'finger'],
      ['pan', 'PAN card', [F('no', 'PAN', 'pan', 1), nameOn, more(F('father', 'Father’s name on it')), more(dob())]],
      ['passport', 'Passport', [F('no', 'Passport number', 'passport', 1), exp, on, nameOn, more(F('place', 'Place of issue')), gone(F('file', 'File number'))], 270, 'Many countries want at least six months left on it.', 'globe'],
      ['voter', 'Voter ID', [F('no', 'Voter ID (EPIC) number', 'voter', 1), nameOn, gone(F('seat', 'Constituency and part number'))], 0, '', 'vote'],
      ['licence', 'Driving licence', [F('no', 'Licence number', 'licence', 1), exp, more(F('for', 'Vehicle classes')), on, gone(F('place', 'RTO'))], 60, '', 'car'],
      ['ration', 'Ration card', [F('no', 'Card number', 'upper', 1), more(F('head', 'Head of family')), more(F('type', 'Type of card')), gone(F('shop', 'Fair price shop'))], 0, '', 'bag']]],
    ['Birth, family and community', 'people', 340, [
      ['birth', 'Birth certificate', [F('no', 'Registration number', 'text', 1), dob('Date of birth'), more(F('place', 'Place of birth')), nameOn, by, on], 0, 'For anyone born from October 2023, this is the main proof of date and place of birth.', 'cake'],
      ['marriage', 'Marriage certificate', [F('no', 'Registration number', 'text', 1), F('with', 'Married to'), F('date', 'Date of marriage', 'date'), more(F('mehr', 'Mehr')), more(F('qazi', 'Qazi')), more(F('wit', 'Witnesses', 'area')), by, on], 0, 'The nikah nama can be added here as a scan too.', 'ring'],
      ['caste', 'Caste certificate', [F('no', 'Certificate number', 'text', 1), exp, more(F('caste', 'Caste and category (SC, ST, OBC, BC)')), by, on], 45, 'An OBC non-creamy layer certificate is usually asked for afresh for the current financial year.'],
      ['income', 'Income or EWS certificate', [F('no', 'Certificate number', 'text', 1), exp, more(F('sum', 'Yearly income')), by, on], 45],
      ['domicile', 'Domicile or residence', [F('no', 'Certificate number', 'text', 1), more(F('state', 'State')), by, on, more(exp)], 45, '', 'pin'],
      ['disability', 'Disability card (UDID)', [F('no', 'UDID number', 'upper', 1), exp, more(F('type', 'Type and percentage')), on], 60],
      ['death', 'Death certificate', [F('no', 'Registration number', 'text', 1), F('date', 'Date', 'date'), more(F('place', 'Place')), by, on], 0, 'Banks, insurers and EPFO each ask for certified copies. Ask for several when you register.', 'lamp']]],
    ['Health', 'heart', 15, [
      ['healthins', 'Health insurance', [F('no', 'Policy number', 'text', 1), F('co', 'Company'), exp, help, more(F('tpa', 'TPA and member ID')), more(F('who', 'People covered')), more(F('sum', 'Cover amount'))], 30, 'In a hospital, the policy number, the member ID and the helpline are asked for first.', 'shield'],
      ['ayushman', 'Ayushman card (PM-JAY)', [F('no', 'Card number', 'upper', 1), more(F('fam', 'Family ID')), more(help)], 0, 'The helpline of the scheme is 14555.'],
      ['abha', 'ABHA card', [F('no', 'ABHA number', 'abha', 1), more(F('addr', 'ABHA address')), more(ph)]],
      ['medical', 'Medical summary', [F('blood', 'Blood group', 'blood'), F('allergy', 'Allergies', 'area'), F('med', 'Regular medicines', 'area'), more(F('ill', 'Illnesses and operations', 'area')), more(F('doc', 'Doctor and phone'))], 0, '', 'drop'],
      ['vaccine', 'Vaccination record', [F('next', 'Next one due', 'date'), more(F('no', 'Card or reference number'))]]]],
    ['Education', 'cap', 290, [
      ['tenth', '10th certificate', [F('roll', 'Roll number', 'text', 1), F('year', 'Year of passing', 'year'), more(F('board', 'Board')), more(F('school', 'School')), more(F('mark', 'Marks or grade'))], 0, 'The 10th certificate is widely used as proof of date of birth.'],
      ['xii', '12th certificate', [F('roll', 'Roll number', 'text', 1), F('year', 'Year of passing', 'year'), more(F('board', 'Board')), more(F('school', 'School or college')), more(F('stream', 'Subjects')), more(F('mark', 'Marks or grade'))]],
      ['degree', 'Degree or diploma', [F('course', 'Course'), F('uni', 'University'), F('year', 'Year of passing', 'year'), more(F('no', 'Enrolment or roll number', 'text', 1)), more(F('college', 'College')), more(F('mark', 'Marks or CGPA'))]],
      ['school', 'Transfer or bonafide certificate', [F('school', 'School or college'), more(F('no', 'Certificate number')), on, more(F('apaar', 'APAAR ID', 'text', 1))]],
      ['course', 'Other certificate', [F('course', 'Course or exam'), more(F('no', 'Certificate number', 'text', 1)), by, on, more(exp)], 45]]],
    ['Bank, savings and tax', 'bank', 155, [
      ['bank', 'Bank account', [F('no', 'Account number', 'digits', 1), F('ifsc', 'IFSC', 'ifsc'), F('bank', 'Bank and branch'), more(nom), more(ph), more(F('type', 'Type (savings, current, joint)')), more(F('cif', 'Customer ID (CIF)', 'text', 1)), more(F('upi', 'UPI ID'))], 0, 'A scan of a cancelled cheque or the first passbook page is what most offices ask for.'],
      ['pf', 'Provident fund (EPF)', [F('no', 'UAN', 'uan', 1), nom, more(F('co', 'Employer')), more(F('member', 'Member ID', 'upper', 1)), more(ph)], 0, 'Check that the e-nomination is done on the EPFO website. Without it the family’s claim takes much longer.'],
      ['nps', 'NPS', [F('no', 'PRAN', 'uan', 1), nom, more(F('co', 'Bank or office where opened')), more(ph)]],
      ['fd', 'Fixed deposit, PPF or post office', [F('co', 'Bank or post office'), F('no', 'Account or receipt number', 'text', 1), Object.assign({}, exp, { l: 'Ends on' }), more(F('sum', 'Amount')), more(nom), more(F('rate', 'Interest'))], 15],
      ['invest', 'Shares or mutual funds', [F('co', 'Broker or fund house'), F('no', 'Demat account or folio number', 'text', 1), more(nom), more(F('client', 'Client ID', 'text', 1))]],
      ['pension', 'Pension', [F('no', 'PPO number', 'text', 1), F('co', 'Bank or office'), F('life', 'Life certificate due', 'date'), more(nom)]],
      ['loan', 'Loan or locker', [F('co', 'Bank and branch'), F('no', 'Loan or locker number', 'text', 1), F('key', 'Where the key and papers are'), more(F('end', 'Ends on', 'date')), more(F('sum', 'Amount and instalment')), more(nom)], 0, '', 'lock'],
      ['tax', 'Income tax return', [F('year', 'Year'), F('no', 'Acknowledgement number', 'text', 1), more(F('ca', 'Accountant and phone'))], 0, '', 'file']]],
    ['Insurance', 'shield', 250, [
      ['lifeins', 'Life insurance', [F('co', 'Company'), F('no', 'Policy number', 'text', 1), nom, F('due', 'Next premium due', 'date'), more(help), more(F('sum', 'Sum assured')), more(F('prem', 'Premium and how often')), more(F('plan', 'Plan')), more(F('mat', 'Matures on', 'date'))], 0, 'The family needs the policy number, the company and the nominee to make a claim.'],
      ['motor', 'Vehicle insurance', [F('reg', 'Vehicle number', 'rc'), F('no', 'Policy number', 'text', 1), F('co', 'Company'), exp, more(help)], 30, '', 'car']]],
    ['Home, vehicle and work', 'home', 75, [
      ['rc', 'Vehicle registration (RC)', [F('no', 'Vehicle number', 'rc'), exp, F('puc', 'Pollution certificate until', 'date'), more(F('model', 'Make and model')), more(F('chassis', 'Chassis number', 'upper', 1)), more(F('engine', 'Engine number', 'upper', 1))], 60, '', 'car'],
      ['property', 'House or land papers', [F('what', 'What and where', 'area'), F('orig', 'Where the originals are'), more(F('no', 'Document or survey number', 'text', 1)), more(F('owner', 'Owners')), more(F('reg', 'Sub-registrar office')), on]],
      ['bill', 'Electricity, water or gas', [F('co', 'Company'), F('no', 'Consumer number', 'text', 1), more(F('name', 'In whose name')), more(help)], 0, '', 'bulb'],
      ['work', 'Work or business papers', [F('co', 'Employer or business'), F('no', 'Employee, GST or Udyam number', 'text', 1), more(F('from', 'From', 'date')), more(F('to', 'Until', 'date'))], 0, '', 'bag']]],
    ['Other', 'file', 110, [
      ['will', 'Will (wasiyat)', [F('orig', 'Where the original is'), F('who', 'Who carries it out'), more(F('law', 'Lawyer and phone')), on], 0, 'For the family, knowing where the original is matters most.', 'edit'],
      ['other', 'Something else', [F('no', 'Number', 'text', 1), more(exp), by, on], 45]]]
  ];
  const KIND = Object.create(null), ORDER = []; GROUPS.forEach(g => g[3].forEach(k => { ORDER.push(k[0]); KIND[k[0]] = { id: k[0], name: k[1], fields: k[2], soon: k[3] || 45, tip: k[4], ic: k[5] || g[1], hue: g[2], group: g[0] }; })); const kindOf = k => KIND[k] || KIND.other;
  /* the one field types that are dates, and the dates that are worth a reminder */
  const isDate = t => t === 'date' || t === 'dob', DUE = { exp: 'Valid until', due: 'Premium due', next: 'Due', life: 'Life certificate due', puc: 'Pollution certificate until', mat: 'Matures' };
  /* official pages where a document can be looked up. Only the page is opened; nothing is sent from here */
  const SITE = {
    aadhaar: ['https://myaadhaar.uidai.gov.in/', 'UIDAI', 'Choose “Check Aadhaar Validity”.'], pan: ['https://eportal.incometax.gov.in/iec/foservices/#/pre-login/verifyYourPAN', 'Income Tax Department', 'It asks for the name, the birth date and a mobile number.'],
    passport: ['https://www.passportindia.gov.in/', 'Passport Seva', 'For a new one, a renewal, or to follow an application.'], voter: ['https://voters.eci.gov.in/', 'Election Commission', 'Search the voters’ list with the number on the card.'],
    licence: ['https://parivahan.gov.in/', 'Parivahan', 'Look under “Know your details”.'], rc: ['https://parivahan.gov.in/', 'Parivahan', 'Look under “Know your details”.'], motor: ['https://parivahan.gov.in/', 'Parivahan', 'The vehicle’s details also show its insurance.'],
    birth: ['https://crsorgi.gov.in/', 'Civil Registration', 'Certificates with a square code can be checked there.'], death: ['https://crsorgi.gov.in/', 'Civil Registration', 'Certificates with a square code can be checked there.'],
    bank: ['https://www.rbi.org.in/Scripts/IFSCMICRDetails.aspx', 'Reserve Bank of India', 'Look up the IFSC and the branch.'], pf: ['https://unifiedportal-mem.epfindia.gov.in/memberinterface/', 'EPFO', 'Sign in there to see the nominee and the balance.']
  }, LOCKER = ['https://www.digilocker.gov.in/', 'DigiLocker', 'A document issued there counts like the original.'];
  /* the first four letters of an IFSC are the bank */
  const BANKS = { SBIN: 'State Bank of India', HDFC: 'HDFC Bank', ICIC: 'ICICI Bank', UTIB: 'Axis Bank', PUNB: 'Punjab National Bank', BARB: 'Bank of Baroda', CNRB: 'Canara Bank', UBIN: 'Union Bank of India', IDIB: 'Indian Bank', IOBA: 'Indian Overseas Bank', BKID: 'Bank of India', CBIN: 'Central Bank of India', MAHB: 'Bank of Maharashtra', UCBA: 'UCO Bank', PSIB: 'Punjab & Sind Bank', KKBK: 'Kotak Mahindra Bank', YESB: 'Yes Bank', INDB: 'IndusInd Bank', FDRL: 'Federal Bank', KVBL: 'Karur Vysya Bank', TMBL: 'Tamilnad Mercantile Bank', SIBL: 'South Indian Bank', KARB: 'Karnataka Bank', IDFB: 'IDFC First Bank', IBKL: 'IDBI Bank', AUBL: 'AU Small Finance Bank', BDBL: 'Bandhan Bank', RATN: 'RBL Bank', CSBK: 'CSB Bank', DCBL: 'DCB Bank', JAKA: 'Jammu & Kashmir Bank', CIUB: 'City Union Bank', ESFB: 'Equitas Small Finance Bank', UJVN: 'Ujjivan Small Finance Bank', IPOS: 'India Post Payments Bank', AIRP: 'Airtel Payments Bank', SCBL: 'Standard Chartered Bank' };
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
    return { get: k => run('readonly', s => s.get(k), () => mem[k]), set: (k, v) => run('readwrite', s => v === null ? s.delete(k) : s.put(v, k), () => { mem[k] = v; }) };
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

  /* ---------- a finger or a face in place of the PIN ----------
     The phone's own safe gives out a secret only after the finger (WebAuthn with "prf"). The PIN is sealed with that secret and kept on this phone; it is then
     used just like a typed one. Without the finger it can't be read out of the phone. Where a phone can't do this, nothing is offered and the PIN stays */
  const Quick = (() => {
    const n = () => 'quick' + me().userId, flag = v => own('quickOn' + me().userId, v), salt = te.encode('family-papers-pin'), no = () => new ApiError({ code: 'prf', msg: 'This phone can’t do that so far. Your PIN works as before.' });
    async function can() {
      try { if (CFG.demo || window.FamilyApp || !window.PublicKeyCredential || !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) return false; return !PublicKeyCredential.getClientCapabilities || (await PublicKeyCredential.getClientCapabilities())['extension:prf'] !== false; } catch (e) { return false; }
    }
    async function secret(id) {
      const c = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', timeout: 6e4, extensions: { prf: { eval: { first: salt } } } } }), r = (c.getClientExtensionResults().prf || {}).results;
      if (!r || !r.first) throw no(); return stretch(new Uint8Array(r.first), salt, 'pin');
    }
    async function on(pin) {
      const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Family Tree' }, user: { id: rnd(16), name: 'Family documents', displayName: 'Family documents' }, pubKeyCredParams: [-7, -257].map(alg => ({ type: 'public-key', alg })), authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'required' }, timeout: 6e4, extensions: { prf: {} } } });
      if (!(c.getClientExtensionResults().prf || {}).enabled) throw no(); const id = new Uint8Array(c.rawId); await Box.set(n(), { id, box: await seal(await secret(id), te.encode(pin), n()) }); flag('1');
    }
    return { can, on, set: () => flag() === '1', has: async () => flag() === '1' ? Box.get(n()).catch(() => null) : null, off: () => { flag(''); return Box.set(n(), null).catch(() => { }); }, pin: async q => new TextDecoder().decode(await unseal(await secret(q.id), q.box, n())) };
  })();
  /* asked once, right after the PIN was right */
  async function offerFinger(pin) {
    const k = 'quickAsked' + me().userId; if (own(k) || await Quick.has() || !await Quick.can()) return; own(k, '1');
    sheet('Open with your fingerprint next time?', it => [h('div', { cls: 'pgate' }, h('span', { cls: 'pic1' }, icon('finger')), h('p', {}, 'A fingerprint, a face or your screen lock then opens the documents on this phone, instead of the PIN.')), h('p', { cls: 'note' }, 'Anyone who can unlock this phone can then open them too. Your phone may ask you twice now.'), h('div', { cls: 'btns fill' }, btn('Not now', () => pop(it)), doBtn('Turn on', async () => { await fingerOn(pin); pop(it); }, 'main', 'finger'))]);
  }
  async function fingerOn(pin) { try { await Quick.on(pin); toast('Fingerprint is on for the documents.'); } catch (e) { await Quick.off(); toast(e instanceof ApiError ? e.message : 'That did not work. Your PIN works as before.'); } }
  async function fingerSetting() {
    if (await Quick.has()) { if (await window.ask('Turn off the fingerprint?', 'The documents then ask for your PIN each time.', 'Turn off')) { await Quick.off(); drawAll(); toast('Fingerprint is off.'); } return; }
    if (!await Quick.can()) return toast('This phone or browser can’t offer a fingerprint here. Your PIN works as before.');
    const p = pinInput('ppin4', 'Your 6-digit PIN'), s = sheet('Open with your fingerprint', [h('p', {}, 'Anyone who can unlock this phone can then open your documents too. Your phone may ask you twice.'), p, doBtn('Turn on', async () => { const v = p.querySelector('input').value, r = await api('papers.open', { pin: v }); if (K) K.ticket = r.ticket; await fingerOn(v); pop(s); drawAll(); }, 'main', 'finger')]); p.querySelector('input').focus();
  }

  /* ---------- the way in. After it, then() shows what was asked for ---------- */
  function open(pid, ask, next) {
    if (S.as) return toast('You are only looking. Documents can’t be opened this way.'); if (!S.online) return toast('Documents need the internet. They are never kept on the phone.'); if (!me().personId) return toast('This sign-in is not linked to a person.');
    const then = () => { drawRoot(); if (next) next(); else if (ask) askFor(pid); else if (pid) personPage(pid); }; if (K && !stale()) return load().then(then).catch(e => toast(e.message)); K = null;
    const pin = pinInput('ppin', 'Your 6-digit PIN'), inp = pin.querySelector('input'), msg = h('p', { cls: 'note', role: 'alert' }), q = Quick.set();
    const enterWith = async (v, typed) => { const r = await api('papers.open', { pin: v }); await enter(r, () => pop(s), () => { then(); if (typed) offerFinger(v); }); };
    const go = doBtn('Open', async () => { msg.textContent = ''; try { const v = inp.value; inp.value = ''; if (!/^\d{6}$/.test(v)) throw new ApiError({ msg: 'Please type your 6-digit PIN.' }); await enterWith(v, true); } catch (e) { if (!(e instanceof ApiError)) throw e; msg.textContent = e.message; } }, 'main');
    const touch = q && doBtn('Use fingerprint or face', async () => { msg.textContent = ''; let v; try { const b = await Quick.has(); if (!b) throw new ApiError({ code: 'prf', msg: '' }); v = await Quick.pin(b); } catch (e) { msg.textContent = e.code === 'damaged' || e.code === 'prf' ? 'Please type your PIN this time.' : ''; return inp.focus(); } try { await enterWith(v); } catch (e) { if (!(e instanceof ApiError)) throw e; if (e.code === 'wrong') { await Quick.off(); own('quickAsked' + me().userId, ''); touch.hidden = true; } msg.textContent = e.code === 'wrong' ? 'Your PIN was changed. Please type the new one.' : e.message; } }, 'main', 'finger');
    inp.addEventListener('input', () => { if (inp.value.length === 6) go.click(); }); if (q) go.classList.remove('main');
    const s = sheet('Family documents', [h('div', { cls: 'pgate' }, h('span', { cls: 'pic1' }, icon('lock')), h('p', {}, 'Locked for everyone but you and the people you choose. Not even an Admin can read them.')), h('form', { cls: 'sec', onsubmit: e => { e.preventDefault(); go.click(); } }, touch, pin, CFG.demo && h('p', { cls: 'note' }, 'In the made-up family the PIN is 246810.'), msg, go, h('button', { type: 'submit', hidden: true }))]); if (touch) touch.click(); else inp.focus();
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
  const ymd = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m && { q: 'exact', y: +m[1], m: +m[2], d: +m[3] }; }, day = v => { const d = ymd(v); return d ? `${d.d} ${Core.MON[d.m - 1]} ${d.y}` : v || ''; }, daysTo = v => Math.ceil((new Date(v) - Date.now()) / 864e5);
  /* the sealed label also says in plain words what is worth knowing before a document is opened: the company, the last digits, its dates, and that it was checked */
  const DOT = ' · ';
  function labelFor(k, f, label, ok) {
    const no = k.fields.find(x => x.m && f[x.k]), nm = label || f.bank || f.co || f.course || f.reg || (f.what || f.orig || '').split('\n')[0] || (k.id === 'rc' ? f.no : '') || (k.id === 'tax' ? f.year : '');
    return [(nm || '').split(DOT).join(', ').slice(0, 60), no && 'ends ' + tight(f[no.k]).slice(-4), ...Object.keys(DUE).filter(x => ymd(f[x])).map(x => DUE[x] + ' ' + f[x]), ok && 'checked'].filter(Boolean).join(DOT) || k.name;
  }
  function told(p) {
    const o = { text: [], due: [], ok: false }, k = kindOf(p.kind), names = Object.keys(DUE); (p.label || '').split(DOT).forEach(x => { const m = /^(.+) (\d{4}-\d\d-\d\d)$/.exec(x), d = m && names.find(n => DUE[n] === m[1]); if (x === 'checked') o.ok = true; else if (d) o.due.push([d, m[2]]); else if (x && x !== k.name) o.text.push(x.replace(/^ends (?=\S{1,4}$)/, 'ends with ')); });
    if (!o.due.length) o.due = (dues()[p.id] || []); return o;
  }
  /* documents saved before this was written into the label: their dates are remembered on this phone, as day and kind only, once they were opened here */
  const dues = () => { try { return JSON.parse(own('due' + me().userId) || '{}'); } catch (e) { return {}; } };
  function noteDue(p, f) { const d = dues(), l = kindOf(p.kind).fields.filter(x => DUE[x.k] && ymd(f[x.k])).map(x => [x.k, f[x.k]]); delete d[p.id]; if (l.length) d[p.id] = l; own('due' + me().userId, JSON.stringify(d)); }
  function dueList() { const o = []; L.papers.forEach(p => { if (p.w && !p.broken) told(p).due.forEach(x => { const n = daysTo(x[1]); if (n <= (x[0] === 'exp' ? kindOf(p.kind).soon : 30) && n > -400) o.push({ p, n, k: x[0], v: x[1] }); }); }); return o.sort((a, b) => a.n - b.n); }
  const left = n => n < 0 ? 'has passed' : n === 0 ? 'today' : n < 60 ? `in ${n} day${n > 1 ? 's' : ''}` : `in ${Math.round(n / 30.4)} months`;

  /* ---------- what fits a person's age. Worked out from the family tree, so nobody has to type it ---------- */
  const near = () => Core.nearSet(S.ix, me().personId), mayAdd = id => isMe(id) || id in near(), addable = () => Object.keys(near()).filter(id => P(id) && !P(id).part).sort((a, b) => isMe(b) - isMe(a) || near()[a] - near()[b]);
  function ageOf(p) { const b = p && !p.deceased && p.birth, t = new Date(); return b && b.y ? t.getFullYear() - b.y - (b.q === 'exact' && (b.m > t.getMonth() + 1 || b.m === t.getMonth() + 1 && b.d > t.getDate()) ? 1 : 0) : null; }
  function usual(id) {
    const p = P(id) || {}, a = ageOf(p); if (p.deceased) return ['death', 'will', 'property', 'bank', 'lifeins', 'fd', 'pension', 'pf', 'aadhaar', 'pan'];
    if (p.minor || a != null && a < 18) return ['birth', 'aadhaar', 'school', 'healthins', 'passport', ...(a > 14 ? ['tenth'] : []), 'bank', 'vaccine', 'medical'];
    return ['aadhaar', 'pan', ...(a >= 70 ? ['ayushman'] : []), 'bank', 'voter', 'healthins', 'licence', 'passport', 'lifeins', ...(a >= 58 ? ['pension', 'will'] : []), 'ration', 'rc', 'birth', 'marriage', 'tenth', 'medical'];
  }
  const skipped = (id, k) => { const n = 'nopaper' + me().userId, l = own(n).split(',').filter(Boolean); if (k) own(n, l.concat(id + ':' + k).slice(-200).join(',')); return l.filter(x => x.startsWith(id + ':')).map(x => x.split(':')[1]); };
  const missing = id => { const has = L.papers.filter(p => p.about === id).map(p => p.kind), no = skipped(id); return usual(id).slice(0, 9).filter(k => !has.includes(k) && !no.includes(k)); };
  function goodToKnow(only) {
    const o = [], add = (id, n, t, s, k) => { if (!skipped(id).includes('age' + n)) o.push({ id, n, t, s, k }); };
    (only ? [only] : addable()).forEach(id => {
      const p = P(id), a = ageOf(p); if (a == null || p.part) return; const nm = isMe(id) ? 'You' : p.name;
      [5, 15].forEach(n => { if (a === n || a === n + 1) add(id, n, `${nm}, ${a}: the Aadhaar needs new fingerprints and a photo`, `Free at an Aadhaar centre until the age of ${n + 2}.`, 'aadhaar'); });
      if (a === 18 || a === 19) add(id, 18, `${nm}, ${a}: may now vote and drive`, 'Ask for the voter ID on voters.eci.gov.in. A PAN card made in childhood also needs a new photo and signature now.', 'voter');
      if (a >= 70 && !L.papers.some(x => x.about === id && x.kind === 'ayushman')) add(id, 70, `${nm}, ${a}: can get an Ayushman card`, 'From 70 on everybody can, whatever the income: hospital care up to ₹5 lakh a year for the family. Helpline 14555.', 'ayushman');
    }); return o;
  }

  /* ---------- cards ---------- */
  function paperCard(p, who) {
    const k = kindOf(p.kind), t = told(p), late = t.due.find(x => ['exp', 'due', 'puc'].includes(x[0]) && daysTo(x[1]) < 0), off = !p.w || p.broken, main = t.due.find(x => x[0] === 'exp');
    const sub = !p.w ? 'You can’t open it yet. ' + whoIs(p.from) + ' can give it to you.' : p.broken ? 'Can’t be opened with this key' : p.exp ? 'Yours ' + until(p.exp) : t.text.join(', ') || (main ? 'until ' + day(main[1]) : '');
    return h('button', { type: 'button', cls: 'pcard' + (off ? ' off' : ''), style: { '--t': k.hue }, disabled: !p.w && !p.keep, onclick: () => p.w && !p.broken ? paperPage(p.id) : p.keep && removeBroken(p) },
      h('span', { cls: 'top2' }, icon(off ? 'lock' : k.ic), late ? h('i', { cls: 'tagw' }, 'Ended') : t.ok ? h('i', { cls: 'tagk', 'aria-label': 'Checked with the original' }, icon('check')) : null), h('b', {}, k.name), who && P(p.about) && h('small', {}, isMe(p.about) ? 'You' : P(p.about).name), sub && h('small', {}, sub), !p.keep && p.w && !p.exp && h('small', {}, 'from ' + whoIs(p.from)));
  }
  const ghost = (ic, t, fn) => h('button', { type: 'button', cls: 'pcard add', onclick: fn }, h('span', { cls: 'top2' }, icon(ic), icon('plus')), h('b', {}, t));
  function cards(id) {
    const l = L.papers.filter(p => p.about === id).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.at - a.at), can = mayAdd(id) && P(id) && !P(id).part, g = h('div', { cls: 'pcards' }, l.map(p => paperCard(p)));
    if (can) { const m = missing(id).slice(0, l.length % 2 ? 2 : 3); g.append(...m.map(k => ghost(kindOf(k).ic, kindOf(k).name, () => editPaper({ about: id, kind: k }))), ghost('file', l.length || m.length ? 'Another one' : 'Add a document', () => addTo(id))); } return g;
  }
  async function removeBroken(p) { if (await ask('Delete this document?', 'It can’t be opened with your key any more. Deleting it can’t be undone.', 'Delete', 'bad')) try { await call('papers.del', { id: p.id }); await again(); } catch (e) { toast(e.message); } }
  function page(title, draw) { const it = screen(title, draw, { papers: true }); return it; }
  const box2 = (t, ...k) => h('section', { cls: 'sec' }, t && h('h2', {}, t), k);
  const knowRows = l => h('div', { cls: 'list' }, l.map(x => h('div', { cls: 'item' }, face(x.id), h('span', { cls: 't' }, h('b', {}, x.t), h('small', {}, x.s)), btn('OK', () => { skipped(x.id, 'age' + x.n); drawAll(); }, 'small'))));
  let find = '';
  function drawRoot() {
    if (root) return root.draw(); find = ''; root = page('Family documents', () => {
      const w = h('div', { cls: 'wrap' }), mine = me().personId, by = {}; if (!L) return w; w.append(...requests());
      const due = dueList(), know = goodToKnow(); if (due.length) w.append(box2('Coming up', h('div', { cls: 'list' }, due.slice(0, 5).map(x => h('button', { type: 'button', cls: 'item', onclick: () => paperPage(x.p.id) }, h('span', { cls: 'pic1' }, icon('cal')), h('span', { cls: 't' }, h('b', {}, `${kindOf(x.p.kind).name}, ${isMe(x.p.about) ? 'you' : firstName(x.p.about)}`), h('small', { cls: x.n < 0 ? 'late1' : '' }, `${DUE[x.k]} ${day(x.v)}, ${left(x.n)}`)), icon('next'))))));
      if (L.papers.length > 5) { const hits = h('div'), paint = () => { const q = Core.norm(find).split(/\s+/).filter(Boolean), r = q.length ? L.papers.filter(p => { const t = Core.norm([kindOf(p.kind).name, kindOf(p.kind).group, p.about && firstName(p.about), isMe(p.about) ? 'me my' : '', p.label].join(' ')); return q.every(x => t.includes(x)); }) : []; hits.replaceChildren(...q.length ? [r.length ? h('div', { cls: 'pcards' }, r.slice(0, 12).map(p => paperCard(p, true))) : h('p', { cls: 'note' }, 'Nothing found.')] : []); }; w.append(h('div', { cls: 'sec' }, h('input', { type: 'search', value: find, placeholder: 'Find: PAN, bank, a name', 'aria-label': 'Find a document', autocomplete: 'off', oninput: e => { find = e.target.value; paint(); } }), hits)); paint(); }
      w.append(box2('My documents', cards(mine)));
      L.papers.forEach(p => { if (p.about === mine) return; const id = p.about || 'gone'; (by[id] = by[id] || []).push(p); }); Core.spousesOf(S.ix, mine).concat(Core.kidsOf(S.ix, mine).map(x => x.id), Core.parentsOf(S.ix, mine)).forEach(id => { if (!by[id] && mayAdd(id) && P(id) && !P(id).part && !P(id).deceased) by[id] = []; });
      const order = Object.keys(by).sort((a, b) => !!by[b].length - !!by[a].length || (near()[a] || 9) - (near()[b] || 9) || (P(a) ? numKey(a) : '~~').localeCompare(P(b) ? numKey(b) : '~~'));
      if (order.length) w.append(box2('My family', h('div', { cls: 'pgrid' }, order.filter(P).map(id => h('button', { type: 'button', cls: 'pp', style: { '--c': color(id) }, onclick: () => personPage(id) }, h('span', { cls: 'pf' }, face(id), by[id].length ? h('span', { cls: 'pill', style: { '--c': 'var(--gold)', '--cn': 'var(--ongold)' } }, by[id].length) : null), h('b', { style: longWord(P(id).name) }, P(id).name), h('small', {}, by[id].length ? '' : 'Nothing yet'))), h('button', { type: 'button', cls: 'pp', onclick: () => choosePerson('Whose document is it?', addable(), id => addTo(id)) }, h('span', { cls: 'pf' }, h('span', { cls: 'pnew' }, icon('plus'))), h('b', {}, 'Someone else'))), by.gone && h('div', { cls: 'pcards' }, by.gone.map(p => paperCard(p)))));
      if (know.length) w.append(box2('Good to know', knowRows(know.slice(0, 3))));
      const wait = L.asks.filter(a => a.mine && !a.yes); w.append(box2(wait.length ? 'You asked for' : 'Need one from a relative?', wait.length ? h('div', { cls: 'list' }, wait.map(a => h('div', { cls: 'item' }, h('span', { cls: 't' }, h('b', {}, `${kindOf(a.kind).name}, ${firstName(a.about)}`), h('small', {}, 'No answer so far')), doBtn('Take back', async () => { await call('papers.answer', { id: a.id }); await again(); }, 'small')))) : null, btn('Ask for a document', () => askFor(), '', 'ask')));
      const line2 = (ic, b, s, fn) => h('button', { type: 'button', cls: 'item', onclick: fn }, h('span', { cls: 'pic1' }, icon(ic)), h('span', { cls: 't' }, h('b', {}, b), h('small', {}, s)), icon('next')), fin = h('div');
      Quick.has().then(async q => { if (q || await Quick.can()) fin.replaceChildren(line2('finger', q ? 'Fingerprint is on' : 'Open with a fingerprint', q ? 'Tap to turn it off on this phone' : 'Instead of the PIN, on this phone only', fingerSetting)); });
      w.append(box2('Safety', h('div', { cls: 'list' }, fin, line2('shield', 'How safe is this?', 'What is protected, and what is not', safety), line2('edit', 'New recovery code', 'If you lost the old one or someone saw it', renewCode)), btn('Lock now', () => shut('Documents are locked.'), '', 'lock')));
      return w;
    }); root.gone = () => { root = null; if (K) { const ticket = K.ticket; K = L = null; pics.forEach(u => URL.revokeObjectURL(u)); pics.clear(); api('papers.close', { ticket }, true).catch(() => { }); } };
  }
  function safety() {
    page('How safe is this?', () => h('div', { cls: 'wrap' }, h('h2', {}, 'What protects you'), h('ul', { cls: 'steps' }, ['Numbers, names and scans are locked on your phone before they are sent. The family’s Google account holds only locked files.', 'An Admin, or someone who gets into the Google account, can’t read them.', 'A stolen phone does not open them without your PIN, or your fingerprint if you turned that on. Five wrong tries lock the PIN for 15 minutes.', 'You see who opened each document and when.', 'Nothing is kept on the phone for reading without internet.'].map(t => h('li', {}, t))), h('h2', {}, 'What it can’t do'), h('ul', { cls: 'steps' }, ['If you turn on the fingerprint, anyone who can unlock this phone can open the documents too. The PIN alone is safer.', 'Someone who has opened a document can keep a copy or a screenshot. When their time is over or you take it back, they can’t open it here any more, but what they kept stays with them.', 'What kind of document it is, whose it is and who may open it can be seen in the family’s Google account.', 'The app itself comes from the family’s web page. Whoever controls that page or the Google account could change the app. Keep both accounts on 2-step verification.', 'If you lose your phone and your recovery code, only a relative who also has the document can give it back.', 'This is not an official proof. For that use DigiLocker, the Aadhaar app or the original.'].map(t => h('li', {}, t))), h('h2', {}, 'Never put these here'), h('p', {}, 'Bank or app passwords, ATM, UPI or card PINs, the CVV on a card, or any OTP. No relative and no office ever needs them.')));
  }
  function renewCode() {
    const pin = pinInput('ppin3', 'Your 6-digit PIN'), s = sheet('New recovery code', [h('p', {}, 'The old code stops working as soon as you continue.'), pin, doBtn('Make a new code', async () => {
      const r = await api('papers.open', { pin: pin.querySelector('input').value }), m = await Box.get(me().userId), pk8 = await unseal(await boxKey(r.key.half), m.box, m.kid), code = newCode(); K.ticket = r.ticket; await call('papers.back', { kid: K.kid, back: to64(await seal(await codeKey(code, me().userId), pk8, K.kid)) }); pop(s);
      page('Your new recovery code', () => h('div', { cls: 'wrap' }, h('p', {}, 'Write it down now. It is shown only once.'), codeBox(code)));
    }, 'main')]);
  }


  /* ---------- people ---------- */
  const relWord = id => isMe(id) ? 'You' : cap((rel(me().personId, id) || {}).short || '');
  function choosePerson(title, ids, fn) { const s = sheet(title, h('div', { cls: 'pgrid' }, ids.map(id => h('button', { type: 'button', cls: 'pp', style: { '--c': color(id) }, onclick: () => { pop(s); fn(id); } }, h('span', { cls: 'pf' }, face(id)), h('b', { style: longWord(P(id).name) }, P(id).name), h('small', {}, relWord(id)))))); }
  function personPage(id) {
    page(firstName(id), () => {
      if (!L) return h('div'); const l = L.papers.filter(p => p.about === id), can = mayAdd(id), know = goodToKnow(id), w = h('div', { cls: 'wrap' }); w.append(h('div', { cls: 'seen' }, face(id, 26), h('span', { cls: 't' }, h('b', {}, firstName(id)), h('small', { cls: 'note', style: { display: 'block' } }, relWord(id))), !isMe(id) && btn('Ask for one', () => askFor(id), 'small', 'ask')));
      if (l.length || can) w.append(cards(id)); if (!l.length) w.append(h('p', { cls: 'note' }, can ? (isMe(id) ? 'You have' : 'You have') + ' not added anything so far. Tap one to begin: a photo is enough.' : `You have no documents of ${firstName(id)}. You can ask for the one you need.`));
      if (know.length) w.append(box2('Good to know', knowRows(know))); if (can && missing(id).length) w.append(h('p', {}, h('button', { type: 'button', cls: 'btn small', onclick: () => notHaving(id) }, 'Hide what is not needed'))); return w;
    });
  }
  /* some documents a person simply does not have: then the app stops proposing them */
  function notHaving(id) { const s = sheet('What is not needed?', [h('p', {}, 'The app then no longer proposes it here. You can still add it later.'), h('div', { cls: 'pkinds' }, missing(id).map(k => h('button', { type: 'button', onclick: e => { skipped(id, k); e.currentTarget.remove(); drawAll(); } }, icon(kindOf(k).ic), kindOf(k).name))), btn('Done', () => pop(s), 'main')]); }
  /* the kinds that fit this person come first; all the others are behind a group */
  function kindPicker(title, fn, id) {
    const box = h('div', { cls: 'sec' }), b = k => h('button', { type: 'button', cls: 'pcard low', style: { '--t': kindOf(k).hue }, onclick: () => { pop(s); fn(k); } }, h('span', { cls: 'top2' }, icon(kindOf(k).ic)), h('b', {}, kindOf(k).name)), short = { 'Birth, family and community': 'Birth and family', 'Bank, savings and tax': 'Bank and tax', 'Home, vehicle and work': 'Home and work' };
    const start = () => box.replaceChildren(h('div', { cls: 'pcards' }, (id ? usual(id) : usual(me().personId)).slice(0, 8).map(b)), h('h3', {}, 'All others'), h('div', { cls: 'tiles' }, GROUPS.map(g => tile(g[1], short[g[0]] || g[0], g[2], () => { box.replaceChildren(h('header', {}, h('h3', {}, g[0]), btn('Back', start, 'small', 'back')), h('div', { cls: 'pcards' }, g[3].map(k => b(k[0])))); s.box.scrollTop = 0; }))));
    const s = sheet(title, [box]); start();
  }
  const addTo = id => kindPicker(isMe(id) ? 'Which document?' : 'Which document of ' + firstName(id) + '?', k => editPaper({ about: id, kind: k }), id);

  /* ---------- numbers ---------- */
  const V = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]], W = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]; for (let i = 1; i < 8; i++) { const a = [1, 5, 7, 6, 2, 8, 3, 0, 9, 4]; W.push(W[i - 1].map(x => a[x])); }
  const verhoeff = s => [...s].reverse().reduce((c, d, i) => V[c][W[i % 8][+d]], 0) === 0, luhn = s => [...s].reverse().reduce((n, d, i) => n + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : +d), 0) % 10 === 0;
  const tight = v => v.replace(/[\s-]/g, ''), CHECK = { aadhaar: v => /^[2-9]\d{11}$/.test(tight(v)) && verhoeff(tight(v)), pan: v => /^[A-Z]{5}\d{4}[A-Z]$/.test(tight(v)), passport: v => /^[A-Z]\d{7}$/.test(tight(v)), voter: v => /^[A-Z]{3}\d{7}$/.test(tight(v)), ifsc: v => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(tight(v)), abha: v => /^\d{14}$/.test(tight(v)), uan: v => /^\d{12}$/.test(tight(v)), digits: v => /^\d{6,20}$/.test(tight(v)) };
  const UP = { pan: 1, passport: 1, voter: 1, ifsc: 1, upper: 1, licence: 1, rc: 1, blood: 1 }, nice = (t, v) => t === 'aadhaar' ? tight(v).replace(/(.{4})(?=.)/g, '$1 ') : t === 'abha' ? tight(v).replace(/^(.{2})(.{4})(.{4})(.{4})$/, '$1-$2-$3-$4') : isDate(t) ? day(v) : v, plain = (t, v) => CHECK[t] ? tight(v) : isDate(t) ? day(v) : v;
  const dots = v => v.length <= 4 ? '••••' : '•••• •••• ' + tight(v).slice(-4);
  /* what can be told about one box without asking anybody: 'ok', 'see' (please look again) or only a remark. It never stops anyone from saving */
  const SHAPE = { passport: [8, 'A passport number has 1 letter and 7 digits'], voter: [10, 'Most voter IDs have 3 letters and 7 digits'], abha: [14, 'An ABHA number has 14 digits'], uan: [12, 'This number has 12 digits'], ifsc: [11, 'An IFSC has 4 letters, a zero and 6 more'], aadhaar: [12, 'An Aadhaar number has 12 digits'], pan: [10, 'A PAN has 5 letters, 4 digits and 1 letter'] };
  const words = s => Core.norm(s || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  function judge(kind, f, v, about, typing) {
    v = (v || '').trim(); if (!v) return null; const t = tight(v).toUpperCase(), p = P(about), ok = s => ['ok', s], see = s => ['see', s], sh = SHAPE[f.t];
    if (sh) {
      if (typing && t.length < sh[0]) return ['', `${t.length} of ${sh[0]}`]; if (!CHECK[f.t](t)) return see(f.t === 'aadhaar' && /^\d{12}$/.test(t) ? 'One digit may be wrong. Please compare it with the card' : sh[1]);
      if (f.t === 'ifsc') return ok(BANKS[t.slice(0, 4)] || 'Written like an IFSC'); if (f.t !== 'pan') return ok(f.t === 'aadhaar' ? 'The digits fit together' : 'Written the right way');
      return t[3] !== 'P' ? see('The fourth letter of a person’s PAN is P') : p && !p.noName && !words(p.name).some(w => w[0].toUpperCase() === t[4]) ? see('The fifth letter is usually the first letter of the surname') : ok('The letters and digits fit together');
    }
    if (f.t === 'digits') return /^\d{6,20}$/.test(t) ? null : typing ? null : see('Only digits are expected here');
    if (f.t === 'licence') return /^[A-Z]{2}\d{2}(19|20)\d{9}$/.test(t) ? ok('Written the right way') : null; if (f.t === 'rc') return /^([A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/.test(t) ? ok('Written the right way') : null;
    if (f.t === 'year') return typing && v.length < 4 ? null : /^\d{4}$/.test(v) && +v > 1930 && +v <= new Date().getFullYear() + 1 ? null : see('Please look at the year again'); if (f.t === 'blood') return typing || /^(A|B|AB|O) ?[+-]$/.test(v.toUpperCase().replace('−', '-')) ? null : see('For example B+ or O-');
    if (f.k === 'phone' && f.t === 'tel') { const n = t.replace(/\D/g, ''); return typing || n.length >= 10 ? null : see('This number looks too short'); }
    const same = d => { if (!d) return null; if (d.q === 'exact' && !d.part) return v === iso(d) ? ok('Same as in the family tree') : see('The family tree says ' + Core.dateText(d)); return +v.slice(0, 4) === d.y ? ok('Same year as in the family tree') : d.q === 'about' ? null : see('The family tree says ' + Core.dateText({ q: 'year', y: d.y })); };
    if (isDate(f.t) && ymd(v)) {
      const n = daysTo(v); if (f.k === 'dob') return n > 0 ? see('This date is still to come') : same(p && p.birth); if (f.k === 'on') return n > 0 ? see('This date is still to come') : null; if (f.k === 'date') return n > 0 ? see('This date is still to come') : same(kind === 'death' ? p && p.death : kind === 'marriage' ? (oneWedding(about) || {}).date : null);
      return DUE[f.k] ? n < 0 ? see('This date has passed') : ['', cap(left(n))] : null;
    }
    if (f.t === 'name' && p && !p.noName && !typing) { const a = words(v).sort().join(' '), b = words(p.name).sort().join(' '); return a === b ? ok('Same as in the family tree') : ['', `The family tree says “${p.name}”`]; }
    return null;
  }
  const judged = j => j && j[1] ? [j[0] && icon(j[0] === 'ok' ? 'check' : 'quiz'), j[1]] : [];

  /* ---------- what the family tree already knows, so that nobody types it again ---------- */
  const iso = d => d && d.q === 'exact' && !d.part ? [d.y, String(d.m).padStart(2, '0'), String(d.d).padStart(2, '0')].join('-') : '';
  const oneWedding = id => { const l = P(id) ? Core.unitsOf(S.ix, id).filter(u => P(Core.partner(u, id))) : []; return l.length === 1 ? { with: P(Core.partner(l[0], id)), date: l[0].src.date, u: l[0] } : null; };
  function fromTree(id, kind) {
    const p = P(id), w = oneWedding(id), nm = x => x && !x.noName ? x.name : ''; if (!p) return {}; const dad = Core.parentsOf(S.ix, id).map(P).find(x => x && x.gender === 'm'), kids = Core.kidsOf(S.ix, id).map(k => nm(P(k.id)));
    return { name: nm(p), dob: iso(p.birth), father: nm(dad), phone: p.phone, addr: p.address, blood: p.blood, place: kind === 'birth' ? p.birthplace : '', with: nm(w && w.with), date: kind === 'death' ? iso(p.death) : kind === 'marriage' ? iso(w && w.date) : '', nominee: [nm(w && w.with), ...kids].filter(Boolean).slice(0, 3), help: kind === 'ayushman' ? '14555' : '', head: nm(p.minor ? dad : p) };
  }

  /* the square code on an Aadhaar card holds the name, the birth date and the address. It is read on this phone only, to save typing. It proves nothing:
     only UIDAI's own reader checks the seal in it */
  async function aadhaarCode(t) {
    const join = l => l.map(x => (x || '').trim()).filter((x, i, a) => x && a.indexOf(x) === i).join(', '), date = s => { const m = /^(\d\d)[-/](\d\d)[-/](\d{4})$/.exec(s || ''), n = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : n ? s : ''; }, dad = s => (s || '').replace(/^\s*[A-Z]\/O[:,\s]*/i, '').trim();
    if (t.includes('PrintLetterBarcodeData')) { const a = new DOMParser().parseFromString(t.slice(t.indexOf('<PrintLetterBarcodeData')), 'text/xml').documentElement, g = n => a.getAttribute(n) || ''; return g('name') ? { no: g('uid').replace(/\D/g, ''), name: g('name'), dob: date(g('dob')), addr: join(['house', 'street', 'lm', 'loc', 'vtc', 'po', 'subdist', 'dist', 'state', 'pc'].map(g)), father: dad(g('co')) } : null; }
    if (!/^\d{400,}$/.test(t)) return null; let x = BigInt(t).toString(16); if (x.length % 2) x = '0' + x; const raw = Uint8Array.from(x.match(/../g), b => parseInt(b, 16)), d = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), l = [];
    for (let i = 0, at = 0; i < d.length && l.length < 18; i++) if (d[i] === 255) { l.push(new TextDecoder('iso-8859-1').decode(d.subarray(at, i))); at = i + 1; } if (/^V\d/.test(l[0])) l.shift(); if (!l[2] || !/^\d{4}/.test(l[1])) return null;
    return { last4: l[1].slice(0, 4), name: l[2], dob: date(l[3]), father: dad(l[5]), addr: join([l[8], l[13], l[7], l[9], l[15], l[11], l[14], l[6], l[12], l[10]]), mob: +l[0] > 1 ? hex(d.subarray(d.length - 288, d.length - 256)) : '' };
  }
  async function readCode(file) { try { const b = await createImageBitmap(file), l = await new BarcodeDetector({ formats: ['qr_code'] }).detect(b); b.close && b.close(); for (const x of l) { const r = await aadhaarCode(x.rawValue || ''); if (r) return r; } } catch (e) { } return null; }
  /* the card's code keeps the linked mobile number only as a fingerprint of it: enough to say whether a typed number is the one */
  async function linkedTo(code, last, mobile) { let s = te.encode(mobile.replace(/\D/g, '').slice(-10)), out = ''; for (let n = 0; n < Math.max(1, +last); n++) { out = hex(await C.digest('SHA-256', s)); s = te.encode(out); } return out === code; }

  /* ---------- adding and changing ---------- */
  async function small(file) {
    let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new ApiError({ msg: `“${file.name}” is not a picture this phone can open.` }); }
    let side = 2000, q = .84, out; for (let n = 0; n < 6; n++) { const k = Math.min(1, side / Math.max(b.width, b.height)), c = h('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); out = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (out && out.size <= 9e5) break; side *= .86; q = Math.max(.6, q - .06); }
    b.close && b.close(); if (!out) throw new ApiError({ msg: 'This picture could not be read.' }); return new Uint8Array(await out.arrayBuffer());      /* drawn again, so place and camera data are gone */
  }
  async function editPaper(o, ask) {     /* o: {about, kind} for a new one, or an opened paper. scans: pictures it starts with. renew: its dates start empty. then: what comes after saving */
    const k = kindOf(o.kind), isNew = !o.id, id = o.id || uid(), old = o.data || { f: {}, files: [] }, knows = fromTree(o.about, k.id), boxes = {}, files = old.files.filter(f => isNew || o.have.includes(f.id)).map(f => Object.assign({}, f)).concat(o.scans || []); let dirty = !!o.scans, code = null, okBox;
    const label = h('input', { maxlength: 60, value: old.label && old.label !== k.name ? old.label : '', placeholder: k.id === 'other' ? '' : 'For example: salary account, old passport' }), notes = h('textarea', { maxlength: 1500, value: old.notes || '', style: { minHeight: '84px' } }), scans = h('div', { cls: 'photos pscans' });
    function box(f) {
      const first = isNew && !f.more && ['dob', 'date', 'with', 'blood'].includes(f.k) && knows[f.k], v = o.renew && DUE[f.k] ? '' : old.f[f.k] || first || '', sug = [].concat(knows[f.k] || []).filter(Boolean), put = x => f.t === 'aadhaar' ? nice(f.t, x) : x;
      const el = f.t === 'area' ? h('textarea', { maxlength: 600, value: v, style: { minHeight: '84px' } }) : h('input', { value: put(v), maxlength: 160, type: isDate(f.t) ? 'date' : f.t === 'tel' ? 'tel' : 'text', autocomplete: 'off', spellcheck: 'false', inputmode: ['aadhaar', 'abha', 'uan', 'digits', 'year'].includes(f.t) ? 'numeric' : null, autocapitalize: UP[f.t] ? 'characters' : null });
      const say = h('span', { cls: 'judge', role: 'status' }), chips = h('span', { cls: 'sugs' }), b = boxes[f.k] = { el, f, extra: null };
      b.look = typing => { const j = b.extra || judge(k.id, f, el.value, o.about, typing); say.className = 'judge ' + (j ? j[0] : ''); say.replaceChildren(...judged(j).filter(Boolean)); chips.replaceChildren(...(el.value.trim() ? [] : sug).map(x => btn(isDate(f.t) ? day(x) : x, () => { b.set(x); dirty = true; el.focus(); }, 'small', 'tree'))); };
      b.set = x => { el.value = put(x); b.extra = null; b.look(); follow(f); };
      el.addEventListener('input', () => { if (f.t === 'aadhaar' && el.selectionStart === el.value.length) el.value = put(el.value.replace(/\D/g, '').slice(0, 12)); b.extra = null; b.look(true); follow(f); }); el.addEventListener('change', () => { b.look(); checkCode(); }); b.look(!v);
      const d = field(f.l, el); d.append(say, chips); return d;
    }
    /* one box fills another */
    let bankNow = ''; function follow(f) { const b = boxes.bank; if (f.t !== 'ifsc' || !b) return; const nm = BANKS[tight(boxes.ifsc.el.value).toUpperCase().slice(0, 4)]; if (nm && (!b.el.value.trim() || b.el.value === bankNow)) { bankNow = nm; b.el.value = nm; b.look(); } }
    async function checkCode() {
      if (!code || !code.last4) return; const n = boxes.no, m = boxes.phone, no = tight(n.el.value), mob = m.el.value.replace(/\D/g, ''); if (no.length === 12) { n.extra = no.endsWith(code.last4) ? CHECK.aadhaar(no) ? ['ok', 'Fits together, and its end is the same as in the card’s own code'] : null : ['see', `The card’s own code ends with ${code.last4}`]; n.look(); }
      if (code.mob && mob.length >= 10) { const yes = await linkedTo(code.mob, code.last4[3], mob); m.extra = yes ? ['ok', 'This is the number linked to the card'] : ['see', 'Another number was linked when this card was made']; m.look(); }
    }
    function useCode(r) { code = r; let n = 0; [['no', r.no], ['name', r.name], ['dob', r.dob], ['addr', r.addr]].forEach(x => { const b = boxes[x[0]]; if (x[1] && b && !b.el.value.trim()) { b.set(x[1]); n++; } }); if (n) { rest.open = true; toast('Filled in from the square code on the card. Please look it over.'); } checkCode(); }
    const inp = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, hidden: true }), cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    async function take(list) {
      dirty = true; for (const f of [...list]) { if (files.length >= FILES) { toast(`A document can have up to ${FILES} pictures.`); break; } try { if (f.type === 'application/pdf') { if (f.size > PDF_MAX) throw new ApiError({ msg: 'This PDF is larger than 3 MB. Please choose a smaller one, or take photos of the pages.' }); files.push({ id: uid(), m: f.type, raw: new Uint8Array(await f.arrayBuffer()) }); } else { files.push({ id: uid(), m: 'image/jpeg', raw: await small(f) }); if (k.id === 'aadhaar' && !code && 'BarcodeDetector' in window) readCode(f).then(r => r && useCode(r)); } } catch (e) { toast(e instanceof ApiError ? e.message : 'This file could not be read.'); } } paint();
    }
    [inp, cam].forEach(x => x.addEventListener('change', () => { take(x.files); x.value = ''; }));
    const pdf = f => f.m === 'application/pdf', big = (ic, t, fn) => h('button', { type: 'button', onclick: fn }, icon(ic), t), shoot = h('div', { cls: 'shoot' }), hint = h('p', { cls: 'note' });
    function paint() {
      scans.replaceChildren(...files.map((f, i) => h('div', {}, h('button', { type: 'button', 'aria-label': f.raw && !pdf(f) ? 'Crop or turn picture ' + (i + 1) : 'Picture ' + (i + 1), onclick: async () => { if (!f.raw || pdf(f)) return; try { const c = await cropPhoto(new File([f.raw], 'scan.jpg', { type: 'image/jpeg' })); if (c) { f.raw = await small(c); f.url = null; paint(); } } catch (e) { toast('This picture could not be cropped.'); } } }, pdf(f) ? h('span', { cls: 'ppdf' }, icon('file'), 'PDF') : f.raw ? h('img', { src: f.url = f.url || URL.createObjectURL(new Blob([f.raw], { type: f.m })), alt: '' }) : scanImg(o, f)), h('button', { type: 'button', cls: 'btn small bad', onclick: () => { files.splice(i, 1); dirty = true; paint(); } }, 'Remove'))));
      const any = files.length; shoot.classList.toggle('less', !!any); shoot.hidden = any >= FILES; shoot.replaceChildren(big('camera', any ? 'One more photo' : 'Take a photo', () => cam.click()), big('file', any ? 'One more file' : 'Choose a photo or PDF', () => inp.click())); hint.textContent = files.some(f => f.raw && !pdf(f)) ? 'Tap a picture to crop or turn it.' : any ? '' : 'Front and back, if it has both. A photo alone is enough; the boxes only make it quicker to copy.';
    }
    /* who gets it at once. The person it is about and whoever adds it always have it */
    const always = new Set([me().userId, userFor(o.about)].filter(Boolean)), give = new Set(), list = [], sayWho = h('div', { cls: 'seen' });
    if (isNew) { const kid = P(o.about).minor || Core.isMinor(P(o.about), Core.today(Date.now(), 330)); Core.spousesOf(S.ix, o.about).concat(kid ? Core.parentsOf(S.ix, o.about) : []).forEach(p => { const u = userFor(p); if (u && !always.has(u)) { list.push(u); give.add(u); } }); }
    const nameOf = u => u === me().userId ? 'You' : firstName(L.people[u].p);
    function paintWho() { const l = [...always, ...give]; sayWho.replaceChildren(h('span', { cls: 'stack' }, l.slice(0, 4).map(u => face(L.people[u].p))), h('span', { cls: 't' }, l.length === 1 ? 'Only you' : l.map(nameOf).join(', ')), btn('Change', chooseWho, 'small')); }
    function chooseWho() {
      const box = h('div', { cls: 'list' }), draw = () => box.replaceChildren(...[...always].map(u => h('div', { cls: 'item' }, face(L.people[u].p), h('span', { cls: 't' }, h('b', {}, nameOf(u)), h('small', {}, u === me().userId ? 'Always' : 'It is about them, so always')))), ...list.map(u => h('label', { cls: 'item' }, face(L.people[u].p), h('span', { cls: 't' }, h('b', {}, nameOf(u)), h('small', {}, L.people[u].kid ? 'Until you take it back' : 'Gets it after opening Documents once')), h('input', { type: 'checkbox', checked: give.has(u), onchange: e => { e.target.checked ? give.add(u) : give.delete(u); paintWho(); } }))), btn('Someone else', () => pickUser(u => { if (!list.includes(u)) list.push(u); give.add(u); draw(); paintWho(); }, [...always, ...list]), 'small', 'plus'));
      const s = sheet('Who can open it', [box, btn('Done', () => pop(s), 'main')]); draw();
    }
    const go = doBtn(isNew ? 'Lock and save' : 'Save', async () => {
      const f = {}, odd = []; k.fields.forEach(x => { const b = boxes[x.k]; if (!b) return; let v = b.el.value.trim(); if (UP[x.t]) v = v.toUpperCase(); if (!v) return; f[x.k] = CHECK[x.t] ? tight(v) : v; const j = b.extra || judge(k.id, x, v, o.about); if (j && j[0] === 'see' && !(DUE[x.k] && daysTo(v) < 0)) odd.push(x.l); });
      const lab = label.value.trim(), nt = notes.value.trim(), typed = Object.keys(f).some(x => !(isNew && f[x] === [].concat(knows[x] || [])[0]));
      if (!typed && !files.length && !nt) throw new ApiError({ msg: 'Please add a photo or fill in a box.' });
      if (k.id !== 'loan' && [lab, nt].concat(k.fields.filter(x => !CHECK[x.t]).map(x => f[x.k] || '')).some(v => (v.match(/(?:\d[ -]?){15,16}/g) || []).some(n => /^[3-6]/.test(tight(n)) && luhn(tight(n)))) && !await window.ask('Is this a card number?', 'It looks like the number on a debit or credit card. Please don’t keep card numbers here.', 'Save anyway')) return;
      const ok = okBox.checked ? old.ok && okBox.dataset.was ? old.ok : { p: me().personId, at: Date.now() } : null;
      await savePaper({ id, isNew, o, k, f, label: lab, notes: nt, files, users: [...always, ...give], ok }); dirty = false; await again(); pop(it); const say = 'Locked and saved.' + (odd.length ? ` Please look again some time at: ${odd.join(', ')}.` : '');
      if (o.then) await o.then(say); else if (isNew && ask) { if (!answerWith(ask, id, say)) toast(say); } else if (!offerTree(o.about, k.id, f, say)) toast(say);
    }, 'main', 'lock');
    const shownNow = k.fields.filter(f => old.f[f.k] || !f.more && !f.gone), later = k.fields.filter(f => !old.f[f.k] && f.more), rest = h('details', { cls: 'fold' }, h('summary', {}, icon('plus'), h('span', {}, h('b', {}, 'More details'), h('small', {}, 'Not needed')))), what = k.id === 'other' && field('What is it?', label);
    okBox = h('input', { type: 'checkbox', checked: !!old.ok && !o.renew }); if (old.ok && !o.renew) okBox.dataset.was = '1'; okBox.addEventListener('change', () => delete okBox.dataset.was);
    const main = shownNow.map(box); rest.append(h('div', { cls: 'sec' }, later.map(box), !what && field('Your own label', label), field('Notes', notes, 'No passwords, PINs, CVV or OTP.')));
    const it = page((isNew ? '' : o.renew ? 'New ' : 'Change ') + k.name, () => h('div', { cls: 'wrap' }, P(o.about) && h('div', { cls: 'seen' }, face(o.about, 23), h('span', { cls: 't' }, h('b', {}, isMe(o.about) ? 'Yours' : firstName(o.about)), h('small', { cls: 'note', style: { display: 'block' } }, o.renew ? 'Add the new dates and a photo of the new one.' : 'Fill in only what you have.'))),
      h('section', { cls: 'sec' }, scans, hint, shoot, inp, cam), h('section', { cls: 'sec' }, what, main), rest, k.tip && h('p', { cls: 'hintbox' }, icon('bulb'), k.tip),
      h('label', { cls: 'check wide' }, okBox, h('span', { cls: 't' }, h('b', {}, 'I compared it with the original'), h('small', { cls: 'note' }, 'Not needed. It then carries a tick with the date.'))),
      isNew ? h('section', { cls: 'sec' }, h('h3', {}, 'Who can open it'), sayWho) : h('p', { cls: 'note' }, 'The same people keep access.'), h('div', { cls: 'foot' }, go)));
    it.draw = () => { }; it.leave = leaveCheck(() => dirty, () => it); it.body.addEventListener('input', e => { dirty = true; if (e.target !== okBox && okBox.dataset.was && e.target !== label && e.target !== notes) { delete okBox.dataset.was; okBox.checked = false; } }); paint(); if (isNew) paintWho();
  }
  /* what a document says and the tree does not know yet. Nothing goes there without a yes */
  function offerTree(about, kind, f, say) {
    const p = P(about), l = [], shutOf = x => (p.shut || []).includes(x); if (!p || S.as || canEdit(about) === 'no') return false; const d = ymd(f.dob), w = oneWedding(about), dt = ymd(f.date), set = {};
    if (d && daysTo(f.dob) < 0 && !shutOf('birth') && !(p.birth && (p.birth.part || p.birth.q === 'exact'))) { set.birth = d; l.push(['Birth date', Core.dateText(d), 'birth']); }
    if (kind === 'medical' && f.blood && !p.blood && !shutOf('blood')) { set.blood = f.blood; l.push(['Blood group', f.blood, 'blood']); } if (kind === 'birth' && f.place && !p.birthplace && !shutOf('birthplace')) { set.birthplace = f.place; l.push(['Birthplace', f.place, 'birthplace']); }
    if (kind === 'death' && dt && p.deceased && !p.death && !shutOf('death')) { set.death = dt; l.push(['Passed away', Core.dateText(dt), 'death']); } const wed = kind === 'marriage' && dt && w && !w.date; if (wed) l.push(['Married ' + w.with.name, Core.dateText(dt)]); if (!l.length) return false;
    const s = sheet('Add this to the family tree too?', [h('p', {}, say), h('p', {}, set.birth && p.birth ? `The tree only says “${Core.dateText(p.birth)}” so far. ` : 'The tree does not have this so far. ', 'The document itself stays locked.'), h('div', { cls: 'list' }, l.map(x => h('div', { cls: 'item' }, h('span', { cls: 't' }, h('b', {}, x[0] + ': ' + x[1]), h('small', {}, x[2] ? 'Seen by: ' + tierName(tierOf(p, x[2])) : 'Seen by the family'))))), h('div', { cls: 'btns fill' }, btn('No, keep it locked', () => pop(s)), doBtn('Add to the tree', async () => { const ops = []; if (Object.keys(set).length) ops.push({ t: 'people', id: about, base: p.v, set }); if (wed) ops.push({ t: 'units', id: w.u.id, base: w.u.src.v, set: { date: dt } }); await save(ops, 'Details', 'Added to the tree.'); pop(s); drawAll(); }, 'main'))]); return true;
  }
  async function savePaper(x) {
    const p = x.o, d = rnd(32), fkey = p.keys && p.keys.f ? un64(p.keys.f) : p.newKey = p.newKey || rnd(32), users = x.isNew ? x.users.filter(u => L.people[u] && L.people[u].kid) : [me().userId].concat((p.has || []).map(y => y.u).filter(u => u !== me().userId && L.people[u] && L.people[u].kid));
    /* the scans first get their locked form, so that nothing half made is sent */
    const fresh = []; for (const f of x.files) if (f.raw) fresh.push({ id: f.id, d: to64(await seal(fkey, f.raw, x.id + '|' + f.id)) });
    const enc = to64(await seal(d, te.encode(JSON.stringify(Object.assign({ f: x.f, label: x.label, notes: x.notes, files: x.files.map(f => ({ id: f.id, m: f.m })) }, x.ok ? { ok: x.ok } : {}))), x.id + '|details')), lab = to64(await seal(d, te.encode(labelFor(x.k, x.f, x.label, x.ok)), x.id + '|label')), grants = {}; if (enc.length > 14000) throw new ApiError({ msg: 'There is too much text. Please make the notes shorter.' });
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
  const out = (ic, b, s, url) => h('a', { cls: 'item', href: url, target: '_blank', rel: 'noopener noreferrer' }, h('span', { cls: 'pic1' }, icon(ic)), h('span', { cls: 't' }, h('b', {}, b), h('small', {}, s)), icon('next'));
  /* only the kind and the date go to the calendar, no name and no number */
  function calendarLink(k, key, v) {
    const d = new Date(v + 'T00:00:00Z'), now = new Date(), s = n => new Date(n).toISOString().slice(0, 10).replace(/-/g, ''); d.setUTCDate(d.getUTCDate() - (key === 'exp' ? k.soon : 7)); const at = Math.max(+d, +now + 864e5);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(`${k.name}: ${DUE[key].toLowerCase()} ${day(v)}`) + '&dates=' + s(at) + '/' + s(at + 864e5);
  }
  async function paperPage(id) {
    let p; busyBar(1); try { p = await openData(id); } catch (e) { if (['stale', 'gone', 'damaged'].includes(e.code)) again().catch(() => { }); return toast(e instanceof ApiError ? e.message : 'This could not be opened.'); } finally { busyBar(-1); } noteDue(p, p.data.f);
    const k = kindOf(p.kind), show = new Set(), it = page(k.name, () => {
      const now = L && L.papers.find(x => x.id === id); if (!now || !now.w) { setTimeout(() => pop(it)); return h('div'); } if (now.v !== p.v) { openData(id).then(x => { p = x; it.draw(); }).catch(() => pop(it)); return h('div', { cls: 'wrap' }, h('div', { cls: 'spin' })); } p = Object.assign({}, p, now, { data: p.data, have: p.have });
      const w = h('div', { cls: 'wrap' }), fs = k.fields.filter(f => p.data.f[f.k]), files = p.data.files.filter(f => p.have.includes(f.id)), val = f => p.data.f[f.k], big = fs.find(f => f.m) || (k.id === 'rc' && fs.find(f => f.k === 'no')), rest = fs.filter(f => f !== big), own1 = p.data.label && p.data.label !== k.name ? p.data.label : '', text = () => [k.name + (p.about ? ', ' + firstName(p.about) : '')].concat(fs.map(f => f.l + ': ' + nice(f.t, val(f))), p.data.notes ? ['Notes: ' + p.data.notes] : []).join('\n');
      const hide = big && big.m && !show.has(big.k), flip = f => { show.has(f.k) ? show.delete(f.k) : show.add(f.k); it.draw(); };
      w.append(h('div', { cls: 'pone', style: { '--t': k.hue } }, h('div', { cls: 'top2' }, icon(k.ic), h('span', { cls: 't' }, h('b', {}, k.name), h('small', {}, [p.about ? (isMe(p.about) ? 'Yours' : firstName(p.about)) : '', own1].filter(Boolean).join(' · '))), p.about && P(p.about) && face(p.about, 20)),
        big ? [h('small', {}, big.l), h('p', { cls: 'bignum' + (val(big).length > 16 ? ' long' : ''), translate: 'no' }, hide ? dots(val(big)) : nice(big.t, val(big))), h('div', { cls: 'btns' }, big.m && btn(hide ? 'Show' : 'Hide', () => flip(big), 'small', 'eye'), btn('Copy', () => copyText(plain(big.t, val(big)), big.l + ' copied.', big.m), 'small', 'file'), k.id === 'aadhaar' && val(big).length > 8 && btn('Copy last 4 only', () => copyText('XXXX XXXX ' + tight(val(big)).slice(-4), 'The last 4 digits were copied.'), 'small'))] : files.length ? h('small', {}, 'The photo is below. ' + (p.keep ? 'You can also write the number down with “Change”, to copy it quickly.' : '')) : null));
      if (p.exp) w.append(h('div', { cls: 'box' }, h('p', {}, 'You can open this ' + until(p.exp) + '.')));
      const dd = rest.filter(f => DUE[f.k] && ymd(val(f))).map(f => [f, daysTo(val(f))]).sort((a, b) => a[1] - b[1]), low = rest.filter(f => !dd.some(x => x[0] === f)); if (dd.length) w.append(h('div', { cls: 'list' }, dd.map(x => h('div', { cls: 'item' }, h('span', { cls: 'pic1' }, icon('cal')), h('span', { cls: 't' }, h('b', {}, x[0].l + ' ' + day(val(x[0]))), h('small', { cls: x[1] < 0 ? 'late1' : '' }, cap(left(x[1])))), x[1] > 7 && h('a', { cls: 'btn small', href: calendarLink(k, x[0].k, val(x[0])), target: '_blank', rel: 'noopener noreferrer' }, 'Remind me'))))); if (p.keep && dd.some(x => x[1] < k.soon)) w.append(btn(k.id === 'lifeins' || k.id === 'pension' || k.id === 'vaccine' ? 'Done. Put in the next date' : 'I have renewed it', () => editPaper(Object.assign({}, p, { renew: true })), 'main', 'check'));
      if (files.length) w.append(box2(files.length > 1 ? 'Pictures' : 'Picture', p.f ? [h('div', { cls: 'pfull' }, files.map((f, i) => f.m === 'application/pdf' ? doBtn('Save PDF ' + (i + 1) + ' to open it', async () => { const u = await getScan(p, f); await download(k.name + '.pdf', blobs.get(u)); }, '', 'file') : h('button', { type: 'button', 'aria-label': 'See picture ' + (i + 1) + ' in full', onclick: () => bigScan(p, f) }, scanImg(p, f)))), btn('Send or save a copy', () => sendCopy(p, k, files), '', 'share')] : h('p', { cls: 'note' }, 'There is a picture too, but only the details were shared with you. You can ask for it.')));
      if (low.length || p.data.notes) w.append(box2('Details', low.length ? h('div', { cls: 'kv pkv' }, low.map(f => { const hid1 = f.m && !show.has(f.k); return h('div', {}, h('span', {}, h('small', {}, f.l), h('b', { cls: f.m ? 'num' : '', dir: 'auto' }, hid1 ? dots(val(f)) : nice(f.t, val(f)))), h('span', { cls: 'btns' }, f.m && h('button', { type: 'button', cls: 'icon', 'aria-label': (hid1 ? 'Show ' : 'Hide ') + f.l, onclick: () => flip(f) }, icon('eye')), f.t === 'tel' && /\d{4}/.test(val(f)) ? h('a', { cls: 'icon', href: 'tel:' + val(f).replace(/[^\d+]/g, ''), 'aria-label': 'Call ' + f.l }, icon('phone')) : null, btn('Copy', () => copyText(plain(f.t, val(f)), f.l + ' copied.', f.m), 'small'))); })) : null, p.data.notes && h('div', { cls: 'box' }, h('p', { style: { whiteSpace: 'pre-wrap' }, dir: 'auto' }, p.data.notes)), fs.length > 1 && btn('Copy all details', () => copyText(text(), 'All details copied.', true), 'small')));
      w.append(proof(p, k, fs, files)); if (k.tip && !p.exp) w.append(h('p', { cls: 'hintbox' }, icon('bulb'), k.tip));
      if (p.keep) {
        w.append(h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Who can open it'), btn('Give access', () => shareWith(p), 'small', 'plus')), h('div', { cls: 'list' }, (p.has || []).map(x => { const own_ = p.about && x.p === p.about, mine = x.u === me().userId; return h('div', { cls: 'item' }, x.p && P(x.p) ? face(x.p) : h('span', { cls: 'pic1' }, icon('person')), h('span', { cls: 't' }, h('b', {}, mine ? 'You' : whoIs(x)), h('small', {}, [x.exp ? cap(until(x.exp)) : 'Always', !x.f && 'details only'].filter(Boolean).join(', '))), !own_ && !mine && doBtn('Take back', async () => { if (await window.ask('Take it back?', whoIs(x) + ' can’t open it here any more. A copy they kept stays with them.', 'Take back', 'bad')) { await call('papers.stop', { id: p.id, u: x.u }); await again(); } }, 'small')); }), (p.want || []).map(x => h('div', { cls: 'item' }, x.p && P(x.p) ? face(x.p) : null, h('span', { cls: 't' }, h('b', {}, whoIs(x)), h('small', {}, L.people[x.u] && L.people[x.u].kid ? 'Ready. Waiting for you on the first page' : 'Gets it after opening Documents once')), doBtn('Cancel', async () => { await call('papers.stop', { id: p.id, u: x.u }); await again(); }, 'small'))))));
        w.append(h('div', { cls: 'btns fill' }, btn('Change', () => editPaper(Object.assign({}, p)), '', 'edit'), doBtn('Delete', async () => { if (await window.ask('Delete this document?', 'It is removed for everyone at once, with its pictures. This can’t be undone.', 'Delete', 'bad')) { await call('papers.del', { id: p.id }); await again(); toast('Deleted.'); } }, 'bad', 'bin')));
        if ((p.log || []).length) w.append(h('details', { cls: 'fold' }, h('summary', {}, icon('eye'), h('span', {}, h('b', {}, 'Who opened it'), h('small', {}, `${p.log.length === 1 ? 'Once' : p.log.length + ' times'} so far`))), h('div', { cls: 'kv' }, p.log.slice().reverse().slice(0, 12).map(x => h('div', {}, h('dt', {}, new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), h('dd', {}, (x.me ? 'You' : whoIs(x)) + (x.a === 'scan' ? ', the picture' : '')))))));
      } else w.append(doBtn('I don’t need this any more', async () => { if (await window.ask('Remove it from your list?', 'You can ask for it again later.', 'Remove')) { await call('papers.stop', { id: p.id, u: me().userId }); await again(); } }, 'small'));
      return w;
    });
  }
  /* is it right? What the app can see for itself, whether somebody compared it with the original, and where the office itself can be asked */
  function proof(p, k, fs, files) {
    const l = fs.map(f => [f, judge(k.id, f, p.data.f[f.k], p.about)]).filter(x => x[1] && x[1][0]), ok = p.data.ok, site = SITE[k.id], rows = l.map(x => h('p', { cls: 'judge ' + x[1][0] }, icon(x[1][0] === 'ok' ? 'check' : 'quiz'), h('span', {}, h('b', {}, x[0].l + ': '), x[1][1]))), n = l.filter(x => x[1][0] === 'see').length;
    if (ok && ok.at) rows.unshift(h('p', { cls: 'judge ok' }, icon('check'), h('span', {}, h('b', {}, 'Compared with the original'), ` on ${day(new Date(ok.at).toLocaleDateString('en-CA'))}` + (P(ok.p) ? ' by ' + (isMe(ok.p) ? 'you' : P(ok.p).name) : ''))));
    return h('details', { cls: 'fold', open: n > 0 }, h('summary', {}, icon(n ? 'quiz' : 'shield'), h('span', {}, h('b', {}, 'Is it right?'), h('small', {}, n ? 'Something to look at, when you have time' : ok ? 'Compared with the original' : l.length ? 'Looks right' : 'How to check it'))), h('div', { cls: 'sec' }, rows,
      p.keep && !(ok && ok.at) && doBtn('I compared it with the original', async () => { await savePaper({ id: p.id, isNew: false, o: p, k, f: p.data.f, label: p.data.label || '', notes: p.data.notes || '', files: files.map(f => ({ id: f.id, m: f.m })), users: [], ok: { p: me().personId, at: Date.now() } }); await again(); toast('Noted, with today’s date.'); }, '', 'check'),
      h('div', { cls: 'list' }, site && out('globe', 'Look it up at ' + site[1], site[2], site[0]), !['medical', 'loan', 'bill', 'will', 'property'].includes(k.id) && out('shield', LOCKER[1], LOCKER[2], LOCKER[0])), h('p', { cls: 'note' }, 'The app only finds typing mistakes. Only the office that gave the document can say that it is genuine. These buttons just open the office’s page; nothing is sent from here.')));
  }
  function bigScan(p, f) { page('Picture', () => h('div', { cls: 'pbig' }, scanImg(p, f))); }
  function copyText(t, msg, wipe) {
    const old = () => { const a = h('textarea', { value: t, style: { position: 'fixed', opacity: 0 } }); (stack.length ? stack[stack.length - 1].el : document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok; };
    const done = ok => { toast(ok ? msg + (wipe ? ' It is cleared from the clipboard after a minute if the app stays open.' : '') : 'This phone did not allow copying.'); if (ok && wipe) setTimeout(() => { if (document.hasFocus() && navigator.clipboard) navigator.clipboard.writeText('').catch(() => { }); }, 6e4); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => done(true), () => done(old())); else done(old());
  }
  /* a copy for an office carries its purpose across the picture, so it is of little use for anything else. Black bars are drawn into the copy itself: nothing is left underneath */
  async function stamped(blob, words1, bars) {
    if (!words1 && !(bars || []).length) return blob; const b = await createImageBitmap(blob), c = h('canvas', { width: b.width, height: b.height }), g = c.getContext('2d'), s = Math.max(16, Math.round(b.width / 26)), t = `${words1} · ${day(new Date().toLocaleDateString('en-CA'))}`; g.drawImage(b, 0, 0); g.fillStyle = '#111'; (bars || []).forEach(r => g.fillRect(Math.floor(r[0] * b.width), Math.floor(r[1] * b.height), Math.ceil(r[2] * b.width), Math.ceil(r[3] * b.height)));
    if (words1) { g.translate(b.width / 2, b.height / 2); g.rotate(-.42); g.font = `700 ${s}px sans-serif`; g.textAlign = 'center'; g.lineWidth = s / 9; const r = Math.hypot(b.width, b.height), step = g.measureText(t).width + s * 3; for (let y = -r / 2, i = 0; y < r / 2; y += s * 5.5, i++) for (let x = -r; x < r; x += step) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.strokeText(t, x + (i % 2) * step / 2, y); g.fillStyle = 'rgba(150,20,20,.42)'; g.fillText(t, x + (i % 2) * step / 2, y); } }
    return new Promise(y => c.toBlob(y, 'image/jpeg', .86));
  }
  function coverPart(url, bars, done) {
    const list = bars.map(r => r.slice()), img = h('img', { src: url, alt: 'The picture', draggable: 'false' }), box = h('div', { cls: 'pcover' }), lim = n => Math.min(1, Math.max(0, n)), at = e => { const b = box.getBoundingClientRect(); return [lim((e.clientX - b.left) / b.width), lim((e.clientY - b.top) / b.height)]; }; let from = null;
    const paint = () => { box.replaceChildren(img, ...list.map(r => h('i', { style: { left: r[0] * 100 + '%', top: r[1] * 100 + '%', width: r[2] * 100 + '%', height: r[3] * 100 + '%' } }))); undo.disabled = !list.length; }, undo = btn('Undo', () => { list.pop(); paint(); }, '', 'back');
    box.addEventListener('pointerdown', e => { if (from) return; e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) { } from = at(e); list.push([from[0], from[1], 0, 0]); });
    box.addEventListener('pointermove', e => { if (!from) return; const t = at(e); list[list.length - 1] = [Math.min(from[0], t[0]), Math.min(from[1], t[1]), Math.abs(t[0] - from[0]), Math.abs(t[1] - from[1])]; paint(); });
    ['pointerup', 'pointercancel'].forEach(n => box.addEventListener(n, () => { if (!from) return; from = null; const r = list[list.length - 1]; if (r[2] < .012 || r[3] < .008) list.pop(); paint(); }));
    const it = page('Cover a part', () => h('div', { cls: 'wrap' }, h('p', {}, 'Draw with your finger over what the other side need not see.'), box, h('div', { cls: 'btns fill' }, undo, btn('Done', () => { done(list); pop(it); }, 'main', 'check')))); it.draw = () => { }; paint();
  }
  function sendCopy(p, k, files) {
    const why = h('input', { maxlength: 50, placeholder: 'For example: for school admission only' }), bars = {}, isPdf = f => f.m === 'application/pdf', make = async () => { const o = []; for (const f of files) { const b = blobs.get(await getScan(p, f)), pdf = isPdf(f); o.push(new File([pdf ? b : await stamped(b, why.value.trim(), bars[f.id])], `${k.name}${files.length > 1 ? ' ' + (o.length + 1) : ''}.${pdf ? 'pdf' : 'jpg'}`, { type: pdf ? f.m : 'image/jpeg' })); } return o; };
    let ready = null; const can = !!(navigator.canShare && navigator.canShare({ files: [new File(['tenth'], 'x.jpg', { type: 'image/jpeg' })] })), cov = h('div', { cls: 'btns fill' }), pcs = files.filter(f => !isPdf(f));
    const paint = () => cov.replaceChildren(...pcs.map((f, i) => doBtn((bars[f.id] || []).length ? `Covered${pcs.length > 1 ? ' on ' + (i + 1) : ''}. Change` : `Cover a part${pcs.length > 1 ? ' of picture ' + (i + 1) : ''}`, async () => coverPart(await getScan(p, f), bars[f.id] || [], l => { bars[f.id] = l; ready = null; paint(); }), 'small', 'eye')));
    const s = sheet('Send or save a copy', [h('p', {}, 'A copy outside the app is not locked any more. Writing what it is for across the picture makes it hard to misuse.'), field('What is it for?', why, files.some(isPdf) ? 'It is not written on PDF files.' : null), pcs.length > 0 && h('div', { cls: 'sec' }, k.id === 'aadhaar' && h('p', { cls: 'note' }, 'Hotels and shops don’t need the whole number. Cover the first 8 digits.'), cov),
      h('div', { cls: 'btns fill' }, can && doBtn('Send', async () => { const l = ready || await make(); try { await navigator.share({ files: l }); pop(s); } catch (e) { if (e.name === 'NotAllowedError') { ready = l; toast('Ready. Tap Send once more.'); } else if (e.name !== 'AbortError') toast('It could not be sent. Please save it instead.'); } }, 'main', 'share'), doBtn('Save to this phone', async () => { for (const f of await make()) await download(f.name, f); pop(s); }, can ? '' : 'main', 'down'))]); why.addEventListener('input', () => ready = null); paint();
  }

  /* ---------- giving ---------- */
  function pickUser(fn, except) {
    const ok = Object.keys(L.people).filter(u => !except.includes(u)).map(u => L.people[u].p), n = near(), l = ok.filter(id => P(id)).sort((a, b) => (n[a] || 9) - (n[b] || 9) || P(a).name.localeCompare(P(b).name)), list = h('div', { cls: 'list' }), q = h('input', { type: 'search', placeholder: 'Search by name', 'aria-label': 'Search', autocomplete: 'off', oninput: () => paint() });
    const paint = () => list.replaceChildren(...l.filter(id => matches(P(id), q.value)).map(id => row(id, cap((rel(me().personId, id) || {}).short || ''), () => { pop(s); fn(userFor(id)); }, icon('next')))), s = sheet('Choose a relative', [h('p', { cls: 'note' }, 'Only relatives who can sign in are listed.'), l.length > 6 && q, list]); paint(); if (!l.length) list.append(h('p', {}, 'Nobody else can sign in so far. An Admin can invite them.'));
  }
  const DAYS = [['0', 'Always'], ['1', '1 day'], ['7', '7 days'], ['30', '30 days']];
  function shareWith(p, u, preset, after) {
    if (!u) return pickUser(x => shareWith(p, x), (p.has || []).map(x => x.u)); const t = L.people[u], nm = firstName(t.p), days = seg(DAYS, String(preset ? preset.days : 7)), what = seg([['1', 'Details and scans'], ['0', 'Details only']], preset && !preset.f ? '0' : '1');
    const s = sheet('Give access to ' + nm, [preset && preset.say && h('p', {}, preset.say), h('p', {}, h('b', {}, kindOf(p.kind).name), ', ' + firstName(p.about) + '.'), h('div', { cls: 'field' }, h('span', {}, 'For how long'), days), p.files > 0 && h('div', { cls: 'field' }, h('span', {}, 'What'), what), !t.kid && h('div', { cls: 'box' }, h('p', {}, nm + ' has not opened Documents so far. They get it after they have, and you confirm it once more. It is then for always.')),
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
  function answerWith(a, id, say) { const p = L.papers.find(x => x.id === id); if (p) shareWith(p, a.u, { days: a.days, f: a.f, say }, () => call('papers.answer', { id: a.id, yes: true })); return !!p; }

  /* ---------- asking ---------- */
  function askFor(pid, kind) {
    if (!pid) { const s = sheet('Whose document do you need?', picker(id => { pop(s); askFor(id); }, [me().personId])); return; } if (!kind) return kindPicker('Which document of ' + firstName(pid) + '?', k => askFor(pid, k));
    const days = seg(DAYS, '7'), what = seg([['1', 'Details and scan'], ['0', 'Details only']], '1'), note = h('input', { maxlength: 200, placeholder: 'For example: for the school form' });
    const s = sheet('Ask for ' + kindOf(kind).name, [h('p', {}, firstName(pid) + (userFor(pid) ? ' decides' : '’s closest relatives decide') + '. You only hear about it if it is a yes.'), h('div', { cls: 'field' }, h('span', {}, 'For how long'), days), h('div', { cls: 'field' }, h('span', {}, 'What'), what), field('What is it for?', note), doBtn('Ask', async () => { await call('papers.ask', { about: pid, kind, days: +days.value, f: what.value === '1' ? 1 : 0, note: note.value }); await again(); pop(s); toast('Asked. It shows here if the answer is yes.'); }, 'main')]);
  }

  /* a scan that was kept on a person's page, outside the lock: it comes in here, and then its old copy can go */
  function bring(pid, get, after) {
    if (!mayAdd(pid)) return toast('Only close family can add documents of ' + firstName(pid) + '.');
    open(null, null, () => kindPicker('What is it?', async k => { let raw, m; busyBar(1); try { const b = await get(); m = b.type === 'application/pdf' ? b.type : 'image/jpeg'; if (m !== 'image/jpeg' && b.size > PDF_MAX) throw new ApiError({ msg: 'This PDF is larger than 3 MB. Please add photos of its pages instead.' }); raw = m === 'image/jpeg' ? await small(new File([b], 'scan.jpg', { type: b.type })) : new Uint8Array(await b.arrayBuffer()); } catch (e) { return toast(e instanceof ApiError ? e.message : 'This scan could not be read.'); } finally { busyBar(-1); } editPaper({ about: pid, kind: k, scans: [{ id: uid(), m, raw }], then: after }); }, pid));
  }
  /* signing out: what this phone remembered about the documents goes too. The key itself stays, and is of no use without the PIN */
  function forgetMe(u) { shut(''); ['due', 'nopaper', 'quickAsked', 'quickOn'].forEach(n => own(n + u, '')); return Box.set('quick' + u, null).catch(() => { }); }

  /* before the PIN: only how many things wait */
  return { open, shut, bring, forget: forgetMe, count: paperAsks, get isOpen() { return !!K; } };
})();
