/* Shared family logic: numbering, relationships, sentences, dates, checks, GEDCOM.
   Pure functions. The same file runs on the phone and inside the Google script. */
var Core = (function () {
  'use strict';

  /* ---------- dates: {q:'exact|month|year|about', y, m, d} or null ---------- */
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function cleanDate(x) {
    if (!x || typeof x !== 'object') return null;
    var y = parseInt(x.y, 10), m = parseInt(x.m, 10), d = parseInt(x.d, 10), q = x.q;
    if (!(y >= 1000 && y <= 2200)) return null;
    if (q === 'exact') {
      if (!(m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate())) return null;
      return { q: q, y: y, m: m, d: d };
    }
    if (q === 'month') return m >= 1 && m <= 12 ? { q: q, y: y, m: m } : null;
    return { q: q === 'about' ? 'about' : 'year', y: y };
  }
  function dateText(x) {
    if (!x || !x.y) return '';
    if (x.q === 'exact') return x.d + ' ' + MON[x.m - 1] + ' ' + x.y;
    if (x.q === 'month') return MON[x.m - 1] + ' ' + x.y;
    return (x.q === 'about' ? 'about ' : '') + x.y;
  }
  /* earliest and latest day a date could mean, as yyyymmdd numbers */
  function range(x) {
    if (!x || !x.y) return null;
    if (x.q === 'exact') { var n = x.y * 10000 + x.m * 100 + x.d; return [n, n]; }
    if (x.q === 'month') return [x.y * 10000 + x.m * 100 + 1, x.y * 10000 + x.m * 100 + 31];
    if (x.q === 'about') return [(x.y - 3) * 10000 + 101, (x.y + 3) * 10000 + 1231];
    return [x.y * 10000 + 101, x.y * 10000 + 1231];
  }
  function surelyBefore(a, b) { var x = range(a), y = range(b); return !!(x && y && x[1] < y[0]); }
  /* "today" is always the date in India or the zone passed in minutes */
  function today(nowMs, offsetMin) {
    var t = new Date(nowMs + (offsetMin == null ? 330 : offsetMin) * 60000);
    return { q: 'exact', y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  /* true when the person is, or could still be, under 18 */
  function isMinor(p, now) {
    if (!p || p.deceased || !p.birth) return false;
    var r = range(p.birth), n = now.y * 10000 + now.m * 100 + now.d;
    return r[1] + 180000 > n;
  }

  /* ---------- index ---------- */
  function index(data) {
    var ix = { p: {}, u: {}, birth: {}, step: {}, own: {}, data: data }, i, j;
    (data.people || []).forEach(function (p) { if (!p.deleted) ix.p[p.id] = p; });
    var units = (data.units || []).slice().sort(function (a, b) { return (a.seq || 0) - (b.seq || 0); });
    units.forEach(function (u) {
      if (u.deleted) return;
      var c = { id: u.id, src: u, a: ix.p[u.a] ? u.a : null, b: ix.p[u.b] ? u.b : null, kids: [] };
      (u.children || []).forEach(function (k) { if (ix.p[k.id]) c.kids.push({ id: k.id, type: k.type || 'birth' }); });
      if (!c.a && !c.b && !c.kids.length && u.id !== (data.settings || {}).mainUnit) return;
      ix.u[u.id] = c;
      [c.a, c.b].forEach(function (x) { if (x) (ix.own[x] = ix.own[x] || []).push(c); });
      c.kids.forEach(function (k) {
        if (k.type === 'step') (ix.step[k.id] = ix.step[k.id] || []).push(c);
        else if (!ix.birth[k.id]) ix.birth[k.id] = c;
      });
    });
    ix.main = ix.u[(data.settings || {}).mainUnit] || null;
    number(ix);
    return ix;
  }
  function home(ix, id) { return ix.birth[id] || (ix.step[id] || [])[0] || null; }
  function unitsOf(ix, id) { return ix.own[id] || []; }
  function partner(u, id) { return u.a === id ? u.b : u.a; }
  /* every child of a person, in order, once each */
  function kidsOf(ix, id) {
    var seen = {}, out = [];
    unitsOf(ix, id).forEach(function (u) {
      u.kids.forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; out.push({ id: k.id, type: k.type, unit: u }); } });
    });
    return out;
  }
  function spousesOf(ix, id) {
    var out = [];
    unitsOf(ix, id).forEach(function (u) { var s = partner(u, id); if (s && out.indexOf(s) < 0) out.push(s); });
    return out;
  }
  function parentsOf(ix, id) {
    var u = home(ix, id); return u ? [u.a, u.b].filter(Boolean) : [];
  }
  function siblingsOf(ix, id) { /* full row including the person */
    var u = home(ix, id); return u ? u.kids.map(function (k) { return k.id; }) : [id];
  }

  /* ---------- numbers: 3, 3.2, 3.2.1. When both parents are numbered the father's side gives the number ---------- */
  function number(ix) {
    ix.num = {}; ix.branch = {}; ix.via = {};
    if (!ix.main) return;
    var q = [];
    ix.main.kids.forEach(function (k, i) { ix.num[k.id] = String(i + 1); ix.branch[k.id] = i; q.push(k.id); });
    /* line = everyone descended from the main row, found first so that a couple inside the line can be recognised */
    var line = {}; q.forEach(function (x) { line[x] = 1; });
    for (var i = 0, all = q.slice(); i < all.length; i++) kidsOf(ix, all[i]).forEach(function (k) { if (!line[k.id]) { line[k.id] = 1; all.push(k.id); } });
    function isLead(id, u) {
      var o = partner(u, id); if (!o || !line[o]) return true;
      var g = ix.p[id].gender, h = ix.p[o].gender;
      if (g !== h) { if (g === 'm') return true; if (h === 'm') return false; }
      return u.a === id;
    }
    while (q.length) {
      var id = q.shift(), n = 0;
      kidsOf(ix, id).forEach(function (k) {
        if (ix.num[k.id]) return;
        if (!isLead(id, k.unit)) return;
        n++; ix.num[k.id] = ix.num[id] + '.' + n; ix.branch[k.id] = ix.branch[id]; ix.via[k.id] = id; q.push(k.id);
      });
    }
  }
  /* everyone related by blood: up through all parents, then down through all their children. Step links do not count. */
  function bloodSet(ix, start) {
    var s = {}, up = [].concat(start).filter(function (x) { return ix.p[x]; }), done = {}, x, u, q;
    while (up.length) {
      x = up.pop(); s[x] = 1; if (done[x]) continue; done[x] = 1; u = ix.birth[x];
      if (u) { u.kids.forEach(function (k) { if (k.type !== 'step') s[k.id] = 1; }); [u.a, u.b].forEach(function (y) { if (y) up.push(y); }); }
    }
    q = Object.keys(s);
    while (q.length) { x = q.pop(); kidsOf(ix, x).forEach(function (k) { if (k.type !== 'step' && !s[k.id]) { s[k.id] = 1; q.push(k.id); } }); }
    return s;
  }
  /* 1 = the person, husband or wife, parents, brothers and sisters, children. 2 = also grandparents and grandchildren. */
  function nearSet(ix, id) {
    var s = {}; if (!ix.p[id]) return s;
    function put(l, n) { l.forEach(function (x) { if (!s[x]) s[x] = n; }); }
    var ps = parentsOf(ix, id), ks = kidsOf(ix, id).map(function (k) { return k.id; });
    put([id].concat(spousesOf(ix, id), ps, siblingsOf(ix, id), ks), 1); ps.forEach(function (p) { put(kidsOf(ix, p).map(function (k) { return k.id; }), 1); });
    ps.forEach(function (p) { put(parentsOf(ix, p), 2); }); ks.forEach(function (k) { put(kidsOf(ix, k).map(function (x) { return x.id; }), 2); });
    return s;
  }
  /* Close relatives by blood or marriage whom a person can never marry (mahram), and the husband or wife. It works the same from both sides.
     Not counted: cousins, a brother's wife, a sister's husband, an uncle's or aunt's husband or wife, step-brothers and step-sisters.
     Adopted children count as the family's own. A marriage that ended does not count. */
  function mahramSet(ix, id) {
    var s = {}; if (!ix.p[id]) return s; s[id] = 1;
    function wed(x) { return unitsOf(ix, x).filter(function (u) { return u.src.status !== 'divorced'; }).map(function (u) { return partner(u, x); }).filter(Boolean); }
    function kids(x) { return kidsOf(ix, x).filter(function (k) { return k.type !== 'step'; }).map(function (k) { return k.id; }); }
    function walk(from, next) { var got = {}, q = [from], x; while (q.length) { x = q.pop(); next(x).forEach(function (y) { if (!got[y]) { got[y] = 1; q.push(y); } }); } return Object.keys(got); }
    function up(x) { return walk(x, function (y) { var u = ix.birth[y]; return u ? [u.a, u.b].filter(Boolean) : []; }); }
    function down(x) { return walk(x, kids); }
    function sibs(x) { var u = ix.birth[x], o = []; if (!u) return o; u.kids.forEach(function (k) { if (k.type !== 'step') o.push(k.id); }); [u.a, u.b].forEach(function (y) { if (y) o = o.concat(kids(y)); }); return o; }
    function put(l) { l.forEach(function (x) { s[x] = 1; }); }
    var older = up(id), younger = down(id), row = sibs(id), mates = wed(id);
    put(older); put(younger); put(row); row.forEach(function (x) { put(down(x)); }); older.forEach(function (x) { put(sibs(x)); put(wed(x)); }); younger.forEach(function (x) { put(wed(x)); });
    put(mates); mates.forEach(function (x) { put(up(x)); put(down(x)); });
    return s;
  }
  /* who sees a detail when nobody has chosen: the family's own rule, else the rule the app came with */
  var CLOSED = { phone: 1, email: 1, address: 1, blood: 1, birth: 1 };
  function startLevel(p, f, now, rules) {
    rules = rules || {}; var r = (f === 'photo' && p.gender === 'f' && rules.photoF) || rules[f] || null;
    if ((f === 'photo' || f === 'birthYear') && (p.minor || isMinor(p, now))) return r === 'C' ? r : 'B';
    return r || (CLOSED[f] ? 'B' : 'F');
  }
  function branchSet(ix, id) { /* person, spouses, descendants and their spouses */
    var s = {}, q = [id]; if (!ix.p[id]) return s; s[id] = 1;
    while (q.length) {
      var x = q.shift();
      spousesOf(ix, x).forEach(function (y) { s[y] = 1; });
      kidsOf(ix, x).forEach(function (k) { if (!s[k.id] || s[k.id] !== 2) { s[k.id] = 2; if (k.id !== id) q.push(k.id); } });
      if (q.length > 20000) break;
    }
    return s;
  }

  /* ---------- relationships ---------- */
  /* position among a shared parent's children: who is elder */
  function elder(ix, a, b) {
    var pa = ix.p[a].birth, pb = ix.p[b].birth, u = home(ix, a), i, j, k;
    if (u) {
      var ids = u.kids.map(function (x) { return x.id; }); i = ids.indexOf(a); j = ids.indexOf(b);
      if (i >= 0 && j >= 0) return j < i;                 /* same row: the birth order decides */
    }
    if (surelyBefore(pa, pb)) return false;
    if (surelyBefore(pb, pa)) return true;
    var ps = parentsOf(ix, a);
    for (k = 0; k < ps.length; k++) {
      var l = kidsOf(ix, ps[k]).map(function (x) { return x.id; }); i = l.indexOf(a); j = l.indexOf(b);
      if (i >= 0 && j >= 0) return j < i;
    }
    return null;
  }
  function neighbours(ix, id) {
    var out = [], seen = {};
    function add(to, k, cost, extra) { var e = { to: to, k: k, cost: cost }; for (var x in extra || {}) e[x] = extra[x]; out.push(e); }
    var bu = ix.birth[id];
    if (bu) {
      var ad = bu.kids.filter(function (k) { return k.id === id; })[0].type === 'adopted';
      [bu.a, bu.b].forEach(function (x) { if (x) { add(x, 'P', 1, { adopted: ad }); seen[x] = 1; } });
      bu.kids.forEach(function (k) { if (k.id !== id && !seen[k.id]) { seen[k.id] = 1; add(k.id, 'G', 1, k.type === 'step' ? { step: true } : null); } });
      [bu.a, bu.b].forEach(function (x) {
        if (x) kidsOf(ix, x).forEach(function (k) { if (k.id !== id && !seen[k.id] && k.type !== 'step') { seen[k.id] = 1; add(k.id, 'G', 1, { half: true }); } });
      });
    }
    (ix.step[id] || []).forEach(function (u) {
      [u.a, u.b].forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; add(x, 'P', 1.5, { step: true }); } });
      u.kids.forEach(function (k) { if (k.id !== id && !seen[k.id]) { seen[k.id] = 1; add(k.id, 'G', 1.5, { step: true }); } });
    });
    unitsOf(ix, id).forEach(function (u) {
      var s = partner(u, id);
      if (s && !seen['s' + s]) { seen['s' + s] = 1; add(s, 'E', 1.01, { ended: u.src.status === 'divorced' }); }
      u.kids.forEach(function (k) {
        if (k.type === 'step' && ix.birth[k.id] && (ix.birth[k.id].a === id || ix.birth[k.id].b === id)) return;
        add(k.id, 'C', k.type === 'step' ? 1.5 : 1, { step: k.type === 'step', adopted: k.type === 'adopted' });
      });
    });
    return out;
  }
  function code(ix, from, e) {
    var g = ix.p[e.to].gender;
    if (e.k === 'P') return g === 'f' ? 'M' : g === 'm' ? 'F' : 'P';
    if (e.k === 'C') return g === 'f' ? 'D' : g === 'm' ? 'S' : 'C';
    if (e.k === 'E') return g === 'f' ? 'W' : g === 'm' ? 'H' : 'E';
    var el = elder(ix, from, e.to);
    return (g === 'f' ? 'Z' : g === 'm' ? 'B' : 'G') + (el === null ? '' : el ? 'e' : 'y');
  }
  /* cheapest path. State keeps the last step so that nonsense such as "child's other parent" is never used */
  function path(ix, a, b, bloodOnly) {
    if (!ix.p[a] || !ix.p[b]) return null;
    if (a === b) return [];
    var best = {}, heap = [{ id: a, last: '', cost: 0, prev: null }], done = {}, guard = 0;
    function push(n) { var i = heap.length; heap.push(n); while (i) { var j = (i - 1) >> 1; if (heap[j].cost <= n.cost) break; heap[i] = heap[j]; i = j; } heap[i] = n; }
    function pop() {
      var top = heap[0], n = heap.pop(); if (!heap.length) return top;
      var i = 0; for (;;) { var c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].cost < heap[c].cost) c++; if (heap[c].cost >= n.cost) break; heap[i] = heap[c]; i = c; }
      heap[i] = n; return top;
    }
    var bad = { CP: 1, PC: 1, GP: 1, GG: 1, CG: 1, EE: 1 };
    while (heap.length && guard++ < 200000) {
      var n = pop(), key = n.id + n.last; if (done[key]) continue; done[key] = 1;
      if (n.id === b) { var out = []; while (n.prev) { out.unshift({ from: n.prev.id, to: n.id, k: n.last, e: n.e, c: code(ix, n.prev.id, n.e) }); n = n.prev; } return out; }
      neighbours(ix, n.id).forEach(function (e) {
        if (bad[n.last + e.k]) return;
        if (bloodOnly && (e.k === 'E' || e.step)) return;
        if (bloodOnly && (n.last === 'C' || n.last === 'G') && e.k !== 'C') return;
        var c = n.cost + e.cost, k = e.to + e.k; if (best[k] <= c) return; best[k] = c;
        push({ id: e.to, last: e.k, cost: c, prev: n, e: e });
      });
    }
    return null;
  }

  var BASE = { F: 'Father', M: 'Mother', P: 'Parent', S: 'Son', D: 'Daughter', C: 'Child', H: 'Husband', W: 'Wife', E: 'Spouse', B: 'Brother', Z: 'Sister', G: 'Sibling' };
  function word(s, withAge) {
    var w = BASE[s.c[0]], e = s.e || {};
    if (e.step) w = 'Step-' + w.toLowerCase();
    else if (e.half) w = 'Half-' + w.toLowerCase();
    if (e.ended) w = 'Former ' + w.toLowerCase();
    if (withAge && s.c[1]) w = (s.c[1] === 'e' ? 'Elder ' : 'Younger ') + w.toLowerCase();
    return w;
  }
  function chain(steps, full) {
    return steps.map(function (s, i) {
      var last = i === steps.length - 1;
      var w = word(s, full || last || (steps[i + 1].k === 'E'));
      return i ? w.toLowerCase() : w;
    }).join('’s ');
  }
  /* the everyday English word, or '' */
  function gloss(k, g) {
    var f = g === 'f', m = g === 'm', t = k.replace(/[ey]/g, '').replace(/[FMP]/g, 'P').replace(/[SDC]/g, 'C').replace(/[BZG]/g, 'G').replace(/[HWE]/g, 'E');
    var T = function (a, b, c) { return m ? a : f ? b : c; };
    if (/^PP+$/.test(t)) return greats(t.length - 2) + T('grandfather', 'grandmother', 'grandparent');
    if (/^CC+$/.test(t)) return greats(t.length - 2) + T('grandson', 'granddaughter', 'grandchild');
    if (t === 'PG' || t === 'PGE') return T('uncle', 'aunt', 'parent’s sibling');
    if (/^PP+GE?$/.test(t)) return greats(t.replace('E', '').length - 2) + T('uncle', 'aunt', 'relative');
    if (t === 'GC') return T('nephew', 'niece', 'sibling’s child');
    if (/^GCC+$/.test(t)) return 'grand' + T('nephew', 'niece', 'child of a nephew or niece');
    var c = /^(P+)G(C+)$/.exec(t);
    if (c) {
      var up = c[1].length, dn = c[2].length, n = Math.min(up, dn), r = Math.abs(up - dn);
      return (n === 1 && r === 0 ? '' : ['', 'first ', 'second ', 'third ', 'fourth ', 'fifth '][n] || n + 'th ') + 'cousin' + (r ? r === 1 ? ' once removed' : r === 2 ? ' twice removed' : ' ' + r + ' times removed' : '');
    }
    if (t === 'EP') return T('father-in-law', 'mother-in-law', 'parent-in-law');
    if (t === 'CE') return T('son-in-law', 'daughter-in-law', 'child-in-law');
    if (t === 'EG' || t === 'GE' || t === 'EGE') return T('brother-in-law', 'sister-in-law', 'sibling-in-law');
    return '';
  }
  function greats(n) { var s = ''; while (n-- > 0) s += 'great-'; return s; }

  /* [Hindi, Urdu, Telugu]. Key = path codes joined with a space. "e" elder, "y" younger. A key without e/y covers both. */
  var WORDS = {
    'F': ['Pita', 'Walid', 'Nanna'], 'M': ['Maa', 'Walida', 'Amma'], 'S': ['Beta', 'Beta', 'Koduku'], 'D': ['Beti', 'Beti', 'Kuthuru'],
    'H': ['Pati', 'Shauhar', 'Bharta'], 'W': ['Patni', 'Biwi', 'Bharya'],
    'Be': ['Bade bhai', 'Bade bhai', 'Anna'], 'By': ['Chhote bhai', 'Chhote bhai', 'Tammudu'], 'B': ['Bhai', 'Bhai', ''],
    'Ze': ['Badi behen', 'Badi behen', 'Akka'], 'Zy': ['Chhoti behen', 'Chhoti behen', 'Chellelu'], 'Z': ['Behen', 'Behen', ''],
    'F F': ['Dada', 'Dada', 'Thatha'], 'F M': ['Dadi', 'Dadi', 'Nanamma'], 'M F': ['Nana', 'Nana', 'Thatha'], 'M M': ['Nani', 'Nani', 'Ammamma'],
    'F F F': ['Pardada', 'Pardada', 'Muttatha'], 'F F M': ['Pardadi', 'Pardadi', ''], 'M F F': ['Parnana', 'Parnana', 'Muttatha'], 'M F M': ['Parnani', 'Parnani', ''],
    'F Be': ['Tau', 'Taya', 'Peddananna'], 'F By': ['Chacha', 'Chacha', 'Babai'], 'F Be W': ['Tai', 'Tayi', 'Peddamma'], 'F By W': ['Chachi', 'Chachi', 'Pinni'],
    'F Z': ['Bua', 'Phuphi', 'Menatta'], 'F Z H': ['Phupha', 'Phupha', 'Mavayya'],
    'M B': ['Mama', 'Mamu', 'Menamama'], 'M B W': ['Mami', 'Mumani', 'Atta'],
    'M Ze': ['Mausi', 'Khala', 'Peddamma'], 'M Zy': ['Mausi', 'Khala', 'Pinni'], 'M Z': ['Mausi', 'Khala', ''], 'M Ze H': ['Mausa', 'Khalu', 'Peddananna'], 'M Zy H': ['Mausa', 'Khalu', 'Babai'], 'M Z H': ['Mausa', 'Khalu', ''],
    'B S': ['Bhatija', 'Bhatija', ''], 'B D': ['Bhatiji', 'Bhatiji', ''], 'Z S': ['Bhanja', 'Bhanja', ''], 'Z D': ['Bhanji', 'Bhanji', ''],
    'B S W': ['Bhatija bahu', 'Bhatija bahu', ''], 'B D H': ['Bhatiji damaad', 'Bhatiji damaad', ''],
    'Be W': ['Bhabhi', 'Bhabhi', 'Vadina'], 'By W': ['', 'Bhabhi', 'Maradalu'], 'Ze H': ['Jija', 'Behnoi', 'Bava'], 'Zy H': ['Behnoi', 'Behnoi', ''], 'Z H': ['Behnoi', 'Behnoi', ''],
    'S W': ['Bahu', 'Bahu', 'Kodalu'], 'D H': ['Damaad', 'Damaad', 'Alludu'],
    'S S': ['Pota', 'Pota', 'Manavadu'], 'S D': ['Poti', 'Poti', 'Manavaralu'], 'D S': ['Naati', 'Nawasa', 'Manavadu'], 'D D': ['Naatin', 'Nawasi', 'Manavaralu'],
    'S S S': ['Parpota', 'Parpota', 'Munimanavadu'], 'S S D': ['Parpoti', 'Parpoti', 'Munimanavaralu'],
    'W F': ['Sasur', 'Susar', 'Mamagaru'], 'W M': ['Saas', 'Saas', 'Attagaru'], 'H F': ['Sasur', 'Susar', 'Mamagaru'], 'H M': ['Saas', 'Saas', 'Attagaru'],
    'W B': ['Saala', 'Saala', 'Bavamaridi'], 'W Ze': ['Saali', 'Saali', 'Vadina'], 'W Zy': ['Saali', 'Saali', 'Maradalu'], 'W Z': ['Saali', 'Saali', ''], 'W Z H': ['Saadhu', 'Humzulf', 'Todalludu'],
    'H Be': ['Jeth', 'Jeth', 'Bavagaru'], 'H By': ['Devar', 'Devar', 'Maridi'], 'H Z': ['Nanad', 'Nand', 'Adapaduchu'], 'H Be W': ['Jethani', 'Jethani', 'Todikodalu'], 'H By W': ['Devrani', 'Devrani', 'Todikodalu'],
    'F B S': ['Chachera bhai', 'Chachazad bhai', ''], 'F B D': ['Chacheri behen', 'Chachazad behen', ''],
    'F Z S': ['Phuphera bhai', 'Phuphizad bhai', 'Menatta koduku'], 'F Z D': ['Phupheri behen', 'Phuphizad behen', 'Menatta kuthuru'],
    'M B S': ['Mamera bhai', 'Mamuzad bhai', 'Menamama koduku'], 'M B D': ['Mameri behen', 'Mamuzad behen', 'Menamama kuthuru'],
    'M Z S': ['Mausera bhai', 'Khalazad bhai', ''], 'M Z D': ['Mauseri behen', 'Khalazad behen', ''],
    'F Be S': ['Chachera bhai', 'Tayazad bhai', 'Peddananna koduku'], 'F Be D': ['Chacheri behen', 'Tayazad behen', 'Peddananna kuthuru'], 'F By S': ['Chachera bhai', 'Chachazad bhai', 'Babai koduku'], 'F By D': ['Chacheri behen', 'Chachazad behen', 'Babai kuthuru'],
    'S W F': ['Samdhi', 'Samdhi', 'Viyyankudu'], 'S W M': ['Samdhan', 'Samdhan', 'Viyyapuralu'], 'D H F': ['Samdhi', 'Samdhi', 'Viyyankudu'], 'D H M': ['Samdhan', 'Samdhan', 'Viyyapuralu'],
    'F W': ['Sauteli maa', 'Sauteli maa', 'Savathi thalli'], 'M H': ['Sautela pita', 'Sautela walid', 'Savathi thandri']
  };
  /* Telugu words that change with the speaker being a man or a woman */
  var TELUGU_BY_SPEAKER = {
    m: { 'Z S': 'Menalludu', 'Z D': 'Menakodalu', 'Be S': 'Anna koduku', 'Be D': 'Anna kuthuru', 'By S': 'Tammudi koduku', 'By D': 'Tammudi kuthuru' },
    f: { 'B S': 'Menalludu', 'B D': 'Menakodalu', 'Ze S': 'Akka koduku', 'Ze D': 'Akka kuthuru', 'Zy S': 'Chelleli koduku', 'Zy D': 'Chelleli kuthuru' }
  };
  var LANGS = ['Hindi', 'Urdu', 'Telugu'];
  function local(key, lang, speaker, custom) {
    var li = LANGS.indexOf(lang); if (li < 0) return '';
    var loose = key.replace(/[ey]/g, ''), ks = key === loose ? [key] : [key, loose], i, k;
    /* half-loosened key, so "F Be S" can also be tried as "F B S" */
    for (i = 0; i < ks.length; i++) if (custom && custom[lang + '|' + ks[i]] != null && custom[lang + '|' + ks[i]] !== '') return custom[lang + '|' + ks[i]];
    if (lang === 'Telugu' && TELUGU_BY_SPEAKER[speaker]) for (i = 0; i < ks.length; i++) if ((k = TELUGU_BY_SPEAKER[speaker][ks[i]])) return k;
    for (i = 0; i < ks.length; i++) if (WORDS[ks[i]]) return WORDS[ks[i]][li] || '';
    return '';
  }
  /* What b is to a. */
  function relation(ix, a, b, lang, custom, steps) {
    if (a === b) return { short: 'Same person', full: 'Same person', gloss: '', local: '', steps: [], key: '' };
    steps = steps || path(ix, a, b);
    if (!steps) return null;
    var key = steps.map(function (s) { return s.c; }).join(' ');
    var odd = steps.some(function (s) { return s.e && s.e.step; }), g = ix.p[b].gender;
    var full = chain(steps, true), short = chain(steps, false), gl = odd ? '' : gloss(steps.map(function (s) { return s.c; }).join(''), g);
    if (key === 'F W' || key === 'M H') gl = g === 'f' ? 'step-mother' : 'step-father';
    if (steps.length === 1 && steps[0].e && steps[0].e.adopted) { gl = 'adopted'; }
    var loc = odd ? '' : local(key, lang, ix.p[a].gender, custom);
    if (steps.length === 1 && steps[0].e.ended) loc = '';
    return { short: short, full: full, gloss: gl, local: loc, steps: steps, key: key };
  }
  /* a second, blood link when a couple are also related */
  function alsoBlood(ix, a, b, lang, custom, main) {
    if (!main || !main.steps.some(function (s) { return s.k === 'E'; })) return null;
    var p = path(ix, a, b, true); if (!p || !p.length || p.length > 8) return null;
    return relation(ix, a, b, lang, custom, p);
  }

  /* ---------- sentence ---------- */
  var N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  var O = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
  function num(n) { return N[n] || String(n); }
  function ord(n) { if (O[n]) return O[n]; var t = n % 100, u = n % 10; return n + (t > 10 && t < 14 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }
  function and(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (l.length > 2 ? ',' : '') + ' and ' + l[l.length - 1]; }
  function rowWord(ix, ids) {
    var m = 0, f = 0; ids.forEach(function (i) { var g = ix.p[i].gender; if (g === 'm') m++; else if (g === 'f') f++; });
    return m === ids.length ? 'brothers' : f === ids.length ? 'sisters' : m + f === ids.length ? 'brothers and sisters' : 'siblings';
  }
  /* known(u): false when this reader gets only some of the children of u, so that nothing is counted wrongly */
  function sentence(ix, id, known) {
    var p = ix.p[id]; if (!p) return '';
    var g = p.gender, pick = function (a, b, c) { return g === 'm' ? a : g === 'f' ? b : c; }, parts = [], u = home(ix, id), nm = function (x) { return ix.p[x].name; }, all = function (x) { return !known || known(x); };
    if (u) {
      var ids = u.kids.map(function (k) { return k.id; }), type = u.kids[ids.indexOf(id)].type, ps = [u.a, u.b].filter(Boolean).map(nm), row = ids.length > 1 && all(u);
      if (row) parts.push('the ' + ord(ids.indexOf(id) + 1) + ' of ' + num(ids.length) + ' ' + ({ brothers: 'brothers', sisters: 'sisters' }[rowWord(ix, ids)] || 'children'));
      if (ps.length) parts.push((row ? '' : 'the ') + (type === 'adopted' ? 'adopted ' : type === 'step' ? 'step-' : '') + pick('son', 'daughter', 'child') + ' of ' + ps.join(' and '));
    }
    var sp = [], ex = [];
    unitsOf(ix, id).forEach(function (x) { var s = partner(x, id); if (s) (x.src.status === 'divorced' ? ex : sp).push(nm(s)); });
    if (!u && sp.length) parts.push('the ' + pick('husband', 'wife', 'spouse') + ' of ' + and(sp));
    var k = kidsOf(ix, id); if (k.length && unitsOf(ix, id).every(function (x) { return !x.kids.length || all(x); })) parts.push((parts.length ? '' : 'the ') + pick('father', 'mother', 'parent') + ' of ' + num(k.length) + (k.length === 1 ? ' child' : ' children'));
    if (!parts.length) return p.name + (p.deceased ? ' was' : ' is') + ' part of this family.';
    var out = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1];
    return p.name + (p.deceased ? ' was ' : ' is ') + out + '.';
  }

  /* ---------- checks ---------- */
  function orderProblem(ix, u) { /* first neighbouring pair whose known dates disagree with the row */
    if (!u) return null;
    for (var i = 0; i < u.kids.length; i++) for (var j = i + 1; j < u.kids.length; j++) {
      var a = ix.p[u.kids[i].id], b = ix.p[u.kids[j].id];
      if (surelyBefore(b.birth, a.birth)) return { first: a.id, second: b.id };
    }
    return null;
  }
  function sortByDates(ix, u) { /* people without dates keep their places; dated ones are sorted among themselves */
    var dated = u.kids.filter(function (k) { return ix.p[k.id].birth; }).slice().sort(function (a, b) { return range(ix.p[a.id].birth)[0] - range(ix.p[b.id].birth)[0]; });
    return u.kids.map(function (k) { return ix.p[k.id].birth ? dated.shift() : k; });
  }
  function warnings(ix, p, parents, now) {
    var w = [], b = p.birth, d = p.death;
    if (surelyBefore(now, b)) w.push('The birth date is in the future.');
    if (surelyBefore(now, d)) w.push('The date of death is in the future.');
    if (surelyBefore(d, b)) w.push('The date of death is before the birth date.');
    if (b && !p.deceased && now.y - b.y > 110) w.push('This person would be more than 110 years old. Is the year right?');
    if (b && d && d.y - b.y > 115) w.push('This gives an age above 115. Are the years right?');
    (parents || parentsOf(ix, p.id)).forEach(function (x) {
      var q = ix.p[x]; if (!q) return;
      if (b && q.birth && range(b)[1] < range(q.birth)[0] + 120000) w.push(q.name + ' would have been less than 12 years old when ' + p.name + ' was born.');
      if (b && q.death && q.gender === 'f' && surelyBefore(q.death, b)) w.push(q.name + ' died before ' + p.name + ' was born.');
      if (b && q.death && q.gender !== 'f' && range(q.death)[1] + 10000 < range(b)[0]) w.push(q.name + ' died more than a year before ' + p.name + ' was born.');
    });
    if (p.id && ix.p[p.id]) kidsOf(ix, p.id).forEach(function (k) {
      var c = ix.p[k.id]; if (k.type === 'birth' && b && c.birth && range(c.birth)[1] < range(b)[0] + 120000) w.push(p.name + ' would have been less than 12 years old when ' + c.name + ' was born.');
    });
    return w;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/^late\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ''); }
  function duplicates(ix, p) {
    var n = norm(p.name); if (!n) return [];
    return Object.keys(ix.p).map(function (k) { return ix.p[k]; }).filter(function (q) {
      if (q.id === p.id || norm(q.name) !== n) return false;
      return !(p.birth && q.birth && Math.abs(p.birth.y - q.birth.y) > 4);
    });
  }

  /* ---------- days in the next n days ---------- */
  function upcoming(ix, now, days) {
    var out = [], base = Date.UTC(now.y, now.m - 1, now.d);
    function when(x) {
      if (!x || x.q !== 'exact') return null;
      for (var y = now.y; y <= now.y + 1; y++) {
        var m = x.m, d = x.d; if (m === 2 && d === 29 && new Date(Date.UTC(y, 2, 0)).getUTCDate() === 28) d = 28;
        var n = (Date.UTC(y, m - 1, d) - base) / 864e5; if (n >= 0) return n <= days && y > x.y - 1 ? { in: n, years: y - x.y, y: y, m: m, d: d } : null;
      }
      return null;
    }
    Object.keys(ix.p).forEach(function (id) {
      var p = ix.p[id], t;
      if (!p.deceased && (t = when(p.birth))) out.push({ kind: 'birthday', ids: [id], t: t });
      if (p.deceased && (t = when(p.death))) out.push({ kind: 'remembrance', ids: [id], t: t });
    });
    Object.keys(ix.u).forEach(function (id) {
      var u = ix.u[id], t; if (!u.a || !u.b || u.src.status === 'divorced' || ix.p[u.a].deceased || ix.p[u.b].deceased) return;
      if ((t = when(u.src.date))) out.push({ kind: 'anniversary', ids: [u.a, u.b], t: t });
    });
    return out.sort(function (a, b) { return a.t.in - b.t.in; });
  }
  function timeline(ix) {
    var out = [];
    Object.keys(ix.p).forEach(function (id) { var p = ix.p[id]; if (p.birth) out.push({ kind: 'birth', date: p.birth, ids: [id] }); if (p.deceased && p.death) out.push({ kind: 'death', date: p.death, ids: [id] }); });
    Object.keys(ix.u).forEach(function (id) { var u = ix.u[id]; if (u.src.date && u.a && u.b) out.push({ kind: 'marriage', date: u.src.date, ids: [u.a, u.b], place: u.src.place }); });
    return out.sort(function (a, b) { return range(a.date)[0] - range(b.date)[0]; });
  }

  /* ---------- GEDCOM 5.5.1 ---------- */
  function gedcom(ix, title) {
    var L = ['0 HEAD', '1 SOUR FamilyTree', '2 NAME Family Tree', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 SUBM @U1@'], pid = {}, uid = {}, n = 0;
    function put(lv, tag, v) {
      v = String(v == null ? '' : v).replace(/@/g, '@@'); var ls = v.split(/\r?\n/);
      ls.forEach(function (t, i) { var c = Array.from(t), first = true; do { L.push((i || !first ? lv + 1 : lv) + ' ' + (first ? (i ? 'CONT' : tag) : 'CONC') + (c.length ? ' ' + c.slice(0, 180).join('') : '')); c = c.slice(180); first = false; } while (c.length); });
    }
    function gd(x) { var m = x.m ? MON[x.m - 1].slice(0, 3).toUpperCase() + ' ' : ''; return (x.q === 'about' ? 'ABT ' : '') + (x.q === 'exact' ? x.d + ' ' : '') + m + x.y; }
    Object.keys(ix.p).forEach(function (id) { pid[id] = '@I' + (++n) + '@'; }); n = 0;
    Object.keys(ix.u).forEach(function (id) { uid[id] = '@F' + (++n) + '@'; });
    Object.keys(ix.p).forEach(function (id) {
      var p = ix.p[id]; L.push('0 ' + pid[id] + ' INDI'); put(1, 'NAME', p.name.replace(/\//g, ' '));
      if (p.nick) put(2, 'NICK', p.nick); if (p.native) put(1, 'NAME', p.native.replace(/\//g, ' '));
      L.push('1 SEX ' + (p.gender === 'm' ? 'M' : p.gender === 'f' ? 'F' : 'U'));
      if (p.birth || p.birthplace) { L.push('1 BIRT'); if (p.birth) put(2, 'DATE', gd(p.birth)); if (p.birthplace) put(2, 'PLAC', p.birthplace); }
      if (p.deceased) { L.push('1 DEAT Y'); if (p.death) put(2, 'DATE', gd(p.death)); }
      if (p.town) { L.push('1 RESI'); put(2, 'PLAC', p.town); }
      if (p.education) put(1, 'EDUC', p.education); if (p.work) put(1, 'OCCU', p.work);
      if (p.village) put(1, 'NOTE', 'Native village: ' + p.village); if (ix.num[id]) put(1, 'NOTE', 'Number in the family: ' + ix.num[id]);
      unitsOf(ix, id).forEach(function (u) { L.push('1 FAMS ' + uid[u.id]); });
      Object.keys(ix.u).forEach(function (k) { ix.u[k].kids.forEach(function (c) { if (c.id === id && !(c.type === 'step' && ix.birth[id])) { L.push('1 FAMC ' + uid[k]); if (c.type === 'adopted') L.push('2 PEDI adopted'); } }); });
    });
    Object.keys(ix.u).forEach(function (k) {
      var u = ix.u[k], h = u.a, w = u.b; if ((h && ix.p[h].gender === 'f') || (w && ix.p[w].gender === 'm')) { var t = h; h = w; w = t; }
      L.push('0 ' + uid[k] + ' FAM'); if (h) L.push('1 HUSB ' + pid[h]); if (w) L.push('1 WIFE ' + pid[w]);
      u.kids.forEach(function (c) { if (!(c.type === 'step' && ix.birth[c.id])) L.push('1 CHIL ' + pid[c.id]); });
      if (u.src.date || u.src.place) { L.push('1 MARR'); if (u.src.date) put(2, 'DATE', gd(u.src.date)); if (u.src.place) put(2, 'PLAC', u.src.place); }
      if (u.src.status === 'divorced') L.push('1 DIV Y');
    });
    L.push('0 @U1@ SUBM'); put(1, 'NAME', title || 'Family tree'); L.push('0 TRLR');
    return '\uFEFF' + L.join('\r\n') + '\r\n';
  }

  return { MON: MON, LANGS: LANGS, WORDS: WORDS, cleanDate: cleanDate, dateText: dateText, range: range, surelyBefore: surelyBefore, today: today, isMinor: isMinor, index: index, home: home, unitsOf: unitsOf, partner: partner, kidsOf: kidsOf, spousesOf: spousesOf, parentsOf: parentsOf, siblingsOf: siblingsOf, bloodSet: bloodSet, nearSet: nearSet, mahramSet: mahramSet, startLevel: startLevel, CLOSED: CLOSED, branchSet: branchSet, path: path, relation: relation, alsoBlood: alsoBlood, sentence: sentence, rowWord: rowWord, orderProblem: orderProblem, sortByDates: sortByDates, warnings: warnings, duplicates: duplicates, upcoming: upcoming, timeline: timeline, gedcom: gedcom, norm: norm };
})();
if (typeof module !== 'undefined') module.exports = Core;
