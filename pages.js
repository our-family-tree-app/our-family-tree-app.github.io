/* Every screen apart from the tree. */
const people = () => Object.values(S.ix.p);
const numKey = id => (S.ix.num[id] || '~').split('.').map(x => x === '~' ? '~' : x.padStart(4, '0')).join('.');
const byNumber = (a, b) => numKey(a.id) < numKey(b.id) ? -1 : numKey(a.id) > numKey(b.id) ? 1 : a.name.localeCompare(b.name);
function row(id, sub, fn, end) { const p = P(id); return h('button', { cls: 'item' + (p.deceased ? ' late' : ''), type: 'button', onclick: fn || (() => openPerson(id)) }, face(id), h('span', { cls: 't' }, h('b', {}, shown(p)), sub && h('small', {}, sub)), end === undefined ? pill(id) : end); }
function whoLine(id) { const p = P(id), s = Core.spousesOf(S.ix, id); return [life(p), p.town, !S.ix.num[id] && s.length ? 'married to ' + s.map(x => P(x).name).join(', ') : ''].filter(Boolean).join(' · '); }
function field(label, el, hint) { const i = el.id || (el.id = 'f' + uid().slice(0, 6)); return h('div', { cls: 'field' }, h('label', { for: i }, label), el, hint && h('span', { cls: 'note', style: { fontWeight: 400 } }, hint)); }
function select(opts, val, on) { return h('select', { onchange: on && (e => on(e.target.value)) }, opts.map(o => h('option', { value: o[0], selected: o[0] === val }, o[1]))); }
function seg(opts, val, on) { const d = h('div', { cls: 'seg', role: 'group' }); d.value = val; opts.forEach(o => d.append(h('button', { type: 'button', 'aria-pressed': String(o[0] === val), onclick: e => { d.value = o[0]; d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on && on(o[0]); } }, o[1]))); return d; }
const visSelect = v => { const s = select([['F', tierName('F')], ['B', tierName('B')], ['O', tierName('O')]], v); s.setAttribute('aria-label', 'Who can see this'); return s; };
const lockTag = t => t && t !== 'F' ? h('span', { cls: 'lock' }, icon('lock'), tierName(t)) : null;
function tierOf(p, f) { return (p.vis || {})[f] || (['phone', 'email', 'address', 'blood', 'birth'].includes(f) || p.minor && (f === 'photo' || f === 'birthYear') ? 'B' : 'F'); }

function dateField(val) {
  const v = val || {}, kind = select([['', 'Not known'], ['exact', 'Exact date'], ['month', 'Month and year'], ['year', 'Year only'], ['about', 'About (year)']], v.q || '', () => paint());
  kind.classList.add('k'); const d = h('input', { inputmode: 'numeric', placeholder: 'Day', 'aria-label': 'Day', maxlength: 2, value: v.d || '' }), m = select([['', 'Month']].concat(Core.MON.map((x, i) => [String(i + 1), x])), v.m ? String(v.m) : ''), y = h('input', { inputmode: 'numeric', placeholder: 'Year', 'aria-label': 'Year', maxlength: 4, value: v.y || '' });
  m.setAttribute('aria-label', 'Month'); const el = h('div', { cls: 'date' }, kind, d, m, y);
  const paint = () => { d.hidden = kind.value !== 'exact'; m.hidden = !['exact', 'month'].includes(kind.value); y.hidden = !kind.value; }; paint();
  el.read = () => { if (!kind.value) return null; const r = Core.cleanDate({ q: kind.value, y: y.value, m: m.value, d: d.value }); if (!r) throw new ApiError({ msg: 'Please check the date, or choose “Not known”.' }); return r; }; return el;
}
const sameDate = (a, b) => JSON.stringify(Core.cleanDate(a)) === JSON.stringify(Core.cleanDate(b));

/* ---------- Home ---------- */
function drawHome(main) {
  const ev = Core.upcoming(S.ix, Core.today(Date.now(), -new Date().getTimezoneOffset()), 30), w = h('div', { cls: 'wrap' });
  if (S.data.pending.some(p => !p.mine)) w.append(h('button', { cls: 'warn', style: { border: 0, textAlign: 'start' }, onclick: approvals }, h('b', {}, `${S.data.pending.filter(p => !p.mine).length} change${S.data.pending.filter(p => !p.mine).length > 1 ? 's' : ''} waiting for your answer`)));
  if (isAdmin() && S.data.exportDue) w.append(h('div', { cls: 'warn' }, h('p', {}, 'It has been three months since you last downloaded a copy of everything. Keep one outside your Google account.'), btn('Download a copy', backupScreen)));
  w.append(h('h2', {}, 'Next 30 days'));
  if (!ev.length) w.append(h('p', { cls: 'note' }, 'No birthdays, anniversaries or remembrance days that you can see. They need an exact date.'));
  ev.forEach(e => {
    const names = e.ids.map(i => shown(P(i))).join(' and '), date = new Date(e.t.y, e.t.m - 1, e.t.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), when = e.t.in === 0 ? 'Today' : e.t.in === 1 ? 'Tomorrow' : `In ${e.t.in} days`;
    const what = e.kind === 'birthday' ? `Turns ${e.t.years}` : e.kind === 'anniversary' ? `${e.t.years} years married` : `${e.t.years} year${e.t.years === 1 ? '' : 's'} since passing`;
    const first = P(e.ids[0]), num = waNum(first.phone || (P(e.ids[1]) || {}).phone), msg = e.kind === 'birthday' ? `Happy birthday, ${first.name}! Wishing you good health and happiness.` : e.kind === 'anniversary' ? `Happy wedding anniversary, ${names}!` : `Remembering ${first.name} today, with love and prayers.`;
    w.append(h('article', { cls: 'box' }, h('button', { cls: 'item', style: { border: 0, padding: 0 }, onclick: () => openPerson(e.ids[0]) }, face(e.ids[0]), h('span', { cls: 't' }, h('b', {}, names), h('small', {}, `${{ birthday: 'Birthday', anniversary: 'Anniversary', remembrance: 'Remembrance' }[e.kind]} · ${date}`)), h('b', { style: { textAlign: 'end' } }, when)), h('div', { cls: 'btns', style: { alignItems: 'center', justifyContent: 'space-between' } }, h('span', {}, what), wa(e.kind === 'remembrance' ? 'Share on WhatsApp' : 'Greet on WhatsApp', e.kind === 'remembrance' ? '' : num, msg))));
  });
  const ph = S.data.photos.filter(p => p.kind !== 'doc').sort((a, b) => b.at - a.at).slice(0, 9); if (ph.length) w.append(h('h2', {}, 'Newest photos'), photoGrid(ph));
  main.append(h('div', { cls: 'scroll' }, w));
}

/* ---------- List and Timeline ---------- */
let query = '';
function matches(p, q) { q = q.toLowerCase().trim(); return !q || [p.name, p.native, p.nick, p.town, p.village, p.work, S.ix.num[p.id]].some(x => x && String(x).toLowerCase().includes(q)) || (q.length > 2 && Core.norm(p.name).includes(Core.norm(q))); }
function picker(onPick, except) {
  const list = h('div', { cls: 'list' }), inp = h('input', { type: 'search', placeholder: 'Search by name, town or number', 'aria-label': 'Search', autocomplete: 'off', oninput: () => paint() });
  const paint = () => { const l = people().filter(p => (!except || !except.includes(p.id)) && matches(p, inp.value)).sort(byNumber); list.replaceChildren(...l.slice(0, 80).map(p => row(p.id, whoLine(p.id), () => onPick(p.id))), l.length > 80 ? h('p', { cls: 'note' }, `${l.length - 80} more. Type to narrow the list.`) : l.length ? '' : h('p', { cls: 'note' }, 'Nobody found.')); };
  paint(); return h('div', { cls: 'sec' }, inp, list);
}
function drawList(main) {
  const list = h('div', { cls: 'list' }), count = h('p', { cls: 'note' }); let limit = 100;
  const inp = h('input', { type: 'search', id: 'search', placeholder: 'Search by name, town or number', 'aria-label': 'Search the family', value: query, autocomplete: 'off', oninput: e => { query = e.target.value; limit = 100; paint(); } });
  const paint = () => { const l = people().filter(p => matches(p, query)).sort(byNumber); count.textContent = l.length === 1 ? '1 person' : l.length + ' people'; list.replaceChildren(...l.slice(0, limit).map(p => row(p.id, whoLine(p.id))), l.length > limit ? btn('Show more', () => { limit += 200; paint(); }) : ''); };
  paint(); main.append(h('div', { cls: 'scroll' }, h('div', { cls: 'wrap' }, inp, count, list)));
}
function drawTime(main) {
  const w = h('div', { cls: 'wrap time', style: { gap: 0 } }), ev = Core.timeline(S.ix); let y;
  if (!ev.length) w.append(h('p', {}, 'Add birth, marriage or death dates and they will line up here.'));
  ev.forEach(e => { if (e.date.y !== y) { y = e.date.y; w.append(h('div', { cls: 'y' }, String(y))); } const n = e.ids.map(i => P(i).name).join(' and '); w.append(row(e.ids[0], (e.date.q === 'year' ? '' : cap(Core.dateText(e.date))) + (e.place ? (e.date.q === 'year' ? '' : ' · ') + e.place : ''), null, null)); w.lastChild.querySelector('b').textContent = n + (e.kind === 'birth' ? ' was born' : e.kind === 'death' ? ' passed away' : ' got married'); });
  main.append(h('div', { cls: 'scroll' }, w));
}

/* ---------- a person's full page ---------- */
function openPerson(id) {
  touchCheck();
  const it = screen('', draw, { live: true }); it.setTitle(P(id).name);
  function go(n) { if (n) { id = n; it.setTitle(P(id).name); it.draw(); it.body.scrollTop = 0; } }
  function draw(self) {
    const p = P(id); if (!p) { setTimeout(() => pop(self)); return h('p', {}, 'This page was removed.'); }
    const ix = S.ix, sibs = Core.siblingsOf(ix, id), k = sibs.indexOf(id), prev = sibs[k - 1], next = sibs[k + 1], ed = canEdit(id), w = h('div', { cls: 'wrap' });
    const hero = h('div', { cls: 'hero' + (p.deceased ? ' late' : ''), style: { '--c': color(id) || 'var(--brand)' } }, h('button', { style: { border: 0, background: 'none', padding: 0, borderRadius: '50%' }, 'aria-label': p.photo ? 'Open photo' : 'Photo', disabled: !p.photo && ed === 'no', onclick: () => p.photo ? viewPhotos([p.photo], 0, id) : addPhotos(id, true) }, face(id)),
      S.ix.num[id] && h('span', { cls: 'pill' }, 'Number ' + S.ix.num[id]), h('h2', {}, shown(p)), p.native && h('p', { dir: 'auto', style: { fontSize: '22px' } }, p.native), p.nick && h('p', {}, '“' + p.nick + '”'), life(p) && h('p', {}, cap(life(p))), h('p', {}, Core.sentence(ix, id)));
    w.append(hero);
    if (sibs.length > 1) w.append(h('div', { cls: 'btns fill' }, prev ? btn(P(prev).name, () => go(prev), 'small', 'back') : h('span'), next ? h('button', { cls: 'btn small', onclick: () => go(next) }, P(next).name, icon('next')) : h('span')));
    if (p.hidden) w.append(h('div', { cls: 'box' }, h('p', {}, isAdmin() ? 'This page is hidden from everyone except Admins.' : 'This page is hidden.')));
    w.append(h('div', { cls: 'btns fill' }, btn('Show in tree', () => { popAll(); setTab('tree'); Tree.focusOn(id); }, 'small', 'tree'), btn('Present', () => present(id), 'small', 'play'), ed !== 'no' && btn('Edit', () => editPerson(id), 'small', 'edit'), ed !== 'no' && isInner() && btn('Add relative', () => addRelative(id), 'small', 'plus')));
    const det = [['Birth', p.birth && cap(Core.dateText(p.birth)), 'birth'], ['Passed away', p.deceased && p.death && cap(Core.dateText(p.death)), 'death'], ['Birthplace', p.birthplace, 'birthplace'], ['Native village', p.village, 'village'], ['Town', p.town, 'town'], ['Education', p.education, 'education'], ['Work', p.work, 'work'], ['Phone', p.phone, 'phone'], ['Email', p.email, 'email'], ['Address', p.address, 'address'], ['Blood group', p.blood, 'blood']].filter(x => x[1]);
    if (det.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Key details'), h('dl', { cls: 'kv', style: { margin: 0 } }, det.map(d => h('div', {}, h('dt', {}, d[0]), h('dd', {}, d[2] === 'phone' ? h('a', { href: 'tel:' + d[1].replace(/[^\d+]/g, ''), style: { color: 'var(--link)' } }, d[1]) : d[2] === 'email' ? h('a', { href: 'mailto:' + d[1], style: { color: 'var(--link)' } }, d[1]) : d[1], d[2] === 'birth' && p.birth.part ? null : lockTag(tierOf(p, d[2]))))))));
    const fam = [], seen = {}; const push = (x, l) => { if (!seen[x]) { seen[x] = 1; fam.push([x, l]); } };
    const lb = x => { const r = rel(id, x); return r ? r.short + (r.local ? ' · ' + r.local : '') : ''; };
    Core.parentsOf(ix, id).forEach(x => push(x, lb(x))); Core.unitsOf(ix, id).forEach(u => { const s = Core.partner(u, id); if (s) push(s, lb(s) + (u.src.date ? ', married ' + Core.dateText(u.src.date) : '') + (u.src.place ? ' in ' + u.src.place : '')); }); Core.kidsOf(ix, id).forEach(x => push(x.id, lb(x.id) + (x.type === 'adopted' ? ' (adopted)' : ''))); sibs.forEach(x => x !== id && push(x, lb(x)));
    if (fam.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Family'), h('div', { cls: 'list' }, fam.map(f => row(f[0], f[1], () => go(f[0])))), Core.unitsOf(ix, id).filter(u => u.a && u.b && ed !== 'no' && isInner()).map(u => btn('Edit marriage with ' + P(Core.partner(u, id)).name, () => editMarriage(u.id), 'small'))));
    const ev = lifeEvents(id); if (ev.length) w.append(h('section', { cls: 'sec' }, h('h2', {}, 'Life by year'), h('div', { cls: 'kv' }, ev.map(e => h('div', { style: { gridTemplateColumns: '64px minmax(0,1fr)' } }, h('b', {}, String(e.y)), h('span', {}, e.t))))));
    const ph = S.data.photos.filter(x => x.people.includes(id) && x.kind !== 'doc').sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.at - b.at), dc = S.data.photos.filter(x => x.people.includes(id) && x.kind === 'doc'), st = S.data.stories.filter(x => x.people.includes(id));
    if (ph.length || ed !== 'no') w.append(h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Photos'), ed !== 'no' && btn('Add', () => addPhotos(id), 'small', 'camera')), ph.length ? photoGrid(ph, id) : null));
    if (st.length || ed !== 'no') w.append(h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Stories'), ed !== 'no' && btn('Write', () => editStory(id), 'small', 'edit')), st.map(s => h('article', { cls: 'box' }, h('h3', {}, s.title || 'Story'), h('p', { cls: 'story', dir: 'auto' }, s.text), h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } }, h('span', { cls: 'note', style: { flex: 1 } }, [s.year, 'by ' + (S.data.names[s.by] || 'Someone')].filter(Boolean).join(' · ')), lockTag(s.vis), (s.by === me().userId || canEdit(id) !== 'no' && isInner()) && btn('Edit', () => editStory(id, s), 'small'))))));
    if (dc.length || ed !== 'no') w.append(h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Documents'), ed !== 'no' && btn('Add', () => addPhotos(id, false, true), 'small', 'file')), dc.map(d => h('button', { cls: 'item', onclick: () => viewPhotos([d.id], 0, id) }, icon('file'), h('span', { cls: 't' }, h('b', {}, d.title || d.caption || 'Document')), lockTag(d.vis)))));
    let sx, sy; w.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
    w.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 80 && Math.abs(dx) > 2.5 * Math.abs(dy)) go(dx < 0 ? next : prev); });
    return w;
  }
}
function lifeEvents(id) {
  const p = P(id), ix = S.ix, ev = []; if (p.birth) ev.push({ y: p.birth.y, t: 'Born' + (p.birthplace ? ' in ' + p.birthplace : '') });
  Core.unitsOf(ix, id).forEach(u => { const s = Core.partner(u, id); if (s && u.src.date) ev.push({ y: u.src.date.y, t: 'Married ' + P(s).name }); u.kids.forEach(k => { const c = P(k.id); if (c.birth && k.type === 'birth') ev.push({ y: c.birth.y, t: `${c.name} was born` }); }); });
  S.data.stories.forEach(s => { if (s.year && s.people.includes(id)) ev.push({ y: s.year, t: 'Story: ' + (s.title || 'Untitled') }); }); if (p.deceased && p.death) ev.push({ y: p.death.y, t: 'Passed away' }); return ev.sort((a, b) => a.y - b.y);
}

/* ---------- photos ---------- */
function photoGrid(list, id) { return h('div', { cls: 'photos' }, list.map((x, i) => h('button', { 'aria-label': x.caption || 'Photo', onclick: () => viewPhotos(list.map(p => p.id), i, id) }, img(x.id, x.caption)))); }
function viewPhotos(ids, i, person) {
  const pic = h('div', { cls: 'pic' }), foot = h('footer'), el = h('section', { cls: 'screen viewer', role: 'dialog', 'aria-label': 'Photo' }, h('header', { style: { display: 'flex', justifyContent: 'space-between' } }, h('button', { cls: 'icon', 'aria-label': 'Close', onclick: () => pop(it) }, icon('close')), h('span', { style: { display: 'flex' } }, h('button', { cls: 'icon', 'aria-label': 'Previous photo', onclick: () => go(-1) }, icon('back')), h('button', { cls: 'icon', 'aria-label': 'Next photo', onclick: () => go(1) }, icon('next')))), pic, foot), it = pushEl(el, { live: true });
  const go = d => { i = (i + d + ids.length) % ids.length; paint(); }; let sx; pic.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); pic.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); });
  async function paint() {
    const id = ids[i], x = S.data.photos.find(p => p.id === id); if (!x) { setTimeout(() => pop(it)); return; } const mine = x.by === me().userId, may = mine || isInner() && x.people.some(p => canEdit(p) !== 'no');
    pic.replaceChildren(h('div', { cls: 'spin' })); foot.replaceChildren(...[x.title && h('h2', {}, x.title), x.caption && h('p', { dir: 'auto' }, x.caption), h('p', { style: { opacity: .85 } }, [x.year, x.people.filter(P).map(p => P(p).name).join(', '), 'added by ' + (S.data.names[x.by] || 'Someone'), tierName(x.vis)].filter(Boolean).join(' · ')), may && h('div', { cls: 'btns' }, btn('Edit', () => editPhoto(x), 'small'), x.kind !== 'doc' && person && canEdit(person) !== 'no' && P(person).photo !== id && doBtn('Use as main photo', () => save([{ t: 'people', id: person, base: P(person).v, set: { photo: id } }], 'Main photo'), 'small'), doBtn('Delete', async () => { if (await ask('Delete this?', 'It stays in the Bin for 30 days.', 'Delete', 'bad')) { await save([{ t: 'photos', id, base: x.v, del: true }], 'Delete photo', 'Moved to the Bin.'); } }, 'small'))].filter(Boolean));
    try { const u = await full(id); if (ids[i] !== id) return; if (!u) throw 0; pic.replaceChildren(x.mime === 'application/pdf' ? btn('Open the PDF', async () => { const b = await (await fetch(u)).blob(); download((x.title || 'document') + '.pdf', b); }, '', 'file') : h('img', { src: u, alt: x.caption || '' })); } catch (e) { if (ids[i] === id) pic.replaceChildren(h('p', {}, 'This photo needs an internet connection.')); }
  }
  it.draw = paint; paint();
}
function peopleTags(sel) { const box = h('div', { cls: 'btns' }); const paint = () => box.replaceChildren(...sel.filter(P).map(id => h('button', { type: 'button', cls: 'btn small', 'aria-label': 'Remove ' + P(id).name, onclick: () => { if (sel.length > 1) { sel.splice(sel.indexOf(id), 1); paint(); } else toast('Keep at least one person.'); } }, P(id).name, icon('close'))), btn('Add person', () => { const s = sheet('Who else is in it?', picker(id => { sel.push(id); paint(); pop(s); }, sel)); }, 'small', 'plus')); paint(); return box; }
function editPhoto(x) {
  const sel = x.people.slice(), t = h('input', { value: x.title || '', maxlength: 120 }), c = h('textarea', { value: x.caption || '', dir: 'auto', maxlength: 500, style: { minHeight: '80px' } }), y = h('input', { inputmode: 'numeric', maxlength: 4, value: x.year || '' }), v = visSelect(x.vis);
  const s = sheet(x.kind === 'doc' ? 'Edit document' : 'Edit photo', [x.kind === 'doc' && field('Title', t), field('Caption', c), h('div', { cls: 'two' }, field('Year', y), field('Who can see', v)), h('div', { cls: 'field' }, h('span', {}, 'People in it'), peopleTags(sel)), doBtn('Save', async () => { const set = { caption: c.value, year: y.value, people: sel }; if (x.kind === 'doc') set.title = t.value; if (v.value !== x.vis) set.vis = v.value; await save([{ t: 'photos', id: x.id, base: x.v, set }], 'Edit photo'); pop(s); }, 'main')]);
}
async function shrink(file) {
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new ApiError({ msg: `“${file.name}” is not a photo this phone can open.` }); }
  const make = (w, hh, sx, sy, sw, sh, q) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.imageSmoothingQuality = 'high'; g.drawImage(b, sx, sy, sw, sh, 0, 0, w, hh); return c.toDataURL('image/jpeg', q).split(',')[1]; };
  const k = Math.min(1, 1600 / Math.max(b.width, b.height)), w = Math.max(1, Math.round(b.width * k)), hh = Math.max(1, Math.round(b.height * k)), s = Math.min(b.width, b.height);
  const o = { full: make(w, hh, 0, 0, b.width, b.height, .84), thumb: make(240, 240, (b.width - s) / 2, Math.max(0, (b.height - s) * .35), s, s, .8), w, h: hh }; b.close && b.close(); return o; /* drawing again leaves out location and camera data */
}
function addPhotos(id, profile, doc) {
  const inp = h('input', { type: 'file', accept: doc ? 'image/*,application/pdf' : 'image/*', multiple: !profile, hidden: true }), sel = [id], prev = h('div', { cls: 'photos' }), t = h('input', { maxlength: 120 }), c = h('textarea', { dir: 'auto', maxlength: 500, style: { minHeight: '80px' } }), y = h('input', { inputmode: 'numeric', maxlength: 4 }), p = P(id), v = visSelect(doc ? 'B' : tierOf(p, 'photo')); let files = [];
  const main = h('input', { type: 'checkbox', checked: !!profile || !p.photo && !doc }), go = doBtn('Add', async () => {
    if (!files.length) return inp.click(); let n = 0;
    for (const f of files) {
      let o; if (doc && f.type === 'application/pdf') { if (f.size > 8e6) throw new ApiError({ msg: 'This PDF is larger than 8 MB.' }); o = { full: (await new Promise(r => { const q = new FileReader(); q.onload = () => r(q.result); q.readAsDataURL(f); })).split(',')[1] }; } else o = await shrink(f);
      Object.assign(o, { id: uid(), at: Date.now() + n, kind: doc ? 'doc' : 'photo', set: { caption: c.value, year: y.value, people: sel, vis: v.value } }); if (doc) o.set.title = t.value || f.name.replace(/\.\w+$/, ''); if (!doc && n === 0 && main.checked) o.profileOf = id; await DB.qput(o); n++;
    }
    pop(s); toast(n === 1 ? 'Adding it now.' : `Adding ${n} photos now.`); runQueue();
  }, 'main'); go.textContent = 'Choose from phone';
  inp.addEventListener('change', () => { files = [...inp.files].slice(0, 40); prev.replaceChildren(...files.slice(0, 12).map(f => h('button', { type: 'button', onclick: () => inp.click() }, f.type === 'application/pdf' ? f.name : h('img', { src: URL.createObjectURL(f), alt: '' })))); go.textContent = files.length ? (doc ? 'Add' : files.length === 1 ? 'Add this photo' : `Add ${files.length} photos`) : 'Choose from phone'; });
  const s = sheet(doc ? 'Add documents' : profile ? 'Main photo' : 'Add photos', [prev, inp, !profile && [doc && field('Title', t), field('Caption', c), h('div', { cls: 'two' }, field('Year', y), field('Who can see', v)), h('div', { cls: 'field' }, h('span', {}, 'People in it'), peopleTags(sel)), !doc && h('label', { cls: 'check' }, main, 'Use the first one as the main photo')], doc && h('p', { cls: 'note' }, 'Please don’t add Aadhaar, PAN, passport or bank papers.'), go]);
}
let running = false;
async function runQueue() {
  if (running || !S.token) return; running = true;
  try {
    let done = 0, l; while ((l = (await DB.queue()).filter(x => !x.bad).sort((a, b) => a.at - b.at)).length) {
      S.up = { done, total: done + l.length }; drawStrip(); const o = l[0];
      try { const r = await api('photo.put', o); if (r.asked) toast('Photo sent for approval.'); await DB.qdel(o.id); done++; }
      catch (e) { if (['offline', 'busy', 'server', 'signin'].includes(e.code)) throw e; toast('A photo could not be added: ' + e.message); await DB.qdel(o.id); }
    }
    S.up = null; drawStrip(); if (done) { await refresh(); toast(done === 1 ? 'Photo added.' : done + ' photos added.'); }
  } catch (e) { const n = (await DB.queue()).length; S.up = S.token && n ? { wait: n } : null; if (S.data) drawStrip(); } finally { running = false; }
}

/* ---------- stories ---------- */
function editStory(id, s) {
  const t = h('input', { value: s ? s.title || '' : '', maxlength: 120, dir: 'auto' }), x = h('textarea', { value: s ? s.text || '' : '', dir: 'auto', maxlength: 15000, style: { minHeight: '40vh' } }), y = h('input', { inputmode: 'numeric', maxlength: 4, value: s && s.year || '' }), v = visSelect(s ? s.vis : 'F'), sel = s ? s.people.slice() : [id];
  const before = x.value + t.value, it = screen(s ? 'Edit story' : 'New story', () => h('div', { cls: 'wrap' }, field('Title', t), field('Story', x), h('div', { cls: 'two' }, field('Year (if known)', y), field('Who can see', v)), h('div', { cls: 'field' }, h('span', {}, 'People in it'), peopleTags(sel)),
    doBtn('Save', async () => { if (!x.value.trim()) throw new ApiError({ msg: 'Please write something first.' }); const set = { title: t.value, text: x.value, year: y.value, people: sel }; if (!s || v.value !== s.vis) set.vis = v.value; await saveMerge([s ? { t: 'stories', id: s.id, base: s.v, set } : { t: 'stories', id: uid(), create: true, set }], 'Story', s); pop(it); }, 'main'),
    s && doBtn('Delete story', async () => { if (await ask('Delete this story?', 'It stays in the Bin for 30 days.', 'Delete', 'bad')) { await save([{ t: 'stories', id: s.id, base: s.v, del: true }], 'Delete story', 'Moved to the Bin.'); pop(it); } }, 'bad')), { leave: leaveCheck(() => before !== x.value + t.value, () => it) });
}
function leaveCheck(changed, get) { return () => { if (!changed()) return true; ask('Leave without saving?', 'What you typed will be lost.', 'Leave', 'bad').then(y => { if (y) pop(get()); }); return false; }; }

/* ---------- saving with a clash: show both and ask ---------- */
const FIELD = { name: 'Name', native: 'Name in own script', nick: 'Nickname', gender: 'Gender', deceased: 'Late', birth: 'Birth', death: 'Passed away', birthplace: 'Birthplace', village: 'Native village', town: 'Town', education: 'Education', work: 'Work', phone: 'Phone', email: 'Email', address: 'Address', blood: 'Blood group', photo: 'Main photo', caption: 'Caption', title: 'Title', text: 'Story', year: 'Year', people: 'People', vis: 'Who can see', children: 'Children in order', a: 'Partner 1', b: 'Partner 2', date: 'Date', place: 'Place', status: 'Status', hidden: 'Hidden page', deleted: 'Deleted', mainUnit: 'Main row', appName: 'App name', lang: 'Family language', words: 'Relationship words', innerLabel: 'Group name', country: 'Country code', seq: 'Order' };
function nameOf(id) { const p = id && P(id); return p ? p.name : id ? 'Someone' : 'Nobody'; }
function say(k, v) {
  if (v == null || v === '') return 'Empty'; if (v === '(private)') return 'Private';
  if (k === 'birth' || k === 'death' || k === 'date') return cap(Core.dateText(v)); if (k === 'gender') return { m: 'Man', f: 'Woman' }[v] || 'Other'; if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (k === 'children') return v.map(c => nameOf(c.id)).join(', ') || 'Empty'; if (k === 'people') return v.map(nameOf).join(', '); if (k === 'a' || k === 'b') return nameOf(v); if (k === 'photo') return 'A photo'; if (k === 'deleted') return 'Yes';
  if (k === 'vis') return typeof v === 'string' ? tierName(v) : 'Changed'; if (typeof v === 'object' || k === 'mainUnit' || k === 'seq') return 'Changed'; return String(v).slice(0, 400);
}
async function saveMerge(ops, note, old) {
  try { return await save(ops, note); } catch (e) {
    if (e.code !== 'conflict' || !e.more) throw e; await refresh(); const mine = ops[0], th = e.more.theirs.find(x => x.id === mine.id); if (!th || !th.rec || ops.length > 1 && !e.more.theirs.some(x => x.t !== 'units')) throw new ApiError({ msg: 'Someone changed this at the same time. Please look again and repeat your change.' });
    const diff = Object.keys(mine.set).filter(k => k !== 'vis' && JSON.stringify(mine.set[k] || null) !== JSON.stringify(th.rec[k] || null)), pick = {};
    return new Promise((ok, no) => {
      let settled = false; const clash = diff.filter(k => old && JSON.stringify(old[k] || null) !== JSON.stringify(th.rec[k] || null)); clash.forEach(k => pick[k] = 'mine');
      const s = sheet('Someone else changed this too', [h('p', {}, clash.length ? 'Choose which one to keep for each line. Nothing has been lost.' : 'You changed different things, so both can be kept.'), clash.map(k => h('div', { cls: 'box' }, h('b', {}, FIELD[k] || k), seg([['mine', 'Yours: ' + say(k, mine.set[k])], ['theirs', 'Theirs: ' + say(k, th.rec[k])]], 'mine', v => pick[k] = v))),
      doBtn('Save', async () => { const set = Object.assign({}, mine.set); clash.forEach(k => { if (pick[k] === 'theirs') delete set[k]; }); const next = ops.map(o => { const x = e.more.theirs.find(y => y.id === o.id); return x && x.rec ? Object.assign({}, o, { base: x.rec.v }, o === mine ? { set } : {}) : o; }); try { const r = await save(next, note); settled = true; pop(s); ok(r); } catch (z) { if (z.code === 'conflict') { settled = true; pop(s); no(new ApiError({ msg: 'It changed again just now. Please repeat your change.' })); } else throw z; } }, 'main')], { gone: () => settled || no(new ApiError({ msg: 'Not saved yet. Your changes are still on the form.' })) });
    });
  }
}

/* ---------- editing a person ---------- */
function confirmWarnings(list) { return list.length ? ask('Please check', list.join(' '), 'Save anyway') : Promise.resolve(true); }
function editPerson(id) {
  const p = P(id), self = id === me().personId, inp = (f, at) => h('input', Object.assign({ value: p[f] || '', dir: 'auto', autocomplete: 'off' }, at)), F = { name: inp('name', { maxlength: 80 }), native: inp('native', { maxlength: 80 }), nick: inp('nick', { maxlength: 60 }), birthplace: inp('birthplace'), village: inp('village'), town: inp('town'), education: inp('education'), work: inp('work'), phone: inp('phone', { type: 'tel', dir: 'ltr' }), email: inp('email', { type: 'email', dir: 'ltr' }), address: h('textarea', { value: p.address || '', dir: 'auto', style: { minHeight: '80px' } }), blood: select([''].concat(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).map(x => [x, x || 'Not known']), p.blood || '') };
  const gen = seg([['m', 'Man'], ['f', 'Woman'], ['o', 'Other']], p.gender), late = h('input', { type: 'checkbox', checked: p.deceased, onchange: () => dBox.hidden = !late.checked }), birth = dateField(p.birth), death = dateField(p.death), V = {}, dBox = h('div', { cls: 'field', hidden: !p.deceased }, h('span', {}, 'Date passed away'), death), hid = isAdmin() && h('input', { type: 'checkbox', checked: p.hidden });
  const wv = (label, f, el) => { V[f] = visSelect(tierOf(p, f)); return h('div', { cls: 'field' }, h('label', { for: el.id || (el.id = 'e-' + f) }, label), h('div', { cls: 'withvis' }, el, V[f])); };
  V.birth = visSelect(tierOf(p, 'birth')); V.birthYear = visSelect(tierOf(p, 'birthYear')); V.photo = visSelect(tierOf(p, 'photo')); let touched = false;
  const it = screen('Edit ' + p.name, () => { const w = h('div', { cls: 'wrap', oninput: () => touched = true, onclick: e => { if (e.target.closest('.seg')) touched = true; } },
    field('Name', F.name), field('Name in own script (Hindi, Urdu, Telugu…)', F.native), wv('Nickname', 'nick', F.nick), h('div', { cls: 'field' }, h('span', {}, 'Gender'), gen), h('label', { cls: 'check' }, late, 'This person has passed away'), dBox,
    h('div', { cls: 'box' }, h('b', {}, 'Birth date'), p.birth && p.birth.part && h('p', { cls: 'note' }, 'You can see only the year. Leave this as it is to keep the full date.'), birth, h('div', { cls: 'two' }, field('Full date is for', V.birth), field('Year is for', V.birthYear))), field('Main photo is for', V.photo),
    h('p', { cls: 'note' }, 'Everything below is optional. The box on the right says who can see each detail.'), wv('Birthplace', 'birthplace', F.birthplace), wv('Native village', 'village', F.village), wv('Current town', 'town', F.town), wv('Education', 'education', F.education), wv('Work', 'work', F.work), wv('Phone', 'phone', F.phone), wv('Email', 'email', F.email), wv('Address', 'address', F.address), wv('Blood group', 'blood', F.blood),
    h('div', { cls: 'box' }, h('p', {}, 'Please don’t write Aadhaar, PAN, passport, bank or card numbers anywhere in this app.')), hid && h('label', { cls: 'check' }, hid, 'Hide this page because the person asked'),
    h('div', { cls: 'btns fill' }, doBtn('Save', submit, 'main')), isInner() && !self && doBtn('Delete this person', async () => { if (await ask('Delete ' + p.name + '?', 'Their page goes to the Bin for 30 days. Their children stay in the tree.', 'Delete', 'bad')) { await save([{ t: 'people', id, base: p.v, del: true }], 'Delete ' + p.name, p.name + ' is in the Bin.'); popAll(); } }, 'bad')); return w; }, { leave: leaveCheck(() => touched, () => it) });
  async function submit() {
    const set = {}, vis = {}; for (const f in F) if (F[f].value.trim() !== (p[f] || '')) set[f] = F[f].value; if (!F.name.value.trim()) throw new ApiError({ msg: 'Please enter a name.' });
    if (gen.value !== p.gender) set.gender = gen.value; if (late.checked !== p.deceased) set.deceased = late.checked; const b = birth.read(), d = late.checked ? death.read() : p.death || null; if (!sameDate(b, p.birth)) set.birth = b; if (!sameDate(d, p.death)) set.death = d; if (hid && hid.checked !== !!p.hidden) set.hidden = hid.checked;
    for (const f in V) if (V[f].value !== tierOf(p, f)) vis[f] = V[f].value; if (Object.keys(vis).length) set.vis = vis; if (!Object.keys(set).length) { touched = false; pop(it); return; }
    const np = Object.assign({}, p, set, { vis: p.vis }), warn = 'birth' in set || 'death' in set ? Core.warnings(S.ix, np, null, Core.today(Date.now())) : []; if ('name' in set) Core.duplicates(S.ix, np).slice(0, 2).forEach(q => warn.push(`There is already someone called ${q.name}.`)); if (!await confirmWarnings(warn)) return;
    await saveMerge([{ t: 'people', id, base: p.v, set }], 'Edit ' + p.name, p); touched = false; pop(it);
  }
}
function editMarriage(uid_) {
  const u = S.data.units.find(x => x.id === uid_), d = dateField(u.date), pl = h('input', { value: u.place || '', maxlength: 120, dir: 'auto' }), st = seg([['married', 'Married'], ['divorced', 'Separated']], u.status);
  const s = sheet(nameOf(u.a) + ' and ' + nameOf(u.b), [h('div', { cls: 'field' }, h('span', {}, 'Married on'), d), field('Place', pl), st, u.children.length > 1 && btn('Change order of children', () => { pop(s); orderScreen(u.id); }), doBtn('Save', async () => { await saveMerge([{ t: 'units', id: u.id, base: u.v, set: { date: d.read(), place: pl.value, status: st.value } }], 'Marriage', u); pop(s); }, 'main')]);
}

/* ---------- adding relatives ---------- */
function unitRec(id) { return S.data.units.find(u => u.id === id); }
function addRelative(id) {
  const p = P(id), hm = Core.home(S.ix, id), has = { m: hm && [hm.a, hm.b].some(x => x && P(x).gender === 'm'), f: hm && [hm.a, hm.b].some(x => x && P(x).gender === 'f') }, full = hm && hm.a && hm.b;
  const o = [!has.m && !full && ['father', 'Father'], !has.f && !full && ['mother', 'Mother'], ['brother', 'Brother'], ['sister', 'Sister'], p.gender !== 'm' && ['husband', 'Husband'], p.gender !== 'f' && ['wife', 'Wife'], ['son', 'Son'], ['daughter', 'Daughter']].filter(Boolean);
  const s = sheet('Add to ' + p.name, [h('div', { cls: 'two' }, o.map(x => btn(x[1], () => { pop(s); relativeForm(id, x[0], x[1]); }))), Core.unitsOf(S.ix, id).filter(u => u.kids.length > 1).map(u => btn('Change order of children', () => { pop(s); orderScreen(u.id); })), hm && hm.kids.length > 1 && btn('Change order of ' + Core.rowWord(S.ix, hm.kids.map(k => k.id)), () => { pop(s); orderScreen(hm.id); })]);
}
function relativeForm(id, kind, label, preset) {
  const p = P(id), ix = S.ix, gender = { father: 'm', brother: 'm', husband: 'm', son: 'm' }[kind] || 'f', child = kind === 'son' || kind === 'daughter', sib = kind === 'brother' || kind === 'sister', spouse = kind === 'husband' || kind === 'wife', parent = kind === 'father' || kind === 'mother', hm = Core.home(ix, id);
  let link = null; const name = h('input', { maxlength: 80, dir: 'auto', autocomplete: 'off' }), birth = dateField(null), late = h('input', { type: 'checkbox' }), town = h('input', { maxlength: 120, dir: 'auto' }), fresh = h('div', { cls: 'sec' }, field('Name', name), h('div', { cls: 'field' }, h('span', {}, 'Birth date'), birth), field('Town (optional)', town), h('label', { cls: 'check' }, late, 'This person has passed away')), chosen = h('div', { hidden: true });
  const how = seg([['new', 'New person'], ['link', 'Already in the tree']], 'new', v => { fresh.hidden = v === 'link'; chosen.hidden = v !== 'link'; if (v === 'link' && !link) pick(); }), pick = () => { const s = sheet('Choose the ' + label.toLowerCase(), picker(x => { link = x; chosen.replaceChildren(row(x, 'Tap to change', pick)); pop(s); }, [id])); };
  chosen.append(btn('Choose person', pick));
  const kids = sib && hm ? hm.kids.map(k => k.id) : [], before = select([['first', 'Nobody, this is the eldest']].concat(kids.map((k, i) => [k, (i + 1) + '. ' + P(k).name])), kids[kids.length - 1] || id);
  if (sib && !hm) before.append(h('option', { value: id, selected: true }, P(id).name));
  const us = Core.unitsOf(ix, id), other = child && us.length ? select(us.map(u => [u.id, Core.partner(u, id) ? 'With ' + P(Core.partner(u, id)).name : 'Other parent not added']).concat([['new', 'Another partner, not added yet']]), us[us.length - 1].id) : null, type = select([['birth', 'By birth'], ['adopted', 'Adopted'], ['step', 'Step-child']], 'birth');
  const open = spouse && us.find(u => !Core.partner(u, id) && u.kids.length), fill = open && h('input', { type: 'checkbox', checked: true }), mdate = dateField(null);
  const it = screen(label + ' of ' + p.name, () => h('div', { cls: 'wrap' }, how, fresh, chosen, sib && field('Who comes just before?', before), other && field('Parents', other), child && field('Child', type), fill && h('label', { cls: 'check' }, fill, 'Also parent of ' + open.kids.map(k => P(k.id).name).join(', ')), spouse && h('div', { cls: 'field' }, h('span', {}, 'Married on (optional)'), mdate), doBtn('Add ' + label.toLowerCase(), submit, 'main')), { leave: leaveCheck(() => !!name.value.trim(), () => it) });
  if (matchMedia('(pointer:fine)').matches) name.focus();
  async function submit() {
    const ops = []; let nid, b = null, np;
    if (how.value === 'link') { if (!link) return pick(); nid = link; } else {
      if (!name.value.trim()) throw new ApiError({ msg: 'Please enter a name.' }); b = birth.read(); nid = uid(); np = { id: nid, name: name.value.trim(), gender, birth: b, deceased: late.checked, town: town.value.trim() };
      const ps = child ? [id, Core.partner(ix.u[other && other.value] || {}, id)].filter(Boolean) : sib && hm ? [hm.a, hm.b].filter(Boolean) : [], warn = Core.warnings(ix, np, ps, Core.today(Date.now())); Core.duplicates(ix, np).slice(0, 2).forEach(q => warn.push(`There is already someone called ${q.name}${whoLine(q.id) ? ' (' + whoLine(q.id) + ')' : ''}. Is this the same person? If so, choose “Already in the tree”.`));
      if (parent && b && p.birth && Core.range(p.birth)[1] < Core.range(b)[0] + 120000) warn.push(np.name + ' would have been less than 12 years old when ' + p.name + ' was born.');
      if (!await confirmWarnings(warn)) return; ops.push({ t: 'people', id: nid, create: true, set: { name: np.name, gender, birth: b, deceased: np.deceased, town: np.town } });
    }
    const men = (a, c) => P(a) && P(a).gender === 'f' ? [c, a] : [a, c], birthUnit = nid && ix.birth[nid];
    if (parent) { if (hm) { const r = unitRec(hm.id), slot = hm.a ? 'b' : hm.b || gender === 'm' ? 'a' : 'b'; ops.push({ t: 'units', id: r.id, base: r.v, set: { [slot]: nid } }); } else ops.push({ t: 'units', id: uid(), create: true, set: { [gender === 'm' ? 'a' : 'b']: nid, children: [{ id, type: 'birth' }] } }); }
    if (sib) { if (birthUnit) throw new ApiError({ msg: 'This person already has parents in the tree. Add ' + p.name + ' there instead.' }); if (hm) { const r = unitRec(hm.id), l = r.children.slice(), i = before.value === 'first' ? 0 : l.findIndex(c => c.id === before.value) + 1; l.splice(i, 0, { id: nid, type: 'birth' }); ops.push({ t: 'units', id: r.id, base: r.v, set: { children: l } }); } else { const n = { id: nid, type: 'birth' }, m = { id, type: 'birth' }; ops.push({ t: 'units', id: uid(), create: true, set: { children: before.value === 'first' ? [n, m] : [m, n] } }); } }
    if (spouse) { const md = mdate.read(); if (Core.spousesOf(ix, id).includes(nid)) throw new ApiError({ msg: 'They are already married in the tree.' }); if (open && fill.checked) { const r = unitRec(open.id), set = { [r.a ? 'b' : 'a']: nid }; if (md) set.date = md; ops.push({ t: 'units', id: r.id, base: r.v, set }); } else { const [a, c] = men(id, nid); ops.push({ t: 'units', id: uid(), create: true, set: { a, b: c, date: md } }); } }
    if (child) { const c = { id: nid, type: type.value }; if (birthUnit && type.value !== 'step') throw new ApiError({ msg: 'This person already has parents in the tree. Choose Step-child, or pick someone else.' }); if (other && other.value !== 'new') { const r = unitRec(other.value); if (r.children.some(x => x.id === nid)) throw new ApiError({ msg: 'This child is already there.' }); ops.push({ t: 'units', id: r.id, base: r.v, set: { children: r.children.concat([c]) } }); } else ops.push({ t: 'units', id: uid(), create: true, set: { [p.gender === 'f' ? 'b' : 'a']: id, children: [c] } }); }
    await save(ops, label + ' of ' + p.name, (np ? np.name : P(nid).name) + ' added.'); name.value = ''; pop(it);
    if (P(nid) && S.tab === 'tree' && !stack.length && !S.focus) Tree.focusOn(nid);
  }
}
function addParents() { const u = S.ix.u[S.root] || S.ix.main; if (!u || !u.kids.length) return; if (canEdit(u.kids[0].id) === 'no') return toast('Ask an Admin to add the parents.'); addRelative(u.kids[0].id); }

/* ---------- order of brothers and sisters ---------- */
function dragList(items, paintRow) { /* items is changed in place */
  const box = h('div', {}); const move = (i, j) => { if (j < 0 || j >= items.length) return; const [x] = items.splice(i, 1); items.splice(j, 0, x); paint(); };
  function paint() {
    box.replaceChildren(...items.map((x, i) => {
      const g = h('button', { type: 'button', cls: 'icon grip', 'aria-label': 'Drag to move', tabindex: -1 }, icon('grip')), r = h('div', { cls: 'drag' }, g, h('span', { cls: 'pill' }, String(i + 1)), h('span', { cls: 't' }, paintRow(x, i, paint)), h('button', { type: 'button', cls: 'icon', 'aria-label': 'Move up', disabled: !i, onclick: () => move(i, i - 1) }, icon('up')), h('button', { type: 'button', cls: 'icon', 'aria-label': 'Move down', disabled: i === items.length - 1, onclick: () => move(i, i + 1) }, icon('down')));
      g.addEventListener('pointerdown', e => { e.preventDefault(); g.setPointerCapture(e.pointerId); const y0 = e.clientY, H = r.offsetHeight; r.classList.add('on'); let to = i; const mv = ev => { const d = ev.clientY - y0; r.style.transform = `translateY(${d}px)`; to = Math.max(0, Math.min(items.length - 1, i + Math.round(d / H))); [...box.children].forEach((c, j) => { if (c !== r) c.style.transform = j > i && j <= to ? `translateY(${-H}px)` : j < i && j >= to ? `translateY(${H}px)` : ''; }); }, up = () => { g.removeEventListener('pointermove', mv); move(i, to); if (to === i) paint(); }; g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up, { once: true }); g.addEventListener('pointercancel', () => { g.removeEventListener('pointermove', mv); paint(); }, { once: true }); });
      return r;
    }));
  }
  paint(); box.paint = paint; return box;
}
function orderScreen(unitId) {
  const u = unitRec(unitId), items = u.children.slice(), was = JSON.stringify(items), can = canEditUnit(u); const it = screen('Change the order', () => h('div', { cls: 'wrap' }, h('p', {}, 'Eldest at the top. Drag, or use the arrows. All the numbers follow by themselves.'), dragList(items, x => [P(x.id).name, P(x.id).birth && h('small', { cls: 'note', style: { display: 'block' } }, life(P(x.id)))]),
    doBtn(can === 'ask' ? 'Ask to save this order' : 'Save order', async () => { if (JSON.stringify(items) !== was) await save([{ t: 'units', id: u.id, base: u.v, set: { children: items } }], 'Change the order'); pop(it); }, 'main'),
    isAdmin() && S.ix.main && u.id !== S.ix.main.id && doBtn('Start the numbers from this row', async () => { if (await ask('Start from here?', 'This row becomes 1, 2, 3 and so on. Everyone below is numbered from them.', 'Start here')) { await save([{ t: 'settings', id: 'main', set: { mainUnit: u.id } }], 'Main row'); popAll(); Tree.whole(); } })), { leave: leaveCheck(() => JSON.stringify(items) !== was, () => it) });
}
function canEditUnit(u) { if (isAdmin()) return 'yes'; return isInner() && (myBranch()[u.a] || myBranch()[u.b]) ? 'yes' : 'ask'; }
function orderChoice(u, pr) { const s = sheet('Which is right?', [h('p', {}, `${P(pr.first).name}: ${life(P(pr.first))}. ${P(pr.second).name}: ${life(P(pr.second))}. The order puts ${P(pr.first).name} first.`), doBtn('Use the birth dates', async () => { const r = unitRec(u.id), l = Core.sortByDates(S.ix, S.ix.u[u.id]); await save([{ t: 'units', id: r.id, base: r.v, set: { children: l.map(k => ({ id: k.id, type: k.type })) } }], 'Order by birth dates'); pop(s); }, 'main'), btn('Keep my order', () => { S.keepOrder = u.id + pr.first + pr.second; DB.set('keepOrder', S.keepOrder); pop(s); refreshViews(); })]); }

/* the quick way to enter a whole row at once */
function addRow(first) {
  const main = S.ix.main, meP = P(me().personId), t = h('textarea', { style: { minHeight: '220px' }, dir: 'auto', placeholder: 'One name on each line, eldest first' }), items = [], box = h('div', { cls: 'sec' }), solo = first && meP && !Core.home(S.ix, meP.id) && !main;
  const it = screen('Add brothers and sisters', () => h('div', { cls: 'wrap' }, h('p', {}, solo ? 'Type every brother and sister on their own line, eldest first, including yourself. Any number is fine.' : 'Type one name on each line, eldest first. Any number is fine.'), t, btn('Next: check the order', () => {
    const names = t.value.split('\n').map(x => x.trim()).filter(Boolean); if (!names.length) return toast('Please type at least one name.'); items.length = 0; names.forEach(n => items.push({ name: n.slice(0, 80), g: 'm', me: solo && Core.norm(n) === Core.norm(meP.name) }));
    const l = dragList(items, (x, i, paint) => h('span', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px', padding: '6px 0' } }, h('span', { style: { flex: '1 1 100%' } }, x.name, x.me && h('small', { cls: 'note', style: { display: 'block' } }, 'This is you')), solo && !x.me && h('button', { type: 'button', cls: 'btn small', onclick: () => { items.forEach(y => y.me = y === x); paint(); } }, 'Me'), h('button', { type: 'button', cls: 'btn small', 'aria-label': 'Change between brother and sister', onclick: () => { x.g = x.g === 'm' ? 'f' : 'm'; paint(); } }, x.g === 'm' ? 'Brother' : 'Sister')));
    box.replaceChildren(h('p', {}, 'Drag to change the order. Tap Brother or Sister to switch.'), l, doBtn(`Save ${items.length} ${items.length === 1 ? 'person' : 'people'}`, submit, 'main')); box.scrollIntoView({ behavior: 'smooth' });
  }, 'main'), box), { leave: leaveCheck(() => !!t.value.trim(), () => it) });
  async function submit() {
    if (solo && !items.some(x => x.me) && !await ask('You are not in the row', 'Is that right? If one of these is you, go back and tap “Me” beside the name.', 'Yes, that’s right')) return;
    const known = items.map(x => Core.duplicates(S.ix, { id: x.me ? meP.id : '', name: x.name })[0]).filter(Boolean); if (!await confirmWarnings(known.map(q => `There is already someone called ${q.name}.`))) return;
    const ops = [], kids = []; items.forEach(x => { if (x.me) { kids.push({ id: meP.id, type: 'birth' }); if (x.g !== meP.gender) ops.push({ t: 'people', id: meP.id, base: meP.v, set: { gender: x.g } }); return; } const id = uid(); kids.push({ id, type: 'birth' }); ops.push({ t: 'people', id, create: true, set: { name: x.name, gender: x.g } }); });
    if (main) { const r = unitRec(main.id); ops.push({ t: 'units', id: r.id, base: r.v, set: { children: r.children.concat(kids) } }); } else { const u = uid(); ops.push({ t: 'units', id: u, create: true, set: { children: kids } }, { t: 'settings', id: 'main', set: { mainUnit: u } }); }
    await save(ops, 'Add brothers and sisters'); t.value = ''; pop(it);
  }
}

/* ---------- how are we related ---------- */
function relatedScreen(a, b) {
  const it = screen('How are we related?', draw, { live: true });
  function choose(which) { const s = sheet(which === 'a' ? 'Choose the first person' : 'Choose the second person', picker(x => { if (which === 'a') a = x; else b = x; pop(s); it.draw(); })); }
  function draw() {
    const slot = (id, w) => h('button', { cls: 'path', style: { border: '2px solid var(--line)', borderRadius: '14px', background: 'none', padding: '12px 6px', minHeight: '120px' }, onclick: () => choose(w) }, id && P(id) ? h('span', { cls: 'step' + (P(id).deceased ? ' late' : '') }, face(id, 29), h('b', {}, shown(P(id))), h('small', { cls: 'note' }, 'Change')) : h('span', { cls: 'step' }, icon('plus'), 'Choose person'));
    const w = h('div', { cls: 'wrap' }, h('div', { cls: 'two' }, slot(a, 'a'), slot(b, 'b'))); if (!a || !b || !P(a) || !P(b)) return w; if (a === b) { w.append(h('p', {}, 'Please choose two different people.')); return w; }
    const r1 = rel(a, b), r2 = rel(b, a), ln = lang(); if (!r1) { w.append(h('p', {}, 'They are not linked in the tree yet.')); return w; }
    const ans = (x, y, r) => h('div', { cls: 'box ans' }, h('span', {}, `${P(y).name} is ${P(x).name}’s`), h('strong', {}, r.full), r.gloss && !r.full.toLowerCase().endsWith(r.gloss) && h('span', {}, '(' + r.gloss + ')'), r.local && h('strong', { style: { color: 'var(--link)' } }, `${ln}: ${r.local}`));
    w.append(ans(a, b, r1), ans(b, a, r2)); const extra = Core.alsoBlood(S.ix, a, b, ln, S.data.settings.words, r1); if (extra && extra.key !== r1.key) w.append(h('div', { cls: 'box ans' }, h('span', {}, 'They are also related by birth'), h('strong', {}, extra.full), extra.local && h('span', {}, `${ln}: ${extra.local}`)));
    const st = id => h('button', { cls: 'step' + (P(id).deceased ? ' late' : ''), onclick: () => openPerson(id) }, face(id), h('b', {}, shown(P(id)))); w.append(h('h2', {}, 'The path between them'), h('div', { cls: 'path' }, st(a), r1.steps.map(s => [h('div', { cls: 'arrow' }, Core.relation(S.ix, s.from, s.to, '', {}, [s]).full.toLowerCase()), st(s.to)]))); return w;
  }
}

/* ---------- present on a big screen ---------- */
function present(id) {
  const p = P(id), sl = [], f = () => h('div', { cls: p.deceased ? 'late' : '' }, face(id)); sl.push(() => [f(), h('h2', {}, shown(p)), p.native && h('p', { dir: 'auto' }, p.native), life(p) && h('p', {}, cap(life(p)))]); sl.push(() => [h('p', { style: { fontSize: '1.35em' } }, Core.sentence(S.ix, id)), h('p', {}, [p.town, p.work, p.education].filter(Boolean).join(' · '))]);
  const ev = lifeEvents(id); for (let i = 0; i < ev.length; i += 6) sl.push(() => [h('h2', {}, 'Life by year'), ev.slice(i, i + 6).map(e => h('p', {}, h('b', {}, e.y + '  '), e.t))]);
  S.data.photos.filter(x => x.people.includes(id) && x.kind !== 'doc').forEach(x => sl.push(() => { const im = h('img', { cls: 'full', alt: x.caption || '' }); full(x.id).then(u => u && (im.src = u)).catch(() => { }); return [im, h('p', {}, [x.caption, x.year].filter(Boolean).join(', '))]; }));
  S.data.stories.filter(x => x.people.includes(id)).forEach(s => (s.text.match(/[\s\S]{1,420}(?=\s|$)|[\s\S]{1,420}/g) || []).forEach((t, i) => sl.push(() => [i ? null : h('h2', {}, s.title || 'Story'), h('p', { dir: 'auto' }, t.trim())])));
  let i = 0, timer; const body = h('div', { cls: 'slide' }), n = h('span', { style: { alignSelf: 'center', fontSize: '18px', whiteSpace: 'nowrap' } }), go = d => { i = Math.max(0, Math.min(sl.length - 1, i + d)); body.replaceChildren(); add(body, [sl[i]()]); n.textContent = `${i + 1} of ${sl.length}`; if (timer && i === sl.length - 1) stop(); }, stop = () => { clearInterval(timer); timer = null; pl.replaceChildren(icon('play'), 'Play'); }, pl = h('button', { cls: 'btn', onclick: () => { if (timer) stop(); else { if (i === sl.length - 1) { i = -1; go(1); } timer = setInterval(() => go(1), 7000); pl.replaceChildren('Stop'); } } }, icon('play'), 'Play');
  const key = e => { if (e.key === 'ArrowRight' || e.key === ' ') go(1); if (e.key === 'ArrowLeft') go(-1); }, el = h('section', { cls: 'screen show', role: 'dialog', 'aria-label': 'Slideshow' }, body, h('footer', {}, h('button', { cls: 'btn', 'aria-label': 'Back', onclick: () => go(-1) }, icon('back')), n, h('button', { cls: 'btn', 'aria-label': 'Next', onclick: () => go(1) }, icon('next')), pl, h('button', { cls: 'btn', 'aria-label': 'Close', onclick: () => pop(it) }, icon('close')))), it = pushEl(el, { gone: () => { clearInterval(timer); removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } });
  body.addEventListener('click', () => go(1)); addEventListener('keydown', key); try { const q = el.requestFullscreen && el.requestFullscreen(); q && q.catch(() => { }); } catch (e) { } go(0);
}

/* ---------- More ---------- */
function drawMore(main) {
  const n = S.data.pending.length, item = (t, s, fn, badge) => h('button', { cls: 'item', onclick: fn }, h('span', { cls: 't' }, h('b', {}, t), s && h('small', {}, s)), badge ? h('span', { cls: 'pill', style: { '--c': 'var(--gold)', '--cn': '#2a1218' } }, String(badge)) : null, icon('next')), mine = P(me().personId);
  main.append(h('div', { cls: 'scroll' }, h('div', { cls: 'wrap' }, mine && row(mine.id, roleName(me().role) + '. Tap to open your page'), h('div', { cls: 'list' },
    isInner() && item('Waiting for approval', n ? '' : 'Nothing is waiting', approvals, n), item('How are we related?', 'Pick any two people', () => relatedScreen(me().personId)), isAdmin() && item('Add brothers and sisters', 'Type a whole row of names at once', () => addRow()), isAdmin() && item('People who can sign in', 'Invite, new PIN, remove', usersScreen), isAdmin() && item('History', 'Every change, and earlier versions', () => historyScreen()), isAdmin() && item('Bin', 'Deleted in the last 30 days', binScreen), isAdmin() && item('Backup and download', '', backupScreen), isAdmin() && item('Settings', 'App name, relationship words', settingsScreen), item('Language', lang() ? 'English and ' + lang() : 'English', languageScreen), item('Privacy', 'Who can see what', privacyScreen), Install.can() && item('Install the app', 'Put it on your home screen', Install.screen), item('How to use this app', '', helpScreen), item('Change my PIN', '', pinScreen)),
    doBtn('Sign out', async () => { const q = (await DB.queue()).length; if (await ask('Sign out?', 'The saved copy of the tree is removed from this phone.' + (q ? ` ${q} photo${q > 1 ? 's are' : ' is'} not uploaded yet and will be lost.` : ''), 'Sign out')) { try { await api('signout', {}, true); } catch (e) { } await forget(); start(); } }))));
}
function approvals() {
  screen('Waiting for approval', it => { const l = S.data.pending; return h('div', { cls: 'wrap' }, l.length ? l.map(p => h('article', { cls: 'box' }, h('b', {}, p.mine ? 'You asked' : p.who + ' asked'), h('small', { cls: 'note' }, new Date(p.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })), p.ops.map(o => describeOp(o)), h('div', { cls: 'btns fill' }, p.mine ? doBtn('Take back', async () => { await api('decide', { id: p.id, yes: false }); await refresh(); }) : [doBtn('No', async () => { await api('decide', { id: p.id, yes: false }); await refresh(); toast('Declined.'); }), doBtn('Approve', async () => { try { await api('decide', { id: p.id, yes: true }); } catch (e) { if (e.code !== 'stale') throw e; if (!await ask('This page changed since', e.message, 'Approve anyway')) return; await api('decide', { id: p.id, yes: true, force: true }); } await refresh(); toast('Approved.'); }, 'main')]))) : h('p', {}, 'Nothing is waiting.')); }, { live: true });
}
function describeOp(o) {
  const s = o.set || {}, cur = o.t === 'people' ? P(o.id) : null, rec = o.t === 'units' ? unitRec(o.id) : null, title = o.t === 'people' ? (o.create ? 'New person: ' + s.name : (o.del ? 'Delete ' : 'Change ') + (cur ? cur.name : 'someone')) : o.t === 'photos' ? (o.create ? 'New photo of ' : 'Photo of ') + (s.people || []).map(nameOf).join(', ') : o.t === 'stories' ? 'Story: ' + (s.title || '') : 'Family links';
  const list = Object.keys(s).filter(k => !(o.create && (s[k] == null || s[k] === '' || s[k] === false)) && !(o.create && k === 'name') && !(o.t === 'photos' && k === 'people'));
  return h('div', {}, h('p', {}, title), list.map(k => h('p', { cls: 'note' }, `${FIELD[k] || k}: ${cur || rec ? say(k, (cur || rec)[k]) + ' → ' : ''}${say(k, s[k])}`)));
}
function showInvite(r) {
  const base = S.appUrl || location.href.split('#')[0], link = base + '#i=' + r.code, text = `Hello ${r.name}, this is your private link to our family tree. Open it, choose a 6-digit PIN and tap Accept. Then tap Install to keep the app on your phone. The link works once, within 48 hours, so please don’t forward it.\n${link}`;
  const s = sheet('Invite for ' + r.name, [h('p', {}, 'Send this one-time link. It works for 48 hours.'), CFG.demo ? h('p', { cls: 'note' }, 'In this preview the link can’t be sent. Try it here instead.') : wa('Send on WhatsApp', r.mobile, text), CFG.demo ? btn('Open this invite here', () => { popAll(); acceptScreen(r.code); }, 'main') : doBtn('Copy the message', async () => { await navigator.clipboard.writeText(text); toast('Copied.'); })]);
}
function usersScreen() {
  screen('People who can sign in', () => {
    const act = S.data.users.filter(u => u.active), inv = S.data.invites; return h('div', { cls: 'wrap' }, btn('Invite someone', () => { const s = sheet('Who do you want to invite?', picker(id => { pop(s); inviteForm(id); }, act.map(u => u.personId).concat(people().filter(p => p.deceased).map(p => p.id)))); }, 'main', 'plus'),
      act.map(u => { const nm = P(u.personId) ? P(u.personId).name : 'Not linked to a page'; return h('article', { cls: 'box' }, h('b', {}, nm), h('span', { cls: 'note' }, `${roleName(u.role)} · +${u.mobile} · ${u.noPin ? 'waiting for a new PIN' : u.phones ? u.phones + (u.phones === 1 ? ' phone' : ' phones') + ' signed in' : 'not signed in now'}`), btn('Manage', () => { const s = sheet(nm, [field('Role', select(['admin', 'inner', 'viewer'].map(r => [r, roleName(r)]), u.role, async v => { try { await api('setRole', { userId: u.id, role: v }); await refresh(); toast('Role changed.'); } catch (e) { toast(e.message); } pop(s); })), doBtn('New PIN link', async () => { const r = await api('resetPin', { userId: u.id }); pop(s); await refresh(); showInvite(r); }), doBtn('Sign out all their phones', async () => { await api('signoutPhones', { userId: u.id }); pop(s); toast('Done.'); await refresh(); }), doBtn('Remove access', async () => { if (await ask('Remove ' + nm + '?', 'They can no longer open the app. Their page stays in the tree.', 'Remove', 'bad')) { await api('removeUser', { userId: u.id }); pop(s); await refresh(); toast('Removed.'); } }, 'bad')]); }, 'small')); }),
      inv.length ? h('h2', {}, 'Invited, not joined yet') : null, inv.filter(i => P(i.personId)).map(i => h('div', { cls: 'box' }, h('b', {}, P(i.personId).name), h('span', { cls: 'note' }, 'Link works until ' + new Date(i.exp).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })), doBtn('Cancel invite', async () => { await api('cancelInvite', { personId: i.personId }); await refresh(); }, 'small'))));
  }, { live: true });
}
function inviteForm(id) {
  const m = h('input', { type: 'tel', value: P(id).phone || '', autocomplete: 'off' }), r = select([['viewer', roleName('viewer')], ['inner', roleName('inner')], ['admin', 'Admin']], (S.ix.main && S.ix.main.kids.some(k => k.id === id)) ? 'inner' : 'viewer'), info = h('p', { cls: 'note' }), T = { viewer: 'Sees items marked Family. Can change only their own page.', inner: `Also sees “${tierName('B')}”. Can change their own branch and ask for other changes.`, admin: 'Can see and change everything, invite and remove people.' }, up = () => info.textContent = T[r.value]; r.addEventListener('change', up); up();
  const s = sheet('Invite ' + P(id).name, [field('Mobile number', m, 'Add the country code if it is not an Indian number.'), field('What can they do?', r), info, doBtn('Make the invite', async () => { const x = await api('invite', { personId: id, mobile: m.value, role: r.value }); pop(s); await refresh(); showInvite(x); }, 'main')]);
}
function historyScreen(rid) {
  const it = screen(rid ? 'Earlier versions' : 'History', () => list ? h('div', { cls: 'wrap' }, list.length ? list.map(c => h('article', { cls: 'box' }, h('b', {}, `${c.label}: ${{ create: 'added', edit: 'changed', delete: 'deleted', restore: 'brought back', restored: 'done' }[c.act]}`), h('small', { cls: 'note' }, `${c.who}${c.viaWho ? ', approved by ' + c.viaWho : ''} · ${new Date(c.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`), c.act === 'edit' && Object.keys(c.after).map(k => h('p', { cls: 'note', style: { overflowWrap: 'anywhere' } }, `${FIELD[k] || k}: ${say(k, c.before[k])} → ${say(k, c.after[k])}`)), c.batch && doBtn(c.act === 'create' ? 'Take it out again' : c.act === 'delete' ? 'Bring back' : 'Go back to before this', async () => { if (!await ask('Go back?', 'This puts back how it was before this change. The step itself is also kept in the history.', 'Go back')) return; await api('revert', { id: c.id }); await refresh(); await load(); toast('Done.'); }, 'small'))) : h('p', {}, 'No changes yet.')) : h('div', { cls: 'spin' })); let list = null;
  const load = async () => { try { list = (await api('history', { rid })).list; } catch (e) { toast(e.message); list = []; } it.draw(); }; load();
}
function binScreen() { screen('Bin', () => h('div', { cls: 'wrap' }, h('p', { cls: 'note' }, 'Things here are removed for good 30 days after they were deleted.'), S.data.bin.length ? S.data.bin.map(b => h('div', { cls: 'item' }, h('span', { cls: 't' }, h('b', {}, b.name), h('small', {}, `${Math.max(0, 30 - Math.floor((Date.now() - b.at) / 864e5))} days left`)), doBtn('Bring back', async () => { await api('restore', { t: b.t, id: b.id }); await refresh(); toast(b.name + ' is back.'); }, 'small'))) : h('p', {}, 'The Bin is empty.')), { live: true }); }

/* a plain, uncompressed zip: enough for photos, and needs no outside code */
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc(a) { let c = -1; for (let i = 0; i < a.length; i++) c = CRC[(c ^ a[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function zip(files) { const parts = [], dir = []; let off = 0; files.forEach(f => { const n = new TextEncoder().encode(f.name), c = crc(f.data), head = (sig, extra) => { const b = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const w2 = v => { b.setUint16(o, v, true); o += 2; }, w4 = v => { b.setUint32(o, v, true); o += 4; }; w4(sig); if (extra) w2(20); w2(20); w2(0x800); w2(0); w2(0); w2(0x21); w4(c); w4(f.data.length); w4(f.data.length); w2(n.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(0); w4(off); } return new Uint8Array(b.buffer); }; dir.push(head(0x02014b50, true), n); parts.push(head(0x04034b50), n, f.data); off += 30 + n.length + f.data.length; }); const ds = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ds, true); e.setUint32(16, off, true); return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' }); }
async function unzip(blob) { const a = new Uint8Array(await blob.arrayBuffer()), v = new DataView(a.buffer), out = {}; let o = 0; while (o + 30 < a.length && v.getUint32(o, true) === 0x04034b50) { if (v.getUint16(o + 8, true)) throw new ApiError({ msg: 'Please use the file exactly as it was downloaded.' }); const len = v.getUint32(o + 18, true), n = v.getUint16(o + 26, true), x = v.getUint16(o + 28, true), s = o + 30 + n + x; out[new TextDecoder().decode(a.subarray(o + 30, o + 30 + n))] = a.subarray(s, s + len); o = s + len; } return out; }
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
function backupScreen() {
  let list = null; const st = h('p', { role: 'status', cls: 'note' }), stamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, enc = new TextEncoder();
  async function restoreData(d, files) {
    const n = (d.people || []).length; if (!await ask('Replace everything?', `This backup has ${n} people. It replaces the family data in the app now. A copy of what is there now is saved first.`, 'Replace', 'bad')) return; st.textContent = 'Restoring…'; const r = await api('import', { data: d }); let k = 0;
    for (const id of r.need) { const x = d.photos.find(p => p.id === id), g = p => Object.keys(files).find(f => f.startsWith(p + id + '.')), f = g('photos/'), t = g('small/'); if (f) await api('photo.file', { id, full: b64(files[f]), thumb: t ? b64(files[t]) : null, w: x.w, h: x.h }); st.textContent = `Photos: ${++k} of ${r.need.length}`; }
    st.textContent = 'Restored.'; await refresh(true); toast('The backup is restored.');
  }
  const file = h('input', { type: 'file', accept: '.zip,.json,application/zip,application/json', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { let files = {}, d; if (/\.json$/i.test(f.name)) d = JSON.parse(await f.text()); else { files = await unzip(f); if (!files['family.json']) throw new ApiError({ msg: 'This is not a backup from this app.' }); d = JSON.parse(new TextDecoder().decode(files['family.json'])); } await restoreData(d, files); } catch (x) { st.textContent = ''; toast(x instanceof ApiError ? x.message : 'This file could not be read.'); } } });
  const it = screen('Backup and download', () => h('div', { cls: 'wrap' }, h('div', { cls: 'box' }, h('h2', {}, 'Download everything'), h('p', {}, 'One zip file with all family details, photos and a GEDCOM file that other family tree apps can read. Details others marked Only me are left out.'), doBtn('Download everything', async () => {
    st.textContent = 'Collecting…'; const d = (await api('export')).data, files = [{ name: 'family.json', data: enc.encode(JSON.stringify(d)) }, { name: 'family-tree.ged', data: enc.encode(Core.gedcom(Core.index({ people: d.people, units: d.units, settings: d.settings[0] }), S.data.settings.appName)) }], ids = d.photos.map(p => p.id), ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' }; let missed = 0;
    for (let i = 0; i < ids.length; i += 2) { const part = ids.slice(i, i + 2); const [f, t] = [(await api('photo.get', { ids: part, size: 'full' })).files, (await api('photo.get', { ids: part })).files]; for (const id of part) { if (!f[id]) { missed++; continue; } const by = x => Uint8Array.from(atob(x.d), c => c.charCodeAt(0)); files.push({ name: 'photos/' + id + ext[f[id].m], data: by(f[id]) }); if (t[id]) files.push({ name: 'small/' + id + ext[t[id].m], data: by(t[id]) }); } st.textContent = `Photos: ${Math.min(i + 2, ids.length)} of ${ids.length}`; }
    if (await download('family-tree-' + stamp() + '.zip', zip(files))) { await api('exported'); await refresh(); st.textContent = missed ? `Saved, but ${missed} photos could not be read. Please try again later.` : 'Saved to your downloads.'; } else st.textContent = '';
  }, 'main'), doBtn('Only the GEDCOM file', async () => { await download('family-tree-' + stamp() + '.ged', new Blob([Core.gedcom(S.ix, S.data.settings.appName)], { type: 'text/plain' })); }), st),
    h('div', { cls: 'box' }, h('h2', {}, 'Backups in Google Drive'), h('p', {}, 'A full backup is made every week when someone uses the app. The last twelve are kept.'), doBtn('Back up now', async () => { await api('backup.now'); await load(); toast('Backup made.'); }), list ? list.map(b => { const m = /^backup-(\d+-\d+-\d+)-(.+)-\d+\.json$/.exec(b.name) || [0, b.name, '']; return h('div', { cls: 'item' }, h('span', { cls: 't' }, h('b', {}, m[1]), h('small', {}, { weekly: 'Weekly', manual: 'Made by hand', 'before-restore': 'Before a restore' }[m[2]] || '')), doBtn('Restore', async () => { if (await ask('Go back to ' + m[1] + '?', 'Everything in the app is replaced with this backup. A copy of what is there now is saved first.', 'Restore', 'bad')) { await api('backup.restore', { id: b.id }); await refresh(true); await load(); toast('Restored.'); } }, 'small')); }) : h('div', { cls: 'spin' })),
    h('div', { cls: 'box' }, h('h2', {}, 'Restore from a downloaded file'), file, btn('Choose the zip file', () => file.click()))));
  const load = async () => { try { list = (await api('backup.list')).list; } catch (e) { list = []; toast(e.message); } it.draw(); }; load();
}
function settingsScreen() {
  const s = S.data.settings, n = h('input', { value: s.appName, maxlength: 60 }), g = h('input', { value: s.innerLabel, maxlength: 40, placeholder: innerLabel() }), c = h('input', { value: s.country, inputmode: 'numeric', maxlength: 4 });
  const it = screen('Settings', () => h('div', { cls: 'wrap' }, field('App name', n), field('Name for the inner group', g, `Used in “${innerLabel()} only”. Leave empty to choose it from the main row.`), field('Country code for mobile numbers', c), doBtn('Save', async () => { await save([{ t: 'settings', id: 'main', set: { appName: n.value, innerLabel: g.value, country: c.value } }], 'Settings'); pop(it); }, 'main'), btn('Change relationship words', () => { const z = sheet('Which language?', Core.LANGS.map(x => btn(x, () => { pop(z); wordsScreen(x); }))); }), h('p', { cls: 'note' }, 'To choose which brothers and sisters are numbered 1, 2, 3, open Add on one of them, then “Change order”.')));
}
function languageScreen() {
  const it = screen('Language', () => { const c = seg([['', 'English']].concat(Core.LANGS.map(x => [x, 'English and ' + x])), lang()); c.style.flexDirection = 'column'; return h('div', { cls: 'wrap' }, h('p', {}, 'Choose the words you want to see for relatives, such as Tau, Taya or Peddananna. The choice is only for you.'), c, doBtn('Save', async () => { await api('language', { lang: c.value }); await refresh(); toast('Saved.'); pop(it); }, 'main'), h('p', { cls: 'note' }, 'Buttons and menus stay in English. Names can be typed in any script.')); });
}
function wordsScreen(lang) {
  const li = Core.LANGS.indexOf(lang), words = Object.assign({}, S.data.settings.words), NAMES = { F: 'father', M: 'mother', S: 'son', D: 'daughter', H: 'husband', W: 'wife', Be: 'elder brother', By: 'younger brother', B: 'brother', Ze: 'elder sister', Zy: 'younger sister', Z: 'sister' }, I = {};
  const it = screen(lang + ' words', () => h('div', { cls: 'wrap' }, h('p', {}, 'Change any word to the one your family uses. Clear a box to go back to the usual word.'), h('div', { cls: 'list' }, Object.keys(Core.WORDS).map(k => { I[k] = h('input', { value: words[lang + '|' + k] || '', placeholder: Core.WORDS[k][li] || 'No single word', maxlength: 60 }); return h('div', { style: { padding: '8px 0' } }, field(cap(k.split(' ').map(x => NAMES[x]).join('’s ')), I[k])); })), h('div', { style: { position: 'sticky', bottom: '-40px', background: 'var(--bg)', padding: '10px 0' } }, doBtn('Save words', async () => { for (const k in I) { const v = I[k].value.trim(); if (v) words[lang + '|' + k] = v; else delete words[lang + '|' + k]; } await save([{ t: 'settings', id: 'main', set: { words } }], 'Words'); pop(it); }, 'main'))));
}
function privacyScreen() {
  const b = tierName('B'); screen('Privacy', () => h('div', { cls: 'wrap' }, h('p', {}, 'Every detail, photo, story and document is marked for one of three groups.'), h('div', { cls: 'box' }, h('h3', {}, 'Family'), h('p', {}, 'Everyone who can sign in. Names, numbers, links between relatives, main photo, birth year, town and work start here.')), h('div', { cls: 'box' }, h('h3', {}, b), h('p', {}, 'Phone, address, full birth date, email, blood group and documents start here. So do the photo and birth date of anyone under 18.')), h('div', { cls: 'box' }, h('h3', {}, 'Only me'), h('p', {}, 'Only the person who added it.')),
    h('h2', {}, 'What Only me cannot do'), h('p', {}, 'The data is kept in one Google account. The owner of that account can open the raw sheet and folder at any time. So Only me hides a detail from the family, not from that account.'), h('h2', {}, 'Your rights'), h('p', {}, 'Any adult can hide their own photo from family viewers: open your page, tap Edit and change “Main photo is for”. An Admin can hide or remove your page if you ask.'), h('p', {}, 'Signing out, or being removed, clears the saved copy from the phone. There are no ads or trackers.'), h('p', {}, 'Please never add Aadhaar, PAN, passport, bank or card numbers.')));
}
function helpScreen() { const T = [['See how someone fits in', 'Tap a person in the tree. The tree turns to their side, and every lit card says what that person is to them.'], ['Open a branch', 'Tap the small number with an arrow under a name. It shows how many children there are.'], ['Move around', 'Drag to move and pinch to zoom. Zoom in for years, town and spouse. Tap Fit to see everyone.'], ['Numbers', '3 is the third in the main row. 3.2 is that person’s second child, and 3.2.1 is that child’s first child.'], ['Add someone', 'Tap a person, then Add. Choose Father, Wife, Son and so on.'], ['Add photos', 'Open a person’s full page and tap Add beside Photos. If the internet drops, the upload carries on later.'], ['Add the app to your phone', 'Tap Install in the notice at the top, or More and then Install the app. On an iPhone, open the page in Safari, tap Share and then “Add to Home Screen”.'], ['Forgot your PIN', 'Ask an Admin to send a new PIN link.']]; screen('How to use this app', () => h('div', { cls: 'wrap' }, T.map(t => h('section', {}, h('h3', {}, t[0]), h('p', {}, t[1]))))); }
const pinInput = (id, label) => { const i = h('input', { id, type: 'password', inputmode: 'numeric', maxlength: 6, cls: 'pin', autocomplete: id === 'pin' ? 'current-password' : 'new-password', oninput: () => i.value = i.value.replace(/\D/g, '') }); return field(label, i); };
function pinScreen() { const a = pinInput('pin', 'Old PIN'), b = pinInput('pin1', 'New PIN, 6 numbers'), c = pinInput('pin2', 'New PIN again'), v = x => x.querySelector('input').value; const it = screen('Change my PIN', () => h('div', { cls: 'wrap' }, a, b, c, doBtn('Change PIN', async () => { if (v(b) !== v(c)) throw new ApiError({ msg: 'The two new PINs are not the same.' }); await api('changePin', { old: v(a), pin: v(b) }); pop(it); toast('PIN changed. Your other phones are signed out.'); }, 'main'))); }
