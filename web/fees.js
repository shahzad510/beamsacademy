/* Fees: families send a screenshot of the fee they paid, the principal confirms it.
   Who can read what is enforced by the database (0006_fees.sql), not here. */
window.makeFees = ({ sb, $, esc, toast, q, D, ui, setUi, stu, cls, demoTag, field, select, num, clean, open, dlg, me, isP, isS, isPa, ymd, today, render, refresh }) => {
  const BUCKET = 'fee-proofs';
  const F = { ready: false, plans: [], pays: [], waiting: [], late: [], month: '' };
  const family = () => isS() || isPa();
  const thisMonth = () => today().slice(0, 7) + '-01';
  const addM = (m, n) => { const [y, k] = m.split('-').map(Number); return ymd(new Date(y, k - 1 + n, 1)); };
  const mName = m => { const [y, k] = m.split('-').map(Number); return new Date(y, k - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
  const money = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const localDay = ts => ymd(new Date(ts));
  const monthOpts = (back, ahead) => Array.from({ length: back + ahead + 1 }, (_, i) => addM(thisMonth(), ahead - i)).map(m => [m, mName(m)]);
  const METHODS = ['Bank transfer', 'Mobile wallet', 'Cash deposit', 'Other'];

  /* ---------- loading ---------- */
  async function load(){
    F.ready = false; F.plans = []; F.pays = []; F.waiting = []; F.late = [];
    if (isP()) {
      const m = F.month || (F.month = thisMonth());
      const [a, b, c] = await Promise.all([
        sb.from('fee_plans').select('*').order('from_month', { ascending: false }),
        sb.from('fee_payments').select('*').eq('fee_month', m).order('sent_at'),
        sb.from('fee_payments').select('id,student_id,fee_month').eq('status', 'waiting').order('fee_month'),
      ]);
      if (a.error || b.error || c.error) return;
      F.plans = a.data; F.pays = b.data; F.waiting = c.data; F.ready = true;
    } else if (family()) {
      const [{ data, error }, r] = await Promise.all([sb.from('fee_payments').select('*').order('sent_at', { ascending: false }).limit(200), sb.rpc('my_fee_reminders')]);
      if (error) return;
      F.pays = data; F.late = r.data || []; F.ready = true;
    }
  }
  function reset(){ F.ready = false; F.plans = []; F.pays = []; F.waiting = []; F.late = []; F.month = ''; }

  /* ---------- what is due, and is it late ---------- */
  const usual = m => F.plans.find(p => !p.student_id && p.from_month <= m);
  const special = (sid, m) => F.plans.find(p => p.student_id === sid && p.from_month <= m);
  const dueDate = m => { const p = usual(m); return p ? m.slice(0, 8) + String(p.due_day).padStart(2, '0') : null; };
  const feeOf = (sid, m) => special(sid, m)?.amount ?? usual(m)?.amount ?? null;
  // a screenshot counts from when it arrived; cash the principal records counts from the day it was paid
  const cameOn = p => p.image_path ? localDay(p.sent_at) : p.paid_on || localDay(p.sent_at);
  const LABEL = { paid: 'Confirmed', paidlate: 'Confirmed, paid late', waiting: 'Waiting for you', waitinglate: 'Waiting, sent late', late: 'Late', unpaid: 'Not paid yet', free: 'No fee', none: 'Fee not set' };
  function statusOf(sid, m){
    const fee = feeOf(sid, m), due = dueDate(m), ps = F.pays.filter(p => p.student_id === sid);
    const ok = ps.filter(p => p.status === 'confirmed').sort((a, b) => cameOn(a) < cameOn(b) ? -1 : 1), wait = ps.filter(p => p.status === 'waiting');
    const got = ok.reduce((a, p) => a + +p.amount, 0);
    let k;
    if (wait.length) k = due && wait.some(p => cameOn(p) > due) ? 'waitinglate' : 'waiting';
    else if (fee == null) k = 'none';
    else if (+fee === 0) k = 'free';
    else if (got >= +fee) { let sum = 0; const last = ok.find(p => (sum += +p.amount) >= +fee); k = due && cameOn(last) > due ? 'paidlate' : 'paid'; }
    else k = due && today() > due ? 'late' : 'unpaid';
    return { k, fee, got, ps, left: Math.max(0, (+fee || 0) - got) };
  }
  const pill = k => `<span class="pill fee-${k}">${LABEL[k]}</span>`;

  /* ---------- principal: Fees tab ---------- */
  function view(){
    const m = F.month || thisMonth();
    if (!F.ready) return `<div class="bar"><h2 class="grow">Fees</h2></div><div class="empty"><h3>Fees could not be loaded</h3><p>If this is the first time, run the script <b>0006_fees.sql</b> in Supabase, SQL Editor. Then refresh this page.</p></div>`;
    const plan = usual(m), due = dueDate(m), end = addM(m, 1);
    const all = D.students.filter(s => (s.status === 'active' && (!s.admission_on || s.admission_on < end)) || F.pays.some(p => p.student_id === s.id))
      .sort((a, b) => a.name.localeCompare(b.name)).map(s => ({ s, ...statusOf(s.id, m) }));
    const real = all.filter(x => !x.s.is_demo), sum = f => real.reduce((a, x) => a + f(x), 0);
    const group = k => k.startsWith('waiting') ? 'waiting' : k.startsWith('paid') ? 'paid' : k;
    const fc = ui().feeC && cls(ui().feeC) ? ui().feeC : '', fk = ui().feeK || '';
    const rows = all.filter(x => (!fc || x.s.class_id === fc) && (!fk || (fk === 'waslate' ? ['late', 'paidlate', 'waitinglate'].includes(x.k) : group(x.k) === fk)));
    const other = {}; for (const w of F.waiting) if (w.fee_month !== m) other[w.fee_month] = (other[w.fee_month] || 0) + 1;
    const months = monthOpts(24, 3); if (!months.some(o => o[0] === m)) months.push([m, mName(m)]);
    return `<div class="bar"><h2 class="grow">Fees</h2><button data-fee="plan">${F.plans.some(p => !p.student_id) ? 'Change monthly fee' : 'Set monthly fee'}</button></div>
    <p class="muted">Only you see this page. Teachers and other families can't open it.</p>
    ${!plan ? `<div class="card" style="margin-bottom:16px;border-color:var(--gold)"><b>No monthly fee is set for ${esc(mName(m))}.</b> Press “${F.plans.some(p => !p.student_id) ? 'Change' : 'Set'} monthly fee” to choose the amount and the last day to pay.</div>` : ''}
    ${Object.keys(other).length ? `<div class="card" style="margin-bottom:16px;border-color:var(--gold)"><b>Also waiting for you:</b> ${Object.entries(other).map(([k, n]) => `<button class="link" data-fee="month" data-fm="${esc(k)}">${esc(mName(k))} (${n})</button>`).join(' · ')}</div>` : ''}
    <div class="bar feebar"><select id="feeMonth" aria-label="Month">${months.map(([v, t]) => `<option value="${v}" ${v === m ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
     <select id="feeC" aria-label="Class"><option value="">All classes</option>${D.classes.map(c => `<option value="${esc(c.id)}" ${fc === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
     <select id="feeK" aria-label="Status">${[['', 'Everyone'], ['waiting', 'Waiting for you'], ['late', 'Late, not paid'], ['waslate', 'Late, including paid late'], ['unpaid', 'Not paid yet'], ['paid', 'Confirmed']].map(([v, t]) => `<option value="${v}" ${fk === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="stats"><div class="stat"><b>${money(sum(x => x.got))}</b><span>Received</span></div><div class="stat"><b>${money(sum(x => x.left))}</b><span>Still to come</span></div>
     <div class="stat"><b>${real.filter(x => group(x.k) === 'waiting').length}</b><span>Waiting for you</span></div><div class="stat"><b>${real.filter(x => x.k === 'late').length}</b><span>Late</span></div></div>
    <p class="muted">${plan ? `Usual fee ${money(plan.amount)}, last day to pay ${esc(due)}.` : ''}${all.length > real.length ? ' Demo students are not counted in the totals.' : ''}</p>
    ${rows.length ? `<table class="stack"><thead><tr><th>Student</th><th>Fee</th><th>Received</th><th>Status</th><th>Sent</th><th></th></tr></thead><tbody>${rows.map(x => `<tr><td data-l="Student"><b>${esc(x.s.name)}</b>${demoTag(x.s)}<br><span class="muted">${esc(cls(x.s.class_id)?.name || 'No class')}</span></td>
      <td data-l="Fee">${x.fee == null ? '–' : money(x.fee)}${special(x.s.id, m)?.amount != null ? ' <span class="pill">Special</span>' : ''}</td><td data-l="Received">${money(x.got)}</td><td data-l="Status">${pill(x.k)}</td>
      <td data-l="Sent">${x.ps.map(p => `<button class="sm ${p.status === 'waiting' ? 'pri' : ''}" data-fee="review" data-id="${esc(p.id)}">${p.status === 'waiting' ? 'Check' : p.status === 'rejected' ? 'Rejected' : p.image_path ? 'View' : 'Cash'} ${money(p.amount)}</button>`).join(' ') || '–'}</td>
      <td><button class="sm" data-fee="cash" data-id="${esc(x.s.id)}">Record payment</button> <button class="sm" data-fee="special" data-id="${esc(x.s.id)}">Special fee</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No students match.</div>'}`;
  }

  /* ---------- principal: forms ---------- */
  function planForm(){
    const m = F.month, cur = usual(m) || F.plans.find(p => !p.student_id);
    open(`<h3>Monthly fee</h3><p class="full muted" style="margin:0">This is the usual fee for every student. Earlier months stay as they are.</p>
     ${field('amount', 'Fee each month', cur?.amount, 'number')}${select('due_day', 'Last day to pay', Array.from({ length: 28 }, (_, i) => [i + 1, 'Day ' + (i + 1) + ' of the month']), cur?.due_day ?? 10)}
     ${select('from_month', 'Starts from', monthOpts(12, 3), m, 'full')}`,
     async d => { const a = num(d.amount); if (a == null || a < 0) return 'Please write the fee.';
       await q(sb.from('fee_plans').upsert({ student_id: null, from_month: d.from_month, amount: a, due_day: +d.due_day, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', updated_at: new Date().toISOString() }, { onConflict: 'student_id,from_month' }), 'Saving fee'); });
  }
  function specialForm(sid){
    const m = F.month, cur = special(sid, m);
    open(`<h3>Special fee · ${esc(stu(sid)?.name)}</h3><p class="full muted" style="margin:0">For a discount or a free place. Write 0 for no fee. Leave it empty to use the usual fee.</p>
     ${field('amount', 'Fee each month', cur?.amount, 'number')}${select('from_month', 'Starts from', monthOpts(12, 3), m)}
     <label class="full">Private note <span class="muted">(only you see this)</span><textarea name="note" maxlength="500">${esc(cur?.note || '')}</textarea></label>`,
     async d => { clean(d); const a = num(d.amount); if (a != null && a < 0) return 'The fee can\'t be below 0.';
       await q(sb.from('fee_plans').upsert({ student_id: sid, from_month: d.from_month, amount: a, note: d.note, updated_at: new Date().toISOString() }, { onConflict: 'student_id,from_month' }), 'Saving fee'); });
  }
  function cashForm(sid){
    const x = statusOf(sid, F.month);
    open(`<h3>Record a payment · ${esc(stu(sid)?.name)}</h3><p class="full muted" style="margin:0">For ${esc(mName(F.month))}. Use this for cash or a payment you have checked yourself.</p>
     ${field('amount', 'Amount', x.left || '', 'number')}${field('paid_on', 'Date paid', today(), 'date')}${select('method', 'How', [['Cash', 'Cash'], ...METHODS.map(v => [v, v])], 'Cash')}${field('note', 'Note', '')}`,
     async d => { clean(d); const a = num(d.amount); if (!a || a <= 0) return 'Please write the amount.'; if (!d.paid_on) return 'Please choose the date.';
       await q(sb.from('fee_payments').insert({ student_id: sid, fee_month: F.month, amount: a, paid_on: d.paid_on, method: d.method, note: d.note, status: 'confirmed' }), 'Saving payment'); });
  }

  /* ---------- opening one payment (private picture, link lasts a minute) ---------- */
  async function showPicture(p){
    const box = $('#feePic'); if (!box) return;
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(p.image_path, 60);
    if (!box.isConnected) return;
    if (error) { box.textContent = 'The screenshot could not be opened: ' + error.message; return; }
    const img = new Image(); img.alt = 'Screenshot of the payment'; img.className = 'feeimg'; img.src = data.signedUrl;
    img.onerror = () => { box.textContent = 'The screenshot could not be opened. Close this and try again.'; };
    box.replaceChildren(img);
  }
  function review(id){
    const p = F.pays.find(x => x.id === id); if (!p) return;
    const P = isP(), by = P ? D.profiles.find(x => x.id === p.sent_by) : null, due = P ? dueDate(p.fee_month) : null, late = due && cameOn(p) > due;
    const row = (l, v) => v ? `<div><span class="muted">${l}</span><br>${v}</div>` : '';
    dlg.innerHTML = `<form method="dialog"><h3>${esc(stu(p.student_id)?.name || 'Fee')} · ${esc(mName(p.fee_month))}</h3>
     <div class="full feefacts">${row('Amount', `<b>${money(p.amount)}</b>`)}${row('Date paid', esc(p.paid_on || ''))}${row('How', esc(p.method || ''))}${row('Received here', esc(localDay(p.sent_at)) + (late ? ' <span class="pill fee-late">Late</span>' : ''))}${row('Sent by', esc(by?.id === me()?.id ? 'You' : by?.role === 'student' ? 'Student login' : by?.full_name || by?.email || ''))}${row('Note', esc(p.note || ''))}${p.status === 'rejected' ? row('Reason', esc(p.reason || '')) : ''}</div>
     ${p.image_path ? '<div class="full" id="feePic">Opening the screenshot…</div>' : ''}
     ${P && p.status !== 'rejected' ? `<label class="full">Reason, if you reject it <span class="muted">(the sender sees this)</span><input name="reason" maxlength="500"></label>` : ''}
     <p class="err full" id="ferr"></p><div class="acts">${P ? '<button type="button" class="dang" id="feeDel" style="margin-right:auto">Delete</button>' : ''}<button type="button" id="fcan">Close</button>
     ${P && p.status !== 'rejected' ? '<button type="button" class="dang" id="feeNo">Reject</button>' : ''}${P && p.status !== 'confirmed' ? '<button type="button" class="pri" id="feeYes">Confirm</button>' : ''}</div></form>`;
    dlg.querySelector('form').onsubmit = e => e.preventDefault();
    $('#fcan').onclick = () => dlg.close();
    const run = async (btn, fn) => { btn.disabled = true; try { await fn(); dlg.close(); await refresh(); } catch (e) { $('#ferr').textContent = e.message || String(e); } finally { btn.disabled = false; } };
    const decide = (status, reason) => q(sb.from('fee_payments').update({ status, reason }).eq('id', id), 'Saving');
    if ($('#feeYes')) $('#feeYes').onclick = e => run(e.target, () => decide('confirmed', null));
    if ($('#feeNo')) $('#feeNo').onclick = e => { const why = dlg.querySelector('[name=reason]').value.trim(); if (!why) { $('#ferr').textContent = 'Please write a short reason, so the family knows what to fix.'; return; } run(e.target, () => decide('rejected', why)); };
    if ($('#feeDel')) $('#feeDel').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete'; return; }
      run(b, async () => { if (p.image_path) await q(sb.storage.from(BUCKET).remove([p.image_path]), 'Deleting screenshot'); await q(sb.from('fee_payments').delete().eq('id', id), 'Deleting'); }); };
    dlg.showModal(); $('#fcan').focus(); if (p.image_path) showPicture(p);
  }

  /* ---------- families ---------- */
  // Shrinks the picture on the phone. This also drops hidden data such as location.
  async function shrink(file){
    let bmp; try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('This picture can\'t be read. Please choose a screenshot (JPG or PNG).'); }
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    if (!b) throw new Error('This picture could not be prepared. Please try another one.');
    return b;
  }
  function sendForm(sid, month){
    const kids = isS() ? D.students.filter(s => s.id === me().student_id) : D.students;
    if (!kids.length) { toast('No children are linked to your account yet.'); return; }
    let sent = null;   // a picture already uploaded, so pressing Save again after an error doesn't upload twice
    open(`<h3>Send fee</h3><p class="full muted" style="margin:0">Only the principal sees this. Teachers and other families can't.</p>
     ${isPa() ? select('student_id', 'Child', kids.map(k => [k.id, k.name]), sid || kids[0].id, 'full') : ''}
     ${select('fee_month', 'Fee for', monthOpts(12, 3), month || thisMonth())}${field('amount', 'Amount paid', '', 'number')}
     ${field('paid_on', 'Date paid', today(), 'date')}${select('method', 'How', METHODS.map(v => [v, v]), METHODS[0])}
     <label class="full">Screenshot of the payment<input name="img" type="file" accept="image/*"></label>
     <label class="full">Note (optional)<input name="note" maxlength="500"></label>`,
     async (d, f) => { const file = f.img.files[0]; delete d.img; clean(d); const id = isS() ? me().student_id : d.student_id, a = num(d.amount);
       if (!a || a <= 0) return 'Please write the amount you paid.'; if (!d.paid_on) return 'Please choose the date you paid.'; if (d.paid_on > today()) return 'The date paid can\'t be in the future.';
       if (!file) return 'Please add the screenshot.';
       if (!sent || sent.file !== file || sent.id !== id) {
         const blob = await shrink(file), path = `${id}/${me().id}/${crypto.randomUUID()}.jpg`;
         await q(sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }), 'Uploading screenshot'); sent = { file, id, path };
       }
       await q(sb.from('fee_payments').insert({ student_id: id, fee_month: d.fee_month, amount: a, paid_on: d.paid_on, method: d.method, note: d.note, image_path: sent.path }), 'Sending');
       toast('Sent to the principal.'); });
    $('#fsave').textContent = 'Send';
  }
  // Kind reminder at the top of the family's pages. The database decides when it shows.
  function reminder(only){
    if (!family() || !F.ready) return '';
    return [...new Set(F.late.map(x => x.student_id))].filter(sid => (!only || sid === only) && stu(sid)).map(sid => {
      const ls = F.late.filter(x => x.student_id === sid), ms = ls.map(x => mName(x.fee_month)), name = isS() ? 'Your' : esc((stu(sid).name || '').split(' ')[0]) + "'s";
      const list = ms.length > 1 ? ms.slice(0, -1).join(', ') + ' and ' + ms[ms.length - 1] : ms[0];
      return `<div class="card feelate" role="status"><div class="grow"><b>Fee reminder</b><p>Assalamu alaikum. ${name} fee for <b>${esc(list)}</b> has not reached us yet${ls.length === 1 ? `. The last day to pay was ${esc(ls[0].due_date)}` : ''}. Please pay when you can and send the screenshot here.${ls.some(x => x.was_rejected) ? ' A screenshot sent earlier was not accepted. Its reason is in the Fees list.' : ''}</p><p class="muted">If you have already paid, please ignore this message. JazakAllah khair.</p></div><button class="pri" data-fee="send" data-id="${esc(sid)}" data-fm="${esc(ls[0].fee_month)}">Send fee</button></div>`; }).join('');
  }
  const FAM = { waiting: ['Waiting', 'waiting'], confirmed: ['Confirmed', 'paid'], rejected: ['Not accepted', 'late'] };
  function card(sid){
    if (!F.ready || !family()) return '';
    const ps = F.pays.filter(p => p.student_id === sid);
    return `<div class="card" style="margin-top:16px"><div class="bar" style="margin:0 0 6px"><h3 class="grow" style="margin:0">Fees</h3><button class="sm pri" data-fee="send" data-id="${esc(sid)}">Send fee</button></div>
     <p class="muted" style="margin:0 0 8px">Send a screenshot after you pay. Only the principal sees it.</p>
     ${ps.slice(0, 12).map(p => `<div class="feerow"><div class="grow"><b>${esc(mName(p.fee_month))}</b> · ${money(p.amount)}<br><span class="muted">Sent ${esc(localDay(p.sent_at))}${p.status === 'rejected' && p.reason ? ' · ' + esc(p.reason) : ''}</span></div><span class="pill fee-${FAM[p.status][1]}">${FAM[p.status][0]}</span><button class="sm" data-fee="review" data-id="${esc(p.id)}">View</button></div>`).join('') || '<p class="muted">Nothing sent yet.</p>'}</div>`;
  }

  /* ---------- clicks ---------- */
  const setMonth = async m => { F.month = m; await load(); render(); };
  function click(b){
    const id = b.dataset.id, a = b.dataset.fee;
    if (a === 'review') return review(id);
    if (a === 'send' && family()) return sendForm(id, b.dataset.fm);
    if (!isP()) return;
    if (a === 'plan') planForm(); else if (a === 'special') specialForm(id); else if (a === 'cash') cashForm(id); else if (a === 'month') setMonth(b.dataset.fm);
  }
  function change(t){
    if (t.id === 'feeMonth') { setMonth(t.value); return true; }
    if (t.id === 'feeC' || t.id === 'feeK') { setUi(t.id, t.value); render(); return true; }
    return false;
  }
  return { load, reset, view, card, reminder, click, change, ready: () => F.ready, waiting: () => F.waiting.length };
};
