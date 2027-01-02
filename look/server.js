/* The door to the family data. Decides who may see and change what.
   Knows nothing about Google: storage arrives through env, so the same file is used by the
   Google script, the preview and the tests. */
var FamilyServer = (function () {
  'use strict';
  var C = typeof Core !== 'undefined' ? Core : require('../web/core.js');
  var Papers = typeof FamilyPapers !== 'undefined' ? FamilyPapers : require('./papers.js');
  var DAY = 864e5, HOUR = 36e5;
  var TABLES = ['people', 'units', 'photos', 'stories', 'users', 'settings', 'pending', 'sessions', 'invites', 'attempts', 'shares', 'keys', 'papers', 'paperasks'];

  /* ---------- SHA-256 (used the same way everywhere) ---------- */
  var K = [], H0 = [];
  (function () {
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    for (var n = 2, c = 0; c < 64; n++) { var ok = true; for (var i = 2; i * i <= n; i++) if (n % i === 0) { ok = false; break; } if (ok) { if (c < 8) H0.push(frac(Math.sqrt(n))); K.push(frac(Math.cbrt(n))); c++; } }
  })();
  function sha256(str) {
    var s = unescape(encodeURIComponent(str)), l = s.length, w = [], i, j, h = H0.slice(), t = new Array(64);
    for (i = 0; i < l; i++) w[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
    w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    var len = (((l + 8) >> 6) + 1) * 16; w[len - 1] = l * 8; w[len - 2] = Math.floor(l / 536870912);
    for (i = 0; i < len; i += 16) {
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
      for (j = 0; j < 64; j++) {
        if (j < 16) t[j] = w[i + j] | 0;
        else { var x = t[j - 15], y = t[j - 2]; t[j] = (t[j - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + t[j - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) | 0; }
        var t1 = (k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[j] + t[j]) | 0;
        var t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + k) | 0;
    }
    return h.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }
  function slow(pin, salt, pepper) { var h = sha256(pepper + '|' + salt + '|' + pin); for (var i = 0; i < 4000; i++) h = sha256(h + salt); return h; }
  function same(a, b) { a = String(a); b = String(b); var d = a.length ^ b.length; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }

  /* ---------- fields ---------- */
  var TEXT = { name: 80, native: 80, nick: 60, birthplace: 120, village: 120, town: 120, education: 200, work: 200, phone: 24, email: 120, address: 400, blood: 8 };
  var OPEN_ALWAYS = { name: 1, gender: 1, deceased: 1, hidden: 1 };
  function fail(code, msg, more) { var e = new Error(msg); e.code = code; e.more = more; throw e; }
  function text(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max); }
  function isId(x) { return typeof x === 'string' && /^[a-z0-9]{6,32}$/.test(x); }
  function ids(l) { var o = []; (Array.isArray(l) ? l : []).forEach(function (x) { if (isId(x) && o.indexOf(x) < 0) o.push(x); }); return o.slice(0, 200); }
  function few(l) { return ids(l).slice(0, 30); }
  /* F everyone in the family, G close family and grandparents, C close family, M mahram rule, B brothers and sisters only, O only me */
  function tier(x) { return typeof x === 'string' && x.length === 1 && 'FGCMBO'.indexOf(x) >= 0 ? x : null; }
  /* who may see one thing: a level, and by name also these people (to) or not these people (not). An older app sends only the level */
  function cleanVis(x, old) {
    var o; if (typeof x === 'string') { if (!tier(x)) return null; if (old && old.v === x) return old; o = { v: x }; if (old && x !== 'O') { if (old.to) o.to = old.to; if (old.not) o.not = old.not; } return o; }
    if (!x || !tier(x.v)) return null; o = { v: x.v }; var a = few(x.to), b = few(x.not).filter(function (i) { return a.indexOf(i) < 0; }); if (a.length) o.to = a; if (b.length) o.not = b; return o;
  }
  function sameVis(a, b) { return a.v === b.v && String(a.to || '') === String(b.to || '') && String(a.not || '') === String(b.not || ''); }
  function has(l, x) { return !!x && !!l && l.indexOf(x) >= 0; }
  var RULED = { photo: 1, photoF: 1, birth: 1, birthYear: 1, death: 1, album: 1, video: 1, story: 1, doc: 1 }; for (var tk in TEXT) if (tk !== 'name') RULED[tk] = 1;
  var OUTSIDE = { photo: 1, birth: 1, birthYear: 1, birthplace: 1, village: 1, town: 1, education: 1, work: 1, phone: 1, email: 1 }, TOUCHY = { photo: 1, birth: 1, phone: 1, email: 1 };
  function digits(m, country) { var d = String(m || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 ? (country || '91') + d : d; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  /* admin: everything. inner: brothers and sisters. relative: looks after their own family. viewer: looks. guest: an in-law who sees little */
  function roleOf(r) { return ['admin', 'inner', 'relative', 'guest'].indexOf(r) >= 0 ? r : 'viewer'; }

  function create(env) {
    var st = env.store, S, now;
    function all(t) { return st.get(t); }
    function find(t, id) { var l = all(t); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
    function settings() { return find('settings', 'main') || { id: 'main', rev: 0, appName: 'Family Tree', lang: '', words: {}, country: '91' }; }
    function bump(set) { var s = copy(settings()); for (var k in set || {}) s[k] = set[k]; s.rev = (s.rev || 0) + 1; st.put('settings', s); }
    function today() { return C.today(now, 330); }
    function live() { return { people: all('people'), units: all('units'), settings: settings() }; }

    /* ---------- who may see what ---------- */
    function inner(u) { return u.role === 'admin' || u.role === 'inner'; }
    function rules() { return settings().rules || {}; }
    /* s: nobody chose a level yet, at most somebody was named. Then the level goes along with the family's rules and with the age of a child */
    function entry(p, f) { var x = (p.vis || {})[f], v; if (x && !x.s) return x; v = C.startLevel(p, f, today(), rules()); if (!x) return { v: v, s: 1 }; if (x.v !== v) { x = copy(x); x.v = v; } return x; }
    function tierOf(p, f) { return entry(p, f).v; }
    /* true when only the names on a list change and the level is still the one everything starts at. What somebody picks for themself is always a choice. names: the change is only about names */
    function untouched(p, f, x, was, own, names) { return (names || (!own && !!(x.to || x.not || was))) && (!was || !!was.s) && x.v === C.startLevel(p, f, today(), rules()); }
    /* did somebody choose who sees this face? That then counts for every photo that shows them */
    function choseFace(p) { var x = (p.vis || {}).photo; return !!x && (!x.s || !!(x.not || []).length); }
    /* may everyone in the family see it? What some may not is marked for the app, which keeps it off a big screen */
    function wide(p, f) { var x = entry(p, f); return x.v === 'F' && !(x.not || []).length; }
    function widePhoto(ph) { var ix = index(); return photoTier(ph) === 'F' && !(ph.not || []).length && !(ph.people || []).some(function (id) { var p = ix.p[id]; return p && (p.hidden || (choseFace(p) && !wide(p, 'photo'))); }) && !(faces()[ph.id] || []).some(function (p) { return p.hidden || !wide(p, 'photo'); }); }
    /* the sign-in of one person, and whether a choice was made by the person themself */
    function userOf(pid) { return all('users').filter(function (x) { return x.active && x.personId === pid; })[0] || null; }
    function ownChoice(pid, uid) { var x = uid && find('users', uid); return !!(x && x.active && x.personId === pid); }
    /* near: how close the reader is to the person it is about. 1 close family, 2 grandparents and grandchildren, 0 neither */
    function may(u, t, by, self, near, ppl) { return t === 'O' ? by === u.id : t === 'B' ? inner(u) || self : t === 'M' ? self || by === u.id || modest(u, ppl) : t === 'C' || t === 'G' ? self || by === u.id || u.role === 'admin' || near === 1 || (t === 'G' && near === 2) : true; }
    /* men see men, women see women, and otherwise only relatives who can never marry each other. An Admin is not let in for being Admin */
    function modest(u, ppl) {
      var ix = index(), me = ix.p[u.personId], m = reach(u); if (!me || !(ppl || []).length) return false; m.mah = m.mah || C.mahramSet(ix, u.personId);
      return ppl.every(function (id) { var p = ix.p[id]; return !!p && (m.mah[id] || (p.gender === me.gender && (p.gender === 'm' || p.gender === 'f'))); });
    }
    /* x = {v, by, to, not}. People named in "to" always may, people named in "not" may not, everyone else by the level */
    function passes(u, x, self, near, ppl) {
      if (has(x.to, u.personId)) return true; if (has(x.not, u.personId) && !self && x.by !== u.id) return false;
      return may(u, x.v, x.by, self, near, ppl);
    }

    /* ---------- families joined by marriage ----------
       SHOW levels, set by an Admin: all, names, men (names of men only), count (only how many brothers and sisters), none.
       guestSees: what someone signed in as an in-law sees of the family they are joined to. kinSees: what our own family sees of in-laws' families.
       An in-law's own relatives by blood, and their own husband or wife, are always open to them in the normal way. Anyone further away is never sent at all. */
    var SHOW = { all: 1, names: 1, men: 1, count: 1, none: 1 }, memo = {};
    function least(a, b) { var o = ['none', 'count', 'men', 'names', 'all']; return o.indexOf(a) < o.indexOf(b) ? a : b; }
    function showOf(x) { return typeof x === 'string' && Object.prototype.hasOwnProperty.call(SHOW, x) ? x : ''; }
    /* sees our family only as far as an Admin chose: every in-law, and a relative for whom a level was chosen */
    function bounded(u) { return u.role === 'guest' || (u.role === 'relative' && !!showOf(u.sees)); }
    function fresh() { var v = settings().rev || 0; if (memo.rev !== v) memo = { rev: v, u: {} }; return memo; }
    function index() { var m = fresh(); return m.ix || (m.ix = C.index(live())); }
    function faces() { var m = fresh(); if (!m.faces) { m.faces = {}; all('people').forEach(function (p) { if (p.photo && !p.deleted) (m.faces[p.photo] = m.faces[p.photo] || []).push(p); }); } return m.faces; }
    function level(u) { var s = settings(); return u.role === 'guest' ? (SHOW[u.sees] ? u.sees : SHOW[s.guestSees] ? s.guestSees : 'count') : u.role === 'admin' ? 'all' : bounded(u) ? u.sees : SHOW[s.kinSees] ? s.kinSees : 'names'; }
    function ours(ix) { return ix.main ? C.bloodSet(ix, ix.main.kids.map(function (k) { return k.id; }).concat(ix.main.a || [], ix.main.b || [])) : null; }
    /* The family a "relative" looks after. 2: themself and everyone below them. 3: the same, for those who are not of our family by blood, and then also their own relatives by blood, such as the parents and brothers of a son-in-law.
       1: the husbands and wives of all these, unless they have separated. People of our family whom only a marriage of someone else leads to are not in it. */
    function careSet(ix, id) {
      var s = {}, q = [id], h = ours(ix), x, b; if (!ix.p[id]) return s; function of(y) { return !h || !!h[y]; }
      while (q.length) { x = q.shift(); if (s[x]) continue; s[x] = of(x) ? 2 : 3; C.kidsOf(ix, x).forEach(function (k) { if (x === id || of(x) || !of(k.id)) q.push(k.id); }); }
      if (!of(id)) { b = C.bloodSet(ix, id); for (x in b) if (!s[x] && !of(x)) s[x] = 3; }
      Object.keys(s).forEach(function (y) { C.unitsOf(ix, y).forEach(function (w) { var z = C.partner(w, y); if (z && !s[z] && w.src.status !== 'divorced' && (y === id || !of(z))) s[z] = 1; }); });
      for (x in s) if (x !== id && ix.p[x].hidden) delete s[x];                /* a page an Admin hid is an Admin's */
      return s;
    }
    function reach(u) {
      var mm = fresh(), key = u.id + u.role + u.personId + (u.sees || ''); if (mm.u[key]) return mm.u[key];
      var ix = index(), me = u.personId, lim = bounded(u), m = mm.u[key] = { near: C.nearSet(ix, me), care: u.role === 'relative' && me ? careSet(ix, me) : {}, full: null, some: {}, count: {}, given: {}, lv: level(u) }, own, joined = [], theirs = {}, spouse = {}; if (me) C.spousesOf(ix, me).forEach(function (y) { spouse[y] = 1; });
      /* someone who was given one detail by name also learns whose it is, even when that person is otherwise not shown to them */
      if (me) all('people').forEach(function (p) { if (!p.deleted && !p.hidden && p.vis) for (var f in p.vis) if (has(p.vis[f].to, me) && p[f === 'birthYear' ? 'birth' : f]) m.given[p.id] = 1; });
      if (u.role === 'admin' || (!lim && (!ix.main || m.lv === 'all'))) return m;
      own = C.bloodSet(ix, me ? [me] : []); if (me) own[me] = 1;
      var x; if (lim) { if (me) C.spousesOf(ix, me).forEach(function (y) { if (!own[y] && (u.role === 'guest' || m.care[y])) { own[y] = 1; joined.push(y); } }); for (x in m.care) own[x] = 1; }
      else {
        var h = ours(ix);
        if (me) C.spousesOf(ix, me).forEach(function (y) { var b = C.bloodSet(ix, y); for (var z in b) if (!own[z] && !h[z]) theirs[z] = 1; });
        for (x in h) own[x] = 1; for (x in theirs) own[x] = 1;
        Object.keys(ix.p).forEach(function (y) { if (!ix.birth[y] && !ix.step[y] && !ix.own[y]) own[y] = 1; });     /* not linked to anyone yet */
      }
      Object.keys(own).forEach(function (y) { C.spousesOf(ix, y).forEach(function (z) { if (own[z]) return; if (theirs[y]) { m.some[z] = 1; return; } joined.push(z); if (lim) m.some[z] = 1; else own[z] = 1; }); (ix.step[y] || []).forEach(function (w) { [w.a, w.b].forEach(function (z) { if (z && !own[z]) m.some[z] = 1; }); }); });
      if (!lim) Object.keys(own).forEach(function (y) { C.kidsOf(ix, y).forEach(function (k) { own[k.id] = 1; }); });
      joined.forEach(function (z) {                        /* the husband or wife who joins the two families */
        var ps = C.parentsOf(ix, z).filter(function (y) { return !own[y]; }), sib = C.siblingsOf(ix, z).filter(function (y) { return y !== z && !own[y]; });
        /* the level an Admin chose for a relative is about the family of their own husband or wife. After a separation it is names at most, and for other families it is no more than our own family sees of them */
        var lv = !lim || u.role === 'guest' ? m.lv : m.care[z] === 1 && spouse[z] ? m.lv : least(m.lv, spouse[z] ? 'names' : SHOW[settings().kinSees] ? settings().kinSees : 'names');
        if (lv === 'none') return; if (sib.length) m.count[z] = { m: 0, f: 0, o: 0 };
        sib.forEach(function (y) { m.count[z][ix.p[y].gender === 'm' ? 'm' : ix.p[y].gender === 'f' ? 'f' : 'o']++; });
        if (lv !== 'count') ps.concat(sib).forEach(function (y) { if (lv === 'all') own[y] = 1; else m.some[y] = 1; });
      });
      m.full = own; return m;
    }
    /* full: by the normal rules. some: the name only. no: not sent, as if not there */
    function access(u, id) { var m = reach(u); return !m.full || m.full[id] ? 'full' : m.some[id] || m.given[id] ? 'some' : 'no'; }
    function allFull(u, l) { return (l || []).every(function (id) { return access(u, id) === 'full'; }); }
    function nearAll(u, l) { var n = reach(u).near, w = 0; if (!(l || []).length) return 0; for (var i = 0; i < l.length; i++) { if (!n[l[i]]) return 0; w = Math.max(w, n[l[i]]); } return w; }
    function sees(u, p, f) {
      if (OPEN_ALWAYS[f]) return true; var x = entry(p, f);
      if (access(u, p.id) !== 'full') return has(x.to, u.personId) && !pageHidden(u, p);
      return passes(u, x, u.personId === p.id, reach(u).near[p.id] || 0, [p.id]) || tended(u, p, f, x);
    }
    /* what really reaches them: the full birth date tells the year too, and a main photo is also a photo with its own rule */
    function knowsOf(u, p, f) { return f === 'photo' ? sees(u, p, f) && (!p.photo || photoSeen(u, find('photos', p.photo))) : sees(u, p, f) || (f === 'birthYear' && sees(u, p, 'birth')); }
    /* A relative does not see what is for "Brothers and sisters only". On the pages they look after they do see: what they chose or typed there themself, everything about their children
       under 18, and what starts at that level about the rest of their own family, though not about a husband or wife. A level somebody else chose by hand stays closed. */
    function tended(u, p, f, x) {
      if (u.role !== 'relative' || x.v !== 'B' || has(x.not, u.personId)) return false; var c = reach(u).care[p.id]; if (!c) return false;
      return x.by === u.id || (c > 1 && (!!x.s || C.isMinor(p, today()))) || (!!x.s && (p.typed || {})[f === 'birthYear' ? 'birth' : f] === u.id);
    }
    function pageHidden(u, p) { return p.hidden && u.role !== 'admin' && u.personId !== p.id; }
    function viewPerson(u, p) {
      var o = { id: p.id, v: p.v, name: p.name, gender: p.gender, deceased: !!p.deceased }, f;
      var a = access(u, p.id), m = reach(u); if (m.count[p.id]) o.kin = m.count[p.id];
      if (a !== 'full') { o.part = true; if (unnamed(u, p)) { o.name = 'Name kept private'; o.noName = true; } if (!m.given[p.id] || pageHidden(u, p)) return o; }
      else {
        if (pageHidden(u, p)) { o.hidden = true; return o; }
        if (p.hidden) o.hidden = true;
      }
      ['native', 'nick', 'birthplace', 'village', 'town', 'education', 'work', 'phone', 'email', 'address', 'blood', 'death', 'photo'].forEach(function (f) { if (p[f] && sees(u, p, f)) o[f] = p[f]; });
      var me = u.personId === p.id, by = {}, f2; for (f2 in p.vis || {}) if (has(p.vis[f2].to, u.personId) && !me && (p[f2] || (f2 === 'birthYear' && p.birth))) by[f2] = p.vis[f2].at || 1; if (Object.keys(by).length) o.toMe = by;
      if (o.photo && !photoSeen(u, find('photos', o.photo))) delete o.photo;
      if (p.birth) {
        if (sees(u, p, 'birth')) o.birth = p.birth;
        else if (sees(u, p, 'birthYear')) o.birth = { q: p.birth.q === 'about' ? 'about' : 'year', y: p.birth.y, part: true };
      }
      var lim = ['native', 'birthplace', 'town', 'education', 'work', 'death'].filter(function (f) { return o[f] && !wide(p, f); }); if (o.birth && !wide(p, 'birthYear')) lim.push('birthYear'); if (o.birth && !o.birth.part && !wide(p, 'birth')) lim.push('birth'); if (lim.length) o.lim = lim;
      if (a !== 'full') return o;
      if (m.care[p.id]) {                                  /* which pages this relative may change, and what is filled in there without being shown */
        o.care = m.care[p.id]; var shut = Object.keys(TEXT).concat('photo', 'birth', 'death').filter(function (f) { return f !== 'name' && p[f] && (f === 'birth' ? !o.birth || o.birth.part : !o[f]); }); if (shut.length) o.shut = shut;
      }
      if (inner(u) || u.personId === p.id || m.care[p.id]) {
        o.vis = {}; Object.keys(p.vis || {}).forEach(function (f) { if (sees(u, p, f)) o.vis[f] = tierOf(p, f); });
        /* the names on a list are only for the person, whoever made the list, and Admins */
        Object.keys(o.vis).forEach(function (f) { var x = p.vis[f], own = ownChoice(p.id, x.by); if (!me && x.by !== u.id && u.role !== 'admin') return; if (x.to || x.not || own) { o.lists = o.lists || {}; o.lists[f] = { to: x.to || [], not: x.not || [], own: own }; } });
        if (p.noShare) o.noShare = ownChoice(p.id, p.noShare) ? 'own' : true;
        if (C.isMinor(p, today()) && sees(u, p, 'birthYear')) o.minor = true;
      }
      return o;
    }
    /* every level a photo or video must pass. More than one when nobody chose: the family's rule, children, and women's photos */
    function photoLevels(ph) {
      var ppl = ph.people || [], r = rules(), ix = index(), l, women; if (ph.vis) return [{ t: ph.vis, of: ppl }]; if (ph.kind === 'doc') return [{ t: r.doc || 'B', of: ppl }];
      l = [{ t: r[ph.kind === 'video' ? 'video' : 'album'] || 'F', of: ppl }]; if (ppl.some(function (id) { return ix.p[id] && C.isMinor(ix.p[id], today()); })) l.push({ t: 'B', of: ppl });
      women = ppl.filter(function (id) { return ix.p[id] && ix.p[id].gender === 'f'; }); if (r.photoF && women.length) l.push({ t: r.photoF, of: women });
      return l;
    }
    function photoTier(ph) { var s = 'OCBMGF'; return photoLevels(ph).map(function (x) { return x.t; }).sort(function (a, b) { return s.indexOf(a) - s.indexOf(b); })[0]; }
    function photoSeen(u, ph) {
      if (!ph || ph.deleted) return false;
      var ix = index(), me = u.personId, ppl = ph.people || [], main = faces()[ph.id] || [], named = has(ph.to, me) || main.some(function (p) { return has(((p.vis || {}).photo || {}).to, me); });
      if (ppl.some(function (id) { var p = ix.p[id]; return p && pageHidden(u, p); })) return false;
      if (!named) {
        if (!allFull(u, ppl) || (has(ph.not, me) && ph.by !== u.id)) return false;
        var self = has(ppl, me), near = nearAll(u, ppl); if (!photoLevels(ph).every(function (x) { return may(u, x.t, ph.by, self, near, x.of) || (x.t === 'B' && tendedPhoto(u, ph)); })) return false;
      }
      function face(p) { var x = entry(p, 'photo'); return passes(u, x, me === p.id, reach(u).near[p.id] || 0, [p.id]) || tended(u, p, 'photo', x); }
      /* a person's face stays hidden wherever that photo is used as the main photo, and what they chose for their own face also covers other photos that show them */
      if (main.some(function (p) { return pageHidden(u, p) || !(named ? face(p) : sees(u, p, 'photo')); })) return false;
      return ph.by === u.id || !ppl.some(function (id) { var p = ix.p[id]; return p && choseFace(p) && !face(p); });
    }
    /* the same for photos and videos: what they added themself, and those of their own children under 18 with nobody else in them but their own family */
    function tendedPhoto(u, ph) {
      if (u.role !== 'relative') return false; if (ph.by === u.id) return true; var c = reach(u).care, ix = index(), l = ph.people || [];
      return ph.kind !== 'doc' && l.every(function (id) { return !!c[id]; }) && l.some(function (id) { return c[id] > 1 && ix.p[id] && C.isMinor(ix.p[id], today()); });
    }
    /* a name this reader is not told: families joined by marriage, when only the men's names are shown */
    function unnamed(u, p) { return access(u, p.id) === 'some' && reach(u).lv === 'men' && p.gender !== 'm' && !reach(u).given[p.id]; }
    /* someone things can be shared with: anybody whose name this reader knows */
    function shareable(id, u) { var p = isId(id) && find('people', id); if (!p || p.deleted || !u.personId || p.id === u.personId || access(u, p.id) === 'no' || unnamed(u, p) || pageHidden(u, p)) fail('gone', 'This person can’t be chosen.'); return p; }
    function shownPeople(u, l) { return (l || []).filter(function (id) { return access(u, id) !== 'no'; }); }
    function extras(u, x, o) {
      if (x.by === u.id || u.role === 'admin') { if (x.to && x.to.length) o.to = x.to; if (x.not && x.not.length) o.not = x.not; }
      if (has(x.to, u.personId) && x.by !== u.id) o.toMe = x.toAt || 1;
      if (x.love && x.love.length) o.love = { n: x.love.length, me: x.love.indexOf(u.id) >= 0, who: x.love.map(function (i) { return (find('users', i) || {}).personId; }).filter(function (i) { return i && access(u, i) !== 'no'; }) };
      return o;
    }
    /* somebody else named people here. Who they are is only for the one who chose, the person it is about and Admins */
    function listed(x, u) { return !!x && x.by !== u.id && u.role !== 'admin' && !!((x.to || []).length || (x.not || []).length); }
    function viewPhoto(u, ph) { return extras(u, ph, { id: ph.id, v: ph.v, kind: ph.kind, caption: ph.caption, title: ph.title, year: ph.year, people: shownPeople(u, ph.people), vis: photoTier(ph), by: ph.by, at: ph.at, mime: ph.mime, w: ph.w, h: ph.h, dur: ph.dur, size: ph.size, lim: widePhoto(ph) ? undefined : 1 }); }
    function viewStory(u, x) { return extras(u, x, { lim: (x.vis || rules().story || 'F') !== 'F' || (x.not || []).length ? 1 : undefined, id: x.id, v: x.v, title: x.title, text: x.text, year: x.year, people: shownPeople(u, x.people), vis: x.vis || rules().story || 'F', by: x.by, at: x.at }); }
    function storySeen(u, s) {
      if (!s || s.deleted) return false; var ix = index(), me = u.personId;
      if ((s.people || []).some(function (id) { var p = ix.p[id]; return p && pageHidden(u, p); })) return false;
      if (has(s.to, me)) return true;
      return allFull(u, s.people) && (passes(u, { v: s.vis || rules().story || 'F', by: s.by, not: s.not }, has(s.people, me), nearAll(u, s.people), s.people) || (u.role === 'relative' && s.by === u.id && (s.vis || rules().story) === 'B'));
    }
    function userName(id) { var u = find('users', id), p = u && u.personId && find('people', u.personId); return p ? p.name : 'Someone'; }

    /* ---------- sign-in ---------- */
    /* A phone is known after an invite link was used on it, or an Admin allowed it. Its key is kept only as a hash. */
    function phoneKey(dev) { return typeof dev === 'string' && /^[a-z0-9]{20,80}$/.test(dev) ? sha256(env.pepper + 'phone' + dev) : null; }
    function knows(user, dev) { var k = phoneKey(dev); return !!k && (user.phones || []).indexOf(k) >= 0; }
    function trust(user, k) { if (k && (user.phones || []).indexOf(k) < 0) { var u = copy(find('users', user.id)); u.phones = (u.phones || []).concat(k).slice(-10); st.put('users', u); } }
    function newSession(user, r, wait) {
      var tok = env.random(), s = { id: sha256(tok), userId: user.id, at: now, exp: now + (wait ? DAY : 90 * DAY), device: text(r.device, 60) }, k = phoneKey(r.dev);
      if (wait) { s.wait = true; if (k) s.phone = k; } st.put('sessions', s); if (!wait) trust(user, k); return tok;
    }
    function adminPhoneLive() { return all('sessions').some(function (s) { var u = !s.wait && s.exp > now && find('users', s.userId); return u && u.active && u.role === 'admin'; }); }
    function who(req) {
      if (typeof req.token !== 'string' || !req.token) fail('signin', 'Please sign in.');
      var s = find('sessions', sha256(req.token)), u = s && find('users', s.userId);
      if (!s || !u || !u.active || s.exp < now) fail('signin', 'Please sign in again.');
      if (s.wait) fail('wait', 'Waiting for an Admin to allow this phone.');
      u = copy(u); u.sid = s.id; return u;
    }
    function goodPin(p) {
      if (typeof p !== 'string' || !/^\d{6}$/.test(p)) fail('input', 'The PIN must be 6 numbers.');
      if (/^(\d)\1+$/.test(p) || '01234567890'.indexOf(p) >= 0 || '09876543210'.indexOf(p) >= 0) fail('input', 'That PIN is too easy to guess. Please choose another.');
    }
    function setPin(u, pin) { goodPin(pin); u.salt = env.random(); u.pin = slow(pin, u.salt, env.pepper); }
    function oldPin(u, pin, msg) {
      var x = find('users', u.id), key = 'pin' + u.id, a = copy(find('attempts', key) || { id: key, fails: 0, until: 0 }); if (a.until > now) fail('locked', 'Too many wrong tries. Try again in 15 minutes.');
      if (!same(slow(String(pin || ''), x.salt, env.pepper), x.pin)) { a.fails++; a.at = now; if (a.fails >= 5) { a.fails = 0; a.until = now + 9e5; } st.put('attempts', a); st.flush(); fail('wrong', msg); }
      if (find('attempts', key)) st.del('attempts', key);
    }
    function openInvite(code) {
      var i = find('invites', sha256(String(code || '')));
      if (!i || i.used || i.exp < now) fail('invite', 'This invite link has expired or was already used. Ask an Admin for a new one.');
      return i;
    }
    function dropSessions(userId, keep) { all('sessions').slice().forEach(function (s) { if (s.userId === userId && s.id !== keep) st.del('sessions', s.id); }); }
    function admins() { return all('users').filter(function (u) { return u.active && u.role === 'admin'; }); }
    function makeInvite(o) {
      all('invites').slice().forEach(function (i) { if (o.userId ? i.userId === o.userId : i.personId && i.personId === o.personId) st.del('invites', i.id); });
      var c = env.random().slice(0, 40); o.id = sha256(c); o.exp = now + 48 * HOUR; o.at = now; st.put('invites', o); return c;
    }

    /* ---------- changes ---------- */
    function cleanPerson(set, u) {
      var o = {}, f;
      for (f in TEXT) if (f in set) o[f] = text(set[f], TEXT[f]);
      if ('name' in o && !o.name) fail('input', 'Please enter a name.');
      if ('gender' in set) o.gender = { m: 'm', f: 'f' }[set.gender] || 'o';
      if ('deceased' in set) o.deceased = !!set.deceased;
      if ('birth' in set) o.birth = C.cleanDate(set.birth);
      if ('death' in set) o.death = C.cleanDate(set.death);
      if ('photo' in set) o.photo = isId(set.photo) ? set.photo : null;
      if ('hidden' in set) o.hidden = !!set.hidden;
      if ('noShare' in set) o.noShare = set.noShare ? (u ? u.id : text(set.noShare, 40)) : null;
      return o;
    }
    function cleanUnit(set) {
      var o = {};
      ['a', 'b'].forEach(function (k) { if (k in set) o[k] = isId(set[k]) ? set[k] : null; });
      if ('children' in set) { var seen = {}; o.children = (Array.isArray(set.children) ? set.children : []).filter(function (c) { if (!c || !isId(c.id) || seen[c.id]) return false; seen[c.id] = 1; return true; }).slice(0, 200).map(function (c) { return { id: c.id, type: c.type === 'adopted' || c.type === 'step' ? c.type : 'birth' }; }); }
      if ('date' in set) o.date = C.cleanDate(set.date);
      if ('place' in set) o.place = text(set.place, 120);
      if ('status' in set) o.status = set.status === 'divorced' ? 'divorced' : 'married';
      if ('seq' in set) o.seq = Number(set.seq) || 0;
      return o;
    }
    function cleanItem(t, set) {
      var o = {}, y;
      if ('people' in set) { o.people = ids(set.people); if (!o.people.length) fail('input', 'Choose at least one person.'); }
      if ('vis' in set) o.vis = tier(set.vis); ['to', 'not'].forEach(function (k) { if (k in set) o[k] = few(set[k]); }); if (o.vis === 'O' && !('to' in set)) o.to = [];
      if ('year' in set) { y = parseInt(set.year, 10); o.year = y >= 1000 && y <= 2200 ? y : null; }
      if ('title' in set) o.title = text(set.title, 120);
      if (t === 'photos') { if ('caption' in set) o.caption = text(set.caption, 500); }
      else if ('text' in set) o.text = text(set.text, 15000);
      return o;
    }
    function cleanSettings(set) {
      var o = {};
      if ('appName' in set) o.appName = text(set.appName, 60) || 'Family Tree';
      if ('lang' in set) o.lang = C.LANGS.indexOf(set.lang) >= 0 ? set.lang : '';
      if ('innerLabel' in set) o.innerLabel = text(set.innerLabel, 40);
      if ('country' in set) o.country = text(set.country, 4).replace(/\D/g, '') || '91';
      ['guestSees', 'kinSees'].forEach(function (k) { if (k in set) o[k] = SHOW[set[k]] ? set[k] : ''; });
      if ('mainUnit' in set) o.mainUnit = isId(set.mainUnit) ? set.mainUnit : null;
      if ('rules' in set) { o.rules = {}; Object.keys(set.rules || {}).forEach(function (k) { var t = tier(set.rules[k]); if (RULED[k] === 1 && t && t !== 'O') o.rules[k] = t; }); }
      if ('outside' in set) o.outside = set.outside === 'off' || set.outside === 'own' ? set.outside : 'admin';
      if ('theme' in set) o.theme = /^[a-z]{1,16}$/.test(set.theme) ? set.theme : '';
      if ('words' in set) { o.words = {}; Object.keys(set.words || {}).slice(0, 500).forEach(function (k) { if (/^(Hindi|Urdu|Telugu)\|[A-Zey ]{1,20}$/.test(k)) { var v = text(set.words[k], 60); if (v) o.words[k] = v; } }); }
      return o;
    }
    var CLEAN = { people: cleanPerson, units: cleanUnit, photos: function (s) { return cleanItem('photos', s); }, stories: function (s) { return cleanItem('stories', s); }, settings: cleanSettings };

    /* true when this person can sign in and already sees everyone on the list */
    function openTo(pid, l) { var x = userOf(pid); return !!x && allFull(x, l); }
    /* 'yes' may do it, 'ask' needs approval, 'no' never */
    function decide(u, ops) {
      if (u.role === 'admin') return 'yes';
      if (!u.personId) return 'no';
      if (u.role === 'relative') return tend(u, ops);
      var me = u.personId, ix = C.index(live()), mine = u.role === 'inner' ? C.branchSet(ix, me) : {}, made = {}, linked = {}, verdict = 'yes';
      if (u.role !== 'inner') mine[me] = 1;
      function worse(v) { if (v === 'no' || verdict === 'no') verdict = 'no'; else if (v === 'ask') verdict = 'ask'; }
      ops.forEach(function (o) { if (o.t === 'people' && o.create) made[o.id] = 1; });
      ops.forEach(function (o) {
        var cur = o.create ? null : find(o.t, o.id), set = o.set || {};
        /* what this reader cannot fully see, they cannot change either, or a hidden name could be lost from a row */
        if (o.t === 'people' && cur && access(u, cur.id) !== 'full') return worse('no');
        if (o.t === 'units' && cur && !allFull(u, [cur.a, cur.b].concat((cur.children || []).map(function (c) { return c.id; })).filter(Boolean).filter(function (id) { var p = find('people', id); return p && !p.deleted; }))) return worse('no');
        if (o.t === 'settings') return worse('no');
        if (o.t === 'photos' || o.t === 'stories') {
          var tagged = (cur || set).people || [];
          /* giving it to someone who may not see everyone in it needs an OK, unless they are all of this reader's own branch */
          if (few(set.to).some(function (id) { return !has((cur || {}).to, id) && !openTo(id, tagged); }) && !tagged.every(function (id) { return mine[id]; })) worse('ask');
          if (cur && cur.by === u.id) return;
          if (!tagged.some(function (id) { return mine[id]; })) worse(u.role === 'inner' ? 'ask' : 'no');
          else if (cur && u.role !== 'inner') worse('no');
          return;
        }
        if (u.role !== 'inner') { if (o.t !== 'people' || o.create || o.del || o.id !== me || 'hidden' in set) worse('no'); return; }
        if (o.t === 'people') { if ('hidden' in set) return worse('no'); if (!o.create && !mine[o.id]) worse('ask'); return; }
        /* units */
        var ok = cur ? mine[cur.a] || mine[cur.b] : mine[set.a] || mine[set.b];
        var before = cur ? [cur.a, cur.b].concat((cur.children || []).map(function (c) { return c.id; })) : [];
        var after = [set.a, set.b].concat((set.children || []).map(function (c) { return c.id; })).filter(Boolean);
        if (after.some(function (id) { return before.indexOf(id) < 0 && !mine[id] && !made[id]; })) ok = false;
        if (ok) after.forEach(function (id) { linked[id] = 1; }); else worse('ask');
      });
      Object.keys(made).forEach(function (id) { if (!linked[id]) worse(u.role === 'inner' ? 'ask' : 'no'); });
      return verdict;
    }

    /* The same for a relative, who looks after their own family. Our family's pages, and taking anyone out of the tree, always wait for an OK. Only somebody they added themself, who cannot sign in, they may also remove */
    function tend(u, ops) {
      var care = reach(u).care, made = {}, linked = {}, verdict = 'yes';
      function worse(v) { if (v === 'no' || verdict === 'no') verdict = 'no'; else verdict = 'ask'; }
      function here(id) { var p = id && find('people', id); return !!p && !p.deleted; }
      ops.forEach(function (o) { if (o.t === 'people' && o.create) made[o.id] = 1; });
      ops.forEach(function (o) {
        var cur = o.create ? null : find(o.t, o.id), set = o.set || {};
        if (o.t === 'settings') return worse('no');
        if (o.t === 'people') {
          if ('hidden' in set || (cur && access(u, cur.id) !== 'full')) return worse('no'); if (o.create) return;
          if (!care[o.id] || (o.del && (!cur || cur.addedBy !== u.id || userOf(o.id))) || (care[o.id] === 1 && ('vis' in set || 'noShare' in set))) worse('ask'); return;
        }
        if (o.t === 'photos' || o.t === 'stories') {
          var tagged = (cur || set).people || [];
          if (few(set.to).some(function (id) { return !has((cur || {}).to, id) && !openTo(id, tagged); }) && !tagged.every(function (id) { return care[id] > 1; })) worse('ask');
          if (cur ? cur.by !== u.id : !tagged.some(function (id) { return care[id]; })) worse('ask'); return;
        }
        /* a couple and their children: as it was, and as it would be */
        var kid = function (c) { return c && c.id; }, pair = cur ? [cur.a, cur.b].filter(here) : [], kids = cur ? (cur.children || []).map(kid).filter(here) : [];
        if (cur && !allFull(u, pair.concat(kids))) return worse('no');
        var pair2 = ['a', 'b'].map(function (k) { return k in set ? set[k] : cur && cur[k]; }).filter(Boolean), kids2 = 'children' in set ? (Array.isArray(set.children) ? set.children : []).map(kid).filter(Boolean) : kids, was = pair.concat(kids), all = pair2.concat(kids2), old = kids2.filter(function (id) { return !made[id]; });
        var ok = !o.del && was.every(function (id) { return all.indexOf(id) >= 0; }) && all.every(function (id) { return was.indexOf(id) >= 0 || made[id] || care[id]; });
        /* their own marriage or that of someone in their own family, or new parents, brothers and sisters for someone who is not of our family */
        if (ok && !pair2.some(function (id) { return care[id] > 1; })) ok = pair2.every(function (id) { return made[id]; }) && old.length > 0 && old.every(function (id) { return care[id] === 3; });
        if (ok) all.forEach(function (id) { linked[id] = 1; }); else worse('ask');
      });
      Object.keys(made).forEach(function (id) { if (!linked[id]) worse('ask'); });
      return verdict;
    }

    function checkOps(ops) {
      if (!Array.isArray(ops) || !ops.length || ops.length > 400) fail('input', 'Nothing to save.');
      ops.forEach(function (o) {
        if (!o || !CLEAN[o.t] || (o.t === 'settings' ? o.id !== 'main' : !isId(o.id))) fail('input', 'This change could not be read.');
        if (o.create && o.t !== 'settings' && find(o.t, o.id)) fail('input', 'This was already saved.');
        if (o.t === 'photos' && o.create && !o.file) fail('input', 'The photo is missing.');
      });
    }
    function loops(ix) { /* nobody may be their own ancestor */
      var state = {};
      function walk(id) {
        if (state[id] === 1) return true; if (state[id] === 2) return false; state[id] = 1;
        var bad = C.unitsOf(ix, id).some(function (u) { return u.kids.some(function (k) { return walk(k.id); }); });
        state[id] = 2; return bad;
      }
      return Object.keys(ix.p).some(walk);
    }
    /* apply already-permitted operations. actor = whose words these are, via = who approved */
    function apply(actor, ops, o) {
      o = o || {}; var batch = o.batch || env.random().slice(0, 16), shape = false, staged = [], conflicts = [];
      ops.forEach(function (op) {
        var cur = op.t === 'settings' ? settings() : find(op.t, op.id), set = op.raw || CLEAN[op.t](op.set || {}, actor), next, act = 'edit', k;
        if (op.create) {
          if (op.t === 'people' && !set.name) fail('input', 'Please enter a name.');
          next = { id: op.id, v: 0 }; act = 'create';
          if (op.t === 'photos' || op.t === 'stories') { next.by = actor.id; next.at = now; }
          if (op.t === 'units') { next.children = []; next.a = next.b = null; next.seq = now; }
          if (op.t === 'people') next.addedBy = actor.id;
          if (op.file) for (k in op.file) next[k] = op.file[k];
        } else {
          if (!cur) fail('gone', 'This was removed by someone else.');
          if (!o.force && op.base != null && op.base !== cur.v) { conflicts.push(op); return; }
          next = copy(cur);
        }
        if (cur && !op.raw) {
          if (op.t === 'people') { for (k in set) if (cur[k] && !sees(actor, cur, k)) fail('private', 'Someone has already added this detail privately, so it can’t be changed here.'); }
          if ((op.t === 'photos' || op.t === 'stories') && !(op.t === 'photos' ? photoSeen(actor, cur) : storySeen(actor, cur)) && !op.restore) fail('gone', 'This is no longer available.');
        }
        if (op.t === 'people' && cur && !op.raw && 'noShare' in set) { if (cur.noShare && set.noShare) set.noShare = cur.noShare; else if (cur.noShare && cur.noShare !== actor.id && ownChoice(cur.id, cur.noShare)) fail('private', cur.name + ' chose this, so only they can change it.'); }
        if (op.t === 'units' && set.children && cur) { /* keep people in the Bin at their place in the row */
          (cur.children || []).forEach(function (c, i) {
            var p = find('people', c.id); if (!p || !p.deleted || set.children.some(function (x) { return x.id === c.id; })) return;
            var at = 0; for (var j = i - 1; j >= 0; j--) { var z = set.children.map(function (x) { return x.id; }).indexOf(cur.children[j].id); if (z >= 0) { at = z + 1; break; } }
            set.children.splice(at, 0, c);
          });
        }
        var before = {}, after = {}, vis = {};
        for (k in set) { if (JSON.stringify(cur && cur[k] != null ? cur[k] : null) === JSON.stringify(set[k])) continue; before[k] = cur && cur[k] != null ? cur[k] : null; after[k] = set[k]; next[k] = set[k]; }
        if (op.t === 'people' && op.set && op.set.vis && !op.raw) {
          var nv = copy(next.vis || {});
          Object.keys(op.set.vis).forEach(function (f) {
            if (OPEN_ALWAYS[f] || !(f in TEXT || f === 'birth' || f === 'birthYear' || f === 'death' || f === 'photo')) return;
            var was = nv[f] && entry(next, f), x = cleanVis(op.set.vis[f], was); if (!x || (was && sameVis(was, x)) || (cur && !sees(actor, cur, f))) return;
            /* what somebody chose for themself, nobody else can open or close */
            if (cur && was && was.by !== actor.id && ownChoice(cur.id, was.by)) fail('private', cur.name + ' chose who can see this, so only they can change it.');
            x.by = was && was.v === x.v ? was.by : actor.id; x.at = now; delete x.s; if (untouched(next, f, x, was, actor.personId === op.id, op.names)) x.s = 1; if (x.s && !x.to && !x.not) delete nv[f]; else nv[f] = x;
          });
          if (JSON.stringify(nv) !== JSON.stringify((cur || {}).vis || {})) { before.vis = (cur && cur.vis) || null; after.vis = nv; next.vis = nv; }
        }
        if (op.t === 'people') {                             /* a relative keeps seeing what they typed on the page of someone they look after */
          var ty = copy(next.typed || {}); for (k in after) if ((k in TEXT && k !== 'name') || k === 'birth' || k === 'death' || k === 'photo') { if (actor.role === 'relative' && actor.personId !== op.id && after[k] && (!op.raw || ty[k] === actor.id)) ty[k] = actor.id; else delete ty[k]; }
          if (Object.keys(ty).length) next.typed = ty; else delete next.typed;
        }
        if ((op.t === 'photos' || op.t === 'stories') && cur && ('vis' in after || 'to' in after) && ((after.vis || cur.vis) === 'O' || cur.vis === 'O') && cur.by !== actor.id) fail('private', 'Only the person who added this can mark it Only me.');
        if ((op.t === 'photos' || op.t === 'stories') && 'to' in after) next.toAt = now;
        if (op.del) { if (op.t === 'settings') fail('input', 'This can’t be deleted.'); before.deleted = null; after.deleted = now; next.deleted = now; act = 'delete'; }
        if (op.restore) { before.deleted = cur.deleted; after.deleted = null; delete next.deleted; act = 'restore'; }
        if (act === 'edit' && !Object.keys(after).length) return;
        if (op.t === 'units' || op.t === 'people') shape = true;
        if (op.t === 'people') for (k in after) vis[k] = { v: tierOf(next, k), by: ((next.vis || {})[k] || {}).by };
        next.v = (cur ? cur.v || 0 : 0) + 1; next.changed = now;
        staged.push({ t: op.t, rec: next, old: cur ? copy(cur) : null, act: act, before: before, after: after, vis: vis });
      });
      if (conflicts.length) return { conflict: conflicts };
      staged.forEach(function (s) { st.put(s.t, s.rec); });
      if (shape) {
        var bad = null, ps = {}, ix; all('people').forEach(function (p) { ps[p.id] = 1; });
        staged.forEach(function (s) {
          if (s.t !== 'units') return; var u = s.rec;
          if (u.a && u.a === u.b) bad = 'A person can’t be married to themselves.';
          [u.a, u.b].concat((u.children || []).map(function (c) { return c.id; })).forEach(function (id) { if (id && !ps[id]) bad = 'Someone in this change no longer exists.'; });
          (u.children || []).forEach(function (c) {
            if (c.id === u.a || c.id === u.b) bad = 'A person can’t be their own child.';
            if (c.type !== 'step' && !u.deleted && all('units').some(function (x) { return x.id !== u.id && !x.deleted && (x.children || []).some(function (y) { return y.id === c.id && y.type !== 'step'; }); })) bad = 'This person already has parents in the tree.';
          });
        });
        if (!bad) { ix = C.index(live()); if (loops(ix)) bad = 'This would make someone their own ancestor.'; }
        if (bad) { staged.reverse().forEach(function (s) { if (s.old) st.put(s.t, s.old); else st.del(s.t, s.rec.id); }); fail('input', bad); }
      }
      staged.forEach(function (s) {
        var r = s.rec, label = s.t === 'people' ? r.name : s.t === 'photos' ? r.title || r.caption || 'Photo' : s.t === 'stories' ? r.title || 'Story' : s.t === 'units' ? [r.a, r.b].map(function (x) { return x && (find('people', x) || {}).name; }).filter(Boolean).join(' and ') || 'Brothers and sisters' : 'Settings';
        st.append('changes', { id: env.random().slice(0, 16), batch: batch, at: now, by: actor.id, via: o.via || null, t: s.t, rid: r.id, act: s.act, v: r.v, label: label, before: s.before, after: s.after, vis: s.vis });
      });
      if (staged.length) bump();
      return { batch: staged.length ? batch : null };
    }
    function commit(u, ops, note, rid) {
      checkOps(ops);
      var d = decide(u, ops);
      if (d === 'no') fail('denied', u.role === 'relative' ? 'You can only change your own family. Ask an Admin for help with this.' : 'You can only change your own page. Ask an Admin for help with this.');
      if (d === 'ask') {
        /* check now that it could work, so that approvers never receive a broken request */
        ops.forEach(function (op) { if (op.t === 'people' && !op.create) { var cur = find('people', op.id); if (!cur) fail('gone', 'This was removed by someone else.'); for (var k in cleanPerson(op.set || {})) if (cur[k] && !sees(u, cur, k)) fail('private', 'Someone has already added this detail privately, so it can’t be changed here.'); } });
        if (all('pending').filter(function (p) { return p.by === u.id && p.state === 'open'; }).length >= 100) fail('busy', 'You already have many changes waiting. Please wait for those first.');
        if (JSON.stringify(ops).length > 45000) fail('input', 'This is too much for one request. Please split it.');
        st.put('pending', { id: rid || env.random().slice(0, 16), by: u.id, at: now, state: 'open', note: text(note, 200), ops: ops }); bump();
        return { asked: true };
      }
      var r = apply(u, ops, { batch: rid });
      if (r.conflict) fail('conflict', 'Someone else changed this while you were editing.', { theirs: r.conflict.map(function (o) { var c = find(o.t, o.id); return { t: o.t, id: o.id, rec: o.t === 'people' ? viewPerson(u, c) : o.t === 'settings' ? null : o.t === 'photos' ? viewPhoto(u, c) : o.t === 'stories' ? viewStory(u, c) : c }; }) });
      return r;
    }
    function revert(u, list, strict) {
      var ops = [];
      list.forEach(function (c) { /* newest first */
        var cur = c.t === 'settings' ? settings() : find(c.t, c.rid);
        if (!cur) { if (strict) fail('gone', 'This can’t be undone any more.'); return; }
        if (strict && c.t !== 'settings' && cur.v !== c.v) fail('conflict', 'Someone changed this after you, so Undo is not possible. An Admin can bring back an earlier version from History.');
        if (c.act === 'create') { if (!cur.deleted) ops.push({ t: c.t, id: c.rid, raw: {}, del: true }); }
        else if (c.act === 'delete') { if (cur.deleted) ops.push({ t: c.t, id: c.rid, raw: {}, restore: true }); }
        else if (c.act === 'restore') ops.push({ t: c.t, id: c.rid, raw: {}, del: true });
        else {
          var raw = copy(c.before); delete raw.deleted;
          if (c.t === 'people' && 'vis' in raw) {                /* an older version never undoes what somebody chose for themself */
            var old = raw.vis || {}, v = {}, f, y; for (f in old) v[f] = old[f];
            for (f in cur.vis || {}) { y = cur.vis[f]; if (y.by !== u.id && (y.v === 'O' || ownChoice(cur.id, y.by))) v[f] = y; }
            raw.vis = v;
          }
          if (c.t === 'people' && 'noShare' in raw && cur.noShare && cur.noShare !== u.id && ownChoice(cur.id, cur.noShare)) delete raw.noShare;
          ops.push({ t: c.t, id: c.rid, raw: raw });
        }
      });
      if (!ops.length) fail('gone', 'There is nothing left to bring back here.');
      return apply(u, ops);
    }

    /* ---------- photos ---------- */
    function sniff(b64) {
      if (typeof b64 !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(b64.slice(0, 200))) return null;
      return /^\/9j\//.test(b64) ? 'image/jpeg' : /^iVBORw0KGgo/.test(b64) ? 'image/png' : /^UklGR/.test(b64) ? 'image/webp' : /^JVBERi/.test(b64) ? 'application/pdf' : null;
    }
    /* the first bytes of mp4, mov, 3gp, webm and mkv files */
    function movie(b64) { return /^GkXfo/.test(b64) || /^[A-Za-z0-9+\/]{6}(Z0eX|1vb3|1kYX|dpZG|ZyZW)/.test(b64.slice(0, 20)); }
    function storeFiles(id, req, doc) {
      var m = sniff(req.full), tm = req.thumb ? sniff(req.thumb) : null;
      if (!m || (m === 'application/pdf' && !doc) || (req.thumb && (!tm || tm === 'application/pdf'))) fail('input', 'This file type can’t be added. Use a photo' + (doc ? ' or a PDF.' : '.'));
      if (req.full.length > 11e6 || (req.thumb || '').length > 4e5) fail('input', 'This file is too large. The limit is 8 MB.');
      var ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };
      return { mime: m, tmime: tm, file: env.files.put(id + ext[m], m, req.full), thumb: req.thumb ? env.files.put(id + '-small' + ext[tm], tm, req.thumb) : null, w: +req.w || null, h: +req.h || null };
    }

    /* ---------- videos ----------
       A video is too large for one message, so it travels in pieces. The address Google gives for the upload stays in this script's private cache. */
    var PIECE = 2621440, VIDEO_MAX = 104857600, KEEP_FREE = 1.5 * 1073741824;
    function upKey(u, id) { return 'up' + sha256(u.id + id).slice(0, 40); }
    function upload(u, id) { var s = env.cache.get(upKey(u, id)); if (!s) fail('gone', 'The upload took too long. Please add the video again.'); return JSON.parse(s); }
    function videoOp(r) { return { t: 'photos', id: r.id, create: true, set: r.set || {}, file: {} }; }

    /* ---------- sharing with someone outside the family ----------
       A link opens one page made for it: only the chosen details, for a few days. Only a hash of the link's code is kept.
       Everything is checked again each time it is opened, as if the person who shared it were looking. */
    var ENDED = 'This link has ended. Please ask the person who sent it for a new one.';
    function outside() { var o = settings().outside; return o === 'off' || o === 'own' ? o : 'admin'; }
    function shareOf(sid) { return copy(all('shares').filter(function (s) { return s.sid === sid; })[0] || fail('gone', 'This link no longer exists.')); }
    function about(s) { if (s.kind === 'person') return [s.rid]; var x = find(s.kind === 'story' ? 'stories' : 'photos', s.rid); return x ? x.people || [] : []; }
    function limited(p, f) { var x = entry(p, f); return !!TOUCHY[f] || x.v !== 'F' || !!(x.not || []).length; }
    /* what the sharer may put in, and who else has to agree first */
    function shareCheck(u, s) {
      var mode = outside(), adm = u.role === 'admin', mine = u.role === 'inner' ? C.branchSet(index(), u.personId) : {}, need = {}, p, x; mine[u.personId] = 1;
      if (mode === 'off') fail('denied', 'An Admin has turned off sharing outside the family.');
      function person(id, ask) {                          /* ask: their own OK is needed. Without a sign-in, their branch or an Admin decides */
        var q = find('people', id), own; if (!q || q.deleted || access(u, id) !== 'full' || pageHidden(u, q)) fail('gone', 'This is no longer available.');
        if (q.noShare) fail('private', (id === u.personId ? 'You have' : q.name + ' has') + ' chosen never to be shared outside the family.');
        if (ask && id !== u.personId) { own = userOf(id); if (own) need[own.id] = 1; else if (!adm && !mine[id]) need.admin = 1; } return q;
      }
      if (s.kind === 'person') {
        p = person(s.rid, false); s.fields = s.fields.filter(function (f) { return OUTSIDE[f] && p[f === 'birthYear' ? 'birth' : f] && sees(u, p, f); });
        if (C.isMinor(p, today())) s.fields = s.fields.filter(function (f) { return !TOUCHY[f]; });          /* a child's photo, birth date and contact details never go out on a page */
        s.ok = s.fields.filter(function (f) { return limited(p, f); }); person(s.rid, !adm || s.ok.length > 0);
      } else {
        x = find(s.kind === 'story' ? 'stories' : 'photos', s.rid); if (!x || !(s.kind === 'story' ? storySeen(u, x) : photoSeen(u, x))) fail('gone', 'This is no longer available.');
        if (x.kind === 'doc') fail('denied', 'Documents stay inside the family.');
        s.ok = (x.people || []).filter(function (id) { var q = person(id, false), l = s.kind !== 'story' && limitedFace(q); if (l) person(id, true); return l; });
        if (x.by !== u.id && !adm) need.admin = 1;
      }
      if (!adm && mode === 'admin') need.admin = 1;
      return Object.keys(need);
    }
    function limitedFace(p) { var x = entry(p, 'photo'); return x.v !== 'F' || !!(x.not || []).length; }
    function openShare(r) {
      var s = find('shares', sha256(String(r.code || ''))); if (!s || s.kind === 'see') fail('share', ENDED);
      if (s.state === 'ask') fail('sharewait', 'The family has not said yes to this link so far. Please try again later.');
      if (s.state !== 'on' || s.exp < now || outside() === 'off') fail('share', ENDED); return s;
    }
    function visitKey(r) { return typeof r.key === 'string' && /^[a-z0-9]{16,64}$/.test(r.key) ? sha256('visit' + r.key).slice(0, 24) : fail('input', 'This page could not be opened. Please try again.'); }
    function visiting(s, k) { return (s.seen || []).some(function (v) { return v.k === k && v.at > now - HOUR; }); }
    function shareView(s) {
      var m = find('users', s.by), ix = index(), o = { app: settings().appName, from: userName(s.by), to: s.to, note: s.note, kind: s.kind, exp: s.exp, sid: s.sid }, p, x; if (!m || !m.active) fail('share', ENDED);
      if (s.kind === 'person') {
        p = ix.p[s.rid]; if (!p || p.noShare || access(m, p.id) !== 'full' || pageHidden(m, p)) fail('share', ENDED);
        o.person = { name: p.name, gender: p.gender, late: !!p.deceased };
        s.fields.forEach(function (f) {
          if (!p[f === 'birthYear' ? 'birth' : f] || !sees(m, p, f) || (limited(p, f) && s.ok.indexOf(f) < 0)) return;     /* closed since the link was made */
          if (f === 'photo') { x = find('photos', p.photo); if (photoSeen(m, x)) o.photo = { id: x.id, w: x.w, h: x.h }; }
          else if (f === 'birthYear') { if (!o.person.birth) o.person.birth = { q: p.birth.q === 'about' ? 'about' : 'year', y: p.birth.y }; } else o.person[f] = p[f];
        });
        var named = function (id) { var q = ix.p[id]; return q && !q.noShare && !q.hidden; }, wed = function (id) { return C.unitsOf(ix, id).some(function (y) { return C.partner(y, id) && y.src.status !== 'divorced'; }); };
        if (s.par) o.parents = C.parentsOf(ix, p.id).filter(named).map(function (id) { return { name: ix.p[id].name, gender: ix.p[id].gender, late: !!ix.p[id].deceased }; });
        if (s.kin !== 'none') {
          var sib = C.siblingsOf(ix, p.id).filter(function (id) { return id !== p.id; }), n = { m: 0, f: 0, o: 0, wm: 0, wf: 0, wo: 0 }; sib.forEach(function (id) { var g = ix.p[id].gender; g = g === 'm' || g === 'f' ? g : 'o'; n[g]++; if (wed(id)) n['w' + g]++; }); o.kin = n;
          if (s.kin === 'names' || s.kin === 'men') o.kinNames = sib.filter(named).filter(function (id) { return s.kin === 'names' || ix.p[id].gender === 'm'; }).map(function (id) { return ix.p[id].name; });
        }
        return o;
      }
      x = find(s.kind === 'story' ? 'stories' : 'photos', s.rid); if (!x || !(s.kind === 'story' ? storySeen(m, x) : photoSeen(m, x))) fail('share', ENDED);
      if ((x.people || []).some(function (id) { var q = ix.p[id]; return q && (q.noShare || (s.kind !== 'story' && limitedFace(q) && (s.ok || []).indexOf(id) < 0)); })) fail('share', ENDED);
      o.item = s.kind === 'story' ? { title: x.title, text: x.text, year: x.year } : { id: x.id, title: x.title, caption: x.caption, year: x.year, w: x.w, h: x.h, dur: x.dur, size: x.size, mime: x.mime };
      if (s.who) o.people = (x.people || []).map(function (id) { return ix.p[id]; }).filter(function (q) { return q && !q.hidden; }).map(function (q) { return q.name; });
      return o;
    }
    /* a link as the family sees it: never its code */
    function viewShare(u, s) {
      var l = about(s), x = s.kind === 'person' ? null : find(s.kind === 'story' ? 'stories' : 'photos', s.rid), ok = s.kind === 'person' ? access(u, s.rid) !== 'no' : x && (s.kind === 'story' ? storySeen(u, x) : photoSeen(u, x));
      return { id: s.sid, kind: s.kind, rid: ok ? s.rid : null, title: !ok || !x ? '' : x.title || x.caption || '', fields: s.fields || [], kin: s.kin, par: !!s.par, who: !!s.who, by: s.by, byName: u.role === 'admin' || access(u, (find('users', s.by) || {}).personId) !== 'no' ? userName(s.by) : 'A relative', mine: s.by === u.id, me: has(l, u.personId), to: s.to, note: s.note, at: s.at, exp: s.exp, max: s.max || 0, opens: s.opens || 0, last: s.last || 0, pin: !!s.pin,
        state: s.state === 'on' && (s.exp < now || (s.max && s.opens >= s.max)) ? 'over' : s.state, why: s.why || '', answer: s.state === 'ask' && ((s.need || []).indexOf(u.id) >= 0 || (u.role === 'admin' && (s.need || []).indexOf('admin') >= 0)) };
    }
    /* "May I see this?" goes to the person. Without a sign-in of their own, to an Admin or the branch */
    function seeMine(u, s) { var own = userOf(s.rid); return own ? own.id === u.id : u.role === 'admin' || (u.role === 'inner' && !!C.branchSet(index(), u.personId)[s.rid]); }

    /* ---------- backups ---------- */
    function snapshot() {
      var d = { app: 'family-tree', format: 1, at: now };
      ['people', 'units', 'photos', 'stories', 'users', 'settings'].forEach(function (t) { d[t] = copy(all(t)); });
      return d;
    }
    function saveBackup(tag) {
      var d = C.today(now, 330), name = 'backup-' + d.y + '-' + ('0' + d.m).slice(-2) + '-' + ('0' + d.d).slice(-2) + '-' + tag + '-' + now + '.json';
      env.files.backupPut(name, JSON.stringify(snapshot()));
      var w = env.files.backupList().filter(function (b) { return b.name.indexOf('-' + tag + '-') > 0; }).sort(function (a, b) { return a.name < b.name ? 1 : -1; });
      w.slice(12).forEach(function (b) { env.files.backupDel(b.id); });
      return name;
    }
    function replaceAll(u, d, trusted) {
      if (!d || d.app !== 'family-tree' || !Array.isArray(d.people) || !Array.isArray(d.units)) fail('input', 'This is not a backup from this app.');
      var P = {}, i;
      var people = d.people.filter(function (p) { return p && isId(p.id) && p.name; }).slice(0, 20000).map(function (p) {
        var o = cleanPerson(p); o.id = p.id; o.v = +p.v || 1; o.addedBy = p.addedBy || null; if (p.deleted) o.deleted = +p.deleted; if (!o.gender) o.gender = 'o'; o.vis = {};
        Object.keys(p.vis || {}).forEach(function (f) { var v = p.vis[f], x = v && cleanVis({ v: v.v, to: v.to, not: v.not }); if (x) { x.by = v.by; if (v.at) x.at = +v.at; if (v.s) x.s = 1; o.vis[f] = x; } }); Object.keys(p.typed || {}).forEach(function (f) { if ((f in TEXT || f === 'birth' || f === 'death' || f === 'photo') && isId(p.typed[f])) { o.typed = o.typed || {}; o.typed[f] = p.typed[f]; } }); P[o.id] = 1; return o;
      });
      var units = d.units.filter(function (x) { return x && isId(x.id); }).map(function (x) {
        var o = cleanUnit(x); o.id = x.id; o.v = +x.v || 1; if (x.deleted) o.deleted = +x.deleted; if (!P[o.a]) o.a = null; if (!P[o.b]) o.b = null; o.children = (o.children || []).filter(function (c) { return P[c.id]; }); return o;
      });
      var set = cleanSettings((d.settings || [])[0] || {});
      if (loops(C.index({ people: people, units: units, settings: set }))) fail('input', 'This backup is damaged: it makes someone their own ancestor.');
      saveBackup('before-restore');
      var have = {}; all('photos').forEach(function (p) { have[p.id] = p; });
      var need = [], photos = (d.photos || []).filter(function (x) { return x && isId(x.id); }).map(function (x) {
        var o = cleanItem('photos', x); ['id', 'kind', 'by', 'at', 'mime', 'w', 'h', 'dur', 'size', 'love', 'deleted'].forEach(function (k) { if (x[k] != null) o[k] = x[k]; }); o.v = +x.v || 1;
        var h = have[x.id] || (trusted ? x : null); if (h && h.file) { o.file = h.file; o.thumb = h.thumb; o.tmime = h.tmime; o.mime = h.mime; } else if (!o.deleted) need.push(o.id); return o;
      });
      var stories = (d.stories || []).filter(function (x) { return x && isId(x.id); }).map(function (x) { var o = cleanItem('stories', x); ['id', 'by', 'at', 'love', 'deleted'].forEach(function (k) { if (x[k] != null) o[k] = x[k]; }); o.v = +x.v || 1; return o; });
      ['people', 'units', 'photos', 'stories', 'pending', 'shares'].forEach(function (t) { all(t).slice().forEach(function (r) { st.del(t, r.id); }); });   /* links shared outside end too */
      people.forEach(function (r) { st.put('people', r); }); units.forEach(function (r) { st.put('units', r); }); photos.forEach(function (r) { st.put('photos', r); }); stories.forEach(function (r) { st.put('stories', r); });
      /* sign-ins stay as they are now. People from the backup who have no sign-in come back switched off and need an invite */
      (d.users || []).forEach(function (b) {
        if (!b || !isId(b.id) || find('users', b.id)) return;
        var m = all('users').filter(function (x) { return x.mobile === b.mobile; })[0];
        if (m) { if (!P[m.personId]) { m = copy(m); m.personId = P[b.personId] ? b.personId : null; st.put('users', m); } return; }
        st.put('users', { id: b.id, personId: P[b.personId] ? b.personId : null, mobile: text(b.mobile, 20), role: roleOf(b.role), sees: SHOW[b.sees] ? b.sees : undefined, active: false, at: now });
      });
      all('users').slice().forEach(function (x) { if (x.personId && !P[x.personId]) { x = copy(x); x.personId = null; st.put('users', x); } });
      bump(set);
      st.append('changes', { id: env.random().slice(0, 16), batch: null, at: now, by: u.id, t: 'settings', rid: 'main', act: 'restored', v: 0, label: 'Backup restored', before: {}, after: {}, vis: {} });
      return { need: need };
    }

    /* ---------- requests ---------- */
    var READ = { load: 1, peek: 1, 'photo.get': 1, history: 1, 'export': 1, 'backup.list': 1, audience: 1, 'seen.by': 1, space: 1, 'video.start': 1, 'video.part': 1, 'video.get': 1, 'share.peek': 1, 'share.file': 1 };
    var OPEN = {
      peek: function (r) { var i = openInvite(r.code), p = i.personId && find('people', i.personId); return { appName: settings().appName, name: p ? p.name : null, first: !i.personId, reset: !!i.userId }; },
      accept: function (r) {
        var i = copy(openInvite(r.code)), u; goodPin(r.pin);
        if (i.userId) { u = copy(find('users', i.userId) || fail('invite', 'This invite is no longer valid.')); }
        else {
          if (!i.personId) {
            if (admins().length) fail('invite', 'The app is already set up. Ask an Admin for an invite.');
            var nm = text(r.name, 80), mob = digits(r.mobile); if (!nm) fail('input', 'Please enter your name.'); if (mob.length < 8) fail('input', 'Please enter your mobile number.');
            i.mobile = mob; i.personId = env.random().slice(0, 16); st.put('people', { id: i.personId, v: 1, name: nm, gender: r.gender === 'f' ? 'f' : 'm' });
          }
          var p = find('people', i.personId); if (!p || p.deleted) fail('invite', 'This invite is no longer valid.');
          u = copy(all('users').filter(function (x) { return x.personId === i.personId; })[0] || { id: env.random().slice(0, 16), personId: i.personId, at: now });
          u.mobile = i.mobile; u.role = i.role; if (i.sees) u.sees = i.sees; else if (i.role === 'relative') delete u.sees;
        }
        u.active = true; delete u.phones; setPin(u, r.pin); u.lastExport = u.lastExport || now; st.put('users', u); dropSessions(u.id);
        i.used = now; st.put('invites', i); st.del('attempts', sha256(env.pepper + u.mobile)); bump();
        return { token: newSession(u, r) };
      },
      signin: function (r) {
        var m = digits(r.mobile, settings().country), key = sha256(env.pepper + m), a = copy(find('attempts', key) || { id: key, fails: 0, until: 0 });
        if (a.until > now) fail('locked', 'Too many wrong tries. Try again in ' + Math.ceil((a.until - now) / 60000) + ' minutes.');
        var u = all('users').filter(function (x) { return x.active && x.mobile === m && x.pin; })[0];
        var h = slow(String(r.pin || ''), u ? u.salt : 'none', env.pepper);           /* same work for unknown numbers */
        if (!u || !same(h, u.pin)) {
          a.fails++; a.at = now; if (a.fails >= 5) { a.fails = 0; a.until = now + 15 * 60000; } st.put('attempts', a); st.flush();
          fail(a.until > now ? 'locked' : 'wrong', a.until > now ? 'Too many wrong tries. Try again in 15 minutes.' : 'The mobile number or PIN is not right.');
        }
        st.del('attempts', key);
        /* with no Admin phone signed in anywhere, nobody could allow it, so an Admin is let in as before */
        var wait = !knows(u, r.dev) && (u.role !== 'admin' || adminPhoneLive());
        if (!wait) return { token: newSession(u, r) };
        all('sessions').slice().forEach(function (s) { if (s.wait && s.userId === u.id) st.del('sessions', s.id); });
        var tok = newSession(u, r, true); bump(); return { token: tok, wait: true };
      },
      /* someone outside the family with a link. Says nothing about the family before the code, if there is one */
      'share.peek': function (r) { var s = openShare(r); return { app: settings().appName, pin: !!s.pin, from: s.pin ? '' : userName(s.by), to: s.pin ? '' : s.to, kind: s.pin ? '' : s.kind, exp: s.exp }; },
      'share.open': function (r) {
        var s = copy(openShare(r)), k = visitKey(r), back = visiting(s, k), v;
        if (s.pin && !same(slow(String(r.pin || ''), s.salt, env.pepper), s.pin)) {
          if (!r.pin) fail('code', 'Please type the code that came with this link.');
          s.fails = (s.fails || 0) + 1; if (s.fails >= 5) { s.state = 'off'; s.why = 'tries'; delete s.pin; delete s.salt; } st.put('shares', s); bump(); st.flush(); fail(s.state === 'off' ? 'share' : 'wrong', s.state === 'off' ? ENDED : 'That code is not right.');
        }
        if (!back && s.max && (s.opens || 0) >= s.max) fail('share', ENDED);
        v = shareView(s); s.fails = 0; s.last = now;
        if (!back) { s.opens = (s.opens || 0) + 1; s.seen = (s.seen || []).filter(function (y) { return y.at > now - HOUR; }).concat({ k: k, at: now }).slice(-40); }
        st.put('shares', s); if (!back) bump(); return v;
      },
      'share.file': function (r) {
        var s = openShare(r); if (!visiting(s, visitKey(r))) fail('share', 'Please open the link again.'); var v = shareView(s), id = v.photo ? v.photo.id : v.item && v.item.id, x = id && find('photos', id); if (!x || !x.file) fail('share', ENDED);
        if (x.kind === 'video' && r.size !== 'thumb') return piece(x, r.from);
        var small = r.size === 'thumb', d = env.files.get([small ? x.thumb : x.file])[0]; if (!d) fail('gone', 'This is no longer available.'); return { m: small ? x.tmime : x.mime, d: d };
      }
    };
    function piece(x, from) { from = Math.max(0, Math.floor(+from || 0)); if (from >= x.size) fail('input', 'This part does not exist.'); var d = env.files.part(x.file, from, Math.min(PIECE, x.size - from)); if (!d) fail('busy', 'Google is busy. Please try again.'); return { d: d, from: from, size: x.size, m: x.mime }; }
    var ADMIN = {
      invite: function (r, u) {
        var p = find('people', r.personId), m = digits(r.mobile, settings().country), role = roleOf(r.role), sees = (role === 'relative' || role === 'guest') && showOf(r.sees) || undefined;
        if (!p || p.deleted) fail('input', 'Choose a person first.'); if (p.deceased) fail('input', 'This person is marked as Late.'); if (m.length < 8 || m.length > 15) fail('input', 'Please check the mobile number.');
        if (all('users').some(function (x) { return x.active && x.personId === p.id; })) fail('input', p.name + ' can already sign in. Use “New PIN link” instead.');
        if (all('users').some(function (x) { return x.active && x.mobile === m; })) fail('input', 'Another person already signs in with this mobile number.');
        var c = makeInvite({ personId: p.id, mobile: m, role: role, sees: sees }); bump(); return { code: c, mobile: m, name: p.name };
      },
      resetPin: function (r) { var u = copy(find('users', r.userId) || fail('input', 'Not found.')); if (!u.active) fail('input', 'Send a new invite instead.'); delete u.pin; delete u.salt; delete u.phones; st.put('users', u); dropSessions(u.id); var c = makeInvite({ userId: u.id, personId: u.personId, mobile: u.mobile, role: u.role }); bump(); return { code: c, mobile: u.mobile, name: userName(u.id) }; },
      signoutPhones: function (r) { var u = copy(find('users', r.userId) || fail('input', 'Not found.')); delete u.phones; st.put('users', u); dropSessions(u.id); bump(); return {}; },
      phone: function (r) {
        var s = copy(find('sessions', r.id) || fail('gone', 'This was already answered.')); if (!s.wait) fail('gone', 'This was already answered.');
        if (r.yes) { delete s.wait; var k = s.phone; delete s.phone; s.exp = now + 90 * DAY; st.put('sessions', s); trust(find('users', s.userId), k); } else st.del('sessions', s.id);
        bump(); return {};
      },
      cancelInvite: function (r) { all('invites').slice().forEach(function (i) { if (i.personId === r.personId && !i.used) st.del('invites', i.id); }); bump(); return {}; },
      /* how much one in-law sees, when it differs from the rule for all */
      setSees: function (r) { var u = copy(find('users', r.userId) || fail('input', 'Not found.')); if (SHOW[r.sees]) u.sees = r.sees; else delete u.sees; st.put('users', u); bump(); return {}; },
      space: function () { var s = env.files.space() || {}, v = 0, n = 0; all('photos').forEach(function (x) { if (x.kind === 'video') { v += x.size || 0; n++; } }); return { used: s.used || 0, limit: s.limit || 0, videos: v, count: n }; },
      setRole: function (r) { var u = copy(find('users', r.userId) || fail('input', 'Not found.')); u.role = roleOf(r.role); if (u.role !== 'guest' || typeof r.sees === 'string') { if ((u.role === 'relative' || u.role === 'guest') && showOf(r.sees)) u.sees = r.sees; else delete u.sees; } if (u.role !== 'admin' && !admins().some(function (x) { return x.id !== u.id; })) fail('input', 'There must be at least one Admin.'); st.put('users', u); bump(); return {}; },
      removeUser: function (r) {
        var u = copy(find('users', r.userId) || fail('input', 'Not found.')); if (u.role === 'admin' && !admins().some(function (x) { return x.id !== u.id; })) fail('input', 'There must be at least one Admin.');
        u.active = false; delete u.pin; delete u.salt; delete u.phones; st.put('users', u); dropSessions(u.id); papers.left(u.id); all('invites').slice().forEach(function (i) { if (i.userId === u.id || (u.personId && i.personId === u.personId)) st.del('invites', i.id); }); bump(); return {};
      },
      history: function (r, u) {
        var hidden = '(private)';
        return { list: st.recent('changes', 300).filter(function (c) {
          if (c.t === 'photos' || c.t === 'stories') { var x = find(c.t, c.rid) || {}; if (x.id && !x.deleted && c.by !== u.id && !(c.t === 'photos' ? photoSeen(u, x) : storySeen(u, x))) return false; if ((x.vis === 'O' || (c.after || {}).vis === 'O' || (c.before || {}).vis === 'O') && c.by !== u.id) return false; }
          return !r.rid || c.rid === r.rid;
        }).map(function (c) {
          c = copy(c); c.who = userName(c.by); if (c.via) c.viaWho = userName(c.via); var p = c.t === 'people' && find('people', c.rid);
          if (c.t === 'people') ['before', 'after'].forEach(function (s) { delete c[s].vis; Object.keys(c[s]).forEach(function (k) { var v = c.vis[k]; if ((v && v.v === 'O' && v.by !== u.id) || (p && !sees(u, p, k))) if (c[s][k] != null) c[s][k] = hidden; }); });
          delete c.vis; ['file', 'thumb'].forEach(function (k) { delete c.before[k]; delete c.after[k]; }); return c;
        }) };
      },
      revert: function (r, u) { var c = st.recent('changes', 5000).filter(function (x) { return x.id === r.id; }); if (!c.length) fail('gone', 'This version is no longer kept.'); return revert(u, c, false); },
      restore: function (r, u) { return apply(u, [{ t: r.t === 'photos' || r.t === 'stories' ? r.t : 'people', id: r.id, raw: {}, restore: true }]); },
      'export': function (r, u) {
        var d = snapshot(), me = copy(find('users', u.id));
        d.people = d.people.filter(function (p) { return !p.deleted; }).map(function (p) { var q = find('people', p.id); Object.keys(TEXT).concat('birth', 'death', 'photo').forEach(function (k) { if (sees(u, q, k)) return; delete p[k]; if ((p.vis || {})[k]) p.vis[k] = { v: p.vis[k].v, by: p.vis[k].by }; }); return p; });
        d.units = d.units.filter(function (x) { return !x.deleted; });
        d.photos = d.photos.filter(function (x) { return photoSeen(u, x); }).map(function (x) { delete x.file; delete x.thumb; return x; });
        d.stories = d.stories.filter(function (x) { return storySeen(u, x); });
        d.users = d.users.map(function (x) { return { id: x.id, personId: x.personId, mobile: x.mobile, role: x.role, sees: x.sees }; });
        return { data: d };
      },
      exported: function (r, u) { var me = copy(find('users', u.id)); me.lastExport = now; st.put('users', me); bump(); return {}; },
      'import': function (r, u) { return replaceAll(u, r.data, false); },
      'photo.file': function (r) { var ph = copy(find('photos', r.id) || fail('gone', 'Not found.')); if (ph.file) return {}; var f = storeFiles(ph.id, r, ph.kind === 'doc'); for (var k in f) ph[k] = f[k]; st.put('photos', ph); bump(); return {}; },
      'backup.list': function () { return { list: env.files.backupList().sort(function (a, b) { return a.name < b.name ? 1 : -1; }) }; },
      'backup.now': function () { saveBackup('manual'); return {}; },
      'backup.restore': function (r, u) { var b = env.files.backupList().filter(function (x) { return x.id === r.id; })[0]; if (!b) fail('gone', 'This backup was not found.'); return replaceAll(u, JSON.parse(env.files.backupGet(b.id)), true); }
    };
    var USER = {
      load: function (r, u) {
        if (r.as) return lookAs(r.as, u);
        var s = settings(), day = today(), rev = s.rev + '-' + day.m + day.d + '-' + u.role + '-6'; if (r.since === rev) return { same: true };
        var out = { rev: rev, secure: true, me: { userId: u.id, personId: u.personId, role: u.role, lang: u.lang == null ? null : u.lang, sees: u.sees || '' }, settings: { appName: s.appName, lang: s.lang, words: s.words || {}, innerLabel: s.innerLabel || '', country: s.country || '91', guestSees: s.guestSees || 'count', kinSees: s.kinSees || 'names', mainUnit: s.mainUnit || null, rules: s.rules || {}, outside: outside(), theme: s.theme || '', v: s.v || 0 } };
        var alive = {}; out.people = all('people').filter(function (p) { if (p.deleted || access(u, p.id) === 'no') return false; alive[p.id] = 1; return true; }).map(function (p) { return viewPerson(u, p); });
        out.units = all('units').filter(function (x) { return !x.deleted; }).map(function (x) { return { id: x.id, v: x.v, a: alive[x.a] ? x.a : null, b: alive[x.b] ? x.b : null, seq: x.seq, date: x.date || null, place: x.place || '', status: x.status || 'married', children: (x.children || []).filter(function (c) { return alive[c.id]; }) }; });
        if (reach(u).full) {                              /* no trace of rows this reader may not see */
          out.units = out.units.filter(function (x) { var l = [x.a, x.b].concat(x.children.map(function (c) { return c.id; })).filter(Boolean); if (!l.some(function (id) { return access(u, id) === 'full'; }) || l.length < 2 || !allFull(u, [x.a, x.b].filter(Boolean))) { x.date = null; x.place = ''; } return l.length > 1; });
          if (bounded(u)) {
            var home = null, wed = null; out.units.forEach(function (x) { if (x.children.some(function (c) { return c.id === u.personId; })) home = home || x.id; if (x.a === u.personId || x.b === u.personId) wed = wed || x.id; });
            if (!home && !wed) { out.units.push({ id: 'justme', v: 0, a: null, b: null, seq: 0, date: null, place: '', status: 'married', children: [{ id: u.personId, type: 'birth' }] }); home = 'justme'; }
            out.settings.mainUnit = home || wed;
          }
        }
        out.photos = all('photos').filter(function (x) { return x.file && photoSeen(u, x); }).map(function (x) { return viewPhoto(u, x); });
        out.stories = all('stories').filter(function (x) { return storySeen(u, x); }).map(function (x) { return viewStory(u, x); });
        out.names = {}; out.photos.concat(out.stories).forEach(function (x) { if (x.by && !out.names[x.by]) out.names[x.by] = u.role === 'admin' || access(u, (find('users', x.by) || {}).personId) === 'full' ? userName(x.by) : 'A relative'; });
        out.pending = all('pending').filter(function (p) { return p.state === 'open'; }).map(function (p) {
          var mine = p.by === u.id, can = !mine && inner(u) && decide(u, p.ops) === 'yes'; if (!mine && !can) return null;
          return { id: p.id, at: p.at, mine: mine, who: userName(p.by), note: p.note, ops: p.ops.map(function (o) { o = copy(o); if (o.file) { if (o.file.kind === 'video') o.film = true; delete o.file; } var v = (o.set || {}).vis || {}; if (!mine && o.t === 'people') Object.keys(v).forEach(function (f) { var x = cleanVis(v[f]); if (x && o.set[f]) { x.by = p.by; if (!passes(u, x, u.personId === o.id, reach(u).near[o.id] || 0, [o.id])) o.set[f] = '(private)'; } }); return o; }) };
        }).filter(Boolean);
        out.shares = all('shares').filter(function (x) { return x.kind !== 'see' && x.at > now - 60 * DAY && (x.by === u.id || u.role === 'admin' || has(about(x), u.personId) || has(x.need, u.id)); }).map(function (x) { return viewShare(u, x); });
        out.asks = all('shares').filter(function (x) { return x.kind === 'see' && x.exp > now && (x.by === u.id || (x.state === 'ask' && seeMine(u, x))); }).map(function (x) {
          var a = find('users', x.by), mine = x.by === u.id; return { id: x.sid, mine: mine, rid: x.rid, f: x.f, at: x.at, by: a && access(u, a.personId) !== 'no' ? a.personId : null, who: userName(x.by), yes: mine && x.state === 'yes' };
        });
        if (u.role === 'admin') {
          out.users = all('users').map(function (x) { var l = all('sessions').filter(function (z) { return z.userId === x.id && z.exp > now && !z.wait; }); return { id: x.id, personId: x.personId, mobile: x.mobile, role: x.role, sees: x.sees || '', active: !!x.active, phones: l.length, noPin: !x.pin }; });
          out.waiting = all('sessions').filter(function (z) { return z.wait && z.exp > now; }).map(function (z) { return { id: z.id, who: userName(z.userId), device: z.device, at: z.at }; });
          out.invites = all('invites').filter(function (i) { return !i.used && i.exp > now && i.personId; }).map(function (i) { return { personId: i.personId, exp: i.exp, role: i.role, sees: i.sees || '' }; });
          out.bin = ['people', 'photos', 'stories'].reduce(function (l, t) { return l.concat(all(t).filter(function (x) { return x.deleted && (t === 'people' || x.vis !== 'O' || x.by === u.id); }).map(function (x) { return { t: t, id: x.id, name: x.name || x.title || x.caption || (t === 'photos' ? 'Photo' : 'Story'), at: x.deleted }; })); }, []);
          out.exportDue = now - (find('users', u.id).lastExport || 0) > 90 * DAY; out.lastBackup = s.lastBackup || 0;
        }
        out.papers = papers.news(u);
        out.chores = now - (s.lastBackup || 0) > 7 * DAY || now - (s.lastTidy || 0) > DAY;
        return out;
      },
      /* who, of the people who can sign in, sees one detail, photo, video or story: as it is now, or as it would be with another choice */
      audience: function (r, u) {
        var yes = [], no = [], hid = { yes: 0, no: 0 }, x, p, test, quiet = false, each = {};      /* quiet: only how many, no names */
        if (r.t === 'people') {
          p = copy(find('people', r.id) || fail('gone', 'Not found.')); if (r.f === '*') { Object.keys(RULED).forEach(function (f) { if (p[f === 'birthYear' ? 'birth' : f] && access(u, p.id) === 'full' && sees(u, p, f)) each[f] = USER.audience({ t: 'people', id: p.id, f: f }, u); }); return { each: each }; }
          if (access(u, p.id) !== 'full' || !RULED[r.f] || !sees(u, p, r.f)) fail('denied', 'This can’t be shown.');
          quiet = (!r.vis || typeof r.vis === 'string') && listed((p.vis || {})[r.f], u) && u.personId !== p.id;
          var was = (p.vis || {})[r.f] && entry(p, r.f); x = r.vis && cleanVis(r.vis, was); if (x) { x = copy(x); x.by = was && was.v === x.v ? was.by : u.id; delete x.s; if (untouched(p, r.f, x, was, p.id === u.personId)) x.s = 1; p.vis = p.vis || {}; p.vis[r.f] = x; if (index().p[p.id]) memo.ix.p[p.id] = p; if (p.photo && faces()[p.photo]) memo.faces[p.photo] = memo.faces[p.photo].map(function (y) { return y.id === p.id ? p : y; }); }     /* only for this one answer */
          test = function (w) { if (pageHidden(w, p)) return false; if (knowsOf(w, p, r.f)) return true; return access(w, p.id) !== 'full' && !!x && has(x.to, w.personId) && (r.f !== 'photo' || !p.photo || photoSeen(w, find('photos', p.photo))); };
        } else {
          var kind = { photo: 1, video: 1, doc: 1, story: 1 }[r.kind] ? r.kind : 'photo', old = isId(r.id) && find(r.t === 'stories' ? 'stories' : 'photos', r.id);
          if (old && !(r.t === 'stories' ? storySeen(u, old) : photoSeen(u, old))) fail('denied', 'This can’t be shown.'); quiet = !!old && (!r.vis || typeof r.vis === 'string') && listed(old, u);
          x = old ? copy(old) : { id: 'new', kind: kind, by: u.id, people: ids(r.people).filter(function (id) { return access(u, id) === 'full'; }) }; if (r.vis) { var c = cleanVis(r.vis); if (c) { x.vis = c.v; x.to = c.to || []; x.not = c.not || []; } }
          test = function (w) { return r.t === 'stories' ? storySeen(w, x) : photoSeen(w, x); };
        }
        all('users').forEach(function (w) { if (!w.active || !w.personId || w.id === u.id) return; var k = test(w) ? 'yes' : 'no'; if (!quiet && access(u, w.personId) === 'full') (k === 'yes' ? yes : no).push(w.personId); else hid[k]++; });
        return { yes: yes, no: no, moreYes: hid.yes, moreNo: hid.no };
      },
      /* everything one person sees already, so that it can be marked when somebody chooses what to share with them. For someone invited who has not joined yet it is as it will be */
      'seen.by': function (r, u) {
        var p = shareable(r.id, u), w = userOf(p.id), i = !w && u.role === 'admin' && all('invites').filter(function (x) { return !x.used && x.exp > now && x.personId === p.id && !x.userId; })[0], o = { joined: !!w, photos: [], stories: [], people: {}, q: [] };
        if (access(u, p.id) !== 'full') { o.joined = false; return o; }      /* of a family joined by marriage only the name is known, so this is not told either */
        if (i) w = { id: 'preview', personId: p.id, role: i.role, sees: i.sees, active: true }; if (!w) return o; o.known = true;
        /* q: somebody else named people there, so whether this person is one of them is not told */
        function item(l, test) { return function (x) { if (!x.deleted && test(u, x)) { if (listed(x, u)) o.q.push(x.id); else if (test(w, x)) l.push(x.id); } }; }
        all('photos').forEach(item(o.photos, photoSeen)); all('stories').forEach(item(o.stories, storySeen));
        all('people').forEach(function (x) {
          if (x.deleted || x.id === p.id || access(u, x.id) !== 'full' || pageHidden(u, x)) return; var off = pageHidden(w, x), y = { a: off ? 'no' : access(w, x.id), f: [], q: [] };
          Object.keys(RULED).forEach(function (f) { if (!x[f === 'birthYear' ? 'birth' : f] || !knowsOf(u, x, f)) return; if (u.personId !== x.id && listed((x.vis || {})[f], u)) y.q.push(f); else if (!off && knowsOf(w, x, f)) y.f.push(f); });
          o.people[x.id] = y;
        });
        return o;
      },
      /* opens things to one person by name, or closes them again. The other names on each list stay: this reader may not even know them */
      'share.with': function (r, u) {
        var p = shareable(r.id, u), ops = []; if (p.deceased) fail('input', 'This person is marked as Late.');
        function names(l, on) { l = (l || []).filter(function (i) { return i !== p.id; }); if (on && l.length >= 30) fail('input', 'At most 30 people can be named for one thing.'); return on ? l.concat(p.id) : l; }
        function item(t, on) { return function (id) {
          var x = find(t, id); if (!x || !(t === 'photos' ? photoSeen(u, x) : storySeen(u, x))) fail('gone', 'Something here is no longer available. Please open this page again.');
          if (listed(x, u)) fail('private', 'Someone else chose who sees this. Ask them, or an Admin.'); if (has(x.to, p.id) === on) return;
          var set = { to: names(x.to, on) }; if (on && has(x.not, p.id)) set.not = x.not.filter(function (i) { return i !== p.id; }); ops.push({ t: t, id: x.id, base: x.v, set: set });
        }; }
        ids(r.photos).forEach(item('photos', true)); ids(r.noPhotos).forEach(item('photos', false)); ids(r.stories).forEach(item('stories', true)); ids(r.noStories).forEach(item('stories', false));
        (Array.isArray(r.people) ? r.people : []).slice(0, 200).forEach(function (y) {
          var x = y && isId(y.id) && y.id !== p.id && find('people', y.id), vis = {}; if (!x || x.deleted || access(u, x.id) !== 'full' || pageHidden(u, x)) fail('gone', 'Someone here is no longer available. Please open this page again.');
          [['on', true], ['off', false]].forEach(function (k) { (Array.isArray(y[k[0]]) ? y[k[0]] : []).forEach(function (f) {
            if (RULED[f] !== 1 || !x[f === 'birthYear' ? 'birth' : f] || !sees(u, x, f)) return; var e = entry(x, f); if (u.personId !== x.id && listed((x.vis || {})[f], u)) fail('private', 'Someone else chose who sees this. Ask them, or an Admin.');
            if (has(e.to, p.id) !== k[1]) vis[f] = { v: e.v, to: names(e.to, k[1]), not: (e.not || []).filter(function (i) { return i !== p.id; }) };
          }); });
          if (Object.keys(vis).length) ops.push({ t: 'people', id: x.id, base: x.v, names: 1, set: { vis: vis } });
        });
        return ops.length ? commit(u, ops, 'Share with ' + p.name) : {};
      },
      love: function (r, u) {
        var t = r.t === 'stories' ? 'stories' : 'photos', x = find(t, r.id); if (!(t === 'photos' ? photoSeen(u, x) : storySeen(u, x))) fail('gone', 'This is no longer available.');
        x = copy(x); x.love = (x.love || []).filter(function (i) { return i !== u.id; }); if (r.on) x.love = x.love.concat(u.id).slice(-300); st.put(t, x); bump(); return {};
      },
      /* ---- "may I see this?" ---- */
      'see.ask': function (r, u) {
        var p = find('people', r.id), f = { phone: 1, email: 1, address: 1, birth: 1, photo: 1 }[r.f] ? r.f : fail('input', 'This can’t be asked.'); if (!p || p.deleted || !u.personId || p.id === u.personId || access(u, p.id) === 'no' || pageHidden(u, p)) fail('gone', 'This person can’t be asked.');
        if (all('shares').some(function (s) { return s.kind === 'see' && s.by === u.id && s.rid === p.id && s.f === f && s.exp > now && s.state !== 'yes'; })) return {};
        if (all('shares').filter(function (s) { return s.kind === 'see' && s.by === u.id && s.state === 'ask' && s.exp > now; }).length >= 10) fail('busy', 'You have already asked for several things. Please wait for the answers first.');
        var i = env.random().slice(0, 16); st.put('shares', { id: 'see' + i, sid: i, kind: 'see', by: u.id, rid: p.id, f: f, at: now, exp: now + 30 * DAY, state: 'ask' }); bump(); return {};
      },
      'see.answer': function (r, u) {
        var s = shareOf(r.id), a = find('users', s.by), p = find('people', s.rid), v = {}, x; if (s.kind !== 'see' || s.state !== 'ask') fail('gone', 'This was already answered.'); if (!a || !a.personId || !p || p.deleted) { st.del('shares', s.id); bump(); return {}; }
        if (!seeMine(u, s)) fail('denied', 'Only ' + p.name + ' can answer this.');
        if (r.yes) { if (!sees(u, p, s.f)) fail('private', 'You can’t see this yourself, so you can’t share it.'); x = entry(p, s.f); v[s.f] = { v: x.v, to: (x.to || []).concat(a.personId), not: (x.not || []).filter(function (i) { return i !== a.personId; }) }; apply(u, [{ t: 'people', id: p.id, names: 1, set: { vis: v } }]); }
        s.state = r.yes ? 'yes' : 'no'; s.exp = r.yes ? now + 7 * DAY : s.exp; st.put('shares', s); bump(); return {};      /* a "no" is not told to the one who asked */
      },
      /* ---- links for someone outside ---- */
      'share.make': function (r, u) {
        if (!u.personId) fail('denied', 'You can’t share from this sign-in.');
        if (all('shares').filter(function (s) { return s.by === u.id && s.kind !== 'see' && s.state !== 'off' && s.exp > now; }).length >= 40) fail('busy', 'You already have many links open. Please stop some of them first.');
        var s = { sid: env.random().slice(0, 16), by: u.id, at: now, kind: { person: 1, photo: 1, video: 1, story: 1 }[r.kind] ? r.kind : fail('input', 'This can’t be shared.'), rid: r.id, to: text(r.to, 60), note: text(r.note, 800), opens: 0 }, days = [1, 3, 7, 14, 30].indexOf(+r.days) >= 0 ? +r.days : 7, c;
        if (!s.to) fail('input', 'Please write who this is for.'); if (!isId(s.rid)) fail('input', 'This can’t be shared.');
        s.fields = (Array.isArray(r.fields) ? r.fields : []).filter(function (f) { return OUTSIDE[f] === 1; }); s.par = !!r.par; s.who = !!r.who; s.kin = { count: 1, men: 1, names: 1 }[r.kin] ? r.kin : 'none'; s.max = Math.max(0, Math.min(200, Math.floor(+r.max || 0)));
        if (r.pin) { if (!/^\d{4,6}$/.test(String(r.pin))) fail('input', 'The code must be 4 to 6 numbers.'); s.salt = env.random(); s.pin = slow(String(r.pin), s.salt, env.pepper); }
        s.need = shareCheck(u, s); s.state = s.need.length ? 'ask' : 'on'; s.len = days * DAY; s.exp = now + s.len; c = env.random().slice(0, 40); s.id = sha256(c); st.put('shares', s); bump();
        return { code: c, id: s.sid, state: s.state };
      },
      /* a new address for the same link, when the first one was lost. The old one stops */
      'share.renew': function (r, u) {
        var s = shareOf(r.id), c = env.random().slice(0, 40); if (s.by !== u.id) fail('denied', 'Only the person who made this link can do that.'); if (s.kind === 'see' || s.state === 'off' || s.exp < now) fail('gone', 'This link has ended. Please make a new one.');
        s.need = shareCheck(u, s).filter(function (n) { return !has(s.said, n); }); st.del('shares', s.id); s.id = sha256(c); s.opens = 0; s.seen = []; s.state = s.need.length ? 'ask' : 'on'; st.put('shares', s); bump(); return { code: c, id: s.sid, state: s.state };
      },
      'share.answer': function (r, u) {
        var s = shareOf(r.id), k = [u.id].concat(u.role === 'admin' ? 'admin' : []); if (s.state !== 'ask') fail('gone', 'This was already answered.'); if (!(s.need || []).some(function (n) { return k.indexOf(n) >= 0; })) fail('denied', 'This is for someone else to answer.');
        if (!r.yes) { s.state = 'off'; s.why = 'no'; } else { s.said = (s.said || []).concat(s.need.filter(function (n) { return k.indexOf(n) >= 0; })); s.need = s.need.filter(function (n) { return k.indexOf(n) < 0; }); if (!s.need.length) { s.state = 'on'; s.exp = now + (s.len || 7 * DAY); } }
        st.put('shares', s); bump(); return {};
      },
      'share.stop': function (r, u) { var s = shareOf(r.id); if (s.kind === 'see' ? s.by !== u.id : !(s.by === u.id || u.role === 'admin' || has(about(s), u.personId))) fail('denied', 'You can’t stop this link.'); if (s.kind === 'see') st.del('shares', s.id); else { s.state = 'off'; s.why = s.by === u.id ? 'maker' : 'family'; delete s.pin; delete s.salt; st.put('shares', s); } bump(); return {}; },
      /* ---- videos ---- */
      'video.start': function (r, u) {
        var size = Math.floor(+r.size || 0), m = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/3gpp': '3gp', 'video/x-matroska': 'mkv' }[String(r.mime || '').split(';')[0]]; if (!isId(r.id) || !m) fail('input', 'This kind of video can’t be added.');
        if (find('photos', r.id)) return { again: true }; if (size < 1000 || size > VIDEO_MAX) fail('input', 'This video is too large. The limit is 100 MB. Please choose a shorter part.');
        var op = videoOp(r); checkOps([Object.assign({}, op, { file: {} })]); cleanItem('photos', op.set); if (decide(u, [op]) === 'no') fail('denied', 'You can only add videos to your own page.');
        var s = env.files.space(); if (s && s.limit && s.limit - s.used - size < KEEP_FREE) fail('full', 'The family’s Google storage is nearly full, so videos can’t be added for now. Please tell an Admin.');
        env.cache.put(upKey(u, r.id), JSON.stringify({ to: env.files.upStart(r.id + '.' + m, String(r.mime).split(';')[0], size), size: size, mime: String(r.mime).split(';')[0], next: 0 }), 21600); return { piece: PIECE };
      },
      'video.part': function (r, u) {
        var s = upload(u, r.id), from = Math.floor(+r.from || 0); if (s.file) return { done: true }; if (typeof r.d !== 'string' || r.d.length > 3.6e6 || from !== s.next) return { next: s.next };
        if (from === 0 && !movie(r.d)) fail('input', 'This file is not a video.');
        var a = env.files.upPart(s.to, from, r.d, s.size, s.mime); if (a.id) s.file = a.id; else s.next = a.next; env.cache.put(upKey(u, r.id), JSON.stringify(s), 21600); return s.file ? { done: true } : { next: s.next };
      },
      'video.put': function (r, u) {
        if (!isId(r.id)) fail('input', 'This video could not be read.'); var old = find('photos', r.id); if (old && old.by === u.id) return { again: true }; if (all('pending').some(function (p) { return p.by === u.id && p.ops.some(function (o) { return o.id === r.id; }); })) return { asked: true };
        var s = upload(u, r.id), op = videoOp(r), tm = r.thumb ? sniff(r.thumb) : null; if (!s.file) fail('input', 'The video has not arrived completely.'); if (r.thumb && (!tm || tm === 'application/pdf' || r.thumb.length > 4e5)) fail('input', 'The picture of this video could not be read.');
        checkOps([op]); op.file = { kind: 'video', file: s.file, mime: s.mime, size: s.size, dur: Math.round((+r.dur || 0) * 10) / 10, w: +r.w || null, h: +r.h || null, thumb: r.thumb ? env.files.put(r.id + '-small.jpg', tm, r.thumb) : null, tmime: tm }; return commit(u, [op], 'Video');
      },
      'video.get': function (r, u) { var x = find('photos', r.id); if (!x || x.kind !== 'video' || !x.file || !photoSeen(u, x)) fail('gone', 'This is no longer available.'); return piece(x, r.from); },
      language: function (r, u) { var x = copy(find('users', u.id)); x.lang = C.LANGS.indexOf(r.lang) >= 0 ? r.lang : ''; st.put('users', x); bump(); return {}; },
      /* a phone that was already signed in when this check was added */
      trust: function (r, u) { trust(find('users', u.id), phoneKey(r.dev)); return {}; },
      checkPin: function (r, u) { oldPin(u, r.pin, 'Your PIN is not right.'); return {}; },
      signout: function (r, u) { st.del('sessions', u.sid); return {}; },
      changePin: function (r, u) { oldPin(u, r.old, 'Your old PIN is not right.'); var x = copy(find('users', u.id)), k = phoneKey(r.dev); x.phones = k ? [k] : []; setPin(x, r.pin); st.put('users', x); dropSessions(u.id, u.sid); return {}; },
      save: function (r, u) { if ((r.ops || []).some(function (o) { return o && (o.raw || o.file || o.restore || (o.t === 'photos' && o.create)); })) fail('input', 'This change could not be read.'); var rid = isId(r.rid) ? r.rid : null;
        if (rid && r.again) { if (find('pending', rid)) return { asked: true }; if (st.recent('changes', 300).some(function (c) { return c.batch === rid && c.by === u.id; })) return { batch: rid }; }   /* the reply was lost, the save was not */
        return commit(u, r.ops, r.note, rid); },
      undo: function (r, u) {
        var l = st.recent('changes', 1000).filter(function (c) { return c.batch && c.batch === r.batch; });
        if (!l.length || l[0].by !== u.id || (l[0].at < now - HOUR)) fail('gone', 'This can’t be undone any more.');
        return revert(u, l, true);
      },
      'photo.put': function (r, u) {
        if (!isId(r.id)) fail('input', 'This photo could not be read.'); var old = find('photos', r.id);
        if (old && old.by === u.id) return { again: true };                       /* a retry after the reply was lost */
        if (all('pending').some(function (p) { return p.by === u.id && p.ops.some(function (o) { return o.id === r.id; }); })) return { asked: true };
        var ops = [{ t: 'photos', id: r.id, create: true, set: r.set || {}, file: {} }];
        if (isId(r.profileOf)) { var pp = find('people', r.profileOf); if (!pp) fail('gone', 'This person was removed.'); ops[0].set.people = [r.profileOf]; ops.push({ t: 'people', id: r.profileOf, set: { photo: r.id } }); }
        checkOps(ops); cleanItem('photos', ops[0].set); if (decide(u, ops) === 'no') fail('denied', 'You can only add photos to your own page.');
        ops[0].file = storeFiles(r.id, r, r.kind === 'doc'); ops[0].file.kind = r.kind === 'doc' ? 'doc' : 'photo';
        return commit(u, ops, 'Photo');
      },
      'photo.get': function (r, u) {
        var want = ids(r.ids).slice(0, r.size === 'full' ? 2 : 24), list = want.map(function (id) { return find('photos', id); }).filter(function (x) { return x && x.file && photoSeen(u, x) && (r.size === 'full' || x.thumb); });
        var whole = function (x) { return r.size === 'full' && (x.kind !== 'video' || !x.thumb); }, data; list = list.filter(function (x) { return x.kind !== 'video' || x.thumb; });      /* a video never comes this way, only its picture */
        data = env.files.get(list.map(function (x) { return whole(x) ? x.file : x.thumb; })); var out = {};
        list.forEach(function (x, i) { if (data[i]) out[x.id] = { m: whole(x) ? x.mime : x.tmime, d: data[i] }; });
        return { files: out };
      },
      decide: function (r, u) {
        var p = copy(find('pending', r.id) || fail('gone', 'This was already answered.')), by = find('users', p.by); if (p.state !== 'open') fail('gone', 'This was already answered.');
        if (p.by === u.id && !r.yes) { p.ops.forEach(function (o) { if (o.file) [o.file.file, o.file.thumb].forEach(function (f) { if (f) env.files.del(f); }); }); st.del('pending', p.id); bump(); return {}; }
        if (p.by === u.id || !inner(u) || decide(u, p.ops) !== 'yes') fail('denied', 'Only that branch or an Admin can answer this.');
        if (r.yes) {
          if (!by) fail('gone', 'The person who asked was removed.');
          p.ops.forEach(function (o) { if (o.create && find(o.t, o.id)) fail('gone', 'This was already saved.'); });
          var x = apply(by, p.ops, { via: u.id, force: !!r.force }); if (x.conflict) fail('stale', 'This page changed after the request was made. Approve it anyway?');
        } else { p.ops.forEach(function (o) { if (o.file) [o.file.file, o.file.thumb].forEach(function (f) { if (f) env.files.del(f); }); }); bump(); }
        st.del('pending', p.id); return {};
      },
      chores: function (r, u) {
        var s = settings(), set = {}, gone = {};
        if (now - (s.lastTidy || 0) > DAY) {
          set.lastTidy = now;
          ['people', 'photos', 'stories'].forEach(function (t) { all(t).slice().forEach(function (x) { if (x.deleted && x.deleted < now - 30 * DAY) { if (t === 'photos') [x.file, x.thumb].forEach(function (f) { if (f) env.files.del(f); }); gone[x.id] = 1; st.del(t, x.id); } }); });
          if (Object.keys(gone).length) {
            all('units').slice().forEach(function (x) { var y = copy(x), c = (y.children || []).filter(function (k) { return !gone[k.id]; }); if (gone[y.a] || gone[y.b] || c.length !== (y.children || []).length) { if (gone[y.a]) y.a = null; if (gone[y.b]) y.b = null; y.children = c; y.v++; st.put('units', y); } });
            st.forget('changes', function (c) { return gone[c.rid]; });
          }
          all('sessions').slice().forEach(function (x) { if (x.exp < now) st.del('sessions', x.id); });
          all('shares').slice().forEach(function (x) { if (x.exp < now - (x.kind === 'see' ? 0 : 30 * DAY) || (x.state === 'off' && x.at < now - 60 * DAY)) st.del('shares', x.id); });
          papers.tidy();
          all('invites').slice().forEach(function (x) { if (x.exp < now - 7 * DAY) st.del('invites', x.id); });
          all('attempts').slice().forEach(function (x) { if (x.until < now && (x.at || 0) < now - DAY) st.del('attempts', x.id); });
        }
        if (now - (s.lastBackup || 0) > 7 * DAY) { saveBackup('weekly'); set.lastBackup = now; }
        if (Object.keys(set).length) { s = copy(settings()); for (var k in set) s[k] = set[k]; st.put('settings', s); }
        return {};
      }
    };

    /* ---------- family documents: see papers.js ---------- */
    var papers = Papers({ st: st, env: env, core: C, all: all, find: find, fail: fail, copy: copy, text: text, isId: isId, sha256: sha256, bump: bump, now: function () { return now; }, access: access, pageHidden: pageHidden, userOf: userOf, index: index, near: function (u) { return reach(u).near; }, oldPin: oldPin });
    for (var pk in papers.OPS) USER[pk] = papers.OPS[pk];

    /* An Admin can look at the app the way someone else sees it. Whatever the Admin may not see stays out of that view too */
    function lookAs(as, u) {
      if (u.role !== 'admin') fail('denied', 'Only an Admin can do this.'); var t = as.userId ? copy(find('users', as.userId) || fail('gone', 'Not found.')) : { id: 'preview', personId: isId(as.personId) ? as.personId : null, role: as.role === 'admin' ? 'viewer' : roleOf(as.role), active: true, sees: showOf(as.sees) }, o;
      o = USER.load({}, t); o.rev = 'as'; o.as = true; o.pending = []; o.shares = []; o.asks = []; delete o.papers; o.chores = false; ['users', 'waiting', 'invites', 'bin'].forEach(function (k) { delete o[k]; });
      o.people.forEach(function (v) { var p = find('people', v.id), shut = []; Object.keys(TEXT).concat('death', 'photo').forEach(function (f) { if (v[f] && f !== 'name' && !sees(u, p, f)) { delete v[f]; shut.push(f); } }); if (v.birth && !sees(u, p, 'birth')) { if (!v.birth.part) shut.push('birth'); if (sees(u, p, 'birthYear')) v.birth = { q: p.birth.q === 'about' ? 'about' : 'year', y: p.birth.y, part: true }; else delete v.birth; } if (shut.length) v.shut = shut; delete v.lists; });
      o.photos = o.photos.filter(function (x) { return photoSeen(u, find('photos', x.id)); }); o.stories = o.stories.filter(function (x) { return storySeen(u, find('stories', x.id)); }); return o;
    }
    function run(req) {
      var op = req && req.op, u, out; now = env.now(); memo = {};
      if (Object.prototype.hasOwnProperty.call(OPEN, op)) return OPEN[op](req);
      u = who(req || {});
      if (Object.prototype.hasOwnProperty.call(USER, op)) out = USER[op](req, u);
      else if (Object.prototype.hasOwnProperty.call(ADMIN, op)) { if (u.role !== 'admin') fail('denied', 'Only an Admin can do this.'); out = ADMIN[op](req, u); }
      else fail('input', 'Unknown request.');
      /* a save can bring the new state of everything back in the same answer, so the phone need not ask twice */
      if (req.fresh && !READ[op] && !papers.READ[op] && out) { var x = copy(find('users', u.id) || {}); if (x.active && find('sessions', u.sid)) { x.sid = u.sid; out.load = USER.load({}, x); } }
      return out;
    }
    function handle(req) {
      try {
        var read = !!(req && (READ[req.op] === 1 || papers.READ[req.op] === 1)), go = function () { st.begin(read); var r = run(req); st.flush(); return r; }, r = read ? go() : env.lock(go);
        return { ok: true, r: r };
      } catch (e) {
        st.cancel();
        if (e.code) return { ok: false, code: e.code, msg: e.message, more: e.more };
        if (env.log) env.log(e);
        if (/quota|rate limit|too many requests|resource.{0,3}exhausted/i.test(e.message)) return { ok: false, code: 'busy', msg: 'Google is busy. Please try again in a minute.' };
        return { ok: false, code: 'server', msg: 'Something went wrong. Please try again.' };
      }
    }
    /* first run: the link that makes the first Admin */
    function firstInvite() { now = env.now(); return env.lock(function () { st.begin(); if (admins().length) { return null; } if (!find('settings', 'main')) bump({}); all('invites').slice().forEach(function (i) { if (!i.personId) st.del('invites', i.id); }); var c = makeInvite({ role: 'admin' }); st.flush(); return c; }); }
    /* for an Admin who lost the PIN or the only phone: run from the script, by the owner of the Google account */
    function adminPinLink() { now = env.now(); return env.lock(function () { st.begin(); var u = admins()[0]; if (!u) return null; var c = makeInvite({ userId: u.id, personId: u.personId, mobile: u.mobile, role: u.role, reset: true }); st.flush(); return c; }); }
    return { handle: handle, firstInvite: firstInvite, adminPinLink: adminPinLink };
  }
  return { create: create, sha256: sha256, TABLES: TABLES };
})();
if (typeof module !== 'undefined') module.exports = FamilyServer;
