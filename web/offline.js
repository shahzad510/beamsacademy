/* Working without internet.
   - Everything the app reads is also kept on this device, locked with a key. While someone is signed in the key is
     kept by the browser; after signing out it can only be opened again with their password or PIN.
   - With no internet, reads are answered from that copy, with the things saved on this device already added.
   - Things saved with no internet wait in one list, the same one the Quran uses, and are sent in order later.
   - The pages of the app itself are kept by sw.js. */
window.makeOffline = ({ url, key }) => {
const NONE = 'There is no internet. Please do this when it is back.', DAYS = 30; // a device can be used this long without going online once
const enc = new TextEncoder(), dec = new TextDecoder(), base = new URL(url).origin, SKEY = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
const T = { down: navigator.onLine === false, wait: 15000, timer: 0, era: 0, why: {} };
let round = 0, sb = null, on = { change: () => {}, back: async () => {}, out: () => {} }, cur = null, pend = null;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const nul = v => v === undefined ? null : v;
const flat = v => v && typeof v === 'object' ? Array.isArray(v) ? '[' + v.map(flat) + ']' : '{' + Object.keys(v).sort().map(k => k + ':' + flat(v[k])) + '}' : JSON.stringify(nul(v));
const same = (a, b) => flat(a) === flat(b);

/* ---------- the store on this device ---------- */
let dbp; const idb = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('zia-offline', 1); r.onupgradeneeded = () => { r.result.createObjectStore('who'); r.result.createObjectStore('data'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (name, mode, f) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction(name, mode), q = f(t.objectStore(name)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
const get = (n, k) => tx(n, 'readonly', o => o.get(k)), put = (n, k, v) => tx(n, 'readwrite', o => o.put(v, k)), span = uid => IDBKeyRange.bound(uid + ':', uid + ':\uffff');
let line = Promise.resolve(); const turn = f => (line = line.then(f, f)); // one change of the store at a time

const rnd = n => crypto.getRandomValues(new Uint8Array(n)), AES = 'AES-GCM';
const seal = async (k, v) => { const iv = rnd(12); return { iv, b: await crypto.subtle.encrypt({ name: AES, iv }, k, enc.encode(JSON.stringify(v))) }; };
const unseal = async (k, x) => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: AES, iv: x.iv }, k, x.b)));
const keyOf = raw => crypto.subtle.importKey('raw', raw, AES, false, ['encrypt', 'decrypt']);
const fromPw = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']), { name: AES, length: 256 }, false, ['encrypt', 'decrypt']);
const lock = async (pw, raw) => { const salt = rnd(16), iv = rnd(12); return { salt, iv, b: await crypto.subtle.encrypt({ name: AES, iv }, await fromPw(pw, salt), raw) }; };
const openLock = async (pw, w) => new Uint8Array(await crypto.subtle.decrypt({ name: AES, iv: w.iv }, await fromPw(pw, w.salt), w.b)); // fails when the password is wrong
const mark = async n => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('alzua:' + String(n).trim().toLowerCase())))));

/* Opens the copy that belongs to an account, or starts one. */
function use(uid){
  if (cur?.uid === uid) return cur.ready;
  const c = cur = { uid, tabs: {}, meta: { err: {}, rpc: {}, at: 0 }, dirty: new Set() };
  return c.ready = turn(async () => {
    let w = await get('who', uid), p = pend; pend = null;
    if (!w?.open) {
      let raw = p?.raw || null; if (!raw && p && w?.wrap) raw = await openLock(p.pw, w.wrap).catch(() => null);
      if (!raw) { raw = rnd(32); await tx('data', 'readwrite', o => o.delete(span(uid))); w = { uid, names: w?.names || [], seen: Date.now() }; }
      c.raw = raw; w.open = await keyOf(raw); w.sess = null;
    } else if (p?.raw) c.raw = p.raw;
    if (p?.pw && !p.raw) { if (c.raw) w.wrap = await lock(p.pw, c.raw); else { c.rekey = p.pw; } }
    if (p?.name) w.names = [...new Set([...w.names, await mark(p.name)])];
    c.key = w.open; await put('who', uid, w);
    const ks = await tx('data', 'readonly', o => o.getAllKeys(span(uid))), vs = await tx('data', 'readonly', o => o.getAll(span(uid)));
    for (let i = 0; i < ks.length; i++) { const n = ks[i].slice(uid.length + 1), v = await unseal(c.key, vs[i]).catch(() => null); if (!v) continue;
      if (n === '*') c.meta = { err: {}, rpc: {}, at: 0, ...v }; else c.tabs[n] = new Map(v.map(r => [rowKey(n, r), r])); }
    if (c.rekey) { await rekey(c, c.rekey); c.rekey = null; }
  }).catch(e => { console.warn('No copy on this device:', e); });
}
/* A new password needs the key itself; if only the browser holds it, everything is locked again with a new one. */
async function rekey(c, pw){
  const w = await get('who', c.uid) || { uid: c.uid, names: [], seen: Date.now() };
  if (!c.raw) { c.raw = rnd(32); c.key = w.open = await keyOf(c.raw); for (const n of [...Object.keys(c.tabs), '*']) c.dirty.add(n); await write(c); }
  w.wrap = await lock(pw, c.raw); await put('who', c.uid, w);
}
async function write(c){ for (const n of [...c.dirty]) { c.dirty.delete(n); await put('data', c.uid + ':' + n, await seal(c.key, n === '*' ? c.meta : [...c.tabs[n].values()])); } }
let saver = 0;
function dirty(c, n){ c.dirty.add(n); clearTimeout(saver); saver = setTimeout(() => turn(() => c.key && c === cur ? write(c) : null).catch(() => {}), 700); }
document.addEventListener('visibilitychange', () => { const c = cur; if (document.hidden && c?.key && c.dirty.size) turn(() => write(c)).catch(() => {}); });

/* ---------- the copy of the tables ---------- */
const UNIQ = { lessons: ['student_id', 'lesson_date'], daily_notes: ['student_id', 'note_date'], holidays: ['holiday_date'], parent_students: ['parent_id', 'student_id'], fee_reminders: ['student_id', 'fee_month'] };
const rowKey = (t, r) => UNIQ[t] ? UNIQ[t].map(k => r[k]).join('|') : r.id != null ? String(r.id) : flat(r);
const cut = s => { const out = []; let d = 0, q = false, x = ''; for (const c of s) { if (c === '"') q = !q; if (!q && c === '(') d++; if (!q && c === ')') d--; if (c === ',' && !d && !q) { out.push(x); x = ''; } else x += c; } return x ? [...out, x] : out; };
const bare = v => v.replace(/^"(.*)"$/, '$1');
const cmp = (a, b) => typeof a === 'number' || (a !== '' && b !== '' && !isNaN(a) && !isNaN(b)) ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
/* one rule of a question to the database: "lesson_date", "gte.2026-01-01". Null when it is a kind the app does not use */
function rule(k, s){
  if (s.startsWith('not.')) { const f = rule(k, s.slice(4)); return f && (r => !f(r)); }
  const i = s.indexOf('.'), op = s.slice(0, i), v = s.slice(i + 1), on2 = f => r => r[k] != null && f(r[k]);
  if (op === 'is') return r => v === 'null' ? r[k] == null : String(r[k]) === v;
  if (op === 'eq') return on2(x => String(x) === bare(v)); if (op === 'neq') return on2(x => String(x) !== bare(v));
  if (op === 'in') { const s2 = new Set(cut(v.slice(1, -1)).map(bare)); return on2(x => s2.has(String(x))); }
  if (op === 'gt') return on2(x => cmp(x, v) > 0); if (op === 'gte') return on2(x => cmp(x, v) >= 0); if (op === 'lt') return on2(x => cmp(x, v) < 0); if (op === 'lte') return on2(x => cmp(x, v) <= 0);
  if (op === 'ilike' || op === 'like') { const re = new RegExp('^' + v.split(/[%*]/).map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^]*') + '$', op === 'ilike' ? 'i' : ''); return on2(x => re.test(x)); }
  return null;
}
const WORDS = new Set(['select', 'order', 'limit', 'offset', 'columns', 'on_conflict']);
function rules(ps){
  const fs = [];
  for (const [k, v] of ps) { if (WORDS.has(k)) continue;
    if (k === 'or') { const any = cut(v.slice(1, -1)).map(x => { const i = x.indexOf('.'); return rule(x.slice(0, i), x.slice(i + 1)); }); if (any.includes(null)) return null; fs.push(r => any.some(f => f(r))); }
    else { const f = rule(k, v); if (!f) return null; fs.push(f); } }
  return r => fs.every(f => f(r));
}
const cols = ps => cut((ps.get('select') || '*').replace(/\s/g, ''));
function learn(c, t, ps, got){
  const rows = Array.isArray(got) ? got : got ? [got] : [], cs = cols(ps), marks = cs.includes('word_marks(*)'); if (!cs.includes('*') || cs.some(x => x !== '*' && x !== 'word_marks(*)')) return;
  const tab = c.tabs[t] ||= new Map(), all = !ps.has('limit') && !ps.has('offset') && rows.length < 1000 && rules(ps), keys = new Set(rows.map(r => rowKey(t, r)));
  if (all) for (const [k, r] of tab) if (!keys.has(k) && all(r)) tab.delete(k); // removed on the server
  for (const r of rows) { const k = rowKey(t, r); tab.set(k, t === 'recitations' && !marks ? { ...r, word_marks: tab.get(k)?.word_marks || [] } : r); }
  delete c.meta.err[t]; dirty(c, t);
}
const say = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fail = () => say({ message: NONE, error: NONE, code: 'OFFLINE' }, 504);
/* the answer to a read, from the copy. Null when this was never read on this device */
function local(t, ps, one){
  if (cur?.meta.err[t]) return say(cur.meta.err[t].body, cur.meta.err[t].status);
  const tab = cur?.tabs[t], f = rules(ps); if (!tab || !f) return null;
  const every = added(t, tab), cs = cols(ps), named = cs.filter(x => x !== '*' && !x.includes('('));
  for (const k of named) if (every.length && !every.some(r => k in r)) return say({ code: '42703', message: `column ${t}.${k} does not exist` }, 400);
  let rows = every.filter(f); const by = (ps.get('order') || '').split(',').filter(Boolean).map(x => x.split('.'));
  if (by.length) rows.sort((a, b) => { for (const [k, dir] of by) { const s = dir === 'desc' ? -1 : 1, x = a[k], y = b[k]; if (x == null || y == null) { if (x == null && y == null) continue; return (x == null ? 1 : -1) * s; } const d = cmp(x, y) * s; if (d) return d; } return 0; });
  const from = +(ps.get('offset') || 0), n = ps.has('limit') ? +ps.get('limit') : 1000; rows = rows.slice(from, from + n);
  if (!cs.includes('*') || cs.length > 1) rows = rows.map(r => { const o = cs.includes('*') ? { ...r } : {}; for (const k of named) o[k] = nul(r[k]); if (cs.some(x => x.startsWith('word_marks('))) o.word_marks = r.word_marks || []; return o; });
  else if (t === 'recitations') rows = rows.map(({ word_marks, ...r }) => r);
  if (one) return rows.length === 1 ? say(rows[0]) : say({ code: 'PGRST116', message: 'No row found', details: `The result contains ${rows.length} rows` }, 406);
  return say(rows);
}

/* ---------- things saved on this device and not sent yet ---------- */
const qk = uid => 'zia-rq-' + uid, list = () => cur ? ls.get(qk(cur.uid)) || [] : [];
const role = () => cur?.tabs.profiles?.get(cur.uid)?.role;
/* Adds the waiting ones to the copy, the same way the database will do it (save_recitation in 0015). */
function added(t, tab){
  const q = list(), OV = ['lessons', 'recitations', 'mark_tests', 'daily_notes']; if (!q.length || !OV.includes(t)) return [...tab.values()];
  const L = new Map(cur.tabs.lessons), R = new Map(cur.tabs.recitations), X = new Map(cur.tabs.mark_tests), N = new Map(cur.tabs.daily_notes), boss = role() === 'principal', who = boss ? 'principal' : 'teacher';
  const day = (sid, d) => ({ status: 'present', ...(L.get(sid + '|' + d) || { id: `local-${sid}-${d}`, student_id: sid, lesson_date: d }) });
  const counts = (sid, d) => { const a = [...R.values()].filter(r => r.student_id === sid && r.lesson_date === d && r.session !== 'test'), b = a.filter(r => r.heard_role !== 'principal' || !a.some(o => o.session === r.session && o.heard_role !== 'principal')); return [b.reduce((s, r) => s + (r.mistakes || 0), 0), b.reduce((s, r) => s + (r.atkan || 0), 0)]; };
  for (const r of q) {
    const sid = r.student_id;
    if (r.results) { if (!X.has(r.id)) X.set(r.id, { heard_role: who, ...r }); continue; }
    if (r.t === 'note') { const k = sid + '|' + r.date; if (r.note) N.set(k, { ...(N.get(k) || { id: `local-${k}`, student_id: sid, note_date: r.date }), note: r.note }); else N.delete(k); continue; }
    if (r.t === 'lesson') { const l = day(sid, r.date), { portions, ...set } = r.set; Object.assign(l, set); if (portions) l.portions = merge(l.portions, portions); L.set(sid + '|' + r.date, l); continue; }
    if (!r.marks || R.has(r.id)) continue;
    const d = r.lesson_date, was = counts(sid, d), n = f => r.marks.filter(f).length;
    R.set(r.id, { id: r.id, student_id: sid, lesson_date: d, session: r.session, from_page: r.from_page, to_page: r.to_page, grade: nul(r.grade), heard_at: r.heard_at, heard_by: cur.uid, heard_role: who, mistakes: n(m => m.kind !== 'atkan'), atkan: n(m => m.kind === 'atkan'), word_marks: r.marks.map(m => ({ ...m, recitation_id: r.id, student_id: sid })) });
    if (r.session === 'test') continue;
    const now = counts(sid, d), l = day(sid, d), g = r.session + '_grade';
    l.status = 'present'; l.mistakes = Math.max(0, (l.mistakes || 0) + now[0] - was[0]); l.atkan = Math.max(0, (l.atkan || 0) + now[1] - was[1]);
    if (r.grade != null && !(boss && l[g] != null)) l[g] = r.grade;
    if (r.portion?.from && r.portion?.to && !l.portions?.[r.session]) l.portions = { ...l.portions, [r.session]: r.portion };
    L.set(sid + '|' + d, l);
  }
  return [...{ lessons: L, recitations: R, mark_tests: X, daily_notes: N }[t].values()];
}
const merge = (a, b) => { const o = { ...a, ...b }; for (const k in o) if (o[k] == null) delete o[k]; return o; };
const keep = items => !!cur && ls.set(qk(cur.uid), [...list(), ...items]);
/* A day of the register: only what was changed, and what was there before, so that nothing newer is written over. */
function lesson(row, base){
  const set = {}, was = {}; base = base || { status: 'present' };
  for (const k in row) { if (k === 'student_id' || k === 'lesson_date') continue;
    if (k === 'portions') { const a = row.portions || {}, b = base.portions || {}; for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[p], b[p])) { (set.portions ||= {})[p] = nul(a[p]); (was.portions ||= {})[p] = nul(b[p]); } }
    else if (!same(row[k], base[k])) { set[k] = nul(row[k]); was[k] = nul(base[k]); } }
  return { id: crypto.randomUUID(), t: 'lesson', student_id: row.student_id, date: row.lesson_date, set, was };
}
const note = (sid, date, text) => ({ id: crypto.randomUUID(), t: 'note', student_id: sid, date, note: text, was: added('daily_notes', cur?.tabs.daily_notes || new Map()).find(n => n.student_id === sid && n.note_date === date)?.note || '' });
/* Sends one of these. If someone else wrote in the same place meanwhile, theirs stays. */
async function send(r){
  const from = (t, d) => sb.from(t).select('*').eq('student_id', r.student_id).eq(d, r.date).setHeader('x-zia-live', '1').limit(1);
  if (r.t === 'note') {
    const { data, error } = await from('daily_notes', 'note_date'); if (error) return { error }; const have = data[0]?.note || '';
    const out = have === r.was || have === r.note || !have ? r.note : !r.note || have.includes(r.note) ? have : r.note.includes(have) ? r.note : (have + '\n' + r.note).slice(0, 2000);
    if (out === have) return {};
    return out ? sb.from('daily_notes').upsert({ student_id: r.student_id, note_date: r.date, note: out, updated_at: new Date().toISOString() }, { onConflict: 'student_id,note_date' }) : sb.from('daily_notes').delete().eq('student_id', r.student_id).eq('note_date', r.date);
  }
  const { data, error } = await from('lessons', 'lesson_date'); if (error) return { error }; const s = data[0], out = {}; let kept = 0;
  const may = (now, was, want) => { if (same(now, want)) return false; if (now == null || same(now, was)) return true; kept++; return false; };
  for (const k in r.set) { if (k !== 'portions') { if (may(nul(s?.[k]), r.was[k], r.set[k])) out[k] = r.set[k]; continue; }
    const p = {}; for (const x in r.set.portions) if (may(nul(s?.portions?.[x]), r.was.portions[x], r.set.portions[x])) p[x] = r.set.portions[x];
    if (Object.keys(p).length) out.portions = merge(s?.portions, p); }
  if (s && !Object.keys(out).length) return { kept };
  const res = await sb.from('lessons').upsert({ student_id: r.student_id, lesson_date: r.date, ...out }, { onConflict: 'student_id,lesson_date' });
  return { error: res.error, kept };
}

/* ---------- is there internet ---------- */
let gone, goneNow; const arm = () => { gone = new Promise(r => { goneNow = r; }); }; arm();
function plan(){ clearTimeout(T.timer); if (T.down) T.timer = setTimeout(() => probe().then(plan), T.wait); T.wait = Math.min(T.wait * 1.6, 120000); }
function went(){ if (!T.down) { T.down = true; T.wait = 15000; plan(); on.change(); } goneNow('gone'); }
let coming = false;
async function came(){
  if (!T.down || coming) return; coming = true;
  try { T.down = false; T.era++; clearTimeout(T.timer); arm(); on.change();
    if (ls.get('zia-stale') && ls.get(SKEY)) await fresh();
    if (!T.down) await on.back();
  } catch (e) { console.warn(e); } finally { coming = false; on.change(); }
}
async function probe(ms = 6000){
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url + '/auth/v1/health', { headers: { apikey: key }, cache: 'no-store', signal: c.signal }); if (r.status >= 500) throw 0; came(); return true; }
  catch (e) { went(); return false; } finally { clearTimeout(t); }
}
addEventListener('online', () => { T.wait = 15000; probe().then(plan); }); addEventListener('offline', went);
document.addEventListener('visibilitychange', () => { if (!document.hidden && T.down) probe().then(plan); });
if (T.down) plan();

/* ---------- every request of the app goes through here ---------- */
const uidOf = h => { try { const p = JSON.parse(atob((h.get('authorization') || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p.sub || ''; } catch (e) { return ''; } };
async function go(input, init, ms){
  const era = T.era, c = new AbortController(), t = ms && setTimeout(() => c.abort(), ms), theirs = init.signal; theirs?.addEventListener('abort', () => c.abort());
  try { const r = await fetch(input, { ...init, signal: c.signal }), b = [204, 205, 304].includes(r.status) ? null : await r.arrayBuffer(); if (T.down) came(); return new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers }); }
  catch (e) { if (!theirs?.aborted && era === T.era) went(); throw e; /* one from before the internet came back says nothing about now */ } finally { clearTimeout(t); }
}
/* With no internet the sign-in can't be renewed. It is kept as it is for two minutes at a time, so the app goes on, and is really renewed as soon as the internet is back. */
function stay(){
  const s = ls.get(SKEY); if (!s?.refresh_token) throw new TypeError('Failed to fetch'); ls.set('zia-stale', 1);
  return say({ access_token: s.access_token, refresh_token: s.refresh_token, token_type: 'bearer', expires_in: 120, expires_at: Math.floor(Date.now() / 1000) + 120, user: s.user });
}
let freshing = null; const fresh = () => freshing ||= sb.auth.refreshSession().finally(() => setTimeout(() => { freshing = null; }, 5000));
const READ = new Set(['my_fee_notices', 'my_fee_reminders', 'class_wall']), SAFE = new Set(['rpc/save_recitation', 'lessons', 'daily_notes', 'mark_tests']); // SAFE: sending twice does no harm
async function net(input, init = {}){
  const u = new URL(typeof input === 'string' ? input : input.url || String(input)), m = (init.method || 'GET').toUpperCase(), path = u.pathname;
  if (u.origin !== base) return fetch(input, init);
  if (path.startsWith('/auth/')) {
    if (u.searchParams.get('grant_type') !== 'refresh_token') return u.searchParams.get('grant_type') === 'password' && !T.down ? Promise.race([go(input, init, 15000), gone.then(() => { throw new TypeError('Failed to fetch'); })]) : go(input, init, 15000);
    const mine = round; if (!T.down) try { const r = await go(input, init, 10000); if (mine !== round) throw new TypeError('Failed to fetch'); if (r.status < 500) { if (r.ok) ls.set('zia-stale', null); return r; } } catch (e) { /* no internet */ }
    if (mine !== round) throw new TypeError('Failed to fetch'); // signed out meanwhile
    return stay();
  }
  if (!path.startsWith('/rest/v1/')) { if (T.down && !await probe(4000)) return fail(); try { return await go(input, init); } catch (e) { if (init.signal?.aborted) throw e; return fail(); } }
  const h = new Headers(init.headers), live = h.has('x-zia-live'), t = path.slice(9), rpc = t.startsWith('rpc/') && t.slice(4), read = rpc ? READ.has(rpc) : m === 'GET', uid = uidOf(h); h.delete('x-zia-live'); init = { ...init, headers: h };
  if (uid) use(uid); const c = cur;
  const mine = async () => { if (!uid) return null; await c.ready; if (rpc) { const x = c.meta.rpc[rpc + (init.body || '')]; return x ? say(x) : null; } return local(t, u.searchParams, (h.get('accept') || '').includes('pgrst.object')); };
  if (!read) {
    if (T.down && !await probe(4000)) return fail();
    try { return await again(await go(input, init, SAFE.has(t) ? 20000 : 0)); } catch (e) { if (init.signal?.aborted) throw e; return fail(); }
  }
  if (live) { try { return await again(await go(input, init, 20000)); } catch (e) { return fail(); } }
  if (T.down) return await mine() || fail();
  const real = go(input, init, 15000).then(again); real.catch(() => {});
  let r; try { r = await Promise.race([real, gone]); } catch (e) { if (init.signal?.aborted) throw e; r = null; }
  if (!r || r === 'gone' || r.status >= 500) return await mine() || (r?.status ? r : fail());
  if (uid) { const copy = r.clone(); c.ready.then(async () => { const b = await copy.json().catch(() => undefined); if (b === undefined) return; c.meta.at = Date.now(); dirty(c, '*'); seen(c);
    if (rpc) { if (r.ok) c.meta.rpc[rpc + (init.body || '')] = b; } else if (r.ok) learn(c, t, u.searchParams, b); else if (['42P01', 'PGRST205'].includes(b?.code)) c.meta.err[t] = { status: r.status, body: b }; }); }
  return r;
  async function again(x){ if (x.status !== 401 || !uid) return x; const { data, error } = await fresh(), tok = data?.session?.access_token; if (!tok) { if (error?.status >= 400 && error.status < 500) on.out(); return x; } const h2 = new Headers(init.headers); h2.set('authorization', 'Bearer ' + tok); return go(input, { ...init, headers: h2 }, 15000); }
}
function seen(c){ if (Date.now() - (c.seen || 0) < 6e5) return; c.seen = Date.now(); turn(async () => { const w = await get('who', c.uid); if (w) await put('who', c.uid, { ...w, seen: Date.now() }); }).catch(() => {}); }

/* ---------- signing in and out ---------- */
const expect = (name, pw) => { pend = pw ? { name, pw } : null; };
async function unlock(name, pw){
  const no = why => ({ ok: false, why }), h = await mark(name), all = await tx('who', 'readonly', o => o.getAll()).catch(() => []), w = all.find(x => x.names.includes(h) && x.wrap);
  if (!w) return no('There is no internet. To sign in without it, this account must have signed in on this device once before.');
  let raw; try { raw = await openLock(pw, w.wrap); } catch (e) { return no('wrong'); }
  if (Date.now() - w.seen > DAYS * 864e5) return no(`This device has not been online for ${DAYS} days. Please connect to the internet once to sign in.`);
  const k = await keyOf(raw), s = w.sess && await unseal(k, w.sess).catch(() => null); if (!s) return no('There is no internet. Please connect once to sign in to this account.');
  await turn(() => put('who', w.uid, { ...w, open: k, sess: null })); ls.set(SKEY, s); ls.set('zia-stale', 1); if (cur?.uid === w.uid) cur = null; pend = { raw }; return { ok: true };
}
/* Other names this person may type: their username, and their email. */
const known = names => turn(async () => { const c = cur, w = c && await get('who', c.uid); if (!w) return; const n = [...new Set([...w.names, ...await Promise.all(names.filter(Boolean).map(mark))])]; if (n.length > w.names.length) await put('who', c.uid, { ...w, names: n }); }).catch(() => {});
const password = pw => { const c = cur; return c ? c.ready.then(() => turn(() => rekey(c, pw))).catch(() => {}) : null; };
/* Signing out: the copy is locked. Without a password to lock it with (signed in with Google) it is removed. True: locked, and the sign-in with it. */
async function leave(){
  const c = cur; if (!c) return false; await c.ready;
  await Promise.race([sb.auth.getSession(), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); round++; // a renewal that is under way must not sign in again
  const ok = await turn(async () => { await write(c); const w = await get('who', c.uid), s = ls.get(SKEY); cur = null; if (!w?.wrap || !s) { await wipe(c.uid); return false; } await put('who', c.uid, { ...w, open: null, sess: await seal(c.key, s) }); return true; }).catch(() => false);
  cur = null; if (ok) for (const k of [SKEY, SKEY + '-user']) localStorage.removeItem(k); return ok;
}
const wipe = async uid => { await tx('data', 'readwrite', o => o.delete(span(uid))); await tx('who', 'readwrite', o => o.delete(uid)); };
const forget = () => { const c = cur; cur = null; return c ? turn(() => wipe(c.uid)).catch(() => {}) : null; };
const tooOld = async () => { if (!T.down || !cur) return false; const w = await get('who', cur.uid).catch(() => null); return !!w && Date.now() - w.seen > DAYS * 864e5; };
const others = () => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('zia-rq-')) n += (ls.get(k) || []).length; } return n; };
addEventListener('storage', e => { if (e.key === SKEY && !e.newValue && e.oldValue) location.reload(); }); // signed out in another tab

/* ---------- getting ready ahead of time ---------- */
/* The pages of the app are kept by the service worker. */
const pages = navigator.serviceWorker ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
const keepPages = async () => { const reg = await pages, w = reg?.active; if (!w) return false; return new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(e.data === true); setTimeout(() => ok(false), 90000); w.postMessage('keep', [ch.port2]); }); };
/* Everything needed to hear, mark and fill the register: the last months of these students, read a few at a time. */
async function prepare(sids, staff, files){
  const c = cur; if (!c || T.down) return false; await c.ready; const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), full = Date.now() - (c.meta.full || 0) > 72e6, quick = Date.now() - (c.meta.quick || 0) > 18e5;
  const chunk = n => Array.from({ length: Math.ceil(sids.length / n) }, (_, i) => sids.slice(i * n, i * n + n)); let ok = true;
  const ask = async (t, sel, ids, col, n) => { if (!ok || c !== cur || T.down) { ok = false; return; } let x = sb.from(t).select(sel).in('student_id', ids); if (col) x = x.gte(col, ago(n)); const { error } = await x; if (error && !['42P01', 'PGRST205'].includes(error.code)) ok = false; };
  if (full) {
    for (const ids of chunk(5)) { await ask('lessons', '*', ids, 'lesson_date', 120); await ask('recitations', '*,word_marks(*)', ids, 'lesson_date', 45); await ask('mark_tests', '*', ids, 'tested_on', 45); }
    for (const ids of chunk(20)) { await ask('awards', '*', ids); if (staff) await ask('daily_notes', '*', ids, 'note_date', 30); }
    if (ok) c.meta.full = Date.now();
  } else if (quick) { for (const ids of chunk(60)) { await ask('lessons', '*', ids, 'lesson_date', 4); await ask('recitations', '*,word_marks(*)', ids, 'lesson_date', 4); if (staff) await ask('daily_notes', '*', ids, 'note_date', 4); } }
  if (ok) { c.meta.quick = Date.now(); dirty(c, '*'); }
  const [a, b] = await Promise.all([keepPages(), files().then(() => true, () => false)]); navigator.storage?.persist?.().catch(() => {});
  const all = ok && a && b, first = all && !c.meta.ready; if (all && c === cur) { c.meta.ready = Date.now(); dirty(c, '*'); } return first;
}

return { fetch: net, start: (client, hooks) => { sb = client; on = { ...on, ...hooks }; if (!T.down) probe(5000); }, probe, prepare, expect, unlock, known, password, leave, forget, tooOld, others, lesson, note, send, keep, list, why: T.why, NONE,
  drop: id => cur && ls.set(qk(cur.uid), list().filter(r => r.id !== id)), swap: (id, f) => cur && ls.set(qk(cur.uid), list().map(r => r.id === id ? f(r) : r)),
  get down(){ return T.down; }, get at(){ return cur?.meta.at || 0; } };
};
