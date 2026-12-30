/* Alzua-lil-ilm academy app, Supabase version */
{
const C = window.ZIA_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GR = {4:'Excellent',3:'Good',2:'Average',1:'Weak'};
const ROLE = {principal:'Principal',teacher:'Teacher',student:'Student',parent:'Parent',pending:'Waiting for approval'};
const today = () => { const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; };
const byName = (a,b) => String(a.name||'').localeCompare(String(b.name||''));
const avg = a => { a = a.filter(x => x != null); return a.length ? a.reduce((x,y)=>x+y,0)/a.length : null; };
const f1 = v => v == null ? '–' : (Math.round(v*10)/10).toString();
const gtxt = v => v ? GR[v] : '–';
function toast(t){ const e=$('#toast'); e.textContent=t; e.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(()=>e.style.display='none',4000); }

if (!C.SUPABASE_URL || !C.SUPABASE_KEY || !window.supabase) {
  $('#load').textContent = !window.supabase ? 'Could not load. Check your internet and refresh.' : 'Setup needed: add the Supabase URL and key in config.js.';
  throw new Error('not configured');
}
const off = window.makeOffline({ url: C.SUPABASE_URL, key: C.SUPABASE_KEY }); // working without internet (offline.js)
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { global: { fetch: off.fetch }, auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/* ---------- state ---------- */
let mz = null;             // the 16-line Quran (mushaf.js)
let fees = null;           // fees (fees.js)
let words = null;          // marked words: list, practice, revision test (words.js)
let lsn = null;            // listening to a student, and what the principal heard (listen.js)
let ann = null;            // announcements (announcements.js)
let me = null;             // profile row of the signed-in person
let ui = {};               // remembered choices
let route = '';
const D = { teachers: [], classes: [], students: [], profiles: [], links: [], lessons: {}, awards: {}, recent: [], off: [5], holidays: [], doneToday: [], wall: {}, notes: {}, latestNote: {}, feedback: [] };
const demoTag = x => x && x.is_demo ? ' <span class="pill demo">Demo</span>' : '';
const cls = id => D.classes.find(c => c.id === id);
const tch = id => D.teachers.find(t => t.id === id);
const stu = id => D.students.find(s => s.id === id);
const isP = () => me?.role === 'principal', isT = () => me?.role === 'teacher', isS = () => me?.role === 'student', isPa = () => me?.role === 'parent';
const canHear = () => isT() || (isP() && !!D.hearOn); // the principal can listen after 0015 is run
const myClassIds = () => isP() ? null : D.classes.filter(c => c.teacher_id === me.teacher_id).map(c => c.id);
const studentsIn = cid => D.students.filter(s => s.class_id === cid).sort(byName);
const loginOfStudent = sid => { const p = D.profiles.find(p => p.role === 'student' && p.student_id === sid); return p ? (p.username || (p.email||'').split('@')[0]) : null; };

/* DB row <-> app shape for lessons */
const fromRow = r => ({ id:r.id, date:r.lesson_date, sabaqPara:r.sabaq_para, sabaq:r.sabaq, lines:r.lines, sabaqGrade:r.sabaq_grade, sabqi:r.sabqi, sabqiGrade:r.sabqi_grade,
  manzil:r.manzil, manzilGrade:r.manzil_grade, mistakes:r.mistakes, atkan:r.atkan, tajweed:r.tajweed, revision:r.revision, calligraphy:r.calligraphy, callNote:r.calligraphy_note, remarks:r.remarks,
  status:r.status || 'present', portions:r.portions || {}, tarjama:r.tarjama, tarjamaGrade:r.tarjama_grade, writingDone:r.writing_done, writingGrade:r.writing_grade });
/* ---------- exact portions (surah, ayat, pages) ---------- */
const PT = window.makePortions({ esc }), pic = window.makePics({ esc }), emb = window.makeEmblems(), avs = window.makeAvatars();
let share; // sharing an award, made with the other parts at the end
PT.load().then(ok => { if (ok && typeof render === 'function' && me) render(); });
const PS = [['sabqi','Sabqi'],['sabaq','Sabaq'],['manzil','Manzil'],['tarjama','Tarjama']];
const plab = (x, k, short) => PT.label(x?.portions?.[k], short);
/* What was probably read today, from earlier lessons (newest first). */
function suggest(prev, cur){
  const sab = prev.map(p => p?.sabaq).filter(PT.ok), man = prev.map(p => p?.manzil).filter(PT.ok), out = {};
  if (sab[0]) { const nx = PT.after(sab[0].to); if (nx) out.sabaq = { from: nx }; }
  if (sab.length) out.sabqi = PT.span(sab.slice(0, 5));
  if (man[0]) { const a = PT.printed(PT.pageOf(man[0].from)), b = PT.printed(PT.pageOf(man[0].to)), n = b - a + 1, nx = PT.byPages(b + 1, b + n); if (nx) out.manzil = nx; }
  if (PT.ok(cur?.sabaq)) out.tarjama = cur.sabaq;
  return out;
}
/* After picking the sabaq, fill in lines and para when the teacher left them empty. */
async function autoSabaq(row){
  const p = row.portions?.sabaq; if (!PT.ok(p)) return;
  if (row.lines == null || row.autoLines) { const n = await PT.lines(p); if (n != null) { row.lines = n; row.autoLines = true; } }
  if (!row.sabaqPara) row.sabaqPara = PT.paraOf(PT.pageOf(p.from));
}
function portionDialog(sid, sess){
  const row = REG.rows[sid], sug = suggest(REG.prev?.[sid] || [], row.portions || {}), cur = row.portions?.[sess], name = PS.find(x => x[0] === sess)[1];
  dlg.innerHTML = `<form method="dialog"><h3>${name} · ${esc(stu(sid)?.name || '')}</h3>
   ${PT.picker(sess, cur || sug[sess], sug[sess] && !cur ? 'Suggested from earlier lessons. Change it if needed.' : '')}
   ${sess === 'tarjama' && PT.ok(row.portions?.sabaq) ? `<p class="full"><button type="button" class="sm" id="pSame">Same as today's sabaq</button></p>` : ''}
   <p class="err full" id="ferr"></p><div class="acts">${cur ? '<button type="button" class="dang" id="pClr" style="margin-right:auto">Clear</button>' : ''}<button type="button" id="fcan">Cancel</button><button class="pri">Save</button></div></form>`;
  const f = dlg.querySelector('form'); PT.wire(f);
  const put = async v => { row.portions = { ...(row.portions || {}) }; if (v) row.portions[sess] = v; else delete row.portions[sess]; if (sess === 'sabaq') await autoSabaq(row); REG.dirty.add(sid); dlg.close(); render(); };
  f.onsubmit = async e => { e.preventDefault(); const v = PT.read(f.querySelector('[data-portion]')); if (v?.bad) { $('#ferr').textContent = 'Those ayat are not right. Check the numbers.'; return; } if (!v) { $('#ferr').textContent = 'Pick the surah and ayat, or press Cancel.'; return; } await put(v); };
  $('#fcan').onclick = () => dlg.close();
  if ($('#pClr')) $('#pClr').onclick = () => put(null);
  if ($('#pSame')) $('#pSame').onclick = () => put(row.portions.sabaq);
  dlg.showModal();
}
/* The counts of mistakes, stops and tajweed are never sent from a form: they come from the words marked in the Quran (save_recitation). */
const toRow = (sid, d) => ({ student_id:sid, lesson_date:d.date, sabaq_para:d.sabaqPara, sabaq:d.sabaq, lines:d.lines, sabaq_grade:d.sabaqGrade, sabqi:d.sabqi, sabqi_grade:d.sabqiGrade,
  manzil:d.manzil, manzil_grade:d.manzilGrade, ...(d.counts || {}), revision:d.revision, calligraphy:d.calligraphy, calligraphy_note:d.callNote, remarks:d.remarks,
  status:d.status || 'present', ...(d.portions && Object.keys(d.portions).length ? { portions:d.portions } : {}), tarjama:d.tarjama, tarjama_grade:d.tarjamaGrade, writing_done:d.writingDone, writing_grade:d.writingGrade });

async function q(p, what){ const { data, error } = await p; if (error) { toast((what||'Something went wrong')+': '+error.message); throw error; } return data; }

/* ---------- loading data ---------- */
async function loadAll(){
  const [t, c, s] = await Promise.all([
    q(sb.from('teachers').select('*').order('name'), 'Loading teachers'),
    q(sb.from('classes').select('*').order('name'), 'Loading classes'),
    q(sb.from('students').select('*').order('name'), 'Loading students'),
  ]);
  D.teachers = t; D.classes = c; D.students = s; D.koh = null;
  const [st, hol] = await Promise.all([sb.from('academy_settings').select('*').maybeSingle(), sb.from('holidays').select('*').order('holiday_date')]);
  if (st.data) D.off = st.data.weekly_off || []; D.holidays = hol.data || [];
  await loadPhotos();
  if (isP()) {
    D.profiles = await q(sb.from('profiles').select('*').order('created_at'), 'Loading accounts');
    D.links = await q(sb.from('parent_students').select('*'), 'Loading parents');
    D.pwreq = (await sb.from('password_requests').select('*').is('done_at', null).order('created_at')).data || [];
  }
  await fees.load(); await ann.load(); await lsn.load();
  if (!isS() && !isPa()) { const { data } = await sb.from('lessons').select('student_id').eq('lesson_date', today()); D.doneToday = (data || []).map(x => x.student_id); }
  if (!isS()) { const fb = await sb.from('feedback').select('*').order('created_at', { ascending:false }).limit(300); D.feedback = fb.error ? [] : fb.data; }
  if (isPa() && D.students.length) {
    const { data } = await sb.from('daily_notes').select('*').in('student_id', D.students.map(x => x.id)).order('note_date', { ascending:false }).limit(D.students.length * 3);
    D.latestNote = {}; for (const n of data || []) if (!D.latestNote[n.student_id]) D.latestNote[n.student_id] = n;
  }
  if (!isS()) D.recent = (await q(sb.from('lessons').select('*').order('lesson_date', { ascending:false }).limit(15), 'Loading lessons')).map(r => ({ ...fromRow(r), student_id:r.student_id }));
}
/* Photos are in a private store, so each one needs a link that works for a day. The pictures need script 0014. */
const PHOTO = { ready: false, url: {} };
async function loadPhotos(){
  const rows = [...D.students, ...D.teachers]; PHOTO.ready = rows.length ? rows.some(x => 'photo' in x) : isP() && !(await sb.from('students').select('photo').limit(1)).error;
  const need = [...new Set(rows.map(x => x.photo).filter(p => p && !p.startsWith('av:') && !PHOTO.url[p]))]; if (!need.length) return;
  const { data } = await sb.storage.from('people').createSignedUrls(need, 86400); for (const x of data || []) if (x.signedUrl) PHOTO.url[x.path] = x.signedUrl;
}
async function loadStudent(sid){
  const [l, a] = await Promise.all([
    q(sb.from('lessons').select('*').eq('student_id', sid).order('lesson_date'), 'Loading lessons'),
    q(sb.from('awards').select('*').eq('student_id', sid).order('awarded_on', { ascending:false }), 'Loading awards'),
  ]);
  D.lessons[sid] = l.map(fromRow); D.awards[sid] = a;
  if (!isS()) { const { data } = await sb.from('daily_notes').select('*').eq('student_id', sid).order('note_date', { ascending:false }).limit(60); D.notes[sid] = data || []; }
}

/* ---------- calendar, goals, summaries ---------- */
const ymd = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const isOffDay = ds => D.off.includes(parseD(ds).getDay()) || D.holidays.some(h => h.holiday_date === ds);
/* The hifz goal at the top of a student's page: how far through the current para, and
   this week's new lines next to the student's own usual week, so slower learners get a fair goal.
   LINES is one page of the 16-line Quran. */
const LINES = 16;
function hifzGoal(sid, r, cur){
  const sum = a => a.reduce((x, y) => x + (num(y.lines) || 0), 0), pres = r.filter(x => x.status === 'present');
  const back = n => ymd(new Date(parseD(today()).getTime() - n * 864e5 + 432e5)); // midday, so clock changes don't move the date
  const week = sum(pres.filter(x => x.date >= back(6))), past = [];
  for (let w = 1; w <= 4; w++) { const n = sum(pres.filter(x => x.date >= back(w * 7 + 6) && x.date <= back(w * 7))); if (n) past.push(n); }
  const usual = past.length > 1 ? Math.max(5, Math.round(avg(past) / 5) * 5) : 0;
  const p = quranOn() && cur <= 30 ? mz.place(sid, cur) : null;
  if (!p) return { week, usual, para: null };
  // where the sabaq ended, from the exact ayat in the register, when that is newer than the last marked page
  if (PT.ready()) { const lp = pres.filter(x => PT.ok(x.portions?.sabaq)).reverse().find(x => { const pg = PT.pageOf(x.portions.sabaq.to); return pg >= p.from && pg < p.from + p.pages; });
    if (lp && (!p.at || !p.on || lp.date >= p.on)) p.at = PT.pageOf(lp.portions.sabaq.to) - p.from + 1; }
  // the page the last sabaq was marked on, or else a guess from the lines in the register, which never claims the last page
  const wrote = sum(pres.filter(x => +x.sabaqPara === cur)) / LINES, guess = !p.at, at = p.at || Math.min(p.pages - 1, wrote ? Math.max(1, Math.round(wrote)) : 0), left = p.pages - at;
  return { week, usual, para: { at, pages: p.pages, left, guess, weeks: usual && left ? Math.max(1, Math.round(left * LINES / usual)) : 0 } };
}
/* How well, as four small steps in one quiet colour. Only the lowest step has its own colour. */
const lvl = (g, done) => g == null ? `<span class="lv ${done ? 'dn' : ''}">${done ? pic.ic('tick') : '<i></i><i></i><i></i><i></i>'}</span>` : `<span class="lv l${Math.min(4, Math.max(1, Math.round(g)))}"><i></i><i></i><i></i><i></i></span>`;
/* the five parts of a lesson day: key, name, help, its grade, and whether it was done */
const ACT = [['sabaq','Sabaq','New lesson','sabaqGrade'],['sabqi','Sabqi','Recent lessons again','sabqiGrade'],['manzil','Manzil','Older paras again','manzilGrade'],['tarjama','Tarjama','Meaning of the sabaq','tarjamaGrade'],['cal','Calligraphy','Writing the sabaq','writingGrade']];
const gOf = (x, k) => k === 'cal' && !x.writingDone ? null : num(x[ACT.find(a => a[0] === k)[3]]); // calligraphy that was not done has no grade
const didAct = (x, k) => gOf(x, k) != null || (k === 'cal' ? !!x.writingDone : !!(x[k] || x.portions?.[k]));
/* a whole lesson day as 1 (weak) to 3 (strong). A part that was not done counts against it. */
const dayQ = x => { const v = avg(ACT.map(([k]) => gOf(x, k) ?? (didAct(x, k) ? 3.5 : 1))); return v >= 3.2 ? 3 : v >= 2.4 ? 2 : 1; };
const gword = g => g == null ? 'No data yet' : g >= 3.5 ? 'Excellent' : g >= 2.5 ? 'Good' : g >= 1.5 ? 'Average' : 'Needs help';

/* ---------- look: icons, initials, friendly dates and the rays ---------- */
const IC = { overview:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', register:'M10 6h10M10 12h10M10 18h10M3.500 6l1.500 1.500L7.500 5M3.500 12l1.500 1.500 2.500-2.500M3.500 18l1.500 1.500 2.500-2.500',
  students:'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.300 2.700-5.500 6-5.500s6 2.200 6 5.500M16 4.800a3.500 3.500 0 0 1 0 6.500M18 15c2 .8 3 2.500 3 5', classes:'M4 5a1 1 0 0 1 1-1h5v7H4zM14 4h5a1 1 0 0 1 1 1v6h-6zM4 15h6v5H5a1 1 0 0 1-1-1zM14 15h6v4a1 1 0 0 1-1 1h-5z',
  teachers:'M3 9.500L12 5l9 4.500-9 4.500zM7 12v4.500c0 1.300 2.300 2.500 5 2.500s5-1.200 5-2.500V12M21 9.500V15', calendar:'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.500h16M8 3.500V7M16 3.500V7', fees:'M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l11-3v3M20 11h-4a2 2 0 0 0 0 4h4',
  feedback:'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.500 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', people:'M12 3.500l7 2.500v5.500c0 4.200-2.900 7.400-7 9-4.100-1.600-7-4.800-7-9V6zM9 12l2.200 2.200L15.200 10', announcements:'M4 10v4a1 1 0 0 0 1 1h3l8 4.500V4.500L8 9H5a1 1 0 0 0-1 1zM8 15l1 5h2.500M19 9.500a3.500 3.500 0 0 1 0 5', more:'M5 12h.01M12 12h.01M19 12h.01', quran:'M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13' };
IC.awards = 'M12 3.500l2 1.600 2.600-.200.700 2.500 2.200 1.300-.900 2.400.900 2.400-2.200 1.300-.700 2.500-2.600-.200-2 1.600-2-1.600-2.600.200-.700-2.500-2.200-1.300.900-2.400-.900-2.400 2.200-1.300.700-2.500 2.600.200zM9 17l-1 4 4-1.800 4 1.800-1-4M9.500 11.200l1.800 1.700 3.200-3.500';
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
/* a person's circle: their photo or drawn avatar when they have one, else the first letters of the name */
const av = (name, photo) => { const pic1 = photo ? photo.startsWith('av:') ? avs.draw(photo.slice(3)) : PHOTO.url[photo] ? `<img src="${esc(PHOTO.url[photo])}" alt="">` : '' : ''; if (pic1) return `<span class="av pic" aria-hidden="true">${pic1}</span>`;
  const w = String(name || '?').replace(/^(qari|qaria|hafiz|hafiza|ustadha?|ustaad|ustad|mr|mrs|ms|maulana)\.?\s+/i, '').split(/\s+/), n = (w[0]?.[0] || '') + (w.length > 1 ? w[w.length-1][0] || '' : '');
  return `<span class="av t${[...String(name)].reduce((a,c) => a + c.charCodeAt(0), 0) % 4}" aria-hidden="true">${esc(n.toUpperCase())}</span>`; };
const nice = ds => { if (!/^\d{4}-\d\d-\d\d/.test(ds || '')) return ds || ''; const d = parseD(ds.slice(0,10)), n = Math.round((parseD(today()) - d) / 864e5);
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year:'numeric' }) }); };
const longDay = ds => ds ? parseD(ds.slice(0,10)).toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' }) : '';
/* the rays of the logo: "done" of "total" are lit, "cur" is the one being worked on now */
function rays(done, total, cur, big, small, part = 1){
  const n = total > 30 || total < 6 ? 30 : total, lit = total === n ? done : total ? Math.round(done / total * n) : 0, st = Math.PI / n, p = (r, a) => (200 - r * Math.cos(a)).toFixed(1) + ',' + (200 - r * Math.sin(a)).toFixed(1);
  return `<div class="fan"><svg viewBox="0 0 400 200" aria-hidden="true">${Array.from({ length:n }, (_, i) => { const a = i * st + st * .14, b = (i + 1) * st - st * .14, m = (a + b) / 2, h = (b - a) / 2;
    const now = cur && i + 1 === cur && total === n && i >= lit, ray = (c, to) => `<polygon class="${c}" points="${p(122, m - h * .8)} ${p(to, m - h * (.8 + .2 * (to - 122) / 76))} ${p(to, m + h * (.8 + .2 * (to - 122) / 76))} ${p(122, m + h * .8)}"/>`;
    return ray(i < lit ? 'd' : now ? 'n' : '', 198) + (now ? ray('c', 122 + 76 * Math.max(.12, part)) : ''); }).join('')}</svg><p><b>${big}</b>${small}</p></div>`;
}
const hello = () => `<h2>Assalamu alaikum${me.full_name ? ', ' + esc(String(me.full_name).split(' ').slice(0, isT() ? 3 : 1).join(' ')) : ''}</h2>`;
const lessonText = x => [x.sabaqPara ? 'Para ' + esc(x.sabaqPara) : '', esc(plab(x, 'sabaq', true) || PT.words(x.sabaq))].filter(Boolean).join(' · ') || (x.status === 'absent' ? 'Absent' : x.status === 'leave' ? 'On leave' : 'Lesson recorded');

/* ---------- remembered choices ---------- */
let uiTimer = null;
function setUi(k, v){ if (ui[k] === v || !me) return; ui[k] = v; try{ localStorage.setItem('zia-ui-'+me.id, JSON.stringify(ui)); }catch(e){} clearTimeout(uiTimer); uiTimer = setTimeout(saveUi, 1500); }
function saveUi(){ clearTimeout(uiTimer); if (me) sb.from('ui_state').upsert({ user_id: me.id, state: ui, updated_at: new Date().toISOString() }).then(()=>{}); }
addEventListener('pagehide', saveUi);
addEventListener('beforeunload', e => { if (typeof REG !== 'undefined' && regCount()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- gate: splash, sign in, sign up ---------- */
const MINSPLASH = Date.now() + 1400;
const STAFF = C.STAFF_DOMAIN || 'staff.alzualililm.app';
const slug = n => (n||'').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
const realEmail = e => e && !e.endsWith('@' + STAFF) && !e.endsWith('@' + C.KID_DOMAIN) ? e : '';
// A Show/Hide button on every password box.
function addEyes(root){
  root.querySelectorAll('input[type=password]').forEach(i => {
    if (i.parentElement.classList.contains('pw')) return;
    const w = document.createElement('span'); w.className = 'pw'; i.replaceWith(w); w.append(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'eye'; b.textContent = 'Show'; b.setAttribute('aria-label', 'Show password');
    b.onclick = () => { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); i.focus(); };
    w.append(b);
  });
}
function gate(html){ $('#load').hidden = true; $('#gateBox').innerHTML = html; addEyes($('#gateBox')); $('#splash').hidden = false; $('#app').hidden = true; }
function showSignIn(tab){
  tab = tab || ui.loginTab || localStorage.getItem('zia-login-tab') || 'student';
  const oauth = (C.GOOGLE ? '<button type="button" data-oauth="google">Continue with Google</button>' : '') + (C.FACEBOOK ? '<button type="button" data-oauth="facebook">Continue with Facebook</button>' : '');
  gate(`<form class="login" id="lf">
   <div class="tabs"><button type="button" data-tab="student" class="${tab==='student'?'on':''}">Student</button><button type="button" data-tab="staff" class="${tab==='staff'?'on':''}">Teacher / parent</button></div>
   ${tab==='student' ? `<p class="muted" style="margin:0">Use the username and PIN from your academy.</p>
     <label>Username<input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
     <label>PIN<input id="lp" type="password" inputmode="numeric" autocomplete="current-password"></label>`
   : `${oauth?`<div class="oauth">${oauth}</div><p class="muted" style="margin:0;text-align:center">or with email</p>`:''}
     <label>Email or username<input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
     <label>Password<input id="lp" type="password" autocomplete="current-password"></label>`}
   <p class="err" id="le" role="alert"></p>
   <button class="pri">Sign in</button>
   ${tab==='staff' ? '<p style="margin:0"><button type="button" class="link" id="toSignUp">New here? Create an account</button> · <button type="button" class="link" id="toForgot">Forgot password</button></p>' : '<p style="margin:0"><button type="button" class="link" id="toForgot">Forgot PIN</button></p>'}
  </form>`);
  $('#lu').focus(); netBar();
  $('#lf').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { try{localStorage.setItem('zia-login-tab', b.dataset.tab);}catch(e){} showSignIn(b.dataset.tab); });
  $('#lf').querySelectorAll('[data-oauth]').forEach(b => b.onclick = () => sb.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: location.origin + location.pathname } }));
  if ($('#toSignUp')) $('#toSignUp').onclick = showSignUp;
  if ($('#toForgot')) $('#toForgot').onclick = () => showForgot(tab);
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const err = $('#le'); err.textContent = '';
    let u = $('#lu').value.trim().toLowerCase(); const p = $('#lp').value;
    if (!u || !p) { err.textContent = 'Please fill in both boxes.'; return; }
    const uname = !u.includes('@') ? u : '';
    if (tab === 'student' && uname) u = u + '@' + C.KID_DOMAIN; else if (uname) u = u + '@' + STAFF;
    const b = $('#lf button.pri'); b.disabled = true; b.textContent = 'Signing in…';
    off.expect(u, p); let { error } = off.down && !await off.probe(5000) ? { error: { message: off.NONE } } : await sb.auth.signInWithPassword({ email: u, password: p });
    if (error && off.down) { // no internet: the password opens what was kept on this device
      off.expect(); const r = await off.unlock(u, p); if (r.ok) { start(); return; } error = { message: r.why === 'wrong' ? 'invalid' : r.why }; }
    else if (error && uname && /invalid/i.test(error.message)) {
      // Someone who added their own email still signs in with their username.
      try { const r = await callLogin({ action: 'username_login', username: uname, pin: p }); if (r?.session) ({ error } = await sb.auth.setSession(r.session)); } catch (e) { /* keep the first error */ }
    }
    if (error) { off.expect(); b.disabled = false; b.textContent = 'Sign in'; err.textContent = /invalid/i.test(error.message) ? (tab==='student' ? 'Username or PIN is wrong.' : 'Username, email or password is wrong.') : /confirm/i.test(error.message) ? 'Please open the link in the email we sent you first.' : error.message; $('#lp').value=''; $('#lp').focus(); }
  };
}
function showSignUp(){
  gate(`<form class="login" id="sf"><h2>Create an account</h2>
   <p class="muted" style="margin:0">For teachers and parents. The principal approves new accounts. (The very first account becomes the principal.)</p>
   <label>Your full name<input id="sn" autocomplete="name"></label>
   <label>Email<input id="se" type="email" autocomplete="email"></label>
   <label>Password (8 or more characters)<input id="sp" type="password" autocomplete="new-password"></label>
   <p class="err" id="le" role="alert"></p><button class="pri">Create account</button>
   <p style="margin:0"><button type="button" class="link" id="back">Back to sign in</button></p></form>`);
  $('#sn').focus(); $('#back').onclick = () => showSignIn('staff');
  $('#sf').onsubmit = async e => {
    e.preventDefault(); const err = $('#le');
    const name = $('#sn').value.trim(), email = $('#se').value.trim(), pw = $('#sp').value;
    if (!name || !email) { err.textContent = 'Please write your name and email.'; return; }
    if (pw.length < 8) { err.textContent = 'Password must be 8 or more characters.'; return; }
    const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } });
    if (error) { err.textContent = error.message; return; }
    if (!data.session) gate(`<div class="login"><h2>Check your email</h2><p>We sent a link to <b>${esc(email)}</b>. Open it to finish making your account, then sign in.</p><button class="pri" id="back">Back to sign in</button></div>`), $('#back').onclick = () => showSignIn('staff');
  };
}
function showForgot(tab){
  const kid = tab === 'student';
  gate(`<form class="login" id="ff"><h2>${kid ? 'Forgot your PIN?' : 'Forgot your password?'}</h2>
   <p class="muted" style="margin:0">${kid ? 'If you added your email, type it to get a reset link. Otherwise type your username, and the principal will be told and will give you a new PIN.' : 'Type your email to get a reset link. If you sign in with a username and have not added an email, type your username and the principal will give you a new password.'}</p>
   <label>${kid ? 'Username or email' : 'Email or username'}<input id="fe" autocapitalize="none" spellcheck="false" autocomplete="username"></label><p class="err" id="le" role="status"></p><button class="pri">${kid ? 'Ask for a new PIN' : 'Continue'}</button>
   <p style="margin:0"><button type="button" class="link" id="back">Back to sign in</button></p></form>`);
  $('#back').onclick = () => showSignIn(tab || 'staff');
  $('#ff').onsubmit = async e => { e.preventDefault(); const v = $('#fe').value.trim().toLowerCase(), out = $('#le'); if (!v) { out.textContent = 'Please fill in the box.'; return; }
    if (v.includes('@')) { const { error } = await sb.auth.resetPasswordForEmail(v, { redirectTo: location.origin + location.pathname });
      out.textContent = error ? error.message : 'If that email has an account, a reset link is on its way. Check your inbox.'; return; }
    const { error } = await sb.rpc('request_password_help', { uname: v });
    out.textContent = error ? error.message : `Done. If “${v}” is a login here, the principal has been told and will give you a new ${kid ? 'PIN' : 'password'}.`; };
}
function showNewPassword(){
  gate(`<form class="login" id="nf"><h2>Choose a new password</h2><label>New password (8 or more characters)<input id="np" type="password" autocomplete="new-password"></label><p class="err" id="le"></p><button class="pri">Save password</button></form>`);
  $('#nf').onsubmit = async e => { e.preventDefault(); const pw = $('#np').value; if (pw.length < 8) { $('#le').textContent = 'Password must be 8 or more characters.'; return; }
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) $('#le').textContent = error.message; else { off.password(pw); toast('Password changed'); start(); } };
}

/* ---------- session ---------- */
let starting = false;
async function start(){
  if (starting) return; starting = true;
  try {
    const { data: { session } } = await sb.auth.getSession();
    await new Promise(r => setTimeout(r, Math.max(0, MINSPLASH - Date.now())));
    if (location.hash.startsWith('#award-')) { await showShared(location.hash.slice(7)); return; }
    if (!session) { me = null; showSignIn(); return; }
    const { data: prof, error } = await sb.from('profiles').select('*').eq('id', session.user.id).single();
    if (error || !prof) {
      const why = error ? (error.message || 'Unknown error') + (error.code ? ' (code ' + error.code + ')' : '') : 'No profile was found for this account.';
      gate(`<div class="login"><h2>Account not ready</h2><p>Please try again in a minute. If it keeps happening, send this to whoever set up the app:</p><p class="err">${esc(why)}</p><button class="pri" id="rt">Try again</button><button id="so">Sign out</button></div>`);
      $('#so').onclick = signOut; $('#rt').onclick = () => { starting = false; start(); }; return; }
    me = prof;
    if (await off.tooOld()) { me = null; gate('<div class="login"><h2>Please connect to the internet</h2><p>This device has not been online for a long time. Connect it once, then you can go on without internet again.</p><button class="pri" onclick="location.reload()">Try again</button></div>'); return; }
    if (me.role === 'pending') { off.forget();
      gate(`<div class="login"><h2>Assalamu alaikum${me.full_name?', '+esc(me.full_name):''}</h2><p>Your account is made. The principal needs to approve it before you can see students. Please check back later.</p><button class="pri" id="rf">Check again</button><button id="so">Sign out</button></div>`);
      $('#rf').onclick = () => { starting = false; start(); }; $('#so').onclick = signOut; return;
    }
    try { ui = JSON.parse(localStorage.getItem('zia-ui-'+me.id) || '{}'); } catch(e) { ui = {}; }
    const { data: us } = await sb.from('ui_state').select('state').eq('user_id', me.id).maybeSingle();
    if (us?.state) { const here = ui; ui = { ...ui, ...us.state }; if (here.annGone) ui.annGone = { ...ui.annGone, ...here.annGone }; if (here.annRead) ui.annRead = { ...ui.annRead, ...here.annRead }; if (here.annSeen > (ui.annSeen || '')) ui.annSeen = here.annSeen; } // read or discarded on this device without internet
    $('#load').textContent = 'Loading your data…'; $('#load').hidden = false; $('#gateBox').innerHTML = '';
    await loadAll();
    const name = isS() ? (stu(me.student_id)?.name || me.full_name) : isT() ? (tch(me.teacher_id)?.name || me.full_name) : (me.full_name || me.email);
    $('#whoName').textContent = name || ''; whoPic(name);
    $('#whoRole').textContent = isP() ? 'Principal' : isT() ? 'Teacher portal' : isPa() ? 'Parent portal' : 'Student portal';
    $('#splash').hidden = true; $('#app').hidden = false;
    const want = ui.route && allowed(ui.route) ? ui.route : home();
    if (location.hash.slice(1) !== want) location.hash = want; else render();
    netBar(); mz.flush(); getReady();
    if (session.user.user_metadata?.temp_password && !sessionStorage.getItem('zia-pw-later')) changePassword(true);
  } catch (e) { console.error(e); gate(`<div class="login"><h2>Could not load</h2><p>${esc(e.message||e)}</p><button class="pri" onclick="location.reload()">Try again</button></div>`); }
  finally { starting = false; }
}
function whoPic(name){ const x = isS() ? stu(me.student_id) : isT() ? tch(me.teacher_id) : null; $('#whoAv').outerHTML = av(name, x?.photo).replace('<span', '<span id="whoAv"'); }
async function signOut(){ if (off.list().length && off.down && !window.confirm('What you saved is on this device and has not been sent yet. It stays here, and is sent when you sign in again on this device with internet. Sign out?')) return;
  saveUi(); mz.reset(); words.reset(); lsn.drop(); fees.reset(); ann.reset(); if (!await off.leave()) { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem(sb.auth.storageKey); } me = null; ui = {}; history.replaceState(null,'',location.pathname); showSignIn(); }
$('#signOut').onclick = signOut;
$('#myPw').onclick = () => changePassword(false);
function changePassword(first){
  const kid = isS(), what = kid ? 'PIN' : 'password', rule = kid ? '6 to 8 digits' : '8 or more characters';
  const uname = !!me.username, cur = realEmail(me.email);
  open(`<h3>${first ? `Choose your own ${what}` : `Change your ${what}`}</h3>
   ${first ? `<p class="full muted" style="margin:0">You signed in with a ${what} the principal gave you. Choose your own now so only you know it. You can also do this later from the <b>Password</b> button at the top.</p>` : ''}
   ${uname ? `<p class="full muted" style="margin:0">You sign in with the username <b>${esc(me.username)}</b>.</p>` : ''}
   ${field('pw', `New ${what} (${rule})${uname && !first ? ', or leave empty to keep it' : ''}`, '', kid ? 'pin' : 'password', 'full')}${field('pw2', `Type it again`, '', kid ? 'pin' : 'password', 'full')}
   ${uname ? `<fieldset class="full"><legend>Your email (optional)</legend><p class="full muted" style="margin:0 0 6px">Add your email so you can reset a forgotten ${what} yourself. You still sign in with your username. If you forget both, the principal can still reset it.</p>${field('email','Email',cur,'email','full')}</fieldset>` : ''}`,
   async d => { const pw = d.pw || '', em = (d.email || '').trim().toLowerCase(), emChanged = uname && em !== cur;
     if (pw || !emChanged) {
       if (kid ? !/^\d{6,8}$/.test(pw) : pw.length < 8) return `The ${what} must be ${rule}.`;
       if (pw !== d.pw2) return `The two ${what}s are not the same.`;
     }
     if (emChanged) { const r = await callLogin({ action: 'set_my_email', email: em }); me.email = r.email || me.email; }
     if (pw) { const { error } = await sb.auth.updateUser({ password: pw, data: { temp_password: false } });
       if (!error) off.password(pw);
       if (error) return /different/i.test(error.message) ? `Please choose a ${what} that is different from the old one.` : error.message; }
     toast(pw && emChanged ? `Your new ${what} and email are saved` : pw ? `Your new ${what} is saved` : em ? 'Your email is saved' : 'Your email is removed');
     if (emChanged) { const { data } = await sb.from('profiles').select('*').eq('id', me.id).single(); if (data) me = data; } });
  if (first) { $('#fcan').textContent = 'Later'; $('#fcan').onclick = () => { try { sessionStorage.setItem('zia-pw-later', '1'); } catch(e){} dlg.close(); }; }
  dlg.querySelectorAll('input').forEach(i => i.setAttribute('autocomplete', 'new-password'));
}
sb.auth.onAuthStateChange((ev) => {
  if (ev === 'PASSWORD_RECOVERY') { showNewPassword(); return; }
  if (ev === 'SIGNED_IN' && !me) setTimeout(start, 0);
  if (ev === 'SIGNED_OUT' && me) { me = null; showSignIn(); }
});

/* ---------- roles ---------- */
const home = () => isS() ? 'me' : isPa() ? 'kids' : 'overview';
/* config QURAN: 'off', 'staff' (principal and teachers, for checking) or 'all' */
const quranOn = () => C.QURAN === 'all' || (C.QURAN === 'staff' && (isP() || isT()));
function visibleStudents(){ return D.students.filter(s => s.status !== 'left' || isP()); }
function allowed(r){
  if (r === 'credits') return quranOn();
  if (/^[qw]-/.test(r)) return quranOn() && !!stu(r.slice(2));
  if (isS()) return r === 'me';
  if (r.startsWith('s-')) return !!stu(r.slice(2));
  if (isPa()) return r === 'kids';
  return ['overview','students','register'].includes(r) || (isT() && r === 'feedback') || (isP() && ['classes','teachers','people','calendar','feedback','fees','awards','announcements'].includes(r));
}

/* ---------- views ---------- */
function vOverview(){
  const ids = myClassIds(), st = visibleStudents().filter(s => s.status === 'active' && cls(s.class_id)), all = visibleStudents().filter(s => s.status === 'active'), cl = D.classes.filter(c => !ids || ids.includes(c.id));
  const got = new Set(D.doneToday), n = st.filter(s => got.has(s.id)).length, pending = D.profiles.filter(p => p.role === 'pending').length, off = isOffDay(today());
  const day = new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long' });
  return `${cl.length ? `<section class="hero"><div>${hello()}<p class="hs">${day}. ${off ? 'No class today.' : n >= st.length && n ? 'Every lesson is recorded, alhamdulillah.' : `${st.length - n} student${st.length - n === 1 ? ' is' : 's are'} still to be recorded.`}</p><div class="hb"><button data-go="register">Open register</button>${ann.button()}</div></div>
    ${rays(n, st.length, 0, `${n} of ${st.length}`, 'recorded today')}</section>` : `<div class="bar"><h2 class="grow">${isP() ? 'Overview' : 'Home'}</h2>${ann.button()}</div>`}
   ${quranOn() ? lsn.home() : ''}
   ${ann.home()}
   ${isP() ? pwReqCard() : ''}
   ${isP() && pending ? `<div class="alert"><b class="grow">${pending} new account${pending>1?'s are':' is'} waiting for your approval</b><button class="pri" data-go="people">Review</button></div>` : ''}
   ${isP() && !D.students.length ? `<div class="empty"><h3>Start here</h3><p>1. Add teachers. 2. Make classes and give each a teacher. 3. Add students and put them in classes. 4. Give each teacher a username and password in their teacher record (press Edit).</p><button class="pri" data-go="teachers">Go to teachers</button></div>` : ''}
   ${isT() && !cl.length ? '<div class="empty">No class is given to you yet. Ask the principal.</div>' : ''}
   ${isP() && D.students.length ? `<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><b>${all.length}</b><span>Students</span></div><div class="stat"><b>${D.teachers.filter(t=>t.active).length}</b><span>Teachers</span></div><div class="stat"><b>${cl.length}</b><span>Classes</span></div></div>` : ''}
   ${cl.length ? `<h3 class="sec">Classes</h3>` : ''}
   <div class="grid cg">${cl.map(c => { const k = studentsIn(c.id).filter(s => s.status === 'active'), d = k.filter(s => got.has(s.id)).length; return `<div class="card cls"><div><h3 style="margin:0 0 2px">${esc(c.name)}${demoTag(c)}</h3><div class="muted">${isP() ? esc(tch(c.teacher_id)?.name || 'No teacher yet') + '<br>' : ''}${esc(c.timing||'')}</div></div>
     ${isP() ? `<div class="avs" style="margin-top:6px">${k.slice(0,6).map(s => av(s.name, s.photo)).join('')}${k.length > 6 ? `<span class="av">+${k.length - 6}</span>` : ''}</div>` : ''}
     <div style="margin-top:auto"><div class="muted" style="font-size:14px;margin-bottom:6px">${k.length ? `${d} of ${k.length} recorded today` : 'No students yet'}</div><div class="track"><i style="width:${k.length ? d/k.length*100 : 0}%"></i></div></div></div>`; }).join('')}</div>
   ${isT() && st.length ? `<h3 class="sec">My students</h3><div class="list">${st.sort(byName).map(studentItem).join('')}</div>` : ''}
   <h3 class="sec">Latest lessons</h3>
   ${D.recent.length ? `<div class="list">${D.recent.slice(0,8).map(r => { const n = stu(r.student_id)?.name || ''; return `<a class="item" href="#s-${esc(r.student_id)}">${av(n, stu(r.student_id)?.photo)}<div class="main"><b>${esc(n)}</b><span>${lessonText(r)}</span></div><div class="side"><b>${r.lines ? esc(r.lines) + ' lines' : '–'}</b>${r.mistakes != null ? `<i class="hidem">${esc(r.mistakes)}${+r.mistakes === 1 ? ' mistake · ' : ' mistakes · '}</i>` : ''}${esc(nice(r.date))}</div></a>`; }).join('')}</div>` : '<div class="empty">No lessons logged yet.</div>'}`;
}
/* one student in a list */
function studentItem(s){
  const p = +s.paras_done || 0, login = isP() && loginOfStudent(s.id);
  return `<a class="item" href="#s-${esc(s.id)}">${av(s.name, s.photo)}<div class="main"><b>${esc(s.name)}</b>${demoTag(s)}${s.status!=='active'?' <span class="pill">'+esc(s.status)+'</span>':''}<span>${[esc(cls(s.class_id)?.name || 'No class yet'), s.father_name ? '<i class="hidem">Father: </i>' + esc(s.father_name) : ''].filter(Boolean).join(' · ')}${s.age ? `<i class="hidem"> · Age ${esc(s.age)}</i>` : ''}</span></div>
    ${isP() ? `<div class="side hidem">${login ? 'Login<b>' + esc(login) + '</b>' : 'No login yet'}</div>` : ''}<div class="prg"><b>${p}</b> of 30<span class="hidem"> paras</span><div class="track"><i style="width:${p/30*100}%"></i></div></div></a>`;
}
function vStudents(){
  const qx = (ui.q||'').toLowerCase(), ids = myClassIds();
  const fc = ui.c && (ui.c === 'none' || cls(ui.c)) ? ui.c : '', fs = ui.st || 'active';
  const st = visibleStudents().sort(byName).filter(s => (fs === 'all' || s.status === fs) && (!qx || (s.name+' '+(s.father_name||'')).toLowerCase().includes(qx)) && (!fc || (fc === 'none' ? !cls(s.class_id) : s.class_id === fc)));
  return `<div class="bar"><h2 class="grow">${isP() ? 'Students' : 'My students'}</h2>${isP() ? '<button class="pri" data-a="addStudent">Add student</button>' : ''}</div>
  <div class="find"><input id="q" type="search" aria-label="Search students" placeholder="Search by name or father's name" value="${esc(ui.q||'')}">
  <select id="fc" aria-label="Class"><option value="">All ${isP()?'':'my '}classes</option>${D.classes.filter(c => !ids || ids.includes(c.id)).map(c => `<option value="${esc(c.id)}" ${fc===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}${isP() ? `<option value="none" ${fc==='none'?'selected':''}>No class yet</option>` : ''}</select>
  <select id="fs" aria-label="Status">${[['active','Active'],['graduated','Graduated'],['left','Left'],['all','All']].filter(([v]) => isP() || v !== 'left').map(([v,t]) => `<option value="${v}" ${fs===v?'selected':''}>${t}</option>`).join('')}</select></div>
  ${st.length ? `<div class="list">${st.map(studentItem).join('')}</div>` : `<div class="empty">No students here.</div>`}`;
}
function vTeachers(){
  return `<div class="bar"><h2 class="grow">Teachers</h2><button class="pri" data-a="addTeacher">Add teacher</button></div>
  <p class="lead">To let a teacher sign in, press <b>Edit</b> and give them a username and password. They don't need an email.</p>
  ${D.teachers.length ? `<div class="list">${D.teachers.map(x => { const acc = D.profiles.find(p => p.role==='teacher' && p.teacher_id===x.id); return `<div class="item">${av(x.name, x.photo)}<div class="main"><b>${esc(x.name)}</b>${demoTag(x)}${x.active?'':' <span class="pill">inactive</span>'}<span>${[esc(x.subject||''), esc(D.classes.filter(c => c.teacher_id === x.id).map(c => c.name).join(', ') || 'No class yet'), esc(x.phone||'')].filter(Boolean).join(' · ')}</span><span>${acc ? 'Signs in as ' + esc(acc.username || acc.email) : 'No login yet'}</span></div><button class="sm" data-a="editTeacher" data-id="${esc(x.id)}">Edit</button></div>`; }).join('')}</div>` : '<div class="empty">No teachers yet.</div>'}`;
}
function vClasses(){
  const opts = sel => `<option value="">No class</option>` + D.classes.map(c => `<option value="${esc(c.id)}" ${sel===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const card = (title, sub, arr, cid) => `<div class="card cls"><div><h3 style="margin:0">${title}</h3><div class="muted">${sub}</div></div>
    ${arr.map(s => `<div class="row"><span>${esc(s.name)}</span><select data-move="${esc(s.id)}" aria-label="Class for ${esc(s.name)}">${opts(cls(s.class_id) ? s.class_id : '')}</select></div>`).join('') || '<div class="muted">No students</div>'}
    ${cid ? `<div class="row"><button class="sm" data-a="editClass" data-id="${esc(cid)}">Edit class</button></div>` : ''}</div>`;
  const active = D.students.filter(s => s.status === 'active'), un = active.filter(s => !cls(s.class_id)).sort(byName);
  return `<div class="bar"><h2 class="grow">Classes</h2><button class="pri" data-a="addClass">Add class</button></div>
  <p class="lead">Change the class next to a student's name to move them.</p>
  <div class="mason">${un.length ? card('Not in a class yet','Assign these students',un,null) : ''}${D.classes.map(c => card(esc(c.name) + demoTag(c), 'Teacher: '+esc(tch(c.teacher_id)?.name || 'Not set')+(c.timing?' · '+esc(c.timing):''), active.filter(s => s.class_id === c.id).sort(byName), c.id)).join('')}</div>
  ${!D.classes.length ? '<div class="empty" style="margin-top:14px">No classes yet. Press “Add class”.</div>' : ''}`;
}
/* ---------- forgotten passwords (username logins) ---------- */
function pwWho(p){ return p.role === 'student' ? (stu(p.student_id)?.name || p.full_name) : (tch(p.teacher_id)?.name || p.full_name); }
function pwReqCard(){
  const open_ = (D.pwreq || []).filter(r => !r.done_at).map(r => ({ r, p: D.profiles.find(x => x.id === r.profile_id) })).filter(x => x.p);
  if (!open_.length) return '';
  return `<div class="card pwreq" style="margin-bottom:16px;border-color:var(--gold)"><b>${open_.length === 1 ? '1 person forgot their password' : open_.length + ' people forgot their password'}</b>
   ${open_.map(({ r, p }) => `<div class="row"><span><b>${esc(pwWho(p) || '')}</b> <span class="muted">(${p.role === 'student' ? 'student' : 'teacher'}, username ${esc(p.username || '')}) · asked ${esc(nice(String(r.created_at).slice(0,10)))}</span></span>
     <span><button class="sm pri" data-a="pwReset" data-id="${esc(p.id)}">Set new ${p.role === 'student' ? 'PIN' : 'password'}</button> <button class="sm" data-a="pwDone" data-id="${esc(r.id)}">Dismiss</button></span></div>`).join('')}</div>`;
}
function pwResetForm(pid){
  const p = D.profiles.find(x => x.id === pid), kid = p.role === 'student', what = kid ? 'PIN' : 'password';
  open(`<h3>New ${what} for ${esc(pwWho(p) || '')}</h3><p class="full muted" style="margin:0">Username: <b>${esc(p.username || '')}</b>. Tell them the new ${what}. They will be asked to choose their own after they sign in.</p>
   ${field('pin', `New ${what} (${kid ? '6 to 8 digits' : '6 or more characters'})`, '', kid ? 'pin' : 'password', 'full')}`,
   async d => { const pin = d.pin || '';
     if (kid ? !/^\d{6,8}$/.test(pin) : pin.length < 6) return `The ${what} must be ${kid ? '6 to 8 digits' : '6 or more characters'}.`;
     await callLogin(kid ? { action: 'reset_pin', student_id: p.student_id, pin } : { action: 'reset_pin', teacher_id: p.teacher_id, pin });
     await sb.from('password_requests').update({ done_at: new Date().toISOString() }).eq('profile_id', pid).is('done_at', null);
     toast(`New ${what} saved for ${p.username || pwWho(p)}`); });
}
function vPeople(){
  const isKid = p => !!p.username || (p.email || '').endsWith('@' + C.KID_DOMAIN);
  const strays = D.profiles.filter(p => (p.email || '').endsWith('@' + C.KID_DOMAIN) && p.role !== 'student');
  const rows = D.profiles.filter(p => p.role !== 'student' && p.id !== me.id && !isKid(p)).sort((a,b) => (a.role==='pending'?0:1)-(b.role==='pending'?0:1));
  const linked = p => p.role === 'teacher' ? (tch(p.teacher_id)?.name || 'No teacher record') : p.role === 'parent' ? (D.links.filter(l => l.parent_id === p.id).map(l => stu(l.student_id)?.name).filter(Boolean).join(', ') || 'No children linked') : '';
  return `<div class="bar"><h2 class="grow">Accounts</h2></div>
  ${pwReqCard()}
  <p class="lead">Teachers and parents make their own accounts. Approve them here and link them to a teacher record or to their children. Student logins are made from each student's Edit form.</p>
  ${strays.length ? `<div class="alert"><div class="grow"><b>${strays.length} student login${strays.length>1?'s are':' is'} not linked to a student:</b> ${strays.map(p => esc((p.email||'').split('@')[0])).join(', ')}.<br>To fix: open that student's Edit form, type the same username and a PIN, and press Save.</div></div>` : ''}
  ${rows.length ? `<div class="list">${rows.map(p => `<div class="item">${av(p.full_name || p.email, tch(p.teacher_id)?.photo)}<div class="main"><b>${esc(p.full_name||'No name')}</b> ${p.role==='pending'?'<span class="pill demo">Waiting</span>':`<span class="pill">${esc(ROLE[p.role]||p.role)}</span>`}<span>${esc(p.email||'')}</span>${linked(p) ? `<span>${esc(linked(p))}</span>` : ''}</div><button class="sm ${p.role==='pending'?'pri':''}" data-a="editPerson" data-id="${esc(p.id)}">${p.role==='pending'?'Approve':'Edit'}</button></div>`).join('')}</div>` : '<div class="empty">No other accounts yet. Share the app link with your teachers and ask them to create an account.</div>'}`;
}
function vKids(){
  const kids = D.students.sort(byName);
  return `<div class="bar"><h2 class="grow">My children</h2>${fees.ready() && kids.length ? '<button class="pri" data-fee="send">Send fee</button>' : ''}<button data-a="feedback">Send feedback</button></div>
  ${kids.map(k => newAwards(k.id)).join('')}
  ${ann.home()}
  ${fees.reminder()}
  ${kids.length ? `<div class="duo">${kids.map(kidCard).join('')}</div>` : '<div class="empty">No children are linked to your account yet. Please ask the principal.</div>'}
  ${D.feedback.length ? `<h3 class="sec">Feedback you sent</h3>${D.feedback.map(f => fbItem(f)).join('')}` : ''}`;
}
/* one child on the parents' first page: the paras, how this week went, the one thing to work on, and the teacher's note */
function kidCard(s){
  const n = D.latestNote[s.id], p = +s.paras_done || 0, r = D.lessons[s.id], first = esc((s.name||'').split(' ')[0]);
  if (!r && !kidCard[s.id]) { kidCard[s.id] = 1; loadStudent(s.id).catch(() => {}).then(() => { delete kidCard[s.id]; if (route === 'kids' && D.lessons[s.id]) render(); }); }
  const x = (r || []).filter(y => y.status === 'present').at(-1), cur = x?.sabaqPara ? +x.sabaqPara : p + 1, g = r && hifzGoal(s.id, r, cur), from = addDays(today(), -6);
  const t = x && tally(r.filter(y => y.date >= from), marksFor(s.id).filter(m => m.date >= from)), used = k => r.some(y => didAct(y, k)), f = t ? focus(t, used) : [], v = t?.n ? verdictText(t, used, f, 'week') : null;
  return `<a class="card kid" href="#s-${esc(s.id)}"><div class="hero"><div><h2>${s.photo ? av(s.name, s.photo) : ''}${esc(s.name)}</h2><p class="hs" style="margin-inline:auto">${esc(cls(s.class_id)?.name || '')}</p></div>${rays(p, 30, cur, p, 'of 30 paras', g?.para ? g.para.at / g.para.pages : .3)}</div>
   <div class="in">${v ? `<div class="kv"><h3>${v.big}</h3>${scale(v.w)}<p>Present <b>${plural(t.n, 'day')}</b>, <b>${plural(t.lines, 'new line')}</b> memorised.</p></div>
   ${f[0] ? `<div class="kfoc">${chip(f[0].icon)}<div><small>Focus on this at home</small><b>${f[0].name}</b><p>${f[0].home}</p></div></div>` : ''}` : `<p class="muted" style="margin:0">${!r ? 'Loading…' : x ? `No lessons in the last 7 days. The last one was ${esc(nice(x.date))}.` : 'No lessons yet.'}</p>`}
   ${quranOn() ? lsn.line(s, from) : ''}
   ${n ? `<div class="note1 ${n.note_date === today() ? 'today' : ''}"><span class="nd">Teacher's note · ${esc(nice(n.note_date))}</span><p>${esc(n.note)}</p></div>` : ''}${D.awards[s.id]?.length ? `<div><p class="ptitle">Awards</p><div class="abs">${D.awards[s.id].slice(0, 4).map(a => `<span class="abd">${awBadge(a)}<span>${esc(a.title)}</span></span>`).join('')}</div></div>` : ''}<span class="go">See ${first}'s progress →</span></div></a>`;
}
/* what one day was: present, leave, absent, off, pre (before joining), today or none (register not filled) */
function dayState(s, r, ds){
  const joined = [s.admission_on, r[0]?.date].filter(Boolean).sort()[0] || '', x = r.find(y => y.date === ds);
  return x ? (x.status === 'holiday' ? 'off' : x.status) : ds < joined ? 'pre' : isOffDay(ds) ? 'off' : ds === today() ? 'today' : 'none';
}
const DICON = { present:'tick', leave:'hand', absent:'cross', off:'moon' };
const dayDots = (s, r) => `<div class="ddots">${Array.from({ length:7 }, (_, i) => { const ds = addDays(today(), i - 6), k = dayState(s, r, ds); return `<span title="${esc(nice(ds))}: ${DAY[k]}"><i class="d-${k}">${DICON[k] ? pic.ic(DICON[k]) : ''}</i><small>${parseD(ds).toLocaleDateString('en-GB', { weekday:'short' })}</small></span>`; }).join('')}</div>`;
function vStudent(id){
  const s = stu(id);
  if (!s) return `<div class="empty">Profile not found.</div>`;
  const r = D.lessons[id];
  if (!r) { loadStudent(id).then(() => { if (route === 'me' || route === 's-'+id) render(); }); return '<p class="muted">Loading…</p>'; }
  if (s.class_id && !D.wall[s.class_id]) { D.wall[s.class_id] = 'loading'; sb.rpc('class_wall', { cid: s.class_id }).then(({ data }) => { D.wall[s.class_id] = data || []; if (route === 'me' || route === 's-'+id) render(); }); }
  share.ready((D.awards[id] || []).map(a => awShare(id, a.id).art));
  const c = cls(s.class_id), pres = r.filter(x => x.status === 'present'), last = pres[pres.length-1], aw = D.awards[id] || [];
  const lines = pres.reduce((a,x) => a + (num(x.lines)||0), 0), done = +s.paras_done || 0, cur = last?.sabaqPara ? +last.sabaqPara : done + 1;
  const r10 = pres.slice(-10), canLog = isP() || isT(), g = hifzGoal(id, r, cur);
  const first = (s.name||'').split(' ')[0];
  const wall = Array.isArray(D.wall[s.class_id]) ? D.wall[s.class_id] : [];
  const T = [['progress','Progress'],['lessons','Lessons'],['awards','Awards'], ...(isS() ? [] : [['notes','Notes']]), ...(isS() || isPa() ? [['fees','Fees']] : [])], tab = T.some(t => t[0] === ui.stab) ? ui.stab : 'progress';
  const note = !isS() && (D.notes[id] || [])[0];
  const panes = {
   progress: () => `<div class="stackv">${summaryCard(s, r)}
    ${note ? `<div class="note1 ${note.note_date === today() ? 'today' : ''}" style="margin:0"><span class="nd">Teacher's note · ${esc(nice(note.note_date))}</span><p>${esc(note.note)}</p></div>` : ''}
    ${marksCard(s, r)}
    ${progressCard(s, r)}
    <div class="prof">${awardsCard(id, r, aw, done)}${quranOn() ? mz.card(id) : ''}</div></div>`,
   lessons: () => `<div class="stackv">${lessonsView(s, r, canLog)}</div>`,
   awards: () => `<div class="stackv">${awardsView(s, r, aw, done, wall, first)}</div>`,
   notes: () => notesCard(id),
   fees: () => fees.card(id) || '<div class="empty">Fees could not be loaded. Please try again later.</div>',
  };
  return `${isS() ? '' : `<div class="bar sbar"><a class="back grow" href="#${isPa() ? 'kids' : 'students'}">← ${isPa() ? 'My children' : 'All students'}</a>${isP() ? `<button data-a="editStudent" data-id="${esc(id)}">Edit details</button>` : ''}${canLog ? `<button data-a="paras" data-id="${esc(id)}">Update paras</button><button data-a="addRecord" data-id="${esc(id)}">Log today's lesson</button>${quranOn() && canHear() && s.status === 'active' ? `<button class="pri" data-a="hearWhat" data-id="${esc(id)}">Listen</button>` : ''}` : ''}</div>`}
  <section class="hero"><div><h2>${s.photo ? av(s.name, s.photo) : ''}${isS() ? 'Assalamu alaikum, '+esc(first) : esc(s.name)}</h2><p class="hs">${[esc(c?.name || ''), esc(tch(c?.teacher_id)?.name || '')].filter(Boolean).join(' · ')}${demoTag(s)}</p>
    ${cur > 30 ? '' : `<div class="now"><div><b>Para ${cur}</b><span>${g.para ? g.para.guess && g.para.left === 1 ? 'on the last pages' : `${g.para.guess && g.para.at ? 'about ' : ''}${g.para.at} of ${g.para.pages} pages` : ''}</span></div>${g.para ? `${pic.strip(g.para.at, g.para.pages)}<small>${!g.para.at ? 'Just starting. Bismillah!' : g.para.left > (g.para.guess ? 1 : 0) ? `${plural(g.para.left, 'page')} left${g.para.weeks ? `, about ${plural(g.para.weeks, 'week')}` : ''}` : 'Almost finished, ma sha Allah!'}</small>` : ''}</div>`}</div>
   <button class="fanb" data-a="paraMap" data-id="${esc(id)}" aria-label="See all 30 paras">${rays(done, 30, cur, done, 'of 30 paras<br><u>See all 30</u>', g.para ? g.para.at / g.para.pages : .3)}</button></section>
  ${newAwards(id)}
  ${isS() ? ann.home() : ''}
  ${fees.reminder(id)}
  <div class="seg" role="group" aria-label="Sections">${T.map(([v,t]) => `<button class="${tab===v?'on':''}" aria-pressed="${tab===v}" data-a="stab" data-v="${v}">${t}</button>`).join('')}</div>
  ${panes[tab]()}`;
}
const lessonTable = (id, r, canLog) => `<table class="stack rec"><thead><tr><th>Date</th><th>Sabqi</th><th>Sabaq</th><th>Manzil</th><th>Tarjama</th><th>Calligraphy</th><th>Mistakes</th><th>Remarks</th>${canLog?'<th></th>':''}</tr></thead><tbody>${r.slice().reverse().slice(0, SHOWALL.has(id) ? 1e9 : 20).map(x => x.status !== 'present' ? `<tr><td data-l="Date"><b>${esc(nice(x.date))}</b></td><td data-l="Lesson" colspan="6"><span class="pill st-${esc(x.status)}">${x.status==='leave'?'On leave':x.status==='absent'?'Absent':'Holiday'}</span></td><td data-l="Remarks">${esc(x.remarks||'')}</td>${canLog?`<td><button class="sm" data-a="editRecord" data-id="${esc(id)}" data-date="${esc(x.date)}">Edit</button></td>`:''}</tr>` : `<tr>
   <td data-l="Date"><b>${esc(nice(x.date))}</b>${lsn.pill(id, x.date)}</td><td data-l="Sabqi">${plab(x,'sabqi') ? esc(plab(x,'sabqi')) : esc(PT.words(x.sabqi))}<br><span class="muted">${gtxt(x.sabqiGrade)}</span></td>
   <td data-l="Sabaq">${plab(x,'sabaq') ? esc(plab(x,'sabaq')) + (x.sabaqPara ? ' <span class="muted">(Para ' + esc(x.sabaqPara) + ')</span>' : '') : (x.sabaqPara?'Para '+esc(x.sabaqPara)+'<br>':'') + esc(PT.words(x.sabaq))}${x.lines?'<br><span class="muted">'+esc(x.lines)+' lines · '+gtxt(x.sabaqGrade)+'</span>':''}</td>
   <td data-l="Manzil">${plab(x,'manzil') ? esc(plab(x,'manzil')) : esc(PT.words(x.manzil))}<br><span class="muted">${gtxt(x.manzilGrade)}</span></td><td data-l="Tarjama">${plab(x,'tarjama') ? esc(plab(x,'tarjama')) : esc(PT.words(x.tarjama))}<br><span class="muted">${gtxt(x.tarjamaGrade)}</span></td>
   <td data-l="Calligraphy">${x.writingDone ? '✓ ' + gtxt(x.writingGrade) : x.writingDone === false ? 'Not done' : '–'}</td>
   <td data-l="Mistakes">${esc(x.mistakes ?? '')}${x.atkan?'<br><span class="muted">'+esc(x.atkan)+' stops</span>':''}</td>
   <td data-l="Remarks">${esc(x.remarks||'')}</td>${canLog?`<td><button class="sm" data-a="editRecord" data-id="${esc(id)}" data-date="${esc(x.date)}">Edit</button></td>`:''}</tr>`).join('')}</tbody></table>`;
const SHOWALL = new Set();
const DAY = { present:'present', leave:'on leave', absent:'absent', off:'holiday', none:'the register was not filled', today:'the register is not filled yet', pre:'before joining' };

/* ---------- choices of period (Day / Week / Month, Year / Month / Week) ---------- */
const seg = (key, opts, cur) => `<div class="seg">${opts.map(([v, t]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-seg="${key}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
const addDays = (ds, n) => { const d = parseD(ds); d.setDate(d.getDate() + n); return ymd(d); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* One day's or one period's numbers, from the register (and the Quran pen marks
   when a count was not typed in). */
function tally(rows, marks){
  const pres = rows.filter(x => x.status === 'present');
  const mk = (d, kind) => marks.filter(m => m.date === d && m.kind === kind).length;
  const cnt = (x, f, kind) => x[f] != null ? +x[f] : marks.some(m => m.date === x.date) ? mk(x.date, kind) : null;
  const sum = a => a.filter(v => v != null).reduce((q, v) => q + v, 0);
  const g = k => avg(pres.map(x => num(x[k])));
  const did = k => pres.filter(x => num(x[k]) != null).length;
  return { pres, n: pres.length, leave: rows.filter(x => x.status === 'leave').length, absent: rows.filter(x => x.status === 'absent').length,
    lines: sum(pres.map(x => num(x.lines))), paras: [...new Set(pres.map(x => +x.sabaqPara).filter(Boolean))].sort((a,b) => a-b),
    sabaq: g('sabaqGrade'), sabqi: g('sabqiGrade'), manzil: g('manzilGrade'), tarjama: g('tarjamaGrade'), cal: avg(pres.map(x => gOf(x, 'cal'))),
    sabqiN: did('sabqiGrade'), manzilN: did('manzilGrade'), tarjamaN: pres.filter(x => x.tarjama || num(x.tarjamaGrade) != null).length,
    wrote: pres.filter(x => x.writingDone).length, did: Object.fromEntries(ACT.map(([k]) => [k, pres.filter(x => didAct(x, k)).length])),
    // the pens add tajweed marks to the day's mistakes, so take them out where they are counted on their own
    mis: sum(pres.map(x => { const v = cnt(x, 'mistakes', 'mistake'); return v != null && x.mistakes != null && x.tajweed == null ? Math.max(0, v - mk(x.date, 'tajweed')) : v; })), atk: sum(pres.map(x => cnt(x, 'atkan', 'atkan'))), taj: sum(pres.map(x => cnt(x, 'tajweed', 'tajweed'))) };
}
/* What to work on, worked out from the numbers, the weakest first.
   used: the parts this student does at all, so a part that was never taught is not called weak. */
const HOME = {
  sabaq:'Read the new lesson aloud 10 times while looking, then 5 times from memory.',
  sabqi:"Listen to the last few days' lessons together every day before starting the new one.",
  manzil:'Read a fixed portion of the older paras every day, so they are not forgotten.',
  tarjama:'Ask for the meaning of today\'s sabaq in their own words.',
  cal:'Set aside 10 quiet minutes to write the sabaq neatly.' };
function focus(t, used){
  const out = [], per = v => v / t.n, add = (score, k, icon, name, why, home) => out.push({ score, k, icon, name, why, home });
  const gone = t.absent / (t.n + t.absent); // a day or two in a long time is nothing to worry about
  if (gone >= .1) add(6 * gone, 'days', 'calendar', 'Attendance', `Missed ${plural(t.absent, 'class day')}`, 'Coming every class day keeps the new lesson fresh.');
  if (!t.n) return out;
  for (const [k, name] of ACT) { if (!used(k)) continue;
    const g = t[k], d = t.did[k], miss = 1 - d / t.n;
    if ((g != null && g < 2.5) || miss >= .2) add((g != null ? Math.max(0, 3 - g) * 1.5 : 0) + miss * (k === 'tarjama' || k === 'cal' ? 1 : 2), k, k, name, [g != null && g < 2.5 ? t.n === 1 ? gword(g) : `${gword(g)} on average` : '', miss ? t.n === 1 ? 'Not done' : `Done on ${d} of ${t.n} days` : ''].filter(Boolean).join('. ') , HOME[k]); }
  const each = (v, one) => t.n === 1 ? plural(v, one) + ' in this lesson' : `${plural(v, one)} in ${t.n} lessons`;
  if (per(t.mis) >= 2) add(per(t.mis) * .5, 'mistake', 'cross', 'Mistakes', each(t.mis, 'mistake'), 'Repeat the marked words slowly every day until they are clean.');
  if (per(t.atk) >= (t.n === 1 ? 2 : 1)) add(per(t.atk) * .5, 'atkan', 'pause', 'Stops (atkan)', each(t.atk, 'stop'), 'Join the word before and the word after each stop, and read across it 5 times.');
  if (per(t.taj) >= .5) add(per(t.taj) * .6, 'tajweed', 'mic', 'Tajweed', each(t.taj, 'tajweed mistake'), 'Listen to the qari in the Quran section and repeat the marked words after him.');
  return out.sort((x, y) => y.score - x.score).slice(0, 3);
}
/* The whole period as one grade from 1 to 4. A part that was missed pulls it down. */
const overall = (t, used) => avg(ACT.map(([k]) => { if (!used(k)) return null; const share = t.did[k] / t.n; return (t[k] ?? 3) * share + 1 - share; }).filter(v => v != null));
/* Quran pen marks for a student, loaded once. */
const MK = {};
function marksFor(sid){
  if (!quranOn()) return [];
  if (!MK[sid]) { MK[sid] = { list: [], busy: true };
    const since = addDays(today(), -60);
    sb.from('recitations').select('*,word_marks(surah,ayah,word,page,kind)').eq('student_id', sid).gte('lesson_date', since).then(({ data, error }) => {
      if (error) { MK[sid].busy = false; MK[sid].failed = true; return; }
      const list = lsn.counted(data || []).flatMap(r => (r.word_marks || []).map(m => ({ ...m, date: r.lesson_date, session: r.session })));
      MK[sid] = { list, busy: false, heard: new Set((data || []).filter(r => r.session === 'sabaq').map(r => r.lesson_date)) }; render(); }, () => { MK[sid].busy = false; });
  }
  return MK[sid].list;
}
/* The counts, each a link to its words. Counts typed in the register have no words behind them, so say so. */
function countsHtml(sid, t, marks){
  const kinds = [['mistake', t.mis, 'mistakes'], ['atkan', t.atk, 'atkan (stops)'], ['tajweed', t.taj, 'tajweed']], total = t.mis + t.atk + t.taj, n = marks.length;
  const fam = isS() || isPa(), box = ([k, v, name]) => { const some = marks.some(m => m.kind === k), body = `<b>${v}</b><span>${name}</span>`;
    return some || (v && quranOn()) ? `<button type="button" class="p-${k}" ${some ? `data-words="${k}"` : `data-a="noWords" data-v="${k}" data-id="${esc(sid)}"`} data-sid="${esc(sid)}">${body}<em>${fam ? 'Practise' : 'See them'} ›</em></button>` : `<div class="p-${k}">${body}</div>`; };
  const who = isT() ? 'To show the words, listen to the student in the Quran section and mark them with the pens.' : 'When the teacher marks words with the pens in the Quran, they appear here to practise.';
  const say = !quranOn() || MK[sid]?.busy || MK[sid]?.failed || !total || n >= total ? '' : n ? `The exact word is marked for ${n} of these ${total}. The rest were entered in the register as a number only.` : `These were entered in the register as numbers only, so the app does not know which words they were. ${who}`;
  return `<div class="minis pen">${kinds.map(box).join('')}</div>${say ? `<p class="note">${say}</p>` : ''}`;
}
const parasTxt = t => t.paras.length ? ` in Para ${t.paras.join(', ')}` : '';

/* Daily / weekly / monthly summary, in the academy's own words */
function summaryCard(s, r){
  const first = (s.name || '').split(' ')[0], F = esc(first), mode = ['day','week','month','all'].includes(ui.sumMode) ? ui.sumMode : 'week';
  const allMarks = marksFor(s.id);
  let rows, marks, head, title;
  if (mode === 'day') {
    const lastLesson = r.length ? r[r.length - 1].date : today(), day = ui.sumDay && ui.sumDay <= today() ? ui.sumDay : lastLesson;
    rows = r.filter(x => x.date === day); marks = allMarks.filter(m => m.date === day);
    title = `<div class="daynav"><button type="button" class="sm" data-sumday="${addDays(day, -1)}" aria-label="Day before">‹</button><b>${day === today() ? 'Today' : esc(nice(day))}</b><button type="button" class="sm" data-sumday="${addDays(day, 1)}" ${day >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div>`;
    const x = rows[0], t = tally(rows, marks);
    if (!x) head = isOffDay(day) ? `${F} had no class this day (weekly off or holiday).` : `Nothing was recorded for ${F} on this day yet.`;
    else if (x.status !== 'present') head = `${F} was ${x.status === 'leave' ? 'on approved leave' : 'absent'} this day.`;
    else { const pl = k => plab(x, k) ? ` (${esc(plab(x, k))})` : '';
      head = `${F} was present. Sabaq: <b>${plural(t.lines, 'new line')}</b>${plab(x,'sabaq') ? ', ' + esc(plab(x,'sabaq')) : parasTxt(t)}${t.sabaq != null ? ' (recitation: ' + gword(t.sabaq).toLowerCase() + ')' : ''}. Sabqi${pl('sabqi')} was <b>${gword(t.sabqi).toLowerCase()}</b> and manzil${pl('manzil')} was <b>${gword(t.manzil).toLowerCase()}</b>. Tarjama ${t.tarjamaN ? 'was done' : 'was not done'}${t.tarjama != null ? ` (${gword(t.tarjama).toLowerCase()})` : ''}, and the Quran calligraphy of the sabaq ${t.wrote ? 'was done' : 'was not done'}. Mistakes <b>${t.mis}</b>, atkan <b>${t.atk}</b>, tajweed <b>${t.taj}</b>.`; }
    return summaryBody(s, mode, title, head, x && x.status === 'present' ? t : null, marks, x, null);
  }
  const days = mode === 'week' ? 7 : 30, from = mode === 'all' ? r[0]?.date || today() : addDays(today(), -(days - 1)), span = mode === 'week' ? 'the last 7 days' : mode === 'month' ? 'the last 30 days' : `all lessons since ${longDay(from)}`;
  rows = r.filter(x => x.date >= from); marks = allMarks.filter(m => m.date >= from);
  let classDays = 0; for (let d = from; d <= today(); d = addDays(d, 1)) if (r.some(x => x.date === d) ? !r.some(x => x.date === d && x.status === 'holiday') : !isOffDay(d)) classDays++;
  const t = tally(rows, marks), per = v => t.n ? f1(v / t.n) : '0';
  t.classDays = classDays;
  t.spans = Object.fromEntries(PS.map(([k]) => [k, PT.span(t.pres.map(x => x.portions?.[k]))]));
  const spanTxt = k => t.spans[k] ? ` (${esc(PT.label(t.spans[k]))})` : '';
  title = '';
  if (!r.length) head = `No lessons yet for ${F}.`;
  else if (!rows.length) head = `No lessons were recorded for ${F} in ${span}.`;
  else head = `In ${span} ${F} was present <b>${t.n} of ${classDays}</b> days${t.leave ? ` (${t.leave} on leave)` : ''}${t.absent ? ` and missed <b>${t.absent}</b>` : ''}. Sabaq: <b>${plural(t.lines, 'new line')}</b> memorised${t.spans.sabaq ? ', ' + esc(PT.label(t.spans.sabaq)) : parasTxt(t)}${t.sabaq != null ? ' (recitation: ' + gword(t.sabaq).toLowerCase() + ' on average)' : ''}. Sabqi${spanTxt('sabqi')} was <b>${gword(t.sabqi).toLowerCase()}</b> (done ${t.sabqiN} of ${t.n} days) and manzil${spanTxt('manzil')} was <b>${gword(t.manzil).toLowerCase()}</b> (done ${t.manzilN} of ${t.n} days). Tarjama of the sabaq was done on <b>${t.tarjamaN} of ${t.n}</b> days and the Quran calligraphy of the sabaq on <b>${t.wrote} of ${t.n}</b> days. Mistakes <b>${t.mis}</b>, atkan <b>${t.atk}</b> and tajweed mistakes <b>${t.taj}</b> (about ${per(t.mis + t.atk + t.taj)} a lesson).`;
  const b0 = addDays(from, -days), prev = mode === 'all' ? null : tally(r.filter(x => x.date >= b0 && x.date < from), allMarks.filter(m => m.date >= b0 && m.date < from));
  return summaryBody(s, mode, title, head, rows.length ? t : null, marks, null, prev?.n ? prev : null);
}
/* is a date inside the day, week or month chosen at the top of the page */
function inPeriod(r, mode){
  const from = mode === 'day' ? (ui.sumDay && ui.sumDay <= today() ? ui.sumDay : r.at(-1)?.date || today()) : mode === 'month' ? addDays(today(), -29) : mode === 'all' ? '' : addDays(today(), -6);
  return d => mode === 'day' ? d === from : d >= from;
}
/* The page for parents, one idea on each card: how it is going, what to work on at home,
   the three numbers that matter, then the five parts of a lesson. prev is the period before, to compare with. */
function summaryBody(s, mode, title, head, t, marks, x, prev){
  const r = D.lessons[s.id], id = esc(s.id), first = esc((s.name || '').split(' ')[0]), unit = { day:'lesson', week:'week', month:'month' }[mode];
  const used = k => r.some(y => didAct(y, k)), before = `the ${unit} before`;
  const top = `<div class="ptop"><h2>${isS() ? 'How you are doing' : `How ${first} is doing`}</h2>${seg('sumMode', [['day','Day'],['week','Week'],['month','Month'],['all','All']], mode)}</div>${title}`;
  const inn = inPeriod(r, mode), boss = quranOn() ? lsn.card(s, inn, mode) : '';
  const words = `<details class="inw"><summary>Read it in words</summary><p class="summary">${head}${quranOn() ? lsn.say(s.id, inn) : ''}</p></details>`;
  if (!t || !t.n) return `${top}<div class="card"><p class="summary" style="margin:0">${head}</p>${mode === 'week' ? `<div style="margin-top:20px">${dayDots(s, r)}</div>` : ''}</div>${boss}`;
  const f = focus(t, used), g = mode === 'week' ? hifzGoal(s.id, r, 31) : {}, per = q => (q.mis + q.atk + q.taj) / q.n, fam = isS() || isPa();
  const change = (now, was, tol, up, down) => !prev || now == null || was == null ? '' : Math.abs(now - was) < tol ? `Same as ${before}` : now > was ? up : down;
  const lines = !prev ? '' : t.lines === prev.lines ? `Same as ${before}` : `${Math.abs(t.lines - prev.lines)} ${t.lines > prev.lines ? 'more' : 'fewer'} than ${before}`;
  const pgs = Math.round(t.lines / LINES * 2) / 2, days = t.classDays;
  const stats = `<div class="facts">
   <div class="card k-days"><p class="lbl">${chip('calendar')}Attendance</p>${x ? '<b class="num">Present</b>' : `<b class="num">${t.n}<small> of ${days} days</small></b>${mode === 'week' ? dayDots(s, r) : `<div class="track"><i style="width:${Math.min(100, t.n / days * 100)}%"></i></div><p class="sub">${[t.leave ? `${t.leave} on leave` : '', t.absent ? `${t.absent} absent` : ''].filter(Boolean).join(', ') || 'No day missed'}</p>`}`}</div>
   <div class="card k-sabaq"><p class="lbl">${chip('sabaq')}Newly memorised</p><b class="num">${t.lines}<small> ${t.lines === 1 ? 'line' : 'lines'}</small></b><p class="sub">${pgs >= 1 ? `About ${pgs === 1 ? '1 page' : `${pgs} pages`} of the Quran` : 'Less than a page of the Quran'}${lines ? `<br>${lines}` : ''}</p>${g.usual ? g.week >= g.usual ? `<button type="button" class="met" data-a="shareGoal" data-id="${id}">${pic.ic('star')}Weekly goal reached. Share</button>` : `<p class="sub">${plural(g.usual - g.week, 'more line')} to the weekly goal</p>` : ''}</div>
   <div class="card k-slips"><p class="lbl">${chip('cross')}Mistakes and stops</p><b class="num">${x ? per(t) : f1(per(t))}<small> ${x ? 'in this lesson' : 'in each lesson'}</small></b><p class="sub">Fewer is better${prev ? `<br>${change(per(t), per(prev), .3, `More than ${before}`, `Fewer than ${before}`)} (${f1(per(prev))})` : ''}</p></div></div>`;
  const parts = `<h3 class="sec">The five parts of the lesson</h3><div class="parts">${ACT.map(([k, name, help]) => { const d = t.did[k], v = t[k], w = v != null ? gword(v) : d ? 'Done' : used(k) ? 'Not done' : 'Not started yet', weak = used(k) && (v != null ? v < 2.5 : !d);
    return `<button type="button" class="card part k-${k}" data-a="act" data-v="${k}" data-id="${id}">${chip(k)}<span class="pn"><b>${name}</b><small>${help}</small></span><span class="pg${weak ? ' weak' : ''}">${w}</span>${lvl(v, d)}<span class="sub">${x ? esc(k === 'cal' || !d ? '' : whereOf(x, k)) : [used(k) ? 1 - d / t.n >= .2 ? `<b class="weak">Missed on ${t.n - d} of ${t.n} days</b>` : `Done on ${d} of ${t.n} days` : '', d ? change(v, prev?.[k], .3, `Better than ${before}`, `Lower than ${before}`) : ''].filter(Boolean).join('<i> · </i><br>')}</span></button>`; }).join('')}</div>`;
  return `${top}${verdictCard(t, used, f, unit, words)}${boss}${focusCards(s.id, f, marks, mode === 'day' ? 'Practise this at home' : 'Focus on this at home', fam)}${stats}${parts}`;
}
const chip = k => `<span class="chp">${pic.ic(k)}</span>`;
/* one sentence and a four-step scale: how it went, what is strongest, what needs care */
const VERDICT = { Excellent:['An excellent','very well'], Good:['A good','well'], Average:['An average','fairly well'], 'Needs help':['A difficult','with some difficulty'] };
function verdictText(t, used, f, unit){
  const o = overall(t, used) ?? 3, w = gword(o), strong = ACT.filter(([k]) => used(k) && (t[k] ?? 0) >= 2.5 && !f.some(y => y.k === k)).sort((p, q) => t[q[0]] - t[p[0]]).slice(0, 2).map(p => p[1]);
  return { w, big: unit ? `${VERDICT[w][0]} ${unit}` : `Doing ${VERDICT[w][1]} overall`, strong: strong.length ? `<b>${strong.join('</b> and <b>')}</b> ${strong.length > 1 ? 'are' : 'is'} going best.` : '', care: f.length ? `<b>${f[0].name}</b> ${/s( \(|$)/.test(f[0].name) ? 'need' : 'needs'} the most attention.` : 'Keep the same routine.' };
}
const scale = w => `<div class="scale" aria-hidden="true">${['Needs help','Average','Good','Excellent'].map((n, i) => `<span class="s${i}${n === w ? ' on' : ''}"><i></i>${n}</span>`).join('')}</div>`;
function verdictCard(t, used, f, unit, words){
  const v = verdictText(t, used, f, unit);
  return `<div class="card vcard"><div><h3>${v.big}</h3><p>${v.strong} ${v.care}</p></div>${scale(v.w)}${words}</div>`;
}
/* at most three weak areas: what it is, how we know, and one thing to do at home */
function focusCards(sid, f, marks, title, fam){
  const id = esc(sid); if (!f.length) return '';
  return `<h3 class="sec">${title}</h3><div class="foc n${f.length}">${f.map((y, i) => { const some = marks.some(m => m.kind === y.k), part = ACT.some(a => a[0] === y.k);
    return `<div class="card fcard"><p class="lbl">${chip(y.icon)}<span><b>${y.name}</b><small>${y.why}</small></span>${!i && f.length > 1 ? '<em>Start here</em>' : ''}</p><p class="todo">${y.home}</p>${some ? `<button type="button" data-words="${y.k}" data-sid="${id}">${fam ? 'Practise the words' : 'See the words'}</button>` : part ? `<button type="button" data-a="act" data-v="${y.k}" data-id="${id}">See how it went</button>` : y.k === 'days' ? '<button type="button" data-a="stab" data-v="lessons">See the calendar</button>' : quranOn() ? `<button type="button" data-go="q-${id}">Open the Quran</button>` : ''}</div>`; }).join('')}</div>`;
}
/* Where the mistakes are: the marked pages in small, with the words in the colours of the pens */
function marksCard(s, r){
  const all = marksFor(s.id), mode = ui.sumMode, sid = esc(s.id), inn = inPeriod(r, mode), marks = all.filter(m => inn(m.date)), t = tally(r.filter(x => inn(x.date)), marks); if (!t.n) return '';
  const by = {}; for (const m of marks) ((by[m.page] ||= {})[m.surah + ':' + m.ayah + ':' + m.word] ||= m.kind);
  const pgs = Object.entries(by).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length).slice(0, 3);
  return `<div class="card"><h3>Where the mistakes are</h3>${countsHtml(s.id, t, marks)}
   ${pgs.length ? `<div class="qms">${pgs.map(([p, h]) => { const lay = mz.lay(+p), n = Object.keys(h).length; return `<button type="button" data-word="${Object.keys(h).join(' ')}" data-page="${p}" data-sid="${sid}">${lay ? pic.mini(lay, h) : '<i class="qmini"></i>'}<b>Page ${mz.pageNo(p)}</b><span>${plural(n, 'word')}</span></button>`; }).join('')}</div>
   <p class="wact"><button type="button" class="pri" data-words="all" data-sid="${sid}">${canHear() ? 'See the words or start a test' : isP() ? 'See the marked words' : 'Practise these words'}</button></p>` : ''}</div>`;
}
/* A month of lessons. Colour says how each day went, for the whole lesson or for one part of it.
   A part that was weak or missed puts its small icon on the day, so weak days can be found without opening them. */
const gradeCol = g => g < 2.5 ? 1 : g >= 3.5 ? 3 : 2;
function dayMark(x, k, used){
  if (k !== 'all') return { c: didAct(x, k) ? gradeCol(gOf(x, k) ?? 4) : 0, weak: [] };
  const weak = ACT.filter(([a]) => used(a) && (gOf(x, a) != null ? gOf(x, a) < 2.5 : !didAct(x, a))).map(a => a[0]);
  // one missed tarjama or calligraphy shows its icon only. More than that, or a weak or missed hifz part, is a day to look at.
  return { c: weak.length > 1 || weak.some(a => ['sabaq','sabqi','manzil'].includes(a) || didAct(x, a)) ? 1 : dayQ(x) === 3 ? 3 : 2, weak };
}
function lessonsView(s, r, canLog){
  const id = esc(s.id), m = /^\d{4}-\d\d$/.test(ui.calM || '') && ui.calM <= today().slice(0, 7) ? ui.calM : today().slice(0, 7), d1 = parseD(m + '-01'), n = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate(), mv = k => ymd(new Date(d1.getFullYear(), d1.getMonth() + k, 1)).slice(0, 7);
  const part = ACT.some(a => a[0] === ui.calK) ? ui.calK : 'all', name = ACT.find(a => a[0] === part)?.[1], used = k => r.some(y => didAct(y, k));
  const wide = matchMedia('(min-width:900px)').matches, inMo = r.filter(x => x.date.startsWith(m)), sel = wide ? (ui.calDay || '').startsWith(m) && ui.calDay <= today() ? ui.calDay : (inMo.filter(x => x.status === 'present').at(-1) || inMo.at(-1))?.date : '';
  let blank = 0; const boss = ds => quranOn() && lsn.on(s.id, ds);
  const cells = Array.from({ length:n }, (_, i) => { const ds = `${m}-${String(i + 1).padStart(2, '0')}`; if (ds > today()) return `<span class="cd fut">${i + 1}</span>`;
    const k = dayState(s, r, ds), x = r.find(y => y.date === ds), d = k === 'present' ? dayMark(x, part, used) : null; if (k === 'none') blank++;
    const say = d ? d.weak.length ? 'to look at: ' + d.weak.map(w => ACT.find(q => q[0] === w)[1]).join(', ') : ['not done','weak','good','excellent'][d.c] : DAY[k];
    return `<button type="button" class="cd ${d ? 'c' + d.c : 's-' + k} ${ds === sel ? 'sel' : ''}" data-a="day" data-id="${id}" data-date="${ds}" aria-label="${esc(nice(ds))}: ${esc(say)}${boss(ds) ? ', heard by the principal' : ''}"${ds === sel ? ' aria-current="date"' : ''}><span>${i + 1}</span>${d?.weak.length ? pic.ic(d.weak[0]) : k === 'leave' || k === 'absent' ? pic.ic(DICON[k]) : ''}${boss(ds) ? `<i class="pst">${pic.ic('star')}</i>` : ''}</button>`; });
  const cnt = k => inMo.filter(x => x.status === k).length, pres = inMo.filter(x => x.status === 'present');
  const look = pres.map(x => ({ x, d: dayMark(x, part, used) })).filter(y => y.d.c < 2 || y.d.weak.length).reverse();
  const how = (x, k) => `${ACT.find(a => a[0] === k)[1]} ${didAct(x, k) ? (gOf(x, k) < 1.5 ? 'was weak' : 'was average') : 'not done'}`;
  const week = seg('calK', [['all','Whole lesson'], ...ACT.filter(([k]) => used(k)).map(([k, t]) => [k, t])], part);
  return `<div class="ptop"><h2>${d1.toLocaleDateString('en-GB', { month:'long', year:'numeric' })}</h2><div class="mvs"><button type="button" data-seg="calM" data-v="${mv(-1)}" ${r[0] && m > r[0].date.slice(0, 7) ? '' : 'disabled'} aria-label="Month before">‹</button><button type="button" data-seg="calM" data-v="${mv(1)}" ${m >= today().slice(0, 7) ? 'disabled' : ''} aria-label="Next month">›</button></div></div>${week}
  <div class="lcols"><div class="stackv"><div class="card calc k-${part === 'all' ? 'sabaq' : part}"><div class="cgrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => `<small>${d}</small>`).join('')}${'<i></i>'.repeat((d1.getDay() + 6) % 7)}${cells.join('')}</div>
    <div class="ckey"><span><i class="c3"></i>Excellent</span><span><i class="c2"></i>Good</span><span><i class="c1"></i>${part === 'all' ? 'Look at this day' : 'Weak or average'}</span>${part === 'all' ? '' : '<span><i class="c0"></i>Not done</span>'}${inMo.some(x => boss(x.date)) ? `<span><i class="pst">${pic.ic('star')}</i>Heard by the principal</span>` : ''}</div>
    <p class="note">${part === 'all' ? 'A small icon is the part of the lesson that was weak or missed. ' : ''}Grey numbers are holidays.</p></div>
   <div class="facts f4">${[['Present', cnt('present'), 'tick', 'days'], ['On leave', cnt('leave'), 'hand', 'days'], ['Absent', cnt('absent'), 'cross', 'slips'], ['Not filled', blank, 'calendar', 'days']].map(([t, v, i, c]) => `<div class="card k-${v && c}">${chip(i)}<div><b class="num">${v}</b><p class="sub">${t}</p></div></div>`).join('')}</div>
   <div class="card look"><h3>${name ? `${name}: days` : 'Days'} to look at again</h3>${look.length ? look.slice(0, 5).map(({ x, d }) => `<button type="button" data-a="day" data-id="${id}" data-date="${x.date}">${chip(part === 'all' ? d.weak[0] || 'sabaq' : part)}<span><b>${esc(nice(x.date))}</b><small>${part === 'all' ? d.weak.map(k => how(x, k)).join(', ') || 'Several parts could be better' : how(x, part)}</small></span></button>`).join('') + (look.length > 5 ? `<p class="note">And ${plural(look.length - 5, 'more day')}, marked in the calendar.</p>` : '') : `<p class="summary" style="margin:0">${pres.length ? 'None this month. Ma sha Allah!' : 'No lessons this month yet.'}</p>`}</div></div>
   ${sel ? `<div class="card dayc">${dayBody(s.id, sel)}</div>` : ''}</div>
  ${r.length && ui.lesList ? `<div class="scroll">${lessonTable(s.id, r, canLog)}</div>${r.length > 20 && !SHOWALL.has(s.id) ? `<p><button data-a="showAll" data-id="${id}">Show all ${r.length} days</button></p>` : ''}` : ''}
  ${r.length ? `<p style="margin:0"><button data-seg="lesList" data-v="${ui.lesList ? '' : '1'}">${ui.lesList ? 'Hide the list' : 'Show every lesson as a list'}</button></p>` : ''}`;
}
/* ---------- details behind a tap ---------- */
function sheet(html, quiet){ dlg.innerHTML = `<form method="dialog" class="sheet">${html}<div class="acts"><button class="${quiet ? '' : 'pri'}" autofocus>Close</button></div></form>`; dlg.showModal(); dlg.scrollTop = 0; }
const whereOf = (x, k) => k === 'cal' ? (x.writingDone ? 'Done' : 'Not done') : plab(x, k) || [k === 'sabaq' && x.sabaqPara ? 'Para ' + x.sabaqPara : '', PT.words(x[k])].filter(Boolean).join(' · ') || (didAct(x, k) ? '' : 'Not done');
function dayBody(id, ds){
  const s = stu(id), r = D.lessons[id] || [], x = r.find(y => y.date === ds), k = dayState(s, r, ds), staff = isP() || isT(), mk = marksFor(id).filter(m => m.date === ds);
  const used = a => r.some(y => didAct(y, a)), t = x && k === 'present' ? tally([x], mk) : null, v = t && verdictText(t, used, focus(t, used), 'lesson');
  return `<div class="full dhead"><h3>${esc(nice(ds))}</h3>${v ? `<span class="v-${v.w.split(' ')[0]}">${v.big}</span>` : ''}</div>${v ? `<div class="full acl">${ACT.filter(([a]) => used(a)).map(([a, name, help]) => { const g = gOf(x, a), d = didAct(x, a); return `<div class="k-${a}">${chip(a)}<p><b>${name}</b><span class="muted">${esc(d && a !== 'cal' && whereOf(x, a) || help)}${a === 'sabaq' && x.lines ? `<br>${plural(+x.lines, 'new line')}` : ''}</span></p><em class="${!d || g < 2.5 && g != null ? 'weak' : ''}">${lvl(g, d)}${g != null ? gword(g) : d ? 'Done' : 'Not done'}</em></div>`; }).join('')}</div>
   ${staff ? paraWarn(x.sabaqPara, x.portions?.sabaq, x.sabaq) : ''}
   <div class="full shPen">${countsHtml(id, tally([x], mk), mk)}</div>` : `<p class="full summary">${{ off:'Holiday. There was no class.', leave:'On leave.', absent:'Absent.', none:'The teacher has not filled the register for this day.', today:"Today's register is not filled yet.", pre:'Before joining the academy.' }[k]}</p>`}
   ${quranOn() ? lsn.inDay(id, ds) : ''}
   ${x?.remarks ? `<div class="note1 full" style="margin:0"><span class="nd">Teacher's remark</span><p>${esc(x.remarks)}</p></div>` : ''}${staff && x ? `<button type="button" class="full" data-a="editRecord" data-id="${esc(id)}" data-date="${ds}">Edit this lesson</button>` : ''}`;
}
function daySheet(id, ds){
  sheet(dayBody(id, ds));
  dlg.querySelector('.sheet').onclick = e => { const w = e.target.closest('[data-words],[data-word],[data-a]'); if (!w) return; dlg.close(); if (w.dataset.word) mz.openAt(id, +w.dataset.page, w.dataset.word.split(' ')); else if (w.dataset.words) words.open(id, w.dataset.words); else if (w.dataset.a === 'editRecord') recordForm(id, ds); else noWordsSheet(id, w.dataset.v); };
}
/* The chosen para does not hold the surah or the ayat. A warning only: the lesson can still be saved. */
function paraWarn(para, portion, text, fix){
  const at = para && PT.ready() ? PT.paras(PT.ok(portion) ? portion : PT.typed(text)) : null; if (!at || (+para >= at[0] && +para <= at[1])) return '';
  const what = PT.ok(portion) ? PT.label(portion, true) : PT.words(text);
  return `<div class="pwarn full" role="status"><span>${esc(what)} is in ${at[0] === at[1] ? `Para ${at[0]}` : `Paras ${at[0]} to ${at[1]}`}, not Para ${esc(para)}. Please check.</span>${fix ? `<button type="button" class="sm" ${fix} data-v="${at[0]}">Use Para ${at[0]}</button>` : ''}</div>`;
}
/* a count that was typed in the register has no words behind it: say so, and offer the page to practise instead */
function noWordsSheet(id, k){
  const x = (D.lessons[id] || []).filter(y => y.status === 'present' && PT.ready() && PT.ok(y.portions?.sabaq)).at(-1), pg = x && PT.pageOf(x.portions.sabaq.to);
  sheet(`<h3>${{ mistake:'Mistakes', atkan:'Atkan (stops)', tajweed:'Tajweed' }[k]}</h3><p class="full summary">The teacher wrote these as a number, so the app does not know which words they were. ${isT() ? 'Mark the words with the pens in the Quran while listening, and they can be practised here.' : 'When the teacher marks the words in the Quran, you can practise each one here.'}</p>
   <button type="button" class="full pri" id="shQ">${pg ? `Practise the latest sabaq, page ${PT.printed(pg)}` : 'Open the Quran to practise'}</button>`, true);
  $('#shQ').onclick = () => { dlg.close(); if (pg) mz.openAt(id, pg, []); else location.hash = 'q-' + id; };
}
function actSheet(id, k){
  const r = (D.lessons[id] || []).filter(x => x.status === 'present'), [, name, help] = ACT.find(a => a[0] === k), last = r.slice(-14), v = a => avg(a.map(x => gOf(x, k))), week = r.filter(x => x.date >= addDays(today(), -6)), month = r.filter(x => x.date >= addDays(today(), -29));
  sheet(`<h3 class="sht">${pic.ic(k)}${name}</h3><p class="full muted" style="margin:-10px 0 0">${help}</p>
   <div class="full acts3">${[['Last 7 days', week], ['Last 30 days', month], ['All lessons', r]].map(([t, a]) => { const d = a.filter(x => didAct(x, k)).length; return `<div><span class="muted">${t}</span><b>${d}<small> of ${a.length}</small></b>${lvl(v(a), d)}<span>${v(a) != null ? gword(v(a)) : d ? 'Done' : 'Not done'}</span></div>`; }).join('')}</div>
   <p class="full ptitle" style="margin:4px 0 0">Last ${plural(last.length, 'lesson')} <span class="muted">(taller is better)</span></p>
   <div class="full gcols">${last.map(x => `<i class="${gOf(x, k) === 1 ? 'low' : ''}" style="height:${gOf(x, k) != null ? gOf(x, k) * 25 : didAct(x, k) ? 100 : 4}%" title="${esc(nice(x.date))}: ${didAct(x, k) ? gword(gOf(x, k) ?? 4) : 'Not done'}"></i>`).join('')}</div>
   <div class="full wh">${last.slice(-7).reverse().map(x => `<div><b>${esc(nice(x.date))}</b><span>${esc(whereOf(x, k))}${k === 'sabaq' && x.lines ? `, ${plural(+x.lines, 'line')}` : ''}</span></div>`).join('')}</div>`);
}
function paraSheet(id){
  const s = stu(id), done = +s.paras_done || 0, r = (D.lessons[id] || []).filter(x => x.status === 'present'), cur = r.at(-1)?.sabaqPara ? +r.at(-1).sabaqPara : done + 1, g = hifzGoal(id, r, cur).para, rev = {};
  for (const x of r) { const p = x.portions?.manzil; if (PT.ready() && PT.ok(p)) for (let n = PT.paraOf(PT.pageOf(p.from)); n <= PT.paraOf(PT.pageOf(p.to)); n++) rev[n] = x.date; else { const m = /para\s*(\d+)/i.exec(x.manzil || ''); if (m) rev[+m[1]] = x.date; } }
  const ago = d => Math.round((parseD(today()) - parseD(d)) / 864e5);
  sheet(`<h3>The 30 paras</h3><div class="full pmap">${Array.from({ length:30 }, (_, i) => { const n = i + 1, c = n <= done ? 'd' : n === cur ? 'c' : '', a = rev[n] ? ago(rev[n]) : null; return `<div class="${c}" style="--p:${c === 'c' && g ? g.at / g.pages * 100 : 0}%"><b>${n}</b>${c === 'd' && a != null ? `<small class="${a > 14 ? 'stale' : ''}">${a ? a + 'd' : 'today'}</small>` : ''}</div>`; }).join('')}</div>
   <div class="full key" style="margin:0"><span><i style="background:var(--lit)"></i>Memorised (${done})</span>${cur <= 30 ? `<span><i style="background:linear-gradient(0deg,var(--lit) 45%,var(--soft) 45%)"></i>Learning now</span>` : ''}<span><i style="background:var(--soft)"></i>Still to come</span></div>
   ${Object.keys(rev).length ? '<p class="full note" style="margin:0">The small number is how many days ago the para was last read in manzil. Orange means more than 14 days.</p>' : ''}`);
}

/* ---------- progress over time: Year / Month / Week ---------- */
function buckets(r, mode){
  const t = parseD(today()), out = [];
  if (mode === 'week') for (let w = 7; w >= 0; w--) { const end = new Date(t); end.setDate(t.getDate() - w*7); const st = new Date(end); st.setDate(end.getDate() - 6);
    out.push({ a: ymd(st), b: ymd(end), now: w === 0, label: w === 0 ? 'This week' : w === 1 ? 'Last week' : st.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) }); }
  else if (mode === 'month') for (let m = 11; m >= 0; m--) { const st = new Date(t.getFullYear(), t.getMonth() - m, 1), end = new Date(st.getFullYear(), st.getMonth() + 1, 0);
    out.push({ a: ymd(st), b: ymd(end), now: m === 0, label: st.toLocaleDateString(undefined, { month: 'short' }) + (st.getMonth() === 0 || m === 11 ? ' ' + String(st.getFullYear()).slice(2) : '') }); }
  else { const y0 = r.length ? +r[0].date.slice(0, 4) : t.getFullYear(), y1 = t.getFullYear(); for (let y = Math.max(y0, y1 - 7); y <= y1; y++) out.push({ a: y + '-01-01', b: y + '-12-31', now: y === y1, label: y === y1 ? `${y} (so far)` : String(y) }); }
  for (const k of out) { const rows = r.filter(x => x.date >= k.a && x.date <= k.b), tt = tally(rows, []);
    k.days = tt.n; k.lines = tt.lines; k.mis = tt.n ? (tt.mis + tt.atk + tt.taj) / tt.n : null; k.rate = tt.n ? tt.lines / tt.n : null; }
  return out;
}
function progressCard(s, r){
  const first = esc((s.name||'').split(' ')[0]), mode = ['year','month','week'].includes(ui.progMode) ? ui.progMode : 'week';
  const unit = { week: 'week', month: 'month', year: 'year' }[mode], B = buckets(r, mode), n = B.length;
  const withData = B.filter(b => b.days), half = Math.floor(withData.length / 2), before = withData.slice(0, half), recent = withData.slice(half);
  const av = (a, k) => avg(a.map(b => b[k])), R = x => Math.round(x), F1 = x => x == null ? '–' : f1(x);
  let kind = 'new', head, why = [];
  const span = plural(recent.length, unit);
  if (mode === 'year' && withData.length < 2) {
    head = withData.length ? `${first}'s first year here` : 'Getting started';
    why.push(withData.length ? `This year ${first} has memorised <b>${plural(withData[0].lines, 'new line')}</b> in ${plural(withData[0].days, 'lesson')}, with about <b>${F1(withData[0].mis)} mistakes, atkan and tajweed</b> a lesson. A comparison appears once there is a second year.` : 'No lessons yet.');
  } else if (!before.length || !recent.length) { head = 'Getting started'; why.push(`We need a few more ${unit}s of lessons to show how ${first} is doing over time.`); }
  else {
    const r1 = av(before, 'rate'), r2 = av(recent, 'rate'), m1 = av(before, 'mis'), m2 = av(recent, 'mis');
    const up = r1 ? (r2 - r1) / r1 : 0, down = m1 ? (m1 - m2) / m1 : 0;
    kind = (up <= -0.2 || down <= -0.25) ? 'help' : (up >= 0.1 || down >= 0.15) ? 'up' : 'steady';
    head = kind === 'up' ? `${first} is improving` : kind === 'help' ? `${first} needs some extra help` : `${first} is doing steadily`;
    const cmp = (d, tol, more, less) => Math.abs(d) < tol ? 'about the same as' : d > 0 ? more : less;
    const recentLabel = `In the last ${span}${recent.length === 1 ? '' : ''}`;
    why.push(`${recentLabel} ${first} memorised about <b>${R(r2)} new lines a lesson</b>, ${cmp(up, 0.1, 'more than', 'fewer than')} the ${plural(before.length, unit)} before (${R(r1)}).`);
    if (m2 != null) why.push(`Mistakes, atkan and tajweed: about <b>${F1(m2)} a lesson</b>, ${cmp(down, 0.15, 'fewer than', 'more than')} before (${F1(m1)}).`);
    if (kind === 'help') why.push('More sabqi and manzil revision at home, and coming every day, will help most.');
  }
  const maxL = Math.max(1, ...B.map(b => b.lines)), cols = `grid-template-columns:repeat(${n},minmax(0,1fr))`;
  return `<div class="card prog"><h3>Progress over time</h3>${seg('progMode', [['year','Year'],['month','Month'],['week','Week']], mode)}
   <div class="verdict v-${kind}"><span class="vi">${pic.ic(kind==='up'?'up':kind==='help'?'hand':kind==='steady'?'level':'clock')}</span><b>${head}</b></div>
   <div class="two"><div><p class="ptitle">New lines each ${unit}</p>
   <div class="wbars" style="${cols}">${B.map(b => `<div class="wb ${b.now?'now':''}"><span class="wv">${b.days ? b.lines : ''}</span><i style="height:${b.days ? Math.max(4, b.lines/maxL*100) : 0}%"></i></div>`).join('')}</div>
   <div class="wlabels" style="${cols}">${B.map(b => `<span>${esc(b.label)}</span>`).join('')}</div>
   </div>${pic.line(B.map(b => b.mis)) ? `<div><p class="ptitle">Mistakes a lesson <span class="muted">(lower is better)</span></p>${pic.line(B.map(b => b.mis))}<div class="wlabels" style="${cols}">${B.map(b => `<span>${esc(b.label)}</span>`).join('')}</div></div>` : ''}</div>
   <details class="inw"><summary>Read it in words</summary><p>${why.join(' ')} Mistakes here include atkan and tajweed. A ${unit} with no class shows no bar.</p></details></div>`;
}

/* ---------- daily notes for parents ---------- */
function notesCard(id){
  const ns = D.notes[id] || [], t = today(), canW = isP() || isT(), todays = ns.find(n => n.note_date === t);
  const show = ns.slice(0, NOTESALL.has(id) ? 60 : 5);
  return `<div class="card notes"><div class="bar" style="margin:0 0 6px"><h3 class="grow" style="margin:0">Teacher's daily notes</h3>${canW ? `<button class="sm pri" data-a="note" data-id="${esc(id)}">${todays ? "Edit today's note" : "Write today's note"}</button>` : ''}</div>
   <p class="muted" style="margin:0 0 8px">For parents. Students don't see these notes.</p>
   ${show.length ? show.map(n => `<div class="note1 ${n.note_date === t ? 'today' : ''}"><span class="nd">${esc(nice(n.note_date))}</span><p>${esc(n.note)}</p></div>`).join('') : '<p class="muted">No notes yet.</p>'}
   ${ns.length > 5 && !NOTESALL.has(id) ? `<button class="sm" data-a="notesAll" data-id="${esc(id)}">Show older notes</button>` : ''}</div>`;
}
const NOTESALL = new Set();
async function saveNote(sid, date, text){
  text = (text || '').trim();
  if (off.down) { keepHere([off.note(sid, date, text)]); return; }
  if (text) await q(sb.from('daily_notes').upsert({ student_id: sid, note_date: date, note: text, updated_at: new Date().toISOString() }, { onConflict: 'student_id,note_date' }), 'Saving note');
  else await q(sb.from('daily_notes').delete().eq('student_id', sid).eq('note_date', date), 'Removing note');
}
function noteForm(sid){
  const t = today(), cur = (D.notes[sid] || []).find(n => n.note_date === t);
  open(`<h3>Note for parents · ${esc(stu(sid)?.name)}</h3><p class="full muted" style="margin:0">Today, ${esc(t)}. Parents and the principal see this. The student doesn't.</p>
   <label class="full">Note<textarea name="note" rows="5" maxlength="2000" placeholder="How was today? Behaviour, effort, what to practise at home…">${esc(cur?.note || '')}</textarea></label>`,
   async d => { await saveNote(sid, t, d.note); delete D.lessons[sid]; });
}

/* ---------- feedback messages ----------
   parent -> teacher (teacher + principal see it), parent -> principal (private),
   teacher -> principal (private). The database rules enforce who can read what. */
function feedbackForm(){
  if (isT()) {
    open(`<h3>Private message to the principal</h3><p class="full muted" style="margin:0">Only the principal reads this. Other teachers and parents can't see it.</p>
     <label class="full">Message<textarea name="message" rows="6" maxlength="3000"></textarea></label>`,
     async d => { clean(d); if (!d.message) return 'Please write a message.';
       await q(sb.from('feedback').insert({ audience: 'principal', message: d.message }), 'Sending'); toast('Sent to the principal.'); });
    return;
  }
  const kids = D.students.filter(k => cls(k.class_id)?.teacher_id);
  if (!D.students.length) { toast('No children are linked to your account yet.'); return; }
  const kidOpts = D.students.map(k => [k.id, k.name + (tch(cls(k.class_id)?.teacher_id) ? ' (teacher: ' + tch(cls(k.class_id)?.teacher_id).name + ')' : '')]);
  open(`<h3>Send feedback</h3>
   ${select('student_id','About which child',kidOpts,D.students[0].id,'full')}
   <fieldset><legend>Who should read it?</legend>
    <label class="chk full"><input type="radio" name="audience" value="teacher" ${kids.length?'checked':'disabled'}>The child's teacher. The principal can also read it.</label>
    <label class="chk full"><input type="radio" name="audience" value="principal" ${kids.length?'':'checked'}>Only the principal (private). The teacher won't see it.</label></fieldset>
   ${select('rating','How is the teacher doing? (optional)',[['','No rating'],['5','★★★★★ Excellent'],['4','★★★★ Good'],['3','★★★ OK'],['2','★★ Not good'],['1','★ Poor']],'','full')}
   <label class="full">Message<textarea name="message" rows="5" maxlength="3000" placeholder="What is going well, or what could be better?"></textarea></label>`,
   async d => { clean(d); if (!d.message) return 'Please write a message.';
     const tid = cls(stu(d.student_id)?.class_id)?.teacher_id || null;
     if (d.audience === 'teacher' && !tid) return "This child's class has no teacher yet. Choose the principal instead.";
     await q(sb.from('feedback').insert({ audience: d.audience, student_id: d.student_id, teacher_id: tid, rating: d.rating ? +d.rating : null, message: d.message }), 'Sending feedback');
     toast(d.audience === 'teacher' ? 'Sent to the teacher and the principal.' : 'Sent privately to the principal.'); });
}
function fbItem(f, opts = {}){
  const who = f.sender_id === me.id ? 'You' : (D.profiles.find(x => x.id === f.sender_id)?.full_name || (opts.parentLabel ? 'A parent' : 'Someone'));
  const to = f.audience === 'teacher' ? 'To ' + esc(tch(f.teacher_id)?.name || 'the teacher') + ' (principal can read)' : 'Private to the principal' + (f.teacher_id && isP() ? ' · about ' + esc(tch(f.teacher_id)?.name || 'a teacher') : '');
  const kid = f.student_id && stu(f.student_id) ? ' · about ' + esc(stu(f.student_id).name.split(' ')[0]) : '';
  return `<div class="card fb ${isP() && !f.read_at ? 'unread' : ''} ${f.audience === 'principal' ? 'private' : ''}" style="margin-bottom:10px"><div class="bar" style="margin:0"><div class="grow"><b>${esc(who)}</b> ${f.rating ? `<span class="stars">${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)}</span>` : ''}<br><span class="muted">${to}${kid} · ${esc(nice(String(f.created_at).slice(0,10)))}</span></div>
    </div><p style="margin:10px 0 0;white-space:pre-wrap">${esc(f.message)}</p>${isP() ? `<div class="nact">${!f.read_at ? `<button class="sm" data-a="fbRead" data-fid="${esc(f.id)}">Mark as read</button>` : ''}<button class="sm dang" data-a="fbDel" data-fid="${esc(f.id)}">Delete</button></div>` : ''}</div>`;
}
function vFeedback(){
  if (isT()) {
    const got = D.feedback.filter(f => f.audience === 'teacher'), sent = D.feedback.filter(f => f.sender_id === me.id);
    return `<div class="bar"><h2 class="grow">Messages</h2><button class="pri" data-a="feedback">Private message to principal</button></div>
    <h3>From parents</h3><p class="muted" style="margin-top:-6px">Parents' feedback to you. The principal can also read these.</p>
    ${got.map(f => fbItem(f, { parentLabel: true })).join('') || '<div class="card quiet">No messages from parents yet.</div>'}
    <h3 style="margin-top:20px">Sent by you to the principal</h3>${sent.map(f => fbItem(f)).join('') || '<div class="card quiet">Nothing sent yet.</div>'}`;
  }
  const ft = ui.fbT && tch(ui.fbT) ? ui.fbT : '', fa = ui.fbA || '';
  const rows = D.feedback.filter(f => (!ft || f.teacher_id === ft) && (!fa || (fa === 'private' ? f.audience === 'principal' : f.audience === 'teacher')));
  const rated = tid => { const a = D.feedback.filter(f => f.teacher_id === tid && f.rating).map(f => f.rating); return a.length ? a.reduce((x,y)=>x+y,0)/a.length : null; };
  return `<div class="bar"><h2 class="grow">Feedback</h2></div>
  <p class="lead">You see everything. Teachers only see parents' messages sent to them, never the private ones.</p>
  <div class="grid" style="margin-bottom:16px">${D.teachers.filter(t => D.feedback.some(f => f.teacher_id === t.id && f.rating)).map(t => { const a = rated(t.id); return `<div class="card"><b>${esc(t.name)}</b>${demoTag(t)}<p class="big" style="margin:6px 0 0"><b>${a.toFixed(1)}</b> / 5 <span class="muted">parents' rating</span></p></div>`; }).join('')}</div>
  <div class="bar"><select id="fbA" aria-label="Kind of message" style="flex:1 1 150px;width:auto;max-width:260px"><option value="">All messages</option><option value="teacher" ${fa==='teacher'?'selected':''}>Parents to teachers</option><option value="private" ${fa==='private'?'selected':''}>Private to me</option></select>
   <select id="fbT" aria-label="Teacher" style="flex:1 1 150px;width:auto;max-width:300px"><option value="">All teachers</option>${D.teachers.map(t => `<option value="${esc(t.id)}" ${ft===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></div>
  ${rows.map(f => fbItem(f)).join('') || '<div class="empty">No feedback yet.</div>'}`;
}

/* ---------- class register: the whole class on one screen ---------- */
const REG = { key: '', rows: {}, dirty: new Set(), notes: {}, noteDirty: new Set(), loading: false };
function regClasses(){ const ids = myClassIds(); return D.classes.filter(c => !ids || ids.includes(c.id)); }
function vRegister(){
  const cl = regClasses(); if (!cl.length) return '<div class="empty">No class to fill in yet.</div>';
  const cid = cl.find(c => c.id === ui.regClass) ? ui.regClass : cl[0].id, date = REG.date || today();
  const kids = D.students.filter(s => s.class_id === cid && s.status === 'active').sort(byName), key = cid + date;
  if (REG.key !== key && !REG.loading) {
    REG.loading = true;
    Promise.all([
      sb.from('lessons').select('*').in('student_id', kids.map(k => k.id)).eq('lesson_date', date),
      sb.from('lessons').select('student_id,sabaq_para,lesson_date').in('student_id', kids.map(k => k.id)).lt('lesson_date', date).not('sabaq_para','is',null).order('lesson_date', { ascending:false }).limit(kids.length * 8),
      sb.from('daily_notes').select('student_id,note').in('student_id', kids.map(k => k.id)).eq('note_date', date),
      sb.from('lessons').select('student_id,portions,lesson_date').in('student_id', kids.map(k => k.id)).lt('lesson_date', date).not('portions','is',null).order('lesson_date', { ascending:false }).limit(kids.length * 8),
      loadHeard(kids.map(k => k.id), date),
    ]).then(([a, b, nt, pp]) => {
      REG.prev = {}; for (const x of pp.data || []) (REG.prev[x.student_id] = REG.prev[x.student_id] || []).push(x.portions);
      REG.base = Object.fromEntries((a.data || []).map(x => [x.student_id, toRow(x.student_id, fromRow(x))]));
      REG.rows = {}; REG.dirty = new Set(); REG.notes = {}; REG.noteDirty = new Set(); REG.key = key; REG.loading = false;
      for (const n of nt.data || []) REG.notes[n.student_id] = n.note;
      for (const k of kids) { const prev = (b.data||[]).find(x => x.student_id === k.id); REG.rows[k.id] = { date, status: 'present', sabaqPara: prev?.sabaq_para ?? null }; }
      for (const x of a.data || []) { const para = REG.rows[x.student_id]?.sabaqPara; REG.rows[x.student_id] = fromRow(x); if (x.status === 'present') REG.rows[x.student_id].sabaqPara ??= para; } // listening saves the day before the para is filled in
      render();
    });
    return '<p class="muted">Loading the register…</p>';
  }
  if (!kids.length) return `<div class="bar"><h2 class="grow">Class register</h2>${regPick(cl, cid, date)}</div><div class="empty">No active students in this class.</div>`;
  const at = Math.max(0, kids.findIndex(k => k.id === REG.sid)), k = kids[at], id = esc(k.id), x = REG.rows[k.id] || {}, st = x.status || 'present', done = y => REG.rows[y.id]?.id || REG.dirty.has(y.id);
  const next = [...kids.slice(at + 1), ...kids.slice(0, at)].find(y => !done(y)) || kids[at + 1], n = regCount(), filled = kids.filter(done).length;
  return `<div class="bar regtop"><h2 class="grow">Class register</h2>${regPick(cl, cid, date)}</div>
  ${isOffDay(date) ? `<div class="alert">This is a day off. You can still record lessons if there was class.</div>` : ''}
  <div class="regw"><div class="rlist" role="group" aria-label="Students">${kids.map(y => { const z = REG.rows[y.id] || {}, s = z.status || 'present'; return `<button type="button" data-regsid="${esc(y.id)}" class="${y.id === k.id ? 'on' : ''}" ${y.id === k.id ? 'aria-current="true"' : ''}>${av(y.name, y.photo)}<span class="rn"><b>${esc(y.name.split(' ')[0])}<span> ${esc(y.name.split(' ').slice(1).join(' '))}</span></b>${s !== 'present' ? `<small>${DAY[s]}</small>` : `<span class="rd" title="${ACT.filter(([a]) => didAct(z, a)).length} of 5 parts filled in">${ACT.map(([a]) => `<i class="k-${a} ${didAct(z, a) ? 'd' : ''}"></i>`).join('')}</span>`}</span>${REG.dirty.has(y.id) || REG.noteDirty.has(y.id) ? '<em class="un" title="Not saved yet"></em>' : z.id ? `<em class="sv" title="Saved">${pic.ic('tick')}</em>` : ''}</button>`; }).join('')}</div>
  <div class="card regc"><div class="regh">${av(k.name, k.photo)}<div class="rwho"><b>${esc(k.name)}${demoTag(k)}</b></div>
    <div class="ratt" role="group" aria-label="Attendance">${[['present', 'Present', 'tick'], ['leave', 'Leave', 'hand'], ['absent', 'Absent', 'cross']].map(([v, t, i]) => `<button type="button" class="${v} ${st === v ? 'on' : ''}" aria-pressed="${st === v}" data-reg="${id}" data-k="status" data-v="${v}">${pic.ic(i)}${t}</button>`).join('')}</div></div>
   ${st === 'present' ? `<div class="rparts">${ACT.map(([a]) => regPart(k.id, x, a, date)).join('')}</div>${heardTotals(k.id)}` : `<p class="raway">${st === 'leave' ? 'On leave. It does not count against the student.' : 'Absent. Nothing else to fill in.'}</p>`}
   ${REG.notes[k.id] || REG.noteOpen === k.id ? `<label class="regnote">Note for parents <span class="muted">(students don't see it)</span><input type="text" id="regNote" maxlength="2000" placeholder="How was today?" value="${esc(REG.notes[k.id] || '')}" data-regnote="${id}"></label>` : `<button type="button" class="link rnote" data-regnoteopen="${id}">Add a note for parents</button>`}</div></div>
  <div class="savebar"><span class="rprog"><b>${filled}<small> of ${kids.length}</small></b><span class="track"><i style="width:${filled / kids.length * 100}%"></i></span></span>${next ? `<button type="button" data-regsid="${esc(next.id)}">Next: ${esc(next.name.split(' ')[0])}</button>` : ''}<button class="pri" id="regSave" ${n ? '' : 'disabled'}>${regSaveText()}</button></div>`;
}
const regSaveText = () => regCount() ? `Save ${plural(regCount(), 'student')}` : 'Save';
const regPick = (cl, cid, date) => `<select id="regClass" aria-label="Class">${cl.map(c => `<option value="${esc(c.id)}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input id="regDate" type="date" value="${esc(date)}" max="${today()}" aria-label="Date">`;
/* What was heard on the Quran on the day of the register, with the marks of the three pens. The register only shows them. */
const PENS = [['mistake', 'Mistakes', 'mistake', 'mistakes'], ['atkan', 'Stops (atkan)', 'stop', 'stops'], ['tajweed', 'Tajweed', 'tajweed', 'tajweed']];
async function loadHeard(ids, date){
  REG.heard = {}; if (!quranOn() || !ids.length) return;
  const { data } = await sb.from('recitations').select('*,word_marks(*)').in('student_id', ids).eq('lesson_date', date).then(r => r, () => ({}));
  const got = (data || []).map(r => ({ ...r, marks: r.word_marks || [] })), late = (mz.queued?.() || []).filter(r => r.lesson_date === date && ids.includes(r.student_id) && !got.some(g => g.id === r.id)).map(r => ({ ...r, heard_role: isP() ? 'principal' : 'teacher' }));
  for (const r of [...got, ...late]) (REG.heard[r.student_id] = REG.heard[r.student_id] || []).push(r);
}
const heardIn = (sid, a) => lsn.counted(REG.heard?.[sid] || []).filter(r => !a || r.session === a);
const kindsOf = rs => Object.fromEntries(PENS.map(([k]) => [k, rs.reduce((n, r) => n + r.marks.filter(m => m.kind === k).length, 0)]));
function heardTotals(sid){
  if (!quranOn()) return ''; const rs = heardIn(sid), n = kindsOf(rs);
  if (!rs.length) return `<p class="rnone">${pic.ic('sabaq')}<span>Mistakes, stops and tajweed appear here when ${canHear() ? 'you mark' : 'the teacher marks'} them on the Quran.</span></p>`;
  return `<div class="rtot"><h3>Marked on the Quran</h3><div>${PENS.map(([k, name]) => { const body = `<b>${n[k]}</b><span>${name}</span>`; return n[k] ? `<button type="button" class="pen-${k}" data-words="${k}" data-sid="${esc(sid)}">${body}<em>See the words ›</em></button>` : `<div class="pen-${k}">${body}</div>`; }).join('')}</div></div>`;
}
/* the button that opens the Quran with the pens, and what was marked there */
function regHeard(sid, x, a, date){
  if (!quranOn() || !['sabaq', 'sabqi', 'manzil'].includes(a)) return '';
  const rs = heardIn(sid, a), n = kindsOf(rs), some = PENS.filter(([k]) => n[k]), boss = (REG.heard?.[sid] || []).find(r => r.session === a && r.heard_role === 'principal'), can = canHear() && date === today(), half = can && mz.half?.(sid, a);
  return `<div class="rh">${boss ? `${lsn.badge(boss.grade ? GR[boss.grade] : '')}` : ''}${rs.length ? `<p class="rheard"><small>Heard, ${lsn.pagesOf(rs)}</small>${some.length ? some.map(([k, , one, many]) => `<span class="pen-${k}"><i></i>${n[k]} ${n[k] === 1 ? one : many}</span>`).join('') : '<span>No mistakes</span>'}</p>` : ''}${can ? `<button type="button" class="rlis ${rs.length && !half ? 'again' : ''}" data-listen="${esc(sid)}" data-sess="${a}">${half ? 'Continue listening' : rs.length ? 'Listen again' : 'Listen on the Quran'}</button>` : ''}</div>`;
}
/* one part of the lesson: what was heard, and four steps to tap for how well. A second tap on the same step clears it. */
function regPart(sid, x, a, date){
  const [, name, , key] = ACT.find(y => y[0] === a), g = gOf(x, a), id = esc(sid), cal = a === 'cal', short = t => (t || '').split(' · ')[0], v = !cal && short(plab(x, a)), sg = !cal && !v && PT.ready() && suggest(REG.prev?.[sid] || [], x.portions || {})[a];
  const where = cal ? `<button type="button" class="pbtn ${x.writingDone === false ? 'set' : ''}" aria-pressed="${x.writingDone === false}" data-reg="${id}" data-k="writingDone" data-v="false">${x.writingDone === false ? 'Not done today' : 'Mark as not done'}</button>`
    : PT.ready() ? `<button type="button" class="pbtn ${v ? 'set' : ''}" data-pick="${id}" data-sess="${a}">${v ? esc(v) : sg && PT.ok(sg) ? `Next: ${esc(short(PT.label(sg)))}` : 'Add ayat'}</button>` : '';
  return `<div class="f k-${a}"><div class="ph">${chip(a)}<b>${name}</b></div>
   ${where}${a === 'sabaq' ? `<span class="rmini"><select data-regin="${id}" data-k="sabaqPara" aria-label="Para"><option value="">Para</option>${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${+x.sabaqPara === i + 1 ? 'selected' : ''}>Para ${i + 1}</option>`).join('')}</select><label><input type="number" min="0" inputmode="numeric" placeholder="0" value="${esc(x.lines ?? '')}" data-regin="${id}" data-k="lines" aria-label="New lines">lines</label></span>${paraWarn(x.sabaqPara, x.portions?.sabaq, x.sabaq, `data-usepara="${id}"`)}` : ''}
   ${regHeard(sid, x, a, date)}
   <div class="stw"><div class="steps ${g === 1 ? 'low' : ''}" role="group" aria-label="${name}: how well">${[1, 2, 3, 4].map(n => `<button type="button" class="${g >= n ? 'on' : ''}" aria-pressed="${g === n}" data-reg="${id}" data-k="${key}" data-v="${n}" title="${GR[n]}" aria-label="${GR[n]}"><i></i></button>`).join('')}</div><p>${g || (cal && x.writingDone) ? `<span class="gw ${g === 1 ? 'weak' : ''}">${g ? GR[g] : 'Written'}</span>` : '<span>Weak</span><span>Excellent</span>'}</p></div></div>`;
}
function regCount(){ return new Set([...REG.dirty, ...(REG.noteDirty || [])]).size; }
/* The lessons of one day. With no internet they wait on this device, with what was there before (see offline.js). */
async function saveLessons(rows, base, what){
  if (!off.down) { const { error } = await sb.from('lessons').upsert(rows, { onConflict: 'student_id,lesson_date' }); if (!error) return; if (!off.down) { toast(what + ': ' + error.message); throw error; } }
  keepHere(rows.map(r => off.lesson(r, base?.[r.student_id])));
}
function keepHere(items){ if (!off.keep(items)) { toast('This device is out of storage, so it could not be saved.'); throw new Error('storage'); } netBar(); }
async function saveRegister(){
  const ids = [...REG.dirty], nids = [...(REG.noteDirty || [])]; if (!ids.length && !nids.length) return;
  const rows = ids.map(sid => { const x = REG.rows[sid]; return toRow(sid, { ...x, date: REG.date || today() }); });
  for (const r of rows) for (const k in r) if (r[k] === undefined) r[k] = null;
  const b = $('#regSave'); if (b) { b.disabled = true; b.textContent = 'Saving…'; }
  try { if (rows.length) await saveLessons(rows, REG.base, 'Saving register');
    for (const sid of nids) await saveNote(sid, REG.date || today(), REG.notes[sid]);
    const n = new Set([...ids, ...nids]).size; toast(off.down ? `No internet. Saved ${n} student${n>1?'s':''} on this device, and sent when it returns.` : `Saved ${n} student${n>1?'s':''}`); for (const sid of nids) delete D.lessons[sid]; REG.key = ''; for (const sid of ids) delete D.lessons[sid]; await loadAll(); render(); }
  catch (e) { if (b) { b.disabled = false; b.textContent = 'Save'; } }
}

/* ---------- calendar (principal) ---------- */
function vCalendar(){
  const W = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return `<div class="bar"><h2 class="grow">Calendar</h2></div>
  <div class="prof"><div class="card"><h3>Weekly off days</h3><p class="muted">No class on these days. They are not counted as class days.</p>
   <div class="wdays">${W.map((w,i) => `<label class="chk"><input type="checkbox" data-off="${i}" ${D.off.includes(i)?'checked':''}>${w}</label>`).join('')}</div></div>
  <div class="card"><div class="bar" style="margin:0 0 8px"><h3 class="grow" style="margin:0">Holidays</h3><button class="sm pri" data-a="addHoliday">Add holiday</button></div>
   ${D.holidays.length ? D.holidays.map(h => `<div class="award"><div class="grow"><b>${esc(h.name)}</b><br><span class="muted">${esc(nice(h.holiday_date))}</span></div><button class="sm dang" data-a="delHoliday" data-date="${esc(h.holiday_date)}">Remove</button></div>`).join('') : '<p class="muted">No holidays added. Add Eid, national holidays and academy breaks here.</p>'}</div></div>`;
}

const imgUrl = p => sb.storage.from('awards').getPublicUrl(p).data.publicUrl;
const shareUrl = code => location.origin + location.pathname + '#award-' + code;

/* public award page, works signed out */
async function showShared(code){
  const { data } = await sb.rpc('get_shared_award', { code });
  const a = data && data[0];
  gate(a ? `<div class="login share"><span class="badge">Alzua-lil-ilm award</span><h2 style="margin-top:10px">${esc(a.title)}</h2>
    <div class="abd">${awBadge(a)}</div><p>Congratulations to <b>${esc(a.student_first_name)}</b>${a.para?' for completing Para '+esc(a.para):''}.</p><p class="muted">${esc(longDay(a.awarded_on))}</p>
    <button id="home">Open the academy app</button></div>` : `<div class="login"><h2>Award not found</h2><p>This link may have been turned off.</p><button id="home">Open the academy app</button></div>`);
  $('#home').onclick = () => { history.replaceState(null,'',location.pathname); start(); };
}

/* ---------- awards: badges, and what is shared ---------- */
const AWORD = { tarjama:'meaning', calligraphy:'khat', writing:'khat', attendance:'present', hifz_complete:'hafiz' };
/* Special awards a teacher gives in a few taps: title, the Urdu word on the medallion (a key in tools/award-names.py), colour. An award keeps its badge by its title, so when
   a title is changed here, leave the old line in with "old" at the end: it is not offered again but keeps its badge. */
const SPECIAL = [['Star of the Week','week','bronze'],['Beautiful Recitation','voice','plum'],['Best Tajweed','makhraj','blue'],['Most Improved','better','green'],['Good Manners (Adab)','adab','red'],['Neat Calligraphy','khat','navy'],['Hard Worker','effort','bronze'],['Strong Revision','again','blue']];
const spec = a => a.kind === 'other' && SPECIAL.find(x => x[0] === a.title) || [];
/* The academy's own awards, named after the light in its logo: one for each part of the lesson, in three levels.
   The app counts the excellent lessons and says when a level is reached; a teacher always gives the award.
   An award is saved with its name and level as the title. So when a name is changed here, add the old one to "was"
   (was:['Old name']) and the awards already given keep their badge. The medallions are in emblems.js; the Urdu name on
   them is a drawing, made with tools/award-names.py. */
const ACAD = [
  { k:'sabaq', name:'Subh-e-Noor', ur:'صبحِ نور', mean:'Morning of light', value:'a fresh start (niyyah)', for:'Sabaq' },
  { k:'sabqi', name:'Shama-e-Hifz', ur:'شمعِ حفظ', mean:'Candle of hifz', value:'care (hifazat)', for:'Sabqi' },
  { k:'manzil', name:'Mashal-e-Manzil', ur:'مشعلِ منزل', mean:'Torch of the manzil', value:'steadfastness (istiqamat)', for:'Manzil' },
  { k:'tarjama', name:'Noor-e-Fahm', ur:'نورِ فہم', mean:'Light of understanding', value:'reflection (tadabbur)', for:'Tarjama' },
  { k:'cal', name:'Noor-e-Qalam', ur:'نورِ قلم', mean:'Light of the pen', value:'beauty in work (ihsan)', for:'Calligraphy' },
  { k:'tajweed', name:'Zia-e-Tajweed', ur:'ضیائے تجوید', mean:'Radiance of tajweed', value:'giving each letter its due', for:'Tajweed' },
  { k:'crown', name:'Siraj-ul-Ilm', ur:'سراج العلم', mean:'Lamp of knowledge', value:'knowledge (ilm)', for:'All six together' }];
/* The fourth level, Kohinoor, is outside the counting: it is the principal's own rare award, in the same seven kinds.
   The database lets only the principal give or change one (script 0014). */
const LEVELS = ['', 'Kiran', 'Chiragh', 'Aftab', 'Kohinoor'], LVMEAN = ['', 'Ray', 'Lamp', 'Sun', 'Mountain of light'], LVHOW = ['', 'An excellent week', 'An excellent month', 'Three excellent months in a row', 'Chosen by the principal'], KOH = 4;
const isKoh = a => acad(a)?.level === KOH;
const acad = a => { const i = (a.title || '').lastIndexOf(', '), l = LEVELS.indexOf((a.title || '').slice(i + 2)), n = (a.title || '').slice(0, i), x = l > 0 && !a.para && ACAD.find(y => y.name === n || y.was?.includes(n)); return x ? { ...x, level: l } : null; };
/* excellent for one part of a lesson. For tajweed: the sabaq was read with no tajweed mistake. */
const topDay = (id, x, k) => { if (k !== 'tajweed') return didAct(x, k) && (gOf(x, k) ?? 4) >= 3.5; if (!didAct(x, 'sabaq')) return false; if (x.tajweed != null) return +x.tajweed === 0; const m = marksFor(id).filter(y => y.date === x.date); return (m.length > 0 || !!MK[id]?.heard?.has(x.date)) && !m.some(y => y.kind === 'tajweed'); };
/* a week or a month is excellent when 4 of every 5 class days were. Leave, holidays and days without a register
   do not count against the student. The days still to come count, so a level is only reached when it is certain. */
function topSpan(id, r, k, from, to, least){
  const rows = r.filter(x => x.date >= from && x.date <= to), t0 = today(), done = new Set(rows.map(x => x.date)); let days = rows.filter(x => x.status === 'present' || x.status === 'absent').length;
  for (let d = from > t0 ? from : t0; d <= to; d = addDays(d, 1)) if (!done.has(d) && !isOffDay(d)) days++;
  const n = rows.filter(x => x.status === 'present' && topDay(id, x, k)).length, need = Math.max(1, Math.ceil(days * .8));
  return { n, need, ok: days >= least && n >= need };
}
/* for one student and each award: the level they hold, the level they have reached, and how far the next one is */
function acadState(id){
  const r = D.lessons[id] || [], t0 = today(), has = k => Math.max(0, ...(D.awards[id] || []).map(acad).filter(a => a?.k === k && a.level < KOH).map(a => a.level)), koh = k => (D.awards[id] || []).some(a => isKoh(a) && acad(a).k === k);
  const mon = ds => addDays(ds, -((parseD(ds).getDay() + 6) % 7)), mEnd = m => { const d = parseD(m + '-01'); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }, mNext = m => addDays(mEnd(m), 1).slice(0, 7);
  const weeks = [], months = []; if (r.length) { for (let w = mon(r[0].date); w <= t0; w = addDays(w, 7)) weeks.push(w); for (let m = r[0].date.slice(0, 7); m <= t0.slice(0, 7); m = mNext(m)) months.push(m); }
  const out = ACAD.filter(a => a.k !== 'crown').map(a => {
    const W = weeks.map(w => topSpan(id, r, a.k, w, addDays(w, 6), 3)), M = months.map(m => topSpan(id, r, a.k, m + '-01', mEnd(m), 10)); let run = 0, best = 0; M.forEach((x, i) => { if (x.ok) best = Math.max(best, ++run); else if (i < M.length - 1) run = 0; });
    const held = has(a.k), reached = best >= 3 ? 3 : best ? 2 : W.some(x => x.ok) ? 1 : 0, next = Math.min(3, Math.max(held, reached) + 1), now = next === 1 ? W.at(-1) : next === 2 ? M.at(-1) : { n: Math.min(run, 2), need: 3 };
    return { ...a, koh: koh(a.k), held, reached, next, n: now?.n || 0, need: now?.need || 1, part: held === 3 || reached > held ? 1 : Math.min(1, (now?.n || 0) / (now?.need || 1)) }; });
  const held = has('crown'), low = Math.min(...out.map(a => a.held)), next = Math.min(3, Math.max(held, low) + 1), n = out.filter(a => a.held >= next).length;
  return [...out, { ...ACAD.at(-1), koh: koh('crown'), held, reached: low, next, n, need: 6, part: held === 3 || low > held ? 1 : n / 6 }];
}
const acadSay = a => a.koh && a.held === 3 ? 'Aftab and Kohinoor, the two highest' : a.held === 3 ? 'Aftab, the highest level' : a.reached > a.held ? `${LEVELS[a.reached]} reached. ${isP() || isT() ? 'Ready to give' : 'Your teacher can give it now'}` : a.k === 'crown' ? `${a.n} of 6 awards at ${LEVELS[a.next]}` : a.next === 3 ? `${a.n} of 3 excellent months for Aftab` : `${a.n} of ${a.need} excellent lessons this ${a.next === 1 ? 'week' : 'month'} for ${LEVELS[a.next]}`;
/* class days in a row. A holiday, a leave and a day without a register do not break the row; only an absent day does. */
const STEPS = [7, 30, 100];
function daysInRow(r){ let now = 0, best = 0; for (const x of r) { if (x.status === 'present') best = Math.max(best, ++now); else if (x.status === 'absent') now = 0; } return { now, best }; }
const rowLevel = n => n >= 100 ? 3 : n >= 30 ? 2 : 1;
const streakDays = a => a.kind === 'streak' ? +(/\d+/.exec(a.title)?.[0] || 30) : 0;
/* the rays fill up to the next milestone. After 100 they start again for every 100 days. */
function rowCard(r, first){
  const { now, best } = daysInRow(r); if (!best) return '';
  const next = STEPS.find(n => n > now) || (Math.floor(now / 100) + 1) * 100, from = [...STEPS].reverse().find(n => n <= now) || 0, base = now >= 100 ? Math.floor(now / 100) * 100 : 0, lit = now && now === from ? 30 : Math.round((now - base) / (next - base) * 30);
  return `<div class="card rowc"><div class="rbig">${emb.streak(now, now >= 7 ? rowLevel(now) : 1, false, lit)}</div><div><h3>${plural(now, 'class day')} in a row</h3><p>${now ? `${isS() ? 'You have' : `${esc(first)} has`} not missed a class${now >= 7 ? ', ma sha Allah' : ' since the last absent day'}. ${plural(next - now, 'more day')} to the ${next}-day medallion.` : 'A new row starts with the next class.'}</p><small class="muted">${best > now ? `Longest row: ${best} days. ` : ''}Holidays and leave do not break the row.</small></div>
   <div class="rsteps">${STEPS.map(n => `<div>${emb.streak(n, rowLevel(n), best < n)}<small>${best >= n ? 'Reached' : `${n} days`}</small></div>`).join('')}</div></div>`;
}
const awInk = a => pic.tone(spec(a)[2]);
const awArt = a => { const c = acad(a), n = streakDays(a); return c ? emb.emblem(c.k, c.level) : a.para ? emb.para(+a.para) : n ? emb.streak(n, rowLevel(n)) : emb.special(spec(a)[1] || AWORD[a.kind] || 'well', awInk(a)); };
const awBadge = a => a.image_path ? `<img src="${esc(imgUrl(a.image_path))}" alt="">` : awArt(a);
const awShare = (id, aid) => { const a = (D.awards[id] || []).find(x => x.id === aid), s = stu(id), c = acad(a); return { title: a.title, name: (s.name || '').split(' ')[0], date: a.awarded_on, art: awArt(a), ink: c ? emb.tone(c.k) : a.para ? emb.tone('para') : streakDays(a) ? emb.tone('streak') : awInk(a), ur: c?.ur, link: a.is_public ? shareUrl(a.share_code) : null }; };
/* the Awards page: the newest one, the academy's collection, every award so far, and the class */
function awardsView(s, r, aw, done, wall, first){
  const id = esc(s.id), staff = isP() || isT(), st = acadState(s.id), max = Math.max(1, ...wall.map(w => +w.lines_30 || 0)), ready = staff ? st.filter(a => a.reached > a.held) : [];
  return `<div class="ptop"><h2>${isS() ? 'Your awards' : `${esc(first)}'s awards`}</h2>${staff ? `<button class="pri" data-a="giveAward" data-id="${id}">Give award</button>` : ''}</div>
  ${ready.map(a => `<div class="card ready">${emb.emblem(a.k, a.reached)}<div><b>${a.name}, ${LEVELS[a.reached]}</b><span class="muted">${a.k === 'crown' ? 'All six awards are at this level' : `${a.for}: ${LVHOW[a.reached].toLowerCase()}`}. Ready to give.</span></div><button type="button" class="sm pri" data-a="giveAward" data-v="${a.k}" data-id="${id}">Give it</button></div>`).join('')}
  ${aw.length ? `<div class="card newest"><button type="button" class="abd" data-a="shareAward" data-id="${id}" data-aid="${esc(aw[0].id)}" aria-label="See ${esc(aw[0].title)}">${awBadge(aw[0])}</button><div><small>Newest award · ${esc(nice(aw[0].awarded_on))}</small><h3>${esc(aw[0].title)}</h3>${aw[0].note ? `<p class="aq" dir="auto">${esc(aw[0].note)}</p>` : ''}${share.row(`data-id="${id}" data-aid="${esc(aw[0].id)}"`)}</div></div>` : ''}
  ${rowCard(r, first)}
  <h3 class="sec">The academy collection</h3><p class="muted secp">Six awards of light, one for each part of the lesson. Each grows from Kiran (a ray) to Chiragh (a lamp) to Aftab (the sun). All six together earn Siraj-ul-Ilm.</p>
  <div class="coll">${st.map(a => `<button type="button" class="card k-${a.k}" data-a="acad" data-v="${a.k}" data-id="${id}">${a.koh ? emb.emblem(a.k, KOH) : emb.emblem(a.k, a.held || 1, !a.held)}<span class="cn"><i lang="ur" dir="rtl">${a.ur}</i><b>${a.name}</b><small>${a.for}</small></span><span class="track"><i style="width:${a.part * 100}%"></i></span><small class="cs">${acadSay(a)}</small></button>`).join('')}</div>
  <h3 class="sec">Every award${aw.length ? ` <span class="muted">(${aw.length})</span>` : ''}</h3>
  <div class="card wallaw">${aw.map(a => `<div><button type="button" class="abd" data-a="shareAward" data-id="${id}" data-aid="${esc(a.id)}">${awBadge(a)}<b>${esc(a.title)}</b><small>${esc(nice(a.awarded_on))}</small></button>${staff ? `<button class="link" ${isKoh(a) && !isP() ? 'hidden' : ''} data-a="editAward" data-id="${id}" data-aid="${esc(a.id)}">Edit</button>` : ''}</div>`).join('')}${done < 30 ? `<div><span class="abd">${emb.para(done + 1, true)}<b>Para ${done + 1}</b><small>Next to finish</small></span></div>` : ''}</div>
  <div class="card swall"><h3>${esc(cls(s.class_id)?.name || 'Class')} star wall</h3><p class="muted">New lines in the last 30 days. Everyone is cheering for each other.</p>
   ${wall.length ? wall.slice().sort((a, b) => b.lines_30 - a.lines_30).map(w => `<div class="wallrow ${w.is_me || (!isS() && w.first_name === first) ? 'me' : ''}">${av(w.first_name, w.is_me || (!isS() && w.first_name === first) ? s.photo : '')}<div><span class="wn">${esc(w.first_name)}${+w.awards_30 ? `<em>${pic.ic('star')}${plural(+w.awards_30, 'award')}</em>` : ''}</span><div class="track"><i style="width:${(+w.lines_30 || 0) / max * 100}%"></i></div></div><span class="wv">${esc(w.lines_30)}</span></div>`).join('') : '<p class="muted">Shows once the class has lessons logged.</p>'}</div>`;
}
/* one academy award: its three levels and how each is earned */
function acadSheet(id, k){
  const a = acadState(id).find(x => x.k === k), staff = isP() || isT(), won = (D.awards[id] || []).find(x => { const c = acad(x); return c?.k === k && c.level === a.held; });
  sheet(`<div class="full acn"><i lang="ur" dir="rtl">${a.ur}</i><h3>${a.name}</h3><p class="muted">${a.mean} · ${a.for}</p><p class="muted">It stands for ${a.value}.</p></div>
   <div class="full lvls">${[1, 2, 3].map(l => `<div class="${l <= a.held ? 'has' : ''}">${emb.emblem(k, l, l > a.held)}<b>${LEVELS[l]}</b><small>${l <= a.held ? 'Earned' : k === 'crown' ? `All six at ${LEVELS[l]}` : LVHOW[l]}</small></div>`).join('')}</div>
   <p class="full summary" style="margin:0"><b>${acadSay(a)}.</b> ${k === 'crown' ? 'This is the highest award, for a student who has all six awards of the collection.' : `A week or a month is excellent when ${k === 'tajweed' ? 'the sabaq was read without a tajweed mistake' : `the ${a.for.toLowerCase()} was excellent`} on 4 of every 5 class days. Leave and holidays do not count against the student.`} The teacher gives the award.</p>
   <div class="full kohl">${emb.emblem(k, KOH, false)}<div><b>${a.name}, Kohinoor</b><p>${a.koh ? 'Earned, ma sha Allah. ' : ''}The rarest one. Only the principal gives it, to a student who shines in ${k === 'crown' ? 'everything' : a.for.toLowerCase()}.</p></div></div>
   ${won ? '<button type="button" class="full" id="acShare">Share this award</button>' : ''}${staff ? '<button type="button" class="full" id="acGive">Give this award</button>' : ''}`);
  if (won) $('#acShare').onclick = () => { dlg.close(); share.dialog(awShare(id, won.id)); };
  if (staff) $('#acGive').onclick = () => { dlg.close(); giveForm(id, k); };
}
const awRow = (id, a, staff) => `<div class="aw1"><button type="button" class="abd" data-a="shareAward" data-id="${esc(id)}" data-aid="${esc(a.id)}" aria-label="See ${esc(a.title)}">${awBadge(a)}</button><div><b>${esc(a.title)}</b><span class="muted">${esc(nice(a.awarded_on))}</span>${a.note ? `<p class="aq" dir="auto">${esc(a.note)}</p>` : ''}${share.row(`data-id="${esc(id)}" data-aid="${esc(a.id)}"`)}${staff && (isP() || !isKoh(a)) ? `<button class="sm" data-a="editAward" data-id="${esc(id)}" data-aid="${esc(a.id)}">Edit</button>` : ''}</div></div>`;
/* the badge being worked towards */
function nextBadge(id, r, done){
  const g = done < 30 && hifzGoal(id, r, done + 1).para; if (done >= 30) return '';
  return `<div class="aw1 next"><span class="abd">${emb.para(done + 1, true)}</span><div><b>Next badge: Para ${done + 1}</b><span class="muted">${g && g.at ? `${plural(g.left, 'page')} to go` : 'Coming up'}</span>${g ? `<div class="track"><i style="width:${g.at / g.pages * 100}%"></i></div>` : ''}</div></div>`;
}
/* on the main page: the newest award ready to share, and the others as small badges */
/* families see a new award at the top until they press the button. One at a time.
   Remembered for each person, on all their devices. */
const awSeen = () => Array.isArray(ui.awSeen) ? ui.awSeen : [];
function newAwards(id){
  if (!isS() && !isPa()) return ''; const from = addDays(today(), -21), a = (D.awards[id] || []).filter(x => (x.created_at || x.awarded_on).slice(0, 10) >= from && !awSeen().includes(x.id));
  return a.slice(0, 1).map(x => `<section class="newaw" role="status"><button type="button" class="abd" data-a="shareAward" data-id="${esc(id)}" data-aid="${esc(x.id)}" aria-label="See the award">${awBadge(x)}</button><div><small>${isS() ? 'You have a new award!' : `New award for ${esc((stu(id)?.name || '').split(' ')[0])}!`}</small><h3>${esc(x.title)}</h3>${x.note ? `<p dir="auto">${esc(x.note)}</p>` : ''}${share.row(`data-id="${esc(id)}" data-aid="${esc(x.id)}"`)}</div><button type="button" class="ok" data-a="awOk" data-aid="${esc(x.id)}">${a.length > 1 ? `Ma sha Allah! See the next one` : 'Ma sha Allah!'}</button></section>`).join('');
}
function awardsCard(id, r, aw, done){
  const more = aw.slice(1, 7), staff = isP() || isT(), st = acadState(id), near = staff ? st.find(a => a.reached > a.held) : st.filter(a => a.held < 3 && a.k !== 'crown' && a.n).sort((p, q) => q.part - p.part)[0];
  return `<div class="card awc"><div class="bar" style="margin:0 0 12px"><h3 class="grow" style="margin:0">Awards${aw.length ? ` <span class="muted">(${aw.length})</span>` : ''}</h3>${isP() || isT() ? `<button class="sm pri" data-a="giveAward" data-id="${esc(id)}">Give award</button>` : ''}${aw.length ? '<button class="sm" data-a="stab" data-v="awards">See all</button>' : ''}</div>
   ${aw.length ? awRow(id, aw[0]) : nextBadge(id, r, done)}
   ${more.length ? `<div class="abs">${more.map(a => `<button type="button" class="abd" data-a="shareAward" data-id="${esc(id)}" data-aid="${esc(a.id)}">${awBadge(a)}<span>${esc(a.title)}</span></button>`).join('')}</div>` : ''}
   ${near ? `<button type="button" class="near k-${near.k}" data-a="${staff ? 'giveAward' : 'acad'}" data-v="${near.k}" data-id="${esc(id)}">${emb.emblem(near.k, staff ? near.reached : near.held || 1, !staff && !near.held)}<span><b>${near.name}</b><small>${acadSay(near)}</small><span class="track"><i style="width:${near.part * 100}%"></i></span></span></button>` : ''}</div>`;
}

/* ---------- forms ---------- */
const dlg = $('#dlg');
const field = (name, label, val, type='text', extra='') => `<label class="${extra}">${label}<input name="${name}" type="${type==='pin'?'password':type}" value="${esc(val ?? '')}"${type==='number'?' step="any" min="0"':''}${type==='pin'?' inputmode="numeric"':''}${type==='pin'||type==='password'?' autocomplete="new-password"':''}></label>`;
const select = (name, label, opts, val, extra='') => `<label class="${extra}">${label}<select name="${name}">${opts.map(([v,t]) => `<option value="${esc(v)}" ${String(val ?? '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const gradeOpts = [['','—'],[4,'Excellent'],[3,'Good'],[2,'Average'],[1,'Weak']];
function open(html, onSave, onDelete){
  dlg.innerHTML = `<form method="dialog" autocomplete="off">${html}<p class="err full" id="ferr"></p><div class="acts">${onDelete ? '<button type="button" class="dang" id="fdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" id="fcan">Cancel</button><button class="pri" id="fsave">Save</button></div></form>`;
  const f = dlg.querySelector('form');
  f.onsubmit = async e => { e.preventDefault(); const b = $('#fsave'), label = b.textContent; b.disabled = true; b.textContent = 'Saving…';
    try { const res = await onSave(Object.fromEntries(new FormData(f)), f); if (typeof res === 'string') $('#ferr').textContent = res; else { dlg.close(); await refresh(); } }
    catch (err) { $('#ferr').textContent = err.message || String(err); }
    finally { b.disabled = false; b.textContent = label; } };
  $('#fcan').onclick = () => dlg.close();
  if (onDelete) $('#fdel').onclick = async () => { const b = $('#fdel'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete'; return; }
    try { await onDelete(); dlg.close(); await refresh(); } catch (err) { $('#ferr').textContent = err.message || String(err); } };
  addEyes(f); dlg.showModal(); f.querySelector('input[name],select')?.focus();
}
const clean = d => { for (const k in d) { if (typeof d[k] === 'string') d[k] = d[k].trim(); if (d[k] === '') d[k] = null; } return d; };
async function refresh(){ await loadAll(); const m = route.match(/^s-(.+)$/); const sid = route === 'me' ? me.student_id : m && m[1]; if (sid) await loadStudent(sid); render(); }
async function callLogin(body){ const { data, error } = await sb.functions.invoke('manage-login', { body }); if (error) { let msg = error.message; try { msg = (await error.context.json()).error || msg; } catch(e){} throw new Error(msg); } return data; }

/* a square photo of the middle of the picture, small enough for a circle. Drawing it again also drops the place and time hidden in a photo. */
async function squarePhoto(file){
  let b; try { b = await createImageBitmap(file); } catch (e) { throw new Error("This photo can't be read. Please choose a JPG or PNG."); }
  const n = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 480; // a tall photo keeps more of its upper part, where the face is
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480); x.drawImage(b, (b.width - n) / 2, (b.height - n) * .25, n, n, 0, 0, 480, 480);
  const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); if (!out) throw new Error('This photo could not be prepared. Please try another one.'); return out;
}
/* the picture part of the student and teacher forms: a photo, an avatar, or only the letters of the name */
const PP = { file: null, val: null };
function picPicker(x, groups){
  if (!PHOTO.ready) return isP() ? '<p class="full muted" style="margin:0">To add a photo or an avatar, first run the script <b>0014</b> in Supabase, SQL Editor.</p>' : '';
  return `<div class="full picp"><div class="pp1"><span id="ppNow">${av(x.name || '?', x.photo)}</span><div class="ppb"><label class="btn">${x.photo && !x.photo.startsWith('av:') ? 'Change photo' : 'Add a photo'}<input type="file" id="ppFile" accept="image/*"></label><button type="button" id="ppAv" aria-expanded="false">Choose an avatar</button><button type="button" id="ppNo" ${x.photo ? '' : 'hidden'}>Leave blank</button></div></div>
   <div id="ppAll" hidden>${groups.map(([t, w]) => `<p class="ptitle">${t}</p><div class="avpick">${avs.keys(w).map(k => `<button type="button" data-av="${k}" aria-label="${avs.label(k)}" title="${avs.label(k)}" class="${x.photo === 'av:' + k ? 'sel' : ''}">${avs.draw(k)}</button>`).join('')}</div>`).join('')}</div></div>`;
}
function picWire(x){
  PP.file = null; PP.val = x.photo || null; if (!$('#ppNow')) return; const nm = dlg.querySelector('[name=name]');
  const show = () => { $('#ppNow').innerHTML = PP.file ? `<span class="av pic"><img src="${URL.createObjectURL(PP.file)}" alt=""></span>` : av(nm.value || '?', PP.val); $('#ppNo').hidden = !PP.file && !PP.val; dlg.querySelectorAll('[data-av]').forEach(b => b.classList.toggle('sel', !PP.file && PP.val === 'av:' + b.dataset.av)); };
  $('#ppFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { PP.file = await squarePhoto(f); $('#ferr').textContent = ''; show(); } catch (err) { $('#ferr').textContent = err.message; } e.target.value = ''; };
  $('#ppAv').onclick = e => { const a = $('#ppAll'); a.hidden = !a.hidden; e.target.setAttribute('aria-expanded', !a.hidden); };
  $('#ppNo').onclick = () => { PP.file = null; PP.val = null; show(); };
  $('#ppAll').onclick = e => { const b = e.target.closest('[data-av]'); if (b) { PP.file = null; PP.val = 'av:' + b.dataset.av; show(); } };
  nm.addEventListener('input', () => { if (!PP.file && !PP.val) show(); });
}
/* after the person is saved: put the photo in the store and write down where it is. The old photo is removed last. */
async function picSave(table, id, was){
  if (!PHOTO.ready || (!PP.file && PP.val === (was || null))) return; let to = PP.val;
  if (PP.file) { to = `${table}/${id}/${crypto.randomUUID()}.jpg`; await q(sb.storage.from('people').upload(to, PP.file, { contentType: 'image/jpeg' }), 'Uploading photo'); }
  await q(sb.from(table).update({ photo: to }).eq('id', id), 'Saving picture'); PP.file = null; PP.val = to;
  if (was && was !== to && !was.startsWith('av:')) await sb.storage.from('people').remove([was]);
}
const picDrop = p => p && !p.startsWith('av:') ? sb.storage.from('people').remove([p]) : null;

function studentForm(id){
  const s = id ? stu(id) : { admission_on: today(), paras_done: 0, status: 'active' }, login = id && loginOfStudent(id);
  open(`<h3>${id ? 'Edit student' : 'Add student'}</h3>${picPicker(s, [['Girls', 'girl'], ['Boys', 'boy']])}${field('name',"Student's name",s.name)}${field('father_name',"Father's name",s.father_name)}
   ${field('age','Age',s.age,'number')}${field('date_of_birth','Date of birth',s.date_of_birth,'date')}
   ${select('class_id','Class',[['','No class yet'],...D.classes.map(c => [c.id,c.name])],s.class_id)}${field('guardian_phone','Guardian phone',s.guardian_phone,'tel')}
   ${field('admission_on','Admission date',s.admission_on,'date')}${field('paras_done','Paras memorised (0–30)',s.paras_done,'number')}
   ${select('status','Status',[['active','Active'],['graduated','Graduated'],['left','Left']],s.status)}${field('graduated_on','Graduated on',s.graduated_on,'date')}
   ${fees.studentField(id)}
   <label class="full">Notes<textarea name="notes">${esc(s.notes||'')}</textarea></label>
   <fieldset class="pair"><legend>Student sign-in</legend>${login ? `<p class="full" style="margin:0">Username: <b>${esc(login)}</b></p>${field('pin','New PIN','','pin')}<p class="full muted hint">6 to 8 digits. Leave it empty to keep the old PIN.</p>` : `${field('username','Username',s.name ? s.name.toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'') : '')}${field('pin','PIN','','pin')}<p class="full muted hint">The username fills itself in from the name. The PIN is 6 to 8 digits.</p>`}</fieldset>`,
   async d => { clean(d); if (!d.name) return 'Name is needed.';
     const fee = d.monthly_fee; delete d.monthly_fee; if (fees.feeError(fee)) return fees.feeError(fee);
     let { username, pin } = d; delete d.username; delete d.pin;
     if (!login && pin && !username) username = d.name.toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
     if (pin && !/^\d{6,8}$/.test(pin)) return 'PIN must be 6 to 8 digits.';
     d.age = num(d.age); d.paras_done = Math.max(0, Math.min(30, Math.round(num(d.paras_done) || 0)));
     let sid = id;
     if (id) await q(sb.from('students').update(d).eq('id', id), 'Saving student');
     else sid = (await q(sb.from('students').insert(d).select('id').single(), 'Saving student')).id;
     try { await picSave('students', sid, s.photo); } catch (e) { if (id) throw e; } // a new student is already saved: don't add them twice
     try { await fees.saveStudent(sid, fee, !id); } catch (e) { if (id) throw e; }
     if (!login && username && pin) await callLogin({ action:'create', student_id:sid, username, pin });
     else if (login && pin) await callLogin({ action:'reset_pin', student_id:sid, pin });
     else if (!login && username && !pin && !id) toast('Student saved. Add a PIN later to make their login.');
     if (!id) location.hash = 's-' + sid; },
   id ? async () => { if (login) await callLogin({ action:'delete', student_id:id }); await picDrop(s.photo); await q(sb.from('students').delete().eq('id', id), 'Deleting'); location.hash = 'students'; } : null);
  picWire(s); fillUser();
}
function teacherForm(id){
  const t = id ? tch(id) : { active: true }, acc = id && D.profiles.find(p => p.role === 'teacher' && p.teacher_id === id), login = acc && (acc.username || acc.email);
  open(`<h3>${id ? 'Edit teacher' : 'Add teacher'}</h3>${picPicker(t, [['Women', 'woman'], ['Men', 'man']])}${field('name','Name',t.name)}${select('subject','Teaches',[['Hifz','Hifz'],['Nazra','Nazra'],['Tajweed','Tajweed'],['Calligraphy','Calligraphy'],['Other','Other']],t.subject)}
   ${field('phone','Phone',t.phone,'tel')}${field('joined_on','Joined on',t.joined_on,'date')}${select('active','Status',[['true','Teaching now'],['false','Not active']],String(t.active))}
   <label class="full">Notes<textarea name="notes">${esc(t.notes||'')}</textarea></label>
   <fieldset class="pair"><legend>Teacher sign-in</legend>${login ? `<p class="full" style="margin:0">Signs in with: <b>${esc(login)}</b></p>${field('pin','New password (leave empty to keep)','','password')}`
     : `<p class="full muted" style="margin:0">Give these to the teacher. They sign in on the “Teacher / parent” tab.</p>${field('username','Username',slug(t.name))}${field('pin','Password','','password')}<p class="full muted hint">The password needs 6 or more characters. No email is needed.</p>`}</fieldset>`,
   async d => { clean(d); if (!d.name) return 'Name is needed.'; d.active = d.active === 'true';
     let { username, pin } = d; delete d.username; delete d.pin;
     if (!login && pin && !username) username = slug(d.name);
     if (pin && pin.length < 6) return 'Password must be at least 6 characters.';
     if (!login && pin && !/^[a-z0-9._-]{3,30}$/.test(username = username.toLowerCase())) return 'Username: 3 to 30 letters or numbers, no spaces.';
     let tid = id;
     if (id) await q(sb.from('teachers').update(d).eq('id', id), 'Saving'); else tid = (await q(sb.from('teachers').insert(d).select('id').single(), 'Saving')).id;
     try { await picSave('teachers', tid, t.photo); } catch (e) { if (id) throw e; }
     if (!login && pin) { await callLogin({ action:'create', teacher_id:tid, username, pin }); toast(`Login ready: ${username}`); }
     else if (login && pin) { await callLogin({ action:'reset_pin', teacher_id:tid, pin }); await sb.from('password_requests').update({ done_at: new Date().toISOString() }).eq('profile_id', acc.id).is('done_at', null); toast('New password saved'); } },
   id ? async () => { if (acc) await callLogin({ action:'delete', teacher_id:id }); await picDrop(t.photo); await q(sb.from('teachers').delete().eq('id', id), 'Deleting'); } : null);
  picWire(t); fillUser();
}
/* the username follows the name until someone types their own */
function fillUser(){
  const un = dlg.querySelector('[name=username]'), nm = dlg.querySelector('[name=name]');
  if (un && nm) { un.oninput = () => un.dataset.typed = 1; nm.addEventListener('input', () => { if (!un.dataset.typed) un.value = slug(nm.value); }); }
}
function classForm(id){
  const c = id ? cls(id) : {};
  open(`<h3>${id ? 'Edit class' : 'Add class'}</h3>${field('name','Class or group name',c.name)}${select('teacher_id','Teacher',[['','Not set'],...D.teachers.filter(t => t.active).map(t => [t.id,t.name])],c.teacher_id)}
   ${field('timing','Timing',c.timing,'text','full')}<label class="full">Notes<textarea name="notes">${esc(c.notes||'')}</textarea></label>`,
   async d => { clean(d); if (!d.name) return 'Name is needed.';
     if (id) await q(sb.from('classes').update(d).eq('id', id), 'Saving'); else await q(sb.from('classes').insert(d), 'Saving'); },
   id ? () => q(sb.from('classes').delete().eq('id', id), 'Deleting') : null);
}
function personForm(pid){
  const p = D.profiles.find(x => x.id === pid), kids = D.links.filter(l => l.parent_id === pid).map(l => l.student_id);
  open(`<h3>${esc(p.full_name || p.email)}</h3><p class="full muted" style="margin:0">${esc(p.email||'')}</p>
   ${select('role','Role',[['pending','Waiting (no access)'],['teacher','Teacher'],['parent','Parent'],['principal','Principal (full access)']],p.role,'full')}
   <label class="chk full"><input type="checkbox" name="confirmP">If giving the Principal role: yes, give this person full access to everything</label>
   ${select('teacher_id','If teacher: which teacher record',[['','—'],...D.teachers.map(t => [t.id,t.name])],p.teacher_id,'full')}
   <fieldset><legend>If parent: their children</legend>${D.students.filter(s => s.status !== 'left').sort(byName).map(s => `<label class="chk"><input type="checkbox" name="kid_${esc(s.id)}" ${kids.includes(s.id)?'checked':''}>${esc(s.name)}</label>`).join('') || '<span class="muted">No students yet</span>'}</fieldset>`,
   async d => {
     if (d.role === 'principal' && p.role !== 'principal' && !d.confirmP) return 'Principal gets full access to everything. Tick the box to confirm, or pick another role.';
     if (d.role === 'teacher' && !d.teacher_id) return 'Pick the teacher record for this account (add the teacher first if needed).';
     await q(sb.from('profiles').update({ role: d.role, teacher_id: d.role === 'teacher' ? d.teacher_id : null }).eq('id', pid), 'Saving');
     const want = d.role === 'parent' ? Object.keys(d).filter(k => k.startsWith('kid_')).map(k => k.slice(4)) : [];
     const del = kids.filter(k => !want.includes(k)), add = want.filter(k => !kids.includes(k));
     if (del.length) await q(sb.from('parent_students').delete().eq('parent_id', pid).in('student_id', del), 'Saving');
     if (add.length) await q(sb.from('parent_students').insert(add.map(student_id => ({ parent_id: pid, student_id }))), 'Saving');
   },
   () => q(sb.from('profiles').update({ role: 'pending', teacher_id: null }).eq('id', pid), 'Removing access'));
  $('#fdel').textContent = 'Remove access';
  dlg.querySelector('[name=role]').value = p.role;
}
function parasForm(sid){
  const s = stu(sid);
  open(`<h3>Paras memorised · ${esc(s.name)}</h3>${field('n','Paras fully memorised (0–30)',s.paras_done,'number','full')}`,
   async d => { const n = Math.round(num(d.n)); if (n == null || n < 0 || n > 30) return 'Use a number from 0 to 30.'; await q(sb.rpc('set_paras_done', { sid, n }), 'Saving'); });
}
function recordForm(sid, date){
  const recs = D.lessons[sid] || [], x = date ? recs.find(r => r.date === date) || {} : {}, last = recs.filter(r => r.sabaqPara)[recs.filter(r => r.sabaqPara).length-1] || {};
  const paraOpts = [['','—'], ...Array.from({length:30}, (_,i) => [i+1, 'Para '+(i+1)])];
  const prev = recs.filter(r => r.date < (date || today()) && r.portions && Object.keys(r.portions).length).reverse().map(r => r.portions);
  const cur = x.portions || {}, sug = suggest(prev, cur), pk = k => PT.ready() ? PT.picker(k, cur[k] || sug[k], sug[k] && !cur[k] ? 'Suggested from earlier lessons. Change it if needed.' : '') : '';
  open(`<h3>${date ? 'Edit lesson' : 'Log lesson'} · ${esc(stu(sid)?.name)}</h3>${field('date','Date',x.date || today(),'date')}
   ${select('status','Attendance',[['present','Present'],['absent','Absent'],['leave','On leave'],['holiday','Holiday']],x.status || 'present')}
   <fieldset><legend>1. Sabqi (revision of recent lessons)</legend>${pk('sabqi')}${field('sabqi','Note (optional)',x.sabqi)}${select('sabqiGrade','How well',gradeOpts,x.sabqiGrade)}</fieldset>
   <fieldset><legend>2. Sabaq (new lesson recited)</legend>${pk('sabaq')}${select('sabaqPara','Para',paraOpts,x.sabaqPara ?? last.sabaqPara)}${field('lines','Lines (filled in from the ayat if left empty)',x.lines,'number')}<div class="full" id="pWarn" hidden></div>${field('sabaq','Note (optional)',x.sabaq)}${select('sabaqGrade','How well',gradeOpts,x.sabaqGrade)}</fieldset>
   <fieldset><legend>3. Manzil (revision of older paras)</legend>${pk('manzil')}${field('manzil','Note (optional)',x.manzil)}${select('manzilGrade','How well',gradeOpts,x.manzilGrade)}</fieldset>
   <fieldset><legend>4. Tarjama (translation of the sabaq)</legend>${PT.ready() && !cur.tarjama ? `<label class="chk full"><input type="checkbox" name="tarSame" checked>Same ayat as today's sabaq</label>` : ''}${pk('tarjama')}${field('tarjama','Note (optional)',x.tarjama)}${select('tarjamaGrade','How well',gradeOpts,x.tarjamaGrade)}</fieldset>
   <fieldset><legend>5. Writing the sabaq</legend>${select('writingDone','Written?',[['','—'],['true','Yes, written'],['false','Not done']],x.writingDone == null ? '' : String(x.writingDone))}${select('writingGrade','Neatness',gradeOpts,x.writingGrade)}${field('calligraphy','Calligraphy /10',x.calligraphy,'number')}</fieldset>
   <label class="full">Remarks on the lesson <span class="muted">(the student can see these)</span><textarea name="remarks">${esc(x.remarks||'')}</textarea></label>
   <label class="full">Note for parents <span class="muted">(parents and principal only)</span><textarea name="pnote" maxlength="2000">${esc((D.notes[sid] || []).find(n => n.note_date === (x.date || today()))?.note || '')}</textarea></label>`,
   async (d, f) => { const pnote = d.pnote, tarSame = d.tarSame; delete d.pnote; delete d.tarSame; clean(d); if (!d.date) return 'Date is needed.';
     if (PT.ready()) { const po = {};
       for (const el of f.querySelectorAll('[data-portion]')) { const v = PT.read(el), nm = PS.find(z => z[0] === el.dataset.portion)[1];
         if (v?.bad) return `${nm}: those ayat are not right. Check the numbers.`; if (v && !(el.dataset.portion === 'sabaq' && !el.querySelector('[data-pp=a2]').value && !el.querySelector('[data-pp=p1]').value && sug.sabaq && !cur.sabaq)) po[el.dataset.portion] = v; }
       if (tarSame && po.sabaq) po.tarjama = po.sabaq;
       if (d.status && d.status !== 'present') { d.portions = {}; } else d.portions = po;
       if (PT.ok(po.sabaq)) { if (d.lines == null || d.lines === '') { const n = await PT.lines(po.sabaq); if (n != null) d.lines = n; } if (!d.sabaqPara) d.sabaqPara = PT.paraOf(PT.pageOf(po.sabaq.from)); } }
     for (const k of ['sabaqPara','lines','sabaqGrade','sabqiGrade','manzilGrade','tarjamaGrade','writingGrade','calligraphy']) d[k] = num(d[k]);
     d.writingDone = d.writingDone == null ? null : d.writingDone === 'true';
     if (d.calligraphy != null) d.calligraphy = Math.min(10, d.calligraphy);
     d.revision = x.revision ?? null; d.callNote = x.callNote ?? null;
     if (x.id && date !== d.date) { d.counts = { mistakes: x.mistakes ?? null, atkan: x.atkan ?? null, tajweed: x.tajweed ?? null }; await q(sb.from('lessons').delete().eq('id', x.id), 'Saving'); } // moved to another day: the counts go along
     await saveLessons([toRow(sid, d)], { [sid]: x.id && date === d.date ? toRow(sid, x) : null }, 'Saving lesson');
     const had = (D.notes[sid] || []).find(n => n.note_date === d.date); if ((pnote || '').trim() || had) await saveNote(sid, d.date, pnote); },
   x.id ? () => q(sb.from('lessons').delete().eq('id', x.id), 'Deleting') : null);
  PT.wire(dlg);
  let was = null; const f = dlg.querySelector('form'), box = $('#pWarn'), check = () => { const el = f.querySelector('[data-portion=sabaq]'), v = el && PT.read(el), sure = el && (el.querySelector('[data-pp=a2]').value || el.querySelector('[data-pp=p1]').value); const w = paraWarn(f.sabaqPara.value, sure ? v : null, f.sabaq.value, 'data-use="1"'); if (w !== was) { was = w; box.innerHTML = w; } box.hidden = !w; }; // redrawn only when it changes, or leaving a box would swallow the press on its button
  f.addEventListener('input', check); f.addEventListener('change', check); check();
  box.onclick = e => { const b = e.target.closest('[data-use]'); if (b) { f.sabaqPara.value = b.dataset.v; check(); } };
}
function holidayForm(){
  open(`<h3>Add holiday</h3>${field('holiday_date','Date',today(),'date')}${field('name','Name (e.g. Eid ul Fitr)','')}`,
   async d => { clean(d); if (!d.holiday_date || !d.name) return 'Date and name are needed.'; await q(sb.from('holidays').upsert(d), 'Saving holiday'); });
}
/* the personal line needs script 0013. Without it everything else about awards works. */
let noteOn = null;
async function awNotes(){ if (!noteOn) { const { error } = await sb.from('awards').select('note').limit(1); noteOn = !error; } return noteOn; }
async function giveForm(sid, key){
  const notes = await awNotes(), first = esc((stu(sid)?.name || '').split(' ')[0]), st = acadState(sid), best = a => a.reached > a.held ? a.reached : Math.min(3, a.held + 1);
  const opt = (v, art, name, tag = '') => `<label><input type="radio" name="pick" value="${esc(v)}" ${v === '@' + key ? 'checked' : ''}>${art}${esc(name)}${tag}</label>`;
  open(`<h3>Give ${first} an award</h3><p class="full ptitle" style="margin:0">The academy collection</p>
   <div class="pickaw" role="radiogroup" aria-label="Award">${st.map(a => opt('@' + a.k, emb.emblem(a.k, best(a)), a.name, `<small>${a.for}</small>${a.reached > a.held ? '<em>Ready</em>' : ''}`)).join('')}
   <div class="lvpick" id="awLv" hidden><div class="seg">${[1, 2, 3].map(l => `<label><input type="radio" name="lv" value="${l}">${LEVELS[l]}</label>`).join('')}</div><p class="muted" id="awSay"></p></div>
   <p class="ptitle">Special awards</p>${SPECIAL.filter(x => !x[3]).map(([t, i, c]) => opt(t, emb.special(i, pic.tone(c)), t)).join('')}${opt('*', emb.special('well', pic.tone()), 'Name your own')}</div>
   <label class="full" id="awOwn" hidden>Name of the award<input name="title" maxlength="60"></label>
   ${notes ? `<label class="full">A line for ${first} (optional)<input name="note" maxlength="200" placeholder="You read so beautifully today"></label><p class="full muted" style="margin:0">Only ${first}, the parents and the academy's staff see this line. It is not on the shared picture.</p>` : isP() ? '<p class="full muted" style="margin:0">To add a personal line, run the script 0013 in Supabase first.</p>' : ''}
   <button type="button" class="link full" id="awOther" style="justify-self:start">Finished para, full hifz, or an award with a photo</button>${isP() ? '<button type="button" class="link full" id="awKoh" style="justify-self:start">Your rare Kohinoor awards</button>' : ''}`,
   async d => { clean(d); if (!d.pick) return 'Please choose an award.'; const ac = d.pick[0] === '@' && ACAD.find(a => a.k === d.pick.slice(1)), title = ac ? `${ac.name}, ${LEVELS[d.lv]}` : d.pick === '*' ? d.title : d.pick; if (!title) return 'Please write a name for the award.';
     if (ac && (D.awards[sid] || []).some(x => x.title === title)) return `${stu(sid).name.split(' ')[0]} already has ${title}. Please choose another level.`;
     const row = { student_id: sid, kind: 'other', title, awarded_on: today(), is_public: false }; if (d.note) row.note = d.note;
     await q(sb.from('awards').insert(row), 'Saving'); toast('Award given'); });
  $('#fsave').textContent = 'Give award'; document.activeElement?.blur();
  const f = dlg.querySelector('form');
  const show = e => { const v = f.pick.value, a = v[0] === '@' && st.find(x => x.k === v.slice(1)), own = v === '*'; $('#awOwn').hidden = !own; $('#awLv').hidden = !a;
    if (e?.target.name === 'pick' && own) $('#awOwn input').focus(); if (!a) return; if (e?.target.name !== 'lv') f.lv.value = best(a);
    const l = +f.lv.value; f.querySelector(`[value="@${a.k}"]`).nextElementSibling.outerHTML = emb.emblem(a.k, l);
    $('#awSay').textContent = a.k === 'crown' ? `For a student with all six awards at ${LEVELS[l]}. ${first} has ${st.filter(x => x.k !== 'crown' && x.held >= l).length} of 6.` : `${LEVELS[l]} (${LVMEAN[l].toLowerCase()}): ${LVHOW[l].toLowerCase()} in ${a.for.toLowerCase()}. ${l <= a.held ? `${first} already has it.` : l <= a.reached ? `${first} has reached it.` : `${first} has not reached it yet, but you can still give it.`}`; };
  dlg.querySelector('.pickaw').onchange = show; if (key) show();
  $('#awOther').onclick = () => { dlg.close(); awardForm(sid); }; if ($('#awKoh')) $('#awKoh').onclick = () => { dlg.close(); kohForm(key, sid); };
}
/* ---------- the principal's awards ---------- */
async function loadKoh(){ const { data, error } = await sb.from('awards').select('*').ilike('title', '%, Kohinoor').order('awarded_on', { ascending: false }).limit(300); D.koh = error ? [] : data; }
const kohOf = (k, year) => (D.koh || []).filter(a => acad(a)?.k === k && stu(a.student_id) && (!year || a.awarded_on.slice(0, 4) === year));
function vAwards(){
  if (!D.koh) { loadKoh().then(() => { if (route === 'awards') render(); }); return '<p class="muted">Loading…</p>'; }
  const all = D.koh.filter(a => isKoh(a) && stu(a.student_id)), who = a => stu(a.student_id);
  return `<div class="bar"><h2 class="grow">The principal's awards</h2><button data-a="anyAward">Give another kind of award</button></div>
  <section class="kohh"><div class="kohm">${emb.emblem('crown', KOH)}</div><div><h3>Kohinoor</h3><p>The same seven awards at their rarest, set with diamonds. Only you can give them. Teachers can't, and the app never suggests them.</p></div></section>
  <div class="coll kohc">${ACAD.map(a => { const g = kohOf(a.k), l = g[0]; return `<button type="button" class="card k-${a.k}" data-a="koh" data-v="${a.k}">${emb.emblem(a.k, KOH)}<span class="cn"><i lang="ur" dir="rtl">${a.ur}</i><b>${a.name}</b><small>${a.for}</small></span><span class="last">${l ? `${av(who(l).name, who(l).photo)}<span>${esc(who(l).name.split(' ')[0])}<small>${esc(nice(l.awarded_on))}</small></span>` : '<small>Not given yet</small>'}</span></button>`; }).join('')}</div>
  ${all.length ? `<h3 class="sec">Given so far <span class="muted">(${all.length})</span></h3><div class="list">${all.map(a => `<a class="item" href="#s-${esc(a.student_id)}">${av(who(a).name, who(a).photo)}<div class="main"><b>${esc(who(a).name)}</b><span>${esc(acad(a).name)}${a.note ? ` · ${esc(a.note)}` : ''}</span></div><div class="side">${esc(nice(a.awarded_on))}</div><span class="kohs">${emb.emblem(acad(a).k, KOH)}</span></a>`).join('')}</div>` : ''}`;
}
const kidOpts = () => D.students.filter(s => s.status !== 'left').sort(byName).map(s => [s.id, s.name + (cls(s.class_id) ? ` (${cls(s.class_id).name})` : '')]);
async function kohForm(key, sid){
  const notes = await awNotes(); if (!D.koh) await loadKoh(); const a = ACAD.find(x => x.k === key) || ACAD[0], y = today().slice(0, 4);
  open(`<div class="full acn"><div class="kohm">${emb.emblem(a.k, KOH)}</div><i lang="ur" dir="rtl">${a.ur}</i><h3>${a.name}, Kohinoor</h3><p class="muted">${a.mean}. For a student who shines in ${a.k === 'crown' ? 'everything' : a.for.toLowerCase()}.</p></div>
   <div class="full kpick" role="group" aria-label="Which award">${ACAD.map(x => `<button type="button" data-kk="${x.k}" class="${x.k === a.k ? 'sel' : ''}" aria-label="${x.name}" title="${x.name}: ${x.for}">${emb.emblem(x.k, KOH)}</button>`).join('')}</div>
   ${select('sid', 'Student', [['', 'Choose a student'], ...kidOpts()], sid, 'full')}
   ${notes ? '<label class="full">Why you chose them (optional)<input name="note" maxlength="200" placeholder="A whole year of beautiful recitation"></label>' : ''}
   <p class="full muted" id="kohSay" style="margin:0"></p>${ann.designs() ? '<label class="chk full"><input type="checkbox" name="tell">Then write a decorated notice to congratulate them</label>' : ''}`,
   async d => { clean(d); if (!d.sid) return 'Please choose a student.'; const s = stu(d.sid), row = { student_id: d.sid, kind: 'other', title: `${a.name}, Kohinoor`, awarded_on: today(), is_public: false }; if (d.note) row.note = d.note;
     await q(sb.from('awards').insert(row), 'Saving'); D.koh = null; delete D.awards[d.sid]; delete D.lessons[d.sid]; toast(`${a.name}, Kohinoor given to ${s.name.split(' ')[0]}`);
     if (d.tell) setTimeout(() => ann.compose('congrats', { names: s.name, title: `${a.name}, Kohinoor` }), 60); });
  $('#fsave').textContent = 'Give award'; document.activeElement?.blur();
  const f = dlg.querySelector('form'), say = () => { const g = kohOf(a.k, y).map(x => stu(x.student_id).name.split(' ')[0]); $('#kohSay').textContent = g.length ? `Already given this year to ${g.join(', ')}. The fewer there are, the more each one means.` : 'Nobody has it this year.'; }; say();
  f.querySelector('.kpick').onclick = e => { const b = e.target.closest('[data-kk]'); if (b && b.dataset.kk !== a.k) { const was = f.sid.value; dlg.close(); kohForm(b.dataset.kk, was); } };
}
function anyAward(){ open(`<h3>Give an award</h3>${select('sid', 'To which student', [['', 'Choose a student'], ...kidOpts()], '', 'full')}`, async d => { if (!d.sid) return 'Please choose a student.'; if (!D.lessons[d.sid]) await loadStudent(d.sid); setTimeout(() => giveForm(d.sid), 60); }); $('#fsave').textContent = 'Next'; }
async function awardForm(sid, aid){
  const notes = await awNotes();
  const a = aid ? (D.awards[sid] || []).find(x => x.id === aid) : { kind:'para', awarded_on: today(), is_public: false };
  open(`<h3>${aid ? 'Edit award' : 'Add award'} · ${esc(stu(sid)?.name)}</h3>
   ${select('kind','Type',[['para','Finished a para'],['hifz_complete','Completed hifz'],...(a.kind === 'streak' ? [['streak','Streak']] : []),['writing','Beautiful writing'],['tarjama','Tarjama'],['calligraphy','Calligraphy'],['attendance','Attendance'],['other','Other']],a.kind)}
   ${select('para','Para (if any)',[['','—'],...Array.from({length:30},(_,i) => [i+1,'Para '+(i+1)])],a.para)}
   ${field('title','Title',a.title,'text','full')}${field('awarded_on','Date',a.awarded_on,'date')}
   ${notes ? field('note','A line for the student (optional)',a.note,'text','full') : ''}
   <label>Picture (optional)<input name="img" type="file" accept="image/png,image/jpeg,image/webp"></label>
   <label class="chk full"><input type="checkbox" name="is_public" ${a.is_public?'checked':''}>Allow a public share link (shows first name only)</label>`,
   async (d, f) => { clean(d); if (!d.title) d.title = d.kind === 'para' && d.para ? 'Completed Para ' + d.para : null; if (!d.title) return 'Please write a title.';
     const file = f.img.files[0]; delete d.img;
     const row = { student_id: sid, kind: d.kind, para: num(d.para), title: d.title, awarded_on: d.awarded_on || today(), is_public: !!d.is_public }; if (notes) { if ((d.note || '').length > 200) return 'Please keep the line under 200 letters.'; row.note = d.note; }
     if (file) { if (file.size > 5e6) return 'Picture must be under 5 MB.';
       const path = sid + '/' + crypto.randomUUID() + '.' + (file.type.split('/')[1] || 'png');
       await q(sb.storage.from('awards').upload(path, file, { contentType: file.type }), 'Uploading picture'); row.image_path = path; }
     if (aid) await q(sb.from('awards').update(row).eq('id', aid), 'Saving'); else await q(sb.from('awards').insert(row), 'Saving'); },
   aid ? () => q(sb.from('awards').delete().eq('id', aid), 'Deleting') : null);
}

/* ---------- routing and render ---------- */
function navHtml(){
  const items = isS() ? [['me','My progress'], ...(quranOn() ? [['q-' + me.student_id,'Quran','quran']] : [])] : isPa() ? [['kids','My children']] : isP() ? [['overview','Overview'],['register','Register'],['students','Students'],['fees','Fees'],['awards','Awards'],['announcements','Announcements'],['classes','Classes'],['teachers','Teachers'],['calendar','Calendar'],['feedback','Feedback'],['people','Accounts']] : [['overview','Home'],['register','Register'],['students','Students'],['feedback','Messages']];
  const cur = isS() ? (route.startsWith('w-') ? 'me' : route) : /^[sqw]-/.test(route) ? (isPa() ? 'kids' : 'students') : route, many = items.length > 5;
  const news = h => h==='people'&&(D.profiles.some(p=>p.role==='pending')||(D.pwreq||[]).length)||h==='feedback'&&isP()&&D.feedback.some(f=>!f.read_at)||h==='fees'&&fees.waiting(), dot = '<i class="dot" role="img" aria-label="Something new"></i>';
  return items.map(([h,t,i], n) => `<a href="#${esc(h)}" class="${cur===h?'on':''}${many && n > 3 ? ' x' : ''}"${cur===h?' aria-current="page"':''}>${ic(i || (h === 'me' || h === 'kids' ? 'overview' : h))}<span>${t}</span>${news(h) ? dot : ''}</a>`).join('')
    + (many ? `<button type="button" id="more" class="${items.slice(4).some(x => x[0] === cur) ? 'on' : ''}">${ic('more')}<span>More</span>${items.slice(4).some(x => news(x[0])) ? dot : ''}</button>` : '');
}
function render(){
  if (!me) return;
  let h = location.hash.slice(1);
  if (!h || !allowed(h)) { h = home(); history.replaceState(null, '', '#' + h); }
  route = h; setUi('route', h); document.body.classList.toggle('reading', h.startsWith('q-'));
  const a = document.activeElement, fid = a && a.id, pos = a && a.selectionStart;
  $('#nav').innerHTML = navHtml(); $('#nav').className = (n => n < 2 ? 'one' : n > 2 ? 'many' : '')($('#nav').querySelectorAll('a').length); // many: tablets show them all at the side
  $('#foot').hidden = !quranOn() || h.startsWith('q-') || h === 'credits';
  $('#main').innerHTML = h === 'credits' ? mz.credits() : h.startsWith('q-') ? mz.view(h.slice(2)) : h.startsWith('w-') ? words.view(h.slice(2)) : h === 'me' ? vStudent(me.student_id) : h.startsWith('s-') ? vStudent(h.slice(2)) : h === 'students' ? vStudents() : h === 'teachers' ? vTeachers() : h === 'classes' ? vClasses() : h === 'people' ? vPeople() : h === 'kids' ? vKids() : h === 'register' ? vRegister() : h === 'calendar' ? vCalendar() : h === 'feedback' ? vFeedback() : h === 'awards' ? vAwards() : h === 'fees' ? fees.view() : h === 'announcements' ? ann.view() : vOverview();
  if (h.startsWith('q-')) mz.mount();
  const rl = $('.rlist'), ro = rl?.querySelector('.on'); if (ro && rl.scrollWidth > rl.clientWidth) rl.scrollLeft = ro.offsetLeft - (rl.clientWidth - ro.offsetWidth) / 2; // on a phone the students are a row that moves sideways

  if (fid === 'q') { const qq = $('#q'); qq.focus(); try { qq.setSelectionRange(pos, pos); } catch(e){} }
}
function confirmLeave(){ if (!regCount()) return true; const ok = window.confirm('You have register entries that are not saved. Leave without saving?'); if (ok) { REG.dirty = new Set(); REG.noteDirty = new Set(); REG.key = ''; } return ok; }
let lastHash = location.hash;
addEventListener('hashchange', () => {
  const toQ = REG.toQ; REG.toQ = false;
  if (!toQ && lastHash === '#register' && location.hash !== '#register' && regCount() && !confirmLeave()) { history.replaceState(null, '', '#register'); return; }
  lastHash = location.hash; if (location.hash.startsWith('#award-')) { showShared(location.hash.slice(7)); return; } render(); scrollTo(0,0); });
$('#nav').addEventListener('click', e => { if (e.target.closest('#more')) $('#nav').classList.toggle('open'); else if (e.target.closest('a') || e.target === $('#nav')) $('#nav').classList.remove('open'); });
addEventListener('click', e => { if (!e.target.closest('#nav')) $('#nav').classList.remove('open'); });
$('#main').addEventListener('click', async e => {
  const go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
  const wd = e.target.closest('[data-word],[data-words]'); if (wd) { wd.dataset.word ? mz.openAt(wd.dataset.sid, +wd.dataset.page, wd.dataset.word.split(' ')) : words.open(wd.dataset.sid, wd.dataset.words); return; }
  const hr = e.target.closest('[data-hear]'); if (hr) { lsn.who(hr.dataset.hear); return; }
  const wa = e.target.closest('[data-wa]'); if (wa) { words.click(wa); return; }
  const sg = e.target.closest('[data-seg]'); if (sg) { setUi(sg.dataset.seg, sg.dataset.v); render(); return; }
  const sd = e.target.closest('[data-sumday]'); if (sd) { setUi('sumDay', sd.dataset.sumday); render(); return; }
  const rs = e.target.closest('[data-regsid]'); if (rs) { REG.sid = rs.dataset.regsid; const bar = rs.closest('.savebar'); render(); if (bar) scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const ro = e.target.closest('[data-regnoteopen]'); if (ro) { REG.noteOpen = ro.dataset.regnoteopen; render(); $('#regNote').focus(); return; }
  const pk = e.target.closest('[data-pick]'); if (pk) { portionDialog(pk.dataset.pick, pk.dataset.sess); return; }
  const rc = e.target.closest('[data-reg]'); if (rc) { const sid = rc.dataset.reg, k = rc.dataset.k; let v = rc.dataset.v;
    v = k === 'status' ? v : k === 'writingDone' ? v === 'true' : +v; const row = REG.rows[sid] = REG.rows[sid] || { status: 'present' };
    row[k] = row[k] === v && k !== 'status' ? null : v;
    if (k === 'writingGrade') row.writingDone = row[k] == null ? null : true; if (k === 'writingDone' && v === false) row.writingGrade = null; // a grade means it was written
    REG.dirty.add(sid); render(); return; }
  const li = e.target.closest('[data-listen]'); if (li) { const sid = li.dataset.listen, a = li.dataset.sess, x = REG.rows[sid] || {}, po = x.portions?.[a], sg = !PT.ok(po) && PT.ready() ? suggest(REG.prev?.[sid] || [], x.portions || {})[a] : po;
    li.disabled = true; REG.sid = sid; if (regCount()) await saveRegister(); // nothing typed so far is lost while the Quran is open
    REG.toQ = true; mz.listen(sid, a, PT.ready() && sg?.from ? PT.pageOf(sg.from) : 0, 'register'); return; }
  const up = e.target.closest('[data-usepara]'); if (up) { REG.rows[up.dataset.usepara].sabaqPara = +up.dataset.v; REG.dirty.add(up.dataset.usepara); render(); return; }
  if (e.target.closest('#regSave')) { saveRegister(); return; }
  const nt = e.target.closest('[data-net]'); if (nt) { share.send(nt.dataset.net, awShare(nt.dataset.id, nt.dataset.aid)); return; }
  const fe = e.target.closest('[data-fee]'); if (fe) { fees.click(fe); return; }
  const an = e.target.closest('[data-ann]'); if (an) { ann.click(an); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const id = b.dataset.id, P = isP(), T = P || isT();
  if (b.dataset.a === 'acad') { acadSheet(id, b.dataset.v); return; }
  if (b.dataset.a === 'shareAward') { share.dialog(awShare(id, b.dataset.aid)); return; }
  if (b.dataset.a === 'awOk') { setUi('awSeen', [...awSeen(), b.dataset.aid].slice(-60)); render(); return; }
  if (b.dataset.a === 'shareGoal') { const s = stu(id), g = hifzGoal(id, D.lessons[id] || [], 31);
    share.dialog({ title: `${plural(g.week, 'new line')} this week. Weekly hifz goal reached`, name: (s.name||'').split(' ')[0], date: today(), big: g.week, small: 'LINES' }); return; }
  if (b.dataset.a === 'noWords') { noWordsSheet(id, b.dataset.v); return; }
  if (b.dataset.a === 'act') { actSheet(id, b.dataset.v); return; }
  if (b.dataset.a === 'day') { if (matchMedia('(min-width:900px)').matches) { setUi('calDay', b.dataset.date); render(); } else daySheet(id, b.dataset.date); return; }
  if (b.dataset.a === 'paraMap') { paraSheet(id); return; }
  if (b.dataset.a === 'stab') { setUi('stab', b.dataset.v); render(); return; }
  if (b.dataset.a === 'showAll') { SHOWALL.add(id); render(); return; }
  if (b.dataset.a === 'notesAll') { NOTESALL.add(id); render(); return; }
  if (b.dataset.a === 'fbRead' && P) { await q(sb.from('feedback').update({ read_at: new Date().toISOString() }).eq('id', b.dataset.fid), 'Saving'); await refresh(); return; }
  if (b.dataset.a === 'fbDel' && P) { if (!window.confirm('Delete this feedback for good?')) return; await q(sb.from('feedback').delete().eq('id', b.dataset.fid), 'Deleting'); await refresh(); return; }
  if (b.dataset.a === 'pwDone' && P) { await q(sb.from('password_requests').update({ done_at: new Date().toISOString() }).eq('id', id), 'Saving'); await refresh(); return; }
  if (b.dataset.a === 'delHoliday') { await q(sb.from('holidays').delete().eq('holiday_date', b.dataset.date), 'Removing'); await refresh(); return; }
  ({ addStudent: P && (() => studentForm()), editStudent: P && (() => studentForm(id)), addTeacher: P && (() => teacherForm()), pwReset: P && (() => pwResetForm(id)), editTeacher: P && (() => teacherForm(id)),
     koh: P && (() => kohForm(b.dataset.v)), anyAward: P && (() => anyAward()), addClass: P && (() => classForm()), editClass: P && (() => classForm(id)), editPerson: P && (() => personForm(id)),
     addRecord: T && (() => recordForm(id)), editRecord: T && (() => recordForm(id, b.dataset.date)), paras: T && (() => parasForm(id)),
     giveAward: T && (() => giveForm(id, b.dataset.v)), editAward: T && (() => awardForm(id, b.dataset.aid)), addHoliday: P && (() => holidayForm()), note: T && (() => noteForm(id)), hearWhat: T && (() => lsn.what(id)), feedback: (isPa() || isT()) && (() => feedbackForm()) })[b.dataset.a]?.();
});
$('#main').addEventListener('input', e => { if (e.target.id === 'q') { setUi('q', e.target.value); render(); }
  const touched = () => { const sv = $('#regSave'); sv.disabled = false; sv.textContent = regSaveText(); };
  const rn = e.target.dataset.regnote; if (rn) { REG.notes[rn] = e.target.value; REG.noteDirty.add(rn); touched(); return; }
  const ri = e.target.dataset.regin; if (ri) { REG.rows[ri][e.target.dataset.k] = num(e.target.value); if (e.target.dataset.k === 'lines') REG.rows[ri].autoLines = false; REG.dirty.add(ri); touched(); } });
$('#main').addEventListener('change', async e => {
  if (fees.change(e.target)) return;
  if (e.target.id === 'fc') { setUi('c', e.target.value); render(); return; }
  if (e.target.id === 'fs') { setUi('st', e.target.value); render(); return; }
  if (e.target.id === 'fbT') { setUi('fbT', e.target.value); render(); return; }
  if (e.target.id === 'fbA') { setUi('fbA', e.target.value); render(); return; }
  if (e.target.id === 'regClass' || e.target.id === 'regDate') { if (regCount() && !confirmLeave()) { render(); return; } if (e.target.id === 'regClass') setUi('regClass', e.target.value); else REG.date = e.target.value; REG.key = ''; render(); return; }
  if (e.target.dataset.regin && e.target.tagName === 'SELECT') { REG.rows[e.target.dataset.regin][e.target.dataset.k] = num(e.target.value); REG.dirty.add(e.target.dataset.regin); render(); return; }
  if (e.target.dataset.off != null) { const i = +e.target.dataset.off; const off = e.target.checked ? [...new Set([...D.off, i])] : D.off.filter(x => x !== i);
    await q(sb.from('academy_settings').update({ weekly_off: off.sort(), updated_at: new Date().toISOString() }).eq('id', 1), 'Saving'); D.off = off; toast('Saved'); return; }
  const mv = e.target.dataset.move;
  if (mv && isP()) { await q(sb.from('students').update({ class_id: e.target.value || null }).eq('id', mv), 'Moving student'); toast((stu(mv)?.name || 'Student') + ' moved'); await refresh(); }
});
/* ---------- with and without internet ---------- */
/* The strip on top: no internet, and what is still waiting to be sent. */
const SES = { sabaq: 'Sabaq', sabqi: 'Sabqi', manzil: 'Manzil', test: 'Test' };
const waitName = r => r.results ? 'Revision test' : r.t === 'lesson' ? 'Register' : r.t === 'note' ? 'Note for parents' : `${SES[r.session]} on the Quran`;
function waitList(){ const out = [], seen = new Set(); for (const r of off.list()) { const k = r.marks ? r.student_id + r.session + r.heard_at : r.id; if (seen.has(k)) continue; seen.add(k); out.push(r); } return out; }
function netBar(){
  const el = $('#net'); if (!el) return; const n = me ? waitList().length : 0, bad = me && !off.down && off.list().some(r => off.why[r.id]);
  const at = off.at ? new Date(off.at) : null, when = at ? `${ymd(at) === today() ? 'today' : nice(ymd(at)).replace(/^Yesterday/, 'yesterday')} at ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '';
  el.hidden = !me || !(off.down || n);
  el.innerHTML = el.hidden ? '' : `<div class="netb ${off.down ? 'off' : ''}" role="status"><p><b>${off.down ? 'No internet' : bad ? 'Not sent yet' : 'Sending'}</b><span>${n ? `${plural(n, 'thing')} saved on this device${off.down ? ', sent when the internet is back.' : bad ? ' could not be sent.' : '.'}` : isT() || isP() ? 'You can go on listening and filling the register.' : `You see what was saved here${when ? ' ' + when : ''}.`}</span></p><span class="netk">${n ? '<button type="button" class="sm" id="netW">See</button>' : ''}${off.down ? '<button type="button" class="sm" id="netT">Try now</button>' : ''}</span></div>`;
  if ($('#netW')) $('#netW').onclick = waitSheet;
  if ($('#netT')) $('#netT').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Trying…'; if (!await off.probe()) toast('Still no internet.'); netBar(); };
  const g = $('#gateBox .login'); if (g && $('#lf')) { let p = $('#gnet'); if (!p) { p = document.createElement('p'); p.id = 'gnet'; p.className = 'gnet'; g.querySelector('h2')?.after(p) || g.prepend(p); }
    const o = off.others(); p.textContent = [off.down ? 'No internet. You can still sign in to an account that was used on this device before.' : '', o ? `${plural(o, 'thing')} saved on this device ${o > 1 ? 'are' : 'is'} waiting. Sign in with internet to send ${o > 1 ? 'them' : 'it'}.` : ''].filter(Boolean).join(' '); p.hidden = !p.textContent; }
}
function waitSheet(){
  const rows = waitList(); if (!rows.length) { dlg.close(); return; }
  dlg.innerHTML = `<form method="dialog"><h3>Saved on this device</h3><p class="full muted" style="margin:0">These are sent by themselves when there is internet. Do not clear this browser's data before that.</p>
   <div class="full netl">${rows.map(r => `<div><p><b>${esc(stu(r.student_id)?.name || 'Student')}</b><span>${waitName(r)}, ${esc(nice(r.date || r.lesson_date || r.tested_on))}</span>${off.why[r.id] ? `<em>${esc(off.why[r.id])}</em>` : ''}</p>${off.why[r.id] ? `<button type="button" class="sm dang" data-drop="${esc(r.id)}">Throw away</button>` : ''}</div>`).join('')}</div>
   <div class="acts">${off.down ? '' : '<button type="button" id="netS">Send now</button>'}<button class="pri">Close</button></div></form>`;
  if ($('#netS')) $('#netS').onclick = async () => { $('#netS').disabled = true; await mz.flush(); netBar(); waitSheet(); };
  dlg.querySelector('.netl').onclick = e => { const b = e.target.closest('[data-drop]'); if (!b) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again'; return; } const r = off.list().find(x => x.id === b.dataset.drop); for (const x of off.list()) if (x.id === r.id || (r.marks && x.marks && x.heard_at === r.heard_at && x.student_id === r.student_id && x.session === r.session)) off.drop(x.id); netBar(); waitSheet(); };
  if (!dlg.open) dlg.showModal();
}
/* The internet is back: send what waits, then show the newest. Someone who is listening or typing is not interrupted. */
async function netBack(){
  if (!me) { if ($('#lf')) netBar(); return; }
  const { data: p } = await sb.from('profiles').select('*').eq('id', me.id).single(); if (!me || off.down) return;
  if (p && p.role !== me.role) { location.reload(); return; }
  saveUi(); await mz.flush(); if (!me || off.down) return;
  if (route.startsWith('q-') || dlg.open || regCount()) await loadAll(); else { REG.key = ''; await refresh(); }
  getReady();
}
/* A little after signing in, everything needed without internet is fetched. */
let readyT = 0;
function getReady(){
  clearTimeout(readyT); readyT = setTimeout(async () => { if (!me || off.down) return; const id = me.id, ids = D.students.filter(s => s.status === 'active').map(s => s.id);
    try { if (await off.prepare(ids, !isS(), quranOn() ? mz.keepAll : async () => {}) && me?.id === id) toast('This device is ready. The app now also works without internet.'); } catch (e) { console.warn(e); } }, 2500);
  off.known([me.email, me.username && me.username + '@' + (isS() ? C.KID_DOMAIN : STAFF), me.username]);
}
share = window.makeShare({ $, esc, toast, dlg, longDay, pic });
fees = window.makeFees({ pic, sb, $, esc, toast, q, D, ui: () => ui, setUi, stu, cls, demoTag, field, select, num, clean, open, dlg, me: () => me, isP, isS, isPa, ymd, today, render: () => render(), refresh, nice, av, share, plural });
ann = window.makeAnnouncements({ sb, $, esc, q, toast, D, ui: () => ui, setUi, field, select, clean, open, dlg, isP, ymd, today, isHome: () => route === home() || route === 'announcements', render: () => render(), refresh, me: () => me, av, NT: window.makeNotices({ esc, emb, medal: t => { const a = { title: t, kind: 'other' }; return acad(a) || spec(a).length ? awArt(a) : emb.emblem('crown', 3); } }) });
mz = window.makeMushaf({ off, netBar, sb, $, esc, toast, today, stu, dlg, canMark: canHear, isP, canTest: () => !!D.hearOn, portionOf: (a, b) => PT.ready() ? PT.byPages(PT.printed(a), PT.printed(b)) : null, userId: () => me?.id, rerender: () => render(),
  backTo: sid => isS() ? 'me' : 's-' + sid,
  afterSave: async sids => {
    for (const sid of sids) { delete D.lessons[sid]; delete MK[sid]; lsn.drop(sid); }
    if (!REG.dirty.size) REG.key = '';
    else { const kids = Object.keys(REG.rows); await loadHeard(kids, REG.date || today()); } // keep taps that are not saved yet
    await loadAll(); if (route.startsWith('w-') || route === 'register' || route === 'overview') render(); } });
words = window.makeWords({ mz, $, esc, toast, today, nice, plural, stu, canMark: canHear, isP, isS, userId: () => me?.id, route: () => route, render: () => render(), backTo: sid => isS() ? 'me' : 's-' + sid });
/* where today's portion most likely starts, from the lessons before */
async function hearPage(sid, k){
  await PT.load(); const { data } = await sb.from('lessons').select('portions,lesson_date').eq('student_id', sid).not('portions', 'is', null).order('lesson_date', { ascending: false }).limit(8);
  const all = data || [], now = all.find(x => x.lesson_date === today())?.portions, p = now?.[k]?.from ? now[k] : suggest(all.filter(x => x.lesson_date < today()).map(x => x.portions), now || {})[k];
  return PT.ready() && p?.from ? PT.pageOf(p.from) : 0; // a new sabaq is known by its first ayah only
}
lsn = window.makeListen({ sb, $, esc, toast, D, mz, pic, dlg, today, nice, plural, stu, cls, av, lvl, gword, chip, isP, isT, canHear, startPage: hearPage, route: () => route, render: () => render(),
  students: () => D.students.filter(s => s.status === 'active' && (isP() || myClassIds().includes(s.class_id))),
  toRegister: sid => { REG.sid = sid; REG.date = today(); REG.key = ''; setUi('regClass', stu(sid).class_id); return 'register'; } });
off.start(sb, { change: () => { netBar(); }, back: netBack, out: async () => { if (!me) return; me = null; await off.leave(); localStorage.removeItem(sb.auth.storageKey); dlg.close(); showSignIn(); toast('Please sign in again. Nothing saved on this device is lost.'); } });
start();
}
