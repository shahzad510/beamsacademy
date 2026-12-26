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
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/* ---------- state ---------- */
let me = null;             // profile row of the signed-in person
let ui = {};               // remembered choices
let route = '';
const D = { teachers: [], classes: [], students: [], profiles: [], links: [], lessons: {}, awards: {}, recent: [] };
const cls = id => D.classes.find(c => c.id === id);
const tch = id => D.teachers.find(t => t.id === id);
const stu = id => D.students.find(s => s.id === id);
const isP = () => me?.role === 'principal', isT = () => me?.role === 'teacher', isS = () => me?.role === 'student', isPa = () => me?.role === 'parent';
const myClassIds = () => isP() ? null : D.classes.filter(c => c.teacher_id === me.teacher_id).map(c => c.id);
const studentsIn = cid => D.students.filter(s => s.class_id === cid).sort(byName);
const loginOfStudent = sid => { const p = D.profiles.find(p => p.role === 'student' && p.student_id === sid); return p ? (p.email||'').split('@')[0] : null; };

/* DB row <-> app shape for lessons */
const fromRow = r => ({ id:r.id, date:r.lesson_date, sabaqPara:r.sabaq_para, sabaq:r.sabaq, lines:r.lines, sabaqGrade:r.sabaq_grade, sabqi:r.sabqi, sabqiGrade:r.sabqi_grade,
  manzil:r.manzil, manzilGrade:r.manzil_grade, mistakes:r.mistakes, atkan:r.atkan, revision:r.revision, calligraphy:r.calligraphy, callNote:r.calligraphy_note, remarks:r.remarks });
const toRow = (sid, d) => ({ student_id:sid, lesson_date:d.date, sabaq_para:d.sabaqPara, sabaq:d.sabaq, lines:d.lines, sabaq_grade:d.sabaqGrade, sabqi:d.sabqi, sabqi_grade:d.sabqiGrade,
  manzil:d.manzil, manzil_grade:d.manzilGrade, mistakes:d.mistakes, atkan:d.atkan, revision:d.revision, calligraphy:d.calligraphy, calligraphy_note:d.callNote, remarks:d.remarks });

async function q(p, what){ const { data, error } = await p; if (error) { toast((what||'Something went wrong')+': '+error.message); throw error; } return data; }

/* ---------- loading data ---------- */
async function loadAll(){
  const [t, c, s] = await Promise.all([
    q(sb.from('teachers').select('*').order('name'), 'Loading teachers'),
    q(sb.from('classes').select('*').order('name'), 'Loading classes'),
    q(sb.from('students').select('*').order('name'), 'Loading students'),
  ]);
  D.teachers = t; D.classes = c; D.students = s;
  if (isP()) {
    D.profiles = await q(sb.from('profiles').select('*').order('created_at'), 'Loading accounts');
    D.links = await q(sb.from('parent_students').select('*'), 'Loading parents');
  }
  if (!isS()) D.recent = (await q(sb.from('lessons').select('*').order('lesson_date', { ascending:false }).limit(15), 'Loading lessons')).map(r => ({ ...fromRow(r), student_id:r.student_id }));
}
async function loadStudent(sid){
  const [l, a] = await Promise.all([
    q(sb.from('lessons').select('*').eq('student_id', sid).order('lesson_date'), 'Loading lessons'),
    q(sb.from('awards').select('*').eq('student_id', sid).order('awarded_on', { ascending:false }), 'Loading awards'),
  ]);
  D.lessons[sid] = l.map(fromRow); D.awards[sid] = a;
}

/* ---------- remembered choices ---------- */
let uiTimer = null;
function setUi(k, v){ if (ui[k] === v || !me) return; ui[k] = v; try{ localStorage.setItem('zia-ui-'+me.id, JSON.stringify(ui)); }catch(e){} clearTimeout(uiTimer); uiTimer = setTimeout(saveUi, 1500); }
function saveUi(){ clearTimeout(uiTimer); if (me) sb.from('ui_state').upsert({ user_id: me.id, state: ui, updated_at: new Date().toISOString() }).then(()=>{}); }
addEventListener('pagehide', saveUi);

/* ---------- gate: splash, sign in, sign up ---------- */
const MINSPLASH = Date.now() + 1400;
function gate(html){ $('#load').hidden = true; $('#gateBox').innerHTML = html; $('#splash').hidden = false; $('#app').hidden = true; }
function showSignIn(tab){
  tab = tab || ui.loginTab || localStorage.getItem('zia-login-tab') || 'student';
  const oauth = (C.GOOGLE ? '<button type="button" data-oauth="google">Continue with Google</button>' : '') + (C.FACEBOOK ? '<button type="button" data-oauth="facebook">Continue with Facebook</button>' : '');
  gate(`<form class="login" id="lf">
   <div class="tabs"><button type="button" data-tab="student" class="${tab==='student'?'on':''}">Student</button><button type="button" data-tab="staff" class="${tab==='staff'?'on':''}">Teacher / parent</button></div>
   ${tab==='student' ? `<p class="muted" style="margin:0">Use the username and PIN from your academy.</p>
     <label>Username<input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
     <label>PIN<input id="lp" type="password" inputmode="numeric" autocomplete="current-password"></label>`
   : `${oauth?`<div class="oauth">${oauth}</div><p class="muted" style="margin:0;text-align:center">or with email</p>`:''}
     <label>Email<input id="lu" type="email" autocomplete="email"></label>
     <label>Password<input id="lp" type="password" autocomplete="current-password"></label>`}
   <p class="err" id="le" role="alert"></p>
   <button class="pri">Sign in</button>
   ${tab==='staff' ? '<p style="margin:0"><button type="button" class="link" id="toSignUp">New here? Create an account</button> · <button type="button" class="link" id="toForgot">Forgot password</button></p>' : ''}
  </form>`);
  $('#lu').focus();
  $('#lf').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { try{localStorage.setItem('zia-login-tab', b.dataset.tab);}catch(e){} showSignIn(b.dataset.tab); });
  $('#lf').querySelectorAll('[data-oauth]').forEach(b => b.onclick = () => sb.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: location.origin + location.pathname } }));
  if ($('#toSignUp')) $('#toSignUp').onclick = showSignUp;
  if ($('#toForgot')) $('#toForgot').onclick = showForgot;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const err = $('#le'); err.textContent = '';
    let u = $('#lu').value.trim().toLowerCase(); const p = $('#lp').value;
    if (!u || !p) { err.textContent = 'Please fill in both boxes.'; return; }
    if (tab === 'student') u = u + '@' + C.KID_DOMAIN;
    const { error } = await sb.auth.signInWithPassword({ email: u, password: p });
    if (error) { err.textContent = /invalid/i.test(error.message) ? (tab==='student' ? 'Username or PIN is wrong.' : 'Email or password is wrong.') : /confirm/i.test(error.message) ? 'Please open the link in the email we sent you first.' : error.message; $('#lp').value=''; $('#lp').focus(); }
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
function showForgot(){
  gate(`<form class="login" id="ff"><h2>Reset password</h2><label>Email<input id="fe" type="email"></label><p class="err" id="le"></p><button class="pri">Send reset link</button>
   <p style="margin:0"><button type="button" class="link" id="back">Back to sign in</button></p><p class="muted" style="margin:0">Students: ask your teacher or the principal for a new PIN.</p></form>`);
  $('#back').onclick = () => showSignIn('staff');
  $('#ff').onsubmit = async e => { e.preventDefault(); const { error } = await sb.auth.resetPasswordForEmail($('#fe').value.trim(), { redirectTo: location.origin + location.pathname });
    $('#le').textContent = error ? error.message : 'If that email has an account, a reset link is on its way.'; };
}
function showNewPassword(){
  gate(`<form class="login" id="nf"><h2>Choose a new password</h2><label>New password (8 or more)<input id="np" type="password" autocomplete="new-password"></label><p class="err" id="le"></p><button class="pri">Save password</button></form>`);
  $('#nf').onsubmit = async e => { e.preventDefault(); const pw = $('#np').value; if (pw.length < 8) { $('#le').textContent = 'Password must be 8 or more characters.'; return; }
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) $('#le').textContent = error.message; else { toast('Password changed'); start(); } };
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
    if (me.role === 'pending') {
      gate(`<div class="login"><h2>Assalamu alaikum${me.full_name?', '+esc(me.full_name):''}</h2><p>Your account is made. The principal needs to approve it before you can see students. Please check back later.</p><button class="pri" id="rf">Check again</button><button id="so">Sign out</button></div>`);
      $('#rf').onclick = () => { starting = false; start(); }; $('#so').onclick = signOut; return;
    }
    try { ui = JSON.parse(localStorage.getItem('zia-ui-'+me.id) || '{}'); } catch(e) { ui = {}; }
    const { data: us } = await sb.from('ui_state').select('state').eq('user_id', me.id).maybeSingle();
    if (us?.state) ui = { ...ui, ...us.state };
    $('#load').textContent = 'Loading your data…'; $('#load').hidden = false; $('#gateBox').innerHTML = '';
    await loadAll();
    const name = isS() ? (stu(me.student_id)?.name || me.full_name) : isT() ? (tch(me.teacher_id)?.name || me.full_name) : (me.full_name || me.email);
    $('#whoName').textContent = name || '';
    $('#whoRole').textContent = isP() ? 'Principal' : isT() ? 'Teacher portal' : isPa() ? 'Parent portal' : 'Student portal';
    $('#splash').hidden = true; $('#app').hidden = false;
    const want = ui.route && allowed(ui.route) ? ui.route : home();
    if (location.hash.slice(1) !== want) location.hash = want; else render();
  } catch (e) { console.error(e); gate(`<div class="login"><h2>Could not load</h2><p>${esc(e.message||e)}</p><button class="pri" onclick="location.reload()">Try again</button></div>`); }
  finally { starting = false; }
}
async function signOut(){ saveUi(); await sb.auth.signOut(); me = null; ui = {}; history.replaceState(null,'',location.pathname); showSignIn(); }
$('#signOut').onclick = signOut;
sb.auth.onAuthStateChange((ev) => {
  if (ev === 'PASSWORD_RECOVERY') { showNewPassword(); return; }
  if (ev === 'SIGNED_IN' && !me) setTimeout(start, 0);
  if (ev === 'SIGNED_OUT' && me) { me = null; showSignIn(); }
});

/* ---------- roles ---------- */
const home = () => isS() ? 'me' : isPa() ? 'kids' : 'overview';
function visibleStudents(){ return D.students.filter(s => s.status !== 'left' || isP()); }
function allowed(r){
  if (isS()) return r === 'me';
  if (r.startsWith('s-')) return !!stu(r.slice(2));
  if (isPa()) return r === 'kids';
  return ['overview','students'].includes(r) || (isP() && ['classes','teachers','people'].includes(r));
}

/* ---------- views ---------- */
function vOverview(){
  const ids = myClassIds(), st = visibleStudents().filter(s => s.status === 'active'), cl = D.classes.filter(c => !ids || ids.includes(c.id));
  const t = today(), todayN = D.recent.filter(x => x.date === t).length, pending = D.profiles.filter(p => p.role === 'pending').length;
  return `<div class="bar"><h2 class="grow">${isP() ? 'Academy overview' : 'My classes'}</h2></div>
   ${isP() && pending ? `<div class="card" style="margin-bottom:16px;border-color:var(--gold)"><b>${pending} new account${pending>1?'s':''} waiting for approval.</b> <a href="#people">Review now</a></div>` : ''}
   <div class="stats"><div class="stat"><b>${st.length}</b><span>${isP()?'Active students':'My students'}</span></div>
   ${isP() ? `<div class="stat"><b>${D.teachers.filter(t=>t.active).length}</b><span>Teachers</span></div>` : ''}
   <div class="stat"><b>${cl.length}</b><span>Classes</span></div><div class="stat"><b>${todayN}</b><span>Lessons logged today</span></div></div>
   ${isP() && !D.students.length ? `<div class="empty"><h3>Start here</h3><p>1. Add teachers. 2. Make classes and give each a teacher. 3. Add students and put them in classes. 4. Approve teacher accounts under Accounts and link each to their teacher record.</p><button class="pri" data-go="teachers">Go to teachers</button></div>` : ''}
   ${isT() && !cl.length ? '<div class="empty">No class is given to you yet. Ask the principal.</div>' : ''}
   <h3 style="margin-top:22px">Classes</h3>
   <div class="grid">${cl.map(c => `<div class="card"><h3>${esc(c.name)}</h3><div class="muted">Teacher: ${esc(tch(c.teacher_id)?.name || 'Not set')}</div><div class="muted">${esc(c.timing||'')}</div><p><span class="pill">${studentsIn(c.id).length} students</span></p>
     ${isT() ? studentsIn(c.id).map(s => `<div><a href="#s-${esc(s.id)}">${esc(s.name)}</a></div>`).join('') : ''}</div>`).join('') || '<p class="muted">No classes yet.</p>'}</div>
   <h3 style="margin-top:22px">Latest lessons</h3>
   ${D.recent.length ? `<table class="stack"><thead><tr><th>Date</th><th>Student</th><th>Sabaq</th><th>Mistakes</th></tr></thead><tbody>${D.recent.slice(0,10).map(r => `<tr class="click" data-go="s-${esc(r.student_id)}"><td>${esc(r.date)}</td><td>${esc(stu(r.student_id)?.name||'')}</td><td>${r.sabaqPara?'Para '+esc(r.sabaqPara)+' · ':''}${esc(r.sabaq||'')} ${r.lines?'('+esc(r.lines)+' lines)':''}</td><td>${esc(r.mistakes ?? '–')}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No lessons logged yet.</p>'}`;
}
function vStudents(){
  const qx = (ui.q||'').toLowerCase(), ids = myClassIds();
  const fc = ui.c && (ui.c === 'none' || cls(ui.c)) ? ui.c : '', fs = ui.st || 'active';
  const st = visibleStudents().sort(byName).filter(s => (fs === 'all' || s.status === fs) && (!qx || (s.name+' '+(s.father_name||'')).toLowerCase().includes(qx)) && (!fc || (fc === 'none' ? !cls(s.class_id) : s.class_id === fc)));
  return `<div class="bar"><h2 class="grow">${isP() ? 'Students' : 'My students'}</h2>${isP() ? '<button class="pri" data-a="addStudent">Add student</button>' : ''}</div>
  <div class="bar"><input id="q" placeholder="Search by name or father's name" value="${esc(ui.q||'')}" style="flex:2">
  <select id="fc" style="flex:1"><option value="">All ${isP()?'':'my '}classes</option>${D.classes.filter(c => !ids || ids.includes(c.id)).map(c => `<option value="${esc(c.id)}" ${fc===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}${isP() ? `<option value="none" ${fc==='none'?'selected':''}>No class yet</option>` : ''}</select>
  <select id="fs" style="flex:1">${[['active','Active'],['graduated','Graduated'],['left','Left'],['all','All']].filter(([v]) => isP() || v !== 'left').map(([v,t]) => `<option value="${v}" ${fs===v?'selected':''}>${t}</option>`).join('')}</select></div>
  ${st.length ? `<table class="stack"><thead><tr><th>Name</th><th>Father's name</th><th>Age</th><th>Class</th><th>Paras done</th>${isP()?'<th>Login</th>':''}</tr></thead><tbody>${st.map(s => `<tr class="click" data-go="s-${esc(s.id)}"><td><b>${esc(s.name)}</b>${s.status!=='active'?' <span class="pill">'+esc(s.status)+'</span>':''}</td><td>${esc(s.father_name)}</td><td>${esc(s.age ?? '')}</td><td>${esc(cls(s.class_id)?.name || '—')}</td><td>${esc(s.paras_done ?? 0)} / 30</td>${isP()?`<td>${esc(loginOfStudent(s.id) || '—')}</td>`:''}</tr>`).join('')}</tbody></table>` : `<div class="empty">No students here.</div>`}`;
}
function vTeachers(){
  return `<div class="bar"><h2 class="grow">Teachers</h2><button class="pri" data-a="addTeacher">Add teacher</button></div>
  ${D.teachers.length ? `<table class="stack"><thead><tr><th>Name</th><th>Teaches</th><th>Phone</th><th>Classes</th><th>Account</th><th></th></tr></thead><tbody>${D.teachers.map(x => `<tr><td><b>${esc(x.name)}</b>${x.active?'':' <span class="pill">inactive</span>'}</td><td>${esc(x.subject||'')}</td><td>${esc(x.phone||'')}</td><td>${esc(D.classes.filter(c => c.teacher_id === x.id).map(c => c.name).join(', ') || '—')}</td><td>${esc(D.profiles.find(p => p.role==='teacher' && p.teacher_id===x.id)?.email || 'Not linked')}</td><td><button class="sm" data-a="editTeacher" data-id="${esc(x.id)}">Edit</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No teachers yet.</div>'}`;
}
function vClasses(){
  const opts = sel => `<option value="">No class</option>` + D.classes.map(c => `<option value="${esc(c.id)}" ${sel===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const card = (title, sub, arr, cid) => `<div class="card cls"><div><h3 style="margin:0">${title}</h3><div class="muted">${sub}</div></div>
    ${arr.map(s => `<div class="row"><span>${esc(s.name)}</span><select data-move="${esc(s.id)}" aria-label="Class for ${esc(s.name)}">${opts(cls(s.class_id) ? s.class_id : '')}</select></div>`).join('') || '<div class="muted">No students</div>'}
    ${cid ? `<div class="row"><button class="sm" data-a="editClass" data-id="${esc(cid)}">Edit class</button></div>` : ''}</div>`;
  const active = D.students.filter(s => s.status === 'active'), un = active.filter(s => !cls(s.class_id)).sort(byName);
  return `<div class="bar"><h2 class="grow">Classes</h2><button class="pri" data-a="addClass">Add class</button></div>
  <p class="muted">Principal's desk: change the class next to a student's name to move them.</p>
  <div class="grid">${un.length ? card('Not in a class yet','Assign these students',un,null) : ''}${D.classes.map(c => card(esc(c.name), 'Teacher: '+esc(tch(c.teacher_id)?.name || 'Not set')+(c.timing?' · '+esc(c.timing):''), active.filter(s => s.class_id === c.id).sort(byName), c.id)).join('')}</div>
  ${!D.classes.length ? '<div class="empty" style="margin-top:14px">No classes yet. Press “Add class”.</div>' : ''}`;
}
function vPeople(){
  const isKid = p => (p.email || '').endsWith('@' + C.KID_DOMAIN);
  const strays = D.profiles.filter(p => isKid(p) && p.role !== 'student');
  const rows = D.profiles.filter(p => p.role !== 'student' && p.id !== me.id && !isKid(p)).sort((a,b) => (a.role==='pending'?0:1)-(b.role==='pending'?0:1));
  const linked = p => p.role === 'teacher' ? (tch(p.teacher_id)?.name || 'No teacher record') : p.role === 'parent' ? (D.links.filter(l => l.parent_id === p.id).map(l => stu(l.student_id)?.name).filter(Boolean).join(', ') || 'No children linked') : '';
  return `<div class="bar"><h2 class="grow">Accounts</h2></div>
  <p class="muted">Teachers and parents make their own accounts. Approve them here and link them to a teacher record or to their children. Student logins are made from each student's Edit form.</p>
  ${strays.length ? `<div class="card" style="margin-bottom:16px;border-color:var(--gold)"><b>${strays.length} student login${strays.length>1?'s are':' is'} not linked to a student:</b> ${strays.map(p => esc((p.email||'').split('@')[0])).join(', ')}.<br>To fix: open that student's Edit form, type the same username and a PIN, and press Save.</div>` : ''}
  ${rows.length ? `<table class="stack"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Linked to</th><th></th></tr></thead><tbody>${rows.map(p => `<tr><td><b>${esc(p.full_name||'—')}</b></td><td>${esc(p.email||'')}</td><td>${p.role==='pending'?'<span class="badge">Waiting</span>':esc(ROLE[p.role]||p.role)}</td><td>${esc(linked(p))}</td><td><button class="sm ${p.role==='pending'?'pri':''}" data-a="editPerson" data-id="${esc(p.id)}">${p.role==='pending'?'Approve':'Edit'}</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No other accounts yet. Share the app link with your teachers and ask them to create an account.</div>'}`;
}
function vKids(){
  const kids = D.students.sort(byName);
  return `<div class="bar"><h2 class="grow">My children</h2></div>
  ${kids.length ? `<div class="grid">${kids.map(s => `<div class="card click" data-go="s-${esc(s.id)}" style="cursor:pointer"><h3>${esc(s.name)}</h3><div class="muted">${esc(cls(s.class_id)?.name || '')}</div><p><span class="pill">${esc(s.paras_done||0)} / 30 paras</span></p></div>`).join('')}</div>` : '<div class="empty">No children are linked to your account yet. Please ask the principal.</div>'}`;
}
const RANGES = [['all','All time'],['90','Last 3 months'],['30','Last month']];
function cutDate(){ if (!ui.range || ui.range === 'all') return ''; const d = new Date(); d.setDate(d.getDate() - +ui.range); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function vStudent(id){
  const s = stu(id);
  if (!s) return `<div class="empty">Profile not found.</div>`;
  const r = D.lessons[id];
  if (!r) { loadStudent(id).then(() => { if (route === 'me' || route === 's-'+id) render(); }); return '<p class="muted">Loading…</p>'; }
  const c = cls(s.class_id), last = r[r.length-1], aw = D.awards[id] || [];
  const lines = r.reduce((a,x) => a + (num(x.lines)||0), 0), done = +s.paras_done || 0, cur = last?.sabaqPara ? +last.sabaqPara : done + 1;
  const r10 = r.slice(-10), canLog = isP() || isT();
  const back = isS() ? '' : isPa() ? '<p><a href="#kids">← My children</a></p>' : '<p><a href="#students">← All students</a></p>';
  return `${back}
  <div class="bar"><h2 class="grow">${isS() ? 'Assalamu alaikum, '+esc(s.name) : esc(s.name)}</h2>${isP() ? `<button data-a="editStudent" data-id="${esc(id)}">Edit details</button>` : ''}${canLog ? `<button data-a="paras" data-id="${esc(id)}">Update paras</button><button class="pri" data-a="addRecord" data-id="${esc(id)}">Log today's lesson</button>` : ''}</div>
  <div class="stats"><div class="stat"><b>${done}/30</b><span>Paras memorised</span></div><div class="stat"><b>${lines}</b><span>New lines logged</span></div>
   <div class="stat"><b>${f1(avg(r10.map(x => num(x.mistakes))))}</b><span>Avg mistakes, last 10</span></div><div class="stat"><b>${f1(avg(r10.map(x => num(x.calligraphy))))}</b><span>Calligraphy /10, last 10</span></div></div>
  <div class="prof">
   <div class="card"><h3>Details</h3><dl>
    <dt>Father's name</dt><dd>${esc(s.father_name||'—')}</dd><dt>Age</dt><dd>${esc(s.age ?? '—')}</dd>
    <dt>Class</dt><dd>${esc(c?.name || 'Not in a class')}</dd><dt>Teacher</dt><dd>${esc(tch(c?.teacher_id)?.name || '—')}</dd>
    ${isS() ? '' : `<dt>Guardian phone</dt><dd>${esc(s.guardian_phone||'—')}</dd>`}
    <dt>Admitted</dt><dd>${esc(s.admission_on||'—')}</dd><dt>Status</dt><dd>${esc(s.status)}${s.graduated_on?' ('+esc(s.graduated_on)+')':''}</dd>
    <dt>Sabqi avg</dt><dd>${gtxt(Math.round(avg(r10.map(x => num(x.sabqiGrade)))||0))}</dd><dt>Manzil avg</dt><dd>${gtxt(Math.round(avg(r10.map(x => num(x.manzilGrade)))||0))}</dd></dl>
    <h3 style="margin-top:16px">30 paras</h3>
    <div class="paras">${Array.from({length:30}, (_,i) => `<i class="${i<done?'d':i+1===cur?'c':''}">${i+1}</i>`).join('')}</div>
    <div class="key" style="margin-top:8px"><span><i style="background:var(--green)"></i>Done</span><span><i style="background:var(--gold)"></i>Now on</span></div>
    ${s.notes && !isS() && !isPa() ? `<p class="note">${esc(s.notes)}</p>` : ''}</div>
   <div class="card"><h3>Learning curve</h3>
    <div class="seg">${RANGES.map(([v,t]) => `<button class="sm ${(ui.range||'all')===v?'on':''}" data-range="${v}">${t}</button>`).join('')}</div>
    <div class="key"><span><i style="background:var(--green)"></i>Total lines memorised</span><span><i style="background:var(--red)"></i>Mistakes each day</span><span><i style="background:var(--gold)"></i>Sabqi + manzil quality</span></div>
    <svg id="chart" height="260" role="img" aria-label="Learning curve chart" data-sid="${esc(id)}"></svg></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="bar" style="margin:0"><h3 class="grow" style="margin:0">Awards and milestones</h3>${canLog ? `<button class="sm pri" data-a="addAward" data-id="${esc(id)}">Add award</button>` : ''}</div>
   ${aw.length ? aw.map(a => `<div class="award">${a.image_path ? `<img src="${esc(imgUrl(a.image_path))}" alt="">` : '<span class="badge">★</span>'}<div class="grow"><b>${esc(a.title)}</b><br><span class="muted">${esc(a.awarded_on)}${a.para?' · Para '+esc(a.para):''}</span></div>
     ${a.is_public ? `<button class="sm" data-a="copyShare" data-code="${esc(a.share_code)}">Copy share link</button>` : ''}${canLog ? `<button class="sm" data-a="editAward" data-id="${esc(id)}" data-aid="${esc(a.id)}">Edit</button>` : ''}</div>`).join('') : '<p class="muted">No awards yet.</p>'}</div>
  <h3 style="margin-top:22px">Lesson record</h3>
  ${r.length ? `<div class="scroll"><table><thead><tr><th>Date</th><th>Sabaq</th><th>Sabqi</th><th>Manzil</th><th>Revision</th><th>Mistakes</th><th>Calligraphy</th><th>Remarks</th>${canLog?'<th></th>':''}</tr></thead><tbody>${r.slice().reverse().map(x => `<tr>
   <td>${esc(x.date)}</td><td>${x.sabaqPara?'Para '+esc(x.sabaqPara)+'<br>':''}${esc(x.sabaq||'')}${x.lines?'<br><span class="muted">'+esc(x.lines)+' lines · '+gtxt(x.sabaqGrade)+'</span>':''}</td>
   <td>${esc(x.sabqi||'')}<br><span class="muted">${gtxt(x.sabqiGrade)}</span></td><td>${esc(x.manzil||'')}<br><span class="muted">${gtxt(x.manzilGrade)}</span></td>
   <td>${esc(x.revision||'')}</td><td>${esc(x.mistakes ?? '')}${x.atkan?'<br><span class="muted">'+esc(x.atkan)+' stops</span>':''}</td><td>${esc(x.calligraphy ?? '')}${x.callNote?'<br><span class="muted">'+esc(x.callNote)+'</span>':''}</td>
   <td>${esc(x.remarks||'')}</td>${canLog?`<td><button class="sm" data-a="editRecord" data-id="${esc(id)}" data-date="${esc(x.date)}">Edit</button></td>`:''}</tr>`).join('')}</tbody></table></div>` : `<div class="empty">No lessons yet.</div>`}`;
}
const imgUrl = p => sb.storage.from('awards').getPublicUrl(p).data.publicUrl;
const shareUrl = code => location.origin + location.pathname + '#award-' + code;

/* public award page, works signed out */
async function showShared(code){
  const { data } = await sb.rpc('get_shared_award', { code });
  const a = data && data[0];
  gate(a ? `<div class="login share"><span class="badge">Alzua-lil-ilm award</span><h2 style="margin-top:10px">${esc(a.title)}</h2>
    ${a.image_path ? `<img src="${esc(imgUrl(a.image_path))}" alt="">` : ''}<p>Congratulations to <b>${esc(a.student_first_name)}</b>${a.para?' for completing Para '+esc(a.para):''}.</p><p class="muted">${esc(a.awarded_on)}</p>
    <button id="home">Open the academy app</button></div>` : `<div class="login"><h2>Award not found</h2><p>This link may have been turned off.</p><button id="home">Open the academy app</button></div>`);
  $('#home').onclick = () => { history.replaceState(null,'',location.pathname); start(); };
}

/* ---------- chart ---------- */
function drawChart(){
  const svg = $('#chart'); if (!svg) return;
  const all = D.lessons[svg.dataset.sid] || [], cut = cutDate(), r = cut ? all.filter(x => x.date >= cut) : all;
  let base = 0; for (const x of all) { if (r.length && x.date >= r[0].date) break; base += num(x.lines) || 0; }
  const W = svg.clientWidth || 600, H = 260, L = 40, R = 40, T = 14, B = 30;
  if (r.length < 2) { svg.innerHTML = `<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="currentColor" opacity=".5">Needs two or more lessons${cut?' in this period':''}</text>`; return; }
  let cum = base; const pts = r.map(x => { cum += num(x.lines) || 0; return { d:x.date, c:cum, m:num(x.mistakes)||0, q:avg([num(x.sabqiGrade), num(x.manzilGrade)]) }; });
  const n = pts.length, xs = i => L + (W-L-R) * (i/(n-1)), minC = base, maxC = Math.max(minC+1, cum), maxM = Math.max(5, ...pts.map(p => p.m));
  const yc = v => T + (H-T-B) * (1 - (v-minC)/(maxC-minC)), ym = v => H-B - (H-T-B)*0.45*(v/maxM), yq = v => T + (H-T-B)*(1-(v-1)/3);
  const bw = Math.max(2, Math.min(18, (W-L-R)/n*0.6)); let s = '';
  for (let k = 0; k <= 4; k++) { const v = Math.round(minC + (maxC-minC)*k/4), y = yc(v); s += `<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="currentColor" opacity=".1"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${v}</text>`; }
  for (const [v,t] of [[4,'Exc'],[1,'Weak']]) s += `<text x="${W-R+6}" y="${yq(v)+4}" font-size="11" fill="var(--gold)">${t}</text>`;
  pts.forEach((p,i) => { if (p.m) s += `<rect x="${xs(i)-bw/2}" y="${ym(p.m)}" width="${bw}" height="${H-B-ym(p.m)}" fill="var(--red)" opacity=".55"><title>${esc(p.d)}: ${p.m} mistakes</title></rect>`; });
  const line = pts.map((p,i) => `${xs(i)},${yc(p.c)}`).join(' ');
  s += `<polygon points="${L},${H-B} ${line} ${xs(n-1)},${H-B}" fill="var(--green)" opacity=".12"/><polyline points="${line}" fill="none" stroke="var(--green)" stroke-width="3"/>`;
  const qp = pts.map((p,i) => p.q == null ? null : `${xs(i)},${yq(p.q)}`).filter(Boolean);
  if (qp.length > 1) s += `<polyline points="${qp.join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="5 4"/>`;
  pts.forEach((p,i) => s += `<circle cx="${xs(i)}" cy="${yc(p.c)}" r="3.5" fill="var(--green)"><title>${esc(p.d)}: ${p.c} lines total</title></circle>`);
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W-L-R)/80))));
  pts.forEach((p,i) => { if (i % step === 0 || i === n-1) s += `<text x="${xs(i)}" y="${H-10}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${esc(p.d.slice(5))}</text>`; });
  svg.innerHTML = s;
}
const ro = new ResizeObserver(drawChart);

/* ---------- forms ---------- */
const dlg = $('#dlg');
const field = (name, label, val, type='text', extra='') => `<label class="${extra}">${label}<input name="${name}" type="${type}" value="${esc(val ?? '')}"${type==='number'?' step="any" min="0"':''}${type==='password'?' inputmode="numeric" autocomplete="new-password"':''}></label>`;
const select = (name, label, opts, val, extra='') => `<label class="${extra}">${label}<select name="${name}">${opts.map(([v,t]) => `<option value="${esc(v)}" ${String(val ?? '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const gradeOpts = [['','—'],[4,'Excellent'],[3,'Good'],[2,'Average'],[1,'Weak']];
function open(html, onSave, onDelete){
  dlg.innerHTML = `<form method="dialog" autocomplete="off">${html}<p class="err full" id="ferr"></p><div class="acts">${onDelete ? '<button type="button" class="dang" id="fdel" style="margin-right:auto">Delete</button>' : ''}<button type="button" id="fcan">Cancel</button><button class="pri" id="fsave">Save</button></div></form>`;
  const f = dlg.querySelector('form');
  f.onsubmit = async e => { e.preventDefault(); const b = $('#fsave'); b.disabled = true; b.textContent = 'Saving…';
    try { const res = await onSave(Object.fromEntries(new FormData(f)), f); if (typeof res === 'string') $('#ferr').textContent = res; else { dlg.close(); await refresh(); } }
    catch (err) { $('#ferr').textContent = err.message || String(err); }
    finally { b.disabled = false; b.textContent = 'Save'; } };
  $('#fcan').onclick = () => dlg.close();
  if (onDelete) $('#fdel').onclick = async () => { const b = $('#fdel'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete'; return; }
    try { await onDelete(); dlg.close(); await refresh(); } catch (err) { $('#ferr').textContent = err.message || String(err); } };
  dlg.showModal(); f.querySelector('input,select')?.focus();
}
const clean = d => { for (const k in d) { if (typeof d[k] === 'string') d[k] = d[k].trim(); if (d[k] === '') d[k] = null; } return d; };
async function refresh(){ await loadAll(); const m = route.match(/^s-(.+)$/); const sid = route === 'me' ? me.student_id : m && m[1]; if (sid) await loadStudent(sid); render(); }
async function callLogin(body){ const { data, error } = await sb.functions.invoke('manage-login', { body }); if (error) { let msg = error.message; try { msg = (await error.context.json()).error || msg; } catch(e){} throw new Error(msg); } return data; }

function studentForm(id){
  const s = id ? stu(id) : { admission_on: today(), paras_done: 0, status: 'active' }, login = id && loginOfStudent(id);
  open(`<h3>${id ? 'Edit student' : 'Add student'}</h3>${field('name',"Student's name",s.name)}${field('father_name',"Father's name",s.father_name)}
   ${field('age','Age',s.age,'number')}${field('date_of_birth','Date of birth',s.date_of_birth,'date')}
   ${select('class_id','Class',[['','No class yet'],...D.classes.map(c => [c.id,c.name])],s.class_id)}${field('guardian_phone','Guardian phone',s.guardian_phone,'tel')}
   ${field('admission_on','Admission date',s.admission_on,'date')}${field('paras_done','Paras memorised (0–30)',s.paras_done,'number')}
   ${select('status','Status',[['active','Active'],['graduated','Graduated'],['left','Left']],s.status)}${field('graduated_on','Graduated on',s.graduated_on,'date')}
   <label class="full">Notes<textarea name="notes">${esc(s.notes||'')}</textarea></label>
   <fieldset><legend>Student sign-in</legend>${login ? `<p class="full" style="margin:0">Username: <b>${esc(login)}</b></p>${field('pin','New PIN (6 digits, leave empty to keep)','','password')}` : `${field('username','Username (empty = made from name)',s.name ? s.name.toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'') : '')}${field('pin','PIN (6 digits)','','password')}`}</fieldset>`,
   async d => { clean(d); if (!d.name) return 'Name is needed.';
     let { username, pin } = d; delete d.username; delete d.pin;
     if (!login && pin && !username) username = d.name.toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
     if (pin && !/^\d{6,8}$/.test(pin)) return 'PIN must be 6 to 8 digits.';
     d.age = num(d.age); d.paras_done = Math.max(0, Math.min(30, Math.round(num(d.paras_done) || 0)));
     let sid = id;
     if (id) await q(sb.from('students').update(d).eq('id', id), 'Saving student');
     else sid = (await q(sb.from('students').insert(d).select('id').single(), 'Saving student')).id;
     if (!login && username && pin) await callLogin({ action:'create', student_id:sid, username, pin });
     else if (login && pin) await callLogin({ action:'reset_pin', student_id:sid, pin });
     else if (!login && username && !pin && !id) toast('Student saved. Add a PIN later to make their login.');
     if (!id) location.hash = 's-' + sid; },
   id ? async () => { if (login) await callLogin({ action:'delete', student_id:id }); await q(sb.from('students').delete().eq('id', id), 'Deleting'); location.hash = 'students'; } : null);
}
function teacherForm(id){
  const t = id ? tch(id) : { active: true };
  open(`<h3>${id ? 'Edit teacher' : 'Add teacher'}</h3>${field('name','Name',t.name)}${select('subject','Teaches',[['Hifz','Hifz'],['Nazra','Nazra'],['Tajweed','Tajweed'],['Calligraphy','Calligraphy'],['Other','Other']],t.subject)}
   ${field('phone','Phone',t.phone,'tel')}${field('joined_on','Joined on',t.joined_on,'date')}${select('active','Status',[['true','Teaching now'],['false','Not active']],String(t.active))}
   <label class="full">Notes<textarea name="notes">${esc(t.notes||'')}</textarea></label>`,
   async d => { clean(d); if (!d.name) return 'Name is needed.'; d.active = d.active === 'true';
     if (id) await q(sb.from('teachers').update(d).eq('id', id), 'Saving'); else await q(sb.from('teachers').insert(d), 'Saving'); },
   id ? () => q(sb.from('teachers').delete().eq('id', id), 'Deleting') : null);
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
  const recs = D.lessons[sid] || [], x = date ? recs.find(r => r.date === date) || {} : {}, last = recs[recs.length-1] || {};
  const paraOpts = [['','—'], ...Array.from({length:30}, (_,i) => [i+1, 'Para '+(i+1)])];
  open(`<h3>${date ? 'Edit lesson' : 'Log lesson'} · ${esc(stu(sid)?.name)}</h3>${field('date','Date',x.date || today(),'date','full')}
   <fieldset><legend>Sabaq (new lesson)</legend>${select('sabaqPara','Para',paraOpts,x.sabaqPara ?? last.sabaqPara)}${field('sabaq','Surah / ayat',x.sabaq)}${field('lines','Lines',x.lines,'number')}${select('sabaqGrade','How well',gradeOpts,x.sabaqGrade)}</fieldset>
   <fieldset><legend>Sabqi (recent revision)</legend>${field('sabqi','What was read',x.sabqi)}${select('sabqiGrade','How well',gradeOpts,x.sabqiGrade)}</fieldset>
   <fieldset><legend>Manzil (old revision)</legend>${field('manzil','Paras read',x.manzil)}${select('manzilGrade','How well',gradeOpts,x.manzilGrade)}</fieldset>
   <fieldset><legend>Mistakes and revision</legend>${field('mistakes','Mistakes',x.mistakes,'number')}${field('atkan','Stops (atkan)',x.atkan,'number')}${field('revision','Extra revision',x.revision)}</fieldset>
   <fieldset><legend>Calligraphy</legend>${field('calligraphy','Score out of 10',x.calligraphy,'number')}${field('callNote','Note',x.callNote)}</fieldset>
   <label class="full">Teacher's remarks<textarea name="remarks">${esc(x.remarks||'')}</textarea></label>`,
   async d => { clean(d); if (!d.date) return 'Date is needed.';
     for (const k of ['sabaqPara','lines','sabaqGrade','sabqiGrade','manzilGrade','mistakes','atkan','calligraphy']) d[k] = num(d[k]);
     if (d.calligraphy != null) d.calligraphy = Math.min(10, d.calligraphy);
     if (x.id && date !== d.date) await q(sb.from('lessons').delete().eq('id', x.id), 'Saving');
     await q(sb.from('lessons').upsert(toRow(sid, d), { onConflict: 'student_id,lesson_date' }), 'Saving lesson'); },
   x.id ? () => q(sb.from('lessons').delete().eq('id', x.id), 'Deleting') : null);
}
function awardForm(sid, aid){
  const a = aid ? (D.awards[sid] || []).find(x => x.id === aid) : { kind:'para', awarded_on: today(), is_public: false };
  open(`<h3>${aid ? 'Edit award' : 'Add award'} · ${esc(stu(sid)?.name)}</h3>
   ${select('kind','Type',[['para','Finished a para'],['hifz_complete','Completed hifz'],['calligraphy','Calligraphy'],['attendance','Attendance'],['other','Other']],a.kind)}
   ${select('para','Para (if any)',[['','—'],...Array.from({length:30},(_,i) => [i+1,'Para '+(i+1)])],a.para)}
   ${field('title','Title',a.title,'text','full')}${field('awarded_on','Date',a.awarded_on,'date')}
   <label>Picture (optional)<input name="img" type="file" accept="image/png,image/jpeg,image/webp"></label>
   <label class="chk full"><input type="checkbox" name="is_public" ${a.is_public?'checked':''}>Allow a public share link (shows first name only)</label>`,
   async (d, f) => { clean(d); if (!d.title) d.title = d.kind === 'para' && d.para ? 'Completed Para ' + d.para : null; if (!d.title) return 'Please write a title.';
     const file = f.img.files[0]; delete d.img;
     const row = { student_id: sid, kind: d.kind, para: num(d.para), title: d.title, awarded_on: d.awarded_on || today(), is_public: !!d.is_public };
     if (file) { if (file.size > 5e6) return 'Picture must be under 5 MB.';
       const path = sid + '/' + crypto.randomUUID() + '.' + (file.type.split('/')[1] || 'png');
       await q(sb.storage.from('awards').upload(path, file, { contentType: file.type }), 'Uploading picture'); row.image_path = path; }
     if (aid) await q(sb.from('awards').update(row).eq('id', aid), 'Saving'); else await q(sb.from('awards').insert(row), 'Saving'); },
   aid ? () => q(sb.from('awards').delete().eq('id', aid), 'Deleting') : null);
}

/* ---------- routing and render ---------- */
function navHtml(){
  const items = isS() ? [['me','My progress']] : isPa() ? [['kids','My children']] : isP() ? [['overview','Overview'],['students','Students'],['classes','Classes'],['teachers','Teachers'],['people','Accounts']] : [['overview','My classes'],['students','My students']];
  const cur = route.startsWith('s-') ? (isPa() ? 'kids' : 'students') : route;
  return items.map(([h,t]) => `<a href="#${h}" class="${cur===h?'on':''}">${t}${h==='people'&&D.profiles.some(p=>p.role==='pending')?' •':''}</a>`).join('');
}
function render(){
  if (!me) return;
  let h = location.hash.slice(1);
  if (!h || !allowed(h)) { h = home(); history.replaceState(null, '', '#' + h); }
  route = h; setUi('route', h);
  const a = document.activeElement, fid = a && a.id, pos = a && a.selectionStart;
  $('#nav').innerHTML = navHtml();
  $('#main').innerHTML = h === 'me' ? vStudent(me.student_id) : h.startsWith('s-') ? vStudent(h.slice(2)) : h === 'students' ? vStudents() : h === 'teachers' ? vTeachers() : h === 'classes' ? vClasses() : h === 'people' ? vPeople() : h === 'kids' ? vKids() : vOverview();
  const c = $('#chart'); ro.disconnect(); if (c) { ro.observe(c); drawChart(); }
  if (fid === 'q') { const qq = $('#q'); qq.focus(); try { qq.setSelectionRange(pos, pos); } catch(e){} }
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#award-')) { showShared(location.hash.slice(7)); return; } render(); scrollTo(0,0); });
$('#main').addEventListener('click', async e => {
  const go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
  const rg = e.target.closest('[data-range]'); if (rg) { setUi('range', rg.dataset.range); render(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const id = b.dataset.id, P = isP(), T = P || isT();
  if (b.dataset.a === 'copyShare') { try { await navigator.clipboard.writeText(shareUrl(b.dataset.code)); toast('Share link copied'); } catch(err) { prompt('Copy this link:', shareUrl(b.dataset.code)); } return; }
  ({ addStudent: P && (() => studentForm()), editStudent: P && (() => studentForm(id)), addTeacher: P && (() => teacherForm()), editTeacher: P && (() => teacherForm(id)),
     addClass: P && (() => classForm()), editClass: P && (() => classForm(id)), editPerson: P && (() => personForm(id)),
     addRecord: T && (() => recordForm(id)), editRecord: T && (() => recordForm(id, b.dataset.date)), paras: T && (() => parasForm(id)),
     addAward: T && (() => awardForm(id)), editAward: T && (() => awardForm(id, b.dataset.aid)) })[b.dataset.a]?.();
});
$('#main').addEventListener('input', e => { if (e.target.id === 'q') { setUi('q', e.target.value); render(); } });
$('#main').addEventListener('change', async e => {
  if (e.target.id === 'fc') { setUi('c', e.target.value); render(); return; }
  if (e.target.id === 'fs') { setUi('st', e.target.value); render(); return; }
  const mv = e.target.dataset.move;
  if (mv && isP()) { await q(sb.from('students').update({ class_id: e.target.value || null }).eq('id', mv), 'Moving student'); toast((stu(mv)?.name || 'Student') + ' moved'); await refresh(); }
});
start();
}
