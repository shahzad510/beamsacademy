/* 16-line Quran: reading, marking mistakes, and practice at home.
   app.js calls window.makeMushaf(...) and gives it what it needs.
   The Quran files in web/quran/ are made by tools/build_quran.py. */
window.makeMushaf = ({ off, netBar = () => {}, isP = () => false, canTest = () => false, portionOf = () => null, sb, $, esc, toast, today, stu, dlg, userId, backTo, afterSave, rerender, canMark }) => {
const KIND = { mistake: 'Mistake', atkan: 'Stop (atkan)', tajweed: 'Tajweed' };
const SES = { sabaq: 'Sabaq', sabqi: 'Sabqi', manzil: 'Manzil', test: 'Test' };
const sessions = () => Object.entries(SES).filter(([k]) => k !== 'test' || canTest());
const mayChange = r => canMark() && (isP() || r.heard_role !== 'principal'); // the teacher can't change what the principal heard
const GRADE = ['', 'Weak', 'Average', 'Good', 'Excellent'];
const CLEAN = 3; // a marked word clears after this many clean recitations
const SURAH = 'Al-Fatihah,Al-Baqarah,Aal-Imran,An-Nisa,Al-Maidah,Al-Anam,Al-Araf,Al-Anfal,At-Tawbah,Yunus,Hud,Yusuf,Ar-Rad,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Muminun,An-Nur,Al-Furqan,Ash-Shuara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqiah,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahanah,As-Saff,Al-Jumuah,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Maarij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Naziat,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-Ala,Al-Ghashiyah,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qariah,At-Takathur,Al-Asr,Al-Humazah,Al-Fil,Quraysh,Al-Maun,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas'.split(',');
// Headings in the Quran's own script and spelling. Shown with the Quran font.
const SURAH_Q = 'الْفَاتِحَةِ|الْبَقَرَةِ|اٰلِ عِمْرٰنَ|النِّسَآءِ|الْمَآىِٕدَةِ|الْاَنْعَامِ|الْاَعْرَافِ|الْاَنْفَالِ|التَّوْبَةِ|یُوْنُسَ|هُوْدٍ|یُوْسُفَ|الرَّعْدِ|اِبْرٰهِیْمَ|الْحِجْرِ|النَّحْلِ|بَنِیْۤ اِسْرَآءِیْلَ|الْكَهْفِ|مَرْیَمَ|طٰهٰ|الْاَنْۢبِیَآءِ|الْحَجِّ|الْمُؤْمِنُوْنَ|النُّوْرِ|الْفُرْقَانِ|الشُّعَرَآءِ|النَّمْلِ|الْقَصَصِ|الْعَنْكَبُوْتِ|الرُّوْمِ|لُقْمٰنَ|السَّجْدَةِ|الْاَحْزَابِ|سَبَاٍ|فَاطِرٍ|یٰسٓ|الصّٰٓفّٰتِ|صٓ|الزُّمَرِ|الْمُؤْمِنِ|حٰمٓ السَّجْدَةِ|الشُّوْرٰی|الزُّخْرُفِ|الدُّخَانِ|الْجَاثِیَةِ|الْاَحْقَافِ|مُحَمَّدٍ|الْفَتْحِ|الْحُجُرٰتِ|قٓ|الذّٰرِیٰتِ|الطُّوْرِ|النَّجْمِ|الْقَمَرِ|الرَّحْمٰنِ|الْوَاقِعَةِ|الْحَدِیْدِ|الْمُجَادَلَةِ|الْحَشْرِ|الْمُمْتَحِنَةِ|الصَّفِّ|الْجُمُعَةِ|الْمُنٰفِقُوْنَ|التَّغَابُنِ|الطَّلَاقِ|التَّحْرِیْمِ|الْمُلْكِ|الْقَلَمِ|الْحَآقَّةِ|الْمَعَارِجِ|نُوْحٍ|الْجِنِّ|الْمُزَّمِّلِ|الْمُدَّثِّرِ|الْقِیٰمَةِ|الدَّهْرِ|الْمُرْسَلٰتِ|النَّبَاِ|النّٰزِعٰتِ|عَبَسَ|التَّكْوِیْرِ|الْاِنْفِطَارِ|الْمُطَفِّفِیْنَ|الْاِنْشِقَاقِ|الْبُرُوْجِ|الطَّارِقِ|الْاَعْلٰی|الْغَاشِیَةِ|الْفَجْرِ|الْبَلَدِ|الشَّمْسِ|الَّیْلِ|الضُّحٰی|اَلَمْ نَشْرَحْ|التِّیْنِ|الْعَلَقِ|الْقَدْرِ|الْبَیِّنَةِ|الزِّلْزَالِ|الْعٰدِیٰتِ|الْقَارِعَةِ|التَّكَاثُرِ|الْعَصْرِ|الْهُمَزَةِ|الْفِیْلِ|قُرَیْشٍ|الْمَاعُوْنِ|الْكَوْثَرِ|الْكٰفِرُوْنَ|النَّصْرِ|اللَّهَبِ|الْاِخْلَاصِ|الْفَلَقِ|النَّاسِ'.split('|');
const PARA_Q = 'الٓمّٓ|سَیَقُوْلُ|تِلْكَ الرُّسُلُ|لَنْ تَنَالُوا|وَالْمُحْصَنٰتُ|لَا یُحِبُّ اللّٰهُ|وَاِذَا سَمِعُوْا|وَلَوْ اَنَّنَا|قَالَ الْمَلَاُ|وَاعْلَمُوْۤا|یَعْتَذِرُوْنَ|وَمَا مِنْ دَآبَّةٍ|وَمَاۤ اُبَرِّئُ|رُبَمَا|سُبْحٰنَ الَّذِیْۤ|قَالَ اَلَمْ|اِقْتَرَبَ لِلنَّاسِ|قَدْ اَفْلَحَ|وَقَالَ الَّذِیْنَ|اَمَّنْ خَلَقَ|اُتْلُ مَاۤ اُوْحِیَ|وَمَنْ یَّقْنُتْ|وَمَا لِیَ|فَمَنْ اَظْلَمُ|اِلَیْهِ یُرَدُّ|حٰمٓ|قَالَ فَمَا خَطْبُكُمْ|قَدْ سَمِعَ اللّٰهُ|تَبٰرَكَ الَّذِیْ|عَمَّ'.split('|');
const QD = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const pn = p => +p + (meta || store.get('zia-qmeta') || { offset: 1 }).offset; // the number printed on the academy's page

let meta = null, hist = {}, tests = {}, testsOn = true, S = null; // S: what is open now {sid, page, mode, zoom, hide, shown, rec}
const files = {};
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const lastKey = () => 'zia-last-' + userId(), planKey = sid => 'zia-plan-' + userId() + '-' + sid;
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
async function getFile(i, kind = 'para', want = meta.files[i].sha){
  const url = `quran/${kind}-${String(i + 1).padStart(2, '0')}.json?v=${want.slice(0, 12)}`;
  if (files[url]) return files[url];
  const box = window.caches ? await caches.open('zia-quran').catch(() => null) : null;
  let res = box && await box.match(url), kept = !!res;
  for (;;) {
    if (!res) { res = await fetch(url).catch(() => null); if (!res || !res.ok) throw new Error('This para could not be loaded. Check your internet.'); }
    const buf = await res.clone().arrayBuffer();
    if (await sha(buf) === want) { if (box && !kept) box.put(url, res).catch(() => {}); return files[url] = JSON.parse(new TextDecoder().decode(buf)); }
    if (!kept) throw new Error('This para did not download correctly, so it is not shown. Please try again.');
    await box.delete(url); res = null; kept = false;
  }
}
async function getPage(p){ const i = fileOf(p), f = await getFile(i); return f.pages[p - f.from]; }
async function getTar(p){ const i = fileOf(p); return getFile(i, 'tarjama', meta.tarjama.files[i]); } // {"2:255:1": "meaning"}

/* ---------- history and weak words ---------- */
async function loadHist(sid, force){
  if (hist[sid] && !force) return hist[sid];
  const [{ data, error }, t] = await Promise.all([
    sb.from('recitations').select('*, word_marks(*)').eq('student_id', sid).order('heard_at', { ascending: false }).limit(300),
    sb.from('mark_tests').select('*').eq('student_id', sid).order('heard_at', { ascending: false }).limit(300)]);
  if (error) throw error;
  // the table is missing until 0010 is run: everything else works without it
  testsOn = !(t.error && ['42P01', 'PGRST205'].includes(t.error.code)); if (t.error && testsOn) throw t.error;
  tests[sid] = t.data || [];
  return hist[sid] = data;
}
/* Every word marked so far, by "surah:ayah:word". A word is still to fix until the teacher finds it right in a
   revision test, or until CLEAN later recitations of its page had no mark on it. A wrong answer in a test starts the count again. */
function marked(sid){
  const out = {}, at = x => Date.parse(x.heard_at), said = {}, after = [];
  for (const t of tests[sid] || []) for (const x of t.results) (said[x.k] ||= []).push({ ok: x.ok, at: at(t), date: t.tested_on });
  for (const r of hist[sid] || []) { // newest first
    for (const m of r.word_marks) { const k = m.surah + ':' + m.ayah + ':' + m.word;
      if (out[k]) { out[k].n++; continue; }
      const test = (said[k] || []).find(x => x.at > at(r)), from = test ? test.at : at(r);
      const seen = after.filter(x => x.at > from && m.page >= x.a && m.page <= x.b), clean = seen.length;
      const how = test?.ok ? 'test' : clean >= CLEAN ? 'clean' : '';
      out[k] = { ...m, key: k, n: 1, date: r.lesson_date, session: r.session, heard_role: r.heard_role, test, how, cleared: how === 'test' ? test.date : how ? seen[clean - CLEAN].date : null, left: how ? 0 : CLEAN - clean }; }
    after.push({ a: r.from_page, b: r.to_page, at: at(r), date: r.lesson_date });
  }
  return out;
}
const weak = sid => Object.fromEntries(Object.entries(marked(sid)).filter(([, m]) => !m.how));

/* ---------- saving, also with no internet ---------- */
let sending = false;
async function flush(){
  if (sending || !userId() || off.down || !waiting()) return; sending = true;
  try {
    let list = store.get(qKey()) || [], sent = new Set(), kept = 0; netBar();
    for (const r of list) {
      const { error, kept: k } = r.t ? await off.send(r) : r.results ? await sb.from('mark_tests').upsert(r, { onConflict: 'id', ignoreDuplicates: true }) : await sb.rpc('save_recitation', { r });
      if (error) { if (off.down || !userId()) break; off.why[r.id] = error.message; toast('Something is not sent yet: ' + error.message); continue; }
      delete off.why[r.id]; kept += k || 0;
      sent.add(r.id); delete hist[r.student_id];
      store.set(qKey(), (store.get(qKey()) || []).filter(x => x.id !== r.id));
    }
    if (kept) toast('Sent. Someone else had already filled some of the same places, so theirs were kept.');
    if (sent.size) await afterSave([...new Set(list.filter(r => sent.has(r.id)).map(r => r.student_id))]);
  } catch (e) { /* stays in the list and is tried again */ } finally { sending = false; netBar(); }
}
const waiting = () => (store.get(qKey()) || []).length;

/* ---------- screens ---------- */
function view(sid){
  const s = stu(sid); if (!s) return '<div class="empty">Student not found.</div>';
  if (!S || S.sid !== sid) { S = { sid, page: 0, zoom: 1, hide: 0, shown: new Set(), peek: new Set(), hit: new Set(), auto: null, lis: null, tar: !!store.get('zia-tar'), rec: canMark() ? store.get(dKey(sid)) : null }; if (S.rec) S.page = S.rec.page || S.rec.to; }
  return `<div class="mz" id="mz"><p class="muted" id="mzMsg">Opening the Quran…</p></div>`;
}
async function mount(){
  if (!S || !$('#mz')) return; const me = S;
  try {
    await getMeta(); await getFont();
    await loadHist(me.sid).catch(() => { hist[me.sid] = hist[me.sid] || []; if ($('#mzMsg')) toast('Earlier marks could not be loaded.'); });
    if (S !== me || !$('#mz')) return;
    if (!me.page) me.page = (!me.begin && (store.get(lastKey()) || {})[me.sid]) || startPage(me.sid, me.begin || 'sabaq');
    if (me.begin) { const ses = me.begin; me.begin = ''; if (!me.rec) startRec(ses); }
    await draw(); if (me.jumped) { me.jumped = false; main.querySelector('.qw.hit')?.scrollIntoView({ block: 'center' }); }
  } catch (e) { const m = $('#mz'); if (m && S === me) m.innerHTML = `<div class="empty">${esc(e.message)}<p><button data-m="retry">Try again</button></p></div>`; }
}
function startPage(sid, ses){
  const h = hist[sid] || [], last = h.find(r => r.session === ses) || h.find(r => r.session === 'sabaq'); if (last) return last.to_page;
  return meta.para[Math.min(29, +stu(sid).paras_done || 0)];
}
const paraOf = p => { let n = 1; meta.para.forEach((x, i) => { if (p >= x) n = i + 1; }); return n; };
const surahOf = p => { let n = 1; meta.surah.forEach((x, i) => { if (x <= p) n = i + 1; }); return n; };

async function draw(){
  const me = S, p = me.page, tarOn = !!(me.tar && meta.tarjama), many = me.auto ? [p, p + 1, p + 2].filter(x => x <= meta.pages) : [p];
  const loaded = await Promise.all(many.map(async x => [x, await getPage(x), tarOn ? await getTar(x) : null]));
  if (S !== me || me.page !== p || !$('#mz')) return;
  store.set(lastKey(), { ...store.get(lastKey()), [me.sid]: p }); // open here next time
  if (me.rec && !me.since) clock();
  if (me.lis && !ayahsOf(loaded[0][1]).includes(me.lis.k)) { lisPause(); me.lis.k = ayahsOf(loaded[0][1])[0]; me.lis.n = 1; }
  const wasTop = me.auto && pageEl(p)?.getBoundingClientRect().top; // auto scroll: keep the text where it is on the screen
  const wk = weak(me.sid), rec = me.rec, teach = canMark(), first = esc((stu(me.sid).name || '').split(' ')[0]);
  const word = w => {
    const [k, t, end] = w; if (end) return `<span class="qe">${esc(t)}</span>`;
    const cur = rec && rec.marks[k], old = wk[k];
    const c = cur ? 'm-' + cur.kind : old ? `old o${old.left}` : '', hit = me.hit.has(k) ? ' hit' : '';
    const hid = hidden(me.hide, k, old) && !me.shown.has(k) ? ' hid' : '', now = me.lis && k.startsWith(me.lis.k + ':') ? ' now' : '';
    return `<span class="qw ${c}${hid}${hit}${now}" data-w="${k}">${esc(t)}</span>`; };
  // ruku sign in the margin, as printed: ruku of the surah above, its ayahs inside, ruku of the para below
  const ruku = ([s, a, j]) => `<span class="rk" role="img" aria-label="Ruku ${s} of the surah, ${a} ayahs, ruku ${j} of the para"><i>${QD(s)}</i><b>ع<i>${QD(a)}</i></b><i>${QD(j)}</i></span>`;
  const BIS = '<span class="bis">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ</span>';
  const line = l => l.t === 's' ? `<div class="ql sn "><span class="snm">سُوْرَةُ ${SURAH_Q[l.s - 1]} <i>${QD(l.s)}</i></span>${l.b ? BIS : ''}<span class="snm">رُكُوْعَاتُهَا <i>${QD(meta.rukus[l.s - 1])}</i></span></div>` : l.t === 'b' ? `<div class="ql c">${BIS}</div>` : `<div class="ql ${l.c ? 'c' : ''}">${l.w.map(word).join(' ')}${(l.r || []).map(ruku).join('')}</div>`;
  // word-by-word view: every word with its meaning under it, so lines wrap and are not the print's 16
  const tiles = (ws, tar) => `<div class="tws">${ws.map((w, i) => w[2] ? `<span class="tw end">${word(w)}</span>` : ws[i - 1]?.[0] === w[0] ? '' : `<span class="tw"><span>${ws.filter(x => x[0] === w[0]).map(word).join('')}</span><small lang="ur">${esc(tar[w[0]] || '–')}</small></span>`).join('')}</div>`;
  const body = (lines, tar) => { if (!tar) return lines.map(line).join('');
    const out = []; let run = []; const end = () => { if (run.length) out.push(tiles(run, tar)); run = []; };
    for (const l of lines) l.t === 'a' ? run.push(...l.w) : (end(), out.push(line(l))); end(); return out.join(''); };
  const sheet = ([x, lines, tar]) => { const hs = +(lines.find(l => l.w)?.w[0][0].split(':')[0] || surahOf(x));
    return `<div class="mzpage ${rec ? 'marking' + (pen === 'off' ? '' : ' pen p-' + pen) : ''}${tar ? ' tar' : ''}" data-p="${x}" dir="rtl" lang="ar"><div class="mzhd"><span>${PARA_Q[paraOf(x) - 1]} <i>${QD(paraOf(x))}</i></span><b>${QD(pn(x))}</b><span>${SURAH_Q[hs - 1]} <i>${QD(hs)}</i></span></div><div class="mzin">${body(lines, tar)}</div></div>`; };
  const cnt = k => Object.values(rec.marks).filter(m => m.kind === k).length;
  const here = Object.values(wk).filter(m => m.page === p);
  const side = $('#mzPages') && pageEl(p) ? $('#mzPages').scrollLeft : 0; // a mark must not move a zoomed page
  $('#mz').innerHTML = `
  <div class="mzbar"><a href="#${me.hit.size && me.back ? esc(me.back) : esc(me.ret || backTo(me.sid))}">← ${me.hit.size && me.back ? 'Marked words' : me.ret === 'register' ? 'Register' : me.ret === 'overview' ? 'Home' : first}</a>
   <button data-m="goto">Go to</button><button data-m="find">Search</button>
   </div>
  <div class="mzopt"><button class="sm ${me.auto ? 'on' : ''}" data-m="auto">Auto scroll</button>${rec ? '' : `<button class="sm ${me.lis ? 'on' : ''}" data-m="listen">Listen</button>`}<button class="sm" data-m="zoom" data-z="-1" aria-label="Make the page smaller">A−</button><button class="sm" data-m="zoom" data-z="1" aria-label="Make the page bigger">A+</button>${meta.tarjama ? `<button class="sm ${tarOn ? 'on' : ''}" data-m="tar">Word by word tarjama</button>` : ''}</div>
  <div id="mzPages">${loaded.map(sheet).join('')}</div>
  ${rec ? `<div class="mzdock"><div class="pens" role="group" aria-label="Pens">${Object.entries(PEN).map(([v, t]) => `<button class="m-${v}" data-m="pen" data-v="${v}" aria-pressed="${pen === v}">${PENCIL}<span>${t}</span><b>${cnt(v)}</b></button>`).join('')}</div>
   <div class="penrow">${me.auto ? '' : `<span class="pgset" role="group" aria-label="Change the page"><button data-m="next" aria-label="Next page" ${p >= meta.pages ? 'disabled' : ''}>←</button><button data-m="goto" class="pgno" aria-label="Page ${pn(p)}. Go to another page, surah or para">Page ${pn(p)}</button><button data-m="prev" aria-label="Page before" ${p <= 1 ? 'disabled' : ''}>→</button></span>`}<button data-m="undo" aria-label="Undo" title="Undo" ${rec.undo?.length ? '' : 'disabled'}>${UNDO}</button><button class="pri" data-m="finish">Finish ${SES[rec.session]}</button></div>${me.auto ? autoBar(me) : ''}</div>`
   : me.auto ? autoBar(me) : `${me.lis ? lisBar(me.lis) : ''}<div class="mznav"><button data-m="next" ${p >= meta.pages ? 'disabled' : ''}>← Next</button><b>Page ${pn(p)}</b><button data-m="prev" ${p <= 1 ? 'disabled' : ''}>Back →</button></div>`}
  ${rec ? `<p class="note">Touch a word to mark it with the chosen pen, or slide along a line to mark several words. Touch a mark again to remove it. Press and hold a word to add a note. To scroll, move up or down as usual. To put the pen down, tap it. To change the page, use the arrows or tap the page number. Only pages where you mark a word or stay a while are counted. <button class="link" data-m="cancel">Cancel this recitation</button></p>`
   : teach ? `<div class="card mzstart"><b>Listen to ${first}</b><div class="chips">${sessions().map(([v, t]) => `<button class="pri" data-m="start" data-v="${v}">${t}</button>`).join('')}</div><span class="muted">Starts on this page.${isP() ? ' Saved as heard by the principal.' : ''}</span>${lastPages(me.sid, p)}</div>`
   : `<div class="card mzstart"><b>Test myself: hide</b><div class="chips">${HIDE.map((t, i) => `<button class="chip ${me.hide === i ? 'on' : ''}" data-m="hide" data-v="${i}" aria-pressed="${me.hide === i}">${t}</button>`).join('')}</div>
    <span class="muted" id="mzPeek">${peekText()}</span>${plan(me.sid).some(x => x.page === p) ? `<button data-m="done" data-p="${p}" class="${planDone(me.sid).includes(p) ? 'on' : ''}">${planDone(me.sid).includes(p) ? '✓ Revised today' : 'I have revised this page'}</button>` : ''}</div>`}
  ${!rec && here.length ? `<p class="note">Highlighted words had mistakes before. They fade with each clean recitation and clear after ${CLEAN}, or when they are correct in a revision test.${teach ? ' Press and hold one to change or remove it.' : ''}</p>` : ''}
  ${teach && !rec && (hist[me.sid] || []).length ? `<details class="card" style="margin-top:12px"><summary>Recent recitations</summary>${hist[me.sid].slice(0, 8).map(r => `<div class="award"><div class="grow"><b>${SES[r.session]}</b>, ${r.from_page === r.to_page ? 'page ' + pn(r.from_page) : `pages ${pn(r.from_page)} to ${pn(r.to_page)}`}<br><span class="muted">${esc(r.lesson_date)}: ${r.mistakes} mistakes, ${r.atkan} stops${r.heard_role === 'principal' ? '. Heard by the principal' : ''}</span></div>${mayChange(r) ? `<button class="sm dang" data-m="del" data-id="${esc(r.id)}">Remove</button>` : ''}</div>`).join('')}</details>` : ''}`;
  fit(); zoomButtons(); $('#mzPages').scrollLeft = side;
  if (typeof wasTop === 'number' && pageEl(p)) scrollBy({ top: pageEl(p).getBoundingClientRect().top - wasTop, behavior: 'instant' });
}
const pageEl = p => document.querySelector(`.mzpage[data-p="${p}"]`);
/* one text size for the page: the longest line just fits the width */
function fit(){
  for (const pg of document.querySelectorAll('.mzpage')) fitPage(pg);
}
/* Zoom enlarges the whole page, like a magnifier: the same 16 lines with the same words. First it uses the
   empty space beside the page, and only when the screen is full does the page move sideways. */
const ZOOM = [1, 1.25, 1.5, 1.75, 2];
const pageWidth = () => $('#mz').clientWidth, screenWidth = () => document.documentElement.clientWidth;
const topZoom = () => pageWidth() < 600 ? 2 : Math.max(1, Math.min(2, (screenWidth() - 24) / pageWidth())); // a computer never cuts the lines
function fitPage(pg){
  const z = Math.min(S.zoom, topZoom()), all = $('#mzPages'), wide = z > 1;
  all.classList.toggle('wide', wide); all.style.width = wide ? screenWidth() + 'px' : ''; all.style.marginLeft = wide ? (pageWidth() - screenWidth()) / 2 + 'px' : '';
  pg.style.width = wide ? pageWidth() * z + 'px' : ''; pg.style.setProperty('--z', z);
  const box = pg.querySelector('.mzin'); if (pg.classList.contains('tar')) { box.style.fontSize = 26 * z + 'px'; return; }
  box.style.fontSize = '20px'; box.classList.add('measure');
  let w = 1; for (const l of box.querySelectorAll('.ql:not(.sn)')) w = Math.max(w, l.getBoundingClientRect().width);
  box.classList.remove('measure');
  box.style.fontSize = Math.min(44 * z, 20 * (pg.clientWidth - 16) / (w + 36) * .985) + 'px';
}
function zoomTo(z){
  const all = $('#mzPages'), pg = pageEl(S.page), r = pg.getBoundingClientRect(), y = r.top < 0 ? -r.top / r.height : 0; S.zoom = z; fit(); zoomButtons();
  if (y) scrollBy({ top: pg.getBoundingClientRect().top + y * pg.offsetHeight, behavior: 'instant' }); // stay at the same line
  all.scrollLeft = 0;
}
function zoomButtons(){ const b = main.querySelectorAll('[data-m="zoom"]'); if (b.length < 2) return; b[0].disabled = S.zoom <= 1; b[1].disabled = S.zoom >= topZoom() - .01; }
addEventListener('resize', () => { if ($('#mzPages')) { fit(); zoomButtons(); } });

const keep = () => { if (!store.set(dKey(S.sid), S.rec)) toast('This phone is out of storage. Press Finish soon so marks are not lost.'); };
/* Pages can be changed freely while listening. A page counts as heard when a word on it is marked, or when it
   was open for STAY, so turning pages to find the place counts nothing. The Finish box shows them to correct. */
const STAY = 15000;
function clock(){ // add the time spent on the open page, and start again from now
  const r = S?.rec; if (!r) { if (S) S.since = 0; return; }
  if (!r.seen) { r.seen = {}; for (let p = r.from; p <= r.to; p++) r.seen[p] = STAY; } // begun before pages were timed
  if (S.since) r.seen[S.page] = (r.seen[S.page] || 0) + Date.now() - S.since;
  S.since = !document.hidden && !dlg.open && $('#mz') && location.hash === '#q-' + S.sid ? Date.now() : 0; r.page = S.page; store.set(dKey(S.sid), r);
}
document.addEventListener('visibilitychange', () => { if (S?.rec) clock(); });
addEventListener('hashchange', () => { if (S?.rec) clock(); });
dlg.addEventListener('close', () => { if (S?.rec) clock(); });
/* the pages heard, as runs: [[39, 41], [200, 200]] */
function runs(r){
  const ps = [...new Set([...Object.keys(r.seen || {}).filter(p => r.seen[p] >= STAY).map(Number), ...Object.values(r.marks).map(m => m.page)])].sort((a, b) => a - b), out = [];
  for (const p of ps.length ? ps : [S.page]) { const l = out[out.length - 1]; if (l && p === l[1] + 1) l[1] = p; else out.push([p, p]); }
  return out;
}
function go(p, hit){ p = Math.max(1, Math.min(meta.pages, p)); if (p === S.page && !hit) return; const was = S.page; clock(); S.page = p; if (S.rec) clock(); S.shown.clear(); S.peek.clear(); S.hit = hit || new Set();
  draw().catch(e => { S.page = was; toast(e.message); }); }
/* one touch, one slide or one choice in the menu is one step for Undo */
function mark(keys, kind, p, note){
  const r = S.rec, m = r.marks; r.undo = [...(r.undo || []), keys.map(k => [k, m[k] || null])].slice(-50);
  for (const k of keys) { if (kind) m[k] = { kind, page: m[k]?.page || p, note: note ?? m[k]?.note ?? '' }; else delete m[k]; }
  keep(); navigator.vibrate?.(12); draw();
}
function undo(){
  const r = S.rec, step = r.undo?.pop(); if (!step) return; let at = 0;
  for (const [k, old] of step) { at = (old || r.marks[k])?.page || at; if (old) r.marks[k] = old; else delete r.marks[k]; }
  keep(); if (at && !pageEl(at)) { toast('Undone on page ' + pn(at)); } draw();
}

/* ---------- pens: like marking a printed Quran, a touch marks a word and a slide marks along the line ---------- */
const PEN = { mistake: 'Mistake', atkan: 'Stop', tajweed: 'Tajweed' };
const UNDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4M4 8h10a6 6 0 0 1 0 12H8"/></svg>';
const PENCIL = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 21l1.2-5L16.5 3.700a2 2 0 0 1 2.800 0l1 1a2 2 0 0 1 0 2.800L8 19.800z"/></svg>';
let pen = store.get('zia-pen') || 'mistake', ink = null, moved = 0, last = { k: '', t: 0 };
addEventListener('scroll', () => { moved = Date.now(); }, { capture: true, passive: true });
const penDown = () => !!S?.rec && pen !== 'off', wordPage = w => +w.closest('.mzpage').dataset.p;
const inkOff = () => { document.querySelectorAll('.qw.ink').forEach(x => x.classList.remove('ink')); ink = null; };
function inkStart(e){
  if (ink || !e.isPrimary) { inkOff(); return; } // a second finger means zoom or scroll, not writing
  const w = penDown() && !e.button && e.target.closest('.qw'); if (w) ink = { id: e.pointerId, line: w.closest('.ql, .tws'), w, x: e.clientX, y: e.clientY, on: false };
}
function inkMove(e){
  if (!ink || e.pointerId !== ink.id) return; const dx = Math.abs(e.clientX - ink.x), dy = Math.abs(e.clientY - ink.y);
  if (!ink.on) { if (dx < 14 || dx < 1.5 * dy) return; ink.on = true; clearTimeout(hold); try { main.setPointerCapture(ink.id); } catch (x) { /* the slide still works */ } }
  // only words of the line where the slide began, so a finger that drifts up or down marks nothing extra
  const a = Math.min(ink.x, e.clientX), b = Math.max(ink.x, e.clientX), row = ink.w.getBoundingClientRect();
  for (const q of ink.line.querySelectorAll('.qw')) { const r = q.getBoundingClientRect(), same = Math.abs(r.top - row.top) < row.height / 2;
    q.classList.toggle('ink', q === ink.w || (same && Math.min(b, r.right) - Math.max(a, r.left) > r.width * .35)); }
}
function inkEnd(e){
  if (!ink || e.pointerId !== ink.id) return; const { on, w } = ink, keys = [...new Set([...document.querySelectorAll('.qw.ink')].map(x => x.dataset.w))]; inkOff();
  if (on && penDown()) { held = true; mark(keys, pen, wordPage(w)); }
}
function inkTap(w){
  const k = w.dataset.w, now = Date.now(); if (!S.auto && now - moved < 200) return; // the touch that stops a moving page is not a mark
  if (last.k === k && now - last.t < 600) return; last = { k, t: now }; // a double touch must not take the mark off again
  mark([k], S.rec.marks[k]?.kind === pen ? null : pen, wordPage(w));
}
/* where this student stopped last time, for each kind of lesson */
function lastPages(sid, p){
  const at = ['sabaq', 'sabqi', 'manzil'].map(v => [v, (hist[sid] || []).find(r => r.session === v)?.to_page]).filter(x => x[1] && x[1] !== p);
  return at.length ? `<div class="chips" style="flex-basis:100%">${at.map(([v, n]) => `<button class="chip" data-m="page" data-p="${n}">Last ${v}: page ${pn(n)}</button>`).join('')}</div>` : '';
}

/* ---------- hiding words step by step ---------- */
const HIDE = ['Nothing', 'A few', 'Half', 'All but first', 'All'];
/* weak words are hidden first. The same words stay hidden each time, and the first word of an ayah stays until the last step */
function hidden(lv, k, isWeak){
  if (!lv || lv === 4 || isWeak) return !!lv; const [s, a, w] = k.split(':').map(Number); if (w === 1) return false;
  return lv === 3 || (s * 7 + a * 5 + w * 3 + (w >> 2)) % 4 < lv;
}
const peekText = () => !S.hide ? '' : S.peek.size ? `Looked at ${S.peek.size} word${S.peek.size > 1 ? 's' : ''}. Try again until it is none.` : 'Recite, then tap a word to check it.';

/* ---------- listening and repeating ---------- */
/* Recitation is streamed from alquran.cloud, which allows it for personal and educational use. Ayahs are numbered 1 to 6236. */
const AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const QARI = { 'ar.husary': ['al-Husary', 128], 'ar.alafasy': ['Mishary', 128], 'ar.abdurrahmaansudais': ['as-Sudais', 64] }; // the quality each one has there
const audioUrl = k => { const [s, a] = k.split(':').map(Number); const q = lisSet().qari; return `https://cdn.islamic.network/quran/audio/${QARI[q][1]}/${q}/${AYAHS.slice(0, s - 1).reduce((x, y) => x + y, 0) + a}.mp3`; };
const ayahsOf = lines => [...new Set(lines.flatMap(l => l.w || []).map(w => w[0].split(':').slice(0, 2).join(':')))];
const onPage = () => [...new Set([...pageEl(S.page).querySelectorAll('.qw')].map(x => x.dataset.w.split(':').slice(0, 2).join(':')))];
const lisSet = () => { const o = { qari: 'ar.husary', rep: 3, then: 'page', gap: false, ...store.get('zia-lis') }; if (!QARI[o.qari]) o.qari = 'ar.husary'; return o; };
const au = new Audio(); let gap = null;
const lisName = l => { const [s, a] = l.k.split(':').map(Number); return `${SURAH[s - 1]}, ${s > 1 ? 'ayah ' + a : a === 1 ? 'Bismillah' : 'ayah ' + (a - 1)}<small>${l.on ? `${l.n} of ${lisSet().rep}${gap ? ', your turn' : ''}` : 'Tap any ayah'}</small>`; };
const pick = (k, v, list) => `<select data-l="${k}">${list.map(([x, t]) => `<option value="${x}" ${String(x) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
function lisBar(l){ const o = lisSet(); return `<div class="mzdock lis"><div class="penrow"><button data-m="lnext" aria-label="Next ayah">←</button><button class="pri" data-m="lplay">${l.on ? 'Pause' : 'Play'}</button><button data-m="lprev" aria-label="Ayah before">→</button><span class="grow" id="lisN">${lisName(l)}</span><button data-m="listen" aria-label="Close listening">✕</button></div>
  <div class="penrow"><label>Qari ${pick('qari', o.qari, Object.entries(QARI).map(([v, [t]]) => [v, t]))}</label><label>Each ayah ${pick('rep', o.rep, [1, 3, 5, 10, 20].map(n => [n, n === 1 ? 'once' : n + ' times']))}</label><label>then ${pick('then', o.then, [['page', 'next ayah'], ['stop', 'stop'], ['loop', 'repeat page']])}</label><label class="ck"><input type="checkbox" data-l="gap" ${o.gap ? 'checked' : ''}>Pause for me to repeat</label></div></div>`; }
function lisShow(){ const l = S?.lis; if (!l || !$('#lisN')) return; $('#lisN').innerHTML = lisName(l); main.querySelector('[data-m="lplay"]').textContent = l.on ? 'Pause' : 'Play';
  main.querySelectorAll('.qw').forEach(x => x.classList.toggle('now', x.dataset.w.startsWith(l.k + ':'))); }
function lisPause(){ clearTimeout(gap); gap = null; au.pause(); if (S?.lis) S.lis.on = false; }
function lisSound(){ au.play().catch(e => { if (e.name === 'AbortError') return; lisPause(); lisShow(); toast('The recitation could not be played. Check your internet.'); }); }
function lisPlay(k){ const l = S.lis; clearTimeout(gap); gap = null; Object.assign(l, { k, n: 1, on: true }); const u = audioUrl(k); if (au.src !== u) au.src = u; else au.currentTime = 0; lisSound(); lisShow();
  const w = main.querySelector('.qw.now'), r = w?.getBoundingClientRect(); if (r && (r.top < 60 || r.bottom > innerHeight - 170)) w.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
au.addEventListener('ended', () => {
  const l = S?.lis, o = lisSet(); if (!l?.on) return;
  const step = () => { gap = null; if (S?.lis !== l || !l.on) return; const all = onPage(), i = all.indexOf(l.k);
    if (l.n < o.rep) { l.n++; au.currentTime = 0; lisSound(); lisShow(); } else if (o.then !== 'stop' && all[i + 1]) lisPlay(all[i + 1]); else if (o.then === 'loop') lisPlay(all[0]); else { l.on = false; lisShow(); } };
  if (!o.gap) return step(); gap = setTimeout(step, Math.max(1500, au.duration * 1200)); lisShow();
});
function lisClose(){ lisPause(); if (S) S.lis = null; }
addEventListener('hashchange', () => { if (S?.lis && location.hash !== '#q-' + S.sid) lisClose(); });
/* press and hold: choose mistake, stop or tajweed. Works on this recitation, or on an earlier mark */
function markMenu(k){
  const old = !S.rec && weak(S.sid)[k]; if (!S.rec && !old) return;
  if (old && !mayChange(old)) { toast('The principal marked this word, so only the principal can change it.'); return; }
  const p = +document.querySelector(`.qw[data-w="${k}"]`).closest('.mzpage').dataset.p;
  const c = old || S.rec.marks[k] || {}, text = [...document.querySelectorAll(`.qw[data-w="${k}"]`)].map(x => x.textContent).join('');
  dlg.innerHTML = `<form method="dialog"><h3 class="mkw" dir="rtl" lang="ar">${esc(text)}</h3><div class="full mkb">${Object.entries(KIND).map(([v, t]) => `<button type="button" class="m-${v} ${c.kind === v ? 'cur' : ''}" data-k="${v}">${c.kind === v ? '✓ ' : ''}${t}</button>`).join('')}</div>
   <label class="full">Note (optional)<input name="note" maxlength="300" value="${esc(c.note || '')}"></label><p class="err full" id="ferr"></p>
   <div class="acts">${c.kind ? '<button type="button" class="dang" data-k="" style="margin-right:auto">Remove mark</button>' : ''}<button type="button" id="mkX">Close</button></div></form>`;
  const f = dlg.querySelector('form'); f.onsubmit = e => e.preventDefault(); $('#mkX').onclick = () => dlg.close();
  f.onclick = async e => { const b = e.target.closest('[data-k]'); if (!b) return; const kind = b.dataset.k || null, note = f.note.value.trim();
    if (!old) { dlg.close(); mark([k], kind, p, note); return; }
    f.querySelectorAll('button').forEach(x => x.disabled = true);
    const wait = off.list().find(x => x.id === old.recitation_id), at = m => m.surah === +old.surah && m.ayah === +old.ayah && m.word === +old.word;
    const { error } = wait ? (off.swap(wait.id, x => ({ ...x, marks: kind ? x.marks.map(m => at(m) ? { ...m, kind, note } : m) : x.marks.filter(m => !at(m)) })), {}) : await sb.rpc('change_mark', { rid: old.recitation_id, s: old.surah, a: old.ayah, w: old.word, new_kind: kind, new_note: note });
    if (error) { $('#ferr').textContent = 'Not changed: ' + error.message; f.querySelectorAll('button').forEach(x => x.disabled = false); return; }
    dlg.close(); const sid = S.sid; delete hist[sid]; await afterSave([sid]); mount(); };
  dlg.showModal();
}
function startRec(ses){ lisClose(); if (unpark(S.sid, ses)) { S.page = S.rec.page; toast(`Going on with the ${SES[ses].toLowerCase()} that was not finished`); }
  else { S.rec = { id: crypto.randomUUID(), session: ses, date: today(), at: new Date().toISOString(), page: S.page, seen: {}, marks: {} }; toast(`To start on another page, tap "Page ${pn(S.page)}"`); }
  S.since = 0; keep(); draw(); }
/* One that was not finished never blocks another: it is kept on this phone, and goes on when that lesson is chosen again.
   With no marks and less than a minute of listening there is nothing to keep. */
const pKey = (sid, ses) => dKey(sid) + '-' + ses, live = r => !!r && (Object.keys(r.marks).length > 0 || (r.date === today() && Object.values(r.seen || {}).reduce((a, b) => a + b, 0) >= 60000));
function park(){ const r = S.rec; if (!r) return; clock(); if (live(r)) { store.set(pKey(S.sid, r.session), r); toast(`${SES[r.session]} is kept. Choose ${SES[r.session]} again to go on with it.`); } S.rec = null; S.since = 0; store.set(dKey(S.sid), null); }
function unpark(sid, ses){ const r = store.get(pKey(sid, ses)); if (!r) return false; S.rec = r; store.set(pKey(sid, ses), null); return true; }
/* From the register: open the Quran and start to listen at once. One that was not finished is opened again instead. ret: where to go after Finish. */
const half = (sid, ses) => { if (!canMark()) return false; const r = store.get(dKey(sid)); return (r?.session === ses && live(r)) || !!store.get(pKey(sid, ses)); };
function listen(sid, ses, page, ret){
  view(sid); S.ret = ret; S.auto = null; if (S.rec && (S.rec.session !== ses || !live(S.rec))) park();
  if (S.rec) S.page = S.rec.page || S.rec.to; else { S.page = page || 0; S.begin = ses; }
  location.hash = 'q-' + sid;
}
function finishDialog(){
  clock(); const r = S.rec, num = (n, v, t) => `<input class="${n}" type="number" inputmode="numeric" min="${pn(1)}" max="${pn(meta.pages)}" value="${v}" aria-label="${t}">`;
  const run = ([a, b]) => `<div class="hpr"><span>Page</span>${num('a', a, 'First page heard')}<span>to</span>${num('b', b, 'Last page heard')}<button type="button" data-rm aria-label="Remove these pages">✕</button></div>`;
  dlg.innerHTML = `<form method="dialog"><h3>Finish ${SES[r.session]}</h3><div class="full hps" role="group" aria-label="Pages heard"><b>Pages heard</b><div id="hpL">${runs(r).map(x => run(x.map(pn))).join('')}</div><button type="button" class="link" id="hpA">Add other pages</button></div>
   ${canTest() ? `<div class="full gpick" role="group" aria-label="How well"><span>How well?</span><div>${[1, 2, 3, 4].map(n => `<button type="button" class="chip" data-g="${n}" aria-pressed="false">${GRADE[n]}</button>`).join('')}</div></div>` : ''}
   <p class="full muted" style="margin:0">Only count pages really heard, because clean pages clear old marks. ${r.session === 'test' ? "A test has its own result and does not change today's lesson." : "This is added to today's lesson."}${isP() ? ' Parents will see that the principal listened.' : ''}</p><p class="err full" id="ferr"></p><div class="acts"><button type="button" id="fcan">Go back</button><button class="pri">Save</button></div></form>`;
  const f = dlg.querySelector('form'); let grade = null; $('#fcan').onclick = () => dlg.close();
  $('#hpA').onclick = () => { $('#hpL').insertAdjacentHTML('beforeend', run(['', ''])); $('#hpL').lastElementChild.querySelector('.a').focus(); };
  f.onclick = e => { const x = e.target.closest('[data-rm]'); if (x) { x.parentElement.remove(); return; } const b = e.target.closest('[data-g]'); if (!b) return; grade = +b.dataset.g; f.querySelectorAll('[data-g]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
  f.onsubmit = e => { e.preventDefault(); const ms = Object.entries(r.marks), rs = [...f.querySelectorAll('.hpr')].map(x => [x.querySelector('.a').value, x.querySelector('.b').value || x.querySelector('.a').value]).filter(([a, b]) => a || b).map(x => x.map(v => +v - pn(0))).sort((x, y) => x[0] - y[0]);
    if (!rs.length) { $('#ferr').textContent = 'Write which pages were heard.'; return; }
    if (rs.some(([a, b], i) => !(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= meta.pages) || (i && a <= rs[i - 1][1]))) { $('#ferr').textContent = 'Check the page numbers.'; return; }
    const lost = ms.find(([, m]) => !rs.some(([a, b]) => m.page >= a && m.page <= b)); if (lost) { $('#ferr').textContent = `Page ${pn(lost[1].page)} has a marked word, so it must be one of the pages heard.`; return; }
    if (canTest() && !grade) { $('#ferr').textContent = 'Choose how well it went.'; return; }
    // each run of pages is saved by itself, so the pages between them are never counted as heard. The same heard_at keeps them together
    const rows = rs.map(([a, b], i) => ({ id: i ? crypto.randomUUID() : r.id, student_id: S.sid, grade, ...(!i && ['sabqi', 'manzil'].includes(r.session) ? { portion: portionOf(a, b) } : {}), lesson_date: r.date, session: r.session, from_page: a, to_page: b, heard_at: r.at,
      marks: ms.filter(([, m]) => m.page >= a && m.page <= b).map(([k, m]) => { const [surah, ayah, word] = k.split(':').map(Number); return { surah, ayah, word, page: m.page, kind: m.kind, note: m.note }; }) }));
    if (!store.set(qKey(), [...(store.get(qKey()) || []), ...rows])) { $('#ferr').textContent = 'This phone is out of storage, so it could not be saved.'; return; }
    dlg.close(); S.rec = null; store.set(dKey(S.sid), null); draw();
    if (off.down) toast('No internet. Saved on this device and sent when it returns.'); netBar();
    const ret = S.ret, r2 = { sid: S.sid }; S.ret = '';
    flush().then(async () => { if (off.down) { netBar(); delete hist[r2.sid]; await afterSave([r2.sid]); } if (!waiting()) toast(isP() ? 'Saved as heard by the principal' : r.session === 'test' ? 'Test saved' : 'Recitation saved'); if (!$('#mz')) return; if (ret) location.hash = ret; else mount(); }); };
  dlg.showModal();
}

/* ---------- auto scroll ---------- */
const PACE = [10, 8, 6, 5, 4, 3, 2, 1.5, 1, .5]; // minutes for one page, slow to fast
const paceText = lv => PACE[lv] === .5 ? '30 sec a page' : `${PACE[lv]} min a page`;
let lock = null, touching = false;
addEventListener('pointerdown', e => { touching = !!e.target.closest?.('.mzpage'); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { touching = false; });
const awake = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* the screen may dim */ } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && S?.auto) awake(); });
const autoBar = me => `<div class="mzauto"><button data-m="pause" class="pri">${me.auto.on ? 'Pause' : 'Play'}</button><button data-m="slow" aria-label="Slower">−</button><span>${paceText(me.auto.lv)}</span><button data-m="fast" aria-label="Faster">+</button><button data-m="auto" aria-label="Close auto scroll">✕</button></div>`;
function startAuto(){
  lisClose(); const me = S; me.auto = { on: true, lv: store.get('zia-pace') ?? 5 }; awake();
  let last = 0, part = 0, busy = false;
  const stop = msg => { if (S === me) stopAuto(); if (msg) toast(msg); };
  const tick = t => {
    if (!me.auto) return; if (S !== me || !$('#mz')) { me.auto = null; lock?.release().catch(() => {}); return; }
    requestAnimationFrame(tick); const dt = Math.min(100, t - (last || t)); last = t;
    const el = pageEl(me.page); if (!el || busy || !me.auto.on || dlg.open || touching) return;
    part += dt / 1000 * el.offsetHeight / (PACE[me.auto.lv] * 60);
    if (part >= 1) { const d = Math.floor(part), y = scrollY; part -= d; scrollBy({ top: d, behavior: 'instant' });
      if (scrollY === y && me.page + 2 >= meta.pages) return stop('This is the end of the Quran.'); }
    // the page has moved off the top: make the next one the current page
    if (el.getBoundingClientRect().bottom < 70 && me.page < meta.pages) { busy = true; clock(); me.page++; if (me.rec) clock(); me.shown.clear();
      draw().catch(e => { me.page--; stop(e.message); }).finally(() => { busy = false; }); }
  };
  draw().then(() => requestAnimationFrame(tick)).catch(e => stop(e.message));
}
function stopAuto(){ S.auto = null; lock?.release().catch(() => {}); lock = null; draw().then(() => pageEl(S.page)?.scrollIntoView({ block: 'nearest' })).catch(e => toast(e.message)); }

/* ---------- go to a para, surah, ayah or page ---------- */
const plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
async function ayahPage(s, a){ // where an ayah starts, and its words
  if (s === 1) a = Math.min(7, a + 1) * (a <= 7); // the print does not number Bismillah in Al-Fatihah, the library calls it 1
  for (let p = meta.surah[s - 1]; p <= meta.pages; p++) { const ws = (await getPage(p)).flatMap(l => l.w || []).filter(w => w[0].startsWith(`${s}:${a}:`)); if (ws.length) return [p, new Set(ws.map(w => w[0]))]; if (s < 114 && p > meta.surah[s]) break; }
  return null;
}
function gotoDialog(){
  dlg.innerHTML = `<form method="dialog"><h3>Go to</h3><input class="full" name="q" type="search" autocomplete="off" aria-label="Surah, para, ayah or page" placeholder="Surah name, 2:255, or a page number">
   <div class="full chips"><button type="button" class="chip on" data-tab="s">Surah</button><button type="button" class="chip" data-tab="p">Para</button></div><div class="full mzlist"></div><p class="err full" id="ferr"></p><div class="acts"><button type="button" id="gX">Close</button></div></form>`;
  const f = dlg.querySelector('form'), box = f.querySelector('.mzlist'); let tab = 's';
  const row = (at, n, en, ar, p) => `<button type="button" data-at="${at}"><b>${n}</b><span>${en}<small>page ${pn(p)}</small></span><i lang="ar" dir="rtl">${ar}</i></button>`;
  const list = () => { const raw = f.q.value.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0), q = plain(raw), top = [], ay = raw.match(/^(\d+)\s*[:. ]\s*(\d+)$/), num = /^\d+$/.test(raw) ? +raw : 0;
    if (ay && ay[1] >= 1 && ay[1] <= 114) top.push(`<button type="button" data-ay="${+ay[1]}:${+ay[2]}"><b>→</b><span>${SURAH[ay[1] - 1]}, ayah ${+ay[2]}</span></button>`);
    if (num >= pn(1) && num <= pn(meta.pages)) top.push(`<button type="button" data-at="${num - pn(0)}"><b>→</b><span>Page ${num}</span></button>`);
    const ar = raw && !q ? rx(raw) : null;
    const s = SURAH.map((n, i) => (!raw || num === i + 1 || (!num && !ay && q && plain(n).includes(q)) || (ar && ar.test(norm(SURAH_Q[i])))) ? row(meta.surah[i], i + 1, n, SURAH_Q[i], meta.surah[i]) : '').join('');
    const p = PARA_Q.map((n, i) => (!raw || num === i + 1 || (ar && ar.test(norm(n)))) ? row(meta.para[i], i + 1, 'Para ' + (i + 1), n, meta.para[i]) : '').join('');
    box.innerHTML = top.join('') + (tab === 's' ? s : p) || '<p class="muted">Nothing found.</p>';
    f.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); };
  f.q.oninput = list; list(); $('#gX').onclick = () => dlg.close();
  f.onsubmit = e => { e.preventDefault(); if (f.q.value.trim()) box.querySelector('button')?.click(); };
  f.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; list(); }
    if (b.dataset.at) { dlg.close(); jump(+b.dataset.at); }
    if (b.dataset.ay) { try { const r = await ayahPage(...b.dataset.ay.split(':').map(Number)); if (r) { dlg.close(); jump(...r); } else $('#ferr').textContent = 'That surah does not have this ayah.'; } catch (x) { $('#ferr').textContent = x.message; } } };
  dlg.showModal();
}
function jump(p, hit){
  if (S.auto) S.auto = null; go(p, hit || new Set()); pageEl(p)?.scrollIntoView({ block: 'nearest' });
}

/* ---------- search ---------- */
/* Letters only, so zabar, zer, pesh and different keyboards do not matter. The small alif, zer and pesh
   that stand for a long vowel are kept, because people type some of them as letters and leave out others. */
const norm = t => [...t].map(c => meta.letters?.[c] || c).join('').normalize('NFD').replace(/[ىيېےۓ]/g, 'ی').replace(/ک/g, 'ك').replace(/[ھہۃةۂ]/g, 'ه').replace(/ٱ/g, 'ا').replace(/ں/g, 'ن').replace(/[^ا-غف-وی\u0670\u0656\u0657پچڈڑژگٹ ]/g, '').replace(/\u0640/g, '');
const rx = q => { const t = norm(q).replace(/[\u0670\u0656\u0657]/g, '').trim(); if (t.replace(/ /g, '').length < 2) return null;
  return new RegExp([...t.replace(/ +/g, ' ')].map(c => (c === ' ' ? ' *' : c === 'ا' ? '(?:ا|\u0670[وی]?)' : c === 'ی' ? '[ی\u0656]' : c === 'و' ? '[و\u0657]' : c) + '[\u0670\u0656\u0657]*').join(''), 'g'); };
let index = null;
async function getIndex(){
  if (index) return index; const out = [], at = {};
  for (let i = 0; i < meta.files.length; i++) { const f = await getFile(i), tar = meta.tarjama ? await getFile(i, 'tarjama', meta.tarjama.files[i]) : null;
    f.pages.forEach((pg, n) => { for (const l of pg) for (const [k, t, end] of l.w || []) { if (end) continue; const id = k.slice(0, k.lastIndexOf(':')); let y = at[id]; if (!y) out.push(y = at[id] = { id, p: f.from + n, ws: [] });
      const w = y.ws[y.ws.length - 1]; if (w && w.k === k) { w.t += t; } else y.ws.push({ k, t, p: f.from + n, m: tar?.[k] || '' }); } }); }
  for (const y of out) for (const [src, key] of [['t', 'ar'], ['m', 'ur']]) { let s = ''; y[key + 'At'] = []; for (const w of y.ws) { y[key + 'At'].push(s.length); s += norm(w[src]) + ' '; } y[key] = s; }
  return index = out;
}
function hits(y, re, key){ const set = new Set(), at = y[key + 'At']; re.lastIndex = 0; let m;
  while ((m = re.exec(y[key]))) { const a = m.index, b = a + m[0].trimEnd().length; at.forEach((x, i) => { if (x < b && (at[i + 1] ?? y[key].length) - 1 > a) set.add(i); }); if (!m[0]) break; }
  return set; }
function findDialog(){
  dlg.innerHTML = `<form method="dialog"><h3>Search the Quran</h3><input class="full" name="q" type="search" dir="auto" autocomplete="off" aria-label="Words to search" placeholder="${meta.tarjama ? 'Arabic or Urdu words' : 'Arabic words, like رب العالمين'}"><p class="full muted" id="fN" style="margin:0" aria-live="polite">Zabar, zer and pesh are not needed.</p><div class="full mzlist"></div><div class="acts"><button type="button" id="gX">Close</button><button class="pri">Search</button></div></form>`;
  const f = dlg.querySelector('form'), box = f.querySelector('.mzlist'), say = $('#fN'); let found = [], run = 0;
  const search = async () => { const re = rx(f.q.value), me = ++run; found = []; box.innerHTML = ''; if (!re) { say.textContent = 'Type at least two Arabic letters.'; return; }
    say.textContent = 'Searching…'; let all; try { all = await getIndex(); } catch (e) { say.textContent = e.message; return; } if (me !== run || !dlg.open) return;
    for (const y of all) { const ar = hits(y, re, 'ar'), set = ar.size ? ar : meta.tarjama ? hits(y, re, 'ur') : ar; if (set.size) found.push({ y, set }); }
    say.textContent = found.length ? `Found in ${found.length} ayah${found.length > 1 ? 's' : ''}.${found.length > 100 ? ' The first 100 are shown. Add a word to narrow it.' : ''}` : 'Nothing found. Check the spelling, or try fewer words.';
    box.innerHTML = found.slice(0, 100).map(({ y, set }, i) => { const [s, a] = y.id.split(':'), first = Math.min(...set), lo = Math.max(0, first - 4), hi = Math.min(y.ws.length, lo + 14);
      return `<button type="button" class="res" data-i="${i}"><small>${s}. ${SURAH[s - 1]}${s === '1' ? '' : ', ayah ' + a} · page ${pn(y.ws[first].p)}</small><span class="rt" lang="ar" dir="rtl">${lo ? '… ' : ''}${y.ws.slice(lo, hi).map((w, j) => set.has(lo + j) ? `<mark>${esc(w.t)}</mark>` : esc(w.t)).join(' ')}${hi < y.ws.length ? ' …' : ''}</span></button>`; }).join(''); };
  $('#gX').onclick = () => dlg.close(); f.onsubmit = e => { e.preventDefault(); search(); };
  f.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const { y, set } = found[b.dataset.i]; dlg.close(); jump(y.ws[Math.min(...set)].p, new Set([...set].map(i => y.ws[i].k))); };
  dlg.showModal();
}

/* ---------- taps ---------- */
const main = $('#main'); let hold = null, held = false, hx = 0, hy = 0, sx = null, sy = 0;
main.addEventListener('pointerdown', e => { const w = e.target.closest('.qw'); held = false; clearTimeout(hold); inkStart(e); if (w && canMark()) { hx = e.clientX; hy = e.clientY; hold = setTimeout(() => { held = true; inkOff(); markMenu(w.dataset.w); }, 500); } });
main.addEventListener('pointermove', e => { inkMove(e); if (Math.hypot(e.clientX - hx, e.clientY - hy) > 10) clearTimeout(hold); });
main.addEventListener('pointerup', inkEnd); main.addEventListener('pointercancel', inkOff);
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) main.addEventListener(t, () => clearTimeout(hold));
main.addEventListener('contextmenu', e => { if (e.target.closest('.mzpage')) e.preventDefault(); });
main.addEventListener('touchstart', e => { sx = e.target.closest('.mzpage') && e.touches.length === 1 && S?.zoom === 1 && !S.auto && !penDown() ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
main.addEventListener('touchend', e => { if (sx == null || held) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(S.page + (dx > 0 ? 1 : -1)); }, { passive: true });
main.addEventListener('click', async e => {
  const w = e.target.closest('.qw');
  if (w) { if (held) { held = false; return; } const k = w.dataset.w;
    if (S.rec) { if (penDown()) inkTap(w); else toast('Choose a pen, or press and hold the word'); }
    else if (S.hide && (S.shown.has(k) || w.classList.contains('hid'))) { S.shown.has(k) ? S.shown.delete(k) : (S.shown.add(k), S.peek.add(k)); $('#mzPeek').textContent = peekText(); main.querySelectorAll(`.qw[data-w="${k}"]`).forEach(x => x.classList.toggle('hid')); }
    else if (S.lis) lisPlay(k.split(':').slice(0, 2).join(':'));
    else { const o = weak(S.sid)[k]; if (o) toast(`${KIND[o.kind]}, marked ${o.n} time${o.n > 1 ? 's' : ''}. ${o.left} clean recitation${o.left > 1 ? 's' : ''} to clear.${o.note ? ' Note: ' + o.note : ''}`); } return; }
  const b = e.target.closest('[data-m]'); if (!b) return; const a = b.dataset.m;
  if (a === 'next') go(S.page + 1); if (a === 'prev') go(S.page - 1);
  if (a === 'zoom') { const now = Math.min(S.zoom, topZoom()); zoomTo(b.dataset.z > 0 ? Math.min(topZoom(), ZOOM.find(z => z > now + .01) || 2) : ZOOM.findLast(z => z < now - .01) || 1); }
  if (a === 'goto') gotoDialog(); if (a === 'find') findDialog(); if ((a === 'goto' || a === 'find') && S.rec) clock(); // looking for a place is not listening
  if (a === 'tar') { S.tar = !S.tar; store.set('zia-tar', S.tar || null); draw().catch(e => { S.tar = false; toast(e.message); }); }
  if (a === 'auto') { S.auto ? stopAuto() : startAuto(); }
  if (S.auto && a === 'pause') { S.auto.on = !S.auto.on; b.textContent = S.auto.on ? 'Pause' : 'Play'; }
  if (S.auto && (a === 'slow' || a === 'fast')) { S.auto.lv = Math.max(0, Math.min(PACE.length - 1, S.auto.lv + (a === 'fast' ? 1 : -1))); store.set('zia-pace', S.auto.lv); main.querySelector('.mzauto span').textContent = paceText(S.auto.lv); }
  if (a === 'hide') { S.hide = +b.dataset.v; S.shown.clear(); S.peek.clear(); draw(); }
  if (a === 'pen') { pen = pen === b.dataset.v ? 'off' : b.dataset.v; store.set('zia-pen', pen); if (pen === 'off') toast('Pen down. You can swipe to turn pages.'); draw(); }
  if (a === 'undo') undo(); if (a === 'page') jump(+b.dataset.p);
  if (a === 'done') { planTick(S.sid, +b.dataset.p); draw(); }
  if (a === 'listen') { if (S.lis) lisClose(); else { S.auto = null; S.lis = { k: onPage()[0], n: 1, on: false }; } draw(); }
  if (S.lis && a === 'lplay') { if (S.lis.on) { lisPause(); lisShow(); } else if (au.src === audioUrl(S.lis.k) && au.currentTime && !au.ended) { S.lis.on = true; lisSound(); lisShow(); } else lisPlay(S.lis.k); }
  if (S.lis && (a === 'lnext' || a === 'lprev')) { const all = onPage(), k = all[all.indexOf(S.lis.k) + (a === 'lnext' ? 1 : -1)]; if (k) lisPlay(k); }
  if (a === 'retry') rerender(); if (a === 'finish') { finishDialog(); clock(); } if (a === 'flush') { await flush(); if ($('#mz')) mount(); }
  if (a === 'start') startRec(b.dataset.v);
  if (a === 'cancel') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to throw away these marks'; return; } S.rec = null; store.set(dKey(S.sid), null); draw(); }
  if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again'; return; } const sid = S.sid, here = off.list().some(x => x.id === b.dataset.id), { error } = here ? (off.drop(b.dataset.id), netBar(), {}) : await sb.rpc('delete_recitation', { rid: b.dataset.id }); if (error) { toast('Could not remove: ' + error.message); return; } delete hist[sid]; await afterSave([sid]); mount(); }
});
main.addEventListener('change', e => { const k = e.target.dataset.l; if (k) store.set('zia-lis', { ...lisSet(), [k]: k === 'gap' ? e.target.checked : k === 'rep' ? +e.target.value : e.target.value }); if (k === 'qari' && S?.lis?.on) lisPlay(S.lis.k); else lisShow(); });

/* ---------- today's revision: the latest sabaq, the pages with most weak words, and pages not heard for longest ---------- */
function plan(sid){
  const h = hist[sid] || [], by = {}, seen = {}, out = [];
  for (const m of Object.values(weak(sid))) by[m.page] = (by[m.page] || 0) + 1;
  for (const r of h) for (let p = r.from_page; p <= r.to_page; p++) seen[p] ??= r.lesson_date;
  const why = p => by[p] ? `${by[p]} word${by[p] > 1 ? 's' : ''} to fix` : '', add = (p, t) => { if (!out.some(x => x.page === +p)) out.push({ page: +p, why: [t, why(p)].filter(Boolean).join(', ') }); };
  const sabaq = h.find(r => r.session === 'sabaq'); if (sabaq) add(sabaq.to_page, 'Latest sabaq');
  Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 3).forEach(p => add(p, ''));
  const days = p => Math.round((Date.parse(today()) - Date.parse(seen[p])) / 864e5);
  Object.keys(seen).filter(p => days(p) >= 3 && !out.some(x => x.page === +p)).sort((a, b) => days(b) - days(a)).slice(0, 2).forEach(p => add(p, `Not heard for ${days(p)} days`));
  return out;
}
const planDone = sid => { const x = store.get(planKey(sid)); return x && x.d === today() ? x.done : []; }; // kept on this phone, new each day
const planTick = (sid, p) => { const d = planDone(sid); store.set(planKey(sid), { d: today(), done: d.includes(p) ? d.filter(x => x !== p) : [...d, p] }); };

function markedLine(sid){
  const all = Object.values(marked(sid)), fix = all.filter(m => !m.how).length; if (!all.length) return '';
  return `<div class="award" style="border:0;padding-top:0"><div class="grow"><b>${fix ? `${fix} marked word${fix > 1 ? 's' : ''} to fix` : 'All marked words are cleared. Ma sha Allah!'}</b><br><span class="muted">${all.length - fix} cleared</span></div><button class="sm" data-go="w-${esc(sid)}">${canMark() ? 'See or test them' : 'See and practise'}</button></div>`;
}
/* practice card on the student's page */
function card(sid){
  if (!hist[sid]) { loadHist(sid).catch(() => { hist[sid] = []; }).then(rerender); return ''; }
  const todo = plan(sid), done = planDone(sid), left = todo.filter(x => !done.includes(x.page)).length;
  return `<div class="card"><div class="bar" style="margin:0 0 8px"><h3 class="grow" style="margin:0">Quran practice</h3><button class="pri" data-go="q-${esc(sid)}">Open Quran</button></div>
   ${markedLine(sid)}${todo.length ? `<p class="muted" style="margin:0 0 4px">${left ? `Today's revision: ${left} page${left > 1 ? 's' : ''} left` : "Today's revision is complete. Ma sha Allah!"}</p>${todo.map(x => { const d = done.includes(x.page); return `<div class="award"><div class="grow"><b>Page ${pn(x.page)}</b><br><span class="muted">${x.why}</span></div>${canMark() ? '' : `<button class="sm ${d ? 'on' : ''}" data-mdone="${x.page}" data-sid="${esc(sid)}" aria-pressed="${d}">${d ? '✓ Done' : 'Done'}</button>`}<button class="sm" data-mpage="${x.page}" data-sid="${esc(sid)}">Open</button></div>`; }).join('')}` : '<p class="muted" style="margin:0">The daily revision plan appears here after the first recitation is marked.</p>'}</div>`;
}
main.addEventListener('click', e => { const b = e.target.closest('[data-mdone]'); if (b) { planTick(b.dataset.sid, +b.dataset.mdone); rerender(); } });
main.addEventListener('click', e => { const b = e.target.closest('[data-mpage]'); if (!b) return; const sid = b.dataset.sid; if (!S || S.sid !== sid) view(sid); park(); S.page = +b.dataset.mpage; location.hash = 'q-' + sid; });

/* open the reader at one place, with these words shown */
function openAt(sid, p, keys){
  if (!S || S.sid !== sid) view(sid);
  park();
  lisClose(); Object.assign(S, { page: p, auto: null, hide: 0, hit: new Set(keys), back: 'w-' + sid, jumped: true }); S.shown.clear(); location.hash = 'q-' + sid;
}
/* all the words of one ayah, also when it runs over to another page */
async function ayahWords(s, a, p){
  await getFont(); await getMeta(); const id = `${s}:${a}:`, on = async x => (await getPage(x)).flatMap(l => l.w || []).filter(w => w[0].startsWith(id));
  let ws = await on(p); for (let x = p - 1; x > 0 && ws[0]?.[0] !== id + 1; x--) { const m = await on(x); if (!m.length) break; ws = [...m, ...ws]; }
  for (let x = p + 1; x <= meta.pages; x++) { const m = await on(x); if (!m.length) break; ws.push(...m); }
  return ws;
}
/* a finished revision test goes through the same waiting list as a recitation, so it is safe with no internet */
async function saveTest(row){ if (!store.set(qKey(), [...(store.get(qKey()) || []), row])) return false; await flush(); return true; }
async function removeTest(sid, id){ const here = off.list().some(x => x.id === id), { error } = here ? (off.drop(id), netBar(), {}) : await sb.from('mark_tests').delete().eq('id', id); if (error) throw error; delete hist[sid]; }

const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const credits = () => `<div class="bar"><h2 class="grow">Credits</h2></div><div class="card"><h3>16-line Quran</h3>
  <p>Text and font: ${link('https://qul.tarteel.ai/resources/quran-script/indopak-nastaleeq-script-word-by-word', 'Indopak Nastaleeq')} by Ayman Siddiqui and R. Siddiqua.</p>
  <p>16-line page layout: ${link('https://qul.tarteel.ai/resources/mushaf-layout/indopak-16-lines-layout-taj-company', 'Quranic Universal Library (Tarteel)')}, ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, converted to this app's file format.</p>
  <p>Recitation: Sheikh Mahmoud Khalil al-Husary, Sheikh Mishary Rashid al-Afasy and Sheikh Abdur-Rahman as-Sudais, streamed from ${link('https://alquran.cloud', 'alquran.cloud')} by Islamic Network.</p>
  ${meta?.tarjama ? `<p>Word-by-word tarjama: ${meta.tarjama.link ? link(esc(meta.tarjama.link), esc(meta.tarjama.name)) : esc(meta.tarjama.name)}.</p>` : ''}</div>`;

/* Text of marked words, for the daily and weekly summaries. Gives {} when the
   Quran font or pages can't load, so a word is never shown in another font. */
async function wordsOf(marks){
  try { await getFont(); await getMeta(); const out = {};
    for (const p of [...new Set(marks.map(m => m.page))]) for (const l of await getPage(p)) for (const w of l.w || []) if (!w[2]) out[w[0]] = w[1];
    return out; } catch (e) { return {}; }
}
/* How long a para is, and the page of it where the last marked sabaq ended. Null until the page list has loaded. */
let asked = false;
function place(sid, n){
  if (!meta) { if (!asked) { asked = true; getMeta().then(rerender, () => {}); } return null; }
  const from = meta.para[n - 1], to = (meta.para[n] || meta.pages + 1) - 1, last = (hist[sid] || []).find(r => r.session === 'sabaq');
  const inPara = last && last.to_page >= from && last.to_page <= to;
  return { pages: to - from + 1, from, at: inPara ? last.to_page - from + 1 : 0, on: inPara ? last.lesson_date : '' };
}
/* Where each word stands on a page, for the small pictures: lines of [word, start, width], from the right edge.
   The widths are judged from the letters, so they are close and not exact. */
const lays = {};
function lay(p){
  if (lays[p] === undefined) { lays[p] = null; getMeta().then(() => getPage(p)).then(ls => { lays[p] = ls.map(l => { const ws = (l.w || []).filter(w => !w[2]), len = ws.map(w => w[1].replace(/\p{M}/gu, '').length + 1), all = len.reduce((a, b) => a + b, 0) || 1; let at = 0; return ws.map((w, i) => { const o = [w[0], at / all, len[i] / all]; at += len[i]; return o; }); }); rerender(); }, () => {}); }
  return lays[p];
}
/* first and last page of a para */
async function paraPages(n){ await getMeta(); return [meta.para[n - 1], (meta.para[n] || meta.pages + 1) - 1]; }
/* Every page of the Quran is kept on this device, so it opens without internet. */
async function keepAll(){ await getMeta(); const box = await caches.open('zia-quran');
  for (let i = 0; i < meta.files.length; i++) for (const kind of meta.tarjama ? ['para', 'tarjama'] : ['para']) { const had = Object.keys(files), sha12 = (kind === 'para' ? meta.files[i].sha : meta.tarjama.files[i]).slice(0, 12), url = `quran/${kind}-${String(i + 1).padStart(2, '0')}.json?v=${sha12}`; if (await box.match(url)) continue; await getFile(i, kind, kind === 'para' ? undefined : meta.tarjama.files[i]); if (!had.includes(url)) delete files[url]; await new Promise(r => setTimeout(r, 60)); }
  await getFont(); }
return { keepAll, paraPages, view, mount, card, place, lay, credits, flush, wordsOf, loadHist, marked, openAt, ayahWords, audioUrl, saveTest, removeTest, waiting, store, KIND, listen, half, queued: () => (store.get(qKey()) || []).filter(r => r.marks), loaded: sid => !!hist[sid], tests: sid => tests[sid] || [], testsOn: () => testsOn, pageNo: pn, surahName: s => SURAH[s - 1],
  ayahName: (s, a) => +s > 1 ? `${SURAH[s - 1]}, ayah ${a}` : +a === 1 ? 'Al-Fatihah, Bismillah' : `Al-Fatihah, ayah ${a - 1}`, // as the print numbers them
  reset: () => { lisClose(); S = null; hist = {}; tests = {}; } };
};
