/* Other ways to look at the family: a wheel, a card for every home, a show for the big screen and a quiz. */
const Views = (() => {
  const KINDS = [['tree', 'Tree', 'tree'], ['wheel', 'Wheel', 'wheel'], ['homes', 'Homes', 'homes']];
  const bar = () => h('div', { cls: 'views', role: 'group', 'aria-label': 'Ways to show the family' }, KINDS.map(k => h('button', { type: 'button', 'aria-pressed': String(S.view === k[0]), onclick: () => { if (S.view === k[0]) return; S.view = k[0]; buzz(6); setTab('tree'); } }, icon(k[2]), k[1])));
  const first = id => P(id).name, plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);

  /* ---------- the wheel: everyone descends from the middle, one colour for each branch ---------- */
  let root = null, sel = null, again = () => { };
  function wheel(main) {
    const W = svg('svg', { class: 'w', role: 'img', 'aria-label': 'The family as a wheel. Each ring is one generation.' }), foot = h('div', { cls: 'wfoot' }), box = h('div', { cls: 'wheel' }, W, foot, bar()); main.append(box);
    let shown = new Map(), R = 0, raf = 0, size = '';
    const kidsOf = id => id ? Core.kidsOf(S.ix, id).filter(k => k.type !== 'step').map(k => k.id) : (S.ix.main ? S.ix.main.kids.map(k => k.id) : []);
    if (root && !P(root)) root = null; if (sel && !P(sel)) sel = null;
    function measure(id, d, path) { const seen = path || new Set(); if (d > 3 || seen.has(id)) return { id, w: 1, kids: [], d: 0 }; const s = new Set(seen); s.add(id); const k = kidsOf(id).map(x => measure(x, d + 1, s)); return { id, kids: d < 3 ? k : [], more: k.length, w: Math.max(d === 1 ? 1.7 : 1, k.reduce((a, x) => a + x.w, 0)), d: k.length ? 1 + Math.max(...k.map(x => x.d)) : 0 }; }
    function layout() {
      const m = new Map(), top = measure(root, 0), depth = Math.max(1, Math.min(3, top.d)), r0 = R * (depth > 2 ? .22 : depth > 1 ? .27 : .36), T = [[1], [.46, .54], [.31, .37, .32]][depth - 1], at = [r0]; T.forEach(t => at.push(at[at.length - 1] + (R - r0) * t));
      (function put(n, a0, a1, d) { let a = a0; const sum = n.kids.reduce((s, k) => s + k.w, 0); n.kids.forEach((k, i) => { const b = a + (a1 - a0) * k.w / sum; if (d < depth) { m.set(k.id, { id: k.id, a0: a, a1: b, r0: at[d], r1: at[d + 1], d, more: d === depth - 1 && k.more, i }); put(k, a, b, d + 1); } a = b; }); })(top, -Math.PI / 2, Math.PI * 1.5, 0);
      m.hub = r0; return m;
    }
    const xy = (a, r) => [(Math.cos(a) * r).toFixed(2), (Math.sin(a) * r).toFixed(2)];
    function arc(s) { const full = s.a1 - s.a0 > 6.27, b = full ? s.a0 + 6.27 : s.a1, big = b - s.a0 > Math.PI ? 1 : 0; return `M${xy(s.a0, s.r0)}L${xy(s.a0, s.r1)}A${s.r1.toFixed(2)} ${s.r1.toFixed(2)} 0 ${big} 1 ${xy(b, s.r1)}L${xy(b, s.r0)}A${s.r0.toFixed(2)} ${s.r0.toFixed(2)} 0 ${big} 0 ${xy(s.a0, s.r0)}Z`; }
    /* the largest writing that fits in w by hh, over one to three lines */
    function fit(t, w, hh, most) {
      const words = t.split(/\s+/), splits = [[t]]; if (words.length > 1) for (let i = 1; i < words.length; i++) splits.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]); if (words.length === 3) splits.push(words);
      let best = null; splits.forEach(l => { const long = Math.max(...l.map(x => Array.from(x).length)); const z = Math.min(most || 17, w / (long * .56), hh / (l.length * 1.12)); if (!best || z > best.z + .3) best = { z, l }; }); return best;
    }
    function label(s) {
      const a = s.a1 - s.a0, rm = (s.r0 + s.r1) / 2, t = s.r1 - s.r0, name = first(s.id), across = a < 2.6 ? fit(name, 2 * rm * Math.sin(Math.min(a, Math.PI) / 2) * .9, t * .84) : fit(name, t * 1.9, t * .8), along = fit(name, t * .9, a * (s.r0 + t * .28) * .92), tiny = initials(P(s.id)), over = across.z >= along.z * .96, room = over ? across : along, flat = room.z >= 9.5 ? room : fit(tiny, t * .8, t * .8, 12), z = flat.z; if (z < 9.5 || room.z < 9.5 && a * s.r0 < 15) return null;
      const mid = (s.a0 + s.a1) / 2, deg = mid * 180 / Math.PI, c = Math.cos(mid), sn = Math.sin(mid); let rot = over ? deg + 90 : deg; rot = ((rot + 180) % 360 + 360) % 360 - 180; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
      const e = svg('text', { transform: `translate(${(c * rm).toFixed(1)} ${(sn * rm).toFixed(1)}) rotate(${rot.toFixed(1)})`, 'text-anchor': 'middle', 'font-size': z.toFixed(1), 'font-weight': s.d === 0 ? 700 : 400 }); e.style.fill = s.d === 0 ? ONC : 'var(--ink)';
      flat.l.forEach((x, i) => { const q = svg('tspan', { x: 0, y: ((i - (flat.l.length - 1) / 2) * z * 1.08 + z * .34).toFixed(1) }); q.textContent = x; e.append(q); }); return e;
    }
    const tint = s => { const c = color(s.id) || 'var(--edge)'; return s.d === 0 ? c : `color-mix(in oklab,${c} ${s.d === 1 ? (s.i % 2 ? 30 : 38) : (s.i % 2 ? 15 : 21)}%,var(--bg))`; };
    function hub(r) {
      const g = svg('g', { class: 'hub', tabindex: 0, role: 'button' }), c = svg('circle', { r: r - 3 }); c.style.fill = 'var(--brand)'; c.style.stroke = 'var(--gold)'; c.style.strokeWidth = 3; g.append(c);
      const u = S.ix.main, ids = root ? [root, ...Core.spousesOf(S.ix, root)].slice(0, 2) : u ? [u.a, u.b].filter(Boolean) : [], lines = ids.length ? ids.map(first) : ['Family']; g.setAttribute('aria-label', root ? 'Go back one step' : lines.join(' and '));
      const all = root ? lines.concat('‹ Back') : lines, z = Math.min(16, (r * 1.62) / (Math.max(...lines.map(x => x.length)) * .56), r * 1.3 / all.length / 1.15), t = svg('text', { 'text-anchor': 'middle', 'font-size': Math.max(8.5, z).toFixed(1), 'font-weight': 700, fill: '#fff' });
      all.forEach((x, i) => { const q = svg('tspan', { x: 0, y: ((i - (all.length - 1) / 2) * z * 1.2 + z * .34).toFixed(1) }); q.textContent = x; if (x[0] === '‹') q.style.fill = 'var(--gold)'; t.append(q); }); g.append(t);
      const up = () => { if (!root) { const w = S.ix.main && (S.ix.main.a || S.ix.main.b); if (w) { sel = w; info(); } return; } sel = root; root = S.ix.via[root] || null; buzz(6); go(); }; g.addEventListener('click', up); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); up(); } }); return g;
    }
    function pick(s) { touchCheck(); buzz(6); sel = s.id; const dive = kidsOf(s.id).length && s.id !== root; if (dive) { root = s.id; go(); } else { W.querySelectorAll('.on').forEach(e => e.classList.remove('on')); const e = W.querySelector(`[data-w="${s.id}"]`); if (e) { e.classList.add('on'); e.parentNode.append(e); } info(); } }
    function paint(m, k, old) {
      const segs = svg('g', {}), text = svg('g', {}), mix = (a, b) => a + (b - a) * k;
      if (old && k < 1) old.forEach((o, id) => { if (m.has(id)) return; const p = svg('path', { class: 's', d: arc(o) }); p.style.fill = tint(o); p.style.opacity = Math.max(0, 1 - k * 2.2); segs.append(p); });
      m.forEach((s, id) => { const o = old && old.get(id), from = o || (old ? { a0: (s.a0 + s.a1) / 2 - .001, a1: (s.a0 + s.a1) / 2 + .001, r0: s.r0, r1: s.r1 } : { a0: -Math.PI / 2, a1: -Math.PI / 2, r0: s.r0 * .7, r1: s.r1 * .7 }), t = k < 1 ? Object.assign({}, s, { a0: mix(from.a0, s.a0), a1: mix(from.a1, s.a1), r0: mix(from.r0, s.r0), r1: mix(from.r1, s.r1) }) : s;
        const p = svg('path', { class: 's' + (id === sel ? ' on' : ''), d: arc(t), 'data-w': id, tabindex: k < 1 ? -1 : 0, role: 'button', 'aria-label': [S.ix.num[id] && 'Number ' + S.ix.num[id], shownName(id), s.more ? plural(s.more, 'child', 'children') : ''].filter(Boolean).join(', ') }); p.style.fill = tint(s); if (!o && old) p.style.opacity = k;
        if (k === 1) { p.addEventListener('click', () => pick(s)); p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(s); } }); const l = label(s); if (l) text.append(l); if (s.more) { const a = (s.a0 + s.a1) / 2, d = svg('circle', { cx: xy(a, s.r1 - 5)[0], cy: xy(a, s.r1 - 5)[1], r: 2.4 }); d.style.fill = s.d ? 'var(--ink)' : '#fff'; d.style.pointerEvents = 'none'; text.append(d); } } segs.append(p); });
      const on = segs.querySelector('.on'); if (on) segs.append(on); if (k === 1 && !calm()) text.style.animation = 'fade .25s'; W.replaceChildren(segs, text, hub(old ? mix(old.hub, m.hub) : m.hub));
    }
    function go(fast) {
      cancelAnimationFrame(raf); const m = layout(), old = shown.size ? shown : null; shown = m; info(); if (fast || calm()) return paint(m, 1); const t0 = performance.now(), T = old ? 460 : 620;
      const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / T)); paint(m, k < 1 ? 1 - Math.pow(1 - k, 3) : 1, old); if (k < 1 && W.isConnected) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    }
    function info() {
      const id = sel && P(sel) ? sel : null; if (!id) { foot.replaceChildren(h('span', { cls: 't' }, h('b', {}, plural(shown.size, 'person', 'people') + ' in this wheel'), h('small', {}, 'Tap a name to go deeper. Tap the middle to come back.'))); return; }
      const mine = me().personId && me().personId !== id && P(me().personId) ? rel(me().personId, id) : null, sp = Core.spousesOf(S.ix, id).map(first), k = kidsOf(id).length;
      foot.replaceChildren(face(id, 24), h('span', { cls: 't' }, h('b', {}, (S.ix.num[id] ? S.ix.num[id] + '  ' : '') + shownName(id)), h('small', {}, [mine && 'Your ' + mine.short.toLowerCase(), sp.length && 'married to ' + sp.join(', '), k && plural(k, 'child', 'children')].filter(Boolean).map((x, i) => i ? x : cap(x)).join(' · '))), btn('Page', () => openPerson(id, foot.querySelector('.face')), 'main small'));
    }
    const ro = new ResizeObserver(() => { const w = W.clientWidth, hh = W.clientHeight, k = w + 'x' + hh; if (!w || !hh || k === size) return; const fresh = !size; size = k; R = Math.min(w, hh) / 2 - 8; W.setAttribute('viewBox', `${-w / 2} ${-hh / 2} ${w} ${hh}`); go(!fresh); }); ro.observe(W);
    again = () => { if (!W.isConnected) return; if (root && !P(root)) root = null; shown = new Map(shown); go(true); };
  }
  const shownName = id => shown(P(id));

  /* ---------- homes: one card for each couple or parent, with the children ---------- */
  function homes(main) {
    const ix = S.ix, lead = u => { const l = [u.a, u.b].filter(x => x && ix.num[x]); return l.sort((a, b) => numKey(a) < numKey(b) ? -1 : 1)[0]; }, all = Object.values(ix.u).filter(u => (u.a || u.b) && (u.kids.length || u.a && u.b));
    const isMain = u => ix.main && u.id === ix.main.id, key = u => isMain(u) ? '' : lead(u) ? '1' + numKey(lead(u)) : '2' + (P(u.a || u.b).name), list = all.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0), homeOf = {}; list.forEach(u => [u.a, u.b].forEach(x => { if (x && !homeOf[x]) homeOf[x] = u.id; }));
    const spot = id => { const e = document.getElementById('home-' + id); if (!e) return; e.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); };
    const one = (id, r) => h('button', { type: 'button', cls: P(id).deceased ? 'late' : '', onclick: e => openPerson(id, e.currentTarget.querySelector('.face')) }, face(id, r), h('b', {}, shownName(id)));
    const card = u => { const l = lead(u), ps = [u.a, u.b].filter(Boolean).sort((a, b) => (b === l) - (a === l)); return h('article', { cls: 'homecard', id: 'home-' + u.id, style: { '--c': l ? color(l) : 'var(--gold)' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, l ? h('span', { cls: 'pill', style: { '--c': color(l), '--cn': ONC } }, ix.num[l]) : null, h('h2', { style: { flex: 1, fontSize: '19px' } }, isMain(u) ? 'Where it begins' : ps.map(first).join(' and ')), u.kids.length ? h('span', { cls: 'note' }, plural(u.kids.length, 'child', 'children')) : null), h('div', { cls: 'couple' }, ps.map(id => one(id, 31))),
      u.kids.length ? h('div', { cls: 'kids' }, u.kids.map(k => { const to = homeOf[k.id]; return h('button', { type: 'button', 'data-home': to || null, cls: P(k.id).deceased ? 'late' : '', 'aria-label': shownName(k.id) + (to ? ', go to their home' : ''), onclick: e => { buzz(6); if (to) spot(to); else openPerson(k.id, e.currentTarget.querySelector('.face')); } }, face(k.id, 23), h('span', {}, first(k.id)), to && h('small', { style: { color: 'var(--link)', fontWeight: 700 } }, 'Own home')); })) : null); };
    const row = ix.main ? ix.main.kids.map(k => k.id) : []; main.append(h('div', { cls: 'wheel', style: { display: 'block', paddingTop: '56px' } }, bar(), h('div', { cls: 'scroll', style: { height: '100%', paddingTop: '6px' } }, h('div', { cls: 'jump' }, row.map(id => h('button', { type: 'button', style: { '--c': color(id) }, onclick: () => spot(homeOf[id] || (Core.home(ix, id) || {}).id) }, ix.num[id] + ' ' + first(id)))), h('div', { cls: 'homes' }, list.map(card)))));
    again = () => { const s = main.querySelector('.scroll'), y = s ? s.scrollTop : 0; main.replaceChildren(); homes(main); const n = main.querySelector('.scroll'); if (n) n.scrollTop = y; };
  }

  /* ---------- a show that plays by itself: for one person, or for the whole family ---------- */
  function show(slides, o) {
    o = o || {}; let i = 0, on = o.auto !== false, t = 0, last = 0, raf = 0, hold = false; const LONG = 6500, body = h('div', { cls: 'slide' }), bars = h('div', { style: { display: 'flex', gap: '4px', padding: '10px 12px 0' } }, slides.length <= 60 ? slides.map(() => h('i', { style: { flex: 1, height: '4px', borderRadius: '2px', background: '#ffffff4d', overflow: 'hidden' } }, h('b', { style: { display: 'block', height: '100%', width: 0, background: 'var(--gold)' } }))) : null), n = h('span', { style: { alignSelf: 'center', fontSize: '18px', whiteSpace: 'nowrap' } });
    const fill = () => [...bars.children].forEach((b, j) => b.firstChild.style.width = j < i ? '100%' : j > i ? 0 : on ? Math.min(100, t / LONG * 100) + '%' : '100%');
    const go = d => { const k = i + d; if (k < 0 || k >= slides.length) { if (k >= slides.length) { on = false; label(); fill(); } return; } i = k; t = 0; body.replaceChildren(); add(body, [slides[i]()]); if (!calm()) [...body.children].forEach((c, j) => c.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 90 * j, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); n.textContent = `${i + 1} of ${slides.length}`; fill(); };
    const play = h('button', { cls: 'btn', onclick: () => { if (i === slides.length - 1 && !on) { i = -1; go(1); } on = !on; label(); fill(); } }), label = () => { play.replaceChildren(icon(on ? 'pause' : 'play'), h('span', { cls: 'lbl' }, on ? 'Pause' : 'Play')); play.setAttribute('aria-label', on ? 'Pause' : 'Play'); }; label();
    const tick = now => { if (!el.isConnected) return; if (on && !hold && document.visibilityState === 'visible') { t += Math.min(100, now - (last || now)); if (t >= LONG) go(1); fill(); } last = now; raf = requestAnimationFrame(tick); };
    const key = e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') go(-1); }, el = h('section', { cls: 'screen show', role: 'dialog', 'aria-label': 'Slideshow' }, bars, body, h('footer', {}, h('button', { cls: 'btn', 'aria-label': 'Back', onclick: () => go(-1) }, icon('back')), n, h('button', { cls: 'btn', 'aria-label': 'Next', onclick: () => go(1) }, icon('next')), play, h('button', { cls: 'btn', 'aria-label': 'Close', onclick: () => pop(it) }, icon('close'))));
    const it = pushEl(el, { gone: () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } });
    let down = 0; body.addEventListener('pointerdown', () => { hold = true; down = Date.now(); }); const up = e => { if (!hold) return; hold = false; if (e.type === 'pointerup' && Date.now() - down < 300) go(e.clientX < innerWidth * .3 ? -1 : 1); }; body.addEventListener('pointerup', up); body.addEventListener('pointercancel', up);
    addEventListener('keydown', key); try { const q = el.requestFullscreen && el.requestFullscreen(); q && q.catch(() => { }); } catch (e) { } go(0); raf = requestAnimationFrame(tick);
  }
  /* Everyone in the room sees a big screen. ok(person, field) or ok(null, photo or story) says what a show may use: only what is for the whole family,
     unless the reader says that everyone watching may see the rest too. */
  /* The family of a wife or husband: our family sees at most their names, so their photos and details are not for everyone, also when this reader may see them */
  let side = {}; const theirSide = id => { const ix = S.ix, m = ix.main; if (!m || me().role === 'guest' || S.data.settings.kinSees === 'all') return false;
    if (side.ix !== ix) { const s = Core.bloodSet(ix, [...m.kids.map(k => k.id), m.a, m.b].filter(Boolean)); Object.keys(s).forEach(x => Core.spousesOf(ix, x).forEach(y => { s[y] = 1; })); Object.keys(s).forEach(x => Core.kidsOf(ix, x).forEach(k => { s[k.id] = 1; })); side = { ix, s }; } return !side.s[id] && !!(ix.birth[id] || ix.step[id] || ix.own[id]); };
  const limited = x => !!(x.lim || x.toMe || x.vis && x.vis !== 'F' || (x.not || []).length || (x.people || []).some(theirSide));
  const forAll = (id, f) => { if (!id) return !limited(f); const p = P(id); if (p.part || p.hidden || theirSide(id)) return false; if (f === 'photo') { const x = p.photo && S.data.photos.find(z => z.id === p.photo); return !!x && !limited(x); } return !(p.lim || []).includes(f); };
  const sface = (id, r, ok) => face(id, r, !ok(id, 'photo'));
  function room(items, go) {
    const n = items.filter(limited).length; if (!n) return go(forAll);
    sheet('Who is watching?', it => [h('p', {}, `${plural(n, 'photo or story here is', 'photos or stories here are')} not for the whole family. Photos of children, for example.`), h('div', { cls: 'btns fill' }, btn('Others too: leave them out', () => { pop(it); go(forAll); }, 'main'), btn('Only people who may see them', () => { pop(it); go(() => true); }))]);
  }
  const big = (id, ok) => h('div', { cls: P(id).deceased ? 'late' : '', style: { display: 'grid', justifyItems: 'center', gap: '.3em' } }, sface(id, 0, ok), h('b', {}, shownName(id)));
  const photoSlide = x => () => { const im = h('img', { cls: 'full', alt: capOf(x) }); full(x.id).then(u => { if (!u) return; im.src = u; if (!calm()) im.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], { duration: 7000, fill: 'forwards' }); }).catch(() => { }); return [h('div', { style: { overflow: 'hidden', borderRadius: '18px', maxWidth: '100%' } }, im), h('p', {}, [capOf(x) || x.people.filter(P).slice(0, 4).map(first).join(', '), x.year].filter(Boolean).join(', '))]; };
  function familyShow() { if (!S.ix.main) return toast('Add the family first.'); room(S.data.photos.filter(x => x.kind === 'photo'), playFamily); }
  function playFamily(ok) {
    const ix = S.ix, u = ix.main, pair = ids => h('div', { style: { display: 'flex', gap: '1.4em', justifyContent: 'center', flexWrap: 'wrap' }, cls: 'pair' }, ids.map(x => big(x, ok))), sl = [], used = new Set(people().map(p => p.photo)), gens = Math.max(1, ...Object.values(ix.num).map(x => x.split('.').length)) + 1;
    sl.push(() => [mark(), h('h2', {}, S.data.settings.appName), h('p', {}, `${plural(people().length, 'person', 'people')} · ${plural(gens, 'generation', 'generations')}`)]); const ps = [u.a, u.b].filter(Boolean); if (ps.length) sl.push(() => [pair(ps), h('p', {}, `Parents of ${plural(u.kids.length, 'child', 'children')}`)]);
    u.kids.forEach(k => { const id = k.id, sp = Core.spousesOf(ix, id), ks = Core.kidsOf(ix, id).map(x => x.id); sl.push(() => [h('span', { cls: 'pill', style: { '--c': '#fff', '--cn': '#14261f', fontSize: '22px', lineHeight: '34px', borderRadius: '17px', padding: '0 14px' } }, ix.num[id]), pair([id, ...sp]), ks.length ? h('div', { cls: 'little' }, ks.map(x => h('span', {}, sface(x, 30, ok), h('small', {}, first(x))))) : h('p', {}, Core.sentence(ix, id))]); });
    S.data.photos.filter(x => x.kind === 'photo' && ok(null, x) && !(used.has(x.id) && x.people.length < 2)).sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.at - b.at).slice(0, 40).forEach(x => sl.push(photoSlide(x)));
    const ev = Core.upcoming(ix, Core.today(Date.now(), -new Date().getTimezoneOffset()), 60).filter(e => e.kind !== 'remembrance' && (e.kind !== 'birthday' || ok(e.ids[0], 'birth'))).slice(0, 4); if (ev.length) sl.push(() => [h('h2', {}, 'Coming up'), ev.map(e => h('p', {}, h('b', {}, e.ids.map(first).join(' and ')), ` · ${e.kind === 'birthday' ? 'birthday' : 'anniversary'} on ${e.t.d} ${Core.MON[e.t.m - 1]}`))]);
    sl.push(() => [mark(), h('h2', {}, 'This is our family'), h('p', {}, 'May it always stay together.')]); show(sl);
  }

  /* ---------- the quiz ---------- */
  const any = l => l[Math.floor(Math.random() * l.length)], mixUp = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function questions(n) {
    const ix = S.ix, ppl = people().filter(p => !p.part), out = [], used = new Set(), ln = lang(), deep = id => (ix.num[id] || '').split('.').length, names = (id, g, but) => mixUp(ppl.filter(p => p.id !== id && p.id !== but && p.gender === g && p.name !== P(id).name)).sort((a, b) => Math.abs(deep(a.id) - deep(id)) - Math.abs(deep(b.id) - deep(id))).slice(0, 3).map(p => p.name);
    const make = {
      rel() { for (let t = 0; t < 40; t++) { const a = any(ppl).id, b = any(ppl).id; if (a === b) continue; const r = rel(a, b); if (!r || r.steps.length > 4 || r.steps.length < 2) continue; const wrong = new Set(); for (let k = 0; k < 90 && wrong.size < 3; k++) { const c = any(ppl), d = any(ppl); if (c.id === d.id || d.gender !== P(b).gender) continue; const w = rel(c.id, d.id); if (w && w.steps.length < 5 && w.short !== r.short) wrong.add(cap(w.short)); } if (wrong.size < 3) continue; return { key: 'r' + a + b, pic: [a, b], q: `Who is ${first(b)} to ${first(a)}?`, yes: cap(r.short), no: [...wrong], after: `${first(b)} is ${first(a)}’s ${r.full}.` }; } },
      photo() { const l = ppl.filter(p => p.photo); if (l.length < 3) return; const p = any(l), no = names(p.id, p.gender); if (no.length < 3) return; return { key: 'p' + p.id, pic: [p.id], q: 'Who is this?', yes: p.name, no, after: Core.sentence(ix, p.id) }; },
      eldest() { const l = Object.values(ix.u).filter(u => u.kids.length > 2 && (u.a || u.b)); if (!l.length) return; const u = any(l), k = u.kids.map(x => x.id), i = Math.random() < .6 ? 0 : k.length - 1, yes = first(k[i]), no = mixUp(k.filter((x, j) => j !== i && first(x) !== yes)).slice(0, 3).map(first); if (no.length < 2) return; return { key: 'e' + u.id + i, pic: [u.a, u.b].filter(Boolean), q: `Who is the ${i ? 'youngest' : 'eldest'} child of ${[u.a, u.b].filter(Boolean).map(first).join(' and ')}?`, yes, no }; },
      child() { const l = ppl.filter(p => (Core.parentsOf(ix, p.id)).length); if (!l.length) return; const p = any(l), par = Core.parentsOf(ix, p.id), f = par.find(x => P(x).gender === 'm') || par[0], w = f === par[0] && P(f).gender === 'f' ? 'mother' : 'father', no = names(f, P(f).gender, p.id); if (no.length < 3) return; return { key: 'c' + p.id, pic: [p.id], q: `Who is the ${w} of ${p.name}?`, yes: first(f), no }; },
      count() { const l = Object.values(ix.u).filter(u => u.a && u.b && u.kids.length); if (l.length < 3) return; const u = any(l), k = u.kids.length, no = mixUp([k - 2, k - 1, k + 1, k + 2].filter(x => x > 0)).slice(0, 3); return { key: 'n' + u.id, pic: [u.a, u.b], q: `How many children do ${first(u.a)} and ${first(u.b)} have?`, yes: String(k), no: no.map(String) }; },
      word() { if (!ln) return; const i = Core.LANGS.indexOf(ln), NM = { F: 'father', M: 'mother', S: 'son', D: 'daughter', H: 'husband', W: 'wife', Be: 'elder brother', By: 'younger brother', B: 'brother', Ze: 'elder sister', Zy: 'younger sister', Z: 'sister' }, w = k => S.data.settings.words[ln + '|' + k] || Core.WORDS[k][i], l = Object.keys(Core.WORDS).filter(w), k = any(l), no = [...new Set(mixUp(l).map(w).filter(x => x !== w(k)))].slice(0, 3); return { key: 'w' + k, pic: [], q: `What is the ${ln} word for ${k.split(' ').map(x => NM[x]).join('’s ')}?`, yes: w(k), no }; }
    }, kinds = ['rel', 'child', 'eldest', 'rel', 'photo', 'count', 'word', 'rel'];
    for (let t = 0; out.length < n && t < n * 12; t++) { const q = make[kinds[t % kinds.length]](); if (!q || used.has(q.key)) continue; used.add(q.key); q.opts = mixUp([q.yes, ...q.no]); out.push(q); } return mixUp(out);
  }
  function quiz() {
    let qs = questions(8), i = 0, res = []; if (qs.length < 3) return toast('Add a few more people first. Then the quiz can ask about them.');
    const it = screen('Family quiz', () => i >= qs.length ? end() : ask1());
    function ask1() {
      const q = qs[i], o = h('div', { cls: 'opts' }), after = h('p', { role: 'status', style: { textAlign: 'center', minHeight: '1.4em' } }), next = btn(i === qs.length - 1 ? 'See the result' : 'Next', () => { i++; it.draw(); }, 'main'); next.hidden = true;
      q.opts.forEach(x => o.append(h('button', { type: 'button', onclick: e => { if (q.done) return; q.done = true; const ok = x === q.yes; res.push(ok); buzz(ok ? 14 : 40); e.currentTarget.classList.add(ok ? 'right' : 'wrong'); if (!ok) [...o.children].find(b => b.textContent === q.yes).classList.add('right'); after.textContent = (ok ? 'Right! ' : 'It is ' + q.yes + '. ') + (q.after || ''); next.hidden = false; next.focus({ preventScroll: true }); dots(); } }, x)));
      const d = h('div', { cls: 'dots', 'aria-label': `Question ${i + 1} of ${qs.length}` }), dots = () => d.replaceChildren(...qs.map((x, j) => h('i', { cls: j < res.length ? res[j] ? 'y' : 'n' : j === i ? 'c' : '' }))); dots();
      return h('div', { cls: 'wrap quiz tabin' }, d, q.pic.length ? h('div', { cls: 'qpic' }, q.pic.map(x => q.q === 'Who is this?' ? face(x, 80) : h('span', { cls: P(x).deceased ? 'late' : '' }, face(x, 46)))) : null, h('h2', {}, q.q), o, after, next);
    }
    function end() {
      const n = res.filter(Boolean).length, best = Math.max(n, +own('quizBest') || 0); own('quizBest', String(best)); const say = n === qs.length ? 'Perfect. You know everyone!' : n >= qs.length * .7 ? 'Very good. You know your family well.' : n >= qs.length * .4 ? 'Not bad. Look around the tree and try again.' : 'A good reason to look around the tree.';
      return h('div', { cls: 'wrap quiz tabin', style: { textAlign: 'center' } }, h('div', { cls: 'dots' }, res.map(x => h('i', { cls: x ? 'y' : 'n' }))), h('h1', { style: { fontSize: '44px' } }, `${n} of ${qs.length}`), h('p', {}, say), h('p', { cls: 'note' }, `Your best on this phone: ${best} of 8`), h('div', { cls: 'btns fill' }, btn('Play again', () => { qs = questions(8); i = 0; res = []; it.draw(); }, 'main'), !CFG.demo && wa('Challenge on WhatsApp', '', `I got ${n} of ${qs.length} in our family quiz. Can you do better? Open the Family Tree app, Home, Family quiz.`)));
    }
  }

  /* ---------- a question for the family, a new one every week ---------- */
  const ASK = ['What is your earliest memory of your parents’ home?', 'What did your father teach you that you still use?', 'What did your mother cook that nobody else can make?', 'How did your parents choose your name?', 'What was school like for you?', 'Which festival do you remember best, and why?', 'What was your first job, and what did it pay?', 'How did you meet your husband or wife?', 'What do you remember about your wedding day?', 'Which journey will you never forget?', 'What games did you play as a child?', 'Who was the funniest person in the family?', 'What was your village or street like when you were small?', 'What is the bravest thing someone in our family has done?', 'Which advice from your grandparents do you still follow?', 'What was the hardest year for the family, and how did you get through it?', 'What did you do with your first salary?', 'Which teacher or elder shaped your life?', 'What do you remember about the day your first child was born?', 'What was your favourite meal as a child?', 'What did the family do together in the evenings, before phones?', 'What is one thing you want the children of this family to know?', 'What dua or saying did your elders repeat most?', 'Which object in your home has a story behind it?', 'What was Ramadan or a feast day like in your childhood?', 'What would you like the family to do together this year?'];
  const week = () => Math.floor((Date.now() - 3456e5) / 6048e5), question = k => ASK[((week() + (k || 0)) % ASK.length + ASK.length) % ASK.length];
  function weekly() {
    const q = question(), got = S.data.stories.filter(s => s.title === q), meId = me().personId; return h('article', { cls: 'box' }, h('b', { style: { color: 'var(--link)' } }, 'This week’s question'), h('h2', {}, q), got.length ? h('button', { cls: 'item', style: { border: 0, padding: 0, minHeight: '48px' }, onclick: () => storyList(q, got) }, h('span', { cls: 't' }, plural(got.length, 'answer', 'answers') + ' so far'), icon('next')) : null,
      h('div', { cls: 'btns fill' }, meId && !S.as && btn('Write my answer', () => editStory(meId, null, q), 'main', 'edit'), !CFG.demo && wa('Ask on WhatsApp', '', `This week’s family question: ${q}\nPlease write your answer in the Family Tree app, on Home.`)));
  }

  /* ---------- what is still missing ---------- */
  function gaps() {
    const F = [['photo', 'photo'], ['birth', 'birth date'], ['town', 'town'], ['work', 'work or school']], l = sorted().filter(p => !p.part && !p.deceased && canEdit(p.id) === 'yes').map(p => ({ id: p.id, miss: F.filter(f => !p[f[0]] && !(f[0] === 'work' && p.education)).map(f => f[1]) })), all = l.length * F.length, no = l.reduce((a, x) => a + x.miss.length, 0);
    return { list: l.filter(x => x.miss.length), pct: all ? Math.round((all - no) / all * 100) : 100, n: l.length };
  }
  function missing() { screen('What is missing', () => { const g = gaps(); let lim = 60; const box = h('div', { cls: 'list' }), draw = () => box.replaceChildren(...g.list.slice(0, lim).map(x => row(x.id, 'No ' + x.miss.join(', '), () => editPerson(x.id), icon('edit'))), g.list.length > lim ? btn('Show more', () => { lim += 100; draw(); }) : ''); draw(); return h('div', { cls: 'wrap' }, h('p', {}, `${g.pct}% of the basic details are filled in for the ${plural(g.n, 'person', 'people')} you look after.`), h('div', { cls: 'meter' }, h('i', { style: { width: g.pct + '%' } })), g.list.length ? box : h('p', {}, 'Nothing is missing. Well done!')); }, { live: true }); }
  function gapCard() { if (S.as) return null; const g = gaps(); if (g.n < 2 || g.pct > 92) return null; return h('button', { cls: 'item', onclick: missing }, h('span', { cls: 't' }, h('b', {}, `The basics are ${g.pct}% filled in`), h('span', { cls: 'meter', style: { display: 'block', margin: '6px 0' } }, h('i', { style: { width: g.pct + '%' } })), h('small', {}, 'See whose photo, birth date or town is missing')), icon('next')); }
  const plays = () => h('div', { cls: 'plays' }, h('button', { type: 'button', cls: 'play', onclick: familyShow }, icon('play'), h('span', {}, h('b', {}, 'Family show'), h('br'), h('small', {}, 'Plays by itself'))), h('button', { type: 'button', cls: 'play', style: { '--p1': 'light-dark(#a3552a,#7d4120)', '--p2': 'light-dark(#5e2c12,#3f1d0b)' }, onclick: quiz }, icon('quiz'), h('span', {}, h('b', {}, 'Family quiz'), h('br'), h('small', {}, own('quizBest') ? `Best: ${own('quizBest')} of 8` : '8 questions'))));
  return { bar, wheel, homes, forAll, again: () => again(), show, room, face: sface, photoSlide, familyShow, quiz, weekly, gapCard, plays, missing, questions, state: () => ({ root, sel }), reset: () => { root = sel = null; } };
})();
