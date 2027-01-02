/* One person at a time: what they may do (the role), how much of our family they see, and what is shared with them by name.
   The script decides everything again by itself; this file only asks and shows. */

/* ---------- roles ---------- */
const ROLES = ['inner', 'relative', 'viewer', 'guest', 'admin'];
const ROLE = {
  inner: ['people', () => `Adds to their own branch, and also sees what is for “${tierName('B')}”`],
  relative: ['home', () => `Adds and looks after their own family. Does not see what is for “${tierName('B')}”`],
  viewer: ['eye', () => 'Looks, and changes only their own page'],
  guest: ['ring', () => 'Sees their own relatives, and little of our family'],
  admin: ['shield', () => 'Sees and changes everything, invites and removes people']
};
/* not of our family by blood: a husband, a wife, and their relatives */
const joinedIn = id => { const m = S.ix.main; return !!m && !Core.bloodSet(S.ix, [...m.kids.map(k => k.id), m.a, m.b].filter(Boolean))[id]; };
/* how much of our family somebody sees: [value, name, what it means]. null when there is nothing to choose */
function seesOf(role, id) {
  if (role === 'guest') return [['', 'Same as all in-laws', 'Now: ' + (SEES.find(x => x[0] === S.data.settings.guestSees) || SEES[3])[1].toLowerCase()]].concat(SEES.map(x => [x[0], x[1], '']));
  if (role !== 'relative' || !P(id) || !joinedIn(id)) return null; const l = Core.spousesOf(S.ix, id).filter(x => P(x) && !P(x).noName), of = (l.length ? P(l[0]).name + '’s' : 'Their husband’s or wife’s') + ' parents, brothers and sisters';
  return [['', 'The whole family', 'Everything marked Family'], ['all', 'Only the closest, with details', of], ['names', 'Only the names of the closest', of], ['men', 'Only the men’s names', of + '. Women are shown without a name'], ['none', 'Only what is shared with them', 'Nobody else of our family']];
}
const seesNow = (role, id, v) => { const l = seesOf(role, id); return l && (l.find(x => x[0] === (v || '')) || l[0]); };
/* what is chosen when nobody has chosen yet. The wives and husbands of the main row see the family as before; everyone else who married in starts with little */
function startRole(id) {
  const ix = S.ix, m = ix.main, up = {}, q = m ? [m.a, m.b] : []; if (m && m.kids.some(k => k.id === id)) return 'inner'; while (q.length) { const x = q.pop(); if (!x || up[x]) continue; up[x] = 1; q.push(...Core.parentsOf(ix, x)); }
  return !up[id] && (Core.spousesOf(ix, id).length || Core.kidsOf(ix, id).length) ? 'relative' : 'viewer';
}
function startSees(id) { const m = S.ix.main; return !joinedIn(id) || Core.spousesOf(S.ix, id).some(x => x === m.a || x === m.b || m.kids.some(k => k.id === x)) ? '' : 'names'; }
function pickSees(role, id, now) {
  return new Promise(done => { let out = null; const s = sheet(`What does ${P(id).name} see of our family?`, [h('div', { cls: 'picks', role: 'radiogroup' }, seesOf(role, id).map(x => h('button', { type: 'button', cls: 'pick', role: 'radio', 'aria-checked': String(x[0] === (now || '')), onclick: () => { out = x[0]; buzz(6); pop(s); } }, h('i', {}, icon({ '': 'people', all: 'homes', names: 'list', men: 'person', count: 'list', none: 'lock' }[x[0]])), h('span', {}, h('b', {}, x[1]), x[2] && h('small', {}, x[2])), icon('check')))),
    h('p', { cls: 'note' }, 'Always open to them: their husband or wife, their children, their own relatives, and what is shared with them by name.')], { gone: () => done(out) }); });
}
/* the choice of a role and, where it matters, of how much is seen. el.value is { role, sees } */
function roleChoice(id, role, sees, skip) {
  const el = h('div', { cls: 'sec' }), kept = { [role]: sees || '' }; el.value = { role, sees: sees || '' };
  const paint = () => {
    const r = el.value.role, now = seesNow(r, id, el.value.sees);
    /* right under the chosen role: how much of our family they see */
    const more = now && h('button', { type: 'button', cls: 'pick sub', 'data-sees': '', onclick: async () => { const v = await pickSees(r, id, el.value.sees); if (v == null) return; kept[r] = v; el.value = { role: r, sees: v }; paint(); } }, h('i', {}, icon('eye')), h('span', {}, h('small', {}, 'Sees of our family:'), h('b', {}, now[1]), r === 'guest' && now[2] && h('small', {}, now[2])), icon('next'));
    el.replaceChildren(h('div', { cls: 'picks', role: 'radiogroup', 'aria-label': 'What may they do?' }, ROLES.filter(k => k !== skip && (k !== 'guest' || S.data.settings.guestSees)).map(k => [h('button', { type: 'button', cls: 'pick', role: 'radio', 'data-role': k, 'aria-checked': String(k === r), onclick: () => { el.value = { role: k, sees: kept[k] != null ? kept[k] : k === 'relative' ? startSees(id) : '' }; buzz(6); paint(); } }, h('i', {}, icon(ROLE[k][0])), h('span', {}, h('b', {}, roleName(k)), h('small', {}, ROLE[k][1]())), icon('check')), k === r && more])));
  };
  paint(); return el;
}
function roleSheet(u) {
  const id = u.personId, c = roleChoice(id, u.role, u.sees), s = sheet(`What may ${P(id) ? P(id).name : 'this person'} do?`, [c, h('div', { cls: 'foot' }, doBtn('Save', async () => { const r = await api('setRole', Object.assign({ userId: u.id, fresh: true }, c.value)); pop(s); await take(r); toast('Saved. Their phone shows it within a few seconds.'); }, 'main'))]);
}
/* the app exactly as someone else has it */
async function lookLike(as, name, s) { try { const d = await api('load', { as }); if (s) pop(s); popAll(); round++; S.keep = { data: S.data }; S.as = { as, name }; S.focus = null; S.root = null; S.open = new Set(); Views.reset(); setData(d); S.tab = 'home'; shell(); } catch (e) { S.as = null; toast(e.message); } }

/* ---------- sharing with one person ---------- */
/* what this reader could open to somebody. Papers with their own lock, and scans kept as documents, are not offered here */
const Giving = { photos: () => S.data.photos.filter(x => x.kind !== 'doc' && mayTouch(x)).sort((a, b) => b.at - a.at), stories: () => S.data.stories.filter(mayTouch).sort((a, b) => b.at - a.at), people: id => sorted().filter(p => p.id !== id && !p.part && !p.hidden && (isRel() ? p.id === me().personId || careOf(p.id) > 1 : canEdit(p.id) !== 'no') && filled(p).length) };
const canShareWith = p => !!p && !S.as && !!me().personId && p.id !== me().personId && !p.deceased && !p.noName;
const fieldList = l => { const n = l.map(f => DETAIL[f].toLowerCase()); return n.length > 3 ? n.slice(0, 3).join(', ') + ` and ${n.length - 3} more` : n.join(', '); };
function shareWith(id) {
  if (S.as) return toast('You are only looking.'); if (!canShareWith(P(id))) return toast('Nothing can be shared with this person.');
  const n = P(id).name, named = x => (x.to || []).includes(id), namedF = (p, f) => (((p.lists || {})[f] || {}).to || []).includes(id); let seen = null, wrong = '', rev;
  const it = screen('Share with ' + n, draw, { live: true });
  /* what they see already. Asked again whenever something changed */
  async function look() { rev = S.data && S.data.rev; try { seen = await api('seen.by', { id }); wrong = ''; } catch (e) { wrong = e.code === 'offline' ? 'Please connect to the internet to share something.' : e.message; } if (it.el.isConnected && S.data) stack.filter(x => x.gives || x === it).forEach(x => x.draw()); }
  async function give(calls, msg) {
    const got = []; let r; for (let i = 0; i < calls.length; i++) { try { r = await api('share.with', Object.assign({ id, fresh: i === calls.length - 1 }, calls[i])); } catch (e) { if (i) await refresh().catch(() => { }); throw e; } if (r.batch) got.push(r.batch); }
    rev = null; await take(r); if (S.data) { saved(r, msg, got, look); await look(); }
  }
  function draw(self) {
    const p = P(id); if (!p) { setTimeout(() => pop(self)); return h('p', {}, 'This page was removed.'); } if (rev !== S.data.rev) look();
    const u = isAdmin() && (S.data.users || []).find(x => x.active && x.personId === id), inv = isAdmin() && !u && (S.data.invites || []).find(x => x.personId === id), who = u || inv, sees = who && seesNow(who.role, id, who.sees);
    const pics = Giving.photos(), tales = Giving.stories(), ppl = Giving.people(id), know = !!seen && seen.known, count = (l, k) => !l.length ? 'Nothing here yet' : !seen ? wrong ? '' : 'Checking…' : know ? `Sees ${l.filter(x => seen[k].includes(x.id)).length} of ${l.length}` : `${l.filter(named).length} of ${l.length} shared`;
    const open = pics.filter(named), told = tales.filter(named), facts = ppl.map(q => ({ id: q.id, f: filled(q).filter(f => namedF(q, f)) })).filter(x => x.f.length), any = open.length + told.length + facts.length, go = (ic, t, s, fn) => h('button', { type: 'button', cls: 'pick', onclick: fn }, h('i', {}, icon(ic)), h('span', {}, h('b', {}, t), h('small', {}, s)), icon('next'));
    return h('div', { cls: 'wrap' }, h('div', { cls: 'box' }, h('div', { cls: 'seen' }, face(id, 27), h('span', { cls: 't' }, h('b', {}, p.name), h('span', { cls: 'note', style: { display: 'block' } }, who ? roleName(who.role) + (inv ? '. Invited, not joined yet' : '') : seen ? seen.joined ? 'Can sign in to the app' : seen.known === undefined && !isAdmin() ? 'You can choose now. It opens when they sign in' : 'Can’t sign in yet' : ''), sees && h('span', { cls: 'note', style: { display: 'block' } }, 'Of our family: ' + sees[1].toLowerCase()))),
      u ? btn('Change what they may do', () => roleSheet(u), 'small') : inv || !isAdmin() || !seen ? null : [h('p', { cls: 'note' }, 'You can choose already. It opens when they join.'), btn('Invite ' + p.name, () => inviteForm(id), 'small', 'plus')]),
      wrong && h('div', { cls: 'warn' }, h('p', {}, wrong), btn('Try again', look, 'small')),
      h('section', { cls: 'sec' }, h('h2', {}, 'What do you want to share?'), h('div', { cls: 'picks nx' }, go('camera', 'Photos and videos', count(pics, 'photos'), () => items('photos')), go('edit', 'Stories', count(tales, 'stories'), () => items('stories')), go('person', 'Family details', 'Phone, town, birth date and more', details), go('plus', 'Something new', `Only you and ${p.name} will see it`, fresh))),
      any ? h('section', { cls: 'sec' }, h('h2', {}, 'Shared by name'), h('p', { cls: 'note' }, open.length && (told.length || facts.length) ? 'To stop sharing, tap Change or a row below.' : open.length ? 'To stop sharing, tap Change.' : 'To stop sharing, tap a row.'),
        open.length ? [h('header', {}, h('h3', {}, plural(open.length, 'photo or video', 'photos and videos')), btn('Change', () => items('photos', 'on'), 'small')), photoGrid(open.slice(0, 6))] : null,
        told.length || facts.length ? h('div', { cls: 'list' }, told.slice(0, 6).map(x => h('button', { type: 'button', cls: 'item', onclick: () => items('stories', 'on') }, h('span', { cls: 'pic1' }, icon('edit')), h('span', { cls: 't' }, h('b', {}, x.title || 'Story'), h('small', {}, 'Story')), icon('next'))), facts.map(x => row(x.id, cap(fieldList(x.f)), () => ticks([x.id]), icon('next')))) : null) : null,
      any && seen && seen.joined ? tell() : null, who && btn('See the app as ' + p.name, () => lookLike(u ? { userId: u.id } : { personId: id, role: inv.role, sees: inv.sees }, p.name), '', 'eye'),
      h('p', { cls: 'note' }, 'What you share here opens only for this person. Nothing changes for anyone else.'));
    function tell() { const num = waNum(p.phone) || u && u.mobile || ''; return CFG.demo ? null : wa('Tell them on WhatsApp', num, `Assalamu alaikum ${p.name}, I have shared something with you in our family app. You find it on Home, under “Shared with you”: ${S.appUrl || location.href.split('#')[0]}`); }
  }
  function fresh() { const to = { v: 'O', to: [id] }, i = me().personId; pickOne('New, only for ' + n, [['camera', 'Photos', 'Up to 20 at a time', () => addPhotos(i, false, false, to)], ...Video.kinds(i, to), ['edit', 'A story', 'Something you want to tell', () => editStory(i, null, '', to)]]); }

  /* photos and videos, or stories, with ticks. first: which ones to begin with */
  function items(kind, first) {
    const film = kind === 'photos', st = new Map(), all = Giving[kind], on = x => st.has(x.id) ? st.get(x.id) : named(x), sees = x => !!seen && !!seen.known && seen[kind].includes(x.id), kept = x => !!seen && (seen.q || []).includes(x.id), free = x => sees(x) && !named(x), can = x => !kept(x) && !free(x); let filter = first || 'all', of = null, lim = 60, cells = [];
    if (!all().length) return toast(film ? 'There are no photos or videos yet that you can share.' : 'There are no stories yet that you can share.'); if (!seen) return toast(wrong || 'One moment, please.');
    const changed = () => all().filter(x => st.has(x.id) && st.get(x.id) !== named(x)), shownNow = () => all().filter(x => (!of || x.people.includes(of)) && (filter === 'all' || (filter === 'on' ? named(x) || st.get(x.id) : !sees(x) && !named(x))));
    const box = h('div', { cls: film ? 'photos' : 'list' }), info = h('div', { cls: 'sec' }), more = btn('Show more', () => { lim += 120; paint(); }), every = btn('', () => { const l = shownNow().filter(can), yes = l.some(x => !on(x)); l.forEach(x => st.set(x.id, yes)); buzz(8); cells.forEach(c => c.paint()); foot(); }, 'small', 'check'), who = btn('', () => { const s = sheet('Whose photos?', [btn('Everyone', () => { of = null; pop(s); paint(); }), picker(i => { of = i; pop(s); paint(); }, people().filter(p => !all().some(x => x.people.includes(p.id))).map(p => p.id))]); }, 'small', 'person');
    const go = doBtn('Share', async () => {
      const l = changed(), add = l.filter(x => st.get(x.id)).map(x => x.id), off = l.filter(x => !st.get(x.id)).map(x => x.id), K = film ? ['photos', 'noPhotos'] : ['stories', 'noStories'], calls = []; if (!l.length) throw new ApiError({ msg: 'Please tick something first.' });
      for (let i = 0; i < Math.max(add.length, off.length); i += 200) calls.push({ [K[0]]: add.slice(i, i + 200), [K[1]]: off.slice(i, i + 200) }); const w = film ? ['photo or video', 'photos and videos'] : ['story', 'stories']; await give(calls, add.length ? `Shared with ${n}: ${plural(add.length, ...w)}.` : `No longer shared with ${n}: ${plural(off.length, ...w)}.`); st.clear(); pop(self);
    }, 'main');
    function flip(x, c) { if (kept(x)) return toast('Someone else chose who sees this. Ask them, or an Admin.'); if (free(x)) return toast(`${n} sees this already.`); st.set(x.id, !on(x)); buzz(6); c.paint(); foot(); }
    function cell(x) {
      const tag = h('span', { cls: 'tick' }), name = capOf(x) || (x.kind === 'video' ? 'Video' : film ? 'Photo' : 'Story'), c = h('button', { type: 'button', cls: film ? 'give' + (x.kind === 'video' ? ' vid' : '') : 'item give', onclick: () => flip(x, c) }, film ? [img(x.id), x.kind === 'video' && x.dur ? h('span', { cls: 'len' }, clock(x.dur)) : null] : h('span', { cls: 't' }, h('b', { dir: 'auto' }, name), h('small', { cls: 'one', dir: 'auto' }, (x.text || '').slice(0, 90))), tag);
      c.paint = () => { const y = on(x), f = free(x), k = kept(x); c.setAttribute('aria-pressed', String(y || f)); c.classList.toggle('free', f || k); tag.replaceChildren(k ? icon('lock') : f ? icon('eye') : y ? icon('check') : ''); c.setAttribute('aria-label', name + (k ? ', someone else chose who sees it' : f ? ', sees it already' : y ? ', ticked' : '')); }; c.paint(); return c;
    }
    function foot() {
      const l = changed(), add = l.filter(x => st.get(x.id)).length, off = l.length - add, t = shownNow().filter(can); go.textContent = !l.length ? 'Share' : add && off ? `Save: share ${add}, stop ${off}` : add ? `Share ${add}` : `Stop sharing ${off}`; go.disabled = !l.length;
      every.hidden = t.length < 2; every.lastChild.textContent = t.some(x => !on(x)) ? `Tick all ${t.length}` : 'Untick all'; const shy = film && seen.known ? all().filter(x => named(x) && !sees(x)).length : 0; info.replaceChildren(shy ? h('p', { cls: 'note' }, `${plural(shy, 'shared photo does', 'shared photos do')} not show yet, because someone in ${shy === 1 ? 'it keeps' : 'them keeps'} their photo private.`) : '');
    }
    function paint() { const l = shownNow(); cells = l.slice(0, lim).map(cell); box.replaceChildren(...(cells.length ? cells : [h('p', { cls: 'note', style: { gridColumn: '1/-1' } }, filter === 'on' ? 'Nothing is shared by name yet.' : 'Nothing here.')])); more.hidden = l.length <= lim; if (film) who.lastChild.textContent = of && P(of) ? P(of).name : 'Of everyone'; foot(); }
    const self = screen((film ? 'Photos and videos' : 'Stories') + ' for ' + n, () => h('div', { cls: 'wrap' }, h('p', {}, `Tick what ${n} may see.`, seen.known ? [' ', icon('eye'), ' means it is open to them already.'] : ''), seg([['all', 'All'], ['new', 'Not seen yet'], ['on', 'Shared']], filter, v => { filter = v; lim = 60; paint(); }), h('div', { cls: 'btns' }, film && who, every), box, more, info, h('div', { cls: 'foot' }, go))); self.leave = leaveCheck(() => changed().length > 0, () => self, 'Your ticks are not saved yet.'); self.gives = true; self.draw = () => { cells.forEach(c => c.paint()); foot(); }; paint();
  }

  /* family details: person by person, or several people at once */
  function details() {
    if (!seen) return toast(wrong || 'One moment, please.'); let q = '', lim = 80; const list = h('div', { cls: 'list' }), inp = h('input', { type: 'search', placeholder: 'Search by name or number', 'aria-label': 'Search', autocomplete: 'off', oninput: () => { q = inp.value; lim = 80; paint(); } });
    const line = p => { const y = seen.people[p.id], fs = filled(p); if (!seen.known) { const l = fs.filter(f => namedF(p, f)); return l.length ? 'Shared: ' + fieldList(l) : 'Nothing shared yet'; } if (!y || y.a === 'no' && !y.f.length) return 'Not shown to them'; const l = fs.filter(f => y.f.includes(f)); return l.length === fs.length ? 'Sees everything here' : l.length ? 'Sees ' + fieldList(l) : 'Sees only the name'; };
    const paint = () => { const l = Giving.people(id).filter(p => matches(p, q)); list.replaceChildren(...l.slice(0, lim).map(p => row(p.id, line(p), () => ticks([p.id]), icon('next'))), l.length > lim ? btn('Show more', () => { lim += 200; paint(); }) : l.length ? '' : h('p', { cls: 'note' }, 'Nobody found.')); };
    const self = screen('Family details for ' + n, () => h('div', { cls: 'wrap' }, h('p', {}, `Tap a person to choose what ${n} may see of them.`), btn('Several people at once', async () => { const l = await choosePeople('Whose details?', [], { from: Giving.people(id).map(p => p.id), max: 1000, all: true, text: `Next you choose what ${n} may see of them.` }); if (l && l.length) ticks(l); }, '', 'people'), inp, list)); self.gives = true; self.draw = paint; paint();
  }
  /* what may they see of this person, or of all these people? */
  function ticks(ids) {
    const one = ids.length === 1 ? P(ids[0]) : null, mine = i => i === me().personId, lock = (p, f) => ((p.lists || {})[f] || {}).own && !mine(p.id) ? 'Chosen by themself' : (((seen || {}).people || {})[p.id] || { q: [] }).q.includes(f) ? 'Chosen by someone else' : '', sees = (p, f) => !!seen && seen.known && ((seen.people[p.id] || { f: [] }).f.includes(f)), free = (p, f) => sees(p, f) && !namedF(p, f);
    const ps = ids.map(P).filter(Boolean), have = f => ps.filter(p => filled(p).includes(f)), F = Object.keys(DETAIL).filter(f => have(f).length), was = f => ps.length === 1 && namedF(ps[0], f), st = new Map(F.map(f => [f, was(f)])), todo = f => have(f).filter(p => !lock(p, f) && !free(p, f) && !namedF(p, f));
    const s = sheet(one ? `${n} sees of ${mine(one.id) ? 'you' : one.name}` : `${n} sees of ${ids.length} people`, [h('div', { cls: 'list' }, F.map(f => {
      const l = have(f), p = l[0], why = one ? lock(one, f) : '', done = one ? free(one, f) : l.every(q => sees(q, f)); return h('label', { cls: 'check wide' }, why || done ? h('span', { cls: 'tick free' }, icon(why ? 'lock' : 'eye')) : h('input', { type: 'checkbox', checked: st.get(f), onchange: e => st.set(f, e.target.checked) }), h('span', { cls: 't' }, h('b', {}, DETAIL[f]), h('span', { cls: 'note one', style: { display: 'block' } }, one ? detailValue(p, f) || (f === 'photo' ? 'The round picture' : '') : `${l.length} of ${ids.length} have it`)), why || done ? h('span', { cls: 'note' }, why || 'Sees it') : null);
    })), one && ps.length && lockedNote(), h('div', { cls: 'foot' }, doBtn('Save', async () => {
      const L = ps.map(p => one ? { id: p.id, on: F.filter(f => st.get(f) && !namedF(p, f) && !lock(p, f) && !free(p, f)), off: F.filter(f => !st.get(f) && namedF(p, f) && !lock(p, f)) } : { id: p.id, on: F.filter(f => st.get(f) && todo(f).includes(p)), off: [] }).filter(x => x.on.length + x.off.length);
      if (!L.length) { if (one) return pop(s); throw new ApiError({ msg: [...st.values()].some(Boolean) ? `${n} sees that already, or the people chose it for themselves.` : 'Please tick something first.' }); }
      const calls = []; for (let i = 0; i < L.length; i += 100) calls.push({ people: L.slice(i, i + 100) }); await give(calls, L.some(x => x.on.length) ? `Shared with ${n}.` : `No longer shared with ${n}.`); pop(s);
    }, 'main'))]);
    function lockedNote() { return F.some(f => lock(one, f)) ? h('p', { cls: 'note' }, 'What somebody chose for themself, only they can open.') : null; }
  }
}
/* choosing the person first */
function shareWithWhom() { const s = sheet('Share with whom?', picker(id => { pop(s); shareWith(id); }, people().filter(p => !canShareWith(p)).map(p => p.id))); }

/* ---------- what others shared with this reader ---------- */
const picsOf = l => l.filter(g => g.t === 'photos' && g.x.kind !== 'doc').map(g => g.x), restOf = l => { const by = {}, out = []; l.forEach(g => { if (g.t === 'people') { if (by[g.id]) return by[g.id].fs.push(g.f); by[g.id] = { t: 'person', id: g.id, fs: [g.f] }; out.push(by[g.id]); } else if (g.t === 'stories' || g.x.kind === 'doc') out.push(g); }); return out; };
const gotRow = g => g.t === 'person' ? row(g.id, g.fs.length === 1 ? DETAIL[g.fs[0]] + (g.fs[0] === 'photo' ? '' : ': ' + detailValue(P(g.id), g.fs[0])) : cap(fieldList(g.fs)), null, icon('next')) : sharedRow(g);
function sharedScreen() {
  screen('Shared with you', () => { const l = sharedWithMe(), ph = picsOf(l), rest = restOf(l); return h('div', { cls: 'wrap' }, h('p', { cls: 'note' }, 'Relatives opened these to you by name.'), l.length ? null : h('p', {}, 'Nothing now.'), ph.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Photos and videos'), photoGrid(ph)) : null, rest.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Details and stories'), h('div', { cls: 'list' }, rest.map(gotRow))) : null); }, { live: true });
}
/* on Home: the newest of them. Someone who sees little of the family always finds them here */
function sharedCard() {
  const all = sharedWithMe(), l = few() ? all : all.filter(g => g.at > Date.now() - 21 * 864e5); if (!l.length) return null; const ph = picsOf(l), rest = restOf(l);
  return h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'Shared with you'), ph.length > 6 || rest.length > 3 || all.length > l.length ? btn('See all', sharedScreen, 'small') : null), ph.length ? photoGrid(ph.slice(0, 6)) : null, rest.length ? h('div', { cls: 'list' }, rest.slice(0, 3).map(gotRow)) : null);
}
/* everything for the first picture is here now */
readyNow();
