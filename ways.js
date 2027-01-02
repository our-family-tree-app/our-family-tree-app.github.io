/* More ways to look at the same family. Each one uses only what this phone already has, so it opens at once, also without internet,
   and shows nobody more than the tree does. */
const Ways = (() => {
  const LIST = [['tree', 'Tree', 'Everyone, joined by lines'], ['walk', 'One by one', 'One big picture, the family around it'], ['steps', 'Generations', 'Grandparents, parents, children in rows'], ['roots', 'Roots', 'Straight back to the oldest'], ['wheel', 'Wheel', 'The whole family as a circle'], ['homes', 'Homes', 'A card for every couple'], ['places', 'Places', 'Who lives in which town'], ['ages', 'Ages', 'From the oldest to the youngest'], ['book', 'List', 'Names and numbers, like a book']];
  const nameOfWay = k => (LIST.find(x => x[0] === k) || LIST[0])[1], ix = () => S.ix;
  /* a small drawing of each way: circles in the family's colours */
  const C = ['#e5ab3d', '#e47a6b', '#4fb394', '#7f9bea', '#b98ad0'];
  const DRAW = {
    tree: { l: 'M36 12h24M48 12v14M14 42V26h68v16M37 42V26M59 42V26', c: [[36, 12, 7, 0], [60, 12, 7, 0], [14, 45, 7, 1], [37, 45, 7, 2], [59, 45, 7, 3], [82, 45, 7, 4]] },
    walk: { l: 'M48 29V9M48 29v22M48 29H16M48 29h32', c: [[48, 29, 14, 0], [40, 8, 5, 1], [56, 8, 5, 1], [14, 29, 6, 2], [82, 29, 6, 2], [36, 51, 5, 3], [48, 51, 5, 3], [60, 51, 5, 3]] },
    steps: { l: '', c: [[40, 10, 6, 0], [56, 10, 6, 0], [24, 29, 6, 1], [40, 29, 6, 1], [56, 29, 6, 1], [72, 29, 6, 1], [16, 48, 6, 2], [32, 48, 6, 2], [48, 48, 6, 2], [64, 48, 6, 2], [80, 48, 6, 2]] },
    roots: { l: 'M48 8v44', c: [[48, 8, 6, 3], [66, 8, 4, 3], [48, 23, 6, 2], [30, 23, 4, 2], [48, 38, 6, 1], [66, 38, 4, 1], [48, 52, 6, 0]] },
    wheel: { a: 1, c: [[48, 29, 8, 0]] },
    homes: { r: [[8, 8, 36, 20, 1], [52, 8, 36, 20, 2], [8, 33, 36, 20, 3], [52, 33, 36, 20, 4]], c: [] },
    places: { p: 1, c: [[20, 42, 5, 2], [32, 47, 5, 2], [70, 44, 5, 3], [80, 36, 5, 3], [66, 32, 5, 3]] },
    ages: { r: [[22, 7, 66, 8, 1], [22, 20, 50, 8, 2], [22, 33, 32, 8, 3], [22, 46, 14, 8, 4]], c: [[11, 11, 5, 1], [11, 24, 5, 2], [11, 37, 5, 3], [11, 50, 5, 4]] },
    book: { r: [[24, 8, 56, 5, 0], [34, 20, 46, 5, 1], [34, 32, 40, 5, 1], [44, 44, 36, 5, 2]], c: [[14, 10, 4, 0], [24, 22, 4, 1], [24, 34, 4, 1], [34, 46, 4, 2]] }
  };
  function mini(k) {
    const d = DRAW[k], s = svg('svg', { class: 'mini', viewBox: '0 0 96 58', 'aria-hidden': 'true' }); if (d.l) s.append(svg('path', { d: d.l, fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.45', 'stroke-width': 2 })); (d.r || []).forEach(r => s.append(svg('rect', { x: r[0], y: r[1], width: r[2], height: r[3], rx: Math.min(6, r[3] / 2), fill: C[r[4]] })));
    if (d.a) for (let i = 0; i < 5; i++) { const a = i * 72, seg = (r, w, o) => s.append(svg('circle', { cx: 48, cy: 29, r, fill: 'none', stroke: C[i], 'stroke-opacity': o, 'stroke-width': w, 'stroke-dasharray': `${2 * Math.PI * r * .185} ${2 * Math.PI * r}`, transform: `rotate(${a - 90} 48 29)` })); seg(14, 9, 1); seg(23, 7, .55); }
    if (d.p) s.append(svg('path', { d: 'M48 46c-9-10-13-17-13-24a13 13 0 0 1 26 0c0 7-4 14-13 24z', fill: C[1] }), svg('circle', { cx: 48, cy: 22, r: 5, fill: '#fff' })); d.c.forEach(c => s.append(svg('circle', { cx: c[0], cy: c[1], r: c[2], fill: C[c[3]] }))); return s;
  }
  const bar = () => h('div', { cls: 'views' }, h('button', { type: 'button', cls: 'waybtn', 'aria-haspopup': 'dialog', 'aria-label': `Shown as ${nameOfWay(S.view)}. See the other ways`, onclick: choose }, mini(S.view), h('b', {}, nameOfWay(S.view)), h('span', {}, `${LIST.length} ways`), icon('down')));
  function choose() { const s = sheet('Ways to see the family', h('div', { cls: 'waygrid' }, LIST.map(x => h('button', { type: 'button', 'aria-pressed': String(S.view === x[0]), onclick: () => { pop(s); show(x[0]); } }, mini(x[0]), h('b', {}, x[1]), h('small', {}, x[2]))))); }
  /* the last choice is remembered on this phone */
  function show(k, id) { if (!DRAW[k]) k = 'tree'; S.view = k; own('view', k === 'tree' ? '' : k); buzz(6); if (id) at = base = id; setTab('tree'); }
  function page(main, cls, fill) {
    const sc = h('div', { cls: 'scroll' }), el = h('div', { cls: 'wheel way ' + cls }, bar(), sc), draw = () => { const y = sc.scrollTop; sc.replaceChildren(h('div', { cls: 'wrap' }, fill(nearby(sc)))); sc.scrollTop = y; }; main.append(el); Views.redraw(() => { if (el.isConnected) draw(); }); draw(); return { el, sc, draw };
  }
  const mayAdd = id => !S.as && adds() && canEdit(id) !== 'no' && !P(id).part, mine = () => me().personId && P(me().personId) ? me().personId : null, first = () => mine() || (ix().main && ix().main.kids[0] || {}).id || (people()[0] || {}).id;
  const kin = id => { const m = mine(); if (!m) return ''; if (id === m) return 'This is you'; const r = rel(m, id); return r ? 'Your ' + r.short.toLowerCase() : ''; };
  const dot = (id, r, fn, sub, cls) => h('button', { type: 'button', cls: 'dot1 ' + (P(id).deceased ? 'late ' : '') + (cls || ''), onclick: fn }, face(id, r), h('b', {}, shown(P(id))), sub && h('small', {}, sub));

  /* ---------- one by one: somebody in the middle, and the nearest family around ---------- */
  let at = null;
  function walk(main) {
    const go = (id, x, y) => { if (!id || !P(id)) return; touchCheck(); buzz(6); at = id; v.draw(); if (calm()) return; const m = v.sc.querySelector('.walk'); if (m) m.animate([{ opacity: 0, transform: `translate(${x * 46}px,${y * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
    let sides = [];
    const v = page(main, 'wwalk', () => {
      if (!at || !P(at)) at = first(); const id = at, p = P(id), par = Core.parentsOf(ix(), id), sb = Core.siblingsOf(ix(), id), i = sb.indexOf(id), sp = [...new Set(Core.unitsOf(ix(), id).map(u => Core.partner(u, id)).filter(x => x && P(x)))], kids = [...new Set(Core.kidsOf(ix(), id).map(k => k.id))], plus = mayAdd(id); sides = [sb[i - 1], sb[i + 1], par[0], kids[0]];
      const more = (t, fn) => h('button', { type: 'button', cls: 'dot1 add', onclick: fn }, h('span', { cls: 'pnew' }, icon('plus')), h('b', {}, t)), side = (x, d) => x ? dot(x, 23, () => go(x, d, 0), d < 0 ? 'before' : 'after', 'side') : h('span', { cls: 'side' });
      return [h('div', { cls: 'walk' }, h('div', { cls: 'wrow up' }, par.length ? par.map(x => dot(x, 29, () => go(x, 0, -1))) : plus ? more('Add parents', () => addRelative(id)) : h('p', { cls: 'note' }, 'The parents are not in the tree yet.')), par.length || plus ? h('i', { cls: 'wl' }) : null,
        h('div', { cls: 'wmid' }, side(sb[i - 1], -1), h('button', { type: 'button', cls: 'wbig' + (p.deceased ? ' late' : ''), 'aria-label': 'Open the page of ' + p.name, onclick: e => openPerson(id, e.currentTarget.querySelector('.face')) }, face(id, 64), S.ix.num[id] && h('span', { cls: 'pill', style: { '--c': color(id), '--cn': ONC } }, S.ix.num[id])), side(sb[i + 1], 1)),
        h('div', { cls: 'winfo' }, h('h2', {}, shown(p)), h('p', { cls: 'note' }, [kin(id), life(p), p.town].filter(Boolean).join(' · '))), sp.length ? h('div', { cls: 'wrow' }, sp.map(x => h('button', { type: 'button', cls: 'wsp' + (P(x).deceased ? ' late' : ''), onclick: () => go(x, 1, 0) }, face(x, 22), h('span', {}, h('small', {}, P(x).gender === 'f' ? 'Wife' : P(x).gender === 'm' ? 'Husband' : 'Married to'), h('b', {}, shown(P(x))))))) : null,
        kids.length || plus ? [h('i', { cls: 'wl' }), h('div', { cls: 'wrow kids' }, kids.map(x => dot(x, 27, () => go(x, 0, 1))), plus && more(kids.length ? 'Add' : 'Add family', () => addRelative(id)))] : null, h('div', { cls: 'btns wgo' }, btn('Open the page', () => openPerson(id), 'small'), mine() && id !== mine() && btn('Back to me', () => go(mine(), 0, 1), 'small', 'person')))];
    });
    let sx = null, sy; v.sc.addEventListener('touchstart', e => { sx = e.touches.length === 1 && !e.target.closest('.kids') ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true }); v.sc.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(sides[dx < 0 ? 1 : 0], dx < 0 ? 1 : -1, 0); });
    v.sc.tabIndex = 0; v.sc.addEventListener('keydown', e => { const k = { ArrowLeft: [0, -1, 0], ArrowRight: [1, 1, 0], ArrowUp: [2, 0, -1], ArrowDown: [3, 0, 1] }[e.key]; if (k) { e.preventDefault(); go(sides[k[0]], k[1], k[2]); } });
  }

  /* ---------- generations: one band for each, counted from this reader ---------- */
  function levels() {
    const L = {}, q = [], put = (id, n) => { if (id && P(id) && !(id in L)) { L[id] = n; q.push(id); } }; const spread = () => { while (q.length) { const id = q.shift(), n = L[id]; Core.spousesOf(ix(), id).forEach(x => put(x, n)); Core.siblingsOf(ix(), id).forEach(x => put(x, n)); Core.parentsOf(ix(), id).forEach(x => put(x, n - 1)); Core.kidsOf(ix(), id).forEach(k => put(k.id, n + 1)); } };
    (ix().main ? ix().main.kids : []).forEach(k => put(k.id, 0)); spread(); if (mine()) put(mine(), 0); spread(); return L; /* somebody who is not joined to the main row starts a count of their own */
  }
  const GEN = { '-3': 'Your great-grandparents’ generation', '-2': 'Your grandparents’ generation', '-1': 'Your parents’ generation', 0: 'Your generation', 1: 'Your children’s generation', 2: 'Your grandchildren’s generation', 3: 'Your great-grandchildren’s generation' };
  function steps(main) {
    page(main, '', near => {
      const L = levels(), by = {}, out = [], seen = new Set(), put = id => { if (!seen.has(id)) { seen.add(id); id in L ? (by[L[id]] = by[L[id]] || []).push(id) : out.push(id); } }; sorted().forEach(p => { put(p.id); Core.spousesOf(ix(), p.id).forEach(x => { if (L[x] === L[p.id]) put(x); }); });
      const m = mine() in L ? L[mine()] : null, ks = Object.keys(by).map(Number).sort((a, b) => a - b), word = (k, i) => m == null ? 'Generation ' + (i + 1) : GEN[k - m] || (k < m ? `${m - k} generations before you` : `${k - m} generations after you`);
      const band = (t, l, now) => near(h('section', { cls: 'gen' + (now ? ' now' : '') }, h('header', {}, h('h2', {}, t), h('span', { cls: 'pill' }, String(l.length)))), 70 + Math.ceil(l.length / 3) * 126, () => h('div', { cls: 'pgrid' }, l.map(id => card(id, id === mine() ? 'You' : ''))));
      return [ks.map((k, i) => band(word(k, i), by[k], k === m)), out.length ? band('Not joined to the tree yet', out) : null];
    });
  }

  /* ---------- roots: one straight line, from somebody back to the oldest. Tap the other parent to follow that side ---------- */
  let base = null; const sideOf = {};
  function roots(main) {
    const v = page(main, 'wroots', () => {
      if (!base || !P(base)) base = first(); const up = []; let cur = base; const seen = new Set([base]);
      for (let n = 0; n < 20; n++) { const ps = Core.parentsOf(ix(), cur).filter(x => !seen.has(x)); if (!ps.length) break; const deep = (x, d) => d > 12 ? 0 : 1 + Math.max(0, ...Core.parentsOf(ix(), x).map(y => deep(y, d + 1))), pick = ps.includes(sideOf[cur]) ? sideOf[cur] : ps.slice().sort((a, b) => deep(b, 0) - deep(a, 0) || (P(a).gender === 'm' ? -1 : 1))[0]; up.push({ ps, pick, of: cur }); ps.forEach(x => seen.add(x)); cur = pick; }
      const word = n => n === 1 ? 'Parents' : n === 2 ? 'Grandparents' : n === 3 ? 'Great-grandparents' : `${n} generations back`, kids = [...new Set(Core.kidsOf(ix(), base).map(k => k.id))], grand = [...new Set(kids.flatMap(k => Core.kidsOf(ix(), k).map(x => x.id)))];
      return [h('div', { cls: 'btns' }, btn(base === mine() ? 'Starts with you. Change' : 'Starts with ' + P(base).name + '. Change', () => { const s = sheet('Whose roots?', picker(x => { pop(s); base = x; v.draw(); })); }, 'small', 'person')),
        h('div', { cls: 'ladder' }, up.slice().reverse().map((s, i) => { const n = up.length - i; return [h('section', {}, h('h3', {}, word(n)), h('div', { cls: 'wrow' }, s.ps.map(x => h('button', { type: 'button', cls: 'rung' + (x === s.pick ? ' on' : '') + (P(x).deceased ? ' late' : ''), style: { '--c': color(x) || 'var(--gold)' }, 'aria-pressed': String(x === s.pick), onclick: e => { if (x === s.pick) openPerson(x, e.currentTarget.querySelector('.face')); else { buzz(6); sideOf[s.of] = x; v.draw(); } } }, face(x, x === s.pick ? 31 : 24), h('b', {}, shown(P(x))), life(P(x)) && h('small', {}, life(P(x))))))), h('i', { cls: 'wl' })]; }),
          up.length ? null : h('p', { cls: 'note' }, 'The parents are not in the tree yet.'), h('section', { cls: 'self' }, dot(base, 44, e => openPerson(base, e.currentTarget.querySelector('.face')), base === mine() ? 'You' : ''))),
        up.some(s => s.ps.length > 1) ? h('p', { cls: 'note' }, 'Tap the father or the mother who is smaller to follow that side.') : null, mayAdd(cur) ? btn('Add the parents of ' + P(cur).name, () => addRelative(cur), 'small', 'plus') : null,
        kids.length ? h('section', { cls: 'sec' }, h('h3', {}, 'Children'), h('div', { cls: 'pgrid' }, kids.map(x => card(x)))) : null, grand.length ? h('section', { cls: 'sec' }, h('h3', {}, 'Grandchildren'), h('div', { cls: 'pgrid' }, grand.map(x => card(x)))) : null];
    });
  }

  /* ---------- places: who lives where. The larger the circle, the more of us ---------- */
  let placeOf = 'town';
  function places(main) {
    const v = page(main, '', near => {
      const g = {}, none = []; sorted().forEach(p => { if (p.part && !p[placeOf] || placeOf === 'town' && p.deceased) return; const t = p[placeOf]; if (t) { const k = Core.norm(t.split(',')[0]); (g[k] = g[k] || { t: t.split(',')[0].trim(), l: [] }).l.push(p.id); } else if (!(p.shut || []).includes(placeOf)) none.push(p.id); });
      const l = Object.values(g).sort((a, b) => b.l.length - a.l.length || a.t.localeCompare(b.t)), top = l.length ? l[0].l.length : 1, el = {}, ask = none.filter(x => !S.as && canEdit(x) === 'yes' && !P(x).part);
      return [seg([['town', 'Lives in'], ['village', 'Native place']], placeOf, x => { placeOf = x; v.draw(); }), l.length ? h('div', { cls: 'bubbles' }, l.slice(0, 14).map((x, i) => h('button', { type: 'button', style: { '--t': [165, 20, 255, 60, 310, 210, 110][i % 7], '--d': Math.max(Math.round(78 + 62 * Math.sqrt(x.l.length / top)), Math.min(150, Math.max(...x.t.split(/\s+/).map(z => z.length)) * 9 + 20)) + 'px' }, onclick: () => { buzz(6); el[x.t].scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); } }, h('b', {}, x.t), h('span', {}, String(x.l.length))))) : h('p', {}, placeOf === 'town' ? 'Nobody’s town is filled in yet.' : 'Nobody’s native place is filled in yet.'),
        l.map(x => el[x.t] = near(h('section', { cls: 'gen' }, h('header', {}, h('h2', {}, icon('pin'), x.t), h('a', { cls: 'btn small', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.t), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Show ' + x.t + ' on a map' }, 'Map'))), 70 + Math.ceil(x.l.length / 3) * 126, () => h('div', { cls: 'pgrid' }, x.l.map(id => card(id))))),
        ask.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Not filled in yet'), h('div', { cls: 'sugs' }, ask.slice(0, 12).map(id => btn(P(id).name, () => Keep.round({ id, f: placeOf }, true), 'small', 'plus'))), ask.length > 12 && h('p', { cls: 'note' }, `and ${ask.length - 12} more`)) : null];
    });
  }

  /* ---------- ages: a line for everybody who is with us, the oldest first ---------- */
  function ages(main) {
    page(main, '', () => {
      const t = Core.today(Date.now()), old = p => t.y - p.birth.y - (p.birth.q === 'exact' && !p.birth.part && (t.m < p.birth.m || t.m === p.birth.m && t.d < p.birth.d) ? 1 : 0), l = people().filter(p => !p.deceased && p.birth && p.birth.y).map(p => ({ p, n: old(p) })).filter(x => x.n >= 0).sort((a, b) => b.n - a.n || Core.range(a.p.birth)[0] - Core.range(b.p.birth)[0]), most = l.length ? l[0].n || 1 : 1, none = people().filter(p => !p.deceased && !p.birth && !p.part).length; let dec = null;
      return [l.length ? h('div', { cls: 'ages' }, l.map(x => { const d = Math.floor(x.n / 10) * 10, head = d !== dec && (dec = d, h('h3', {}, d ? `${d} and older` : 'Under 10')); return [head, h('button', { type: 'button', cls: 'age', style: { '--c': color(x.p.id) || 'var(--plain)', '--w': Math.max(1, x.n / most * 100) + '%' }, 'aria-label': `${x.p.name}, ${x.n} years`, onclick: e => openPerson(x.p.id, e.currentTarget.querySelector('.face')) }, face(x.p.id, 20), h('span', {}, h('b', {}, x.p.name), h('i')), h('strong', {}, String(x.n)))]; })) : h('p', {}, 'Nobody’s birth year is filled in yet.'), none ? h('p', { cls: 'note' }, `${plural(none, 'person has', 'people have')} no birth year here.`) : null];
    });
  }

  /* ---------- the list: numbers and names, like the first pages of a family book ---------- */
  let openB = null;
  function book(main) {
    const v = page(main, '', () => {
      const m = ix().main, kidsB = id => [...new Set(Core.kidsOf(ix(), id).filter(k => k.type !== 'step').map(k => k.id))], shownB = new Set(); if (!openB) { openB = new Set(); let c = mine(); for (let n = 0; c && n < 12; n++) { openB.add(c); c = ix().via[c]; } if (people().length < 45) people().forEach(p => openB.add(p.id)); }
      const line = (id, path) => { shownB.add(id); const p = P(id), k = path.includes(id) ? [] : kidsB(id), sp = Core.spousesOf(ix(), id).filter(x => P(x)), on = openB.has(id); sp.forEach(x => shownB.add(x)); return h('li', {}, h('div', { cls: 'bk' + (p.deceased ? ' late' : '') }, k.length ? h('button', { type: 'button', cls: 'tw', 'aria-expanded': String(on), 'aria-label': (on ? 'Close ' : 'Open ') + 'the children of ' + p.name, onclick: () => { buzz(6); on ? openB.delete(id) : openB.add(id); v.draw(); } }, icon(on ? 'minus' : 'plus')) : h('span', { cls: 'tw' }), h('button', { type: 'button', cls: 'bn', onclick: () => openPerson(id) }, pill(id), h('span', {}, h('b', {}, shown(p)), sp.length ? h('small', {}, 'with ' + sp.map(x => shown(P(x))).join(', ')) : null, life(p) && h('small', {}, life(p))))), on && k.length ? h('ul', {}, k.map(x => line(x, path.concat(id)))) : null); };
      const top = m ? [m.a, m.b].filter(Boolean) : [], body = m ? h('ul', { cls: 'booklist' }, m.kids.map(k => line(k.id, []))) : null, all = people().length; top.forEach(x => shownB.add(x)); const rest = sorted().filter(p => !shownB.has(p.id) && !ix().num[p.id]), every = people().every(p => openB.has(p.id) || !kidsB(p.id).length);
      return [h('div', { cls: 'btns' }, btn(every ? 'Close all' : 'Open all', () => { if (every) openB = new Set(); else people().forEach(p => openB.add(p.id)); v.draw(); }, 'small'), btn('Print', () => Print.open(), 'small', 'print')), top.length ? h('h2', { cls: 'btop' }, top.map(x => shown(P(x))).join(' and ')) : null, body, rest.length ? h('section', { cls: 'sec' }, h('h2', {}, 'Other relatives'), h('ul', { cls: 'booklist' }, rest.slice(0, 200).map(p => h('li', {}, h('div', { cls: 'bk' }, h('span', { cls: 'tw' }), h('button', { type: 'button', cls: 'bn', onclick: () => openPerson(p.id) }, h('span', {}, h('b', {}, shown(p)), h('small', {}, whoLine(p.id))))))))) : null, h('p', { cls: 'note' }, plural(all, 'person', 'people') + ' in all')];
    });
  }
  const draw = { walk, steps, roots, places, ages, book, wheel: m => Views.wheel(m), homes: m => Views.homes(m), tree: m => Tree.mount(m) };
  return { LIST, mini, bar, choose, show, mount: m => (draw[S.view] || draw.tree)(m), levels, forget: () => { at = base = openB = null; Object.keys(sideOf).forEach(k => delete sideOf[k]); } };
})();
