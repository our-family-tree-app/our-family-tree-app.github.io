/* The tree: works out where everybody stands, draws it, and handles zoom, drag and taps. */
const Tree = (() => {
  let view, world, lines, nodesEl = new Map(), extra = [], pos, box, z = 1, tx = 0, ty = 0, sizeKey = '', wide, fly = 0, lineKey = '', begun = false;
  const RB = 34, RS = 28, RP = 29; /* the one in front, a husband or wife, the parents. Those in a row: as large as the row allows */

  let pen, fam; /* how wide a name will be, so that a long one gets room instead of being cut */
  function nameW(id, big) { const p = P(id); if (!p) return 0; if (!pen) { pen = document.createElement('canvas').getContext('2d'); fam = getComputedStyle(document.body).fontFamily; } const f = (big ? '700 12.5px ' : '400 13px ') + fam; if (pen._f !== f) pen.font = pen._f = f; return pen.measureText(shown(p)).width; }
  const longName = (id, w) => nameW(id, true) > w - 5 ? 16 : 0; /* a second line under a parent, wife or husband */
  const grow = (id, w) => { const n = nameW(id, true); return Math.max(1, (n > w - 5 ? 1.5 * w : w - 4) / Math.max(n, 1)); }; /* how much the letters may grow when the tree is small */

  /* which row to show, and which branches must be open, for the person in focus */
  function plan(focus) {
    const ix = S.ix, main = ix.main;
    const line = id => { const l = [id]; while (ix.via[l[0]]) l.unshift(ix.via[l[0]]); return l; };
    if (!focus) return { unit: S.root && ix.u[S.root] || main, chain: null };
    if (ix.num[focus]) return { unit: main, chain: line(focus) };
    const hm = Core.home(ix, focus), alone = !hm || (!hm.a && !hm.b && hm.kids.length < 2);
    if (main && (main.a === focus || main.b === focus) && (alone || hm.kids.length < 2)) return { unit: main, chain: [] };
    if (alone) { const s = Core.spousesOf(ix, focus).find(x => ix.num[x]); if (s) return { unit: main, chain: line(s) }; }
    if (hm && !alone) return { unit: hm, chain: [focus] };
    const u = Core.unitsOf(ix, focus).find(u => u.kids.length) || Core.unitsOf(ix, focus)[0]; if (u) { const s = Core.partner(u, focus), sh = s && Core.home(ix, s); return sh && sh.kids.length ? { unit: sh, chain: [s] } : { unit: u, chain: [] }; }
    return { unit: { id: 'x', a: null, b: null, kids: [{ id: focus, type: 'birth' }], src: {} }, chain: [focus] };
  }
  function relatives(f) {
    const ix = S.ix, s = new Set([f]); if (!f) return s;
    Core.parentsOf(ix, f).forEach(x => { s.add(x); Core.parentsOf(ix, x).forEach(y => s.add(y)); });
    Core.siblingsOf(ix, f).forEach(x => s.add(x)); Core.spousesOf(ix, f).forEach(x => s.add(x)); Core.kidsOf(ix, f).forEach(k => s.add(k.id)); return s;
  }

  function layout(unit, W) {
    const ix = S.ix, focus = S.focus, lit = relatives(focus), placed = new Set(), inRow = new Set(), edges = [], count = unit.kids.length;
    const pitchOf = (n, ends) => W < 600 ? Math.max(44, Math.min(84, (W - 8) / Math.max(n, 1), (W - 8 - ends) / Math.max(n - 1, 1))) : Math.max(76, Math.min(104, (W - 60) / Math.max(n, 1)));
    const max = W < 600 ? Math.max(4, Math.floor((W - 8) / 44)) : Math.max(10, Math.floor((W - 60) / 76)), relRow = !!focus, lvH = 16;
    (function seen(kids) { kids.forEach(k => { inRow.add(k.id); if (S.open.has(k.id)) seen(Core.kidsOf(ix, k.id)); }); })(unit.kids);
    const col = id => color(id);

    function row(kids, depth) {
      kids = kids.filter(k => !placed.has(k.id)); kids.forEach(k => placed.add(k.id));
      const out = { items: [], top: {}, links: [] }, opened = kids.filter(k => S.open.has(k.id)), n = kids.length; if (!n) return null;
      const nw = kids.map(k => nameW(k.id)), tight = W < 600 && n > 8 && nw.some(w => w > pitchOf(n, 0) * 2 - 6), per = opened.length <= 1 && (n > max || tight) ? Math.ceil(n / Math.ceil(n / Math.min(n - 1, Math.max(4, max - 1)))) : n, rows = Math.ceil(n / per);
      const room = Math.min(132, pitchOf(Math.min(per, max), 0) * 2 - 6), end = f => Math.max(0, ...nw.filter((w, i) => f(i % per)).map(w => Math.min(w, room) / 2 + 4)), e0 = end(i => !i), e1 = end(i => i === per - 1);
      const pitch = pitchOf(Math.min(per, max), e0 + e1), R = pitch >= 76 ? 27 : pitch >= 60 ? 24 : pitch >= 50 ? 21 : 19, alt = pitch < 74 || pitch < 105 && nw.some(w => w > pitch - 5), lw = alt ? Math.min(pitch * 2 - 6, 132) : pitch - 1, big = alt && pitch >= 58 ? 13 : 12, two = alt && nw.some(w => w * big / 13 > lw - 3) ? 1 : 0, lvl = lvH * (1 + two), labH = (alt ? 31 + two * 32 : 14) + (relRow && kids.some(k => lit.has(k.id)) ? (alt ? 26 : 14) : 0), quiet = focus && kids.some(k => k.id === focus), rowH = R + 4 + labH + (quiet ? 4 : 32), blocks = {}; opened.forEach(k => blocks[k.id] = person(k.id, depth));
      const half = (Math.min(per, n) - 1) * pitch / 2, xs = []; let prev = -pitch, right = -1e9;
      if (opened.length > 1) { kids.forEach((k, i) => { let x = prev + pitch; const b = blocks[k.id]; if (b) { x = Math.max(x, right + 26 - b.x0); right = x + b.x1; } xs.push(x); prev = x; }); const c = (xs[0] + xs[n - 1]) / 2; for (let i = 0; i < n; i++) xs[i] -= c; }
      else for (let i = 0; i < n; i++) xs.push((i % per) * pitch - half + (Math.floor(i / per) % 2 ? 0 : 0));
      const step = rowH + 52, last = (rows - 1) * step + rowH;
      /* in a tight row, neighbours who are the same to this person share one label: "Younger brothers" */
      const run = {}, tag = k => k && lit.has(k.id) && k.id !== focus && !blocks[k.id] ? short(rel(focus, k.id)) : ''; if (relRow) for (let i = 0, j; i < n; i = j) { const t = tag(kids[i]); for (j = i + 1; j < n && t && j % per && tag(kids[j]) === t; j++); if (j - i > 1 && (alt || t.length * 6.7 > pitch - 4)) { for (let q = i; q < j; q++) run[kids[q].id] = 1; out.items.push({ band: /wife$/.test(t) ? t.replace(/wife$/, 'wives') : /child$/.test(t) ? t + 'ren' : t + 's', x: (xs[i] + xs[j - 1]) / 2, y: Math.floor(i / per) * step + R + (alt ? 38 + two * 32 : 22), w: xs[j - 1] - xs[i] + pitch - 10 }); } }
      kids.forEach((k, i) => {
        const r = Math.floor(i / per), y = r * step, x = xs[i], op = blocks[k.id]; out.top[k.id] = [x, y - R - 9, r];
        if (op) {
          const wB = op.x1 - op.x0, wR = 2 * half + pitch; let s = 0;
          if (opened.length === 1) s = wB <= wR ? Math.min(Math.max(0, -wR / 2 - x - op.x0), wR / 2 - x - op.x1) : -(op.x0 + op.x1) / 2 - x;
          const by = last + 32 + RB + 9; op.items.forEach(it => out.items.push(Object.assign({}, it, { x: it.x + x + s, y: it.y + by }))); op.links.forEach(l => out.links.push(shift(l, x + s, by)));
          out.items.push({ slot: k.id, x, y: y - R - 9 }); const mid = last + 8;
          /* when others stand below in the same column, the line goes between them, never through somebody else */
          const g = x + (s > 0 || !s && i % per < per - 1 ? 1 : -1) * pitch / 2, yb = (r + 1) * step - 47, round = kids.some((q, j) => j > i && j % per === i % per) ? [[x, yb], [g, yb], [g, mid]] : [[x, mid]];
          out.links.push({ pts: [[x, y - R - 9], ...round, [x + s, mid], [x + s, by - RB]], id: k.id, open: true, lit: k.id === focus });
          out.y1 = Math.max(out.y1 || 0, by + op.y1); out.x0 = Math.min(out.x0 || 0, x + s + op.x0); out.x1 = Math.max(out.x1 || 0, x + s + op.x1);
        } else out.items.push({ id: k.id, x, y, r: R, row: true, w: pitch - 1, lw, f: big, fm: two ? 0 : Math.max(1, (lw - 3) / (nw[i] * big / 13)), hw: Math.max(pitch / 2, alt ? Math.min(nw[i] + 6, lw) / 2 : 0), lv: alt && i % per % 2 ? lvl : 0, li: alt ? lvl - (i % per % 2 ? lvl : 0) : 0, alt, two, grp: !!run[k.id], ct: R + 4 + labH + 2, kids: quiet ? 0 : Core.kidsOf(ix, k.id).length, type: k.type });
      });
      const a0 = Math.max(pitch / 2, alt ? e0 : 0) + (rows > 1 ? 3 : 0), a1 = Math.max(pitch / 2, alt ? e1 : 0); out.x0 = Math.min(out.x0 || 0, Math.min(...xs) - a0); out.x1 = Math.max(out.x1 || 0, Math.max(...xs) + a1); out.y1 = Math.max(out.y1 || 0, last); out.kids = kids; out.R = R; out.rail = Math.min(...xs) - a0 + 1; return out;
    }
    const shift = (l, dx, dy) => Object.assign({}, l, { pts: l.pts.map(p => [p[0] + dx, p[1] + dy]) });
    /* lines from a point above the row to every child of one family unit */
    function drops(r, unitOf, from, up, u, n) {
      const R = r.R;
      r.kids.forEach(k => { if (unitOf(k) !== u) return; const t = r.top[k.id], bus = -R - 9 - 14 - n * 7, by = t[2] ? t[1] - 14 : bus;
        const pts = t[2] ? [[from, up], [from, bus], [r.rail, bus], [r.rail, by], [t[0], by], [t[0], t[1] + 9]] : [[from, up], [from, bus], [t[0], bus], [t[0], t[1] + 9]];
        r.links.push({ pts, id: k.id, dash: k.type !== 'birth', lit: !!focus && (k.id === focus || u.a === focus || u.b === focus) }); });
    }
    function person(id, depth) {
      const more = longName(id, 124), o = { items: [{ id, x: 0, y: 0, r: RB, big: true, w: 96, lw: 124, fm: grow(id, 124), lv: 0, ct: RB + 21 + more + (relRow && lit.has(id) && id !== focus ? 17 : 0), kids: Core.kidsOf(ix, id).length, opened: true }], links: [], x0: -62, x1: 62, y1: RB + 52 + more }, us = Core.unitsOf(ix, id), at = {}; let i = 0;
      us.forEach(u => { const s = Core.partner(u, id); if (!s) { at[u.id] = 0; return; }
        if (placed.has(s) || inRow.has(s)) { edges.push({ link: [id, s], unit: u }); at[u.id] = 0; return; }
        const x = (i % 2 ? -1 : 1) * (122 * (Math.floor(i / 2) + 1)); i++; placed.add(s);
        o.items.push({ id: s, x, y: 0, r: RS, big: true, w: 90, lw: 118, fm: grow(s, 118), lv: 6, ct: 0 }); o.links.push({ pts: [[0, 0], [x, 0]], lit: id === focus || s === focus, dash: u.src.status === 'divorced', id }); at[u.id] = x > 0 ? x - 61 : x + 61;
        o.x0 = Math.min(o.x0, x - 56); o.x1 = Math.max(o.x1, x + 56); });
      const all = Core.kidsOf(ix, id), r = row(all, depth + 1);
      if (r) {
        const used = us.filter(u => r.kids.some(k => k.unit === u)), y = RB + 38 + more + (relRow && id !== focus ? 14 : 0) + 24 + used.length * 7 + r.R + 14, cx = used.length === 1 ? at[used[0].id] : 0;
        used.forEach((u, n) => drops(r, k => k.unit, at[u.id] - cx, -y + (Core.partner(u, id) && at[u.id] ? 0 : RB), u, used.length - 1 - n));
        r.items.forEach(it => o.items.push(Object.assign({}, it, { x: it.x + cx, y: it.y + y }))); r.links.forEach(l => o.links.push(shift(l, cx, y)));
        o.x0 = Math.min(o.x0, r.x0 + cx); o.x1 = Math.max(o.x1, r.x1 + cx); o.y1 = y + r.y1;
      }
      return o;
    }
    /* parents above the row, then their parents, and so on */
    function above(u, depth) {
      const ps = [u.a, u.b].filter(x => x && !placed.has(x)); ps.forEach(x => placed.add(x)); const o = { items: [], links: [], w: 0, cx: 0, more: Math.max(0, ...ps.map(x => longName(x, 108))), sib: false }; if (!ps.length) return null;
      const parts = ps.map(id => { const hm = Core.home(ix, id), up = depth < 4 && hm ? above(hm, depth + 1) : null; return { id, hm, up, w: Math.max(112, up ? up.w : 0) }; }), tot = parts.reduce((a, p) => a + p.w, 0); let x = -tot / 2; const at = [];
      parts.forEach(p => { const c = x + p.w / 2; at.push(c); x += p.w; const sib = p.hm ? p.hm.kids.length - 1 : 0; if (sib > 0) o.sib = true;
        o.items.push({ id: p.id, x: c, y: 0, r: p.id === focus ? RB : RP, big: true, w: 96, lw: 108, fm: grow(p.id, 108), lv: 0, ct: RP + 21 + longName(p.id, 108) + (relRow ? 17 : 0), sib });
        if (p.up) { const y = -140 - (relRow ? 17 : 0) - (p.up.sib ? 14 : 0) - p.up.more; p.up.items.forEach(i => o.items.push(Object.assign({}, i, { x: i.x + c, y: i.y + y }))); p.up.links.forEach(l => o.links.push(shift(l, c, y))); o.links.push({ pts: [[c + p.up.cx, y + (p.up.n > 1 ? 0 : RP)], [c + p.up.cx, -RP - 20], [c, -RP - 20], [c, -RP]], id: p.id, lit: lit.has(p.id) && Core.parentsOf(ix, focus).includes(p.id) || p.id === focus }); } });
      if (at.length > 1) o.links.push({ pts: [[at[0], 0], [at[1], 0]], lit: !!focus && lit.has(ps[0]) && lit.has(ps[1]), id: ps[0], dash: (u.src || {}).status === 'divorced' });
      o.w = tot; o.n = at.length; o.cx = at.length > 1 ? (at[0] + at[1]) / 2 : at[0]; o.at = at; return o;
    }
    const top = above(unit, 0), r = row(unit.kids, 0) || { items: [], links: [], kids: [], x0: -40, x1: 40, y1: 0, top: {}, R: 19 }, R = r.R, c = (Math.min(...Object.values(r.top).map(t => t[0]), 0) + Math.max(...Object.values(r.top).map(t => t[0]), 0)) / 2, items = r.items.slice(), up = -(R + 9 + 14 + RP + 36 + (relRow ? 17 : 0) + (top ? (top.sib ? 14 : 0) + top.more : 0));
    if (top) { drops(r, () => unit, c, up + (top.n > 1 ? 0 : RP), unit, 0); top.items.forEach(i => items.push(Object.assign({}, i, { x: i.x + c, y: i.y + up }))); top.links.forEach(l => r.links.push(shift(l, c, up))); }
    else if (unit.kids.length) { drops(r, () => unit, c, -R - 40, unit, 0); items.push({ ghost: true, x: c, y: -R - 64 }); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = r.y1; items.forEach(i => { const hw = i.ghost ? 100 : i.slot || i.band ? 6 : i.row ? i.hw : 56; x0 = Math.min(x0, i.x - hw); x1 = Math.max(x1, i.x + hw); y0 = Math.min(y0, i.y - (i.ghost ? 24 : (i.r || 0) + 9)); if (!i.slot && !i.ghost && !i.band) y1 = Math.max(y1, i.y + i.r + 40); });
    r.links.forEach(l => l.pts.forEach(q => { x0 = Math.min(x0, q[0] - 2); x1 = Math.max(x1, q[0] + 2); }));
    const map = {}; items.forEach(i => { i.x -= x0; i.y -= y0; if (i.id) map[i.id] = i; }); r.links = r.links.map(l => shift(l, -x0, -y0));
    /* relatives who married each other stand in their own places, joined by a dashed line */
    Object.values(ix.u).forEach(u => { if (u.a && u.b && inRow.has(u.a) && inRow.has(u.b) && !edges.some(e => e.unit === u)) edges.push({ link: [u.a, u.b], unit: u }); });
    edges.filter((e, i) => edges.findIndex(x => x.unit === e.unit) === i).forEach(e => { const a = map[e.link[0]], b = map[e.link[1]]; if (!a || !b) return; const my = Math.max(a.y, b.y) - 40; r.links.push({ pts: [[a.x, a.y], [a.x + (b.x - a.x) * .15, my], [a.x + (b.x - a.x) * .85, my], [b.x, b.y]], dash: true, id: null, marry: true, lit: e.link.includes(focus) }); });
    return { items, map, links: r.links, w: x1 - x0, h: y1 - y0, lit, unit };
  }

  function drawNode(i, faded) {
    const id = i.id, p = P(id), ix = S.ix, focus = S.focus, num = ix.num[id]; let el = nodesEl.get(id);
    const rl = focus && id !== focus && pos.lit.has(id) ? short(rel(focus, id)) : '';
    const sp = Core.spousesOf(ix, id).map(s => shown(P(s))).join(', '), l1 = letters();
    const key = [num, p.v, p.photo, l1 ? 'l' : looks(p), p.deceased, p.name, i.r, i.w, i.lw, i.f, i.fm && i.fm.toFixed(2), i.lv, i.li, i.ct, i.kids, i.opened, i.sib, rl, i.grp, sp, i.row, i.type, ix.branch[id], focus === id].join('|');
    let born = false; if (!el) { el = h('div'); nodesEl.set(id, el); world.append(el); born = begun; }
    if (el._k !== key) {
      el._k = key; const c = color(id), fc = faceOf(p); el.style.cssText = `--r:${i.r}px;--w:${i.w}px;--lw:${i.lw}px;--lv:${i.lv};--li:${i.li || 0};--ct:${i.ct};${i.f ? `--f:${i.f}px;` : ''}${i.fm && i.fm < 1.32 ? `--fm:${i.fm.toFixed(2)};` : ''}` + (c ? `--c:${c};--cn:${ONC}` : '');
      const kidsTxt = i.kids ? i.kids + (i.kids === 1 ? ' child' : ' children') : '';
      el.replaceChildren(h('button', { cls: 'n', 'data-id': id, 'aria-label': [num && 'Number ' + num, shown(p), rl, life(p), kidsTxt].filter(Boolean).join(', ') }, num && h('span', { cls: 'numb' }, num), h('span', { cls: fc[0] }, fc[1]),
        h('span', { cls: 'lab' }, h('b', {}, shown(p)), rl && h('i', { cls: i.grp ? 'g' : '' }, rl), i.type === 'adopted' || i.type === 'step' ? h('span', { cls: 'det' }, i.type === 'adopted' ? 'Adopted' : 'Step-child') : null, h('span', { cls: 'det' }, life(p)), h('span', { cls: 'det' }, p.town), i.row && sp && h('span', { cls: 'det' }, 'Married to ' + sp))));
      if (i.kids) el.append(h('button', { cls: 'chip', 'data-chip': id, 'aria-expanded': String(!!i.opened), 'aria-label': (i.opened ? 'Close ' : 'Open ') + kidsTxt + ' of ' + p.name }, h('span', {}, i.opened ? '▴ ' + i.kids : '▾ ' + i.kids)));
      if (i.sib > 0) el.append(h('button', { cls: 'chip', 'data-sib': id, 'aria-label': 'Show brothers and sisters of ' + p.name, style: { left: '-54px', width: '108px' } }, h('span', {}, '+' + i.sib + (i.sib === 1 ? ' sibling' : ' siblings'))));
    }
    el.className = 'node' + (i.row ? ' row' + (i.alt ? ' alt' : '') + (i.two ? ' two' : '') : ' big' + (i.kids || i.sib > 0 ? '' : ' free')) + (p.deceased ? ' late' : '') + (faded ? ' fade' : '') + (id === focus ? ' focus' : '') + (born || el._born > Date.now() - 500 ? ' new' : ''); if (born) el._born = Date.now(); el.style.transform = `translate(${i.x}px,${i.y}px)`; el._seen = true;
  }
  function short(r) { return r ? r.short : ''; }

  /* the lines have round corners, like branches */
  const at1 = q => Math.round(q[0] * 10) / 10 + ' ' + Math.round(q[1] * 10) / 10;
  function soft(p) {
    let s = 'M' + at1(p[0]); for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(11, m / 2, n / 2); if (r < 1) { s += 'L' + at1(b); continue; } s += 'L' + at1([b[0] + (a[0] - b[0]) * r / m, b[1] + (a[1] - b[1]) * r / m]) + 'Q' + at1(b) + ' ' + at1([b[0] + (c[0] - b[0]) * r / n, b[1] + (c[1] - b[1]) * r / n]); }
    return s + 'L' + at1(p[p.length - 1]);
  }

  function draw(keep) {
    if (!view || !view.isConnected || !S.ix) return;
    const W = view.clientWidth, H = view.clientHeight; if (!W || !H) return; wide = W >= 900;
    const pl = plan(S.focus); if (!pl.unit) return; const from = [z, tx, ty]; pos = layout(pl.unit, W); world.classList.toggle('still', pos.items.length > 140);
    nodesEl.forEach(e => e._seen = false); extra.forEach(e => e.remove()); extra = [];
    pos.items.forEach(i => {
      if (i.id) return drawNode(i, S.focus && !pos.lit.has(i.id));
      const e = i.band ? h('span', { cls: 'band', 'aria-hidden': 'true', style: { width: i.w + 'px' } }, h('i', {}, i.band)) : i.slot ? h('span', { cls: 'slot', style: { '--c': color(i.slot) } }) : h('button', { cls: 'ghost', 'data-ghost': '1' }, 'Parents not added yet'); e.style.left = i.x + 'px'; e.style.top = i.y + 'px'; if (begun) e.classList.add('new'); extra.push(e); world.append(e);
    });
    nodesEl.forEach((e, id) => { if (!e._seen) { e.remove(); nodesEl.delete(id); } });
    const groups = {}; const d = l => l.marry ? `M${l.pts[0]}C${l.pts[1]} ${l.pts[2]} ${l.pts[3]}` : soft(l.pts);
    pos.links.forEach(l => { const k = (l.lit ? '2' : l.open ? '1' : '0') + (l.dash ? 'd' : '') + '|' + (l.lit ? '' : l.open || l.marry ? color(l.id) || '' : ''); (groups[k] = groups[k] || []).push(d(l)); });
    const key = JSON.stringify(groups); if (key !== lineKey) {
      lineKey = key; lines.replaceChildren(...Object.keys(groups).sort().map(k => { const [a, c] = k.split('|'), lit = a === '2', p = svg('path', { d: groups[k].join(''), class: (a[0] === '2' ? 'lit' : a[0] === '1' ? 'br' : '') + (lit ? ' draw' : '') + (a[1] ? ' dash' : '') }); if (lit) p.setAttribute('pathLength', 1); if (c) p.style.stroke = c; return p; }));
      if (begun && !calm()) { lines.classList.remove('in'); void lines.getBoundingClientRect(); lines.classList.add('in'); }
    }
    if (!keep) { auto(); if (begun) glide(from); } else apply(); begun = true;
  }
  function fitZoom() { const W = view.clientWidth, H = view.clientHeight - lid(); return [Math.min(1.5, W / (pos.w + 6)), Math.min(1.5, (H - 78) / (pos.h + 16))]; }
  function auto() { /* wide enough to see the row, near enough to read */
    const W = view.clientWidth, pad = lid(), H = view.clientHeight - pad, [fw, fh] = fitZoom(); z = Math.min(fw, Math.max(fh, Math.min(fw, 1))); tx = (W - pos.w * z) / 2;
    /* with someone in focus, show from their parents down to their children */
    const f = S.focus && pos.map[S.focus]; if (f) {
      const near = [S.focus, ...Core.parentsOf(S.ix, S.focus), ...Core.siblingsOf(S.ix, S.focus), ...Core.kidsOf(S.ix, S.focus).map(k => k.id)].map(i => pos.map[i]).filter(Boolean), a = Math.min(...near.map(i => i.y - i.r - 10)), b = Math.max(...near.map(i => i.y + i.r + (i.row ? 60 : 44)));
      const x0 = Math.min(...near.map(i => i.x - i.w / 2)), x1 = Math.max(...near.map(i => i.x + i.w / 2)), low = W < 600 ? .74 : .85; z = Math.max(low, Math.min(1.4, W / (x1 - x0 + 6), Math.max((H - 74) / (b - a), low)));
      tx = pos.w * z <= W ? (W - pos.w * z) / 2 : W / 2 - ((x1 - x0) * z <= W ? (x0 + x1) / 2 : f.x) * z; ty = (b - a) * z <= H - 66 ? Math.max((H - 66 - (b - a) * z) / 2, 4) - a * z : Math.min(4 - a * z, H * .5 - f.y * z); ty += pad; apply(); return;
    }
    ty = Math.max(10, (H - 70 - pos.h * z) / 2);
    if (pos.h * z > H - 70) { ty = 8; const o = [...S.open].map(i => pos.map[i]).filter(Boolean); if (o.length) ty = Math.min(8, Math.max(H - 70 - pos.h * z, H * .42 - Math.max(...o.map(i => i.y)) * z)); }
    ty += pad; apply();
  }
  function fit() { const q = [z, tx, ty]; hidePanel(); const [a, b] = fitZoom(), W = view.clientWidth, H = view.clientHeight; z = Math.min(a, b); tx = (W - pos.w * z) / 2; ty = Math.max(lid() + 4, (H - 64 - pos.h * z) / 2); glide(q); }
  let raf, restT, tour; function apply() { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
  function paint() { world.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; world.classList.toggle('z0', z < .58); world.classList.toggle('z2', z > 1.55); if (fly) return; clearTimeout(restT); restT = setTimeout(rest, world._fs ? 110 : 0); }
  /* sizes that make every name be laid out again are set only once the movement has stopped */
  function rest() { const f = Math.min(1.32, Math.max(1, 1 / z)).toFixed(2); if (world._fs !== f) { world._fs = f; world.style.setProperty('--fs', f); } }
  function halt() { clearTimeout(tour); if (fly) cancelAnimationFrame(fly); fly = 0; }
  /* from where the tree was to where it should be, in one smooth movement */
  function glide(from, ms) {
    halt(); const [z0, x0, y0] = from, z1 = z, x1 = tx, y1 = ty; if (calm() || Math.abs(z1 / z0 - 1) < .003 && Math.hypot(x1 - x0, y1 - y0) < 2) return apply();
    const cx = view.clientWidth / 2, cy = view.clientHeight / 2, a = [(cx - x0) / z0, (cy - y0) / z0], b = [(cx - x1) / z1, (cy - y1) / z1], T = ms || 420, t0 = performance.now();
    cancelAnimationFrame(raf); [z, tx, ty] = from; const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / T)), e = 1 - Math.pow(1 - k, 3); z = z0 * Math.pow(z1 / z0, e); tx = cx - (a[0] + (b[0] - a[0]) * e) * z; ty = cy - (a[1] + (b[1] - a[1]) * e) * z; if (k < 1) fly = requestAnimationFrame(step); else { fly = 0; z = z1; tx = x1; ty = y1; } paint(); };
    fly = requestAnimationFrame(step);
  }
  const smooth = fn => { const q = [z, tx, ty]; fn(); glide(q, 260); };
  function clamp() { const W = view.clientWidth, H = view.clientHeight, m = 90; tx = Math.min(W - m, Math.max(m - pos.w * z, tx)); ty = Math.min(H - m, Math.max(m - pos.h * z, ty)); }
  function zoomAt(k, x, y) { const n = Math.min(4, Math.max(Math.min(.12, z), z * k)); tx = x - (x - tx) * n / z; ty = y - (y - ty) * n / z; z = n; clamp(); apply(); }

  function gestures() {
    const pts = new Map(); let moved = 0, last, vx = 0, vy = 0, vt = 0, press, held = false, tap = { t: 0 };
    const mid = () => { const a = [...pts.values()]; return a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : { x: a[0].x, y: a[0].y, d: 0 }; };
    const at = e => { const b = view.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const v = view, live = () => v.isConnected; /* the tree can be shown again later: old listeners then do nothing */
    view.addEventListener('pointerdown', e => {
      if (e.target.closest('.tools,.panel,.views')) return; halt(); if (!pts.size) { moved = 0; held = false; } pts.set(e.pointerId, at(e)); last = mid(); vx = vy = 0; vt = e.timeStamp; clearTimeout(press);
      const b = e.target.closest('button.n'); if (b && pts.size === 1 && e.pointerType !== 'mouse') press = setTimeout(() => { if (moved > 8 || !pts.size) return; held = true; buzz(18); quick(b.dataset.id); }, 480);
    });
    view.addEventListener('contextmenu', e => { const b = e.target.closest('button.n'); if (!b) return; e.preventDefault(); if (!held && matchMedia('(pointer:fine)').matches) quick(b.dataset.id); });
    addEventListener('pointermove', e => { if (!live() || !pts.has(e.pointerId)) return; if (e.pointerType === 'mouse' && !e.buttons) { pts.clear(); return; } pts.set(e.pointerId, at(e)); const m = mid(); moved += Math.abs(m.x - last.x) + Math.abs(m.y - last.y) + Math.abs(m.d - last.d); if (moved > 8) { clearTimeout(press); hidePanel(); tx += m.x - last.x; ty += m.y - last.y; const dt = Math.max(1, e.timeStamp - vt); vt = e.timeStamp; if (m.d) vx = vy = 0; else { vx = vx * .6 + (m.x - last.x) / dt * .4; vy = vy * .6 + (m.y - last.y) / dt * .4; } if (m.d && last.d) zoomAt(m.d / last.d, m.x, m.y); else { clamp(); apply(); } } last = m; });
    const up = e => { clearTimeout(press); if (!pts.delete(e.pointerId) || !live()) return; if (pts.size) { last = mid(); vx = vy = 0; } else if (moved > 8 && e.type === 'pointerup' && e.timeStamp - vt < 70 && Math.hypot(vx, vy) > .25 && !calm()) coast(); };
    /* let go while moving: it rolls on and slows down */
    function coast() { let t0 = performance.now(); const go = t => { const dt = Math.min(40, t - t0); t0 = t; tx += vx * dt; ty += vy * dt; const k = Math.exp(-dt / 260); vx *= k; vy *= k; clamp(); if (Math.hypot(vx, vy) > .02 && live()) fly = requestAnimationFrame(go); else fly = 0; paint(); }; fly = requestAnimationFrame(go); } addEventListener('pointerup', up); addEventListener('pointercancel', up);
    view.addEventListener('wheel', e => { e.preventDefault(); halt(); hidePanel(); const p = at(e); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), p.x, p.y); }, { passive: false });
    view.addEventListener('click', e => {
      if (held || moved > 8) { held = false; moved = 0; e.stopPropagation(); return; } const b = e.target.closest('button');
      if (!b) { const p = at(e); if (e.timeStamp - tap.t < 320 && Math.hypot(p.x - tap.x, p.y - tap.y) < 30) { tap.t = 0; smooth(() => zoomAt(z > 1.7 ? .5 : 1.7, p.x, p.y)); } else tap = { t: e.timeStamp, x: p.x, y: p.y }; return; } touchCheck();
      if (b.dataset.id || b.dataset.chip) buzz(6); if (b.dataset.id) { if (b.dataset.id === S.focus) openPerson(S.focus, b.querySelector('.face')); else focusOn(b.dataset.id); } else if (b.dataset.chip) toggle(b.dataset.chip); else if (b.dataset.sib) focusOn(b.dataset.sib, true); else if (b.dataset.ghost) addParents();
    });
  }
  function toggle(id) {
    const ix = S.ix; if (S.open.has(id)) { S.open.delete(id); if (S.focus && S.focus !== id && !pos.unit.kids.some(k => k.id === S.focus)) { S.focus = null; } if (S.focus === id) S.focus = null; }
    else { if (!wide) Core.siblingsOf(ix, id).forEach(x => S.open.delete(x)); S.open.add(id); if (S.focus) { S.root = pos.unit.id; S.focus = null; } }
    panel(); draw();
  }
  function focusOn(id, side) {
    if (id === S.focus && !side) { openPerson(id); return; }
    S.focus = id; const p = plan(id); if (side) { const hm = Core.home(S.ix, id); if (hm) { S.root = hm.id; } }
    S.root = p.unit && p.unit.id; S.open = new Set(p.chain || []); panel(); draw();
  }
  function whole() { S.focus = null; S.root = null; S.open = new Set(); panel(); draw(); }
  /* Open all: first the whole family at once, then near enough to read the names, beginning with yourself */
  function all() {
    const any = S.open.size; S.focus = null; S.open = new Set(any ? [] : Object.keys(S.ix.p).filter(i => Core.kidsOf(S.ix, i).length)); panel(); draw(true); fit(); if (Math.min(...fitZoom()) >= .58) return;
    const top = pos.map[pos.unit.a || pos.unit.b], i = pos.map[me().personId] || pos.unit.kids.map(k => pos.map[k.id]).filter(Boolean).sort((a, b) => top ? Math.abs(a.x - top.x) - Math.abs(b.x - top.x) : 0)[0] || top || pos.items[0], near = () => { const q = [z, tx, ty]; z = wide ? .85 : .74; const W = view.clientWidth; tx = pos.w * z < W ? (W - pos.w * z) / 2 : Math.max(W - 24 - pos.w * z, Math.min(24, W / 2 - i.x * z)); ty = view.clientHeight * .4 - i.y * z; glide(q, 900); const e = nodesEl.get(i.id); if (e) e.classList.add('here'); };
    if (calm()) near(); else tour = setTimeout(() => { if (view.isConnected) near(); }, 1300);
  }
  /* a small bar over the tree. It goes away by itself, when the tree is moved, or with the cross */
  let panelEl, panelT;
  function hidePanel() { clearTimeout(panelT); if (panelEl && !panelEl.hidden) panelEl.classList.add('gone'); }
  function waitPanel() { clearTimeout(panelT); panelT = setTimeout(() => panelEl.matches(':hover,:focus-within') ? waitPanel() : hidePanel(), 9000); }
  const lid = () => panelEl && !panelEl.hidden && !panelEl.classList.contains('gone') ? panelEl.offsetHeight + 12 : 54;
  function panel() {
    if (!panelEl) return; const f = S.focus && P(S.focus); if (!f) S.focus = null; const u = plan(S.focus).unit, other = u && S.ix.main && u.id !== S.ix.main.id;
    panelEl.replaceChildren(...(f ? [h('p', { 'aria-live': 'polite' }, h('b', {}, shown(f)), h('span', {}, sentence(S.focus))), btn('Full page', () => openPerson(S.focus, view.querySelector('.node.focus .face')), 'main small'), h('button', { type: 'button', cls: 'btn small', 'aria-label': 'How are we related?', onclick: () => relatedScreen(me().personId && me().personId !== S.focus ? me().personId : null, S.focus) }, 'Related?'), h('button', { type: 'button', cls: 'icon', 'aria-label': 'Hide this bar', onclick: hidePanel }, icon('close'))] : []));
    const now = S.focus || ''; if (panelEl._for !== now) { panelEl._for = now; panelEl.classList.remove('gone'); if (f) waitPanel(); else clearTimeout(panelT); }
    panelEl.hidden = !f; view.classList.toggle('foc', !!(f || other)); allBtn.lastChild.textContent = f || other ? 'Whole family' : S.open.size ? 'Close all' : 'Open all'; addBtn.hidden = !f || !adds() || canEdit(S.focus) === 'no';
    const pr = u && Core.orderProblem(S.ix, u); warnEl.replaceChildren(); warnEl.hidden = true;
    if (pr && (isInner() || isRel() && canEditUnit(unitRec(u.id) || {}) === 'yes') && S.keepOrder !== u.id + pr.first + pr.second) { warnEl.hidden = false; warnEl.append(h('span', {}, `The birth dates say ${P(pr.second).name} is elder than ${P(pr.first).name}, but the order says otherwise.`), btn('Decide', () => orderChoice(u, pr), 'small')); }
  }
  let allBtn, addBtn, warnEl;
  function mount(main) {
    halt(); nodesEl.clear(); extra = []; begun = false; lineKey = ''; lines = svg('svg', { width: 1, height: 1 }); world = h('div', { cls: 'world' }); world.append(lines); panelEl = h('div', { cls: 'panel' }); warnEl = h('div', { cls: 'strip' });
    allBtn = h('button', { onclick: () => view.classList.contains('foc') ? whole() : all() }, h('span', {}, 'Open all')); addBtn = h('button', { onclick: () => addRelative(S.focus) }, icon('plus'), 'Add');
    view = h('div', { cls: 'view' }, world, Views.bar(), panelEl, h('div', { cls: 'tools left' }, addBtn), h('div', { cls: 'tools' }, allBtn, h('button', { cls: 'zm', 'aria-label': 'Zoom out', onclick: () => smooth(() => zoomAt(.7, view.clientWidth / 2, view.clientHeight / 2)) }, icon('minus')), h('button', { cls: 'zm', 'aria-label': 'Zoom in', onclick: () => smooth(() => zoomAt(1.45, view.clientWidth / 2, view.clientHeight / 2)) }, icon('plus')), h('button', { onclick: fit }, 'Fit')));
    main.append(warnEl, view); gestures(); panel(); draw(); new ResizeObserver(() => { const k = view.clientWidth + 'x' + view.clientHeight; if (k !== sizeKey) { sizeKey = k; draw(); } }).observe(view);
  }
  return { mount, draw: () => { if (S.focus && !P(S.focus)) S.focus = null; panel(); draw(true); }, focusOn, whole, state: () => ({ z, tx, ty, pos }) };
})();
