/* Fees: families send a screenshot of the fee they paid, the principal confirms it.
   Who can read what is enforced by the database (0006_fees.sql), not here. */
window.makeFees = ({ pic, sb, $, esc, toast, q, D, ui, setUi, stu, cls, demoTag, field, select, num, clean, open, dlg, me, isP, isS, isPa, ymd, today, render, refresh, nice, av, share, plural }) => {
  const BUCKET = 'fee-proofs';
  const F = { ready: false, plans: [], pays: [], waiting: [], late: [], month: '', inc: [], rem: null };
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
      // reminders need script 0014; without it the page works and offers WhatsApp only
      const [rem, inc] = await Promise.all([sb.from('fee_reminders').select('*').eq('fee_month', m), income()]);
      F.rem = rem.error ? null : Object.fromEntries(rem.data.map(x => [x.student_id, x.sent_at])); F.inc = inc;
      F.plans = a.data; F.pays = b.data; F.waiting = c.data; F.ready = true;
    } else if (family()) {
      const [{ data, error }, r] = await Promise.all([sb.from('fee_payments').select('*').order('sent_at', { ascending: false }).limit(200), sb.rpc('my_fee_notices')]);
      if (error) return;
      const late = r.error ? await sb.rpc('my_fee_reminders') : r; // before script 0014: only the late ones
      F.pays = data; F.late = late.data || []; F.ready = true;
    }
  }
  // every confirmed payment, for the months and years of income. The database gives at most 1000 rows at a time.
  async function income(){
    const out = [];
    for (let i = 0; i < 30; i++) { const { data, error } = await sb.from('fee_payments').select('id,student_id,fee_month,amount').eq('status', 'confirmed').order('id').range(i * 1000, i * 1000 + 999); if (error) return out; out.push(...data); if (data.length < 1000) break; }
    return out;
  }
  function reset(){ F.inc = []; F.rem = null; F.ready = false; F.plans = []; F.pays = []; F.waiting = []; F.late = []; F.month = ''; }

  /* ---------- what is due, and is it late ---------- */
  const usual = m => F.plans.find(p => !p.student_id && p.from_month <= m);
  const own = (sid, m) => F.plans.find(p => p.student_id === sid && p.from_month <= m);
  const dueDate = m => { const p = usual(m); return p ? m.slice(0, 8) + String(p.due_day).padStart(2, '0') : null; };
  // Every student has their own fee. The row without a student holds the last day to pay; its amount is 0,
  // or an older "same for everyone" fee, which still counts for students who have no fee of their own.
  const feeOf = (sid, m) => own(sid, m)?.amount ?? (+usual(m)?.amount > 0 ? usual(m).amount : null);
  const later = (sid, m) => F.plans.filter(p => p.student_id === sid && p.from_month > m).pop();
  // Where a new fee starts: the month on screen if fees already run then, else the month they begin.
  // The first time, skip a month whose last day to pay has passed, so nobody is marked late at once.
  const DUE = 10;
  const startMonth = m => { if (usual(m)) return m; const first = later(null, m); if (first) return first.from_month;
    const t = thisMonth(); return m > t ? m : +today().slice(8) > DUE ? addM(t, 1) : t; };
  // "2,500" and Urdu digits are fine. Empty gives null, anything else gives NaN.
  const readFee = v => { const t = String(v ?? '').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, c => c.charCodeAt(0) & 15).replace(/[,\s]/g, ''); return !t ? null : /^\d{1,7}(\.\d{1,2})?$/.test(t) ? +t : NaN; };
  const planRow = (sid, from_month, amount, x = {}) => ({ student_id: sid, from_month, amount, due_day: null, note: own(sid, from_month)?.note ?? null, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', updated_at: new Date().toISOString(), ...x });
  const savePlans = rows => q(sb.from('fee_plans').upsert(rows, { onConflict: 'student_id,from_month' }), 'Saving fees');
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
  const group = k => k.startsWith('waiting') ? 'waiting' : k.startsWith('paid') || k === 'free' ? 'paid' : k === 'none' ? 'none' : 'unpaid';
  const counts = (s, m) => s.status === 'active' && (!s.admission_on || s.admission_on < addM(m, 1));
  const rowsOf = m => D.students.filter(s => counts(s, m) || F.pays.some(p => p.student_id === s.id)).sort((a, b) => a.name.localeCompare(b.name)).map(s => ({ s, ...statusOf(s.id, m) }));
  const first = s => (s.name || '').split(' ')[0];
  const hasLogin = sid => D.profiles.some(p => p.student_id === sid && p.role === 'student') || D.links.some(l => l.student_id === sid);
  // Pakistani mobile numbers are written 03..; WhatsApp needs the country code
  const waNo = t => { const d = String(t || '').replace(/[^\d+]/g, ''); return /^\+\d{8,15}$/.test(d) ? d.slice(1) : /^00\d{8,15}$/.test(d) ? d.slice(2) : /^03\d{9}$/.test(d) ? '92' + d.slice(1) : /^923\d{9}$/.test(d) ? d : ''; };
  const waLink = (s, m) => { const n = waNo(s.guardian_phone); return n && `https://wa.me/${n}?text=${encodeURIComponent(`Assalamu alaikum. A kind reminder that ${first(s)}'s fee for ${mName(m)} has not reached us yet. Please pay when you can and send the screenshot in the academy's app: ${location.origin} JazakAllah khair.`)}`; };
  const remToday = sid => F.rem?.[sid] && localDay(F.rem[sid]) === today();
  const canRemind = sid => F.rem && hasLogin(sid) && !remToday(sid);
  const lowNice = d => nice(d).replace(/^(Today|Yesterday)$/, x => x.toLowerCase());
  const agoDays = d => Math.round((new Date(today() + 'T12:00') - new Date(d + 'T12:00')) / 864e5);

  function view(){
    const m = F.month || thisMonth();
    if (!F.ready) return `<div class="bar"><h2 class="grow">Fees</h2></div><div class="empty"><h3>Fees could not be loaded</h3><p>If this is the first time, run the script <b>0006_fees.sql</b> in Supabase, SQL Editor. Then refresh this page.</p></div>`;
    const plan = usual(m), due = dueDate(m), all = rowsOf(m), real = all.filter(x => !x.s.is_demo), sum = f => real.reduce((a, x) => a + f(x), 0);
    const noFee = real.filter(x => x.fee == null).length, got = sum(x => x.got), left = sum(x => x.left), of = got + left, n = k => all.filter(x => group(x.k) === k).length;
    const other = {}; for (const w of F.waiting) if (w.fee_month !== m) other[w.fee_month] = (other[w.fee_month] || 0) + 1;
    const months = monthOpts(24, 3); if (!months.some(o => o[0] === m)) months.push([m, mName(m)]);
    const starts = !plan && later(null, m)?.from_month, tabs = [['unpaid', 'Not paid'], ['waiting', 'To check'], ['paid', 'Paid']], tab = tabs.some(t => t[0] === ui().feeK) ? ui().feeK : 'unpaid';
    return `<div class="bar feetop"><h2 class="grow">Fees</h2><div class="fnav"><button data-fee="month" data-fm="${addM(m, -1)}" aria-label="Month before">‹</button><select id="feeMonth" aria-label="Month">${months.map(([v, t]) => `<option value="${v}" ${v === m ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><button data-fee="month" data-fm="${addM(m, 1)}" aria-label="Next month" ${m >= addM(thisMonth(), 3) ? 'disabled' : ''}>›</button></div><button class="pri" data-fee="list">Set fees</button></div>
    ${starts ? `<div class="alert"><b class="grow">Fees start from ${esc(mName(starts))}.</b><button class="sm" data-fee="month" data-fm="${esc(starts)}">Open that month</button></div>` : noFee || !plan ? `<div class="alert"><b class="grow">${noFee ? `${plural(noFee, 'student')} ${noFee > 1 ? 'have' : 'has'} no fee yet` : 'Choose the last day to pay'}</b><button class="sm" data-fee="list">Set fees</button></div>` : ''}
    ${Object.entries(other).map(([k, c]) => `<div class="alert"><b class="grow">${plural(c, 'payment')} to check for ${esc(mName(k))}</b><button class="sm" data-fee="month" data-fm="${esc(k)}">Open</button></div>`).join('')}
    <div class="card fsum"><div class="fbig"><div><small>Collected</small><b>${money(got)}</b></div><div class="fleft"><small>Left</small><b>${money(left)}</b></div></div>
     <div class="fbar" role="img" aria-label="${of ? Math.round(got / of * 100) : 0} percent collected"><i style="width:${of ? got / of * 100 : 0}%"></i></div>
     <p class="muted">${of ? `${Math.round(got / of * 100)}% of ${money(of)}` : 'No fees for this month'}${due ? ` · Last day to pay: ${esc(nice(due))}` : ''}</p></div>
    <div class="fcols"><div class="card fwhoc"><div class="fhd"><div class="seg" role="group" aria-label="Which students">${tabs.map(([k, t]) => `<button type="button" class="${tab === k ? 'on' : ''}" data-fee="tab" data-v="${k}">${t} <span>${n(k)}</span></button>`).join('')}</div>
      ${D.classes.length > 1 ? `<select id="feeC" aria-label="Class"><option value="">All classes</option>${D.classes.map(c => `<option value="${esc(c.id)}" ${ui().feeC === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}</div>${people(all, tab, m)}</div>${incomeCard(m)}</div>`;
  }
  const inClass = (all, tab) => { const fc = ui().feeC && cls(ui().feeC) ? ui().feeC : ''; return all.filter(x => group(x.k) === tab && (!fc || x.s.class_id === fc)); };
  function people(all, tab, m){
    const rows = inClass(all, tab), due = dueDate(m), can = tab === 'unpaid' ? rows.filter(x => canRemind(x.s.id)).length : 0;
    if (!rows.length) return `<div class="fnone">${pic.ic('tick')}<b>${{ unpaid: 'Nobody is waiting to pay', waiting: 'Nothing to check', paid: 'No payments yet' }[tab]}</b></div>`;
    return `${tab === 'unpaid' && !F.rem ? '<p class="muted">To send reminders in the app, first run the script <b>0014</b> in Supabase, SQL Editor.</p>' : ''}
     <div class="frows">${rows.map(x => { const id = esc(x.s.id), w = tab === 'unpaid' && waLink(x.s, m), d = due ? agoDays(due) : 0, r = F.rem?.[x.s.id], p = x.ps.find(y => y.status === 'waiting');
      const say = tab === 'unpaid' ? `${money(x.left)} left${d > 0 ? `<u> · </u><em>${plural(d, 'day')} late</em>` : ''}${r && !remToday(x.s.id) ? `<br>Reminded ${esc(lowNice(localDay(r)))}` : ''}` : tab === 'waiting' ? `${money(p?.amount)} sent ${esc(lowNice(localDay(p.sent_at)))}` : x.k === 'free' ? 'Free place' : `${money(x.got)}${x.k === 'paidlate' ? ' · paid late' : ''}`;
      return `<div class="frow"><button type="button" class="fwho" data-fee="kid" data-id="${id}" aria-label="Open ${esc(x.s.name)}">${av(x.s.name, x.s.photo)}<span><b>${esc(x.s.name)}${demoTag(x.s)}</b><small>${say}</small></span></button>
       ${tab === 'waiting' ? `<button class="sm pri" data-fee="review" data-id="${esc(p.id)}">Check</button>` : tab === 'unpaid' ? `${w ? `<a class="wab" href="${esc(w)}" target="_blank" rel="noopener" aria-label="Remind ${esc(x.s.name)}'s family on WhatsApp" title="Remind on WhatsApp">${share.icon('whatsapp')}</a>` : ''}${remToday(x.s.id) ? `<span class="fdone">${pic.ic('tick')}Reminded</span>` : canRemind(x.s.id) ? `<button class="sm" data-fee="remind" data-id="${id}">${BELL}Remind</button>` : F.rem ? '<span class="fdone">No login yet</span>' : ''}` : pic.ic('tick', 'fok')}</div>`; }).join('')}</div>
     ${can > 1 ? `<button class="fall" data-fee="remindAll">${BELL}Remind all ${can}</button>` : ''}`;
  }
  const BELL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500q2 1.500 4 0"/></svg>';

  /* income: what was collected for each month or year, and what to expect. Used to plan the budget. */
  function incomeCard(m){
    const yearly = ui().feeInc === 'year', demo = new Set(D.students.filter(s => s.is_demo).map(s => s.id)), by = {}, now = thisMonth();
    for (const p of F.inc) if (!demo.has(p.student_id)) { by[p.fee_month] = (by[p.fee_month] || 0) + +p.amount; const y = p.fee_month.slice(0, 4); by[y] = (by[y] || 0) + +p.amount; }
    const start = F.plans.filter(p => !p.student_id).at(-1)?.from_month || now, dueIn = k => k < start ? 0 : D.students.filter(s => !s.is_demo && counts(s, k)).reduce((a, s) => a + (+feeOf(s.id, k) || 0), 0);
    const full = dueIn(addM(now, 1)) || dueIn(start > now ? start : now), Y = now.slice(0, 4), done = Array.from({ length: 12 }, (_, i) => addM(now, -1 - i)).filter(k => by[k] > 0), mean = done.length ? done.reduce((a, k) => a + by[k], 0) / done.length : 0;
    const past = done.filter(k => dueIn(k)).slice(0, 3), rate = past.length ? Math.min(1, past.reduce((a, k) => a + by[k], 0) / past.reduce((a, k) => a + dueIn(k), 0)) : null;
    const bars = yearly ? Array.from({ length: 5 }, (_, i) => String(Y - 4 + i)).map(k => ({ k, v: by[k] || 0, l: k, t: k })) : Array.from({ length: 12 }, (_, i) => addM(now, i - 11)).map(k => ({ k, v: by[k] || 0, due: dueIn(k), l: new Date(k + 'T12:00').toLocaleDateString('en-GB', { month: 'narrow' }), t: mName(k) }));
    const top = Math.max(1, ...bars.map(b => Math.max(b.v, b.due || 0))), sel = bars.find(b => b.k === F.bar) || bars.at(-1), some = bars.some(b => b.due && b.v < b.due);
    return `<div class="card finc"><div class="fhd"><h3>Income</h3><div class="seg" role="group" aria-label="Income by">${[['month', 'Months'], ['year', 'Years']].map(([k, t]) => `<button type="button" class="${(yearly ? 'year' : 'month') === k ? 'on' : ''}" data-fee="inc" data-v="${k}">${t}</button>`).join('')}</div></div>
     <div class="fsel" aria-live="polite"><small>${esc(sel.t)}</small><b>${money(sel.v)}</b>${sel.due ? `<small>of ${money(sel.due)}</small>` : ''}</div>
     <div class="fchart" style="--n:${bars.length}">${bars.map(b => `<button type="button" data-fee="bar" data-v="${b.k}" class="${b === sel ? 'on' : ''}" aria-label="${esc(b.t)}: ${money(b.v)}${b.due ? ` of ${money(b.due)}` : ''}" title="${esc(b.t)}: ${money(b.v)}${b.due ? ` of ${money(b.due)}` : ''}"><span>${b.due ? `<u style="bottom:${b.due / top * 100}%"></u>` : ''}<i style="height:${b.v / top * 100}%"></i></span><small>${b.l}</small></button>`).join('')}</div>
     ${some ? '<p class="fkey"><span><i></i>Collected</span><span><u></u>All fees due</span></p>' : ''}
     <div class="fplan"><div><small>${Y} so far</small><b>${money(by[Y] || 0)}</b></div><div><small>Average month</small><b>${money(Math.round(mean))}</b></div><div><small>If everyone pays</small><b>${money(full)}</b><small>a month</small></div></div>
     ${rate != null && full ? `<p class="ftip">For the budget, plan on about <b>${money(Math.round(full * rate / 100) * 100)}</b> a month. About ${Math.round(rate * 100)}% of the fees arrived in ${past.length > 1 ? `the last ${past.length} full months` : 'the last full month'}.</p>` : ''}</div>`;
  }
  /* one student in the month on the screen */
  function kidSheet(sid){
    const s = stu(sid), m = F.month || thisMonth(), x = statusOf(sid, m); if (!s) return;
    dlg.innerHTML = `<form method="dialog"><div class="full pp1">${av(s.name, s.photo)}<div><h3 style="margin:0">${esc(s.name)}</h3><span class="muted">${esc(cls(s.class_id)?.name || 'No class')} · ${esc(mName(m))}</span></div></div>
     <div class="full fplan"><div><small>Fee</small><b>${x.fee == null ? 'Not set' : money(x.fee)}</b></div><div><small>Paid</small><b>${money(x.got)}</b></div><div><small>Left</small><b>${money(x.left)}</b></div></div><div class="full">${pill(x.k)}</div>
     ${x.ps.length ? `<div class="full">${x.ps.map(p => `<div class="feerow"><div class="grow"><b>${money(p.amount)}</b> <span class="muted">${esc(p.image_path ? 'Screenshot' : p.method || 'Cash')} · ${esc(nice(cameOn(p)))}</span></div><button type="button" class="sm ${p.status === 'waiting' ? 'pri' : ''}" data-fee="review" data-id="${esc(p.id)}">${p.status === 'waiting' ? 'Check' : 'View'}</button></div>`).join('')}</div>` : ''}
     <div class="acts"><button type="button" data-fee="one" data-id="${esc(sid)}">${x.fee == null ? 'Set fee' : 'Change fee'}</button><button type="button" class="pri" data-fee="cash" data-id="${esc(sid)}">Record payment</button><button autofocus>Close</button></div></form>`;
    dlg.querySelector('form').onclick = e => { const b = e.target.closest('[data-fee]'); if (b) { dlg.close(); click(b); } };
    dlg.showModal();
  }
  async function remind(ids){
    const at = new Date().toISOString(), m = F.month || thisMonth();
    await q(sb.from('fee_reminders').upsert(ids.map(student_id => ({ student_id, fee_month: m, sent_at: at })), { onConflict: 'student_id,fee_month' }), 'Sending the reminder');
    for (const id of ids) F.rem[id] = at; toast(ids.length > 1 ? `Reminder sent to ${ids.length} families.` : `Reminder sent. ${first(stu(ids[0]))}'s family will see it when they open the app.`); render();
  }

  /* ---------- principal: forms ---------- */
  // One list: type every student's fee, save them together
  function listForm(){
    const m = startMonth(F.month), cur = usual(m), kids = D.students.filter(s => s.status === 'active');
    if (!kids.length) { toast('Add students first.'); return; }
    const groups = [...D.classes.map(c => [c.name, kids.filter(s => s.class_id === c.id)]), ['No class yet', kids.filter(s => !cls(s.class_id))]].filter(g => g[1].length);
    open(`<h3>Students' monthly fees</h3><p class="full muted" style="margin:0">Type each student's own fee. Write 0 for a free place. Leave it empty if you don't know it yet.</p>
     ${select('from_month', 'Starts from', monthOpts(12, 3), m)}${select('due_day', 'Last day to pay', Array.from({ length: 28 }, (_, i) => [i + 1, 'Day ' + (i + 1) + ' of the month']), cur?.due_day ?? DUE)}
     <p class="full feenote" id="feeSoon" hidden></p>
     <div class="full feefill"><label>Many pay the same? Fill the empty boxes with<input id="feeAll" inputmode="decimal" autocomplete="off"></label><button type="button" id="feeFill">Fill</button></div>
     <div class="full feelist">${groups.map(([name, ks]) => `<h4>${esc(name)}</h4>${ks.sort((a, b) => a.name.localeCompare(b.name)).map(s => `<label><span><b>${esc(s.name)}</b>${demoTag(s)}${s.father_name ? `<br><span class="muted">${esc(s.father_name)}</span>` : ''}<span class="muted" data-later="${esc(s.id)}"></span></span><input data-sid="${esc(s.id)}" inputmode="decimal" autocomplete="off" placeholder="Not set" aria-label="Monthly fee for ${esc(s.name)}"></label>`).join('')}`).join('')}</div>`,
     async (d, f) => { const M = d.from_month, U = usual(M), rows = [], day = +d.due_day;
       for (const b of boxes(f)) { const v = readFee(b.value);
         if (Number.isNaN(v)) { b.focus(); return `Please check the fee for ${stu(b.dataset.sid)?.name}. Use numbers only.`; }
         const was = feeOf(b.dataset.sid, M);
         // an older shared fee is being retired, so everyone's fee is written down as their own
         if ((v ?? '') !== (was == null ? '' : +was) || (+U?.amount > 0 && v != null)) rows.push(planRow(b.dataset.sid, M, v)); }
       if (!U || U.due_day !== day || +U.amount > 0) rows.push(planRow(null, M, 0, { due_day: day, note: null }));
       if (rows.length) await savePlans(rows);
       F.month = M; toast(rows.length ? 'Fees saved.' : 'Nothing was changed.'); });
    const f = dlg.querySelector('form'), boxes = x => [...x.querySelectorAll('[data-sid]')], touched = new Set();
    const soon = () => { const day = f.from_month.value.slice(0, 8) + String(f.due_day.value).padStart(2, '0'), p = $('#feeSoon'); p.hidden = day >= today();
      p.textContent = `The last day to pay for ${mName(f.from_month.value)} has already passed. Families who haven't paid will see the late reminder as soon as you save. To avoid that, choose a later month or day.`; };
    // shows the fees of the chosen month, and leaves alone what has been typed
    const fill = () => { const M = f.from_month.value; for (const b of boxes(f)) { const sid = b.dataset.sid, n = later(sid, M);
      if (!touched.has(sid)) { const v = feeOf(sid, M); b.value = v == null ? '' : +v; }
      f.querySelector(`[data-later="${sid}"]`).textContent = n && n.amount != null ? ` Changes to ${money(n.amount)} from ${mName(n.from_month)}` : ''; } soon(); };
    fill(); f.from_month.onchange = fill; f.due_day.onchange = soon;
    f.addEventListener('input', e => { if (e.target.dataset.sid) touched.add(e.target.dataset.sid); });
    // Enter goes to the next box, so the list isn't saved half way
    f.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target.id === 'feeAll') { $('#feeFill').click(); return; } const bs = boxes(f); (bs[bs.indexOf(e.target) + 1] || $('#fsave')).focus(); });
    $('#feeFill').onclick = () => { const v = readFee($('#feeAll').value); if (v == null || Number.isNaN(v)) { $('#ferr').textContent = 'Write the fee to fill in, using numbers only.'; return; }
      $('#ferr').textContent = ''; for (const b of boxes(f)) if (!b.value.trim()) { b.value = v; touched.add(b.dataset.sid); } };
    boxes(f)[0].focus();
  }
  function oneForm(sid){
    const m = startMonth(F.month), cur = own(sid, m), was = feeOf(sid, m);
    open(`<h3>Monthly fee · ${esc(stu(sid)?.name)}</h3><p class="full muted" style="margin:0">Only for this student. Write 0 for a free place. Earlier months stay as they are.</p>
     ${field('amount', 'Fee each month', was == null ? '' : +was)}${select('from_month', 'Starts from', monthOpts(12, 3), m)}
     <label class="full">Private note <span class="muted">(only you see this)</span><textarea name="note" maxlength="500">${esc(cur?.note || '')}</textarea></label>`,
     async d => { clean(d); const a = readFee(d.amount); if (Number.isNaN(a)) return 'Please write the fee using numbers only.';
       await savePlans([planRow(sid, d.from_month, a, { note: d.note })]); });
  }
  // the fee box on the Add / Edit student form
  const studentField = sid => { if (!isP() || !F.ready) return ''; const m = startMonth(thisMonth()), v = sid ? feeOf(sid, m) : null; return field('monthly_fee', `Monthly fee (from ${mName(m)})`, v == null ? '' : +v); };
  const feeError = v => Number.isNaN(readFee(v)) ? 'Please write the monthly fee using numbers only.' : '';
  async function saveStudent(sid, v, isNew){
    if (v === undefined) return; const a = readFee(v), m = startMonth(thisMonth()), was = isNew ? null : feeOf(sid, m);
    if ((a ?? '') !== (was == null ? '' : +was)) await savePlans([planRow(sid, m, a)]);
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
     <div class="full feefacts">${row('Amount', `<b>${money(p.amount)}</b>`)}${row('Date paid', esc(nice(p.paid_on || '')))}${row('How', esc(p.method || ''))}${row('Received here', esc(nice(localDay(p.sent_at))) + (late ? ' <span class="pill fee-late">Late</span>' : ''))}${row('Sent by', esc(by?.id === me()?.id ? 'You' : by?.role === 'student' ? 'Student login' : by?.full_name || by?.email || ''))}${row('Note', esc(p.note || ''))}${p.status === 'rejected' ? row('Reason', esc(p.reason || '')) : ''}</div>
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
      return `<div class="card feelate" role="status"><span class="chp">${BELL}</span><div class="grow"><b>${ls.some(x => x.reminded_at) ? 'A reminder from the principal' : 'Fee reminder'}</b><p>Assalamu alaikum. ${name} fee for <b>${esc(list)}</b> has not reached us yet${ls.length === 1 ? `. The last day to pay ${ls[0].due_date < today() ? 'was' : 'is'} ${esc(nice(ls[0].due_date))}` : ''}. Please pay when you can and send the screenshot here.${ls.some(x => x.was_rejected) ? ' A screenshot sent earlier was not accepted. Its reason is in the Fees list.' : ''}</p><p class="muted">If you have already paid, please ignore this message. JazakAllah khair.</p></div><button class="pri" data-fee="send" data-id="${esc(sid)}" data-fm="${esc(ls[0].fee_month)}">Send fee</button></div>`; }).join('');
  }
  const FAM = { waiting: ['Waiting', 'waiting'], confirmed: ['Confirmed', 'paid'], rejected: ['Not accepted', 'late'] };
  // the last six months at a glance: paid, being checked, or needs you
  function months(sid, ps){
    const d = new Date();
    return `<div class="fmon">${Array.from({ length: 6 }, (_, i) => { const m = ymd(new Date(d.getFullYear(), d.getMonth() - 5 + i, 1)), of = ps.filter(p => p.fee_month === m), late = F.late.some(x => x.student_id === sid && x.fee_month === m);
      const p = of.find(x => x.status === 'confirmed') || of.find(x => x.status === 'waiting') || of[0], k = p?.status === 'confirmed' ? 'ok' : p?.status === 'waiting' ? 'wait' : late || p ? 'late' : '', say = { ok: 'Paid', wait: 'Being checked', late: 'Not paid', '': 'Nothing sent' }[k];
      return `<button type="button" class="${k}" ${p && k !== 'late' ? `data-fee="review" data-id="${esc(p.id)}"` : `data-fee="send" data-id="${esc(sid)}" data-fm="${m}"`}>${pic.ic({ ok: 'tick', wait: 'clock', late: 'bang' }[k] || 'tick', k ? '' : 'none')}<b>${new Date(m + 'T12:00').toLocaleDateString('en-GB', { month: 'short' })}</b><span>${say}</span></button>`; }).join('')}</div>`;
  }
  function card(sid){
    if (!F.ready || !family()) return '';
    const ps = F.pays.filter(p => p.student_id === sid);
    return `<div class="card"><div class="bar" style="margin:0 0 6px"><h3 class="grow" style="margin:0">Fees</h3><button class="sm pri" data-fee="send" data-id="${esc(sid)}">Send fee</button></div>
     <p class="muted" style="margin:0 0 8px">Send a screenshot after you pay. Only the principal sees it.</p>
     ${months(sid, ps)}
     ${ps.length ? '<p class="ptitle">What you sent</p>' : ''}${ps.slice(0, 12).map(p => `<div class="feerow"><div class="grow"><b>${esc(mName(p.fee_month))}</b> · ${money(p.amount)}<br><span class="muted">Sent ${esc(nice(localDay(p.sent_at)))}${p.status === 'rejected' && p.reason ? ' · ' + esc(p.reason) : ''}</span></div><span class="pill fee-${FAM[p.status][1]}">${FAM[p.status][0]}</span><button class="sm" data-fee="review" data-id="${esc(p.id)}">View</button></div>`).join('') || '<p class="muted">Nothing sent yet.</p>'}</div>`;
  }

  /* ---------- clicks ---------- */
  const setMonth = async m => { F.month = m; await load(); render(); };
  function click(b){
    const id = b.dataset.id, a = b.dataset.fee;
    if (a === 'review') return review(id);
    if (a === 'send' && family()) return sendForm(id, b.dataset.fm);
    if (!isP()) return;
    if (a === 'tab') { setUi('feeK', b.dataset.v); render(); return; }
    if (a === 'inc') { setUi('feeInc', b.dataset.v); F.bar = ''; render(); return; }
    if (a === 'bar') { F.bar = b.dataset.v; render(); return; }
    if (a === 'kid') return kidSheet(id);
    if (a === 'remind') { b.disabled = true; return remind([id]).catch(() => { b.disabled = false; }); }
    if (a === 'remindAll') {
      const ids = inClass(rowsOf(F.month || thisMonth()), 'unpaid').map(x => x.s.id).filter(canRemind);
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Press again to remind ${ids.length} families`; return; }
      b.disabled = true; return remind(ids).catch(() => { b.disabled = false; });
    }
    if (a === 'list') listForm(); else if (a === 'one') oneForm(id); else if (a === 'cash') cashForm(id); else if (a === 'month') setMonth(b.dataset.fm);
  }
  function change(t){
    if (t.id === 'feeMonth') { setMonth(t.value); return true; }
    if (t.id === 'feeC') { setUi(t.id, t.value); render(); return true; }
    return false;
  }
  return { load, reset, view, card, reminder, studentField, feeError, saveStudent, click, change, ready: () => F.ready, waiting: () => F.waiting.length };
};
