/* Announcements from the principal. Two groups: teachers, and students with their parents.
   Each one goes to both groups or to one of them.
   Who can read what is enforced by the database (0009_announcements.sql and 0012_edit_announcements.sql), not here.
   home() is the card for each person's home page, view() is the principal's page. */
window.makeAnnouncements = ({ sb, $, esc, q, toast, D, ui, setUi, field, select, clean, open, dlg, isP, ymd, today, isHome, render, refresh }) => {
  const A = { ready: false, rows: [], all: false, at: 0 };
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
  }
  function reset(){ A.ready = false; A.rows = []; A.all = false; A.at = 0; }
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
  const isNew = r => !ui().annSeen || Date.parse(changed(r)) > Date.parse(ui().annSeen);
  const canEdit = r => 'edited_at' in r;   // the column is there once 0012 has been run
  function when(ts){
    const d = new Date(ts), time = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
    return (ymd(d) === today() ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })) + ', ' + time;
  }
  const sentTo = r => AUDIENCES.find(a => a[2].length === r.roles.length && a[2].every(x => r.roles.includes(x)))?.[3] || r.roles.map(x => NAMES[x]).join(' and ');
  // dir="auto" shows Urdu and Arabic from right to left
  const text = r => `${r.title ? `<p dir="auto"><b>${esc(r.title)}</b></p>` : ''}<p dir="auto">${esc(r.message)}</p>`;
  const item = r => `<div class="note1 ${isNew(r) ? 'today' : ''}"><span class="nd">${esc(when(r.created_at))}${r.edited_at ? ` · Edited ${esc(when(r.edited_at))}` : ''}${isNew(r) ? ` <span class="pill">${r.edited_at ? 'Updated' : 'New'}</span>` : ''}</span>${text(r)}</div>`;

  // Home page of teachers, students and parents: everything new, or else the latest one.
  function home(){
    if (isP() || !A.rows.length) return '';
    const fresh = A.rows.filter(isNew), show = A.all ? A.rows : fresh.length ? fresh : A.rows.slice(0, 1), more = A.rows.length - show.length;
    return `<div class="card ann" role="status"><h3>From the principal</h3>${show.map(item).join('')}
     ${fresh.length || more || A.all ? `<div class="bar">${fresh.length ? '<button class="sm pri" data-ann="seen">I have read this</button>' : ''}${A.all && A.rows.length > 1 ? '<button class="sm" data-ann="all">Show fewer</button>' : more ? `<button class="sm" data-ann="all">Earlier announcements (${more})</button>` : ''}</div>` : ''}</div>`;
  }

  // The principal's page.
  function view(){
    if (!A.ready) return `<div class="bar"><h2 class="grow">Announcements</h2></div><div class="empty"><h3>Announcements could not be loaded</h3><p>If this is the first time, run the script <b>0009_announcements.sql</b> in Supabase, SQL Editor. Then refresh this page.</p></div>`;
    return `<div class="bar"><h2 class="grow">Announcements</h2><button class="pri" data-ann="new">New announcement</button></div>
    <p class="lead">People see it at the top of their home page when they open the app.</p>
    ${A.rows.length && !canEdit(A.rows[0]) ? '<p class="muted">To edit announcements, first run the script <b>0012_edit_announcements.sql</b> in Supabase, SQL Editor. Then refresh this page.</p>' : ''}
    ${A.rows.map(r => `<div class="card ann"><div class="bar"><div class="grow"><span class="pill">To ${esc(sentTo(r))}</span> <span class="muted">${esc(when(r.created_at))}${r.edited_at ? ` · Edited ${esc(when(r.edited_at))}` : ''}</span></div>${canEdit(r) ? `<button class="sm" data-ann="edit" data-id="${esc(r.id)}">Edit</button>` : ''}<button class="sm dang" data-ann="del" data-id="${esc(r.id)}">Delete</button></div>${text(r)}</div>`).join('') || '<div class="empty">Nothing sent yet.</div>'}`;
  }
  const button = () => A.ready && isP() ? '<button class="pri" data-ann="new">New announcement</button>' : '';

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

  /* ---------- clicks ---------- */
  async function click(b){
    const a = b.dataset.ann;
    if (a === 'all') { A.all = !A.all; render(); return; }
    if (a === 'seen') { if (A.rows.length) setUi('annSeen', A.rows.map(changed).reduce((x, y) => Date.parse(y) > Date.parse(x) ? y : x)); render(); return; }
    if (!isP()) return;
    if (a === 'new') { form(); return; }
    if (a === 'edit') { const r = A.rows.find(x => x.id === b.dataset.id); if (r) form(r); return; }
    if (a === 'del') {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete'; return; }
      await q(sb.from('announcements').delete().eq('id', b.dataset.id), 'Deleting'); toast('Deleted. Nobody can see it any more.'); await refresh();
    }
  }
  return { load, reset, home, view, button, click };
};
