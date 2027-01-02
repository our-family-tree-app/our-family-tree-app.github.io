/* The made-up family for anybody who wants to look around. Everyone is called after a tree, a flower or a fruit: nobody here is real. */
var SampleFamily = function () {
  var people = [], units = [], n = 0, un = 0, now = new Date().getFullYear(), N = {};
  function P(name, gender, y, more) { var p = { id: 'person' + (++n), v: 1, name: name, gender: gender }; if (y) p.birth = typeof y === 'number' ? { q: 'year', y: y } : { q: 'exact', y: y[0], m: y[1], d: y[2] }; for (var k in more || {}) p[k] = more[k]; people.push(p); N[name] = p.id; return p.id; }
  function U(a, b, kids, more) { var u = { id: 'unit00' + (++un), v: 1, seq: un, a: a, b: b, status: 'married', children: (kids || []).map(function (k) { return typeof k === 'string' ? { id: k, type: 'birth' } : k; }) }; for (var k in more || {}) u[k] = more[k]; units.push(u); return u.id; }
  /* a date that is always near, so that there is always a birthday to look forward to */
  function soon(d, y) { var t = new Date(Date.now() + d * 864e5); return [y, t.getMonth() + 1, Math.min(t.getDate(), 28)]; }
  function on(d, y) { var s = soon(d, y); return { q: 'exact', y: s[0], m: s[1], d: s[2] }; }
  var F = 'f', M = 'm', tel = function (i) { return '+44 7700 9000' + (i < 10 ? '0' : '') + i; }; /* numbers kept free for stories and films: nobody has them */
  var gf = P('Banyan', M, 1908, { deceased: true, death: { q: 'year', y: 1979 }, village: 'Mango Grove', work: 'Farmer' }), gm = P('Tulsi', F, 1914, { deceased: true, village: 'Mango Grove' });
  var fa = P('Cedar', M, 1934, { deceased: true, death: on(12, 2011), village: 'Mango Grove', work: 'Schoolteacher', education: 'B.A.' }), mo = P('Lotus', F, 1941, { town: 'Lakeview', village: 'Lakeside', work: 'Ran the home and the orchard' });
  var S = [
    P('Neem', M, [1959, 3, 21], { town: 'Lakeview', work: 'Retired engineer', phone: tel(1), education: 'B.E.', blood: 'B+', village: 'Mango Grove' }), P('Rose', F, 1961, { town: 'Riverbank', work: 'Runs a book shop', phone: tel(2) }),
    P('Teak', M, soon(4, 1964), { town: 'Lakeview', work: 'Bank manager', phone: tel(3), nick: 'Teeku', education: 'B.Com', address: '12 Garden Lane, Lakeview', blood: 'O+', birthplace: 'Mango Grove' }), P('Jasmine', F, 1966, { town: 'Hilltown', work: 'Doctor', phone: tel(4), blood: 'A+' }),
    P('Mango', M, 1969, { town: 'Lakeview', work: 'Software engineer', phone: tel(5) }), P('Bamboo', M, 1972, { town: 'Seaview', work: 'Builder', phone: tel(6) }), P('Olive', F, soon(26, 1975), { town: 'Palm City', work: 'Accountant', phone: tel(7) }), P('Coconut', M, 1979, { town: 'Greenfield', work: 'Designer', phone: tel(8), nick: 'Coco' })];
  U(gf, gm, [fa]); var main = U(fa, mo, S, { date: { q: 'year', y: 1957 }, place: 'Mango Grove' });
  var W = [P('Lily', F, 1963, { town: 'Lakeview' }), P('Oak', M, 1958, { town: 'Riverbank' }), P('Iris', F, 1968, { town: 'Lakeview', work: 'Teacher' }), P('Pine', M, 1963, { town: 'Hilltown', work: 'Doctor' }), P('Daisy', F, 1974, { town: 'Lakeview' }), P('Poppy', F, 1977, { town: 'Seaview' }), P('Birch', M, 1972, { town: 'Palm City' })];
  var a1 = P('Basil', M, 1986, { town: 'Lakeview', work: 'Pharmacist' }), a2 = P('Mint', F, 1989, { town: 'Northbridge', work: 'Nurse' }); U(S[0], W[0], [a1, a2], { date: { q: 'year', y: 1984 } });
  var aw = P('Saffron', F, 1990), g1 = P('Clove', M, [now - 9, 6, 14]), g2 = P('Berry', F, now - 5); U(a1, aw, [g1, g2], { date: { q: 'year', y: 2014 } });
  var b1 = P('Almond', M, soon(19, 1990), { town: 'Riverbank' }), b2 = P('Hazel', F, 1994); U(S[1], W[1], [b1, b2], { date: { q: 'year', y: 1988 } });
  var c1 = P('Marigold', F, 1993, { town: 'Lakeview', work: 'Teacher' }), c2 = P('Sage', M, 1996, { town: 'Hilltown', work: 'Photographer' }), c3 = P('Reed', M, 2001, { education: 'Studies law' }); U(S[2], W[2], [c1, c2, c3], { date: on(8, 1991), place: 'Lakeview' });
  var ch = P('Ash', M, 1990, { town: 'Lakeview' }), g3 = P('Petal', F, now - 4); U(c1, ch, [g3], { date: { q: 'year', y: 2019 } });
  var d1 = P('Maple', F, 1998, { town: 'Hilltown', education: 'Medicine' }), d2 = P('Pepper', M, 2006); U(S[3], W[3], [d1, d2], { date: { q: 'year', y: 1995 } });
  var e1 = P('Cocoa', M, 1997), e2 = P('Plum', F, 1995); U(S[4], W[4], [e2, e1], { date: { q: 'year', y: 1993 } });
  U(b1, e2, [], { date: { q: 'year', y: 2021 } });
  var h1 = P('Cherry', F, 2003); U(S[5], W[5], [{ id: h1, type: 'adopted' }], { date: { q: 'year', y: 2000 } });
  var i1 = P('Ginger', F, now - 13), i2 = P('Cumin', M, now - 10); U(S[6], W[6], [i1, i2], { date: { q: 'year', y: 2008 } });
  return { people: people, units: units, main: main, brothers: S, viewer: c1, son5: e1, N: N };
};
if (typeof module !== 'undefined') module.exports = SampleFamily;
