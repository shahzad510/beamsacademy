/* Sharing an award: the picture, and the row of social icons.
   A website cannot post to WhatsApp, Facebook, X or Instagram by itself. On a phone the picture goes to the
   phone's own share list. On a computer it is saved, and the site is opened to add it there.
   These are children: only the first name is on the picture, and nothing leaves the phone before a press.
   The four logos are from Simple Icons (CC0). */
window.makeShare = ({ $, esc, toast, dlg, longDay, pic }) => {
const NET = {
  whatsapp: ['WhatsApp', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z'],
  facebook: ['Facebook', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'],
  x: ['X', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'],
  instagram: ['Instagram', 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'] };
let LOGO = null; { const im = new Image(); im.onload = () => LOGO = im; im.src = 'logo.svg'; }
const SAY = 'مَا شَاءَ اللّٰهُ', SERIF = 'Amiri, Georgia, serif', SANS = 'Instrument Sans, sans-serif';
/* ask for the fonts early, because the picture is drawn in the same moment as the press */
let asked = false;
/* the medallions are drawn from their SVG, which takes a moment to load, so they are loaded before the press */
const ART = new Map(), plain = svg => svg.replace(/em\d+/g, 'em');
const load = svg => { const k = plain(svg); if (!k || ART.has(k)) return ART.get(k); const im = new Image(), p = new Promise(ok => { im.onload = () => { ART.set(k, im); ok(); }; im.onerror = () => { ART.delete(k); ok(); }; }); ART.set(k, p); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(k.replace('<svg ', '<svg width="570" height="570" ')); return p; };
const ready = (arts = []) => { arts.forEach(a => a && load(a)); if (!asked && document.fonts) { asked = true; for (const [f, t] of [['700 60px Amiri', SAY + 'Aa'], ['400 40px Instrument Sans', 'Aa'], ['600 40px Instrument Sans', 'Aa'], ['700 40px Instrument Sans', 'Aa']]) document.fonts.load(f, t).catch(() => {}); } };

/* an award { title, name, date, big, small, icon } as a 4 by 5 picture, the tallest that Instagram shows whole */
function picture({ title, name, date, big, small, icon, tone, art, ink, ur }){
  const [light, mid, dark] = ink || pic.tone(tone);
  const W = 1080, H = 1350, cx = W / 2, cy = 520, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const bg = g.createRadialGradient(cx, cy, 80, cx, cy, 980); bg.addColorStop(0, light); bg.addColorStop(.5, mid); bg.addColorStop(1, dark); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const beam = g.createRadialGradient(cx, cy, 250, cx, cy, 900); beam.addColorStop(0, 'rgba(243,199,102,.34)'); beam.addColorStop(1, 'rgba(243,199,102,0)');
  const rays = (n, r1, r2, w1, w2, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI * 2 / n); g.beginPath(); g.moveTo(-w1, -r1); g.lineTo(-w2, -r2); g.lineTo(w2, -r2); g.lineTo(w1, -r1); g.closePath(); g.fill(); g.restore(); } };
  rays(30, 250, 1000, 14, 56, beam);
  const gold = g.createLinearGradient(cx - 240, cy - 240, cx + 240, cy + 240); gold.addColorStop(0, '#fbe6a8'); gold.addColorStop(.5, '#e9b445'); gold.addColorStop(1, '#f7d98c');
  const disc = (r, c) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = c; g.fill(); };
  const got = art && ART.get(plain(art)), im = got instanceof Image ? got : null;
  if (im) { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 22; g.drawImage(im, cx - 285, cy - 285, 570, 570); g.restore(); }
  else { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 22; disc(246, gold); g.restore();
  disc(234, mid); rays(30, 158, 224, 13, 3, gold); disc(152, gold); disc(144, light); }
  g.textAlign = 'center'; g.fillStyle = '#fff';
  if (im) { /* drawn above */ }
  else if (big) { g.font = '700 38px ' + SANS; g.fillStyle = '#f3c766'; g.fillText(small, cx, cy - 58); g.fillStyle = '#fff'; g.font = `700 ${String(big).length > 2 ? 112 : 142}px ${SANS}`; g.fillText(big, cx, cy + 72); }
  else { g.save(); g.translate(cx - 90, cy - 90); g.scale(7.5, 7.5); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(pic.path(icon || 'star'))); g.restore(); }
  g.fillStyle = '#f3c766'; g.font = '700 92px ' + SERIF; g.direction = 'rtl'; g.fillText(SAY, cx, 190); g.direction = 'ltr';
  // text that gets smaller until it fits, on one or two lines
  const fit = (t, size, min, font, max, y, gap) => { let ls; for (;; size -= 4) { g.font = font(size); ls = ['']; for (const w of String(t).split(' ')) { const l = (ls.at(-1) + ' ' + w).trim(); if (g.measureText(l).width > max && ls.at(-1)) ls.push(w); else ls[ls.length - 1] = l; } if (size <= min || (ls.length < 3 && ls.every(l => g.measureText(l).width <= max))) break; }
    ls.slice(0, 2).forEach((l, i) => g.fillText(l, cx, y + i * size * gap, max)); return y + Math.min(ls.length, 2) * size * gap; };
  g.fillStyle = '#fff'; const y = fit(name, 128, 60, s => `700 ${s}px ${SERIF}`, 900, 928, 1);
  g.fillStyle = 'rgba(255,255,255,.92)'; fit(title, 50, 34, s => `400 ${s}px ${SANS}`, 860, y - 42, 1.25);
  if (ur) { g.fillStyle = '#f3c766'; g.font = '700 54px ' + SERIF; g.direction = 'rtl'; g.fillText(ur, cx, y + 38); g.direction = 'ltr'; }
  g.fillStyle = 'rgba(243,199,102,.5)'; g.fillRect(cx - 60, 1150, 120, 3);
  if (date) { g.font = '400 32px ' + SANS; g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText(longDay(date), cx, 1204); }
  g.font = '700 46px ' + SERIF; const t = 'Alzua-lil-ilm', tw = g.measureText(t).width, x0 = cx - (tw + 84) / 2; if (LOGO) g.drawImage(LOGO, x0, 1236, 70, 70);
  g.textAlign = 'left'; g.fillStyle = '#f3c766'; g.fillText(t, x0 + 84, 1288);
  return cv;
}
const caption = a => `Ma sha Allah! ${a.name}: ${a.title}. Alzua-lil-ilm Quran and hifz academy${a.link ? ' ' + a.link : ''}`;
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NET[k][1]}"/></svg>`;
/* attr says which award the row belongs to */
const row = (attr = '') => `<div class="soc" role="group" aria-label="Share">${Object.keys(NET).map(k => `<button type="button" class="so-${k}" data-net="${k}" ${attr} aria-label="Share on ${NET[k][0]}" title="${NET[k][0]}">${icon(k)}</button>`).join('')}</div>`;
const save = url => { const l = document.createElement('a'); l.href = url; l.download = 'alzua-award.png'; document.body.append(l); l.click(); l.remove(); };
async function send(net, a){
  if (a.art) await load(a.art);
  const url = picture(a).toDataURL('image/png'), raw = atob(url.split(',')[1]), file = new File([Uint8Array.from(raw, c => c.charCodeAt(0))], 'alzua-award.png', { type: 'image/png' }), text = caption(a), name = NET[net][0];
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    toast(`Choose ${name} in the list`);
    try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const to = { whatsapp: 'https://wa.me/?text=' + encodeURIComponent(text), x: 'https://x.com/intent/post?text=' + encodeURIComponent(text), facebook: 'https://www.facebook.com/', instagram: 'https://www.instagram.com/' }[net];
  const l = document.createElement('a'); l.href = to; l.target = '_blank'; l.rel = 'noopener'; l.click(); save(url); toast(`Picture saved. Add it to your ${name} ${net === 'whatsapp' ? 'message' : 'post'}.`);
}
async function dialog(a){
  if (a.art) await load(a.art);
  const url = picture(a).toDataURL('image/png');
  dlg.innerHTML = `<form method="dialog" class="sharebox"><h3>Share this award</h3><img src="${url}" alt="Award picture: ${esc(a.name)}, ${esc(a.title)}" class="cardimg">
   ${row()}<p class="muted full" style="margin:0;text-align:center">Only the first name is shown.</p>
   <div class="nets full"><button type="button" id="shDl">Save picture</button>${a.link ? '<button type="button" id="shCopy">Copy link</button>' : ''}</div>
   <div class="acts"><button class="pri">Close</button></div></form>`;
  dlg.querySelector('.soc').onclick = e => { const b = e.target.closest('[data-net]'); if (b) send(b.dataset.net, a); };
  $('#shDl').onclick = () => save(url);
  if ($('#shCopy')) $('#shCopy').onclick = async () => { try { await navigator.clipboard.writeText(a.link); toast('Link copied'); } catch (e) { toast(a.link); } };
  dlg.showModal(); dlg.scrollTop = 0;
}
return { row, send, dialog, ready, icon };
};
