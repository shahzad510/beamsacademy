/* Announcements from the principal. Two groups: teachers, and students with their parents.
   Each one goes to both groups or to one of them.
   Who can read what is enforced by the database (0009, 0012 and 0014), not here.
   Decorated ones look different (notices.js) but are sent, read and edited in the same way.
   home() is the card for each person's home page, view() is the principal's page. */
window.makeAnnouncements = ({ sb, $, esc, q, toast, D, ui, setUi, field, select, clean, open, dlg, isP, ymd, today, isHome, render, refresh, NT, me, av }) => {
  const A = { ready: false, rows: [], all: false, at: 0, offers: [], deco: false, open: '', bin: false, just: new Set() };
  // key, choice in the form, who gets it, short name
  const AUDIENCES = [
    ['all', 'Everyone: teachers, students and parents', ['teacher', 'student', 'parent'], 'everyone'],
    ['teachers', 'Teachers only', ['teacher'], 'teachers only'],
    ['families', 'Students and parents only', ['student', 'parent'], 'students and parents'],
  ];
  const NAMES = { teacher: 'teachers', student: 'students', parent: 'parents' };

  /* ---------- loading ---------- */
  async function load(){
    const { data, error } = await sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(100);
    A.at = Date.now(); A.ready = !error; A.rows = data || [];
    // decorated ones and the answers to them are there once 0014 has been run
    A.deco = A.rows.length ? 'design' in A.rows[0] : isP() && !error && !(await sb.from('announcements').select('design').limit(1)).error;
    A.offers = A.rows.some(r => asks(r)) ? (await sb.from('announcement_offers').select('*').order('created_at')).data || [] : [];
  }
  const asks = r => r.design && NT.designs[r.design]?.help;
  function reset(){ A.offers = []; A.deco = false; A.just = new Set(); A.open = ''; A.bin = false; A.ready = false; A.rows = []; A.all = false; A.at = 0; }
  // Coming back to an app that was left open: look for new announcements, at most once a minute.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !A.ready || Date.now() - A.at < 60000) return;
    const mark = rows => rows.map(r => r.id + (r.edited_at || '')).join(), before = mark(A.rows);
    const { data, error } = await sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(100);
    if (error || !A.ready) return;
    A.at = Date.now(); A.rows = data;
    if (before !== mark(data) && isHome() && !dlg.open) render();
  });

  /* ---------- showing ---------- */
  // An edited announcement counts as new again, so people who read the older version see the change.
  const changed = r => r.edited_at || r.created_at;
  const isNew = r => ui().annRead?.[r.id] !== changed(r) && (!ui().annSeen || Date.parse(changed(r)) > Date.parse(ui().annSeen));
  // Discarded by this person only. The time is kept, so one that is edited later comes back.
  // A request for help stays away: it is edited each time the amount collected goes up.
  const gone = r => { const at = ui().annGone?.[r.id]; return !!at && (!!asks(r) || at === changed(r)); };
  const note = (k, r, yes) => { const g = {}; for (const x of A.rows) if (ui()[k]?.[x.id] && x.id !== r.id) g[x.id] = ui()[k][x.id]; if (yes) g[r.id] = changed(r); setUi(k, g); };
  // First it is read, then it can be discarded.
  const bin = r => isNew(r) ? `<button type="button" class="sm pri" data-ann="read" data-id="${esc(r.id)}">I have read this</button>` : `<button type="button" class="sm" data-ann="discard" data-id="${esc(r.id)}">Discard</button>`;
  const canEdit = r => 'edited_at' in r;   // the column is there once 0012 has been run
  function when(ts){
    const d = new Date(ts), time = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
    return (ymd(d) === today() ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })) + ', ' + time;
  }
  const sentTo = r => AUDIENCES.find(a => a[2].length === r.roles.length && a[2].every(x => r.roles.includes(x)))?.[3] || r.roles.map(x => NAMES[x]).join(' and ');
  // dir="auto" shows Urdu and Arabic from right to left
  const text = r => `${r.title ? `<p dir="auto"><b>${esc(r.title)}</b></p>` : ''}<p dir="auto">${esc(r.message)}</p>`;
  const item = r => `<div class="note1 ${isNew(r) ? 'today' : ''}"><span class="nd">${esc(when(r.created_at))}${r.edited_at ? ` · Edited ${esc(when(r.edited_at))}` : ''}${isNew(r) ? ` <span class="pill">${r.edited_at ? 'Updated' : 'New'}</span>` : ''}</span>${text(r)}<div class="nact">${A.open === r.id ? '<button type="button" class="sm" data-ann="shut">Close</button>' : ''}${bin(r)}</div></div>`;

  /* the end of a request for help: the button, or the thanks once it is pressed. Only the principal sees who pressed it. */
  function helpFoot(r){
    const h = asks(r); if (!h || r.details?.closed) return ''; const mine = A.offers.find(o => o.announcement_id === r.id && o.profile_id === me()?.id);
    return mine ? `<div class="nthank"><b>JazakAllah khair. The principal knows, and will talk to you.</b><button class="link" data-ann="unhelp" data-id="${esc(r.id)}">I changed my mind</button></div>` : `<button class="nhelp" data-ann="help" data-id="${esc(r.id)}">${h}</button><small class="npriv">Only the principal sees your answer.</small>`;
  }
  // one that was read already: one line that opens it again
  const full = r => NT.has(r.design) ? `<div class="nwrap">${NT.card(r, helpFoot(r))}<div class="nact">${A.open === r.id && !isNew(r) ? '<button type="button" class="sm" data-ann="shut">Close</button>' : ''}${bin(r)}</div></div>` : `<div class="card ann"><h3>From the principal</h3>${item(r)}</div>`;
  const small = r => A.open === r.id ? full(r) : `<div class="card nrow"><button type="button" class="nopen" data-ann="open" data-id="${esc(r.id)}">${NT.has(r.design) ? NT.tile(r.design) : '<span class="nmini nplain" aria-hidden="true"><i></i><i></i><i></i></span>'}<span><small>${esc(when(r.created_at))}</small><b dir="auto">${esc(r.title || (NT.has(r.design) ? NT.designs[r.design].name : r.message.slice(0, 90)))}</b></span></button><div class="nact"><button type="button" class="sm" data-ann="open" data-id="${esc(r.id)}">See</button>${bin(r)}</div></div>`;

  const loose = r => isNew(r) && !NT.has(r.design); // new plain ones share one card
  // Home page of teachers, students and parents: everything new, or else the latest one.
  function home(){
    if (isP() || !A.rows.length) return '';
    const kept = A.rows.filter(r => !gone(r)), out = A.rows.filter(gone), fresh = kept.filter(isNew), just = kept.filter(r => isNew(r) || A.just.has(r.id)), show = A.all ? kept : just.length ? just : kept.slice(0, 1), more = kept.length - show.length;
    const btns = [fresh.length > 1 ? '<button class="sm" data-ann="seen">I have read all of these</button>' : '', A.all ? '<button class="sm" data-ann="all">Show fewer</button>' : more ? `<button class="sm" data-ann="all">Earlier announcements (${more})</button>` : '',
      out.length && (A.all || !kept.length) ? `<button class="link" data-ann="bin">${A.bin ? 'Hide discarded' : `Discarded announcements (${out.length})`}</button>` : ''].join('');
    return `<section class="annh" role="status">${show.filter(r => !loose(r)).map(r => isNew(r) ? full(r) : small(r)).join('')}${show.some(loose) ? `<div class="card ann"><h3>From the principal</h3>${show.filter(loose).map(item).join('')}</div>` : ''}${btns ? `<div class="bar">${btns}</div>` : ''}
     ${A.bin && out.length && (A.all || !kept.length) ? out.map(r => `<div class="card nrow nout"><div class="nopen"><span><small>${esc(when(r.created_at))}</small><b dir="auto">${esc(r.title || r.message.slice(0, 90))}</b></span></div><div class="nact"><button type="button" class="sm" data-ann="back" data-id="${esc(r.id)}">Put back</button></div></div>`).join('') : ''}</section>`;
  }

  // The principal's page.
  const person = id => { const p = D.profiles.find(x => x.id === id) || {}, kids = p.role === 'parent' ? D.links.filter(l => l.parent_id === id).map(l => D.students.find(s => s.id === l.student_id)).filter(Boolean) : D.students.filter(s => s.id === p.student_id), phone = kids.find(s => s.guardian_phone)?.guardian_phone;
    return { name: p.role === 'student' ? kids[0]?.name || p.full_name : p.full_name || p.email || 'Someone', photo: p.role === 'student' ? kids[0]?.photo : '', more: [p.role === 'parent' && kids.length ? `Parent of ${kids.map(s => s.name.split(' ')[0]).join(' and ')}` : NAMES[p.role]?.slice(0, -1), phone].filter(Boolean).join(' · ') }; };
  function offers(r){
    if (!asks(r)) return ''; const o = A.offers.filter(x => x.announcement_id === r.id);
    return `<div class="noff">${o.length ? `<p class="ptitle">${o.length === 1 ? '1 person wants' : `${o.length} people want`} to help</p>${o.map(x => { const p = person(x.profile_id); return `<div class="feerow">${av(p.name, p.photo)}<div class="grow"><b>${esc(p.name)}</b><br><span class="muted">${esc(p.more)}</span>${x.message ? `<p dir="auto">${esc(x.message)}</p>` : ''}</div></div>`; }).join('')}` : '<p class="muted">Nobody has answered yet.</p>'}${r.details?.closed ? '' : `<button class="sm" data-ann="close" data-id="${esc(r.id)}">Goal reached, stop asking</button>`}</div>`;
  }
  function view(){
    if (!A.ready) return `<div class="bar"><h2 class="grow">Announcements</h2></div><div class="empty"><h3>Announcements could not be loaded</h3><p>If this is the first time, run the script <b>0009_announcements.sql</b> in Supabase, SQL Editor. Then refresh this page.</p></div>`;
    const tab = NT.groups.some(g => g[0] === ui().annTab) ? ui().annTab : NT.groups[0][0];
    return `<div class="bar"><h2 class="grow">Announcements</h2></div>
    ${A.deco ? `<div class="seg ntabs" role="group" aria-label="Kind of announcement">${NT.groups.map(([g, t]) => `<button type="button" class="${g === tab ? 'on' : ''}" aria-pressed="${g === tab}" data-ann="tab" data-v="${g}">${t}</button>`).join('')}</div>` : ''}
    <div class="ngal">${A.deco ? Object.entries(NT.designs).filter(([, x]) => x.g === tab).map(([k, x]) => `<button type="button" data-ann="deco" data-v="${k}">${NT.tile(k)}<b>${x.name}</b></button>`).join('') : ''}<button type="button" data-ann="new"><span class="nmini nplain" aria-hidden="true"><i></i><i></i><i></i></span><b>Plain message</b></button></div>
    ${A.deco ? '' : '<p class="muted">For decorated announcements, first run the script <b>0014</b> in Supabase, SQL Editor. Then refresh this page.</p>'}
    ${A.rows.length && !canEdit(A.rows[0]) ? '<p class="muted">To edit announcements, first run the script <b>0012_edit_announcements.sql</b> in Supabase, SQL Editor. Then refresh this page.</p>' : ''}
    <h3 class="sec">Sent</h3>
    ${A.rows.map(r => `<div class="card ann"><div class="bar"><div class="grow"><span class="pill">To ${esc(sentTo(r))}</span> <span class="muted">${esc(when(r.created_at))}${r.edited_at ? ` · Edited ${esc(when(r.edited_at))}` : ''}</span></div>${canEdit(r) ? `<button class="sm" data-ann="edit" data-id="${esc(r.id)}">Edit</button>` : ''}<button class="sm dang" data-ann="del" data-id="${esc(r.id)}">Delete</button></div>${NT.has(r.design) ? NT.card(r) + offers(r) : text(r)}</div>`).join('') || '<div class="empty">Nothing sent yet.</div>'}`;
  }
  const button = () => A.ready && isP() ? '<button class="pri" data-go="announcements">New announcement</button>' : '';

  /* ---------- sending and editing ---------- */
  function form(old){
    const n = role => D.profiles.filter(p => p.role === role).length, count = role => `${n(role)} ${n(role) === 1 ? NAMES[role].slice(0, -1) : NAMES[role]}`;
    // No choice is made beforehand, so a message for teachers can't go to students by accident.
    open(`<h3>${old ? 'Edit announcement' : 'New announcement'}</h3>
     ${select('to', 'Send to', [['', 'Choose who gets it'], ...AUDIENCES.map(([k, t, roles]) => [k, `${t} (${roles.map(count).join(', ')})`])], old ? AUDIENCES.find(a => a[3] === sentTo(old))?.[0] : '', 'full')}
     ${field('title', 'Title (optional)', old?.title, 'text', 'full')}
     <label class="full">Message<textarea name="message" rows="6" maxlength="3000" dir="auto">${esc(old?.message)}</textarea></label>
     ${old ? '<p class="full muted">People who already read it will see it again, marked “Updated”.</p>' : ''}
     <p class="full muted">Only people who have a login are counted, because they are the ones who can see it.</p>`,
     async d => { clean(d); const to = AUDIENCES.find(a => a[0] === d.to);
       if (!to) return 'Please choose who gets it.'; if (!d.message) return 'Please write the message.';
       const row = { title: d.title, message: d.message, roles: to[2] };
       if (old) {
         const done = await q(sb.from('announcements').update(row).eq('id', old.id).select('id'), 'Saving');
         if (!done.length) return 'This announcement was deleted. Please send a new one.';
         toast('Your changes are saved.'); return;
       }
       await q(sb.from('announcements').insert(row), 'Sending');
       toast(`Sent to ${to[3]}.`); });
    const t = dlg.querySelector('[name=title]'); t.maxLength = 120; t.dir = 'auto';
    if (!old) $('#fsave').textContent = 'Send';
  }

  /* A decorated one: the questions of its design, and a picture of it that changes while you write. */
  // For "support": a student's name in the text. The full name is always stopped, a single word only once, because it may be an ordinary word.
  function named(t){
    const low = ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `, has = n => n && low.includes(` ${n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `);
    for (const s of D.students) for (const n of [s.name, s.father_name]) if (n && n.trim().includes(' ') && has(n)) return { full: n };
    for (const s of D.students) for (const w of (s.name || '').split(/\s+/)) if (w.length > 2 && has(w)) return { word: w };
    return null;
  }
  const iso = /^\d{4}-\d\d-\d\d$/, plus = (ds, n) => { const [y, m, d] = ds.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
  const yearly = md => { const t = today(), y = +t.slice(0, 4); return `${y}-${md}` >= t ? `${y}-${md}` : `${y + 1}-${md}`; };
  // the first day after the holidays that is not a weekly off day or another holiday
  function nextClass(last){ let d = plus(last, 1); for (let i = 0; i < 60; i++, d = plus(d, 1)) { const [y, m, dd] = d.split('-').map(Number); if (!D.off.includes(new Date(y, m - 1, dd).getDay()) && !D.holidays.some(h => h.holiday_date === d)) return d; } return ''; }
  const daysOff = x => { const out = []; if (iso.test(x.date || '')) for (let d = x.date, z = iso.test(x.until || '') && x.until > x.date ? x.until : x.date; d <= z && out.length < 120; d = plus(d, 1)) out.push(d); return out; };
  // the calendar: these days do not count as missed classes. Days of the older version of this announcement are taken out first.
  async function calendar(name, x, oldName, oldX){
    const was = oldX ? daysOff(oldX).filter(d => !daysOff(x).includes(d)) : []; if (was.length) await q(sb.from('holidays').delete().in('holiday_date', was).eq('name', oldName), 'Saving the calendar');
    const add = daysOff(x).filter(d => !D.holidays.some(h => h.holiday_date === d)); if (add.length) await q(sb.from('holidays').upsert(add.map(d => ({ holiday_date: d, name })), { onConflict: 'holiday_date', ignoreDuplicates: true }), 'Saving the calendar');
  }
  function deco(k, old, start = {}){
    const X = NT.designs[k], off = X.g === 'holiday', first = off && !old && X.on ? yearly(X.on) : '', d0 = old?.details || (first ? { date: first, back: nextClass(first), ...start } : start), pickTo = old ? AUDIENCES.find(a => a[3] === sentTo(old))?.[0] : X.to;
    const ask = n => { const [lab, type, a, max] = NT.asks[n], label = off && n === 'date' ? 'First day off' : lab, v = d0[n] ?? ''; return type === 'select' ? select(n, label, a, v) : type === 'lines' ? `<label class="full">${label}<textarea name="${n}" rows="3" maxlength="${max}" dir="auto" placeholder="${esc(a)}">${esc(v)}</textarea></label>` : field(n, label, v, type); };
    open(`<h3>${old ? 'Edit' : X.name}</h3>${k === 'support' ? '<p class="full nsafe">Families see only the amount and your words. Please do not write who the student is.</p>' : ''}
     <div class="full npre" id="npre" aria-label="How it will look"></div>
     ${X.moon ? '<p class="full muted" style="margin:0">These days depend on the moon. Choose them when they are announced.</p>' : ''}${X.ask.map(ask).join('')}
     ${off ? '<label class="chk full"><input type="checkbox" name="cal" checked>Put these days in the calendar too, so they do not count as missed classes</label>' : ''}
     ${field('title', 'Title', old ? old.title : start.title || X.title, 'text', 'full')}<label class="full">Message<textarea name="message" rows="4" maxlength="3000" dir="auto">${esc(old ? old.message : X.message)}</textarea></label>
     ${select('to', 'Send to', [['', 'Choose who gets it'], ...AUDIENCES.map(([v, t]) => [v, t])], pickTo, 'full')}`,
     async d => { clean(d); const to = AUDIENCES.find(a => a[0] === d.to);
       if (!d.message) return 'Please write the message.'; if (!to) return 'Please choose who gets it.'; if (k === 'support' && !NT.amount(d.need)) return 'Please write the amount needed.'; if (k === 'donate' && !NT.lines(d.items).length) return 'Please write what is needed.';
       if (off && !d.date) return 'Please choose the first day off.'; if (off && d.until && d.until < d.date) return 'The last day off is before the first one.'; if (off && d.until && d.until > plus(d.date, 119)) return 'Please check the last day off. It is more than four months away.';
       if (off && d.back && d.back <= (d.until || d.date)) return 'Classes can only start again after the last day off.';
       if (k === 'support') { const n = named([d.title, d.message, d.need, d.got].filter(Boolean).join(' ')); if (n?.full) return `The text has the name “${n.full}”. Please take it out, so nobody knows who the student is.`;
         if (n && sure !== n.word) { sure = n.word; return `“${n.word}” is also a student's name. If it is not about a student, press ${old ? 'Save' : 'Send'} again.`; } }
       const row = { title: d.title, message: d.message, roles: to[2], design: k, details: read(d) }, cal = () => off && d.cal ? calendar(d.title || X.name, d, old?.title || X.name, old && d0) : null;
       if (old) { const done = await q(sb.from('announcements').update(row).eq('id', old.id).select('id'), 'Saving'); if (!done.length) return 'This announcement was deleted. Please send a new one.'; await cal(); toast('Your changes are saved.'); return; }
       await q(sb.from('announcements').insert(row), 'Sending'); await cal(); toast(`Sent to ${to[3]}.`); });
    let sure = ''; const f = dlg.querySelector('form'), read = d => { const o = {}; for (const n of X.ask) if (d[n]) o[n] = d[n]; if (d0.medal) o.medal = d0.medal; if (d0.closed) o.closed = true; return o; };
    const t = f.title; t.maxLength = 120; t.dir = 'auto'; for (const n of X.ask) { const el = f.elements[n], [, type, a, max] = NT.asks[n]; if (type === 'text') { el.placeholder = a; el.maxLength = max; el.dir = 'auto'; } }
    const show = () => { const d = clean(Object.fromEntries(new FormData(f))); $('#npre').innerHTML = NT.card({ design: k, title: d.title, message: d.message || '', details: read(d) }, X.help && !d0.closed ? `<span class="nhelp">${X.help}</span>` : ''); };
    let own = !!old; // the day classes start again follows the days off, until it is changed by hand
    f.addEventListener('input', e => { if (off) { if (e.target.name === 'back') own = true; else if (!own && ['date', 'until'].includes(e.target.name) && f.date.value) f.back.value = nextClass(f.until.value > f.date.value ? f.until.value : f.date.value); } show(); }); show(); if (!old) $('#fsave').textContent = 'Send'; document.activeElement?.blur(); dlg.scrollTop = 0;
  }
  /* from an award: congratulate the student with the words already filled in */
  const compose = (k, x) => deco(k, null, { names: x.names, medal: x.title });
  function helpForm(r){
    open(`<h3>${asks(r)}</h3><p class="full muted" style="margin:0">Only the principal sees this. They will talk to you about how to give.</p><label class="full">A message (optional)<textarea name="message" maxlength="500" rows="3" dir="auto" placeholder="How much or what you would like to give"></textarea></label>`,
     async d => { clean(d); await q(sb.from('announcement_offers').insert({ announcement_id: r.id, message: d.message }), 'Sending'); toast('JazakAllah khair. The principal knows now.'); });
    $('#fsave').textContent = 'Tell the principal';
  }

  /* ---------- clicks ---------- */
  async function click(b){
    const a = b.dataset.ann;
    if (a === 'all') { A.all = !A.all; render(); return; }
    if (a === 'read') { const r = A.rows.find(x => x.id === b.dataset.id); if (r) { note('annRead', r, true); A.just.add(r.id); render(); } return; }
    if (a === 'seen') { A.rows.filter(isNew).forEach(r => A.just.add(r.id)); if (A.rows.length) setUi('annSeen', A.rows.map(changed).reduce((x, y) => Date.parse(y) > Date.parse(x) ? y : x)); render(); return; }
    const R = A.rows.find(x => x.id === b.dataset.id);
    if (a === 'open') { A.open = b.dataset.id; render(); return; }
    if (a === 'shut') { A.open = ''; render(); return; }
    if (a === 'bin') { A.bin = !A.bin; render(); return; }
    if (a === 'discard' && R) { note('annGone', R, true); if (A.open === R.id) A.open = ''; render(); toast('Discarded. You can put it back from “Discarded announcements”.'); return; }
    if (a === 'back' && R) { note('annGone', R, false); render(); return; }
    if (a === 'help' && R) { helpForm(R); return; }
    if (a === 'unhelp' && R) { b.disabled = true; await q(sb.from('announcement_offers').delete().eq('announcement_id', R.id).eq('profile_id', me().id), 'Saving'); await refresh(); return; }
    if (!isP()) return;
    if (a === 'tab') { setUi('annTab', b.dataset.v); render(); return; }
    if (a === 'deco') { deco(b.dataset.v); return; }
    if (a === 'close' && R) { b.disabled = true; await q(sb.from('announcements').update({ details: { ...R.details, closed: true } }).eq('id', R.id), 'Saving'); toast('Everyone will see that the goal is reached.'); await refresh(); return; }
    if (a === 'new') { form(); return; }
    if (a === 'edit') { const r = A.rows.find(x => x.id === b.dataset.id); if (r) NT.has(r.design) ? deco(r.design, r) : form(r); return; }
    if (a === 'del') {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete'; return; }
      await q(sb.from('announcements').delete().eq('id', b.dataset.id), 'Deleting'); toast(NT.designs[R?.design]?.g === 'holiday' ? 'Deleted. The days stay in the calendar until you remove them there.' : 'Deleted. Nobody can see it any more.'); await refresh();
    }
  }
  return { load, reset, home, view, button, click, designs: () => A.deco, compose };
};
