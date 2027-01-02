/* Stand-in storage for the made-up family: it lives in this browser only, in place of Google Drive. */
function MemoryStore(saved) {
  var T = saved || {}, snap = null, dirty = null;
  function tab(t) { return T[t] || (T[t] = []); }
  function touch(t) { if (snap && !snap[t]) snap[t] = tab(t).slice(); if (dirty) dirty[t] = 1; }
  return {
    begin: function () { snap = {}; dirty = {}; }, flush: function () { snap = {}; }, cancel: function () { for (var t in snap) T[t] = snap[t]; snap = {}; },
    get: tab,
    put: function (t, r) { touch(t); var l = tab(t); for (var i = 0; i < l.length; i++) if (l[i].id === r.id) { l[i] = r; return; } l.push(r); },
    del: function (t, id) { touch(t); T[t] = tab(t).filter(function (r) { return r.id !== id; }); },
    append: function (t, r) { touch(t); tab(t).push(r); },
    recent: function (t, n) { return tab(t).slice(-n).reverse(); },
    forget: function (t, f) { touch(t); T[t] = tab(t).filter(function (r) { return !f(r); }); },
    dump: function () { return T; }
  };
}
function MemoryFiles(saved) {
  function size64(s) { return s.length / 4 * 3 - (s.slice(-2) === '==' ? 2 : s.slice(-1) === '=' ? 1 : 0); }
  var up = {}, F = saved || { files: {}, backups: {} }, n = Object.keys(F.files).length + Object.keys(F.backups).length;
  return {
    put: function (name, mime, b64) { var id = 'f' + Date.now().toString(36) + (n++); F.files[id] = b64; return id; },
    get: function (l) { return l.map(function (i) { return F.files[i]; }); }, del: function (i) { delete F.files[i]; },
    upStart: function (name) { var t = 'u' + (n++); up[t] = []; return t; },
    upPart: function (t, from, b64, size) { up[t].push(b64); var s = up[t].reduce(function (k, x) { return k + size64(x); }, 0); if (s < size) return { next: s }; var id = 'v' + Date.now().toString(36) + (n++); F.files[id] = up[t]; delete up[t]; return { id: id }; },
    part: function (i, from) { var l = F.files[i] || [], at = 0; for (var k = 0; k < l.length; k++) { if (at === from) return l[k]; at += size64(l[k]); } return null; },
    space: function () { return { limit: 15 * 1073741824, used: 2 * 1073741824 }; },
    backupPut: function (name, s) { F.backups['b' + (n++)] = { name: name, s: s }; },
    backupList: function () { return Object.keys(F.backups).map(function (i) { return { id: i, name: F.backups[i].name }; }); },
    backupGet: function (i) { return F.backups[i].s; }, backupDel: function (i) { delete F.backups[i]; }, dump: function () { return F; }
  };
}
function MemoryCache() { var K = {}; return { get: function (k) { return K[k] || null; }, put: function (k, v) { K[k] = v; } }; }
if (typeof module !== 'undefined') module.exports = { MemoryStore: MemoryStore, MemoryFiles: MemoryFiles, MemoryCache: MemoryCache };
