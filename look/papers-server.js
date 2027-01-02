/* Family documents (Aadhaar, PAN, policies and so on): who may receive which locked parcel.
   The phone locks every number, name and scan before it is sent, and the keys are never sent here in a usable form. So neither this script
   nor anyone who opens the Google account can read a document. What this script does see: whose document it is, what kind, its size, who may
   open it and until when, and who opened it. It hands a locked parcel only to people on the list, after their PIN. */
var FamilyPapers = function (x) {
  'use strict';
  var st = x.st, all = x.all, find = x.find, fail = x.fail, copy = x.copy, env = x.env, isId = x.isId, HOUR = 36e5, DAY = 864e5;
  var FILES = 4, FILE_MAX = 4.4e6, PER_PERSON = 80, PEOPLE = 30, OPEN_FOR = 10 * 6e4, KEEP_FREE = 1.5 * 1073741824;
  function now() { return x.now(); }
  function b64(v, max, msg) { if (typeof v !== 'string' || !v || v.length > max || !/^[A-Za-z0-9+\/]+={0,2}$/.test(v)) fail('input', msg || 'This document could not be read.'); return v; }
  function kid(v) { if (typeof v !== 'string' || !/^[a-f0-9]{16,64}$/.test(v)) fail('input', 'This key could not be read.'); return v; }
  function key(uid) { return find('keys', uid); }
  function user(uid) { var u = find('users', uid); return u && u.active && u.personId ? u : null; }
  function person(id) { var p = find('people', id); return p && !p.deleted ? p : null; }

  /* ---------- the second lock: the PIN again, for ten minutes, on this phone only ---------- */
  function slip(u, t) { return 'pp' + x.sha256(env.pepper + u.sid + t).slice(0, 40); }
  function opened(r, u) {
    if (!u.personId) fail('denied', 'This sign-in is not linked to a person.');
    var v = typeof r.ticket === 'string' && /^[a-z0-9]{40,80}$/.test(r.ticket) && env.cache.get(slip(u, r.ticket)); if (!v || +v < now()) fail('pin', 'Please type your PIN again to open the documents.');
    if (+v - now() < OPEN_FOR / 2) env.cache.put(slip(u, r.ticket), String(now() + OPEN_FOR), OPEN_FOR / 1000);
  }

  /* ---------- who is who ---------- */
  /* keepers decide: whoever added it, and the person it is about, once they have been given it. A sign-in made for that person later does not
     open or remove anything by itself: somebody who holds the document must hand it over first */
  function keeper(u, p) { return p.by === u.id || (p.about === u.personId && !!grant(u, p)); }
  function rightful(uid, p) { var t = user(uid); return !!t && (p.by === uid || p.about === t.personId); }
  /* who is waiting to be handed the document */
  function wanted(p) { var o = Object.assign({}, p.want || {}); [x.userOf(p.about), user(p.by)].forEach(function (w) { if (w && !p.grants[w.id] && !o[w.id]) o[w.id] = { f: 1, exp: 0 }; }); Object.keys(o).forEach(function (i) { if (!user(i) || p.grants[i]) delete o[i]; }); return o; }
  function maySend(u, p, g, i) { return i !== u.id && x.access(u, user(i).personId) !== 'no' && (keeper(u, p) || (!!g.f && !g.exp && rightful(i, p))); }
  function grant(u, p) { var g = (p.grants || {})[u.id]; return g && (!g.exp || g.exp > now()) ? g : null; }
  function paper(r) { return copy(find('papers', String(r.id || '')) || fail('gone', 'This document is no longer available.')); }
  function mine(r, u) { var p = paper(r); if (!keeper(u, p)) fail(grant(u, p) ? 'denied' : 'gone', grant(u, p) ? 'Only the person it is about, or the one who added it, can do this.' : 'This document is no longer available.'); return p; }
  function openTo(r, u) { var p = paper(r), g = grant(u, p); if (!g) fail('gone', 'This document is no longer available.'); p.g = g; return p; }
  function store(p) { delete p.g; st.put('papers', p); }
  /* close relatives may add a document for someone */
  function mayAdd(u, id) { var p = person(id); if (!p || x.access(u, id) !== 'full' || x.pageHidden(u, p)) return false; return id === u.personId || !!x.near(u)[id]; }
  function noted(p, u, what) { var l = p.log || [], z = l[l.length - 1]; if (z && z.u === u.id && z.a === what && z.at > now() - 6e5) return false; p.log = l.concat({ u: u.id, at: now(), a: what }).slice(-40); return true; }
  function cleanGrants(u, p, l) {
    var o = {}, n = 0; Object.keys(l || {}).forEach(function (uid) {
      var g = l[uid], t = user(uid), k = key(uid); if (++n > PEOPLE) fail('input', 'That is too many people for one document.');
      if (!t || (x.access(u, t.personId) === 'no' && !p.grants[uid])) fail('input', 'One of these people can’t receive documents.'); if (!k || k.kid !== g.kid) fail('stale', 'Someone’s key has changed. Please open the list again.');
      o[uid] = { w: b64(g.w, 900), kid: k.kid, f: g.f ? 1 : 0, exp: +g.exp > 0 ? Math.min(Math.max(+g.exp, now() + 6e4), now() + 400 * DAY) : 0, at: now(), by: u.id };
    }); return o;
  }
  /* the one who keeps it and the person it is about are never cut off from it, and never only for a time */
  function hold(p) { var own = x.userOf(p.about); [p.by, own && own.id].forEach(function (i) { var g = i && p.grants[i]; if (g) { g.exp = 0; g.f = 1; } else if (i && user(i)) { p.want = p.want || {}; if (!p.want[i]) p.want[i] = { f: 1, exp: 0, by: p.by, at: now() }; } }); }
  function wants(u, l) { var o = {}; Object.keys(l || {}).slice(0, PEOPLE).forEach(function (uid) { var t = user(uid); if (t && uid !== u.id && x.access(u, t.personId) !== 'no') o[uid] = { f: l[uid].f ? 1 : 0, exp: 0, by: u.id, at: now() }; }); return o; }
  function name(u, uid) { var a = find('users', uid), p = a && a.personId; return p && x.access(u, p) !== 'no' ? { p: p } : { name: 'A relative' }; }

  /* ---------- asking ---------- */
  /* who can answer: the person, with their keeper for that kind. Without a sign-in of their own: whoever keeps their documents, else husband or wife and parents */
  function answerers(about, kind) {
    var own = x.userOf(about), l = {}, ix; all('papers').forEach(function (p) { if (p.about === about && (!own || p.kind === kind) && user(p.by)) l[p.by] = 1; }); if (own) l[own.id] = 1;
    if (!Object.keys(l).length) { ix = x.index(); x.core.spousesOf(ix, about).concat(x.core.parentsOf(ix, about)).forEach(function (i) { var w = x.userOf(i); if (w) l[w.id] = 1; }); }
    return l;
  }
  function kindOf(k) { return typeof k === 'string' && /^[a-z0-9]{2,12}$/.test(k) ? k : fail('input', 'Please choose which document.'); }

  /* ---------- requests from the app ---------- */
  var READ = { 'papers.list': 1 }, OPS = {
    'papers.open': function (r, u) {
      if (!u.personId) fail('denied', 'This sign-in is not linked to a person.'); x.oldPin(u, r.pin, 'Your PIN is not right.');
      var t = env.random(), k = key(u.id); env.cache.put(slip(u, t), String(now() + OPEN_FOR), OPEN_FOR / 1000); return { ticket: t, key: k ? { kid: k.kid, half: k.half, back: k.back } : null };
    },
    'papers.close': function (r, u) { if (typeof r.ticket === 'string') env.cache.put(slip(u, r.ticket), '0', 1); return {}; },
    /* the first time, or a new key after both the phone and the recovery code were lost: then others who hold a document can give it back */
    'papers.setup': function (r, u) {
      opened(r, u); var old = key(u.id); if (old && old.kid === r.kid) return {}; if (old && r.replace !== old.kid) fail('stale', 'Your documents are already set up on another phone.');
      st.put('keys', { id: u.id, kid: kid(r.kid), pub: b64(r.pub, 200), half: b64(r.half, 60), back: b64(r.back, 1200), at: now() });
      if (old) all('papers').slice().forEach(function (p) { var g = p.grants[u.id]; if (!g) return; p = copy(p); delete p.grants[u.id]; if (!g.exp || g.exp > now()) { p.want = p.want || {}; p.want[u.id] = { f: g.f, exp: g.exp, by: g.by, at: now(), again: 1 }; } store(p); });
      x.bump(); return {};
    },
    /* a new recovery code: the same key, wrapped again */
    'papers.back': function (r, u) { opened(r, u); var k = copy(key(u.id) || fail('gone', 'Please set up documents first.')); if (k.kid !== r.kid) fail('stale', 'Your key has changed. Please open the documents again.'); k.back = b64(r.back, 1200); st.put('keys', k); return {}; },
    'papers.list': function (r, u) {
      opened(r, u); var k = key(u.id), out = { kid: k && k.kid, people: {}, papers: [], asks: [] };
      all('users').forEach(function (w) { if (!w.active || !w.personId || x.access(u, w.personId) === 'no') return; var q = key(w.id); out.people[w.id] = { p: w.personId, kid: q ? q.kid : null, pub: q ? q.pub : null }; });
      all('papers').forEach(function (p) {
        var g = grant(u, p), kp = keeper(u, p), o, who, w; if (!g && !kp && p.about !== u.personId) return; who = person(p.about); if (who && x.access(u, p.about) === 'no') who = null;
        o = { id: p.id, v: p.v, about: who ? p.about : null, kind: p.kind, at: p.at, up: p.up, keep: kp, from: name(u, g ? g.by : p.by), files: (p.files || []).length };
        if (g) { o.w = g.w; o.f = g.f; o.exp = g.exp; o.lab = p.lab; o.got = g.at; }
        /* only for keepers: who has it, who is waiting for it, who opened it. Anyone who holds all of it may give it back to a keeper */
        if (kp) { o.has = Object.keys(p.grants).filter(function (i) { var y = p.grants[i]; return user(i) && (!y.exp || y.exp > now()); }).map(function (i) { var y = p.grants[i], q = key(i); if (!out.people[i] && q) out.people[i] = { p: null, kid: q.kid, pub: q.pub }; return Object.assign({ u: i, f: y.f, exp: y.exp, at: y.at }, name(u, i)); }); o.log = (p.log || []).slice(-40).map(function (y) { return Object.assign({ me: y.u === u.id, at: y.at, a: y.a }, name(u, y.u)); }); }
        w = wanted(p); o.want = !g ? [] : Object.keys(w).filter(function (i) { return maySend(u, p, g, i); }).map(function (i) { var y = w[i]; return Object.assign({ u: i, f: y.f, exp: y.exp, again: y.again }, name(u, i)); });
        out.papers.push(o);
      });
      out.asks = all('paperasks').filter(function (a) { return a.exp > now() && (a.by === u.id || (a.state === 'ask' && user(a.by) && answerers(a.about, a.kind)[u.id])); }).map(function (a) { return { id: a.id, mine: a.by === u.id, u: a.by, who: name(u, a.by), about: x.access(u, a.about) !== 'no' ? a.about : null, kind: a.kind, f: a.f, days: a.days, note: a.note, at: a.at, yes: a.by === u.id && a.state === 'yes' }; });
      return out;
    },
    'papers.get': function (r, u) { opened(r, u); var p = openTo(r, u), o = { enc: p.enc, v: p.v, have: (p.files || []).map(function (f) { return f.id; }) }; if (noted(p, u, 'open')) store(p); return o; },
    'papers.file': function (r, u) {
      opened(r, u); var p = openTo(r, u), f = (p.files || []).filter(function (y) { return y.id === r.fid; })[0], d; if (!p.g.f) fail('denied', 'Only the details were shared with you, not the scan.'); if (!f) fail('gone', 'This scan is no longer available.');
      d = env.files.get([f.f])[0]; if (!d) fail('gone', 'This scan is no longer available.'); if (noted(p, u, 'scan')) store(p); return { d: d };
    },
    'papers.put': function (r, u) {
      opened(r, u); if (!isId(r.id)) fail('input', 'This document could not be read.'); var old = find('papers', r.id), p, again = false, keep = {}, gone = [], k = key(u.id); if (!k) fail('denied', 'Please set up documents first.');
      if (old) {
        p = mine(r, u); again = !!r.create;      /* a new one sent twice, because an answer or a scan got lost: the later one counts */
        if (again && (old.by !== u.id || old.about !== r.about || old.at < now() - DAY)) fail('input', 'This document could not be read.'); if (!again && p.v !== r.v) fail('stale', 'Someone else changed this document. Please open it again.');
      } else {
        if (!r.create) fail('gone', 'This document is no longer available.'); if (!mayAdd(u, r.about)) fail('denied', 'You can add documents for yourself and your close family.');
        if (all('papers').filter(function (y) { return y.about === r.about; }).length >= PER_PERSON) fail('full', 'There are already ' + PER_PERSON + ' documents here. Please remove some first.');
        p = { id: r.id, about: r.about, by: u.id, at: now(), v: 0, files: [], grants: {}, want: {}, log: [] };
      }
      p.kind = kindOf(r.kind); p.enc = b64(r.enc, 14000, 'There is too much text in this document. Please make the notes shorter.'); p.lab = b64(r.lab, 600); (Array.isArray(r.keep) ? r.keep : []).forEach(function (i) { keep[i] = 1; });
      p.files = (p.files || []).filter(function (f) { if (keep[f.id]) return true; gone.push(f.f); return false; });
      /* a changed document gets new keys, so the people who had it are sent new ones in the same step. Whoever is left out no longer has it */
      var before = p.grants; p.grants = cleanGrants(u, p, r.grants); if (!p.grants[u.id]) fail('input', 'This document could not be read.');
      /* somebody was given access while this was being changed: they must not lose it by accident */
      if (!again && Object.keys(before).some(function (i) { var y = before[i]; return !p.grants[i] && user(i) && (!y.exp || y.exp > now()); })) fail('stale', 'Someone was given access in the meantime. Please open the document again.');
      Object.keys(p.grants).forEach(function (i) { var b = !again && before[i]; if (b) { p.grants[i].at = b.at; p.grants[i].by = b.by; if (i !== u.id) { p.grants[i].exp = b.exp; p.grants[i].f = b.f; } } delete (p.want || {})[i]; });
      p.want = Object.assign({}, old ? p.want : {}, wants(u, r.want)); Object.keys(p.want).forEach(function (i) { if (p.grants[i]) delete p.want[i]; }); hold(p); p.v++; p.up = now(); store(p); if (gone.length) st.flush(); gone.forEach(function (f) { env.files.del(f); }); x.bump(); return { v: p.v };
    },
    'papers.addfile': function (r, u) {
      opened(r, u); var p = mine(r, u), s; if (!isId(r.fid)) fail('input', 'This scan could not be read.'); if ((p.files || []).some(function (f) { return f.id === r.fid; })) return {}; if ((p.files || []).length >= FILES) fail('input', 'A document can have up to ' + FILES + ' scans.');
      b64(r.d, FILE_MAX, 'This file is too large. The limit is 3 MB.'); s = env.files.space(); if (s && s.limit && s.limit - s.used - r.d.length < KEEP_FREE) fail('full', 'The family’s Google storage is nearly full. Please tell an Admin.');
      p.files = (p.files || []).concat({ id: r.fid, f: env.files.put(p.id + '-' + r.fid + '.locked', 'application/octet-stream', r.d), n: Math.round(r.d.length * 0.75) }); store(p); return {};
    },
    'papers.share': function (r, u) {
      opened(r, u); var p = paper(r), g = grant(u, p), l = cleanGrants(u, p, r.grants), kp = keeper(u, p); if (!g) fail('gone', 'This document is no longer available.');
      if (p.v !== r.v) fail('stale', 'Someone else changed this document. Please open it again.');
      Object.keys(l).forEach(function (i) { if (i !== u.id && !kp && !(wanted(p)[i] && maySend(u, p, g, i))) fail('denied', 'Only the person it is about, or the one who added it, can share this.'); if (i === u.id) delete l[i]; });
      Object.keys(l).forEach(function (i) { p.grants[i] = l[i]; delete (p.want || {})[i]; }); if (kp && r.want) { p.want = p.want || {}; var w2 = wants(u, r.want); Object.keys(w2).forEach(function (i) { if (!p.grants[i]) p.want[i] = w2[i]; }); }
      if (Object.keys(p.grants).length > PEOPLE) fail('input', 'That is too many people for one document.'); hold(p); store(p); x.bump(); return {};
    },
    'papers.stop': function (r, u) {
      opened(r, u); var p = paper(r), uid = String(r.u || ''), own = x.userOf(p.about); if (uid !== u.id) p = mine(r, u); else if (!grant(u, p)) fail('gone', 'This document is no longer available.');
      if (own && uid === own.id) fail('denied', 'It is about this person, so they always keep it.'); if (uid === p.by) { if (!own || !p.grants[own.id] || u.id === uid && !p.grants[own.id]) fail('denied', 'Whoever added it keeps it. Delete the document instead.'); p.by = own.id; }      /* handed over to the person it is about */
      delete p.grants[uid]; delete (p.want || {})[uid]; store(p); x.bump(); return {};
    },
    'papers.del': function (r, u) { opened(r, u); var p = mine(r, u); st.del('papers', p.id); x.bump(); st.flush(); (p.files || []).forEach(function (f) { env.files.del(f.f); }); return {}; },
    'papers.ask': function (r, u) {
      opened(r, u); var p = person(r.about), k = kindOf(r.kind), l; if (!key(u.id)) fail('denied', 'Please set up documents first.'); if (!p || p.id === u.personId || x.access(u, p.id) === 'no' || x.pageHidden(u, p)) fail('gone', 'This person can’t be asked.');
      if (all('paperasks').some(function (a) { return a.by === u.id && a.about === p.id && a.kind === k && a.state === 'ask' && a.exp > now(); })) return {};
      if (all('paperasks').filter(function (a) { return a.by === u.id && a.exp > now() && a.at > now() - DAY; }).length >= 10) fail('busy2', 'You have asked for several documents today. Please wait for the answers first.');
      l = answerers(p.id, k); delete l[u.id]; if (!Object.keys(l).length) fail('none', 'Nobody who can answer for ' + p.name + ' uses the app so far.');
      st.put('paperasks', { id: env.random().slice(0, 16), by: u.id, about: p.id, kind: k, f: r.f ? 1 : 0, days: [0, 1, 7, 30].indexOf(+r.days) >= 0 ? +r.days : 7, note: x.text(r.note, 200), at: now(), exp: now() + 30 * DAY, state: 'ask' }); x.bump(); return {};
    },
    /* yes only closes the question. The document itself goes by papers.share, because only the phone of someone who holds it can pass it on. A "no" is not told */
    'papers.answer': function (r, u) {
      opened(r, u); var a = copy(find('paperasks', String(r.id || '')) || fail('gone', 'This was already answered.')); if (a.by === u.id) { st.del('paperasks', a.id); x.bump(); return {}; }
      if (a.state !== 'ask' || a.exp < now()) fail('gone', 'This was already answered.'); if (!answerers(a.about, a.kind)[u.id]) fail('denied', 'This is for someone else to answer.');
      a.state = r.yes ? 'yes' : 'no'; if (r.yes) a.exp = now() + 7 * DAY; st.put('paperasks', a); x.bump(); return {};
    }
  };

  return {
    OPS: OPS, READ: READ,
    /* only how many things wait, never what: shown on Home before the PIN */
    news: function (u) {
      var n = { ask: 0, give: 0, got: 0 }; if (!u.personId || u.id === 'preview') return n;
      all('paperasks').forEach(function (a) { if (a.exp > now() && a.state === 'ask' && a.by !== u.id && user(a.by) && answerers(a.about, a.kind)[u.id]) n.ask++; });
      all('papers').forEach(function (p) { var g = grant(u, p); if (!g) return; if (g.by !== u.id && g.at > now() - 7 * DAY && !((p.log || []).some(function (l) { return l.u === u.id && l.at >= g.at; }))) n.got++; if (Object.keys(wanted(p)).some(function (i) { return key(i) && maySend(u, p, g, i); })) n.give++; });
      return n;
    },
    /* someone who may not sign in any more keeps nothing of others. What they added themselves goes to the person it is about, or to someone who holds all of it */
    left: function (uid) {
      all('paperasks').slice().forEach(function (a) { if (a.by === uid) st.del('paperasks', a.id); });
      all('papers').slice().forEach(function (p) {
        p = copy(p); if (p.by === uid) { var own = x.userOf(p.about), next = own && p.grants[own.id] ? own.id : Object.keys(p.grants).filter(function (i) { return i !== uid && user(i) && p.grants[i].f && !p.grants[i].exp; })[0]; if (!next) return; p.by = next; } else if (!p.grants[uid] && !(p.want || {})[uid]) return;
        delete p.grants[uid]; delete (p.want || {})[uid]; store(p);
      });
    },
    tidy: function () {
      all('paperasks').slice().forEach(function (a) { if (a.exp < now()) st.del('paperasks', a.id); });
      all('papers').slice().forEach(function (p) { var late = Object.keys(p.grants).filter(function (i) { return p.grants[i].exp && p.grants[i].exp < now(); }); if (!late.length) return; p = copy(p); late.forEach(function (i) { delete p.grants[i]; }); store(p); });
    }
  };
};
if (typeof module !== 'undefined') module.exports = FamilyPapers;
