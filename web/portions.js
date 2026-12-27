/* Alzua-lil-ilm: the exact portion of the Quran read in a lesson.
   A portion is { from: "surah:ayah", to: "surah:ayah" }. Pages and lines are
   worked out from the 16-line Quran's files, so the teacher only picks a surah
   and two ayah numbers (or two page numbers). */
window.makePortions = function ({ esc }) {
const SURAH = 'Al-Fatihah,Al-Baqarah,Aal-Imran,An-Nisa,Al-Maidah,Al-Anam,Al-Araf,Al-Anfal,At-Tawbah,Yunus,Hud,Yusuf,Ar-Rad,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Muminun,An-Nur,Al-Furqan,Ash-Shuara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqiah,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahanah,As-Saff,Al-Jumuah,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Maarij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Naziat,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-Ala,Al-Ghashiyah,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qariah,At-Takathur,Al-Asr,Al-Humazah,Al-Fil,Quraysh,Al-Maun,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas'.split(',');
let IX = null, META = null, busy = null;
const files = {};
async function load(){
  if (IX) return true;
  if (!busy) busy = Promise.all([fetch('quran/ayahs.json').then(r => r.json()), fetch('quran/meta.json').then(r => r.json())])
    .then(([a, m]) => { IX = a; META = m; return true; }).catch(() => { busy = null; return false; });
  return busy;
}
const ready = () => !!IX;
const key = k => { const [s, a] = String(k).split(':').map(Number); return s * 1000 + a; };
const valid = k => { if (!IX || !/^\d+:\d+$/.test(k || '')) return false; const [s, a] = k.split(':').map(Number); return s >= 1 && s <= 114 && a >= 1 && a <= IX.counts[s - 1]; };
const ok = p => p && valid(p.from) && valid(p.to) && key(p.from) <= key(p.to);
/* internal page of an ayah: the last page whose first ayah is not after it */
function pageOf(k){ const v = key(k); let lo = 0, hi = IX.pages.length - 1, best = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (key(IX.pages[m][0]) <= v) { best = m; lo = m + 1; } else hi = m - 1; } return IX.from + best; }
const printed = p => p + (META?.offset ?? 1);
const fromPrinted = n => n - (META?.offset ?? 1);
const lastPage = () => IX.from + IX.pages.length - 1 + (META?.offset ?? 1);
function byPages(n1, n2){ const a = fromPrinted(+n1), b = fromPrinted(+n2 || +n1); if (!IX || !(a >= IX.from) || b < a || b > IX.from + IX.pages.length - 1) return null; return { from: IX.pages[a - IX.from][0], to: IX.pages[b - IX.from][1] }; }
function after(k){ const [s, a] = k.split(':').map(Number); return a < IX.counts[s - 1] ? `${s}:${a + 1}` : s < 114 ? `${s + 1}:1` : null; }
const paraOf = p => { if (!META) return null; let i = 0; while (i + 1 < META.para.length && META.para[i + 1] <= p) i++; return i + 1; };
function pages(p){ const a = printed(pageOf(p.from)), b = printed(pageOf(p.to)); return a === b ? `page ${a}` : `pages ${a} to ${b}`; }
const ayat = (name, a, b) => +a === +b ? `${name}, ayah ${a}` : `${name}, ayat ${a} to ${b}`;
/* What teachers typed by hand, such as "Ar-Rad 5-9" or "Surah Yaseen 12". Names are matched by their letters. */
const flat = t => t.toLowerCase().replace(/^(surah|surat|sura)\s+/, '').replace(/[^a-z]/g, '');
const NAMES = {}; { const seen = {}; SURAH.forEach((n, i) => { NAMES[flat(n)] = i + 1; for (const k of [flat(n.replace(/^[A-Z][a-z]{1,2}-/, '')), flat(n).replace(/[aeiou]/g, '')]) seen[k] = seen[k] === undefined || seen[k] === i + 1 ? i + 1 : 0; }); for (const k in seen) if (seen[k] && !(k in NAMES)) NAMES[k] = seen[k]; }
const surahOf = n => NAMES[flat(n)] || NAMES[flat(n).replace(/[aeiou]/g, '')] || 0;
const SPLIT = /^\s*([A-Za-z][A-Za-z' -]*?)[\s,:]+(?:ayah|ayat|ayaat|verses?)?\s*(\d{1,3})(?:\s*(?:-|–|—|to)\s*(\d{1,3}))?\s*$/;
function typed(t){ const m = SPLIT.exec(t || ''), s = surahOf(m ? m[1] : t || ''); if (!s || !IX) return null; const p = { from: `${s}:${m ? m[2] : 1}`, to: `${s}:${m ? m[3] || m[2] : IX.counts[s - 1]}` }; return ok(p) ? p : null; }
function words(t){ if (!t) return ''; const m = SPLIT.exec(t); if (!m) return t; if (/^(ayah|ayat|ayaat|verses?)$/i.test(m[1])) return m[3] ? `Ayat ${m[2]} to ${m[3]}` : `Ayah ${m[2]}`; return surahOf(m[1]) ? ayat(m[1].trim(), m[2], m[3] || m[2]) : t; }
const paras = p => ok(p) && META ? [paraOf(pageOf(p.from)), paraOf(pageOf(p.to))] : null; // every para starts at the top of a page
function label(p, short){
  if (!IX || !ok(p)) return '';
  const [s1, a1] = p.from.split(':').map(Number), [s2, a2] = p.to.split(':').map(Number);
  const where = s1 === s2 ? ayat(SURAH[s1 - 1], a1, a2) : `${SURAH[s1 - 1]}, ayah ${a1} to ${SURAH[s2 - 1]}, ayah ${a2}`;
  return short ? where : `${where} · ${pages(p)}`;
}
/* Join portions read on several days into one, e.g. for a week. */
function span(list){ const v = list.filter(ok); if (!v.length) return null; return { from: v.reduce((m, p) => key(p.from) < key(m) ? p.from : m, v[0].from), to: v.reduce((m, p) => key(p.to) > key(m) ? p.to : m, v[0].to) }; }
/* Lines of the 16-line page that hold any word of the portion. */
async function lines(p){
  if (!ok(p) || !META) return null;
  const a = pageOf(p.from), b = pageOf(p.to), lo = key(p.from), hi = key(p.to); let n = 0;
  for (let x = a; x <= b; x++) {
    const i = META.files.findIndex(f => x >= f.from && x <= f.to); if (i < 0) return null;
    const url = `quran/para-${String(i + 1).padStart(2, '0')}.json?v=${META.files[i].sha.slice(0, 12)}`;
    try { files[url] = files[url] || await (await fetch(url)).json(); } catch (e) { return null; }
    const f = files[url];
    for (const l of f.pages[x - f.from] || []) if (l.t === 'a' && l.w.some(w => { const v = key(w[0]); return v >= lo && v <= hi; })) n++;
  }
  return n;
}
/* The picker, for a form. name: sabaq / sabqi / manzil / tarjama */
function picker(name, p, hint){
  const [s1, a1] = ok(p) ? p.from.split(':').map(Number) : [p?.from ? +p.from.split(':')[0] : '', ''];
  const [s2, a2] = ok(p) ? p.to.split(':').map(Number) : ['', ''];
  const opts = SURAH.map((n, i) => `<option value="${i + 1}" ${s1 === i + 1 ? 'selected' : ''}>${i + 1}. ${n}</option>`).join('');
  const opts2 = SURAH.map((n, i) => `<option value="${i + 1}" ${(s2 || s1) === i + 1 ? 'selected' : ''}>${i + 1}. ${n}</option>`).join('');
  return `<div class="portion full" data-portion="${name}">
   <div class="prow"><label>Surah<select data-pp="s1"><option value="">—</option>${opts}</select></label><label>From ayah<input data-pp="a1" type="number" min="1" inputmode="numeric" value="${a1 || (p && !ok(p) && p.from ? p.from.split(':')[1] : '')}"></label><label>To ayah<input data-pp="a2" type="number" min="1" inputmode="numeric" value="${a2 || ''}"></label></div>
   <details class="pmore" ${s2 && s2 !== s1 ? 'open' : ''}><summary>Ends in another surah, or type pages</summary>
    <div class="prow"><label>To surah<select data-pp="s2">${opts2}</select></label><label>Or pages from<input data-pp="p1" type="number" min="1" inputmode="numeric"></label><label>to page<input data-pp="p2" type="number" min="1" inputmode="numeric"></label></div></details>
   <p class="plabel muted">${ok(p) ? esc(label(p)) : hint ? esc(hint) : 'Pick the surah and ayat.'}</p></div>`;
}
/* Read a picker's value. Pages win when typed. */
function read(el){
  const g = k => el.querySelector(`[data-pp=${k}]`)?.value || '';
  if (g('p1')) return byPages(g('p1'), g('p2'));
  const s1 = +g('s1'), a1 = +g('a1'), a2 = +g('a2') || a1, s2 = el.querySelector('details[open]') ? +g('s2') || s1 : s1;
  if (!s1 || !a1) return null;
  const p = { from: `${s1}:${a1}`, to: `${s2}:${a2}` };
  return ok(p) ? p : { bad: true };
}
/* Live preview under each picker */
function wire(root){
  root.querySelectorAll('[data-portion]').forEach(el => {
    const show = () => { const p = read(el), out = el.querySelector('.plabel');
      out.textContent = !p ? 'Pick the surah and ayat.' : p.bad ? 'Those ayat are not right. Check the numbers.' : label(p);
      out.classList.toggle('err', !!p?.bad);
      el.querySelector('[data-pp=a1]').max = el.querySelector('[data-pp=a2]').max = IX ? IX.counts[(+el.querySelector('[data-pp=s1]').value || 1) - 1] : ''; };
    el.addEventListener('input', show); el.addEventListener('change', show); el.addEventListener('toggle', show, true);
  });
}
return { words, typed, paras, load, ready, ok, label, span, lines, picker, read, wire, after, pageOf, printed, paraOf, byPages, name: s => SURAH[s - 1] };
};
