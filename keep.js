/* Keeping the family's details right and useful: one small question at a time, a page that finds what looks wrong, the phone book,
   all birthdays, and help in an emergency. Nothing here ever stands in the way: every question can be skipped, every remark can be right. */
const Keep = (() => {
  /* what this person skipped or confirmed. Only on this phone, and only ids, never names */
  const mem = k => { try { return JSON.parse(own(k + me().userId)) || {}; } catch (e) { return {}; } }, put = (k, v) => own(k + me().userId, Object.keys(v).length ? JSON.stringify(v) : '');
  const wait = (id, f, days) => { const l = mem('later'), now = Date.now(); Object.keys(l).forEach(k => { if (l[k] < now) delete l[k]; }); l[id + f] = now + days * 864e5; put('later', l); };
  const forget = u => ['later', 'fine', 'right'].forEach(k => own(k + u, ''));
  const today = () => Core.today(Date.now(), -new Date().getTimezoneOffset()), year = () => new Date().getFullYear(), isMe = id => id === me().personId;
  const partners = u => [u.a, u.b].filter(P), couple = u => partners(u).map(i => P(i).name).join(' and ');

  /* ---------- the questions ---------- */
  /* chip: the short word. t: the question. more: why it is worth answering. make: the box, and how to read the answer */
  const box = (f, p, list, at) => { const el = h('input', Object.assign({ maxlength: 120, dir: 'auto', autocomplete: 'off', 'aria-label': Q[f].chip }, at)); return { kids: [el, hints(el, list)], ready: () => known(el, f), read: () => { const v = el.value.trim(); return v ? { [f]: v } : null; } }; };
  const date = (f, val, o) => { const el = dateField(val, o); return { kids: [el], read: () => { const d = el.read(); return d && !sameDate(d, val) ? { [f]: d } : null; } }; };
  const Q = {
    photo: { chip: 'Photo', ic: 'camera', t: (p, i) => i ? 'Will you add a photo of yourself?' : `Do you have a photo of ${p.name}?`, more: 'A clear face is best. A photo of an old print is fine too.' },
    birth: { chip: 'Birth date', ic: 'cake', t: (p, i) => i ? 'When were you born?' : `When was ${p.name} born?`, more: 'The year alone is enough. With the day, the family gets a birthday reminder.', make: p => date('birth', p.birth, { age: !p.deceased }) },
    day: { chip: 'Birthday', ic: 'cake', on: 'birth', t: (p, i) => i ? 'Which day is your birthday?' : `Which day is ${p.name}’s birthday?`, more: 'Then it shows on Home every year.', make: p => date('birth', p.birth, { age: true }) },
    death: { chip: 'Date passed away', ic: 'lamp', t: p => `When did ${p.name} pass away?`, more: 'The year alone is enough. With the day, the family remembers together.', make: p => date('death', p.death) },
    phone: { chip: 'Mobile number', ic: 'phone', t: (p, i) => i ? 'What is your mobile number?' : `What is ${p.name}’s mobile number?`, more: 'Then the family can call or send a WhatsApp with one tap.', make: p => { const b = phoneBox(p, p.id); return { kids: [b.el, b.line, b.more], read: () => b.el.value.trim() ? { phone: b.el.value.trim() } : null }; } },
    town: { chip: 'Town', ic: 'pin', t: (p, i) => i ? 'Where do you live now?' : `Where does ${p.name} live now?`, make: p => box('town', p, nearValues(p.id, 'town')) },
    work: { chip: 'Work', ic: 'bag', t: (p, i) => i ? 'What work do you do?' : `What work does ${p.name} do?`, more: 'It helps when someone in the family needs advice or a job.', make: p => box('work', p, WORK(p)) },
    village: { chip: 'Native place', ic: 'homes', t: (p, i) => i ? 'What is your native place?' : `What is ${p.name}’s native place?`, make: p => box('village', p, nearValues(p.id, 'village', 'pbk')) },
    blood: { chip: 'Blood group', ic: 'drop', t: (p, i) => i ? 'Which blood group do you have?' : `Which blood group does ${p.name} have?`, more: 'It saves time in an emergency. It is on most blood test reports.' },
    wed: { chip: 'Wedding day', ic: 'ring', t: (p, i, u) => `When did ${couple(u)} get married?`, more: 'The year alone is enough.', make: (p, u) => date('date', u.date) },
    right: { chip: 'Still right?', ic: 'check', t: () => 'Is this still right about you?' }
  };
  const facts = p => [['Lives in', p.town], ['Mobile number', p.phone], ['Work', p.work], ['Home address', p.address], ['Blood group', p.blood]].filter(x => x[1]);
  /* what is worth knowing about somebody and is not there yet, the most useful first. What does not suit a child or a late person is not asked */
  function wants(p) {
    const has = f => p[f] || (p.shut || []).includes(f), age = p.birth ? year() - p.birth.y : p.minor ? 9 : 40, l = []; if (!has('photo')) l.push('photo'); if (!has('birth')) l.push('birth');
    if (p.deceased) { if (!has('death')) l.push('death'); } else { if (age > 14 && !has('phone')) l.push('phone'); if (p.birth && !p.birth.part && ['year', 'month'].includes(p.birth.q) && !has('day')) l.push('day'); if (!has('town')) l.push('town'); if (age > 21 && !has('work')) l.push('work'); if (!has('blood')) l.push('blood'); }
    if (!has('village')) l.push('village'); return l;
  }
  const may = p => p && !p.part && canEdit(p.id) === 'yes';
  /* the pages this reader looks after: their own, then those closest to them, then the others */
  function pages() { const ix = S.ix, m = me().personId, s = new Set(), put = x => may(P(x)) && s.add(x); if (P(m)) { put(m); Core.spousesOf(ix, m).forEach(put); Core.kidsOf(ix, m).forEach(k => put(k.id)); Core.parentsOf(ix, m).forEach(put); } const near = s.size; sorted().forEach(p => put(p.id)); return { l: [...s], near }; }
  let kept = {};
  function todo() {
    if (kept.ix === S.ix && kept.n === own('later' + me().userId)) return kept.l; const off = mem('later'), now = Date.now(), { l: ids, near } = pages(), a = [], b = [], c = [], ok = q => !(off[q.id + q.f] > now), m = P(me().personId), seen = mem('right');
    ids.forEach((id, i) => { const p = P(id); wants(p).map(f => ({ id, f })).concat(Core.unitsOf(S.ix, id).filter(u => u.a && u.b && !u.src.date && u.src.status !== 'divorced' && partners(u)[0] === id && canEditUnit(u.src) === 'yes').map(u => ({ id, f: 'wed', u: u.id }))).filter(ok).forEach((q, n) => (isMe(id) ? a : i < near && n < 3 ? a : n < 2 ? b : c).push(q)); });
    /* once a year: is what we know about you still right? */
    if (m && !m.deceased && facts(m).length > 1 && ok({ id: m.id, f: 'right' })) (seen[m.id] && now - seen[m.id] > 31536e6 ? a.unshift.bind(a) : seen[m.id] ? () => { } : a.push.bind(a))({ id: m.id, f: 'right' });
    kept = { ix: S.ix, n: own('later' + me().userId), l: a.concat(b, c) }; return kept.l;
  }
  const text = q => Q[q.f].t(P(q.id), isMe(q.id), q.u && unitRec(q.u));
  /* who will see the answer, in plain words */
  function seenBy(q, p) { const w = f => whoLabel(visNow(p, f)), f = Q[q.f].on || q.f; if (f === 'wed' || f === 'right') return ''; return f === 'birth' ? `Full date: ${w('birth')}. Year: ${w('birthYear')}.` : `Who sees it: ${w(f)}.`; }

  /* ---------- one after the other. The answer is sent while the next question is already there ---------- */
  function round(first, only) {
    const same = q => first && q.id === first.id && q.f === first.f, list = (first ? [first] : []).concat(only ? [] : todo().filter(q => !same(q))).slice(0, 10); if (!list.length) return toast('Everything is filled in. Well done!');
    let i = 0, left = 0, good = 0, chain = Promise.resolve(); const bar = h('i'), body = h('div', { cls: 'sec' }), st = h('p', { cls: 'judge ok', role: 'status' }), it = sheet(list.length > 1 ? 'Small questions' : 'One small question', [list.length > 1 && h('div', { cls: 'meter' }, bar), body, st], { gone: () => { if (S.data && S.tab === 'home') setTab('home', true); } });
    const tell = (...x) => st.replaceChildren(...x), step = () => { bar.style.width = i / list.length * 100 + '%'; i < list.length ? paint() : end(); };
    const next = () => { i++; if (only && i >= list.length) return pop(it); step(); };
    function give(q, set) {
      const p = P(q.id), what = `${isMe(q.id) ? 'Your' : p.name + '’s'} ${Q[q.f].chip.toLowerCase()}`; left++; tell(h('span', {}, 'Saving…'));
      chain = chain.then(async () => {
        const rec = q.u ? unitRec(q.u) : P(q.id), r = await api('save', { ops: [q.u ? { t: 'units', id: q.u, base: rec.v, set } : { t: 'people', id: q.id, base: rec.v, set }], note: 'Small question', fresh: true }); await take(r); good++; if (!S.data) return;
        if (r.asked) return toast('Sent for approval.'); const back = async () => { tell('Undoing…'); await take(await api('undo', { batch: r.batch, fresh: true })); tell('Undone: ' + what + '.'); };
        if (only) return saved(r, what + ' saved.'); if (left < 2) tell(icon('check'), h('span', {}, what + ' saved. '), r.batch ? btn('Undo', () => back().catch(e => toast(e.message)), 'small') : '');
      }).catch(e => { tell(''); if (e.code !== 'signin') toast(`${what} was not saved. ${e.message || ''}`); }).finally(() => left--);
    }
    function paint() {
      const q = list[i], p = P(q.id); if (!p) return next(); const k = Q[q.f], u = q.u && unitRec(q.u), r = !isMe(q.id) && me().personId && P(me().personId) && rel(me().personId, q.id), m = k.make && k.make(p, u), skip = btn('Skip', () => { wait(q.id, q.f, 30); next(); }), never = h('button', { type: 'button', cls: 'link', onclick: () => { wait(q.id, q.f, 3650); next(); } }, 'Nobody knows. Don’t ask again');
      const answer = async set => { if (q.f === 'birth' || q.f === 'day' || q.f === 'death') { const w = Core.warnings(S.ix, Object.assign({}, p, set), null, Core.today(Date.now())); if (!await confirmWarnings(w)) return; } give(q, set); next(); };
      const how = q.f === 'photo' ? btn('Add a photo', () => mainPhoto(q.id, () => { wait(q.id, 'photo', 2); next(); }), 'main', 'camera')
        : q.f === 'right' ? btn('Yes, all right', () => { const s = mem('right'); s[q.id] = Date.now(); put('right', s); kept = {}; next(); }, 'main', 'check')
          : q.f === 'blood' ? null : btn('Save', async e => { let set; try { set = m.read(); } catch (x) { return toast(x.message); } if (!set) return toast('Please fill it in, or tap Skip.'); answer(set); }, 'main');
      body.replaceChildren(h('div', { cls: 'qwho' }, face(q.id, 30), h('span', { cls: 't' }, h('b', {}, shown(p)), h('small', {}, [r ? 'Your ' + r.short.toLowerCase() : isMe(q.id) ? 'This is you' : S.ix.num[q.id] && 'Number ' + S.ix.num[q.id], list.length > 1 && `question ${i + 1} of ${list.length}`].filter(Boolean).join(' · ')))), h('h3', { cls: 'qt' }, text(q)));
      add(body, [q.f === 'right' ? h('dl', { cls: 'facts' }, facts(p).map(x => h('div', { cls: x[1].length > 22 ? 'w' : '' }, h('dt', {}, x[0]), h('dd', {}, x[1])))) : q.f === 'blood' ? h('div', { cls: 'bloods' }, BLOOD.map(b => h('button', { type: 'button', onclick: () => { buzz(6); answer({ blood: b }); } }, b))) : m ? h('div', { cls: 'field' }, m.kids) : null, k.more && h('p', { cls: 'note' }, k.more), seenBy(q, p) && h('p', { cls: 'hintbox' }, icon('eye'), h('span', {}, seenBy(q, p))),
        h('div', { cls: 'btns fill' }, q.f === 'right' ? btn('Change something', () => { pop(it); editPerson(q.id); }) : skip, how), q.f === 'right' || only ? null : never]); if (m && m.ready) m.ready();
      body.querySelectorAll('input').forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); body.querySelector('.btn.main').click(); } })); it.box.scrollTop = 0; if (matchMedia('(pointer:fine)').matches) { const x = body.querySelector('input'); if (x) x.focus(); }
    }
    async function end() {
      body.replaceChildren(h('div', { cls: 'thanks' }, h('i', {}, icon('heart')), h('h3', {}, 'Thank you!'), h('p', {}, 'Every answer makes the family’s memory stronger.'))); await chain; if (!it.el.isConnected) return; const n = todo().length; tell(good ? icon('check') : '', good ? h('span', {}, plural(good, 'answer', 'answers') + ' saved.') : ''); add(body, [h('div', { cls: 'btns fill' }, n ? btn('Some more', () => { pop(it); round(); }) : null, btn('Done', () => pop(it), 'main'))]);
    }
    step();
  }
  /* on Home: the next question, ready to answer */
  function card() {
    if (S.as) return null; const l = todo(), q = l[0]; if (!q) return null;
    return h('article', { cls: 'qcard' }, h('button', { type: 'button', cls: 'qgo', onclick: () => round(q) }, h('span', { cls: 'qf' }, face(q.id, 30), h('i', {}, icon(Q[q.f].ic))), h('span', { cls: 't' }, h('small', {}, 'One small question'), h('b', {}, text(q)))), h('div', { cls: 'btns fill' }, btn('Not now', () => { wait(q.id, q.f, 14); setTab('home', true); }, 'small'), btn('Answer', () => round(q), 'main small')));
  }
  /* on somebody's page: what is missing, one tap each */
  function chips(id) { const p = P(id); if (S.as || !may(p)) return null; const l = wants(p).filter(f => f !== 'day').slice(0, 5); return l.length ? h('section', { cls: 'sec' }, h('h3', {}, isMe(id) ? 'Fill in what is missing' : 'Do you know this?'), h('div', { cls: 'sugs' }, l.map(f => btn(Q[f].chip, () => f === 'photo' ? mainPhoto(id) : round({ id, f }, true), 'small', 'plus')))) : null; }

  /* ---------- how much is filled in ---------- */
  const BASE = [['photo', 'photo'], ['birth', 'birth date'], ['town', 'town'], ['work', 'work or school']];
  const gapsOf = p => BASE.filter(f => !p[f[0]] && !(p.shut || []).includes(f[0]) && !(f[0] === 'work' && (p.education || p.minor || p.birth && year() - p.birth.y < 22))).map(f => f[1]);
  function gaps() { const l = sorted().filter(p => !p.deceased && may(p)).map(p => ({ id: p.id, miss: gapsOf(p) })), all = l.length * BASE.length, no = l.reduce((a, x) => a + x.miss.length, 0); return { list: l.filter(x => x.miss.length), all: l, pct: all ? Math.round((all - no) / all * 100) : 100, n: l.length }; }
  function missing() {
    let lim = 60; screen('What is missing', it => {
      const g = gaps(), mine = new Set(g.all.map(x => x.id)), fam = S.ix.main ? households().map(f => { const l = f.l.filter(i => mine.has(i)); return l.length > 1 ? { t: f.t, c: f.c, n: l.length, pct: Math.round(100 - l.reduce((a, i) => a + gapsOf(P(i)).length, 0) / (l.length * BASE.length) * 100) } : null; }).filter(Boolean) : [];
      return h('div', { cls: 'wrap' }, h('p', {}, `${g.pct}% of the basic details are filled in for the ${plural(g.n, 'person', 'people')} you look after.`), h('div', { cls: 'meter' }, h('i', { style: { width: g.pct + '%' } })), todo().length ? btn('Answer a few small questions', () => round(), 'main', 'bulb') : null,
        fam.length > 1 ? h('section', { cls: 'sec' }, h('h2', {}, 'Family by family'), fam.map(f => h('div', { cls: 'fbar', style: { '--c': f.c } }, h('span', {}, f.t), h('b', {}, f.pct + '%'), h('span', { cls: 'meter' }, h('i', { style: { width: f.pct + '%' } }))))) : null,
        g.list.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Person by person'), h('div', { cls: 'list' }, g.list.slice(0, lim).map(x => row(x.id, 'No ' + x.miss.join(', '), () => editPerson(x.id), icon('edit')))), g.list.length > lim && btn('Show more', () => { lim += 100; it.draw(); })) : h('p', {}, 'Nothing is missing. Well done!'));
    }, { live: true });
  }

  /* ---------- please check: what looks wrong. Only remarks, nothing is changed or blocked ---------- */
  const near1 = (a, b) => { if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y; };
  const tidy = t => t.trim().replace(/\s+/g, ' ').split(' ').map(w => w.length < 3 || /\d/.test(w) ? w : w.toLowerCase().replace(/(^|[.'’-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase())).join(' ');
  let oddKept = {};
  function odd() {
    const fine = mem('fine'), mark = own('fine' + me().userId); if (oddKept.ix === S.ix && oddKept.m === mark) return oddKept.l;
    const ix = S.ix, now = today(), l = [], said = new Set(), put = (k, ic, t, acts, ids) => { if (!fine[k] && !said.has(t)) { said.add(t); l.push({ k, ic, t, acts, ids }); } }, mine = people().filter(may), edit = id => ['Correct it', () => editPerson(id)], names = {}, tel = {};
    mine.forEach(p => {
      Core.warnings(ix, p, null, now).forEach((t, n) => put('w' + p.id + n + (p.birth ? p.birth.y : '') + (p.death ? p.death.y : ''), 'time', (t.includes(p.name) ? '' : p.name + ': ') + t, [edit(p.id)], [p.id]));
      if (p.birth && !p.deceased && now.y - p.birth.y > 100 && now.y - p.birth.y < 111) put('o' + p.id, 'time', `${p.name} is shown as living, at the age of about ${now.y - p.birth.y}. Is that right?`, [edit(p.id)], [p.id]);
      if (ix.main && ix.main.kids.length && !Core.home(ix, p.id) && !Core.unitsOf(ix, p.id).length) put('l' + p.id, 'link', `${p.name} is not joined to anyone in the tree.`, [['Open the page', () => openPerson(p.id)]], [p.id]);
      if (!p.deceased && p.phone) { const t = phoneSays(p.phone, p.id); if (/^This/.test(t)) put('n' + p.id + digits(p.phone).length, 'phone', `${p.name}’s number: ${t}`, [edit(p.id)], [p.id]); const n = waNum(p.phone); if (n.length > 9 && !(p.birth && now.y - p.birth.y < 16)) (tel[n] = tel[n] || []).push(p.id); }
      const k = Core.norm(p.name); if (k.length > 2) (names[k] = names[k] || []).push(p);
    });
    Object.values(names).forEach(g => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const a = g[i], b = g[j]; if (a.birth && b.birth && Math.abs(a.birth.y - b.birth.y) > 4 || a.deceased !== b.deceased || a.gender !== b.gender) continue; const say = p => [ix.num[p.id] && 'number ' + ix.num[p.id], life(p), p.town].filter(Boolean)[0]; put('d' + [a.id, b.id].sort().join(''), 'people', `There are two people called ${a.name}${say(a) && say(b) ? ` (${say(a)}, and ${say(b)})` : ''}. Is it the same person twice?`, [['Open the first', () => openPerson(a.id)], ['Open the second', () => openPerson(b.id)]], [a.id, b.id]); } });
    Object.values(tel).forEach(g => { if (g.length < 2) return; const [a, b] = g; if (Core.spousesOf(ix, a).includes(b) || Core.parentsOf(ix, a).includes(b) || Core.parentsOf(ix, b).includes(a)) return; put('t' + [a, b].sort().join(''), 'phone', `${P(a).name} and ${P(b).name} have the same mobile number.`, [['Open the first', () => editPerson(a)], ['Open the second', () => editPerson(b)]], [a, b]); });
    S.data.units.forEach(r => { const u = ix.u[r.id]; if (!u || canEditUnit(r) !== 'yes') return; const pr = Core.orderProblem(ix, u); if (pr) put('r' + u.id + pr.first + pr.second, 'list', `${P(pr.first).name} stands before ${P(pr.second).name}, but the birth dates say otherwise.`, [['Put it right', () => orderChoice(u, pr)]], [pr.first, pr.second]); if (r.date) partners(r).forEach(i => { const b = P(i).birth; if (b && r.date.y - b.y < 15) put('m' + r.id + i, 'ring', r.date.y < b.y ? `${P(i).name} got married before being born, by these dates.` : `${P(i).name} would have been about ${r.date.y - b.y} years old at the wedding.`, [['Correct it', () => editMarriage(r.id)], ['Open the page', () => editPerson(i)]], [i]); }); });
    S.data.photos.forEach(x => { if (x.kind === 'doc' || !+x.year || S.as || !mayTouch(x)) return; const who = (x.people || []).map(P).find(p => p && (p.birth && p.birth.q !== 'about' && +x.year < p.birth.y || p.deceased && p.death && +x.year > p.death.y)); if (who) put('p' + x.id + x.year, 'camera', `A ${x.kind === 'video' ? 'video' : 'photo'} of ${x.year} shows ${who.name}, who ${who.birth && +x.year < who.birth.y ? 'was born in ' + who.birth.y : 'passed away in ' + who.death.y}.`, [['Correct the year', () => editPhoto(x)]], [who.id]); });
    /* one place written in two ways, and names in capitals only: put right for everyone with one tap */
    [['town', 'lives in'], ['village', 'native place']].forEach(([f]) => { const c = {}; people().forEach(p => { const t = p[f]; if (t) (c[t] = c[t] || []).push(p); }); const t = Object.keys(c).sort((a, b) => c[b].length - c[a].length); for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { if (!near1(Core.norm(t[i]), Core.norm(t[j]))) continue; const fix = c[t[j]].filter(may); if (!fix.length) continue; put('s' + f + t[i] + t[j], 'pin', `One place, two spellings? “${t[i]}” (${plural(c[t[i]].length, 'person', 'people')}) and “${t[j]}” (${plural(c[t[j]].length, 'person', 'people')}).`, [[`Write “${t[i]}”`, () => save(fix.map(p => ({ t: 'people', id: p.id, base: P(p.id).v, set: { [f]: t[i] } })), 'One spelling')], [`Write “${t[j]}”`, () => save(c[t[i]].filter(may).map(p => ({ t: 'people', id: p.id, base: P(p.id).v, set: { [f]: t[j] } })), 'One spelling')]].slice(0, c[t[i]].some(may) ? 2 : 1)); } });
    const loud = mine.filter(p => /\p{L}{4}/u.test(p.name) && (p.name === p.name.toUpperCase() || p.name === p.name.toLowerCase()) && p.name.toUpperCase() !== p.name.toLowerCase() && tidy(p.name) !== p.name); if (loud.length) put('c' + loud.length, 'text', `${plural(loud.length, 'name is', 'names are')} written only in capital or small letters, such as “${loud[0].name}”.`, [[`Write “${tidy(loud[0].name)}”${loud.length > 1 ? ' and so on' : ''}`, () => save(loud.map(p => ({ t: 'people', id: p.id, base: P(p.id).v, set: { name: tidy(p.name) } })), 'Names')]]);
    oddKept = { ix: S.ix, m: mark, l }; return l;
  }
  function check() {
    screen('Please check', () => {
      const l = odd(); return h('div', { cls: 'wrap' }, h('p', {}, l.length ? 'The app compared the dates, names and numbers, and these look unusual. Correct them, or say that they are right. Nothing is changed by itself.' : 'The app compared the dates, names and numbers. Nothing looks wrong.'),
        l.slice(0, 40).map(x => h('article', { cls: 'box odd' }, h('p', {}, icon(x.ic), ' ', x.t), x.ids && h('div', { cls: 'pics' }, x.ids.map(i => faceLate(i, 20))), h('div', { cls: 'btns fill' }, btn(x.ic === 'pin' ? 'Both are right' : 'It is right', () => { const f = mem('fine'); f[x.k] = 1; put('fine', f); refreshViews(); }, 'small', 'check'), x.acts.map(a => doBtn(a[0], async () => a[1](), 'small'))))), l.length > 40 && h('p', { cls: 'note' }, `${l.length - 40} more after these.`),
        h('div', { cls: 'box' }, h('b', {}, 'The best check: everyone looks at their own page'), h('p', { cls: 'note' }, 'Send this to the family group. It holds no details, only the link to the app.'), CFG.demo ? h('p', { cls: 'note' }, 'In this preview the message can’t be sent.') : wa('Ask on WhatsApp', '', `Please open our family app, tap your own picture, and check that everything about you is right. It takes one minute.\n${S.appUrl || location.href.split('#')[0]}`)));
    }, { live: true });
  }

  /* ---------- the phone book ---------- */
  const callBtns = p => [h('a', { cls: 'icon call', href: 'tel:' + p.phone.replace(/[^\d+]/g, ''), 'aria-label': 'Call ' + p.name }, icon('phone')), h('a', { cls: 'icon wa', href: waLink(waNum(p.phone), ''), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'WhatsApp to ' + p.name }, icon('chat'))];
  const person = (p, sub) => h('div', { cls: 'item tel' }, h('button', { type: 'button', cls: 'tgo', onclick: e => openPerson(p.id, e.currentTarget.querySelector('.face')) }, face(p.id), h('span', { cls: 't' }, h('b', {}, p.name), sub && h('small', {}, sub))), callBtns(p));
  function book() {
    let q = ''; screen('Phone book', () => {
      const list = h('div', { cls: 'list' }), all = people().filter(p => !p.deceased && p.phone).sort((a, b) => a.name.localeCompare(b.name)), none = people().filter(p => !p.deceased && !p.phone && !p.part && !(p.birth && year() - p.birth.y < 15) && !p.minor), inp = h('input', { type: 'search', value: q, placeholder: 'Search by name or town', 'aria-label': 'Search', autocomplete: 'off', oninput: () => { q = inp.value; paint(); } });
      const paint = () => { const l = all.filter(p => matches(p, q)); list.replaceChildren(...l.map(p => person(p, [me().personId && !isMe(p.id) && P(me().personId) ? (rel(me().personId, p.id) || {}).short : '', p.town].filter(Boolean).join(' · '))), l.length ? '' : h('p', { cls: 'note' }, all.length ? 'Nobody found.' : 'No numbers yet.')); }; paint();
      const gap = none.filter(may); return h('div', { cls: 'wrap' }, all.length > 6 && inp, list, none.length ? h('p', { cls: 'note' }, `${plural(none.length, 'grown-up has', 'grown-ups have')} no number here that you can see.`) : null, gap.length ? btn('Add a missing number', () => round({ id: gap[0].id, f: 'phone' }, true), 'small', 'plus') : null);
    }, { live: true });
  }

  /* ---------- in an emergency ---------- */
  const LINES = [['112', 'Any emergency', 'Police, fire and ambulance'], ['108', 'Ambulance', 'In most states'], ['1930', 'Money stolen online', 'Call at once'], ['181', 'Help for women', 'Day and night'], ['1098', 'Help for children', 'Day and night']];
  function sos() {
    screen('In an emergency', () => {
      const m = P(me().personId), near = m ? Object.keys(Core.nearSet(S.ix, m.id)).map(P).filter(p => p && p.id !== m.id && !p.deceased && p.phone) : [], g = {}; people().forEach(p => { if (!p.deceased && p.blood) (g[p.blood] = g[p.blood] || []).push(p); }); const bl = BLOOD.filter(b => g[b]), india = S.data.settings.country === '91';
      return h('div', { cls: 'wrap' }, india && h('div', { cls: 'sos' }, LINES.map((x, i) => h('a', { cls: i ? '' : 'big', href: 'tel:' + x[0] }, icon('phone'), h('b', {}, x[0]), h('span', {}, x[1], h('small', {}, x[2]))))),
        m && h('section', { cls: 'sec' }, h('h2', {}, 'About me, for a doctor'), h('div', { cls: 'box' }, h('b', { style: { fontSize: '20px' } }, m.name), h('p', {}, [m.birth && m.birth.y && `About ${year() - m.birth.y} years old`, m.gender === 'm' ? 'man' : m.gender === 'f' ? 'woman' : ''].filter(Boolean).join(', ')), m.blood ? h('p', { cls: 'bigb' }, icon('drop'), ' Blood group ', h('b', {}, m.blood)) : S.as ? null : btn('Add my blood group', () => round({ id: m.id, f: 'blood' }, true), 'small', 'drop'))),
        near.length ? h('section', { cls: 'sec' }, h('h2', {}, 'My closest people'), h('div', { cls: 'list' }, near.map(p => person(p, (rel(m.id, p.id) || {}).short)))) : m ? h('p', { cls: 'note' }, 'When the mobile numbers of your closest people are filled in, you can call them from here with one tap.') : null,
        bl.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Blood groups in the family'), h('p', { cls: 'note' }, 'You see only those that are open to you. Blood can be given only after the hospital has tested it.'), bl.map(b => h('div', { cls: 'bl' }, h('b', {}, b), h('div', { cls: 'sugs' }, g[b].map(p => btn(p.name, () => openPerson(p.id), 'small')))))) : null,
        h('p', { cls: 'hintbox' }, icon('bulb'), h('span', {}, 'This page also works without internet, from the copy saved on this phone.')));
    }, { live: true });
  }

  /* ---------- all the days of the year ---------- */
  const pad = n => String(n).padStart(2, '0');
  function calendar(e) { const t = e.t, d = new Date(Date.UTC(t.y, t.m - 1, t.d)), f = x => x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()), n = e.ids.map(i => P(i).name).join(' and '); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent({ birthday: 'Birthday: ', anniversary: 'Wedding day: ', remembrance: 'Remembering ' }[e.kind] + n) + `&dates=${f(d)}/${f(new Date(+d + 864e5))}&recur=RRULE:FREQ%3DYEARLY`; }
  function days() {
    let kind = ''; screen('Birthdays and other days', it => {
      const l = Core.upcoming(S.ix, today(), 365).filter(e => !kind || e.kind === kind), by = []; l.forEach(e => { const k = Core.MON[e.t.m - 1] + ' ' + e.t.y, g = by[by.length - 1]; if (g && g.k === k) g.l.push(e); else by.push({ k, l: [e] }); });
      const some = todo().filter(q => ['birth', 'day', 'wed'].includes(q.f));
      return h('div', { cls: 'wrap four' }, seg([['', 'All'], ['birthday', 'Birthdays'], ['anniversary', 'Weddings'], ['remembrance', 'In memory']], kind, v => { kind = v; it.draw(); }), by.map(g => h('section', { cls: 'sec' }, h('h2', {}, g.k), h('div', { cls: 'list' }, g.l.map(e => h('div', { cls: 'item tel' }, h('button', { type: 'button', cls: 'tgo', onclick: () => openPerson(e.ids[0]) }, h('span', { cls: 'dnum' }, String(e.t.d)), faceLate(e.ids[0], 20), h('span', { cls: 't' }, h('b', {}, e.ids.map(i => shown(P(i))).join(' and ')), h('small', {}, (e.kind === 'birthday' ? `Turns ${e.t.years}` : e.kind === 'anniversary' ? `${e.t.years} years married` : `${plural(e.t.years, 'year', 'years')} since passing`) + (e.t.in === 0 ? ' · today' : e.t.in === 1 ? ' · tomorrow' : '')))), h('a', { cls: 'icon', href: calendar(e), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Put it in my calendar: ' + e.ids.map(i => P(i).name).join(' and ') }, icon('cal'))))))),
        l.length ? h('p', { cls: 'hintbox' }, icon('cal'), h('span', {}, 'The calendar button opens your own Google Calendar with the name and the day, repeated every year.')) : h('p', {}, 'They show here when the day and month are filled in.'), some.length && !S.as ? btn('Add a missing date', () => round(some[0], true), '', 'plus') : null);
    }, { live: true });
  }
  return { card, chips, round, todo, missing, gaps, odd, check, book, sos, days, forget };
})();
