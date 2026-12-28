/* Marked words (#w-<student>): every mistake, stop and tajweed mark with a link to its place in the Quran,
   practice for the student, and the teacher's revision test that shows whether each one is gone.
   What is still to fix is worked out in mushaf.js (marked). Tests are saved in the mark_tests table (0010). */
window.makeWords = ({ mz, $, esc, toast, today, nice, plural, stu, canMark, isP, isS, userId, route, render, backTo }) => {
const KINDS = Object.entries(mz.KIND), LOT = 60;
let W = null; // {sid, kind, show, all, text, run, err}
const ayah = {}, au = new Audio();
const tKey = sid => 'zia-wt-' + userId() + '-' + sid, pKey = sid => 'zia-wp-' + userId() + '-' + sid; // a test not finished yet; words practised today
const first = sid => esc((stu(sid)?.name || '').split(' ')[0]);
const practised = sid => { const x = mz.store.get(pKey(sid)); return x && x.d === today() ? x.done : []; };
const order = (a, b) => a.page - b.page || a.surah - b.surah || a.ayah - b.ayah || a.word - b.word;
const again = () => { if (W && route() === 'w-' + W.sid) render(); };

function use(sid){ if (!W || W.sid !== sid) { stop(); W = { sid, kind: 'all', show: 'fix', all: false, text: null, run: null, err: '' }; } return W; }
function open(sid, kind){ Object.assign(use(sid), { kind, show: 'fix', run: null, all: false });
  const m = mz.loaded(sid) ? Object.values(mz.marked(sid)).filter(x => kind === 'all' || x.kind === kind) : []; if (m.length && m.every(x => x.how)) W.show = 'clear';
  location.hash = 'w-' + sid; }
function chosen(){ return Object.values(mz.marked(W.sid)).filter(m => (W.kind === 'all' || m.kind === W.kind) && !!m.how === (W.show === 'clear')).sort(order); }

/* ---------- the list ---------- */
function view(sid){
  use(sid); const back = `<div class="bar sbar"><a class="back grow" href="#${esc(backTo(sid))}">← ${isS() ? 'My progress' : first(sid)}</a></div>`;
  if (W.err) return `${back}<div class="empty">${esc(W.err)}<p><button data-wa="retry">Try again</button></p></div>`;
  if (!mz.loaded(sid)) { const me = W; mz.loadHist(sid).then(() => { me.text = null; }, () => { me.err = 'The marked words could not be loaded. Check your internet.'; }).then(again); return back + '<p class="muted">Loading…</p>'; }
  if (W.run) return runView();
  const every = Object.values(mz.marked(sid)), of = k => every.filter(m => (k === 'all' || m.kind === k) && !!m.how === (W.show === 'clear')).length;
  const key = every.map(m => m.key).join(); if (W.text?.key !== key && !W.busy) { const me = W; me.busy = true; mz.wordsOf(every).then(w => { me.text = { key, w }; me.busy = false; again(); }); }
  const fix = every.filter(m => !m.how).length, list = chosen(), seen = practised(sid), tests = mz.tests(sid), half = canMark() && mz.store.get(tKey(sid));
  const act = !list.length ? '' : canMark() ? (mz.testsOn() ? `<button class="pri" data-wa="test">Start revision test (${plural(list.length, 'word')})</button>` : '')
    : isP() ? '' : `<button class="pri" data-wa="practise">Practise ${W.show === 'clear' ? 'again' : 'these'} (${plural(list.length, 'word')})</button>`;
  return `${back}<div class="bar"><h2 class="grow">${isS() ? 'My marked words' : first(sid) + "'s marked words"}</h2></div>
  ${mz.waiting() ? `<div class="alert"><b class="grow">Something is saved on this phone but not sent yet.</b><button class="sm" data-wa="send">Send now</button></div>` : ''}
  ${half ? `<div class="alert"><b class="grow">A revision test is not finished (${Object.keys(half.ans).length} heard).</b><button class="sm pri" data-wa="resume">Continue it</button><button class="sm" data-wa="drop">Throw it away</button></div>` : ''}
  ${canMark() && !mz.testsOn() ? '<div class="alert">Revision tests turn on after the principal runs the database script 0010.</div>' : ''}
  ${!every.length ? `<div class="empty"><h3>No words are marked yet</h3><p>${canMark() ? `Open the Quran, press Sabaq, Sabqi or Manzil, and touch each word where ${first(sid)} makes a mistake or stops. Each one is then listed here.` : 'When the teacher marks a word in the Quran while listening, it appears here with a link to its place.'}</p><p>Counts entered in the register are numbers only. They have no words to show.</p><p><button class="pri" data-go="q-${esc(sid)}">Open Quran</button></p></div>` : `
  <div class="card"><div class="seg" role="group" aria-label="Which words">${[['fix', `To fix (${fix})`], ['clear', `Cleared (${every.length - fix})`]].map(([v, t]) => `<button type="button" class="${W.show === v ? 'on' : ''}" aria-pressed="${W.show === v}" data-wa="show" data-v="${v}">${t}</button>`).join('')}</div>
   <div class="chips" role="group" aria-label="Kind">${[['all', 'All'], ...KINDS].map(([v, t]) => `<button type="button" class="chip ${W.kind === v ? 'on' : ''}" aria-pressed="${W.kind === v}" data-wa="kind" data-v="${v}">${t} ${of(v)}</button>`).join('')}</div>
   ${act ? `<p class="wact">${act}</p>` : ''}
   <p class="muted" style="margin:14px 0 10px">${W.show === 'fix' ? 'Touch a word to open its page in the Quran. A word clears when it is correct in a revision test, or after 3 clean recitations of its page.' : 'These were marked before and are right now. If one is marked again, it goes back to the words to fix.'}</p>
   ${list.length ? `<div class="mwords">${list.slice(0, W.all ? 1e9 : LOT).map(m => item(m, seen)).join('')}</div>${list.length > LOT && !W.all ? `<p><button data-wa="all">Show all ${list.length}</button></p>` : ''}` : `<p>${W.show === 'fix' ? 'Nothing to fix here. Ma sha Allah!' : 'Nothing is cleared yet.'}</p>`}</div>`}
  ${tests.length ? `<div class="card" style="margin-top:16px"><h3>Revision tests</h3>${tests.slice(0, 10).map(t => { const ok = t.results.filter(x => x.ok).length, n = t.results.length; return `<div class="award"><div class="grow"><b>${ok} of ${n} correct</b><br><span class="muted">${esc(nice(t.tested_on))}${t.heard_role === 'principal' ? ', by the principal' : ''}${n > ok ? `, ${n - ok} still wrong` : ', none wrong'}</span></div>${canMark() && (isP() || t.heard_role !== 'principal') ? `<button class="sm dang" data-wa="del" data-v="${esc(t.id)}">Remove</button>` : ''}</div>`; }).join('')}</div>` : ''}`;
}
function item(m, seen){
  const t = W.text?.w[m.key], how = m.how === 'test' ? `✓ Correct in the test, ${nice(m.cleared)}` : m.how ? `✓ 3 clean recitations, ${nice(m.cleared)}` : m.test ? `Still wrong in the test, ${nice(m.test.date)}` : m.left < 3 ? `${m.left} clean recitation${m.left > 1 ? 's' : ''} left` : '';
  return `<button type="button" class="mword k-${esc(m.kind)}" data-word="${m.key}" data-page="${m.page}" data-sid="${esc(W.sid)}">${t ? `<span class="ar" lang="ar" dir="rtl">${esc(t)}</span>` : ''}<span><b>${esc(mz.ayahName(m.surah, m.ayah))}</b>, page ${mz.pageNo(m.page)}<br><span class="muted">${esc(mz.KIND[m.kind])} in ${esc(m.session)}, ${esc(nice(m.date))}${m.n > 1 ? `, marked ${m.n} times` : ''}</span>${m.note ? `<br>Note: ${esc(m.note)}` : ''}${how ? `<br><span class="muted">${esc(how)}</span>` : ''}${!m.how && seen.includes(m.key) ? '<br><span class="muted">✓ Practised today</span>' : ''}</span></button>`;
}

/* ---------- one ayah at a time: practice, or the teacher's test ---------- */
function begin(type){
  const done = practised(W.sid), by = {}; let list = chosen();
  for (const m of list) (by[m.surah + ':' + m.ayah] ||= { s: m.surah, a: m.ayah, p: m.page, ks: [] }).ks.push({ k: m.key, kind: m.kind, note: m.note || '' });
  let steps = Object.values(by); // in practice, ayahs not practised today come first
  if (type === 'practise') { const old = x => x.ks.every(w => done.includes(w.k)); steps = [...steps.filter(x => !old(x)), ...steps.filter(old)]; }
  W.run = { type, id: crypto.randomUUID(), at: new Date().toISOString(), date: today(), steps, i: 0, ans: {}, shown: [], good: 0 };
  if (type === 'test') keep(); render(); scrollTo(0, 0);
}
const keep = () => { if (W.run.type === 'test' && !mz.store.set(tKey(W.sid), W.run)) toast('This phone is out of storage. Finish the test soon so it is not lost.'); };
const stop = () => { au.pause(); };
function runView(){
  const r = W.run, x = r.steps[r.i], test = r.type === 'test', n = r.steps.length;
  if (!x) return doneView();
  const id = x.s + ':' + x.a, ws = ayah[id], mine = Object.fromEntries(x.ks.map(w => [w.k, w]));
  if (!ws) { const me = W; mz.ayahWords(x.s, x.a, x.p).then(v => { ayah[id] = v; }, e => { me.err = e.message; }).then(again); }
  // tajweed words stay visible: how to say them matters, not remembering them
  const hid = w => !test && w && w.kind !== 'tajweed' && !r.shown.includes(w.k);
  let part = ws || [], cut = [false, false];
  if (part.length > 60) { const at = part.map((w, i) => mine[w[0]] ? i : -1).filter(i => i >= 0), a = Math.max(0, at[0] - 18), b = Math.min(part.length, at.at(-1) + 14); cut = [a > 0, b < part.length]; part = part.slice(a, b); }
  const text = part.map(w => { const m = !w[2] && mine[w[0]]; return w[2] ? `<span class="qe">${esc(w[1])}</span>` : m ? (hid(m) ? `<button type="button" class="aw hid" data-wa="peek" data-v="${m.k}" aria-label="Hidden word. Touch to see it.">${esc(w[1])}</button>` : `<span class="aw m-${esc(m.kind)}">${esc(w[1])}</span>`) : esc(w[1]); }).join(' ');
  const word = k => esc((ws || []).filter(w => w[0] === k && !w[2]).map(w => w[1]).join(''));
  const anyHid = x.ks.some(hid), last = r.i === n - 1;
  return `<div class="bar sbar"><button data-wa="leave">← ${test ? 'Pause test' : 'Stop'}</button><b class="grow" style="text-align:end">${test ? 'Revision test' : 'Practice'}: ayah ${r.i + 1} of ${n}</b></div>
  <div class="track" style="margin-bottom:16px"><i style="width:${r.i / n * 100}%"></i></div>
  <div class="card wrun"><div class="bar" style="margin:0"><b class="grow">${esc(mz.ayahName(x.s, x.a))}, page ${mz.pageNo(x.p)}</b></div>
   <p class="muted" style="margin:4px 0 0">${test ? `Ask ${first(W.sid)} to recite this ayah from memory, then mark each coloured word.` : anyHid ? 'Recite this ayah aloud with the hidden words, then check.' : 'Say it aloud again with the coloured words, slowly and without stopping.'}</p>
   <p class="ayah" lang="ar" dir="rtl">${ws ? (cut[0] ? '… ' : '') + text + (cut[1] ? ' …' : '') : 'Loading…'}</p>
   ${x.ks.map(w => `<div class="award"><div class="grow">${!hid(w) && ws ? `<span class="aw m-${esc(w.kind)}" lang="ar" dir="rtl">${word(w.k)}</span> ` : ''}<span class="muted">${esc(mz.KIND[w.kind])}${w.note ? ': ' + esc(w.note) : ''}</span></div>${test ? `<div class="chips" role="group" aria-label="Is it right now?">${[[true, 'Correct now'], [false, 'Still wrong']].map(([v, t]) => `<button type="button" class="chip ${v ? 'ok' : 'no'} ${r.ans[w.k] === v ? 'on' : ''}" aria-pressed="${r.ans[w.k] === v}" data-wa="ans" data-k="${w.k}" data-v="${v}">${t}</button>`).join('')}</div>` : ''}</div>`).join('')}
   <div class="chips">${test ? '' : `<button class="sm" data-wa="hear">${au.paused ? 'Listen to this ayah' : 'Stop listening'}</button>`}<button class="sm" data-wa="page">Open its page</button></div>
   <div class="wgo">${test ? `<button data-wa="prev" ${r.i ? '' : 'disabled'}>Back</button><button class="pri" data-wa="next">${last ? 'Finish' : 'Next'}</button>` : anyHid ? '<button class="pri" data-wa="peekall">Show the hidden words</button>' : '<button data-wa="redo">Practise it again</button><button class="pri" data-wa="good">I said it right</button>'}</div></div>
  ${test && !last ? '<p class="note">Words you skip stay as they are. <button class="link" data-wa="end">Finish the test now</button></p>' : ''}`;
}
function doneView(){
  const r = W.run; if (r.type === 'practise') return `<div class="empty"><h3>Practice finished. Ma sha Allah!</h3><p>${plural(r.good, 'ayah')} said right today. Your teacher can now check these words in a revision test.</p><p><button class="pri" data-wa="close">Back to the words</button></p></div>`;
  const a = Object.values(r.ans), ok = a.filter(Boolean).length, all = r.steps.reduce((t, x) => t + x.ks.length, 0);
  return `<div class="card"><h3>Finish the revision test</h3><div class="minis" style="border:0;margin:0;padding:0"><div><b>${ok}</b><span>correct now</span></div><div><b>${a.length - ok}</b><span>still wrong</span></div><div><b>${all - a.length}</b><span>not heard</span></div></div>
   <p class="muted">Correct words are cleared. Wrong ones stay in the list to practise. The student and parents can see the result. It does not add to today's mistake count.</p>
   <div class="wgo"><button data-wa="back">Go back</button><button class="pri" data-wa="save" ${a.length ? '' : 'disabled'}>Save test</button></div></div>`;
}
const step = i => { stop(); W.run.i = i; W.run.shown = []; keep(); render(); scrollTo(0, 0); };
async function click(b){
  if (!W) return; const a = b.dataset.wa, v = b.dataset.v, r = W.run, x = r?.steps[r.i];
  if (a === 'retry') { W.err = ''; render(); }
  if (a === 'show' || a === 'kind') { W[a] = v; W.all = false; render(); }
  if (a === 'all') { W.all = true; render(); }
  if (a === 'send') { await mz.flush(); render(); }
  if (a === 'practise') begin('practise');
  if (a === 'test' && canMark()) { if (mz.store.get(tKey(W.sid)) && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to start a new test instead'; return; } begin('test'); }
  if (a === 'resume') { W.run = mz.store.get(tKey(W.sid)); render(); }
  if (a === 'drop' || a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again'; return; }
    if (a === 'drop') mz.store.set(tKey(W.sid), null); else try { await mz.removeTest(W.sid, v); } catch (e) { toast('Could not remove: ' + e.message); return; }
    render(); }
  if (!r) return;
  if (a === 'leave' || a === 'close') { stop(); W.run = null; render(); }
  if (a === 'peek') { r.shown.push(v); render(); }
  if (a === 'peekall') { r.shown = x.ks.map(w => w.k); render(); }
  if (a === 'page') { stop(); mz.openAt(W.sid, x.p, x.ks.map(w => w.k)); }
  if (a === 'hear') { if (!au.paused) { stop(); render(); return; } au.src = mz.audioUrl(x.s + ':' + x.a); au.play().catch(e => { if (e.name !== 'AbortError') { toast('The recitation could not be played. Check your internet.'); render(); } }); render(); }
  if (a === 'ans') { const val = v === 'true'; if (r.ans[b.dataset.k] === val) delete r.ans[b.dataset.k]; else r.ans[b.dataset.k] = val; keep(); render(); }
  if (a === 'redo') { r.steps.push(...r.steps.splice(r.i, 1)); step(r.i); }
  if (a === 'good') { r.good++; mz.store.set(pKey(W.sid), { d: today(), done: [...new Set([...practised(W.sid), ...x.ks.map(w => w.k)])] }); step(r.i + 1); }
  if (a === 'prev') step(r.i - 1); if (a === 'next') step(r.i + 1);
  if (a === 'end') { r.was = r.i; step(r.steps.length); } if (a === 'back') step(r.was ?? r.steps.length - 1);
  if (a === 'save') { b.disabled = true; b.textContent = 'Saving…'; const sid = W.sid, me = W;
    const kept = await mz.saveTest({ id: r.id, student_id: sid, tested_on: r.date, heard_at: new Date().toISOString(), results: Object.entries(r.ans).map(([k, ok]) => ({ k, ok })) });
    if (!kept) { toast('This phone is out of storage, so the test could not be saved.'); render(); return; }
    mz.store.set(tKey(sid), null); me.run = null; if (!mz.waiting()) toast('Revision test saved'); else if (!navigator.onLine) toast('No internet. Saved on this phone and sent when it returns.'); again(); }
}
au.addEventListener('ended', again);
addEventListener('hashchange', stop);
return { view, open, click, reset: () => { stop(); W = null; } };
};
