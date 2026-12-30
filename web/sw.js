/* Keeps the pages of the app on the device, so it opens without internet. With internet the newest version is always used:
   the kept one is a whole set, made in one go, so files of two versions are never mixed. The students' data is not here (see offline.js). */
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'], MORE = ['quran/meta.json', 'quran/ayahs.json', 'quran/indopak.woff2', 'manifest.webmanifest', 'icon-192.png'];
const late = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));
const name = async () => { const r = await (await caches.open('zia-now')).match('now'); return r ? r.text() : ''; };
const kept = async (req, opt) => { const n = await name(); return n ? (await caches.open(n)).match(req, opt) : undefined; };
let busy = null;
const keep = () => busy ||= (async () => {
  const old = await name(); if (old && Date.now() - old.split('-')[2] < 6e5) return true;
  const n = 'zia-pages-' + Date.now(), box = await caches.open(n);
  const add = async (u, as = u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); await box.put(as, r.clone()); return r; };
  try {
    const html = await (await add('./')).text(), files = [...new Set([...[...html.matchAll(/(?:src|href)="([^":#]+\.\w+)"/g)].map(m => m[1]).filter(f => f[0] !== '/'), ...MORE])];
    await Promise.all(files.map(f => add(f)));
    const css = html.match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/)?.[1].replace(/&amp;/g, '&'); // the look of the letters; the app works without them too
    if (css) try { const t = await (await add(css)).text(); await Promise.all([...new Set([...t.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))].map(f => add(f))); } catch (e) { /* next time */ }
    await (await caches.open('zia-now')).put('now', new Response(n));
    for (const k of await caches.keys()) if (k.startsWith('zia-pages-') && k !== n) await caches.delete(k);
    return true;
  } catch (e) { await caches.delete(n); return !!old; }
})().finally(() => { busy = null; });
addEventListener('install', e => e.waitUntil(keep().then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('message', e => { if (e.data === 'keep') e.waitUntil(keep().then(ok => e.ports[0]?.postMessage(ok))); });

const old = new Set(); // pages that were opened from the kept set take all their files from it
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (FONTS.includes(u.hostname)) { e.respondWith(kept(r.url).then(x => x || fetch(r))); return; }
  if (u.origin !== location.origin || /\/(sw\.js|quran\/(para|tarjama)-)/.test(u.pathname)) return; // the Quran pages are kept and checked by mushaf.js
  if (r.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(u.pathname)) return;
    e.respondWith((async () => { const real = fetch(r); real.catch(() => {});
      try { const x = await Promise.race([real, late(4000)]); if (x.status < 500) return x; } catch (err) { /* no internet */ }
      const x = await kept('./'); if (x && e.resultingClientId) old.add(e.resultingClientId); return x || real; })());
    return;
  }
  e.respondWith((async () => {
    if (old.has(e.clientId)) { const x = await kept(r, { ignoreSearch: true }); if (x) return x; }
    const real = fetch(r); real.catch(() => {});
    try { const x = await Promise.race([real, late(5000)]); if (x.status < 500) return x; } catch (err) { /* no internet */ }
    return await kept(r, { ignoreSearch: true }) || real; })());
});
