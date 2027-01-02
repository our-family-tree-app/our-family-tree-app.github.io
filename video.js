/* Videos and music: choose, cut, put music in, make smaller on this phone, send in pieces, and watch. */
const Video = (() => {
  const LONG = 180, MAX = 100 * 1048576, PIECE = 2621440;
  let loading; const tools = () => loading || (loading = new Promise((ok, no) => { if (self.Media) return ok(self.Media); const s = h('script', { src: 'media.js' }); s.onload = () => ok(self.Media); s.onerror = () => { loading = null; s.remove(); no(new ApiError({ code: 'offline', msg: 'Please connect to the internet to add a video.' })); }; document.head.append(s); }));
  const mb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576 < 10 ? Math.round(n / 104857.6) / 10 : Math.round(n / 1048576)) + ' MB', tip = ' You can also send the video to yourself on WhatsApp and add the copy from there.';
  /* keeps the screen on during a long step */
  async function awake() { let l = null; try { l = await navigator.wakeLock.request('screen'); } catch (e) { } return () => { try { l && l.release(); } catch (e) { } }; }

  /* ---------- choosing ---------- */
  function choose(accept, then) {
    const inp = h('input', { type: 'file', accept, hidden: true }); document.body.append(inp);
    inp.addEventListener('change', async () => { const f = inp.files[0]; inp.remove(); if (!f) return; busyBar(1); try { await then(f); } catch (e) { toast(e instanceof ApiError ? e.message : 'This file can’t be opened on this phone.' + tip); } finally { busyBar(-1); } });
    inp.addEventListener('cancel', () => inp.remove()); inp.click();
  }
  /* what can be added. Recording needs the microphone: a browser asks for it, the Android app from our page has no such permission, so there only a file can be chosen */
  const canRecord = () => CFG.demo || !window.FamilyApp && !!(self.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const filmFor = (id, to) => choose('video/*', f => editor(f, id, false, to)), sounds = (id, to, said) => [...(canRecord() ? [['mic', 'Record a voice message', 'Speak now, up to 3 minutes', () => record(id, to, said)]] : []), ['music', canRecord() ? 'Choose music or a sound file' : 'Music or a voice message', 'Up to 3 minutes, with a picture', () => tuneFor(id, to, said)]];
  const tuneFor = (id, to, said) => choose('audio/*', f => editor(f, id, true, to, said)), kinds = (id, to) => [['video', 'A video', 'Up to 3 minutes. You can put music in it', () => filmFor(id, to)], ...sounds(id, to)];
  const add = id => filmFor(id), voice = (id, said) => pickOne('Add a voice or music', sounds(id, null, said));

  /* ---------- a voice message, recorded here ---------- */
  /* said: the question it answers, used as its caption */
  function record(id, to, said) {
    if (!S.online && !CFG.demo) return toast('Please connect to the internet to add this.');
    const bars = h('div', { cls: 'live', 'aria-hidden': 'true' }, Array.from({ length: 36 }, () => h('i'))), time = h('p', { cls: 'rectime' }, '0:00'), says = h('p', { role: 'status' }, 'Tap the button and speak. It can be an old story, advice or a greeting.'), big = h('button', { type: 'button', cls: 'rec', 'aria-label': 'Start recording', onclick: () => rec ? stop() : begin() }, icon('mic')), other = btn('Choose a recording instead', () => { pop(s); tuneFor(id, to, said); }, 'small');
    let rec = null, stream = null, sound = null, beat = 0, keep = false, parts = [], sleep = null; tools().catch(() => { }); /* the editor is fetched while the person speaks */
    const end = () => { clearInterval(beat); if (stream) stream.getTracks().forEach(t => t.stop()); if (sound) sound.close().catch(() => { }); if (sleep) sleep(); stream = sound = sleep = null; };
    const stop = () => { if (!rec || rec.state === 'inactive') return; keep = true; big.disabled = true; rec.stop(); };
    const s = sheet('Record a voice message', [said && h('h2', {}, said), says, bars, time, big, other], { gone: () => { if (rec && rec.state !== 'inactive') rec.stop(); end(); } });
    async function begin() {
      big.disabled = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, autoGainControl: true } }); if (!s.el.isConnected) return end();
        const kind = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported(x)); rec = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 96e3 }, kind && { mimeType: kind }));
        rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; rec.onstop = () => done(rec.mimeType || kind || 'audio/webm'); stream.getAudioTracks()[0].addEventListener('ended', stop); rec.start(1000);
      } catch (e) {
        end(); rec = null; big.disabled = false; says.textContent = CFG.demo ? 'The microphone can’t be used inside this preview. It works in the real app when you open it in Chrome. Here you can choose a sound file instead.' : e && e.name === 'NotFoundError' ? 'No microphone was found on this phone.' : 'The microphone is switched off for this app. Allow it in the settings of your browser, or choose a recording made with another app.'; return;
      }
      const t0 = performance.now(); let look = null; try { sound = new AudioContext(); look = sound.createAnalyser(); look.fftSize = 1024; sound.createMediaStreamSource(stream).connect(look); } catch (e) { look = null; } const wave = new Uint8Array(1024), all = [...bars.children].map(() => 0);
      buzz(18); big.disabled = false; big.classList.add('on'); big.replaceChildren(h('i')); big.setAttribute('aria-label', 'Stop recording'); says.textContent = 'Recording. Tap the button again when you are done.'; other.hidden = true; sleep = await awake();
      beat = setInterval(() => {
        const t = (performance.now() - t0) / 1000; time.textContent = clock(Math.min(t, LONG)) + (t > LONG - 30 ? ` of ${clock(LONG)}` : ''); if (t >= LONG) return stop();
        if (look) { look.getByteTimeDomainData(wave); let m = 0; for (const x of wave) m = Math.max(m, Math.abs(x - 128)); all.push(Math.min(1, Math.sqrt(m / 128) * 1.15)); all.shift(); all.forEach((x, i) => bars.children[i].style.height = Math.max(8, x * 100) + '%'); }
      }, 90);
    }
    async function done(kind) {
      end(); if (!keep) return; const type = kind.split(';')[0], f = new File(parts, 'voice.' + ({ 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[type] || 'webm'), { type }); pop(s); busyBar(1);
      try { await editor(f, id, true, to, said, true); } catch (e) { toast(e instanceof ApiError ? e.message : 'This recording could not be opened. Please try again.'); } finally { busyBar(-1); }
    }
  }
  /* what is inside the chosen file */
  async function look(file) {
    const M = await tools(), input = new M.Input({ source: new M.BlobSource(file), formats: M.FORMATS }), track = await input.getPrimaryVideoTrack().catch(() => null); if (!track) throw new ApiError({ msg: 'This is not a video this phone can open.' + tip });
    const w = await track.getDisplayWidth(), hh = await track.getDisplayHeight(), first = Math.max(0, await track.getFirstTimestamp()), dur = await track.computeDuration(), st = await track.computePacketStats(150).catch(() => ({})), audio = await input.getPrimaryAudioTrack().catch(() => null);
    return { M, input, track, w, h: hh, first, dur: Math.max(.1, dur), codec: await track.getCodec(), fps: st.averagePacketRate || 30, rate: file.size * 8 / Math.max(1, dur), reads: await track.canDecode().catch(() => false), audio: audio && await audio.getCodec(), hears: audio && await audio.canDecode().catch(() => false), channels: audio ? await audio.getNumberOfChannels() : 0 };
  }
  /* a song, a naat, a voice message: also the sound of a video */
  async function hear(file) {
    const M = await tools(), input = new M.Input({ source: new M.BlobSource(file), formats: M.SOUNDS }), track = await input.getPrimaryAudioTrack().catch(() => null);
    if (!track || !await track.canDecode().catch(() => false)) throw new ApiError({ msg: 'This phone can’t open this sound file. MP3 and M4A files work best.' });
    const first = Math.max(0, await track.getFirstTimestamp()), plain = file.name.replace(/\.\w{1,5}$/, '').replace(/[_\s]+/g, ' ').trim();
    return { M, input, track, first, dur: Math.max(.1, await track.computeDuration() - first), name: /^(aud|ptt|rec|vn|voice|audio|record|whatsapp|new)\b/i.test(plain) || !/\p{L}{3}/u.test(plain) ? '' : plain.slice(0, 60) };
  }

  /* ---------- making the new file ---------- */
  const SIZES = { good: [720, 1800e3], small: [480, 750e3] }, SOUND = 96e3, TUNE = 128e3;
  async function soundCodec(M, rate) { for (const c of ['aac', 'opus']) if (await M.canEncodeAudio(c, { numberOfChannels: 2, sampleRate: 48000, bitrate: rate }).catch(() => false)) return c; return null; }
  /* how the new file will be made. as: 'new' = made smaller, 'keep' = already small, or this phone can't make it smaller */
  async function plan(m, size) {
    const [side, rate] = SIZES[size], k = Math.min(1, side / Math.min(m.w, m.h), side * 16 / 9 / Math.max(m.w, m.h) * 1.2), even = x => Math.max(2, Math.round(x * k / 2) * 2), w = even(m.w), hh = even(m.h), want = Math.round(Math.min(rate, Math.max(250e3, rate * (w * hh) / (side * side * 16 / 9) * 1.1), Math.max(250e3, m.rate)));
    const light = m.codec === 'avc' && Math.min(m.w, m.h) <= side && m.rate < rate * 1.5; if (light) return { as: 'keep', rate: m.rate, w: m.w, h: m.h };
    if (m.reads) for (const c of ['avc', 'vp9']) if (await m.M.canEncodeVideo(c, { width: w, height: hh, bitrate: want }).catch(() => false)) return { as: 'new', codec: c, w, h: hh, video: want, rate: want + (m.audio ? SOUND : 0) };
    return m.codec === 'avc' ? { as: 'keep', rate: m.rate, w: m.w, h: m.h } : null;
  }
  async function shrinkFilm(m, p, from, to, tell, holder, mute) {
    const M = m.M, whole = from < .05 && to > m.dur - .05, sc = mute || m.audio === 'aac' || !m.audio || !m.hears ? null : await soundCodec(M, SOUND), sound = mute ? { discard: true } : sc ? { codec: sc, bitrate: SOUND, numberOfChannels: Math.min(2, m.channels || 2) } : {};
    const go = async copy => {
      const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
      const c = await M.Conversion.init({ input: m.input, output: out, tracks: 'primary', trim: whole ? undefined : { start: from, end: to }, tags: {}, showWarnings: false,   /* tags: {} leaves out where and with what phone it was filmed */
        copy: copy ? { mode: 'forced', shiftTolerance: Infinity } : { shiftTolerance: .1 }, video: copy ? {} : Object.assign({ codec: p.codec, width: p.w, height: p.h, fit: 'contain', bitrate: p.video, keyFrameInterval: 3, allowTransformationMetadata: false }, m.fps > 40 ? { frameRate: 30 } : {}), audio: copy && !mute ? {} : sound });
      if (!c.isValid || !c.utilizedTracks.some(t => t.type === 'video')) throw new Error('not possible'); holder.stop = () => c.cancel(); c.onProgress = tell; await c.execute();
      return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), silent: !mute && !!m.audio && !c.utilizedTracks.some(t => t.type === 'audio') };
    };
    if (p.as === 'keep') return go(true);
    try { return await go(false); } catch (e) { if (holder.off || m.codec !== 'avc' || m.rate * (to - from) / 8 > MAX) throw e; console.warn('Made smaller did not work, kept as it is', e.name); return go(true); }
  }
  /* reads a sound piece by piece: always 48,000 steps a second and two channels, whatever the file has. Begins again when loop is on, silence after the end */
  function tap(M, track, start, loop) {
    const sink = new M.AudioBufferSink(track), none = new Float32Array(0), join = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    let it = sink.buffers(start), L = none, R = none, rate = 0, pos = 0, end = false, got = false, begin = true;
    async function more() {
      const x = await it.next(); if (x.done) { if (!loop || !got) end = true; else { it = sink.buffers(start); got = false; begin = true; } return; }
      const b = x.value.buffer, n = b.numberOfChannels, gap = begin ? Math.round((x.value.timestamp - start) * b.sampleRate) : 0; let l = b.getChannelData(0), r = n > 1 ? b.getChannelData(1) : l; rate = rate || b.sampleRate; begin = false; got = true;
      if (n > 4) { const c = b.getChannelData(2); l = l.map((v, i) => v * .7 + c[i] * .5); r = r.map((v, i) => v * .7 + c[i] * .5); }
      if (gap < 0) { l = l.subarray(-gap); r = r.subarray(-gap); } else if (gap > 0 && !loop) { const z = new Float32Array(Math.min(gap, rate * LONG)); l = join(z, l); r = join(z, r); } L = join(L, l); R = join(R, r);
    }
    const read = async n => {
      const l = new Float32Array(n), r = new Float32Array(n); while (!rate && !end) await more(); if (!rate) return [l, r]; const step = rate / 48000; while (!end && L.length < pos + n * step + 3) await more();
      for (let i = 0; i < n; i++) {
        const p = pos + i * step, k = Math.floor(p), t = p - k; if (k >= L.length) break; const a = k ? k - 1 : 0, b = Math.min(k + 1, L.length - 1), c = Math.min(k + 2, L.length - 1), at = A => t ? ((((A[c] - A[a]) / 2 + (A[k] - A[b]) * 1.5) * t + A[a] - A[k] * 2.5 + A[b] * 2 - A[c] / 2) * t + (A[b] - A[a]) / 2) * t + A[k] : A[k];
        l[i] = at(L); r[i] = at(R);
      }
      const next = pos + n * step, cut = Math.min(L.length, Math.max(0, Math.floor(next) - 1)); L = L.slice(cut); R = R.slice(cut); pos = next - cut; return [l, r];
    };
    read.end = () => it.return().catch(() => { }); return read;
  }
  /* puts the music, and the video's own sound when wanted, into the new file */
  async function lay(as, len, music, own, loud, ins, outs, tell, holder) {
    const N = 48000, all = Math.round(len * N), fi = ins ? .3 * N : 0, fo = outs ? Math.min(2, len / 4) * N : 0, soft = x => { const a = Math.abs(x); return a <= .9 ? x : Math.sign(x) * (.9 + .1 * Math.tanh((a - .9) * 10)); };
    for (let at = 0; at < all && !holder.off; at += N) {
      const n = Math.min(N, all - at); if (at && n < 64) break; const A = await music(n), B = own && await own(n), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: N });
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const t = at + i; d[i] = soft(A[c][i] * loud * (t < fi ? t / fi : 1) * (all - t < fo ? (all - t) / fo : 1) + (B ? B[c][i] : 0)); } }
      await as.add(b); tell(Math.min(1, (at + n) / all));
    }
    as.close(); await music.end(); if (own) await own.end();
  }
  const NOMUSIC = 'This phone can’t put music in a video. Please try it with Chrome on another phone or a computer.';
  /* the finished video with music. The pictures are taken over as they are */
  async function dub(M, blob, song, from, loud, both, tell, holder) {
    const input = new M.Input({ source: new M.BlobSource(blob), formats: M.FORMATS }), v = await input.getPrimaryVideoTrack(), a = both ? await input.getPrimaryAudioTrack() : null, len = await v.computeDuration(), codec = await soundCodec(M, TUNE), cfg = await v.getDecoderConfig(); if (!codec) throw new ApiError({ msg: NOMUSIC });
    const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), vs = new M.EncodedVideoPacketSource(await v.getCodec()), as = new M.AudioBufferSource({ codec, bitrate: TUNE }); let one = true;
    out.addVideoTrack(vs, { rotation: await v.getRotation() }); out.addAudioTrack(as); holder.stop = () => out.cancel(); await out.start(); const own = a && await a.canDecode() ? tap(M, a, 0) : null;
    await Promise.all([(async () => { for await (const p of new M.EncodedPacketSink(v).packets()) { if (holder.off) return; await vs.add(p, one ? { decoderConfig: cfg } : undefined); one = false; } vs.close(); })(), lay(as, len, tap(M, song.track, song.first + from, true), own, loud, from > .05, true, tell, holder)]);
    if (holder.off) return null; await out.finalize(); return new Blob([out.target.buffer], { type: 'video/mp4' });
  }
  /* music alone becomes a video of one still picture, so it plays everywhere a video plays */
  async function still(m, from, to, pic, tell, holder) {
    const M = m.M, len = to - from, ac = await soundCodec(M, TUNE); let vc = null; for (const c of ['avc', 'vp9', 'vp8']) if (!vc && await M.canEncodeVideo(c, { width: pic.width, height: pic.height, bitrate: 1e6 }).catch(() => false)) vc = c; if (!vc || !ac) throw new ApiError({ msg: 'This phone can’t save music in the app. Please try it with Chrome on another phone or a computer.' });
    const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), vs = new M.CanvasSource(pic, { codec: vc, bitrate: 1e6, keyFrameInterval: 10 }), as = new M.AudioBufferSource({ codec: ac, bitrate: TUNE });
    out.addVideoTrack(vs); out.addAudioTrack(as); holder.stop = () => out.cancel(); await out.start();
    await Promise.all([(async () => { for (let t = 0; t < len - .05 && !holder.off; t++) await vs.add(t, Math.min(1, len - t)); vs.close(); })(), lay(as, len, tap(M, m.track, m.first + from), null, 1, from > .05, to < m.dur - .05, tell, holder)]);
    if (holder.off) return null; await out.finalize(); return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }) };
  }
  async function shot(m, t, side) {
    if (!m.reads) return null; const s = Math.min(1, side / Math.max(m.w, m.h)), sink = new m.M.CanvasSink(m.track, { width: Math.max(2, Math.round(m.w * s)), height: Math.max(2, Math.round(m.h * s)), fit: 'contain' }), r = await sink.getCanvas(Math.min(m.first + m.dur, Math.max(m.first, t))).catch(() => null); return r && r.canvas;
  }
  const copyOf = (c, side) => { const k = Math.min(1, (side || 1e9) / Math.max(c.width, c.height)), o = h('canvas', { width: Math.max(2, Math.round(c.width * k)), height: Math.max(2, Math.round(c.height * k)) }); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; }, jpeg = c => c.toDataURL('image/jpeg', .74).split(',')[1];

  /* ---------- the picture that goes with music ---------- */
  async function drawCover(title, ic) {
    try { await document.fonts.load('700 56px Messiri'); } catch (e) { } const c = h('canvas', { width: 960, height: 720 }), g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 960, 720); s.addColorStop(0, '#0f7059'); s.addColorStop(1, '#06382c'); g.fillStyle = s; g.fillRect(0, 0, 960, 720);
    g.strokeStyle = '#ffffff1c'; g.lineWidth = 3; for (let r = 190; r < 900; r += 74) { g.beginPath(); g.arc(480, 272, r, 0, 7); g.stroke(); } g.strokeStyle = '#e5ab3d'; g.lineWidth = 7; g.beginPath(); g.arc(480, 272, 132, 0, 7); g.stroke();
    g.save(); g.translate(384, 180); g.scale(7.6, 7.6); g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ICONS[ic || 'music'])); g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 56px Messiri, Mukta, sans-serif'; const L = ['']; for (const w of String(title || '').split(/\s+/)) { const t = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(t).width > 820 && L[L.length - 1]) L.push(w); else L[L.length - 1] = t; }
    if (L.length > 3) { L.length = 3; L[2] += '…'; } L.forEach((t, i) => g.fillText(t, 480, 510 + i * 66, 860)); return c;
  }
  async function photoCover(file) {
    let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new ApiError({ msg: 'This is not a photo this phone can open.' }); } const k = Math.min(1, 960 / Math.max(b.width, b.height)), even = x => Math.max(64, Math.round(x * k / 2) * 2), c = h('canvas', { width: even(b.width), height: even(b.height) }), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close && b.close(); return c;
  }

  /* ---------- cutting, sound, words ---------- */
  async function editor(file, id, tune, to, said, own1) { /* to: who sees it, when that is already chosen. said: a caption. own1: it was recorded just now */
    const isTune = /^audio\//.test(file.type) || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|amr)$/i.test(file.name), isFilm = /^video\//.test(file.type) || /\.(mp4|mov|webm|mkv|3gp|m4v)$/i.test(file.name); if (isTune !== isFilm) tune = isTune;
    if (!isTune && !isFilm) throw new ApiError({ msg: tune ? 'Please choose a music or sound file.' : 'Please choose a video.' }); if (!S.online && !CFG.demo && !own1) throw new ApiError({ code: 'offline', msg: 'Please connect to the internet to add this.' });
    const m = tune ? await hear(file) : await look(file); if (m.dur < 1) throw new ApiError({ msg: 'This is shorter than one second.' }); let a = 0, b = Math.min(m.dur, LONG), size = 'good', p = tune ? { as: 'tune', rate: TUNE + 6e4 } : await plan(m, size), making = null; if (!p) throw new ApiError({ msg: 'This phone can’t make this video smaller.' + tip });
    const url = URL.createObjectURL(file), sel = [id], thing = own1 ? 'this recording' : tune ? 'this music' : 'this video', film = h(tune ? 'audio' : 'video', { src: url, playsinline: '', preload: 'auto', 'aria-label': tune ? 'The chosen music' : 'The chosen video' }), big = h('button', { type: 'button', cls: 'go', 'aria-label': 'Play' }, icon('play')), box = h('div', { cls: 'vbox' + (tune ? ' tune' : '') }, film, big);
    const shots = h('div', { cls: 'shots' + (tune ? ' wave' : '') }), L = h('div', { cls: 'cut' }), R = h('div', { cls: 'cut' }), frame = h('div', { cls: 'sel' }), now = h('div', { cls: 'now' }), hnd = n => h('button', { type: 'button', cls: 'hnd', role: 'slider', 'aria-label': n, 'aria-valuemin': 0, 'aria-valuemax': Math.round(m.dur) }), H1 = hnd('Where it starts'), H2 = hnd('Where it ends'), bar = h('div', { cls: 'trim' }, shots, L, R, frame, now, H1, H2);
    const says = h('p', { cls: 'note', role: 'status' }), t = h('input', { maxlength: 120, dir: 'auto', value: (said || '').slice(0, 120), placeholder: own1 ? 'For example: How our parents met' : tune ? 'For example: Dadi’s favourite naat' : 'For example: Eid morning at home' }), c = h('textarea', { dir: 'auto', maxlength: 500, placeholder: 'Who, where, and what was happening', style: { minHeight: '80px' } }), y = h('input', { inputmode: 'numeric', maxlength: 4 }), v = whoButton({ v: to ? to.v : startOf('video', [id]), to: to && to.to, title: thing, audience: vis => ({ t: 'photos', kind: 'video', people: sel, vis }) });
    /* sound: its own, only music, both or none */
    let how = m.audio ? 'own' : 'none', song = null, at = 0, loud = .4; const tuneEl = tune ? null : h('audio', { preload: 'auto' }), musical = () => how === 'music' || how === 'both';
    const paint = () => {
      const x = q => q / m.dur * 100 + '%'; L.style.cssText = `left:0;width:${x(a)}`; R.style.cssText = `right:0;width:${100 - b / m.dur * 100}%`; frame.style.cssText = `left:${x(a)};right:${100 - b / m.dur * 100}%`; H1.style.left = x(a); H2.style.left = x(b); H1.setAttribute('aria-valuenow', Math.round(a)); H2.setAttribute('aria-valuenow', Math.round(b)); H1.setAttribute('aria-valuetext', clock(a)); H2.setAttribute('aria-valuetext', clock(b));
      const need = (p.rate + (musical() ? 4e4 : 0)) * (b - a) / 8 * 1.03; says.textContent = `${clock(a)} to ${clock(b)}. ${clock(b - a)} long, about ${mb(need)}` + (m.dur > LONG ? '. The limit is 3 minutes, so choose the best part with the two gold handles.' : '. Move the gold handles to cut it.') + (need > MAX ? ' That is more than 100 MB. Please choose a shorter part.' : ''); go.disabled = need > MAX * 1.02;
    };
    const seek = q => { film.pause(); if (film.readyState) film.currentTime = q; }, move = (el, q) => { const least = Math.min(1, m.dur); if (el === H1) { a = Math.max(0, Math.min(q, m.dur - least)); if (b - a < least) b = a + least; if (b - a > LONG) b = a + LONG; seek(a); } else { b = Math.min(m.dur, Math.max(q, least)); if (b - a < least) a = b - least; if (b - a > LONG) a = b - LONG; seek(b); } paint(); };
    [H1, H2].forEach(el => { let hold = false; el.addEventListener('pointerdown', e => { hold = true; el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus({ preventScroll: true }); }); el.addEventListener('pointermove', e => { if (!hold) return; const r = bar.getBoundingClientRect(); move(el, (e.clientX - r.left) / r.width * m.dur); }); const up = () => hold = false; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); move(el, (el === H1 ? a : b) + d); } }); });
    const along = () => { if (!musical() || !song) return; const r = Math.max(1, song.dur - at); tuneEl.currentTime = at + Math.max(0, film.currentTime - a) % r; tuneEl.volume = how === 'both' ? loud : 1; tuneEl.play().catch(() => { }); };
    const play = () => { if (film.paused) { if (film.currentTime < a - .05 || film.currentTime > b - .1) film.currentTime = a; film.muted = how === 'music' || how === 'none' && !tune; film.play().catch(() => { }); along(); } else film.pause(); }; box.addEventListener('click', play); if (tuneEl) tuneEl.addEventListener('ended', () => { if (!film.paused) along(); });
    film.addEventListener('play', () => { big.hidden = true; const tick = () => { if (film.paused || !film.isConnected) return; if (film.currentTime >= b) { film.pause(); film.currentTime = a; } now.style.left = film.currentTime / m.dur * 100 + '%'; requestAnimationFrame(tick); }; tick(); }); film.addEventListener('pause', () => { big.hidden = false; if (tuneEl) tuneEl.pause(); }); film.addEventListener('timeupdate', () => now.style.left = film.currentTime / m.dur * 100 + '%');
    if (!tune) film.addEventListener('error', async () => { const s = await shot(m, m.first + a, 900); if (s) { film.replaceWith(s); big.hidden = true; s.style.cssText = 'width:100%;max-height:46vh;object-fit:contain'; } });
    const pick = seg([['good', 'Good picture'], ['small', 'Smaller file']], size, async x => { size = x; const q = await plan(m, x); if (q) p = q; paint(); });
    /* the music for a video */
    const extra = h('div', { cls: 'sec', hidden: true }), slide = (label, max, step, val, on, say) => { const o = h('output', {}, say(val)), i = h('input', { type: 'range', min: 0, max, step, value: val, 'aria-label': label, oninput: () => { on(+i.value); o.textContent = say(+i.value); } }); return h('label', { cls: 'slide' }, h('span', {}, label), o, i); };
    const how1 = m.audio ? [['own', 'Own sound'], ['music', 'Only music'], ['both', 'Both'], ['none', 'No sound']] : [['none', 'No sound'], ['music', 'Music']], sounds = tune ? null : seg(how1, how, x => { film.pause(); if ((x === 'music' || x === 'both') && !song) { set(how); return getSong(x); } how = x; soundRow(); paint(); reveal(); }), set = x => { sounds.value = x; [...sounds.children].forEach((b, i) => b.setAttribute('aria-pressed', String(how1[i][0] === x))); };
    const getSong = x => choose('audio/*', async f => { const s = await hear(f); if (s.dur < 1) throw new ApiError({ msg: 'This is shorter than one second.' }); if (!await soundCodec(m.M, TUNE)) throw new ApiError({ msg: NOMUSIC }); if (!it.el.isConnected) return; song = s; song.file = f.name; if (tuneEl.src) URL.revokeObjectURL(tuneEl.src); tuneEl.src = URL.createObjectURL(f); at = 0; how = x || how; set(how); soundRow(); paint(); reveal(); });
    const reveal = () => { if (!extra.hidden) requestAnimationFrame(() => extra.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })); };
    function soundRow() {
      extra.hidden = !musical(); if (extra.hidden) return; const live = () => { if (!film.paused) along(); };
      extra.replaceChildren(h('div', { cls: 'item' }, h('span', { cls: 'pic1' }, icon('music')), h('span', { cls: 't' }, h('b', {}, song.name || song.file), h('small', {}, clock(song.dur) + ' long' + (song.dur - at < b - a - .5 ? '. It starts again when it ends' : ''))), btn('Change', () => getSong(), 'small')), song.dur > 4 ? slide('Music starts at', Math.floor(song.dur - 2), 1, at, x => { at = x; live(); }, clock) : '', how === 'both' ? slide('How loud the music is', 100, 5, loud * 100, x => { loud = x / 100; live(); }, x => x + '%') : '');
    }
    /* the picture for music */
    let cover = null, drawn = true; const showCover = async () => { if (drawn) cover = await drawCover(t.value.trim() || m.name || 'A voice from the family', own1 && 'mic'); const old = box.querySelector('canvas'); if (old) old.replaceWith(cover); else box.prepend(cover); };
    const covers = tune ? h('div', { cls: 'btns fill' }, btn('Choose a photo for it', () => choose('image/*', async f => { const q = await cropPhoto(f); if (!q) return; cover = await photoCover(q); drawn = false; plainB.hidden = false; await showCover(); }), 'small', 'camera'), btn('Drawn picture', () => { drawn = true; plainB.hidden = true; showCover(); }, 'small')) : null, plainB = covers && covers.lastChild; if (tune) { plainB.hidden = true; t.addEventListener('change', () => { if (drawn) showCover(); }); await showCover(); }
    const go = btn(own1 ? 'Add this recording' : tune ? 'Add this music' : 'Add this video', () => make(), 'main');
    async function make() {
      film.pause(); const holder = { off: false }, num = h('span', {}, '0%'), ring = h('div', { cls: 'ring' }, num), left = h('p', { cls: 'note', role: 'status' }, p.as === 'new' ? 'Making it smaller…' : 'Getting it ready…'), t0 = Date.now(), stop = await awake(); making = holder;
      const sh = sheet('One moment', [h('div', { cls: 'made' }, ring, left, h('p', {}, 'Please keep the app open until this is done.')), btn('Cancel', () => pop(sh), '')], { gone: () => { if (making === holder) { holder.off = true; making = null; stop(); try { const w = holder.stop && holder.stop(); if (w && w.catch) w.catch(() => { }); } catch (e) { } } } });
      const tell = k => { if (holder.off) return; const n = Math.min(99, Math.round(k * 100)); ring.style.setProperty('--p', n); num.textContent = n + '%'; const s = (Date.now() - t0) / 1000; if (k > .05 && s > 3) { const w = s / k - s; left.textContent = w > 75 ? `About ${Math.round(w / 60)} ${Math.round(w / 60) === 1 ? 'minute' : 'minutes'} left` : w > 8 ? `About ${Math.ceil(w / 10) * 10} seconds left` : 'Nearly done'; } };
      try {
        const with1 = !tune && musical() && song, part = with1 ? (p.as === 'keep' ? .3 : .88) : 1, pic = tune ? cover : await shot(m, m.first + a + Math.min(1, (b - a) / 4), 480), r = tune ? await still(m, a, b, cover, tell, holder) : await shrinkFilm(m, p, a, b, k => tell(k * part), holder, how === 'music' || how === 'none');
        if (holder.off) return; if (with1) { r.blob = await dub(m.M, r.blob, song, at, how === 'both' ? loud : 1, how === 'both', k => tell(part + k * (1 - part)), holder); if (holder.off) return; }
        if (r.blob.size > MAX) throw new ApiError({ msg: 'This video is still larger than 100 MB. Please choose a shorter part.' });
        const o = { id: uid(), at: Date.now(), kind: 'video', voice: !!tune, blob: r.blob, size: r.blob.size, mime: 'video/mp4', dur: Math.round((b - a) * 10) / 10, w: tune ? cover.width : p.w, h: tune ? cover.height : p.h, thumb: pic ? jpeg(copyOf(pic, 480)) : '', set: { title: t.value, caption: c.value, year: y.value, people: sel, vis: v.value.v, to: v.value.to, not: v.value.not } };
        await DB.qput(o); making = null; pop(sh); it.leave = null; pop(it); toast(r.silent ? 'Adding it now. This phone could not keep its sound.' : `Adding it now (${mb(o.size)}). You can keep using the app.`); runQueue();
      } catch (e) { if (holder.off) return; making = null; pop(sh); console.warn('Video', e && e.name, e && e.message); toast(e instanceof ApiError ? e.message : tune ? 'This music could not be saved. Please try an MP3 or M4A file.' : 'This video could not be made smaller.' + tip); } finally { if (!making) stop(); }
    }
    const it = screen(own1 ? 'Your voice message' : tune ? 'Add music' : 'Add a video', () => h('div', { cls: 'wrap' }, box, covers, bar, says, p.as === 'new' ? pick : null, sounds && h('div', { cls: 'field' + (m.audio ? ' two2' : '') }, h('span', {}, 'Sound'), sounds), extra, field('Caption', t), field('Who can see it', v), moreBox('Year, other people in it, a few words', field('Year', y), h('div', { cls: 'field' }, h('span', {}, 'People in it'), peopleTags(sel)), field('About', c)), h('div', { cls: 'foot' }, go)), { gone: () => { film.pause(); if (tuneEl) { tuneEl.pause(); if (tuneEl.src) URL.revokeObjectURL(tuneEl.src); } setTimeout(() => URL.revokeObjectURL(url), 500); } });
    it.leave = leaveCheck(() => !!own1 || !!(t.value.trim() || c.value.trim()), () => it, own1 ? 'This recording is not added yet. It will be lost.' : ''); paint();
    /* small pictures along the bar, or how loud the music is */
    if (tune) (async () => { const n = 56, sink = new m.M.AudioBufferSink(m.track), q = []; for (let i = 0; i < n; i++) { if (!it.el.isConnected) return; const r = await sink.getBuffer(m.first + m.dur * (i + .5) / n); let s = 0; if (r) { const d = r.buffer.getChannelData(0); for (let j = 0; j < d.length; j += 8) s = Math.max(s, Math.abs(d[j])); } q.push(s); shots.append(h('i', { style: { height: Math.max(6, Math.sqrt(s) * 92) + '%' } })); } })().catch(() => { });
    else if (m.reads) (async () => { const n = 8, k = 112 / m.h, sink = new m.M.CanvasSink(m.track, { width: Math.max(2, Math.round(m.w * k)), height: 112, fit: 'cover' }); for await (const r of sink.canvasesAtTimestamps(Array.from({ length: n }, (_, i) => m.first + m.dur * (i + .5) / n))) { if (!it.el.isConnected) break; if (r) shots.append(copyOf(r.canvas)); } })().catch(() => { });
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
  return { add, voice, kinds, send, player, view, edit: editor, forget: () => films.clear() };
})();
