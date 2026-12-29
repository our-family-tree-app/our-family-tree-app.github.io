/* Videos: choose, cut, make smaller on this phone, send in pieces, and watch. */
const Video = (() => {
  const LONG = 300, MAX = 100 * 1048576, PIECE = 2621440;
  let loading; const tools = () => loading || (loading = new Promise((ok, no) => { if (self.Media) return ok(self.Media); const s = h('script', { src: 'media.js' }); s.onload = () => ok(self.Media); s.onerror = () => { loading = null; s.remove(); no(new ApiError({ code: 'offline', msg: 'Please connect to the internet to add a video.' })); }; document.head.append(s); }));
  const mb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576 < 10 ? Math.round(n / 104857.6) / 10 : Math.round(n / 1048576)) + ' MB', tip = ' You can also send the video to yourself on WhatsApp and add the copy from there.';
  /* keeps the screen on during a long step */
  async function awake() { let l = null; try { l = await navigator.wakeLock.request('screen'); } catch (e) { } return () => { try { l && l.release(); } catch (e) { } }; }

  /* ---------- choosing and cutting ---------- */
  function add(id) {
    const inp = h('input', { type: 'file', accept: 'video/*', hidden: true }); document.body.append(inp);
    inp.addEventListener('change', async () => { const f = inp.files[0]; inp.remove(); if (!f) return; busyBar(1); try { await editor(f, id); } catch (e) { toast(e instanceof ApiError ? e.message : 'This video can’t be opened on this phone.' + tip); } finally { busyBar(-1); } });
    inp.addEventListener('cancel', () => inp.remove()); inp.click();
  }
  /* what is inside the chosen file */
  async function look(file) {
    const M = await tools(), input = new M.Input({ source: new M.BlobSource(file), formats: M.FORMATS }), track = await input.getPrimaryVideoTrack().catch(() => null); if (!track) throw new ApiError({ msg: 'This is not a video this phone can open.' + tip });
    const w = await track.getDisplayWidth(), hh = await track.getDisplayHeight(), first = Math.max(0, await track.getFirstTimestamp()), dur = await track.computeDuration(), st = await track.computePacketStats(150).catch(() => ({})), audio = await input.getPrimaryAudioTrack().catch(() => null);
    return { M, input, track, w, h: hh, first, dur: Math.max(.1, dur), codec: await track.getCodec(), fps: st.averagePacketRate || 30, rate: file.size * 8 / Math.max(1, dur), reads: await track.canDecode().catch(() => false), audio: audio && await audio.getCodec(), hears: audio && await audio.canDecode().catch(() => false), channels: audio ? await audio.getNumberOfChannels() : 0 };
  }
  const SIZES = { good: [720, 1800e3], small: [480, 750e3] }, SOUND = 96e3;
  /* how the new file will be made. as: 'new' = made smaller, 'keep' = already small, or this phone can't make it smaller */
  async function plan(m, size) {
    const [side, rate] = SIZES[size], k = Math.min(1, side / Math.min(m.w, m.h), side * 16 / 9 / Math.max(m.w, m.h) * 1.2), even = x => Math.max(2, Math.round(x * k / 2) * 2), w = even(m.w), hh = even(m.h), want = Math.min(rate, Math.max(250e3, rate * (w * hh) / (side * side * 16 / 9) * 1.1), Math.max(250e3, m.rate));
    const light = m.codec === 'avc' && Math.min(m.w, m.h) <= side && m.rate < rate * 1.5; if (light) return { as: 'keep', rate: m.rate, w: m.w, h: m.h };
    if (m.reads) for (const c of ['avc', 'vp9']) if (await m.M.canEncodeVideo(c, { width: w, height: hh, bitrate: want }).catch(() => false)) return { as: 'new', codec: c, w, h: hh, video: want, rate: want + (m.audio ? SOUND : 0) };
    return m.codec === 'avc' ? { as: 'keep', rate: m.rate, w: m.w, h: m.h } : null;
  }
  async function shrinkFilm(m, p, from, to, tell, holder) {
    const M = m.M, whole = from < .05 && to > m.dur - .05, sound = m.audio === 'aac' || !m.audio ? {} : m.hears && await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: SOUND }).catch(() => false) ? { codec: 'aac', bitrate: SOUND, numberOfChannels: Math.min(2, m.channels || 2) } : m.hears && await M.canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: 48000, bitrate: SOUND }).catch(() => false) ? { codec: 'opus', bitrate: SOUND, numberOfChannels: Math.min(2, m.channels || 2) } : {};
    const go = async copy => {
      const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
      const c = await M.Conversion.init({ input: m.input, output: out, tracks: 'primary', trim: whole ? undefined : { start: from, end: to }, tags: {}, showWarnings: false,   /* tags: {} leaves out where and with what phone it was filmed */
        copy: copy ? { mode: 'forced', shiftTolerance: Infinity } : { shiftTolerance: .1 }, video: copy ? {} : Object.assign({ codec: p.codec, width: p.w, height: p.h, fit: 'contain', bitrate: p.video, keyFrameInterval: 3, allowTransformationMetadata: false }, m.fps > 40 ? { frameRate: 30 } : {}), audio: copy ? {} : sound });
      if (!c.isValid || !c.utilizedTracks.some(t => t.type === 'video')) throw new Error('not possible'); holder.stop = () => c.cancel(); c.onProgress = tell; await c.execute();
      return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), silent: !!m.audio && !c.utilizedTracks.some(t => t.type === 'audio') };
    };
    if (p.as === 'keep') return go(true);
    try { return await go(false); } catch (e) { if (holder.off || m.codec !== 'avc' || m.rate * (to - from) / 8 > MAX) throw e; console.warn('Made smaller did not work, kept as it is', e.name); return go(true); }
  }
  async function shot(m, t, side) {
    if (!m.reads) return null; const s = Math.min(1, side / Math.max(m.w, m.h)), sink = new m.M.CanvasSink(m.track, { width: Math.max(2, Math.round(m.w * s)), height: Math.max(2, Math.round(m.h * s)), fit: 'contain' }), r = await sink.getCanvas(Math.min(m.first + m.dur, Math.max(m.first, t))).catch(() => null); return r && r.canvas;
  }
  const jpeg = async c => { const o = h('canvas', { width: c.width, height: c.height }); o.getContext('2d').drawImage(c, 0, 0); return o.toDataURL('image/jpeg', .74).split(',')[1]; };

  async function editor(file, id) {
    if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|mkv|3gp|m4v)$/i.test(file.name)) throw new ApiError({ msg: 'Please choose a video.' }); if (!S.online && !CFG.demo) throw new ApiError({ code: 'offline', msg: 'Please connect to the internet to add a video.' });
    const m = await look(file), url = URL.createObjectURL(file), sel = [id]; let a = 0, b = Math.min(m.dur, LONG), size = 'good', p = await plan(m, size), making = null; if (!p) { URL.revokeObjectURL(url); throw new ApiError({ msg: 'This phone can’t make this video smaller.' + tip }); }
    const film = h('video', { src: url, playsinline: '', preload: 'auto', 'aria-label': 'The chosen video' }), big = h('button', { type: 'button', cls: 'go', 'aria-label': 'Play' }, icon('play')), box = h('div', { cls: 'vbox' }, film, big);
    const shots = h('div', { cls: 'shots' }), L = h('div', { cls: 'cut' }), R = h('div', { cls: 'cut' }), frame = h('div', { cls: 'sel' }), now = h('div', { cls: 'now' }), hnd = (n, get) => h('button', { type: 'button', cls: 'hnd', role: 'slider', 'aria-label': n, 'aria-valuemin': 0, 'aria-valuemax': Math.round(m.dur) }), H1 = hnd('Start of the video'), H2 = hnd('End of the video'), bar = h('div', { cls: 'trim' }, shots, L, R, frame, now, H1, H2);
    const says = h('p', { cls: 'note', role: 'status' }), c = h('textarea', { dir: 'auto', maxlength: 500, style: { minHeight: '80px' } }), y = h('input', { inputmode: 'numeric', maxlength: 4 }), v = whoButton({ v: startOf('video', [id]), title: 'this video', audience: vis => ({ t: 'photos', kind: 'video', people: sel, vis }) });
    const paint = () => { const x = t => t / m.dur * 100 + '%'; L.style.cssText = `left:0;width:${x(a)}`; R.style.cssText = `right:0;width:${100 - b / m.dur * 100}%`; frame.style.cssText = `left:${x(a)};right:${100 - b / m.dur * 100}%`; H1.style.left = x(a); H2.style.left = x(b); H1.setAttribute('aria-valuenow', Math.round(a)); H2.setAttribute('aria-valuenow', Math.round(b)); H1.setAttribute('aria-valuetext', clock(a)); H2.setAttribute('aria-valuetext', clock(b)); const need = p.rate * (b - a) / 8 * 1.03; says.textContent = `${clock(a)} to ${clock(b)}. ${clock(b - a)} long, about ${mb(need)}` + (m.dur > LONG ? '. A video can be up to 5 minutes, so choose the best part.' : '.') + (need > MAX ? ' That is more than 100 MB. Please choose a shorter part.' : ''); go.disabled = need > MAX * 1.02; };
    const seek = t => { film.pause(); if (film.readyState) film.currentTime = t; }, move = (el, t) => { const least = Math.min(1, m.dur); if (el === H1) { a = Math.max(0, Math.min(t, m.dur - least)); if (b - a < least) b = a + least; if (b - a > LONG) b = a + LONG; seek(a); } else { b = Math.min(m.dur, Math.max(t, least)); if (b - a < least) a = b - least; if (b - a > LONG) a = b - LONG; seek(b); } paint(); };
    [H1, H2].forEach(el => { let hold = false; el.addEventListener('pointerdown', e => { hold = true; el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus({ preventScroll: true }); }); el.addEventListener('pointermove', e => { if (!hold) return; const r = bar.getBoundingClientRect(); move(el, (e.clientX - r.left) / r.width * m.dur); }); const up = () => hold = false; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); move(el, (el === H1 ? a : b) + d); } }); });
    const play = () => { if (film.paused) { if (film.currentTime < a - .05 || film.currentTime > b - .1) film.currentTime = a; film.play().catch(() => { }); } else film.pause(); }; box.addEventListener('click', play);
    film.addEventListener('play', () => { big.hidden = true; const tick = () => { if (film.paused || !film.isConnected) return; if (film.currentTime >= b) { film.pause(); film.currentTime = a; } now.style.left = film.currentTime / m.dur * 100 + '%'; requestAnimationFrame(tick); }; tick(); }); film.addEventListener('pause', () => big.hidden = false); film.addEventListener('timeupdate', () => now.style.left = film.currentTime / m.dur * 100 + '%');
    film.addEventListener('error', async () => { const s = await shot(m, m.first + a, 900); if (s) { film.replaceWith(s); big.hidden = true; s.style.cssText = 'width:100%;max-height:46vh;object-fit:contain'; } });
    const pick = seg([['good', 'Good picture'], ['small', 'Smaller file']], size, async x => { size = x; const q = await plan(m, x); if (q) p = q; paint(); });
    const go = btn('Add this video', () => make(), 'main');
    async function make() {
      film.pause(); const holder = { off: false }, num = h('span', {}, '0%'), ring = h('div', { cls: 'ring' }, num), left = h('p', { cls: 'note', role: 'status' }, p.as === 'keep' ? 'Getting it ready…' : 'Making it smaller…'), t0 = Date.now(), stop = await awake(); making = holder;
      const sh = sheet('One moment', [h('div', { cls: 'made' }, ring, left, h('p', {}, 'Please keep the app open until this is done.')), btn('Cancel', () => pop(sh), '')], { gone: () => { if (making === holder) { holder.off = true; making = null; stop(); try { holder.stop && holder.stop(); } catch (e) { } } } });
      try {
        const pic = await shot(m, m.first + a + Math.min(1, (b - a) / 4), 480), r = await shrinkFilm(m, p, a, b, k => { if (holder.off) return; const n = Math.min(99, Math.round(k * 100)); ring.style.setProperty('--p', n); num.textContent = n + '%'; const s = (Date.now() - t0) / 1000; if (k > .05 && s > 3) { const w = s / k - s; left.textContent = w > 75 ? `About ${Math.round(w / 60)} ${Math.round(w / 60) === 1 ? 'minute' : 'minutes'} left` : w > 8 ? `About ${Math.ceil(w / 10) * 10} seconds left` : 'Nearly done'; } }, holder);
        if (holder.off) return; if (r.blob.size > MAX) throw new ApiError({ msg: 'This video is still larger than 100 MB. Please choose a shorter part.' });
        const o = { id: uid(), at: Date.now(), kind: 'video', blob: r.blob, size: r.blob.size, mime: 'video/mp4', dur: Math.round((b - a) * 10) / 10, w: p.w, h: p.h, thumb: pic ? await jpeg(pic) : '', set: { caption: c.value, year: y.value, people: sel, vis: v.value.v, to: v.value.to, not: v.value.not } };
        await DB.qput(o); making = null; pop(sh); it.sent = true; pop(it); toast(r.silent ? 'Adding it now. This phone could not keep its sound.' : `Adding it now (${mb(o.size)}). You can keep using the app.`); runQueue();
      } catch (e) { if (holder.off) return; making = null; pop(sh); console.warn('Video', e && e.name, e && e.message); toast(e instanceof ApiError ? e.message : 'This video could not be made smaller.' + tip); } finally { if (!making) stop(); }
    }
    const it = screen('Add a video', () => h('div', { cls: 'wrap' }, box, bar, says, p.as === 'keep' ? null : pick, field('Caption', c), field('Year', y), field('Who can see it', v), h('div', { cls: 'field' }, h('span', {}, 'People in it'), peopleTags(sel)), h('div', { cls: 'foot' }, go)), { gone: () => { film.pause(); setTimeout(() => URL.revokeObjectURL(url), 500); } });
    paint();
    /* small pictures along the bar */
    if (m.reads) (async () => { const n = 8, k = 112 / m.h, sink = new m.M.CanvasSink(m.track, { width: Math.max(2, Math.round(m.w * k)), height: 112, fit: 'cover' }); for await (const r of sink.canvasesAtTimestamps(Array.from({ length: n }, (_, i) => m.first + m.dur * (i + .5) / n))) { if (!it.el.isConnected) break; if (!r) continue; const s = h('canvas', { width: r.canvas.width, height: 112 }); s.getContext('2d').drawImage(r.canvas, 0, 0); shots.append(s); } })().catch(() => { });
  }

  /* ---------- sending: in pieces, and it goes on where it stopped ---------- */
  const b64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => no(new ApiError({ msg: 'The video could not be read from this phone.' })); f.readAsDataURL(b); });
  async function send(o) {
    const stop = await awake(), show = n => { if (S.up) { S.up.pct = Math.min(99, Math.floor(n / o.size * 100)); drawStrip(); } }; let next = 0, still = 0, fresh = 0;
    const begin = async () => { const r = await api('video.start', { id: o.id, size: o.size, mime: o.mime, set: o.set }); if (!o.begun) { o.begun = true; await DB.qput(o); } return r; };
    try {
      let r = null; if (o.begun) { try { r = await api('video.part', { id: o.id }); } catch (e) { if (e.code !== 'gone') throw e; } } if (!r) { r = await begin(); if (r.again) return {}; r = { next: 0 }; }
      for (next = r.next || 0; !r.done;) {
        show(next); const d = await b64(o.blob.slice(next, next + PIECE));
        try { r = await api('video.part', { id: o.id, from: next, d }); } catch (e) { if (e.code !== 'gone' || fresh++ > 1) throw e; r = await begin(); if (r.again) return {}; next = 0; continue; }
        if (!r.done) { if (r.next === next && ++still > 5) throw new ApiError({ code: 'busy', msg: 'Google is busy.' }); if (r.next !== next) still = 0; next = r.next; }
      }
      show(o.size); return await api('video.put', { id: o.id, set: o.set, thumb: o.thumb || undefined, w: o.w, h: o.h, dur: o.dur });
    } finally { stop(); if (S.up) delete S.up.pct; }
  }

  /* ---------- watching ---------- */
  /* Pieces are fetched when they are needed. The page's own service worker hands them to the player, so a video starts after the first piece.
     Where that isn't possible, all pieces are fetched first. */
  const films = new Map();
  function source(o) {
    const k = o.id || uid(); let f = films.get(k); if (f) { films.delete(k); films.set(k, f); f.ask = o.piece; return f; }
    f = { key: k, size: o.size, mime: o.mime, ask: o.piece, got: new Map(), n: Math.ceil(o.size / PIECE) };
    f.get = i => { let q = f.got.get(i); if (!q) { q = f.ask(i * PIECE).then(r => toBlob(r)); q.catch(() => f.got.delete(i)); f.got.set(i, q); } return q; };
    films.set(k, f); while (films.size > 3) films.delete(films.keys().next().value); return f;
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', async e => {
    const q = e.data || {}, port = e.ports && e.ports[0]; if (!q.film || !port) return; const f = films.get(q.film); if (!f || !(q.from < f.size)) return port.postMessage({ gone: true });
    try { const i = Math.floor(q.from / PIECE), b = await f.get(i), at = i * PIECE, d = await b.slice(q.from - at, q.to == null ? undefined : q.to + 1 - at).arrayBuffer(); port.postMessage({ d, from: q.from, size: f.size, mime: f.mime }, [d]); if (i + 1 < f.n) f.get(i + 1).catch(() => { }); } catch (x) { port.postMessage({ error: true }); }
  });
  /* o: size, mime, poster, dur, piece(from) */
  function player(o) {
    const f = source(o), start = h('button', { type: 'button', cls: 'go', 'aria-label': 'Play the video' }, icon('play')), info = h('span', { cls: 'len' }, [o.dur ? clock(o.dur) : '', mb(o.size)].filter(Boolean).join(' · ')), box = h('div', { cls: 'vbox watch' }, o.poster ? h('img', { src: o.poster, alt: '' }) : null, start, info);
    const film = () => h('video', { controls: '', playsinline: '', controlslist: 'nodownload', disablepictureinpicture: '', poster: o.poster || undefined, 'aria-label': 'Video' });
    const failed = () => { box.replaceChildren(...[o.poster && h('img', { src: o.poster, alt: '', cls: 'dim' }), h('div', { cls: 'sorry' }, h('p', {}, S.online === false ? 'This video needs an internet connection.' : 'The video could not be loaded.'), btn('Try again', whole, 'main'))].filter(Boolean)); };
    async function whole() {
      const num = h('span', {}, '0%'), ring = h('div', { cls: 'ring', role: 'progressbar', 'aria-label': 'Loading the video' }, num); box.replaceChildren(...[o.poster && h('img', { src: o.poster, alt: '', cls: 'dim' }), ring].filter(Boolean));
      try {
        let done = 0; const parts = []; const jobs = Array.from({ length: f.n }, (_, i) => i); await Promise.all([0, 1].map(async () => { while (jobs.length) { const i = jobs.shift(); parts[i] = await f.get(i); done++; const n = Math.round(done / f.n * 100); ring.style.setProperty('--p', n); num.textContent = n + '%'; if (!box.isConnected && done > 1) throw new Error('closed'); } }));
        const u = URL.createObjectURL(new Blob(parts, { type: o.mime })), v = film(); v.src = u; v.addEventListener('error', () => { box.replaceChildren(h('div', { cls: 'sorry' }, h('p', {}, 'This phone can’t play this video.'))); }, { once: true }); box.replaceChildren(v); v.play().catch(() => { });
        const gone = new MutationObserver(() => { if (!v.isConnected) { gone.disconnect(); URL.revokeObjectURL(u); } }); gone.observe(document.body, { childList: true, subtree: true });
      } catch (e) { if (box.isConnected) failed(); }
    }
    function stream() {
      if (!navigator.serviceWorker || !navigator.serviceWorker.controller || CFG.demo) return whole();
      const v = film(), ring = h('div', { cls: 'spin' }); let ok = false; const back = () => { if (ok) return; ok = true; clearTimeout(t); v.removeAttribute('src'); v.load(); if (box.isConnected) whole(); }, t = setTimeout(back, 30000);
      v.addEventListener('loadeddata', () => { ok = true; clearTimeout(t); ring.remove(); }, { once: true }); v.addEventListener('error', () => { if (ok) failed(); else back(); }, { once: true }); v.src = 'film/' + f.key; box.replaceChildren(v, ring); v.play().catch(() => { });
    }
    start.addEventListener('click', e => { e.stopPropagation(); stream(); }); return box;
  }
  async function view(x) { return player({ id: x.id, size: x.size, mime: x.mime, dur: x.dur, poster: await Promise.race([thumb(x.id), new Promise(r => setTimeout(r, 2500))]).catch(() => '') || '', piece: from => api('video.get', { id: x.id, from }) }); }
  return { add, send, player, view, edit: editor, forget: () => films.clear() };
})();
