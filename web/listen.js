/* Listening to a student: the "Listen" section on the first page of the teacher and the principal, who to
   listen to, and what the principal heard. The database records who listened (0015), never this page. */
window.makeListen = ({ sb, $, esc, toast, D, mz, pic, dlg, today, nice, plural, stu, cls, av, lvl, gword, chip, isP, isT, canHear, students, startPage, toRegister, route, render }) => {
const KIND = { sabaq: ['Sabaq', 'New lesson'], sabqi: ['Sabqi', 'Recent lessons'], manzil: ['Manzil', 'Older paras'], test: ['Take a test', 'Any para'] };
const NAME = { sabaq: 'Sabaq', sabqi: 'Sabqi', manzil: 'Manzil', test: 'Test', words: 'Test of marked words' };
const icon = k => k === 'test' ? 'mic' : k === 'words' ? 'tick' : k;
const first = s => esc((s?.name || '').split(' ')[0]);
const kinds = () => Object.keys(KIND).filter(k => k !== 'test' || D.hearOn);
const mine = r => (r.heard_role === 'principal') === isP();
const heard = (sid, k) => (D.heardToday || []).filter(r => r.student_id === sid && (!k || r.session === k));

/* For one lesson on one day the teacher's listening counts, and the principal's when the teacher has not heard it.
   Tests stand on their own. The database counts the same way, in heard_counts. */
const counted = rs => rs.filter(r => r.session !== 'test' && (r.heard_role !== 'principal' || !rs.some(t => t.session === r.session && t.lesson_date === r.lesson_date && t.heard_role !== 'principal')));

/* ---------- on the first page ---------- */
function home(){
  if (!students().length) return '';
  if (!canHear()) return isP() ? '<div class="alert"><span class="grow"><b>Listening to students</b> turns on for you after the database script 0015 is run in Supabase.</span></div>' : '';
  const done = new Set((D.heardToday || []).filter(mine).map(r => r.student_id)), n = students().filter(s => done.has(s.id)).length;
  return `<section class="card lsn" aria-labelledby="lsnH"><div class="lsh"><div><h3 id="lsnH">Listen today</h3><p>${isP() ? 'Choose what to hear, then any student. Parents will see that the principal listened.' : 'Choose what to hear, then the student.'}</p></div><span class="lsc"><b>${n}</b> of ${students().length} heard ${isP() ? 'by you ' : ''}today</span></div>
   <div class="lsb">${kinds().map(k => `<button type="button" class="k-${k}" data-hear="${k}">${chip(icon(k))}<span><b>${KIND[k][0]}</b><small>${KIND[k][1]}</small></span></button>`).join('')}</div></section>`;
}
function status(s, k){
  const rs = heard(s.id, k), me = rs.some(mine), other = rs.some(r => !mine(r)), half = mz.half(s.id, k);
  return half ? '<em class="half">Not finished</em>' : [me ? `<em class="ok">${pic.ic('tick')}${isP() ? 'You heard it' : 'Heard'}</em>` : '', other ? `<em>${isP() ? 'Teacher heard it' : `${pic.ic('star')}Principal heard it`}</em>` : ''].join('');
}
/* choose the student */
function who(k){
  const all = students().map(s => ({ s, done: heard(s.id, k).some(mine) })).sort((a, b) => a.done - b.done || a.s.name.localeCompare(b.s.name));
  dlg.innerHTML = `<form method="dialog"><h3>${k === 'test' ? 'Who will take the test?' : `Whose ${NAME[k].toLowerCase()}?`}</h3>${all.length > 7 ? '<input class="full" type="search" id="lsQ" autocomplete="off" aria-label="Search students" placeholder="Search by name or class">' : ''}
   <div class="full lsl">${all.map(({ s }) => `<button type="button" data-sid="${esc(s.id)}" data-t="${esc((s.name + ' ' + (cls(s.class_id)?.name || '')).toLowerCase())}">${av(s.name, s.photo)}<span><b>${esc(s.name)}</b><small>${esc(cls(s.class_id)?.name || 'No class yet')}</small></span>${status(s, k)}</button>`).join('')}</div>
   <div class="acts"><button type="button" id="lsX">Close</button></div></form>`;
  const f = dlg.querySelector('form'); f.onsubmit = e => e.preventDefault(); $('#lsX').onclick = () => dlg.close();
  if ($('#lsQ')) $('#lsQ').oninput = e => { const t = e.target.value.trim().toLowerCase(); f.querySelectorAll('[data-sid]').forEach(b => { b.hidden = !b.dataset.t.includes(t); }); };
  f.onclick = e => { const b = e.target.closest('[data-sid]'); if (b) go(b.dataset.sid, k, 'overview'); };
  dlg.showModal();
}
/* from a student's page: choose what to hear */
function what(sid){
  const s = stu(sid);
  dlg.innerHTML = `<form method="dialog"><h3>Listen to ${first(s)}</h3><div class="full lsl">${kinds().map(k => `<button type="button" class="k-${k}" data-k="${k}">${chip(icon(k))}<span><b>${KIND[k][0]}</b><small>${KIND[k][1]}</small></span>${status(s, k)}</button>`).join('')}</div><div class="acts"><button type="button" id="lsX">Close</button></div></form>`;
  const f = dlg.querySelector('form'); f.onsubmit = e => e.preventDefault(); $('#lsX').onclick = () => dlg.close();
  f.onclick = e => { const b = e.target.closest('[data-k]'); if (b) go(sid, b.dataset.k, 's-' + sid); };
  dlg.showModal();
}
async function go(sid, k, from){
  if (k === 'test' && !mz.half(sid, 'test')) return testFrom(sid, from);
  dlg.close(); const page = k === 'test' ? 0 : await startPage(sid, k).catch(() => 0);
  // the teacher goes on to the register, where the grade is filled in and the ayat can be added
  mz.listen(sid, k, page, isT() && k !== 'test' && from === 'overview' ? toRegister(sid) : from);
}
/* a test starts anywhere in a para: the app picks a page, or the first page */
function testFrom(sid, from){
  const s = stu(sid), done = Math.min(30, +s.paras_done || 0), at = Math.min(30, Math.max(1, done));
  dlg.innerHTML = `<form method="dialog"><h3>Test for ${first(s)}</h3><label class="full">From which para<select id="lsP">${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${i + 1 === at ? 'selected' : ''}>Para ${i + 1}${i < done ? ' (memorised)' : ''}</option>`).join('')}</select></label>
   <p class="full muted" style="margin:0">Ask ${first(s)} to recite from memory, and mark mistakes with the pens. A test has its own result and does not change today's lesson.</p>
   <div class="acts"><button type="button" id="lsX" style="margin-right:auto">Close</button><button type="button" id="lsF">First page</button><button class="pri" id="lsR">Pick a page for me</button></div></form>`;
  const f = dlg.querySelector('form'); $('#lsX').onclick = () => dlg.close();
  const begin = async any => { try { const [a, b] = await mz.paraPages(+$('#lsP').value); dlg.close(); mz.listen(sid, 'test', any ? a + Math.floor(Math.random() * (b - a + 1)) : a, from); } catch (e) { toast(e.message); } };
  $('#lsF').onclick = () => begin(false); f.onsubmit = e => { e.preventDefault(); begin(true); };
  if (!dlg.open) dlg.showModal();
}

/* ---------- what the principal heard, and tests ---------- */
const H = {};
function rows(sid){
  if (!D.hearOn) return [];
  if (!H[sid]) { const me = H[sid] = { list: [] };
    Promise.all([sb.from('recitations').select('*, word_marks(surah,ayah,word,page,kind)').eq('student_id', sid).or('heard_role.eq.principal,session.eq.test').order('heard_at', { ascending: false }).limit(300),
      sb.from('mark_tests').select('*').eq('student_id', sid).eq('heard_role', 'principal').order('heard_at', { ascending: false }).limit(100)]).then(([r, t]) => {
      me.list = [...joined(r.data || []), ...(t.data || []).map(x => ({ ...x, session: 'words', lesson_date: x.tested_on }))].sort((a, b) => b.heard_at < a.heard_at ? -1 : 1);
      if (H[sid] === me && me.list.length) render(); }, () => { delete H[sid]; }); }
  return H[sid].list;
}
/* one listening with pages from different places is saved in parts: show it as one */
function joined(rs){
  const out = [], at = {};
  for (const r of rs) { const k = r.session + r.heard_at + r.heard_role, o = at[k]; if (!o) { out.push(at[k] = { ...r, runs: [[r.from_page, r.to_page]] }); continue; }
    o.runs.push([r.from_page, r.to_page]); o.mistakes += r.mistakes; o.atkan += r.atkan; o.word_marks = [...(o.word_marks || []), ...(r.word_marks || [])]; }
  return out;
}
const runText = rs => { const n = mz.pageNo || (p => p), one = []; for (const [a, b] of [...rs].sort((x, y) => x[0] - y[0])) { const l = one[one.length - 1]; if (l && a <= l[1] + 1) l[1] = Math.max(l[1], b); else one.push([a, b]); }
  const t = one.map(([a, b]) => a === b ? n(a) : `${n(a)} to ${n(b)}`); return `page${t.length > 1 || one[0][0] !== one[0][1] ? 's' : ''} ${t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' : ''}${t[t.length - 1]}`; };
const pagesOf = rs => runText(rs.map(r => [r.from_page, r.to_page]));
const pages = r => mz.pageNo && r.from_page ? runText(r.runs || [[r.from_page, r.to_page]]) : '';
const slips = r => r.session === 'words' ? `${r.results.filter(x => x.ok).length} of ${r.results.length} words correct` : r.mistakes || r.atkan ? [r.mistakes ? plural(r.mistakes, 'mistake') : '', r.atkan ? plural(r.atkan, 'stop') : ''].filter(Boolean).join(', ') : 'No mistakes';
function item(sid, r, day){
  const by = {}; for (const m of r.word_marks || []) (by[m.page] ||= []).push(`${m.surah}:${m.ayah}:${m.word}`);
  const top = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0], tag = top ? 'button' : 'div';
  return `<${tag} class="hrow k-${r.session}" ${top ? `type="button" data-word="${top[1].join(' ')}" data-page="${top[0]}" data-sid="${esc(sid)}" aria-label="${NAME[r.session]}, see the marked words"` : ''}>${chip(icon(r.session))}<span><b>${NAME[r.session]}</b><small>${[day ? '' : esc(nice(r.lesson_date)), pages(r)].filter(Boolean).join(', ')}</small></span><span class="hres">${r.grade ? `<b>${gword(r.grade)}</b>${lvl(r.grade, true)}` : ''}<small>${slips(r)}${top ? ' ›' : ''}</small></span></${tag}>`;
}
/* the principal's seal: a scalloped gold medal with an eight-pointed star on green enamel. Flat colours only, so it needs no ids */
const xy = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; };
const spikes = (n, R, r, t = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => xy(i % 2 ? r : R, t + i * 180 / n)).join('L') + 'Z';
const lobed = (n, R) => { const c = (R * Math.sin(Math.PI / n) * 1.08).toFixed(1); return 'M' + xy(R, 0) + Array.from({ length: n }, (_, i) => `A${c} ${c} 0 0 1 ${xy(R, (i + 1) * 360 / n)}`).join('') + 'Z'; };
const SEAL = `<span class="seal" aria-hidden="true"><svg viewBox="0 0 100 100"><path fill="#9a6a14" d="${lobed(20, 45)}"/><path fill="#f0c65c" d="${lobed(20, 43)}"/><path fill="#fff0bd" opacity=".55" d="M50 5A45 45 0 0 0 8 66Q22 30 74 12 63 5 50 5Z"/><circle cx="50" cy="50" r="36.500" fill="#9a6a14"/><circle cx="50" cy="50" r="35" fill="#0b4a37"/><path fill="none" stroke="#f0c65c" stroke-width="1.200" opacity=".75" d="${spikes(16, 32, 27)}"/><path fill="#c08a24" d="${spikes(8, 25, 14.500)}"/><path fill="#ffe08a" d="${spikes(8, 23, 12.500)}"/><path fill="#fff8dd" d="M50 50L${[0, 90, 180, 270].map(a => `${xy(23, a)}L${xy(12.5, a + 22.5)}L50 50`).join('L')}Z"/><circle cx="50" cy="50" r="4.500" fill="#0b4a37"/></svg></span>`;
const badge = g => `<span class="ppill">${SEAL}<span>Heard by the principal</span>${g ? `<b>${g}</b>` : ''}</span>`;
/* inn: is this date in the chosen day, week or month */
function card(s, inn, mode){
  const all = rows(s.id).filter(r => inn(r.lesson_date)), boss = all.filter(r => r.heard_role === 'principal'), tests = all.filter(r => r.heard_role !== 'principal'), day = mode === 'day', when = { day: 'this day', week: 'in the last 7 days', month: 'in the last 30 days', all: 'so far' }[mode];
  const list = a => `${a.slice(0, 4).map(r => item(s.id, r, day)).join('')}${a.length > 4 ? `<details><summary>${plural(a.length - 4, 'more')}</summary>${a.slice(4).map(r => item(s.id, r, day)).join('')}</details>` : ''}`;
  return `${boss.length ? `<section class="card prin" aria-label="Heard by the principal"><div class="prh">${SEAL}<div><h3>Heard by the principal</h3><p>${day ? `The principal listened to ${first(s)} personally.` : `The principal listened to ${first(s)} personally ${boss.length === 1 ? 'once' : `${boss.length} times`} ${when}.`}</p></div></div>${list(boss)}</section>` : ''}
  ${tests.length ? `<section class="card"><h3>${plural(tests.length, 'test')} ${day ? 'with the teacher' : `with the teacher ${when}`}</h3>${list(tests)}</section>` : ''}`;
}
const by = (sid, inn) => rows(sid).filter(r => r.heard_role === 'principal' && inn(r.lesson_date));
function say(sid, inn){ const a = by(sid, inn); return a.length ? ` The principal listened personally: ${a.slice(0, 6).map(r => `${NAME[r.session].toLowerCase()}${r.grade ? ` (${gword(r.grade).toLowerCase()})` : ''}`).join(', ')}${a.length > 6 ? ` and ${a.length - 6} more` : ''}.` : ''; }
const on = (sid, ds) => by(sid, d => d === ds).length > 0;
const pill = (sid, ds) => on(sid, ds) ? badge() : '';
/* one line for the parents' first page: the newest in the last 7 days */
function line(s, from){ const a = by(s.id, d => d >= from), d = a[0]?.lesson_date, t = a.filter(r => r.lesson_date === d); return !d ? '' : `<div class="pline">${SEAL}<p><b>Heard by the principal</b><span>${[...new Set(t.map(r => NAME[r.session]))].join(', ')}, ${esc(nice(d)).replace(/^(Today|Yesterday)/, x => x.toLowerCase())}${t[0].grade ? `: ${gword(t[0].grade)}` : ''}</span></p></div>`; }
const inDay = (sid, ds) => { const a = rows(sid).filter(r => r.lesson_date === ds), p = a.filter(r => r.heard_role === 'principal'), t = a.filter(r => r.heard_role !== 'principal'); return `${p.length ? `<div class="full prin in"><div class="prh">${SEAL}<div><h3>Heard by the principal</h3></div></div>${p.map(r => item(sid, r, true)).join('')}</div>` : ''}${t.map(r => `<div class="full">${item(sid, r, true)}</div>`).join('')}`; };

/* Is 0015 there? And who was heard today. */
async function load(){
  const [a, b] = await Promise.all([sb.from('recitations').select('heard_role').limit(1), isP() || isT() ? sb.from('recitations').select('*').eq('lesson_date', today()) : { data: [] }]);
  if (!a.error) D.hearOn = true; else if (['42703', '42P01', 'PGRST204', 'PGRST205'].includes(a.error.code)) D.hearOn = false;
  D.heardToday = b.data || D.heardToday || [];
}
return { home, who, badge, pagesOf, what, counted, card, say, on, pill, line, inDay, load, name: k => NAME[k], drop: sid => { if (sid) delete H[sid]; else for (const k in H) delete H[k]; } };
};
