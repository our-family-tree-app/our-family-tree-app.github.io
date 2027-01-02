/* The first time: a few words on what this app means to the family, then a short walk through it on the real screens. */
const Tour = (() => {
  const seen = v => own('tour', v), name = () => { const p = P(me().personId); return p ? p.nick || p.name : ''; };

  /* ---------- what it means ---------- */
  const art = {
    home: () => mark(), 
    roots: () => pic('<path d="M100 118c0-34 0-46 0-60M100 84c-14-4-26-2-36-16M100 74c12-6 24-6 34-20" stroke="#e5ab3d" stroke-width="7"/><path d="M100 118c-10 10-26 10-38 20M100 118c10 10 26 10 38 20M100 118v26" stroke="#c98f22" stroke-width="5"/><g stroke="#06382c" stroke-width="3"><circle cx="100" cy="42" r="19" fill="#fff"/><circle cx="60" cy="58" r="15" fill="#e47a6b"/><circle cx="138" cy="46" r="15" fill="#7fd0b4"/><circle cx="74" cy="24" r="12" fill="#9db4f0"/><circle cx="126" cy="18" r="10" fill="#e5ab3d"/></g>'),
    lock: () => pic('<path d="M100 14l58 20v42c0 36-26 58-58 68-32-10-58-32-58-68V34z" fill="#fff" stroke="#e5ab3d" stroke-width="7"/><path d="M78 74h44v36H78zM86 74V62a14 14 0 0 1 28 0v12" fill="#0f7059" stroke="#0f7059" stroke-width="6" stroke-linejoin="round"/><path d="M86 74V62a14 14 0 0 1 28 0v12" fill="none" stroke="#0f7059" stroke-width="6"/><circle cx="100" cy="90" r="5" fill="#e5ab3d"/>'),
    hands: () => pic('<g stroke="#06382c" stroke-width="3"><rect x="26" y="52" width="58" height="66" rx="8" fill="#fff" transform="rotate(-9 55 85)"/><rect x="72" y="34" width="58" height="66" rx="8" fill="#e5ab3d"/><rect x="118" y="54" width="58" height="66" rx="8" fill="#7fd0b4" transform="rotate(9 147 87)"/></g><g fill="#06382c" transform="rotate(-9 55 85)"><circle cx="55" cy="76" r="10"/><path d="M39 106c0-22 32-22 32 0z"/></g><path d="M90 54l24 13-24 13z" fill="#06382c"/><path d="M130 78h36M130 90h36M130 102h22" stroke="#06382c" stroke-width="4" transform="rotate(9 147 87)"/>')
  };
  function pic(d) { const s = svg('svg', { class: 'art', viewBox: '0 0 200 150', fill: 'none', 'stroke-linecap': 'round', 'aria-hidden': 'true' }); s.innerHTML = d; return s; }
  function pages() {
    const n = people().length, nm = name(), a = S.data.settings.appName, m = S.ix.main, old = m ? [m.a, m.b].map(P).filter(Boolean).map(p => p.name) : [], g = new Set(Object.values(S.ix.num || {}).map(x => String(x).split('.').length)).size + (old.length ? 1 : 0);
    return [
      ['home', 'Welcome' + (nm ? ', ' + nm : ''), `This is ${/^(the|our|my)\b/i.test(a) ? a : a === 'Family Tree' ? 'our family tree' : 'the ' + a + ' app'}: one home for our whole family.`, n > 3 && old.length ? `It begins with ${old.join(' and ')}. ${n} of us${g > 1 ? `, in ${g} generations,` : ''} are already here.` : 'Who we are, how we belong together, and what we want to remember.'],
      ['roots', 'Why we have it', 'So that our children know their people. So that no name, face or story of our elders is lost.', 'And so that we stay close, wherever each of us lives.'],
      ['lock', 'It is only for us', 'Nobody can look inside without an invitation from the family and a PIN of their own. There are no ads, and nothing is sold.', 'You choose who sees each thing about you.'],
      ['hands', 'Everyone adds a little', 'Your photo, your birth date, one old story. A small thing from each of us makes it complete.', 'Every day there is also something to smile about on the first page.']
    ];
  }
  function welcome(after) {
    const then = typeof after === 'function' ? after : () => { }; if (S.as || !S.data) return then(); const L = pages(); let i = 0; const stage = h('div', { cls: 'wstage', 'aria-live': 'polite' }), dots = h('div', { cls: 'wdots', 'aria-hidden': 'true' }, L.map(() => h('i'))), go = btn('Next', () => step(1), 'main'), skip = btn('Skip', () => { seen('1'); pop(it); then(); }, 'plain');
    const el = h('section', { cls: 'screen welcome', role: 'dialog', 'aria-label': 'Welcome' }, stage, h('footer', {}, dots, h('div', { cls: 'btns fill' }, skip, go)));
    function step(d) { if (i + d < 0) return; if (i + d >= L.length) { pop(it); return start(then); } i += d; draw(d); }
    function draw(d) { const x = L[i]; stage.replaceChildren(h('div', { cls: 'wpage', style: { '--dx': d < 0 ? '-40px' : '40px' } }, art[x[0]](), h('h1', { dir: 'auto' }, x[1]), h('p', {}, x[2]), h('p', { cls: 'soft' }, x[3]))); [...dots.children].forEach((o, n) => o.classList.toggle('on', n === i)); go.textContent = i === L.length - 1 ? 'Show me' : 'Next'; }
    let x0 = null; stage.addEventListener('pointerdown', e => x0 = e.clientX); stage.addEventListener('pointerup', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); });
    draw(1); const it = pushEl(el, {}); go.focus({ preventScroll: true });
  }

  /* ---------- the walk ---------- */
  const q = s => document.querySelector(s), tab = t => q(`nav.tabs [data-tab=${t}]`), line = t => [...document.querySelectorAll('main .tile b')].filter(b => b.textContent === t).map(b => b.closest('.tile'))[0];
  function steps() {
    const mine = me().personId, big = S.ix.main && S.ix.main.kids.length, look = () => mine && q(`.view button.n[data-id="${mine}"]`) || q('.view .node.row button.n') || q('.view button.n') || q('.view');
    return [
      { tab: 'home', at: () => q('.hello'), t: 'Home', s: 'The app opens here: the faces closest to you, the next birthdays, something to remember, and large buttons for everything else.' },
      mine && { tab: 'home', at: () => q('.quick'), t: 'Add something quickly', s: 'A photo, a short video, your voice or an old story. It goes on your page.' },
      { tab: 'tree', at: () => tab('tree'), t: 'The tree', s: 'Everyone in one picture. The numbers show the order: 3 is the third brother or sister, and 3.2 is that person’s second child.' },
      big && { tab: 'tree', at: () => { const n = look(); return n && (n.querySelector('.face') || n); }, t: 'Tap a person', s: 'The tree turns to their side and tells you what everyone is to them. Tap again to open their page.' },
      big && { tab: 'tree', at: () => q('.view [data-chip]'), t: 'Open a branch', s: 'The small number under a name shows how many children there are. Tap it to see them.' },
      big && { tab: 'tree', at: () => q('.view .tools:not(.left)'), t: 'Move around', s: 'Drag to move, pinch to come nearer. These buttons bring everyone back into view.' },
      big && { tab: 'tree', at: () => q('.waybtn'), t: 'Nine ways to look', s: 'Generations in rows, one person at a time, places, ages, a list and more. Tap here to change, and the app remembers it.' },
      { tab: 'list', at: () => tab('list'), t: 'Find anyone', s: 'Everybody is here as pictures, family by family. Or type a name, a town or a number.' },
      { tab: 'more', at: () => q('main .item'), t: mine ? 'Your own page' : 'More', s: mine ? isRel() ? 'Add your photo and birth date here. On your page, tap Add to add your children and the rest of your own family.' : 'Add your photo, birth date and town here. Everyone will be glad to see your face.' : 'Your settings are here.' },
      { tab: 'more', at: () => line('Who can see what'), t: 'You decide who sees what', s: 'For each thing about you: the whole family, only close family, or nobody else.' },
      { tab: 'more', at: () => line('Family documents'), t: 'Important papers', s: 'Aadhaar, PAN, policies and certificates. They open with your PIN or fingerprint, and you choose who else may open each one.' },
      { tab: 'more', at: () => tab('home'), t: 'Going back', s: (device() === 'iPhone' ? 'Swipe from the left edge of the screen to close one page at a time.' : 'The back button closes one page at a time and brings you to Home. From Home it closes the app.') + ' You can take this tour again under More.' }
    ].filter(Boolean);
  }
  function start(after) {
    const then = typeof after === 'function' ? after : () => { }; if (S.as || !S.data) return then(); popAll(); const L = steps(), all = L.length, from = S.tab; L.forEach((x, k) => x.n = k + 1); let i = -1, timer;
    const hole = h('div', { cls: 'hole' }), num = h('small', {}), t = h('h2', {}), s = h('p', {}), next = btn('Next', () => step(1), 'main small'), back = btn('Back', () => step(-1), 'small'), box = h('div', { cls: 'tbox', role: 'document' }, h('div', { cls: 'thead' }, num, h('button', { type: 'button', cls: 'link', onclick: () => pop(it) }, 'Skip the tour')), h('div', { 'aria-live': 'polite' }, t, s), h('div', { cls: 'btns fill' }, back, next));
    const el = h('div', { cls: 'tour', role: 'dialog', 'aria-label': 'Tour of the app' }, hole, box);
    const place = () => {
      const x = L[i]; if (!x || !el.isConnected) return; const a = x.at(), H = innerHeight, r = a && a.getBoundingClientRect(), ok = r && r.width && r.bottom > 0 && r.top < H; hole.hidden = !ok; const b = box.getBoundingClientRect().height;
      el.classList.toggle('blank', !ok); if (!ok) { box.style.top = (H - b) / 2 + 'px'; return; } const g = 7, top = Math.max(2, r.top - g), bot = Math.min(H - 2, r.bottom + g), left = Math.max(2, r.left - g), right = Math.min(innerWidth - 2, r.right + g);
      hole.style.cssText = `left:${left}px;top:${top}px;width:${right - left}px;height:${bot - top}px;border-radius:${Math.min(20, (bot - top) / 2)}px`; const under = bot + 12, over = top - 12 - b; box.style.top = (under + b < H - 8 ? under : over > 8 ? over : Math.max(8, H - b - 12)) + 'px';
    };
    function step(d) {
      let n = i + d; if (n < 0) return; if (n >= L.length) { pop(it); return finish(); } if (S.tab !== L[n].tab) setTab(L[n].tab, true); while (L[n] && !L[n].at()) { L.splice(n, 1); if (d < 0) n--; } if (n < 0) n = 0; if (n >= L.length) { pop(it); return finish(); } i = n; const x = L[i]; if (S.tab !== x.tab) setTab(x.tab, true); const sc = q('main .scroll'); if (sc) sc.scrollTop = 0;
      const a = x.at(); if (a && x.tab !== 'tree') a.scrollIntoView({ block: 'nearest' }); num.textContent = `${x.n} of ${all}`; t.textContent = x.t; s.textContent = x.s; back.disabled = i === 0; next.textContent = i === L.length - 1 ? 'Finish' : 'Next'; place(); requestAnimationFrame(place); next.focus({ preventScroll: true });
    }
    el.addEventListener('click', e => { if (!box.contains(e.target)) step(1); });
    const it = pushEl(el, { gone: () => { clearInterval(timer); removeEventListener('resize', place); seen('1'); if (S.data && S.tab !== from && !it.done) setTab(from === 'tree' ? 'tree' : firstTab()); if (!it.done) then(); } });
    timer = setInterval(place, 250); addEventListener('resize', place); step(1);
    function finish() { it.done = true; if (S.tab !== firstTab()) setTab(firstTab()); const p = P(me().personId); sheet('That is all', z => (z.gone = then, [h('p', {}, p && !p.photo ? 'Shall we begin with your photo? Your family will know your face at once.' : 'Look around as you like.'), h('div', { cls: 'btns fill' }, btn('Look around', () => pop(z)), p && !p.photo && btn('Add my photo', () => { pop(z); addPhotos(p.id, true); }, 'main', 'camera'))])); }
  }
  /* what this version changed: shown once, only to people who already know the app */
  const NEWS = '22';
  function news() {
    if (own('news') === NEWS) return null; const c = h('article', { cls: 'notice' }, h('b', {}, 'New in the app'), [['tree', 'Nine ways to see the family. Tap the button at the top of the tree.'], ['lock', 'Documents are easier: take a photo of the card, open them with your fingerprint.'], ['phone', 'Phone book, birthdays and an emergency page are on Home.'], ['quiz', 'Small questions instead of long forms. Skip whatever you like.']].map(x => h('div', { cls: 'seen' }, h('span', { cls: 'pic1' }, icon(x[0])), h('span', { cls: 't' }, x[1]))), btn('OK', () => { own('news', NEWS); leave(c); }, 'main small')); return c;
  }
  /* people who already use the app are asked once, on Home, instead of being stopped */
  function card() {
    if (S.as) return null; if (CFG.demo && own('tour') || seen()) return news(); own('news', NEWS); const c = h('article', { cls: 'notice' }, h('b', {}, 'Take a short tour'), h('p', { cls: 'note' }, 'What this app means to our family, and what it can do. It takes one minute.'), h('div', { cls: 'btns fill' }, btn('Not now', () => { seen('1'); leave(c); }, 'small'), btn('Show me', welcome, 'main small'))); return c;
  }
  return { welcome, start, card, seen };
})();
