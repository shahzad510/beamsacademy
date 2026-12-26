/* 16-line Quran: reading, marking mistakes, and practice at home.
   app.js calls window.makeMushaf(...) and gives it what it needs.
   The Quran files in web/quran/ are made by tools/build_quran.py. */
window.makeMushaf = ({ sb, $, esc, toast, today, stu, dlg, userId, backTo, afterSave, rerender, canMark }) => {
const KIND = { mistake: 'Mistake', atkan: 'Stop (atkan)', tajweed: 'Tajweed' };
const SES = { sabaq: 'Sabaq', sabqi: 'Sabqi', manzil: 'Manzil' };
const CLEAN = 3; // a marked word clears after this many clean recitations
const SURAH = 'Al-Fatihah,Al-Baqarah,Aal-Imran,An-Nisa,Al-Maidah,Al-Anam,Al-Araf,Al-Anfal,At-Tawbah,Yunus,Hud,Yusuf,Ar-Rad,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Muminun,An-Nur,Al-Furqan,Ash-Shuara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqiah,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahanah,As-Saff,Al-Jumuah,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Maarij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Naziat,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-Ala,Al-Ghashiyah,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qariah,At-Takathur,Al-Asr,Al-Humazah,Al-Fil,Quraysh,Al-Maun,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas'.split(',');
// Headings in the Quran's own script and spelling. Shown with the Quran font.
const SURAH_Q = 'الْفَاتِحَةِ|الْبَقَرَةِ|اٰلِ عِمْرٰنَ|النِّسَآءِ|الْمَآىِٕدَةِ|الْاَنْعَامِ|الْاَعْرَافِ|الْاَنْفَالِ|التَّوْبَةِ|یُوْنُسَ|هُوْدٍ|یُوْسُفَ|الرَّعْدِ|اِبْرٰهِیْمَ|الْحِجْرِ|النَّحْلِ|بَنِیْۤ اِسْرَآءِیْلَ|الْكَهْفِ|مَرْیَمَ|طٰهٰ|الْاَنْۢبِیَآءِ|الْحَجِّ|الْمُؤْمِنُوْنَ|النُّوْرِ|الْفُرْقَانِ|الشُّعَرَآءِ|النَّمْلِ|الْقَصَصِ|الْعَنْكَبُوْتِ|الرُّوْمِ|لُقْمٰنَ|السَّجْدَةِ|الْاَحْزَابِ|سَبَاٍ|فَاطِرٍ|یٰسٓ|الصّٰٓفّٰتِ|صٓ|الزُّمَرِ|الْمُؤْمِنِ|حٰمٓ السَّجْدَةِ|الشُّوْرٰی|الزُّخْرُفِ|الدُّخَانِ|الْجَاثِیَةِ|الْاَحْقَافِ|مُحَمَّدٍ|الْفَتْحِ|الْحُجُرٰتِ|قٓ|الذّٰرِیٰتِ|الطُّوْرِ|النَّجْمِ|الْقَمَرِ|الرَّحْمٰنِ|الْوَاقِعَةِ|الْحَدِیْدِ|الْمُجَادَلَةِ|الْحَشْرِ|الْمُمْتَحِنَةِ|الصَّفِّ|الْجُمُعَةِ|الْمُنٰفِقُوْنَ|التَّغَابُنِ|الطَّلَاقِ|التَّحْرِیْمِ|الْمُلْكِ|الْقَلَمِ|الْحَآقَّةِ|الْمَعَارِجِ|نُوْحٍ|الْجِنِّ|الْمُزَّمِّلِ|الْمُدَّثِّرِ|الْقِیٰمَةِ|الدَّهْرِ|الْمُرْسَلٰتِ|النَّبَاِ|النّٰزِعٰتِ|عَبَسَ|التَّكْوِیْرِ|الْاِنْفِطَارِ|الْمُطَفِّفِیْنَ|الْاِنْشِقَاقِ|الْبُرُوْجِ|الطَّارِقِ|الْاَعْلٰی|الْغَاشِیَةِ|الْفَجْرِ|الْبَلَدِ|الشَّمْسِ|الَّیْلِ|الضُّحٰی|اَلَمْ نَشْرَحْ|التِّیْنِ|الْعَلَقِ|الْقَدْرِ|الْبَیِّنَةِ|الزِّلْزَالِ|الْعٰدِیٰتِ|الْقَارِعَةِ|التَّكَاثُرِ|الْعَصْرِ|الْهُمَزَةِ|الْفِیْلِ|قُرَیْشٍ|الْمَاعُوْنِ|الْكَوْثَرِ|الْكٰفِرُوْنَ|النَّصْرِ|اللَّهَبِ|الْاِخْلَاصِ|الْفَلَقِ|النَّاسِ'.split('|');
const PARA_Q = 'الٓمّٓ|سَیَقُوْلُ|تِلْكَ الرُّسُلُ|لَنْ تَنَالُوا|وَالْمُحْصَنٰتُ|لَا یُحِبُّ اللّٰهُ|وَاِذَا سَمِعُوْا|وَلَوْ اَنَّنَا|قَالَ الْمَلَاُ|وَاعْلَمُوْۤا|یَعْتَذِرُوْنَ|وَمَا مِنْ دَآبَّةٍ|وَمَاۤ اُبَرِّئُ|رُبَمَا|سُبْحٰنَ الَّذِیْۤ|قَالَ اَلَمْ|اِقْتَرَبَ لِلنَّاسِ|قَدْ اَفْلَحَ|وَقَالَ الَّذِیْنَ|اَمَّنْ خَلَقَ|اُتْلُ مَاۤ اُوْحِیَ|وَمَنْ یَّقْنُتْ|وَمَا لِیَ|فَمَنْ اَظْلَمُ|اِلَیْهِ یُرَدُّ|حٰمٓ|قَالَ فَمَا خَطْبُكُمْ|قَدْ سَمِعَ اللّٰهُ|تَبٰرَكَ الَّذِیْ|عَمَّ'.split('|');
const QD = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const pn = p => +p + (meta || store.get('zia-qmeta') || { offset: 1 }).offset; // the number printed on the academy's page

let meta = null, hist = {}, S = null; // S: what is open now {sid, page, mode, zoom, hide, shown, rec}
const files = {};
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const qKey = () => 'zia-rq-' + userId(), dKey = sid => 'zia-rd-' + userId() + '-' + sid;

/* ---------- Quran files: checked against their fingerprint before use ---------- */
/* Never show the text in another font: letters and signs go missing without this one. */
let font = false;
async function getFont(){
  if (font) return;
  try { document.fonts.add(await new FontFace('IndoPak', 'url(quran/indopak.woff2)').load()); font = true; }
  catch (e) { throw new Error('The Quran font could not be loaded, so the page is not shown. Check your internet.'); }
}
async function getMeta(){
  if (meta) return meta;
  const old = store.get('zia-qmeta');
  try { const r = await fetch('quran/meta.json', { cache: 'no-cache' }); if (!r.ok) throw 0; meta = await r.json(); store.set('zia-qmeta', meta); }
  catch (e) { if (!old) throw new Error('The Quran pages could not be loaded. Check your internet.'); meta = old; }
  return meta;
}
const fileOf = p => meta.files.findIndex(f => p >= f.from && p <= f.to);
async function sha(buf){ return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function getFile(i){
  if (files[i]) return files[i];
  const url = `quran/para-${String(i + 1).padStart(2, '0')}.json?v=${meta.files[i].sha.slice(0, 12)}`;
  const box = window.caches ? await caches.open('zia-quran').catch(() => null) : null;
  let res = box && await box.match(url), kept = !!res;
  for (;;) {
    if (!res) { res = await fetch(url).catch(() => null); if (!res || !res.ok) throw new Error('This para could not be loaded. Check your internet.'); }
    const buf = await res.clone().arrayBuffer();
    if (await sha(buf) === meta.files[i].sha) { if (box && !kept) box.put(url, res).catch(() => {}); return files[i] = JSON.parse(new TextDecoder().decode(buf)); }
    if (!kept) throw new Error('This para did not download correctly, so it is not shown. Please try again.');
    await box.delete(url); res = null; kept = false;
  }
}
async function getPage(p){ const i = fileOf(p), f = await getFile(i); return f.pages[p - f.from]; }

/* ---------- history and weak words ---------- */
async function loadHist(sid, force){
  if (hist[sid] && !force) return hist[sid];
  const { data, error } = await sb.from('recitations').select('*, word_marks(*)').eq('student_id', sid).order('heard_at', { ascending: false }).limit(300);
  if (error) throw error;
  return hist[sid] = data;
}
/* newest first. A word is weak until CLEAN later recitations of its page had no mark on it */
function weak(sid){
  const out = {}, clean = {};
  for (const r of hist[sid] || []) {
    const here = {};
    for (const m of r.word_marks) here[m.surah + ':' + m.ayah + ':' + m.word] = m;
    for (const k in here) { const m = here[k]; if (out[k]) { out[k].n++; continue; }
      const c = (clean.list || []).filter(x => m.page >= x[0] && m.page <= x[1]).length;
      out[k] = { ...m, key: k, n: 1, clean: c, left: CLEAN - c }; }
    (clean.list = clean.list || []).push([r.from_page, r.to_page]);
  }
  for (const k in out) if (out[k].left <= 0) delete out[k];
  return out;
}

/* ---------- saving, also with no internet ---------- */
let sending = false;
async function flush(){
  if (sending || !userId() || !canMark()) return; sending = true;
  try {
    let list = store.get(qKey()) || [], sent = new Set();
    for (const r of list) {
      const { error } = await sb.rpc('save_recitation', { r });
      if (error) { if (navigator.onLine) toast('A recitation is not saved yet: ' + error.message); continue; }
      sent.add(r.id); delete hist[r.student_id];
      store.set(qKey(), (store.get(qKey()) || []).filter(x => x.id !== r.id));
    }
    if (sent.size) await afterSave([...new Set(list.filter(r => sent.has(r.id)).map(r => r.student_id))]);
  } catch (e) { /* stays in the list and is tried again */ } finally { sending = false; }
}
const waiting = () => (store.get(qKey()) || []).length;
addEventListener('online', flush);

/* ---------- screens ---------- */
function view(sid){
  const s = stu(sid); if (!s) return '<div class="empty">Student not found.</div>';
  if (!S || S.sid !== sid) { S = { sid, page: 0, zoom: 1, hide: false, shown: new Set(), rec: canMark() ? store.get(dKey(sid)) : null }; if (S.rec) S.page = S.rec.to; }
  return `<div class="mz" id="mz"><p class="muted" id="mzMsg">Opening the Quran…</p></div>`;
}
async function mount(){
  if (!S || !$('#mz')) return; const me = S;
  try {
    await getMeta(); await getFont();
    await loadHist(me.sid).catch(() => { hist[me.sid] = hist[me.sid] || []; if ($('#mzMsg')) toast('Earlier marks could not be loaded.'); });
    if (S !== me || !$('#mz')) return;
    if (!me.page) me.page = startPage(me.sid, 'sabaq');
    await draw();
  } catch (e) { const m = $('#mz'); if (m && S === me) m.innerHTML = `<div class="empty">${esc(e.message)}<p><button data-m="retry">Try again</button></p></div>`; }
}
function startPage(sid, ses){
  const last = (hist[sid] || []).find(r => r.session === ses); if (last) return last.to_page;
  return meta.para[Math.min(29, +stu(sid).paras_done || 0)];
}
const paraOf = p => { let n = 1; meta.para.forEach((x, i) => { if (p >= x) n = i + 1; }); return n; };
const surahOf = p => { let n = 1; meta.surah.forEach((x, i) => { if (x <= p) n = i + 1; }); return n; };

async function draw(){
  const me = S, p = me.page, lines = await getPage(p); if (S !== me || me.page !== p || !$('#mz')) return;
  const wk = weak(me.sid), rec = me.rec, teach = canMark(), first = esc((stu(me.sid).name || '').split(' ')[0]);
  const word = w => {
    const [k, t, end] = w; if (end) return `<span class="qe">${esc(t)}</span>`;
    const cur = rec && rec.marks[k], old = wk[k];
    const c = cur ? 'm-' + cur.kind : old ? `old o${old.left}` : '';
    const hid = me.hide && !me.shown.has(k) ? ' hid' : '';
    return `<span class="qw ${c}${hid}" data-w="${k}">${esc(t)}</span>`; };
  // ruku sign in the margin, as printed: ruku of the surah above, its ayahs inside, ruku of the para below
  const ruku = ([s, a, j]) => `<span class="rk" role="img" aria-label="Ruku ${s} of the surah, ${a} ayahs, ruku ${j} of the para"><i>${QD(s)}</i><b>ع<i>${QD(a)}</i></b><i>${QD(j)}</i></span>`;
  const BIS = '<span class="bis">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ</span>';
  const line = l => l.t === 's' ? `<div class="ql sn "><span class="snm">سُوْرَةُ ${SURAH_Q[l.s - 1]} <i>${QD(l.s)}</i></span>${l.b ? BIS : ''}<span class="snm">رُكُوْعَاتُهَا <i>${QD(meta.rukus[l.s - 1])}</i></span></div>` : l.t === 'b' ? `<div class="ql c">${BIS}</div>` : `<div class="ql ${l.c ? 'c' : ''}">${l.w.map(word).join(' ')}${(l.r || []).map(ruku).join('')}</div>`;
  const headSurah = +(lines.find(l => l.w)?.w[0][0].split(':')[0] || surahOf(p));
  const cnt = k => rec ? Object.values(rec.marks).filter(m => k.includes(m.kind)).length : 0;
  const here = Object.values(wk).filter(m => m.page === p);
  $('#mz').innerHTML = `
  <div class="mzbar"><a href="#${esc(backTo(me.sid))}">← ${first}</a>
   <select id="mzPara" aria-label="Go to para">${meta.para.map((x, i) => `<option value="${x}" ${paraOf(p) === i + 1 ? 'selected' : ''}>Para ${i + 1}</option>`).join('')}</select>
   <select id="mzSurah" aria-label="Go to surah">${meta.surah.map((x, i) => `<option value="${x}" ${surahOf(p) === i + 1 ? 'selected' : ''}>${i + 1}. ${SURAH[i]}</option>`).join('')}</select>
   <button class="sm" data-m="zoom" aria-label="Text size">${me.zoom === 1 ? 'A+' : 'A−'}</button></div>
  ${rec ? `<div class="mzrec"><b>${SES[rec.session]}</b><span><i class="dot m-mistake"></i>${cnt(['mistake', 'tajweed'])} mistakes</span><span><i class="dot m-atkan"></i>${cnt(['atkan'])} stops</span><button class="sm pri" data-m="finish">Finish</button></div>` : ''}
  <div class="mzpage ${rec ? 'marking' : ''}" id="mzPage" dir="rtl" lang="ar"><div class="mzhd"><span>${PARA_Q[paraOf(p) - 1]} <i>${QD(paraOf(p))}</i></span><b>${QD(pn(p))}</b><span>${SURAH_Q[headSurah - 1]} <i>${QD(headSurah)}</i></span></div><div class="mzin">${lines.map(line).join('')}</div></div>
  <div class="mznav"><button data-m="next" ${p >= meta.pages ? 'disabled' : ''}>← Next</button><b>Page ${pn(p)}</b><button data-m="prev" ${p <= 1 ? 'disabled' : ''}>Back →</button></div>
  ${rec ? `<p class="note">Press and hold a word to mark a mistake, a stop or tajweed. <button class="link" data-m="cancel">Cancel this recitation</button></p>`
   : teach ? `<div class="card mzstart"><b>Listen to ${first}</b><div class="chips">${Object.entries(SES).map(([v, t]) => `<button class="pri" data-m="start" data-v="${v}">${t}</button>`).join('')}</div><span class="muted">Starts on this page.</span></div>`
   : `<div class="bar" style="margin-top:12px"><button data-m="hide" class="${me.hide ? 'on' : ''}">${me.hide ? 'Show all words' : 'Test myself: hide words'}</button>${me.hide ? '<span class="muted">Recite, then tap a word to check it.</span>' : ''}</div>`}
  ${waiting() ? `<div class="card" style="margin-top:12px;border-color:var(--gold)"><b>${waiting()} recitation${waiting() > 1 ? 's' : ''} waiting to be sent.</b> <button class="sm" data-m="flush">Send now</button></div>` : ''}
  ${!rec && here.length ? `<p class="note">Highlighted words had mistakes before. They fade with each clean recitation and clear after ${CLEAN}.${teach ? ' Press and hold one to change or remove it.' : ''}</p>` : ''}
  ${teach && !rec && (hist[me.sid] || []).length ? `<details class="card" style="margin-top:12px"><summary>Recent recitations</summary>${hist[me.sid].slice(0, 8).map(r => `<div class="award"><div class="grow"><b>${SES[r.session]}</b>, ${r.from_page === r.to_page ? 'page ' + pn(r.from_page) : `pages ${pn(r.from_page)} to ${pn(r.to_page)}`}<br><span class="muted">${esc(r.lesson_date)}: ${r.mistakes} mistakes, ${r.atkan} stops</span></div><button class="sm dang" data-m="del" data-id="${esc(r.id)}">Remove</button></div>`).join('')}</details>` : ''}
  <p class="note">Quran text and font: Indopak Nastaleeq by Ayman Siddiqui and R. Siddiqua. 16-line layout: <a href="https://qul.tarteel.ai/resources/mushaf-layout/indopak-16-lines-layout-taj-company" target="_blank" rel="noopener">Quranic Universal Library (Tarteel)</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, converted to this app's file format.</p>`;
  fit();
}
/* one text size for the page: the longest line just fits the width */
function fit(){
  const pg = $('#mzPage'); if (!pg) return; const box = pg.querySelector('.mzin'); box.style.width = 'auto'; box.style.fontSize = '20px'; box.classList.add('measure');
  let w = 1; for (const l of box.querySelectorAll('.ql:not(.sn)')) w = Math.max(w, l.getBoundingClientRect().width);
  box.classList.remove('measure');
  const room = pg.clientWidth - 16, size = Math.min(44, 20 * room / (w + 36) * .985) * S.zoom;
  box.style.fontSize = size + 'px'; box.style.width = S.zoom > 1 ? room * S.zoom + 'px' : 'auto';
}
addEventListener('resize', () => { if ($('#mzPage')) fit(); });

const keep = () => { if (!store.set(dKey(S.sid), S.rec)) toast('This phone is out of storage. Press Finish soon so marks are not lost.'); };
function go(p){ p = Math.max(1, Math.min(meta.pages, p)); if (p === S.page) return; const was = S.page; S.page = p; S.shown.clear();
  if (S.rec) { S.rec.from = Math.min(S.rec.from, p); S.rec.to = Math.max(S.rec.to, p); keep(); }
  draw().catch(e => { S.page = was; toast(e.message); }); }
function mark(k, kind, note){ if (kind) S.rec.marks[k] = { kind, page: S.rec.marks[k]?.page || S.page, note: note || '' }; else delete S.rec.marks[k]; keep(); draw(); }
/* press and hold: choose mistake, stop or tajweed. Works on this recitation, or on an earlier mark */
function markMenu(k){
  const old = !S.rec && weak(S.sid)[k]; if (!S.rec && !old) return;
  const c = old || S.rec.marks[k] || {}, text = [...document.querySelectorAll(`.qw[data-w="${k}"]`)].map(x => x.textContent).join('');
  dlg.innerHTML = `<form method="dialog"><h3 class="mkw" dir="rtl" lang="ar">${esc(text)}</h3><div class="full mkb">${Object.entries(KIND).map(([v, t]) => `<button type="button" class="m-${v} ${c.kind === v ? 'cur' : ''}" data-k="${v}">${c.kind === v ? '✓ ' : ''}${t}</button>`).join('')}</div>
   <label class="full">Note (optional)<input name="note" maxlength="300" value="${esc(c.note || '')}"></label><p class="err full" id="ferr"></p>
   <div class="acts">${c.kind ? '<button type="button" class="dang" data-k="" style="margin-right:auto">Remove mark</button>' : ''}<button type="button" id="mkX">Close</button></div></form>`;
  const f = dlg.querySelector('form'); f.onsubmit = e => e.preventDefault(); $('#mkX').onclick = () => dlg.close();
  f.onclick = async e => { const b = e.target.closest('[data-k]'); if (!b) return; const kind = b.dataset.k || null, note = f.note.value.trim();
    if (!old) { dlg.close(); mark(k, kind, note); return; }
    f.querySelectorAll('button').forEach(x => x.disabled = true);
    const { error } = await sb.rpc('change_mark', { rid: old.recitation_id, s: old.surah, a: old.ayah, w: old.word, new_kind: kind, new_note: note });
    if (error) { $('#ferr').textContent = 'Not changed: ' + error.message; f.querySelectorAll('button').forEach(x => x.disabled = false); return; }
    dlg.close(); const sid = S.sid; delete hist[sid]; await afterSave([sid]); mount(); };
  dlg.showModal();
}
function finishDialog(){
  const r = S.rec;
  dlg.innerHTML = `<form method="dialog"><h3>Finish ${SES[r.session]}</h3><label>First page heard<input name="a" type="number" min="1" max="${pn(meta.pages)}" value="${pn(r.from)}"></label><label>Last page heard<input name="b" type="number" min="1" max="${pn(meta.pages)}" value="${pn(r.to)}"></label>
   <p class="full muted" style="margin:0">Only pages really heard should be counted, because clean pages clear old marks. The marks are added to today's lesson.</p><p class="err full" id="ferr"></p><div class="acts"><button type="button" id="fcan">Go back</button><button class="pri">Save</button></div></form>`;
  const f = dlg.querySelector('form'); $('#fcan').onclick = () => dlg.close();
  f.onsubmit = e => { e.preventDefault(); const a = +f.a.value - pn(0), b = +f.b.value - pn(0), ms = Object.entries(r.marks);
    if (!(a >= 1 && b >= a && b <= meta.pages)) { $('#ferr').textContent = 'Check the page numbers.'; return; }
    if (ms.some(([, m]) => m.page < a || m.page > b)) { $('#ferr').textContent = 'A marked word is on a page outside this range.'; return; }
    const row = { id: r.id, student_id: S.sid, lesson_date: r.date, session: r.session, from_page: a, to_page: b, heard_at: r.at,
      marks: ms.map(([k, m]) => { const [surah, ayah, word] = k.split(':').map(Number); return { surah, ayah, word, page: m.page, kind: m.kind, note: m.note }; }) };
    if (!store.set(qKey(), [...(store.get(qKey()) || []), row])) { $('#ferr').textContent = 'This phone is out of storage, so it could not be saved.'; return; }
    dlg.close(); S.rec = null; store.set(dKey(S.sid), null); draw();
    if (!navigator.onLine) toast('No internet. Saved on this phone and sent when it returns.');
    flush().then(() => { if (!waiting()) toast('Recitation saved'); if ($('#mz')) mount(); }); };
  dlg.showModal();
}

/* ---------- taps ---------- */
const main = $('#main'); let hold = null, held = false, hx = 0, hy = 0, sx = null, sy = 0;
main.addEventListener('pointerdown', e => { const w = e.target.closest('.qw'); held = false; clearTimeout(hold); if (w && canMark()) { hx = e.clientX; hy = e.clientY; hold = setTimeout(() => { held = true; markMenu(w.dataset.w); }, 500); } });
main.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 10) clearTimeout(hold); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) main.addEventListener(t, () => clearTimeout(hold));
main.addEventListener('contextmenu', e => { if (e.target.closest('.mzpage')) e.preventDefault(); });
main.addEventListener('touchstart', e => { sx = e.target.closest('.mzpage') && e.touches.length === 1 && S?.zoom === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
main.addEventListener('touchend', e => { if (sx == null || held) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(S.page + (dx > 0 ? 1 : -1)); }, { passive: true });
main.addEventListener('change', e => { if (e.target.id === 'mzPara' || e.target.id === 'mzSurah') go(+e.target.value); });
main.addEventListener('click', async e => {
  const w = e.target.closest('.qw');
  if (w) { if (held) { held = false; return; } const k = w.dataset.w;
    if (S.rec) toast('Press and hold a word to mark it'); else if (S.hide) { S.shown.has(k) ? S.shown.delete(k) : S.shown.add(k); main.querySelectorAll(`.qw[data-w="${k}"]`).forEach(x => x.classList.toggle('hid')); }
    else { const o = weak(S.sid)[k]; if (o) toast(`${KIND[o.kind]}, marked ${o.n} time${o.n > 1 ? 's' : ''}. ${o.left} clean recitation${o.left > 1 ? 's' : ''} to clear.${o.note ? ' Note: ' + o.note : ''}`); } return; }
  const b = e.target.closest('[data-m]'); if (!b) return; const a = b.dataset.m;
  if (a === 'next') go(S.page + 1); if (a === 'prev') go(S.page - 1);
  if (a === 'zoom') { S.zoom = S.zoom === 1 ? 1.5 : 1; draw(); }
  if (a === 'hide') { S.hide = !S.hide; S.shown.clear(); draw(); }
  if (a === 'retry') rerender(); if (a === 'finish') finishDialog(); if (a === 'flush') { await flush(); if ($('#mz')) mount(); }
  if (a === 'start') { S.rec = { id: crypto.randomUUID(), session: b.dataset.v, date: today(), at: new Date().toISOString(), from: S.page, to: S.page, marks: {} }; keep(); draw(); }
  if (a === 'cancel') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to throw away these marks'; return; } S.rec = null; store.set(dKey(S.sid), null); draw(); }
  if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again'; return; } const sid = S.sid, { error } = await sb.rpc('delete_recitation', { rid: b.dataset.id }); if (error) { toast('Could not remove: ' + error.message); return; } delete hist[sid]; await afterSave([sid]); mount(); }
});

/* practice card on the student's page */
function card(sid){
  if (!hist[sid]) { loadHist(sid).then(rerender, () => { hist[sid] = []; }); return ''; }
  const by = {}; for (const m of Object.values(weak(sid))) (by[m.page] = by[m.page] || []).push(m);
  const top = Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 6);
  return `<div class="card" style="margin-top:16px"><div class="bar" style="margin:0 0 8px"><h3 class="grow" style="margin:0">Quran practice</h3><button class="pri" data-go="q-${esc(sid)}">Open Quran</button></div>
   ${top.length ? `<p class="muted" style="margin:0 0 8px">Pages to practise first:</p><div class="chips">${top.map(([p, m]) => `<button class="chip" data-mpage="${p}" data-sid="${esc(sid)}">Page ${pn(p)}: ${m.length} word${m.length > 1 ? 's' : ''}</button>`).join('')}</div>` : '<p class="muted" style="margin:0">No weak words right now.</p>'}</div>`;
}
main.addEventListener('click', e => { const b = e.target.closest('[data-mpage]'); if (!b) return; const sid = b.dataset.sid; if (!S || S.sid !== sid) view(sid); if (!S.rec) S.page = +b.dataset.mpage; location.hash = 'q-' + sid; });

return { view, mount, card, flush, reset: () => { S = null; hist = {}; } };
};
