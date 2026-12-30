/* The family tree on paper: to print, to save as a PDF whose letters stay sharp at any size, or to send as a picture.
   It uses only what this reader already has on the phone, and of that only what is for the whole family, because paper gets passed on.
   All sizes are in millimetres. u is the height of the letters of a name; everything else grows and shrinks with it. */
const Print = (() => {
  const SIZE = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] }, FONT = { r: ['400', 'Mukta', 'text'], b: ['700', 'Mukta', 'bold'], d: ['700', 'Messiri', 'title'] };
  const INK = '#14261f', SOFT = '#4d5c55', GREEN = '#0b5a47', GOLD = '#b9821a', BUS = '#8fa69b', LATE = '#77756c', LH = 1.24, FACE = 360;
  const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/, css = (f, px) => `${FONT[f][0]} ${px}px ${FONT[f][1]},"Noto Sans Telugu","Noto Naskh Arabic",system-ui,sans-serif`;

  /* ---------- colours and letters ---------- */
  const seen = {}, rgb = c => seen[c] || (seen[c] = (() => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join(''); })());
  const strong = i => rgb(`oklch(.48 .12 ${hue(i)})`), line = i => rgb(`oklch(.72 .085 ${hue(i)})`), pale = i => rgb(`oklch(.95 .028 ${hue(i)})`);
  let pen; const wide = new Map();
  function tw(t, f) { const k = f + t; let w = wide.get(k); if (w == null) { pen = pen || document.createElement('canvas').getContext('2d'); pen.font = css(f, 100); w = pen.measureText(t).width / 100; wide.set(k, w); } return w; }
  /* words in lines no wider than w. A bit is [words, font, height, colour]. A word that is too long is written smaller; tight tells by how much */
  function flow(bits, w) {
    const lines = []; let l = null, tight = 1;
    bits.filter(Boolean).forEach(([t, f, s0, c]) => { let s = s0, n = tw(t, f) * s; if (n > w) { const k = w / n; tight = Math.min(tight, k); s *= k; n = w; } const gap = .25 * s0; if (!l || l.w + gap + n > w + .01) lines.push(l = { w: 0, s: 0, bits: [] }); const x = l.bits.length ? l.w + gap : 0; l.bits.push([x, t, f, s, c]); l.w = x + n; l.s = Math.max(l.s, s0); });
    return { lines, tight, w: Math.max(0, ...lines.map(x => x.w)), h: lines.reduce((a, x) => a + x.s * LH, 0) };
  }
  const words = (t, f, s, c) => RTL.test(t) ? [[t, f, s, c]] : t.split(/\s+/).filter(Boolean).map(x => [x, f, s, c]);
  function put(ops, fl, x, y, mid) { fl.lines.forEach(l => { const x0 = mid ? x - l.w / 2 : x; l.bits.forEach(([dx, t, f, s, c]) => ops.push(['t', x0 + dx, y + l.s * .95, t, f, s, c])); y += l.s * LH; }); return y; }

  /* ---------- who is on it ---------- */
  function family(start) {
    const ix = S.ix, m = ix.main, ok = Views.forAll, done = new Set(), all = new Set(), on = new Set(), noPic = new Set(), noYear = new Set();
    const card = id => { const p = P(id), n = { id, name: shown(p), ini: initials(p), num: ix.num[id] || '', late: !!p.deceased }; on.add(id); if (p.photo) ok(id, 'photo') ? n.pic = p.photo : noPic.add(id);
      const y = (d, f) => !d ? '' : ok(id, f) ? Core.dateText({ q: d.q === 'about' ? 'about' : 'year', y: d.y }) : (noYear.add(id), ''), b = y(p.birth, 'birthYear'), d = y(p.death, 'death'); n.year = !p.deceased || !d ? b && 'born ' + b : b ? b + ' to ' + d : 'died ' + d; return n; };
    const from = id => { const kids = Core.kidsOf(ix, id); if (kids.length) return { ids: [id, ...Core.spousesOf(ix, id)], kids, own: [id] }; const u = Core.home(ix, id); if (u && (u.a || u.b)) return { ids: [u.a, u.b].filter(Boolean), kids: u.kids, own: [u.a, u.b] }; return { ids: [id, ...Core.spousesOf(ix, id)], kids: [], own: [id] }; };
    const r = start ? from(start) : { ids: [m.a, m.b].filter(Boolean), kids: m.kids, own: [m.a, m.b] };
    (function walk(l) { l.forEach(k => { if (!all.has(k.id)) { all.add(k.id); walk(Core.kidsOf(ix, k.id)); } }); })(r.kids); r.ids.forEach(x => done.add(x));
    /* parents, grandparents and so on above the couple. In-laws' parents are not put on paper */
    const up = (id, d) => { const n = card(id), u = d < (start ? 1 : 3) && (d > 0 || r.own.includes(id)) ? Core.home(ix, id) : null; n.up = (u ? [u.a, u.b] : []).filter(x => x && !all.has(x) && !done.has(x)).map(x => { done.add(x); return up(x, d + 1); }); return n; };
    const top = r.ids.map(x => up(x, 0));
    /* a child of two people who both have a place here stands once: under the one who gives the number */
    const node = (id, lv, c) => { const n = card(id), ks = Core.kidsOf(ix, id); n.lv = lv; n.c = c; n.m = []; Core.unitsOf(ix, id).forEach(u => { const s = Core.partner(u, id), mine = ks.filter(k => k.unit === u && !done.has(k.id) && (!all.has(ix.via[k.id]) || ix.via[k.id] === id)); mine.forEach(k => done.add(k.id)); if (s || mine.length) n.m.push({ w: s ? Object.assign(card(s), { here: all.has(s) }) : null, kids: mine.map(k => node(k.id, lv + 1, c)) }); }); return n; };
    const kids = r.kids.filter(k => !done.has(k.id)); kids.forEach(k => done.add(k.id)); const several = start && r.ids.length > 2;
    const cols = kids.map((k, i) => { const n = node(k.id, 0, start || ix.branch[k.id] == null ? i : ix.branch[k.id]); if (several && k.unit) { const o = Core.partner(k.unit, start); n.of = o ? P(o).name : ''; n.dad = o && P(o).gender === 'm'; } return n; });
    const deep = l => l.reduce((a, n) => Math.max(a, 1, ...n.m.map(x => 1 + deep(x.kids))), 0), high = l => l.reduce((a, n) => Math.max(a, 1 + high(n.up)), 0);
    return { top, cols, n: on.size, gens: deep(cols) + high(top), names: r.ids.filter(x => r.own.includes(x) || r.ids.length === 2).map(x => P(x).name), noPic: noPic.size, noYear: noYear.size, pics: [...on].map(x => P(x)).filter(p => p.photo && !noPic.has(p.id)).map(p => [p.photo, !!p.deceased]) };
  }

  /* ---------- pieces of a page ---------- */
  function disc(o, n, x, y, r, c) { const k = n.late ? LATE : c == null ? GREEN : strong(c), s = Math.max(.25, r * .09); if (n.pic && o.photos && faces.has(n.pic + (n.late ? 'x' : ''))) o.ops.push(['p', n.pic, x, y, r, n.late]); else { o.ops.push(['c', x, y, r, n.late ? '#efeeea' : c == null ? '#eef4f0' : pale(c)]); if (r > .8 * o.u) { const q = r * (n.ini.length > 2 ? .72 : .95); o.ops.push(['t', x - tw(n.ini, 'b') * q / 2, y + q * .33, n.ini, 'b', q, k]); } } o.ops.push(['c', x, y, r, null, k, s]); if (n.late) o.ops.push(['c', x, y, r * .86, null, '#ffffff', s * .6]); }
  const box = (o, a) => Object.assign({}, a, { ops: o }), numBit = (o, n, s, c) => o.numbers && n.num ? [n.num, 'b', s, strong(c)] : null, line2 = (o, w, s) => w ? [['with', 'r', s, SOFT], w.here ? numBit(o, w, s, S.ix.branch[w.id] || 0) : null, ...words(w.name, 'r', s, INK)] : [];

  /* the head of a column: one brother or sister, with wife or husband */
  function head(n, cw, o) {
    const u = o.u, w = n.m[0] && n.m[0].w, duo = o.photos && w && n.m.length === 1, R = o.photos ? Math.min(2.5 * u, cw / (o.duo ? 4.15 : 2.7)) : 0, R2 = R * .8, tag = o.numbers && n.num, room = cw - 1.7 * u;
    const name = flow(words(n.name, 'b', 1.1 * u, INK), room), sub = [o.years && n.year ? flow(words(n.year, 'r', .84 * u, SOFT), room) : null, n.of ? flow([[n.dad ? 'father:' : 'mother:', 'r', .84 * u, SOFT], ...words(n.of, 'r', .84 * u, SOFT)], room) : null, w ? flow(line2(o, w, .94 * u), room) : null].filter(Boolean), y0 = tag ? (R ? .75 : 1.3) * u : 0;
    return { h: y0 + 2 * R + .25 * u + name.h + sub.reduce((a, f) => a + f.h, 0) + .55 * u, tight: Math.min(name.tight, ...sub.map(f => f.tight)), at: duo ? -(R2 + .12 * u) : 0, side: Math.max((duo ? R2 + .12 * u : 0) + R, name.w / 2, ...sub.map(f => f.w / 2)), more: name.lines.length - 1,
      draw(ops, x, y, rail, x1) { const q = box(ops, o), cx = x + cw / 2, a = duo ? cx - (R2 + .12 * u) : cx, cy = y + y0 + R; if (R) { rail && ops.push(['l', line(n.c), .11 * u, [a - R, cy, x1, cy, x1, y + this.h]]); if (duo) { ops.push(['l', line(n.c), .11 * u, [a, cy, a + R + R2, cy]]); disc(q, w, a + R + R2 + .24 * u, cy, R2, w.here ? S.ix.branch[w.id] : null); } disc(q, n, a, cy, R, n.c); } else if (rail) ops.push(['l', line(n.c), .11 * u, [x1, y + this.h - .5 * u, x1, y + this.h]]);
        if (tag) { const t = Math.max(1.5, tw(n.num, 'b') * .92 + .75) * u; ops.push(['r', a - t / 2, y, t, 1.32 * u, .66 * u, strong(n.c), '#ffffff', .1 * u], ['t', a - tw(n.num, 'b') * .46 * u, y + .98 * u, n.num, 'b', .92 * u, '#ffffff']); }
        let z = put(ops, name, cx, cy + R + .25 * u, true); sub.forEach(f => z = put(ops, f, cx, z, true)); return y + this.h; } };
  }
  const geo = (lv, o) => { const u = o.u, r = l => (o.photos ? l === 1 ? 1.22 : 1.02 : .27) * u, t = (o.photos ? .42 : .62) * u; let rail = .2 * u, cx = rail + t + r(1); for (let l = 2; l <= lv; l++) { rail = cx; cx = rail + t + r(l); } return { rail, cx, r: r(lv), tx: cx + r(lv) + .38 * u }; };
  /* everybody below that brother or sister, one under the other */
  function rows(n, cw, o, out) {
    const u = o.u; out = out || [];
    n.m.forEach((m, i) => {
      if (i) { const lv = n.lv, g = lv ? geo(lv, o) : { tx: .9 * u }, s = lv ? .86 * u : .94 * u, f = flow(m.w ? line2(o, m.w, s) : [['other', 'r', s, SOFT], ['children', 'r', s, SOFT]], cw - g.tx); out.push({ lv, h: f.h + .2 * u * o.air, w: g.tx + f.w, tight: f.tight, also: true, draw(ops, x, y) { put(ops, f, x + g.tx, y); } }); }
      m.kids.forEach(k => {
        const g = geo(k.lv, o), s = (k.lv === 1 ? 1 : .94) * u, w = k.m[0] && k.m[0].w, a = flow([numBit(o, k, .8 * s, k.c), ...words(k.name, k.lv === 1 ? 'b' : 'r', s, INK), o.years && k.year ? [k.year, 'r', .8 * s, SOFT] : null], cw - g.tx), b = w ? flow(line2(o, w, .87 * s), cw - g.tx) : null, th = a.h + (b ? b.h : 0), h = Math.max(2 * g.r, th), dy = th < 2 * g.r ? g.r - th / 2 : 0, cy = o.photos ? th < 2 * g.r ? g.r : Math.max(g.r, .62 * s) : .66 * s;
        out.push({ lv: k.lv, c: k.c, w: g.tx + Math.max(a.w, b ? b.w : 0), more: a.lines.length - 1, h: h + (k.lv === 1 ? .5 : .34) * u * o.air, tight: Math.min(a.tight, b ? b.tight : 1), cy, r: g.r, rail: g.rail, draw(ops, x, y) { ops.push(['l', line(k.c), .11 * u, [x + g.rail, y + cy, x + g.cx - g.r, y + cy]]); if (o.photos) disc(box(ops, o), k, x + g.cx, y + cy, g.r, k.c); else ops.push(['c', x + g.cx, y + cy, g.r, strong(k.c)]); const z = put(ops, a, x + g.tx, y + (o.photos ? dy : 0)); if (b) put(ops, b, x + g.tx, z); } });
        rows(k, cw, o, out);
      });
    }); return out;
  }
  function column(n, cw, o) { const hd = head(n, cw, o), l = rows(n, cw, o), again = flow([o.numbers && n.num ? [n.num, 'b', .9 * o.u, strong(n.c)] : null, ...words(n.name, 'b', .9 * o.u, SOFT), ['continued', 'r', .84 * o.u, SOFT]], cw); const pad = l.length ? Math.max(0, Math.min((cw - Math.max(...l.map(x => x.w))) / 2, cw / 2 - hd.side - .5 * o.u)) : 0; return { n, hd, l, again, pad, apad: Math.min(pad, cw - again.w), more: hd.more + l.reduce((a, x) => a + (x.more || 0), 0), all: 1 + l.length, ah: again.h + .5 * o.u, tight: Math.min(hd.tight, ...l.map(x => x.tight)) }; }
  /* a long column is cut into parts no higher than max, between two children where that is possible */
  function cut(c, max) { let r = cut1(c, max); if (r.length > 1) { let a = max * .3, b = max; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, t = cut1(c, m); if (t.length <= r.length && t.every(x => x.h <= max)) { b = m; r = t; } else a = m; } } return r; }
  function cut1(c, max) { const L = c.l, out = []; let from = 0, h = c.hd.h; for (let i = 0; i < L.length; i++) { if (h + L[i].h > max && i > from) { let j = i, back = 0; while (j > from + 1 && (L[j].lv > 1 || L[j].also)) back += L[--j].h; if (L[j].lv > 1 || L[j].also || back > max * .45) j = i; out.push({ c, from, to: j, h: (from ? c.ah : c.hd.h) + L.slice(from, j).reduce((a, x) => a + x.h, 0) }); from = i = j; h = c.ah; } h += L[i].h; } out.push({ c, from, to: L.length, h }); return out; }
  function drawPart(ops, q, x, y, o) {
    const L = q.c.l, at = {}, lines = [], first = !q.from; let z = y; if (first) z = q.c.hd.draw(ops, x, y, q.to > 0 && L[0].lv === 1, x + q.c.pad + .2 * o.u); else { put(ops, q.c.again, x + q.c.apad, y); z = y + q.c.ah; } x += q.c.pad; const z0 = z - (first ? .1 : .3) * o.u;
    for (let i = q.from; i < q.to; i++) { const r = L[i]; r.draw(ops, x, z); if (!r.also) { lines.push(['l', line(r.c), .11 * o.u, [x + r.rail, at[r.lv] == null ? z0 : at[r.lv], x + r.rail, z + r.cy]]); at[r.lv] = z + r.cy; at[r.lv + 1] = z + r.cy + r.r; } z += r.h; } return lines;
  }

  /* the title, the couple it begins with, and their parents */
  function crown(F, W, M, o) {
    const u = o.u, L = M, R = W - M, X = W / 2, title = flow(words(S.data.settings.appName, 'd', 2.7 * u, GREEN), (R - L) * .8), say = flow([...(F.cols.length || F.top.length > 1 ? words(o.start ? 'The family of ' + F.names.join(' and ') : `${F.n} people in ${F.gens} generation${F.gens === 1 ? '' : 's'}`, 'r', u, SOFT) : [])], (R - L) * .8), ops = [], under = [], q = box(ops, o); let tight = 1;
    const has = F.top.some(t => t.up.length), high = l => l.reduce((a, n) => Math.max(a, 1 + high(n.up)), 0), more = high(F.top) - 1, half = (R - L) / 4, gap = Math.min(5.3 * u, half * .5);
    let y = M + .4 * u; const yTitle = y, hTitle = title.h + say.h + .9 * u, side = more === 1 && F.top.filter(n => n.up.length).length === 2 && Math.max(title.w, say.w) / 2 + 1.6 * u < half - 2 * gap;
    put(ops, title, X, y, true); put(ops, say, X, y + title.h, true); y += hTitle + .4 * u; const r1 = o.photos ? 1.75 * u : 0;
    /* one person of an older generation, with the parents above */
    const old = (n, x, room, y1) => { const f = flow(words(n.name, 'r', .92 * u, INK), room); n.w = f.w; const g = o.years && n.year ? flow(words(n.year, 'r', .8 * u, SOFT), room) : null; tight = Math.min(tight, f.tight); if (r1) disc(q, n, x, y1 + r1, r1, null); let z = put(ops, f, x, y1 + 2 * r1 + .15 * u, true); if (g) z = put(ops, g, x, z, true); return z; };
    const couple = (l, x, width, y1) => { const d = l.length > 1 ? Math.min(5.3 * u, width / 4) : 0, room = l.length > 1 ? 2 * d - .7 * u : Math.min(width - u, 14 * u), end = Math.max(...l.map((n, i) => old(n, x + (l.length > 1 ? (i ? d : -d) : 0), room, y1))); if (d) under.push(['l', BUS, .13 * u, [x - d + (r1 ? 0 : l[0].w / 2 + .3 * u), y1 + (r1 || .72 * u), x + d - (r1 ? 0 : l[1].w / 2 + .3 * u), y1 + (r1 || .72 * u)]]); return { end, from: d ? y1 + (r1 || .72 * u) : end }; };
    const big = F.top.length, step = Math.min(10.6 * u, (R - L) / big), mid = (big - 1) >> 1, rp = o.photos ? Math.min(3.2 * u, big > 2 ? step * .4 : 99) : 0, spots = big > 2 ? F.top.map((n, i) => X + (mid + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0) - (big - 1) / 2) * step) : big === 2 ? [X - 5.4 * u, X + 5.4 * u] : [X];
    if (has) {
      /* rows of parents, the oldest on top; each row says where the row below hangs */
      const place = []; const go = (n, x, width, d) => { if (!n.up.length) return; place.push({ l: n.up, x, width, d, to: n }); n.up.forEach((m, i) => go(m, x + (n.up.length > 1 ? (i ? 1 : -1) * Math.min(5.3 * u, width / 4) : 0), width / 2, d + 1)); }; const lone = big === 2 && F.top.filter(n => n.up.length).length === 1; F.top.forEach((n, i) => { n.x = spots[i]; go(n, lone ? spots[i] : big === 2 ? i ? R - half : L + half : X, lone ? 2 * half * .9 : big === 2 ? 2 * half : R - L, 1); });
      if (side) y = yTitle + .5 * u; const ends = {};
      for (let d = more; d >= 1; d--) { const now = place.filter(p => p.d === d); let bottom = y; now.forEach(p => { const c = couple(p.l, p.x, p.width, y); p.from = c.from; const w = p.l.length > 1 ? Math.min(5.3 * u, p.width / 4) : 0; p.l.forEach((n, i) => { n.x = p.x + (w ? i ? w : -w : 0); n.y = y; }); bottom = Math.max(bottom, c.end); }); ends[d] = bottom; place.filter(p => p.d === d + 1).forEach(p => { const yb = y - .75 * u; under.push(['l', BUS, .13 * u, [p.x, p.from, p.x, yb, p.to.x, yb, p.to.x, y + .1 * u]]); }); y = bottom + 1.5 * u; }
      if (side) y = Math.max(y, yTitle + hTitle + .6 * u); const yp = y; place.filter(p => p.d === 1).forEach(p => { const yb = Math.max(ends[1] + .55 * u, yp - .75 * u); under.push(['l', BUS, .13 * u, [p.x, p.from, p.x, yb, p.to.x, yb, p.to.x, yp + .1 * u]]); });
    }
    let end = y, drop = null; if (big) {
      const each = big > 2 ? step - .8 * u : big === 2 ? 10 * u : Math.min(R - L, 30 * u); F.top.forEach((n, i) => { const f = flow([...(o.numbers && n.num ? [[n.num, 'b', u, SOFT]] : []), ...words(n.name, 'b', 1.3 * u, INK)], each), g = o.years && n.year ? flow(words(n.year, 'r', .92 * u, SOFT), each) : null; tight = Math.min(tight, f.tight); n.w = f.w; if (rp) disc(q, n, spots[i], y + rp, i && big > 2 ? rp * .85 : rp, null); let z = put(ops, f, spots[i], y + 2 * rp + .25 * u, true); if (g) z = put(ops, g, spots[i], z, true); end = Math.max(end, z); });
      const ym = y + (rp || .95 * u); if (rp && big > 1) under.push(['l', BUS, .18 * u, [Math.min(...spots), ym, Math.max(...spots), ym]]); else if (big === 2) under.push(['l', BUS, .18 * u, [spots[0] + F.top[0].w / 2 + .35 * u, ym, spots[1] - F.top[1].w / 2 - .35 * u, ym]]); drop = big === 2 ? [X, ym] : [spots[0], end + .1 * u];
    }
    return { h: end, drop, tight, draw(to, low) { low.push(...under); to.push(...ops); } };
  }

  /* ---------- putting the columns on pages ---------- */
  function arrange(F, W, H, o, cols, parts, crownNow, columns) {
    const u = o.u, M = Math.max(10, W * .034), gap = Math.max(2, .8 * u), cw = (W - 2 * M - .8 * u - (cols - 1) * gap) / cols, floor = H - M - 1.9 * Math.min(u, 4), up1 = 1.7 * u, next = M + 3.4 * Math.min(u, 5) + up1, room1 = floor - crownNow.h - up1, room2 = floor - next; if (room1 < 6 * u && F.cols.length) return null;
    const max = parts === 0 ? room2 : room1 / parts - (parts - 1) * up1 * .9, bits = columns.flatMap(c => cut(c, max)); if (bits.some(b => b.h > room2 + .01)) return null;
    const shelves = []; for (let i = 0; i < bits.length; i += cols) shelves.push(bits.slice(i, i + cols)); const pages = [[]]; let y = crownNow.h + up1; shelves.forEach(s => { const h = Math.max(...s.map(b => b.h)); if (y + h > floor + .01) { pages.push([]); y = next; } pages[pages.length - 1].push({ s, y, h }); y += h + up1 * 1.35; });
    const last = shelves[shelves.length - 1], end = pages[pages.length - 1].reduce((a, s) => Math.max(a, s.y + s.h), crownNow.h);
    return { W, H, o, M, cw, gap, cols, parts, pages, floor, end, n: pages.length, splits: bits.length - columns.length, holes: last ? cols - last.length : 0, shelves: shelves.length, more: columns.reduce((a, c) => a + c.more, 0) / Math.max(1, columns.reduce((a, c) => a + c.all, 0)), tight: Math.min(crownNow.tight, ...columns.map(c => c.tight), 1), crown: crownNow };
  }
  const better = (a, b) => { const q = x => x.splits * 3 + (1 - x.tight) * 25 + x.holes * .4 + (x.shelves - 1) * .8 + x.more * 2 + (x.pages.length > 1 && !x.pages[0].length ? 40 : 0) + (x.end < x.floor ? (x.floor - x.end) / x.H * 2 : 0); return q(a) < q(b); };
  function tryAt(F, size, u, base) {
    const o = Object.assign({}, base, { u, air: base.air || 1, duo: F.cols.some(n => n.m.length === 1 && n.m[0].w) }); let best = null, loose = null;
    for (const [W, H] of [size, size.slice().reverse()]) { const M = Math.max(10, W * .034), c = crown(F, W, M, o), most = Math.max(1, Math.min(26, F.cols.length * 4));
      for (let cols = 1; cols <= most; cols++) { const cw = (W - 2 * M - .8 * u - (cols - 1) * Math.max(2, .8 * u)) / cols; if (cols > 1 && cw < 7.5 * u) break; const cs = F.cols.map(n => column(n, cw, o)); for (const parts of base.whole ? [1, 0] : [1, 2, 3, 4, 0]) { const r = arrange(F, W, H, o, cols, parts, c, cs); if (!r || base.whole && r.splits) continue; if (r.tight < .8) { if (!loose || r.tight > loose.tight) loose = r; continue; } if (!best || r.n < best.n || r.n === best.n && better(r, best)) best = r; } } }
    return best || loose;
  }
  function solve(F, base) { const any = solve1(F, base), whole = any.splits ? solve1(F, Object.assign({ whole: 1 }, base)) : null; return whole && !whole.splits && whole.tight >= .8 && whole.paper === any.paper && (whole.n < any.n || whole.n === any.n && whole.o.u >= any.o.u * .84) ? whole : any; }
  function solve1(F, base) {
    const big = base.letters === 'big', low = big ? 4.2 : 2.6, high = big ? 6.2 : 5.2, grow = (size, a, b, n) => { let r = tryAt(F, size, a, base); for (let i = 0; i < 6; i++) { const m = (a + b) / 2, t = tryAt(F, size, m, base); if (t && t.n <= n && t.tight >= .8) { a = m; r = t; } else b = m; } return r; };
    let r = null, paper = base.paper; if (paper === 'one') { for (const s of ['A3', 'A2', 'A1', 'A0']) { const t = tryAt(F, SIZE[s], big ? 4.6 : 3.4, base); if (t && t.n === 1 && t.tight >= .8) { r = grow(SIZE[s], big ? 4.6 : 3.4, 7, 1); paper = s; break; } } if (!r) { paper = 'A0'; let a = 1, b = 3.4; r = tryAt(F, SIZE.A0, a, base); for (let i = 0; i < 7; i++) { const m = (a + b) / 2, t = tryAt(F, SIZE.A0, m, base); if (t && t.n === 1) { a = m; r = t; } else b = m; } } }
    else { const t = tryAt(F, SIZE[paper], low, base); if (t && t.n === 1) r = grow(SIZE[paper], low, high, 1); else { const from = big ? 4.2 : 3, k = tryAt(F, SIZE[paper], from, base); r = k ? grow(SIZE[paper], from, from * 1.4, k.n) : t; } }
    /* room to spare goes between the lines */
    if (!r) return { splits: 1e9, n: 1e9, o: { u: 0 }, tight: 0 }; for (const air of [3, 2.4, 1.9, 1.5, 1.25]) { const o = Object.assign({}, r.o, { air }), t = arrange(F, r.W, r.H, o, r.cols, r.parts, r.crown, F.cols.map(n => column(n, r.cw, o))); if (t && t.n === r.n && t.splits <= r.splits) { r = t; break; } }
    r.paper = paper; return r;
  }
  function star(ops, x, y, r, c) { for (const a of [0, Math.PI / 4]) { const p = []; for (let i = 0; i <= 4; i++) p.push(x + r * Math.cos(a + i * Math.PI / 2), y + r * Math.sin(a + i * Math.PI / 2)); ops.push(['l', c, r * .16, p]); } }
  function sheets(F, base) {
    const r = solve(F, base), { W, H, M, o } = r, u = o.u, f = M * .6, day = Core.dateText(Core.today(Date.now(), -new Date().getTimezoneOffset())), out = [];
    r.pages.forEach((shelves, i) => {
      const low = [], ops = [], s = Math.min(u, 4) * .82, foot = H - f - .95 * s; [[f, .45, GREEN], [f + 1.1, .2, GOLD]].forEach(([k, w, c]) => low.push(['r', k, k, W - 2 * k, H - 2 * k, 0, null, c, w])); [[f, f], [W - f, f], [f, H - f], [W - f, H - f]].forEach(([x, y]) => { low.push(['c', x, y, 2.5, '#ffffff']); star(low, x, y, 2, GOLD); });
      const mark = (t, x, k) => ops.push(['t', x - tw(t, 'r') * s * k, foot, t, 'r', s, SOFT]); mark('Private: only for our family', M + 1.5, 0); if (r.n > 1) mark(`Page ${i + 1} of ${r.n}`, W / 2, .5); mark(day, W - M - 1.5, 1);
      let down = 0; if (!i) { const spare = r.floor - (shelves.length ? Math.max(...shelves.map(x => x.y + x.h)) : r.crown.h); down = r.n === 1 ? Math.max(0, Math.min(spare * .3, 5 * u)) : 0; r.crown.draw(ops, low); }
      else { const t = Math.min(u, 5), h = flow(words(S.data.settings.appName, 'd', 1.45 * t, GREEN), W * .4); put(ops, h, M + 1, M + .2 * t); const room = W - 2 * M - h.w - 2 - 2 * t, z = k => Math.min(.9 * t, room / tw(k, 'r')); let k = 'Children of ' + F.names.join(' and ') + ', continued'; if (!F.names.length || z(k) < .62 * t) k = 'continued'; ops.push(['t', W - M - 1 - tw(k, 'r') * z(k), M + 1.5 * t, k, 'r', z(k), SOFT]); }
      let bus0 = null; shelves.forEach((q, j) => {
        const y = q.y + down * (j + 1) / (shelves.length || 1), n = q.s.length, wAll = n * r.cw + (n - 1) * r.gap, side = r.n > 1 || shelves.length > 1 ? .8 * u : 0, x0 = M + side + (W - 2 * M - side - wAll) / 2, by = y - .95 * u, heads = []; q.s.forEach((b, k) => { const x = x0 + k * (r.cw + r.gap); low.push(...drawPart(ops, b, x, y, o)); if (!b.from) heads.push([x + r.cw / 2 + b.c.hd.at, b.c.n.c]); });
        if (heads.length) { const xs = heads.map(h => h[0]), W0 = .16 * u, d = r.crown.drop; let lo = Math.min(...xs), hi = Math.max(...xs); if (!i && !j) { if (d) { lo = Math.min(lo, d[0]); hi = Math.max(hi, d[0]); low.push(['l', BUS, W0, [d[0], d[1], d[0], by]]); } bus0 = [by, lo]; } else if (bus0) { low.push(['l', BUS, W0, [lo, by, M + .1 * u, by, M + .1 * u, bus0[0], bus0[1], bus0[0]]]); lo = M + .1 * u; } if (d || heads.length > 1) low.push(['l', BUS, W0, [lo, by, hi, by]]); heads.forEach(([x, c]) => (d || heads.length > 1) && low.push(['l', line(c), W0, [x, by, x, y + .2 * u]])); }
      });
      out.push({ W, H, ops: low.concat(ops) });
    }); out.paper = r.paper; out.u = u; out.tight = r.tight; return out;
  }

  /* ---------- on the screen, and as a picture ---------- */
  const faces = new Map();
  async function getFaces(l) { for (let i = 0; i < l.length; i += 8) await Promise.all(l.slice(i, i + 8).map(async ([id, late]) => { const k = id + (late ? 'x' : ''); if (faces.has(k)) return; const u = await thumb(id); if (!u) return; const m = new Image(); m.src = u; try { await m.decode(); } catch (e) { return; } const c = h('canvas', { width: FACE, height: FACE }), g = c.getContext('2d'), z = Math.max(FACE / m.naturalWidth, FACE / m.naturalHeight), w = m.naturalWidth * z, t = m.naturalHeight * z; g.fillStyle = '#eef4f0'; g.fillRect(0, 0, FACE, FACE); g.drawImage(m, (FACE - w) / 2, (FACE - t) / 2, w, t); if (late) { const d = g.getImageData(0, 0, FACE, FACE), a = d.data; for (let j = 0; j < a.length; j += 4) a[j] = a[j + 1] = a[j + 2] = .3 * a[j] + .59 * a[j + 1] + .11 * a[j + 2]; g.putImageData(d, 0, 0); } faces.set(k, c); })); }
  function paint(page, k, c) { /* k: dots for each millimetre */
    c = c || document.createElement('canvas'); c.width = Math.round(page.W * k); c.height = Math.round(page.H * k); const g = c.getContext('2d', { alpha: false }); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'alphabetic';
    for (const a of page.ops) {
      if (a[0] === 't') { g.font = css(a[4], a[5] * k); g.fillStyle = a[6]; g.fillText(a[3], a[1] * k, a[2] * k); }
      else if (a[0] === 'l') { g.strokeStyle = a[1]; g.lineWidth = a[2] * k; g.beginPath(); for (let i = 0; i < a[3].length; i += 2) g[i ? 'lineTo' : 'moveTo'](a[3][i] * k, a[3][i + 1] * k); g.stroke(); }
      else if (a[0] === 'p') { const f = faces.get(a[1] + (a[5] ? 'x' : '')); g.save(); g.beginPath(); g.arc(a[2] * k, a[3] * k, a[4] * k, 0, 7); g.clip(); if (f) g.drawImage(f, (a[2] - a[4]) * k, (a[3] - a[4]) * k, 2 * a[4] * k, 2 * a[4] * k); else { g.fillStyle = '#eef4f0'; g.fill(); } g.restore(); }
      else { const at = a[0] === 'c' ? 4 : 6; g.beginPath(); if (a[0] === 'c') g.arc(a[1] * k, a[2] * k, a[3] * k, 0, 7); else round(g, a[1] * k, a[2] * k, a[3] * k, a[4] * k, a[5] * k); if (a[at]) { g.fillStyle = a[at]; g.fill(); } if (a[at + 1]) { g.strokeStyle = a[at + 1]; g.lineWidth = a[at + 2] * k; g.stroke(); } }
    } return c;
  }
  function round(g, x, y, w, t, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + t, r); g.arcTo(x + w, y + t, x, y + t, r); g.arcTo(x, y + t, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const asBlob = (c, type, q) => new Promise((y, n) => c.toBlob(b => b ? y(b) : n(new ApiError({ msg: 'This phone could not make the picture. Please try A4.' })), type, q));
  async function picture(page) { const c = paint(page, Math.min(300 / 25.4, Math.sqrt(14e6 / (page.W * page.H)))), b = await asBlob(c, 'image/jpeg', .93); c.width = c.height = 0; return b; }

  /* ---------- as a PDF ---------- */
  const latin = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }, N = x => String(Math.round(x * 1000) / 1000), hex = (n, l) => n.toString(16).padStart(l || 4, '0'), rg = c => [1, 3, 5].map(i => N(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
  async function pack(a) { if (!window.CompressionStream) return [a, '']; return [new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()), '/Filter /FlateDecode']; }
  let fonts;
  function ttf(buf) {
    const v = new DataView(buf), T = {}; for (let i = 0, n = v.getUint16(4); i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = v.getUint32(o + 8); } const upm = v.getUint16(T.head + 18), hm = v.getUint16(T.hhea + 34); let c = 0; for (let i = 0, n = v.getUint16(T.cmap + 2); i < n; i++) { const o = T.cmap + v.getUint32(T.cmap + 8 + i * 8); if (v.getUint16(o) === 4) c = o; }
    const sc = v.getUint16(c + 6) / 2, ids = {}, gid = ch => { if (ch in ids) return ids[ch]; let g = 0; for (let i = 0; i < sc; i++) if (ch <= v.getUint16(c + 14 + i * 2)) { const st = v.getUint16(c + 16 + sc * 2 + i * 2); if (ch >= st) { const d = v.getInt16(c + 16 + sc * 4 + i * 2), ro = c + 16 + sc * 6 + i * 2, r = v.getUint16(ro); g = r ? v.getUint16(ro + r + (ch - st) * 2) : ch; if (g) g = g + d & 65535; } break; } return ids[ch] = g; };
    return { bytes: new Uint8Array(buf), gid, adv: g => Math.round(v.getUint16(T.hmtx + 4 * Math.min(g, hm - 1)) * 1000 / upm), up: Math.round(v.getInt16(T.hhea + 4) * 1000 / upm), down: Math.round(v.getInt16(T.hhea + 6) * 1000 / upm), box: [36, 38, 40, 42].map(o => Math.round(v.getInt16(T.head + o) * 1000 / upm)) };
  }
  async function getFonts() { if (fonts) return fonts; try { const l = {}; for (const f in FONT) { const r = await fetch('fonts/' + FONT[f][2] + '.ttf'); if (!r.ok) throw 0; l[f] = ttf(await r.arrayBuffer()); } fonts = l; } catch (e) { return null; } return fonts; }
  async function pdf(pages) {
    const F = await getFonts(), parts = [], at = [], K = 72 / 25.4; let size = 0, made = 0; const push = a => { if (typeof a === 'string') a = latin(a); parts.push(a); size += a.length; }, id = () => ++made, obj = (n, dict, data) => { at[n] = size; push(`${n} 0 obj\n${data ? dict.replace(/>>$/, `/Length ${data.length} >>\nstream\n`) : dict}`); if (data) { push(data); push('\nendstream'); } push('\nendobj\n'); };
    push('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'); const root = id(), tree = id(), info = id(), fid = {}, used = {}, img = {}, kids = []; if (F) for (const f in FONT) { fid[f] = id(); used[f] = new Map(); }
    const face = async (k, c) => { if (img[k]) return; const b = new Uint8Array(await (await asBlob(c, 'image/jpeg', .9)).arrayBuffer()), n = id(); img[k] = n; obj(n, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode >>`, b); };
    /* letters that the three fonts don't have, such as Urdu or Telugu, go in as a small picture */
    const drawn = async a => { const k = a.slice(3).join('|'); if (img[k]) return img[k]; const z = 16, w = Math.ceil(tw(a[3], a[4]) * a[5] * z) + 8, t = Math.ceil(a[5] * z * 2), c = h('canvas', { width: w, height: t }), g = c.getContext('2d', { willReadFrequently: true }); g.font = css(a[4], a[5] * z); g.fillStyle = '#000'; g.fillText(a[3], 4, a[5] * z * 1.35); const d = g.getImageData(0, 0, w, t).data, m = new Uint8Array(w * t); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3]; const [q, flt] = await pack(m), s = id(), n = id(); obj(s, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${t} /ColorSpace /DeviceGray /BitsPerComponent 8 ${flt} >>`, q); obj(n, `<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${s} 0 R >>`, new Uint8Array([1, 3, 5].map(i => parseInt(a[6].slice(i, i + 2), 16)))); return img[k] = [n, w / z, t / z, 4 / z, a[5] * 1.35]; };
    for (const p of pages) {
      const L = [`${N(K)} 0 0 ${N(-K)} 0 ${N(p.H * K)} cm 1 J 1 j`], x = {}; const circle = (cx, cy, r) => { const q = r * .5523; return `${N(cx + r)} ${N(cy)} m ${N(cx + r)} ${N(cy + q)} ${N(cx + q)} ${N(cy + r)} ${N(cx)} ${N(cy + r)} c ${N(cx - q)} ${N(cy + r)} ${N(cx - r)} ${N(cy + q)} ${N(cx - r)} ${N(cy)} c ${N(cx - r)} ${N(cy - q)} ${N(cx - q)} ${N(cy - r)} ${N(cx)} ${N(cy - r)} c ${N(cx + q)} ${N(cy - r)} ${N(cx + r)} ${N(cy - q)} ${N(cx + r)} ${N(cy)} c h`; };
      if (!F) { const c = paint(p, Math.min(300 / 25.4, Math.sqrt(14e6 / (p.W * p.H)))), k = 'page' + kids.length; await face(k, c); c.width = c.height = 0; x[k] = img[k]; L.push(`q ${N(p.W)} 0 0 ${N(-p.H)} 0 ${N(p.H)} cm /I${img[k]} Do Q`); }
      else for (const a of p.ops) {
        if (a[0] === 't') { const f = F[a[4]], g = Array.from(a[3], ch => [ch.codePointAt(0), ch.length > 1 ? 0 : f.gid(ch.codePointAt(0))]); if (g.every(q => q[1])) { g.forEach(q => used[a[4]].set(q[1], q[0])); let run = '<'; g.forEach((q, i) => { run += hex(q[1]); const b = g[i + 1], c = String.fromCodePoint(q[0]), k = b ? tw(c + String.fromCodePoint(b[0]), a[4]) - f.adv(q[1]) / 1000 - f.adv(b[1]) / 1000 : 0; if (Math.abs(k) > .003) run += `> ${Math.round(-k * 1000)} <`; }); L.push(`BT /F${a[4]} ${N(a[5])} Tf ${rg(a[6])} rg 1 0 0 -1 ${N(a[1])} ${N(a[2])} Tm [${run}>] TJ ET`); } else { const [n, w, t, dx, dy] = await drawn(a); x[n] = n; L.push(`q ${N(w)} 0 0 ${N(-t)} ${N(a[1] - dx)} ${N(a[2] - dy + t)} cm /I${n} Do Q`); } }
        else if (a[0] === 'l') { let q = `${rg(a[1])} RG ${N(a[2])} w`; for (let i = 0; i < a[3].length; i += 2) q += ` ${N(a[3][i])} ${N(a[3][i + 1])} ${i ? 'l' : 'm'}`; L.push(q + ' S'); }
        else if (a[0] === 'p') { const k = a[1] + (a[5] ? 'x' : ''), c = faces.get(k); if (!c) { L.push(`${rg('#eef4f0')} rg ${circle(a[2], a[3], a[4])} f`); continue; } await face(k, c); x[k] = img[k]; L.push(`q ${circle(a[2], a[3], a[4])} W n ${N(2 * a[4])} 0 0 ${N(-2 * a[4])} ${N(a[2] - a[4])} ${N(a[3] + a[4])} cm /I${img[k]} Do Q`); }
        else { const o = a[0] === 'c' ? 4 : 6, fill = a[o], edge = a[o + 1]; let q = ''; if (a[0] === 'c') q = circle(a[1], a[2], a[3]); else { const [, X, Y, w, t, r] = a, z = r * .4477; q = r ? `${N(X + r)} ${N(Y)} m ${N(X + w - r)} ${N(Y)} l ${N(X + w - z)} ${N(Y)} ${N(X + w)} ${N(Y + z)} ${N(X + w)} ${N(Y + r)} c ${N(X + w)} ${N(Y + t - r)} l ${N(X + w)} ${N(Y + t - z)} ${N(X + w - z)} ${N(Y + t)} ${N(X + w - r)} ${N(Y + t)} c ${N(X + r)} ${N(Y + t)} l ${N(X + z)} ${N(Y + t)} ${N(X)} ${N(Y + t - z)} ${N(X)} ${N(Y + t - r)} c ${N(X)} ${N(Y + r)} l ${N(X)} ${N(Y + z)} ${N(X + z)} ${N(Y)} ${N(X + r)} ${N(Y)} c h` : `${N(X)} ${N(Y)} ${N(w)} ${N(t)} re`; } L.push(`${fill ? rg(fill) + ' rg ' : ''}${edge ? rg(edge) + ' RG ' + N(a[o + 2]) + ' w ' : ''}${q} ${fill ? edge ? 'B' : 'f' : 'S'}`); }
      }
      const [d, flt] = await pack(latin(L.join('\n'))), cs = id(), pg = id(); obj(cs, `<< ${flt} >>`, d); obj(pg, `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${N(p.W * K)} ${N(p.H * K)}] /Resources << /Font << ${Object.keys(fid).map(f => `/F${f} ${fid[f]} 0 R`).join(' ')} >> /XObject << ${Object.values(x).map(n => `/I${n} ${n} 0 R`).join(' ')} >> >> /Contents ${cs} 0 R >>`); kids.push(pg);
    }
    if (F) for (const f in FONT) {
      const t = F[f], nm = { r: 'MUKTAA+Mukta-Regular', b: 'MUKTAB+Mukta-Bold', d: 'MESSIR+ElMessiri-Bold' }[f], file = id(), des = id(), cid = id(), uni = id(), l = [...used[f]].sort((a, b) => a[0] - b[0]), [d, flt] = await pack(t.bytes); obj(file, `<< /Length1 ${t.bytes.length} ${flt} >>`, d);
      obj(des, `<< /Type /FontDescriptor /FontName /${nm} /Flags 4 /FontBBox [${t.box.join(' ')}] /ItalicAngle 0 /Ascent ${t.up} /Descent ${t.down} /CapHeight 640 /StemV ${f === 'r' ? 80 : 140} /FontFile2 ${file} 0 R >>`); obj(cid, `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${nm} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${des} 0 R /CIDToGIDMap /Identity /DW 500 /W [${l.map(q => `${q[0]} [${t.adv(q[0])}]`).join(' ')}] >>`);
      let m = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n'; for (let i = 0; i < l.length; i += 100) { const q = l.slice(i, i + 100); m += `${q.length} beginbfchar\n${q.map(z => `<${hex(z[0])}> <${hex(z[1])}>`).join('\n')}\nendbfchar\n`; } m += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'; const [e, fl2] = await pack(latin(m)); obj(uni, `<< ${fl2} >>`, e); obj(fid[f], `<< /Type /Font /Subtype /Type0 /BaseFont /${nm} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`);
    }
    obj(tree, `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`); obj(root, `<< /Type /Catalog /Pages ${tree} 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`); obj(info, `<< /Title <feff${Array.from(S.data.settings.appName).map(ch => [...Array(ch.length).keys()].map(i => hex(ch.charCodeAt(i))).join('')).join('')}> /Producer (Family Tree) >>`);
    const xr = size; push(`xref\n0 ${made + 1}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${made + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF\n`); return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------- the phone's or computer's own print window ---------- */
  let sheetEl; const canPrint = () => typeof window.print === 'function' && !window.FamilyApp && !CFG.demo && !/iPhone|iPad/.test(navigator.userAgent);
  function clear() { if (sheetEl) { sheetEl.querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src)); sheetEl.remove(); sheetEl = null; } }
  async function toPrinter(pages) {
    clear(); const p = pages[0], el = h('div', { id: 'paper', 'aria-hidden': 'true' }, h('style', {}, `@page{size:${p.W}mm ${p.H}mm;margin:0}@media screen{#paper{display:none}}@media print{html,body{height:auto!important;overflow:visible!important;background:#fff!important}body>*:not(#paper){display:none!important}#paper img{display:block;width:${p.W}mm;height:${p.H - .3}mm;break-after:page;break-inside:avoid}#paper img:last-child{break-after:auto}}`));
    for (const x of pages) { const i = h('img', { alt: '' }); i.src = URL.createObjectURL(await picture(x)); await i.decode(); el.append(i); } document.body.append(el); sheetEl = el; window.print();
  }

  /* ---------- the page where it is chosen ---------- */
  const NAME = { A4: 'A4', A3: 'A3', A2: 'A2, 42 by 59 cm', A1: 'A1, 59 by 84 cm', A0: 'A0, 84 by 119 cm' };
  function open(start) {
    if (!S.ix.main && !start) return toast('Add the family first.'); const o = { start: start || null, paper: 'A4', letters: 'normal', photos: true, years: false, numbers: true, as: 'pdf' }; let F, pages, made = {}, turn = 0;
    const view = h('div', { cls: 'sheets', tabindex: 0, role: 'group', 'aria-label': 'What it will look like' }), says = h('p', { cls: 'note', role: 'status' }), left = h('p', { cls: 'note' }), who = h('button', { type: 'button', cls: 'who', onclick: choose });
    const tick = (k, t) => h('label', { cls: 'check' }, h('input', { type: 'checkbox', checked: o[k], onchange: e => { o[k] = e.target.checked; draw(); } }), h('span', {}, h('b', {}, t)));
    function choose() { const z = sheet('Who should be on it?', [btn('The whole family', () => { o.start = null; pop(z); draw(); }, o.start ? '' : 'main', 'people'), h('p', { cls: 'note' }, 'Or choose one person. Their children, grandchildren and so on will be on it.'), picker(x => { o.start = x; pop(z); draw(); })]); }
    const wait = () => new Promise(r => setTimeout(r, 20)), plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
    async function draw() {
      const me = ++turn; made = {}; view.classList.add('busy'); who.replaceChildren(icon('people'), h('span', {}, o.start && P(o.start) ? 'The family of ' + shown(P(o.start)) : 'The whole family')); await wait(); if (me !== turn) return;
      F = family(o.start); const all = [...new Set([...F.top, ...F.cols].map(n => n.name))].join(' ') + ' ' + people().map(p => p.name).join(' '); try { await Promise.all(Object.keys(FONT).map(f => document.fonts.load(css(f, 20), all))); } catch (e) { } if (!o.fresh) { wide.clear(); o.fresh = 1; } if (o.photos) await getFaces(F.pics); if (me !== turn || !it.el.isConnected) return;
      pages = sheets(F, o); const w = (view.clientWidth || 360) - 32, one = pages.length === 1, desk = innerWidth >= 900, row = Math.min(3, pages.length), cw = Math.floor(desk ? Math.min((w - 12 * (row - 1)) / row, innerHeight * .7 * pages[0].W / pages[0].H) : one ? w : w * .9), k = Math.min(3, devicePixelRatio || 1) * cw / pages[0].W; view.replaceChildren(...pages.map((p, i) => { const c = paint(p, k); c.setAttribute('aria-hidden', 'true'); return h('button', { type: 'button', 'aria-label': `Page ${i + 1} of ${pages.length}. Tap to look closer`, style: { width: cw + 'px' }, onclick: () => closer(i) }, c); })); view.classList.remove('busy');
      says.textContent = `${plural(F.n, 'person', 'people')} on ${plural(pages.length, 'page', 'pages')}, ${NAME[pages.paper]}. ${one ? 'Tap it to look closer.' : desk ? 'Tap a page to look closer.' : 'Swipe to see every page.'}`; const np = o.photos ? F.noPic : 0, ny = o.years ? F.noYear : 0, l = [np && plural(np, 'photo', 'photos'), ny && plural(ny, 'year', 'years')].filter(Boolean); left.textContent = (l.length ? l.join(' and ') + (np + ny === 1 ? ' is left out, because not everyone may see it. ' : ' are left out, because not everyone may see them. ') : '') + 'Whoever holds the paper can read these names, so give it only to the family.';
    }
    function closer(i) { const p = pages[i]; screen(pages.length > 1 ? `Page ${i + 1} of ${pages.length}` : 'Look closer', () => { const c = paint(p, Math.min(Math.sqrt(9e6 / (p.W * p.H)), 2.2 * Math.max(innerWidth, 700) / p.W)); c.style.width = Math.max(innerWidth, 5.2 * p.W * 3 / pages.u) + 'px'; return h('div', { cls: 'pbig sheetbig' }, c); }); }
    const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    async function files() { if (!pages) await draw(); if (!made[o.as]) made[o.as] = o.as === 'pdf' ? [new File([await pdf(pages)], `family-tree-${day()}.pdf`, { type: 'application/pdf' })] : await shots(); return made[o.as]; }
    async function shots() { const l = []; for (const p of pages) l.push(new File([await picture(p)], `family-tree-${day()}${pages.length > 1 ? '-' + (l.length + 1) : ''}.jpg`, { type: 'image/jpeg' })); return l; }
    const can = !CFG.demo && !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
    const send = can && doBtn('Send', async () => { const now = !!made[o.as], l = await files(); try { await navigator.share({ files: l }); } catch (e) { if (e.name === 'NotAllowedError') toast(now ? 'This phone can’t send it from here. Tap Save instead.' : 'Ready. Tap Send once more.'); else if (e.name !== 'AbortError') throw e; } }, '', 'share');
    const keep = doBtn('Save', async () => { let n = 0; for (const f of await files()) if (await download(f.name, f)) n++; if (n && !CFG.demo) toast(n > 1 ? n + ' pictures saved. Look in Downloads.' : 'Saved. Look in Downloads.'); }, 'main', 'save');
    const it = screen('Print or save the tree', () => h('div', { cls: 'wrap' }, view, says, h('div', { cls: 'field' }, h('span', {}, 'Who is on it'), who), h('div', { cls: 'field' }, h('span', {}, 'Paper'), seg([['A4', 'A4'], ['A3', 'A3'], ['one', 'One big sheet']], o.paper, x => { o.paper = x; draw(); })), h('div', { cls: 'field' }, h('span', {}, 'Letters'), seg([['normal', 'Normal'], ['big', 'Large']], o.letters, x => { o.letters = x; draw(); })), h('div', {}, tick('photos', 'Photos'), tick('numbers', 'Numbers'), tick('years', 'Birth years')), left,
      h('div', { cls: 'field' }, h('span', {}, 'Save it as'), seg([['pdf', 'PDF, for printing'], ['pic', 'Picture']], o.as, x => { o.as = x; })), h('p', { cls: 'note' }, 'A print shop can make the PDF as large as you like. The letters stay sharp.'), h('div', { cls: 'foot' }, h('div', { cls: 'btns fill' }, keep, send, canPrint() && doBtn('Print', async () => { if (!pages) await draw(); await toPrinter(pages); }, '', 'print')))), { gone: () => { turn++; clear(); } });
    draw(); return it;
  }
  return { open, family, sheets, paint, pdf, getFaces, FONT };
})();
