/* The last file to load. An older version of the app refreshed its saved files one by one, so an update that was cut off halfway could
   leave old and new files together. Then all saved copies are thrown away and the page starts again, once, and only when there is internet. */
addEventListener('DOMContentLoaded', async () => {
  let same = false; try { same = [looks, tile, Tree.focusOn, Views.show, Keep.card, Ways.mount, Today.top, Video.voice, Tour.start, Papers.open, Lock.begin, Print.open, sharedCard, shareSheet].every(x => typeof x === 'function') && TABS.some(t => t[1] === 'People') && !!getComputedStyle(document.documentElement).getPropertyValue('--plain'); } catch (e) { }
  try {
    if (same || sessionStorage.getItem('mended')) return; sessionStorage.setItem('mended', '1'); if (!(await fetch('sw.js', { cache: 'no-store' })).ok) return;
    for (const k of await caches.keys()) await caches.delete(k);
    /* the browser keeps its own copies too: ask for each file anew, then start again */
    await Promise.all([...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(x => fetch(x.src || x.href, { cache: 'reload' }))); location.reload();
  } catch (e) { }
});
