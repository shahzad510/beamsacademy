/* The decorated announcements: what each design is called, what it asks the principal, and how it looks.
   Only drawing and words are here. Sending, reading and who can see them are in announcements.js.
   A design is saved by its key, so a key must not be renamed later.
   "support" never has a place for a student's name: families see only the amount. */
window.makeNotices = ({ esc, medal, emb }) => {
const at = (cx, cy, r, d) => { const a = (d - 90) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); };
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const star = (x, y, r, k = .48, n = 8) => 'M' + many(n * 2, i => (i ? 'L' : '') + at(x, y, i % 2 ? r * k : r, i * 180 / n)) + 'Z';
const moon = (x, y, r, f) => `<path d="M${x + r * .55} ${y - r * .84}A${r} ${r} 0 1 0 ${x + r * .55} ${y + r * .84}A${r * .84} ${r * .84} 0 1 1 ${x + r * .55} ${y - r * .84}Z" fill="${f}"/>`;
const rays = (x, y, a, b, n, f) => `<g fill="${f}">${many(n, i => { const d = i * 360 / n; return `<path d="M${at(x, y, a, d - 1.2)}L${at(x, y, b, d - 3)}L${at(x, y, b, d + 3)}L${at(x, y, a, d + 1.2)}Z"/>`; })}</g>`;
/* a hanging lantern with pierced sides; x is its middle, y the end of its chain */
const lamp = (x, y, s, m, g) => `<path d="M${x} 0V${y}" stroke="${m}" stroke-width="1.200"/><g transform="translate(${x} ${y}) scale(${s})"><circle cy="34" r="46" fill="${g}" opacity=".14"/><circle cy="34" r="30" fill="${g}" opacity=".16"/><circle cy="-2" r="4" fill="none" stroke="${m}" stroke-width="2"/><path d="M-11 13Q-9 4 0 1q9 3 11 12z" fill="${m}"/><path d="M-13 13h26v3.500h-26z" fill="${m}"/><path d="M-11 17l-6 15 6 17h22l6-17-6-15z" fill="${g}"/><g fill="none" stroke="${m}" stroke-width="1.800"><path d="M-11 17l-6 15 6 17h22l6-17-6-15z"/><path d="M-3.500 17l-3 15 3 17M3.500 17l3 15-3 17M-17 32h34"/></g><path d="M-13 49h26v3.500h-26zM-8 52.500h16l-3 6h-10z" fill="${m}"/><path d="M0 58.500v8" stroke="${m}" stroke-width="1.800"/><circle cy="69" r="2.600" fill="${m}"/></g>`;
const twinkle = (f, ...p) => `<g fill="${f}">${p.map(([x, y, r]) => `<path d="${star(x, y, r, .3, 4)}"/>`).join('')}</g>`;
/* an eight-fold star pattern, as on carved wood and tiles */
const tile = (id, c, w = 1) => `<pattern id="${id}" width="48" height="48" patternUnits="userSpaceOnUse"><g fill="none" stroke="${c}" stroke-width="${w}"><path d="${star(24, 24, 17, .77)}"/><path d="M24 7V0M24 41v7M7 24H0M41 24h7M12 12L0 0M36 12L48 0M12 36L0 48M36 36l12 12"/></g></pattern>`;
/* domes and minarets */
const SKY = 'M0 220V176h34v-46q0-3 3-4l5-17 5 17q3 1 3 4v46h38v-14q0-34 40-52 40 18 40 52v14h28v-62h-4v-6h4v-30l8-26 8 26v30h4v6h-4v62h30v-20q0-48 60-76 60 28 60 76v20h30v-62h-4v-6h4v-30l8-26 8 26v30h4v6h-4v62h28v-14q0-34 40-52 40 18 40 52v14h38v-46q0-3 3-4l5-17 5 17q3 1 3 4v46h32v44z';
const book = (x, y, s, page, edge) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 22L-30 46M62 22L30 46M-46 46L30 0M46 46L-30 0" stroke="${edge}" stroke-width="6" stroke-linecap="round"/><path d="M0 6C-18-8-42-10-66-6V20C-42 16-18 18 0 30 18 18 42 16 66 20V-6C42-10 18-8 0 6Z" fill="${page}" stroke="${edge}" stroke-width="2"/><path d="M0 6V30" stroke="${edge}" stroke-width="2"/><g stroke="${edge}" stroke-width="1.300" opacity=".55" fill="none"><path d="M-56 0q26-2 46 9M-56 6q26-2 46 9M-56 12q26-2 46 9M56 0q-26-2-46 9M56 6q-26-2-46 9M56 12q-26-2-46 9"/></g></g>`;
let uid = 0;
const svg = (h, f) => { const id = 'nt' + ++uid; return `<svg class="nart" viewBox="0 0 600 ${h}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${f(id)}</svg>`; };

const ART = {
  support: () => svg(220, id => `<defs><radialGradient id="${id}g" cx=".5" cy=".75" r=".7"><stop stop-color="#ffe6a6"/><stop offset=".45" stop-color="#e2a93f"/><stop offset="1" stop-color="#e2a93f" stop-opacity="0"/></radialGradient>${tile(id + 't', '#f3c766', 1)}<clipPath id="${id}c"><path d="M222 220V112Q222 62 300 22q78 40 78 90v108z"/></clipPath></defs><rect width="600" height="220" fill="url(#${id}t)" opacity=".13"/>
    <g clip-path="url(#${id}c)"><rect x="222" y="0" width="156" height="220" fill="#123a50"/>${rays(300, 172, 10, 190, 28, '#f3c76640')}<rect x="180" y="40" width="240" height="220" fill="url(#${id}g)"/></g><g fill="none" stroke="#f3c766"><path d="M222 220V112Q222 62 300 22q78 40 78 90v108" stroke-width="3"/><path d="M211 220V110Q211 54 300 8q89 46 89 102v110" stroke-width="1.200"/></g>${book(300, 158, .86, '#fffaf0', '#7a4d12')}`),
  donate: () => svg(170, id => `<defs>${tile(id + 't', '#a8641c', 1)}</defs><rect width="600" height="170" fill="url(#${id}t)" opacity=".12"/><path d="M0 146h600" stroke="#c99554" stroke-width="2"/>${book(300, 92, 1, '#fffdf7', '#7a4a17')}
    <g transform="translate(128 146)"><path d="M-46-16h92v16h-92z" fill="#23636a"/><path d="M-40-33h84v17h-84z" fill="#b0563c"/><path d="M-48-49h80v16h-80z" fill="#c99a3b"/><path d="M-36-66h70v17h-70z" fill="#3f5c94"/><g fill="#fff3d8"><path d="M-36-13h6v10h-6zM-30-30h6v11h-6zM-38-46h6v10h-6zM-26-63h6v11h-6z"/></g></g>
    <g transform="translate(470 146)"><path d="M-30 0Q-36-34 0-46 36-34 30 0z" fill="#e6bd6a"/><path d="M-24 0h48v-5h-48z" fill="#7a4a17"/><path d="M0-46v-20" stroke="#7a4a17" stroke-width="3"/><path d="${star(0, -76, 11)}" fill="#c98a2c"/><path d="M-20-10q-2-20 20-29M20-10q2-20-20-29M0-39v29" stroke="#7a4a17" stroke-width="1.600" fill="none"/></g>`),
  graduate: () => svg(190, id => `<defs><linearGradient id="${id}g" x1="0" x2="1"><stop stop-color="#b98524"/><stop offset=".5" stop-color="#f0cf7c"/><stop offset="1" stop-color="#b98524"/></linearGradient></defs>${rays(300, 96, 74, 240, 40, '#e9c87040')}<path d="M40 96h172M388 96h172" stroke="url(#${id}g)" stroke-width="2"/><g fill="url(#${id}g)"><path d="${star(40, 96, 8)}"/><path d="${star(560, 96, 8)}"/><path d="${star(126, 96, 12, .77)}"/><path d="${star(474, 96, 12, .77)}"/></g>`) + `<span class="nmed">${emb.emblem('crown', 4)}</span>`,
  congrats: d => svg(196, id => `<defs><radialGradient id="${id}g"><stop stop-color="#f3c766" stop-opacity=".55"/><stop offset="1" stop-color="#f3c766" stop-opacity="0"/></radialGradient></defs>${rays(300, 96, 60, 420, 36, '#f3c76626')}<circle cx="300" cy="96" r="170" fill="url(#${id}g)"/>${twinkle('#ffe9b0', [110, 50, 11], [160, 120, 7], [70, 118, 6], [492, 44, 9], [446, 118, 8], [540, 112, 11])}`) + `<span class="nmed">${medal(d?.medal || '')}</span>`,
  eid: () => svg(210, id => `<defs>${tile(id + 't', '#9db8ff', 1)}</defs><rect width="600" height="210" fill="url(#${id}t)" opacity=".09"/>${moon(300, 104, 62, '#f6d88f')}<path d="${star(326, 98, 17, .5)}" fill="#f6d88f"/>${lamp(82, 78, 1.15, '#e9be60', '#ffd98a')}${lamp(166, 34, .85, '#e9be60', '#ffd98a')}${lamp(434, 34, .85, '#e9be60', '#ffd98a')}${lamp(518, 78, 1.15, '#e9be60', '#ffd98a')}${twinkle('#fff3cf', [234, 36, 6], [372, 170, 7], [232, 168, 5], [378, 44, 5], [30, 40, 5], [572, 40, 5])}`),
  ramadan: () => svg(220, id => `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#241447"/><stop offset=".6" stop-color="#6b3170"/><stop offset="1" stop-color="#e08a6a"/></linearGradient></defs><rect width="600" height="220" fill="url(#${id}g)"/>${moon(452, 66, 34, '#ffe3a3')}${twinkle('#ffe9c4', [70, 40, 6], [140, 82, 4], [220, 34, 5], [330, 24, 4], [380, 92, 4], [540, 40, 5], [520, 120, 4])}${lamp(96, 56, .8, '#f0c668', '#ffd98a')}<path d="${SKY}" fill="#1a0f33"/><g fill="#ffcf7a"><path d="M292 176v-18q0-8 8-12 8 4 8 12v18zM262 176v-14q0-6 6-9 6 3 6 9v14zM326 176v-14q0-6 6-9 6 3 6 9v14zM122 176v-12q0-6 6-9 6 3 6 9v12zM466 176v-12q0-6 6-9 6 3 6 9v12z"/></g>`),
  thanks: () => svg(150, id => `<defs>${tile(id + 't', '#1f6b54', 1)}</defs><rect width="600" height="150" fill="url(#${id}t)" opacity=".12"/>`),
  event: () => '', important: () => '',
};
const BELL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500q2 1.500 4 0"/></svg>';
/* name, the line above the title, who it usually goes to, the questions, and words to start from */
const DESIGN = {
  support: { name: 'Support a student', ar: '', to: 'families', ask: ['need', 'per', 'got'], title: 'Help a student keep learning', message: 'A student of our academy needs help with their fees. Any amount helps, and it stays between you and the academy.', help: 'I would like to help' },
  donate: { name: 'Donation for the academy', ar: '', to: 'families', ask: ['items', 'need', 'got'], title: 'Something our academy needs', message: 'If you would like to give one of these, please let us know. Every student who uses it will be part of your reward, in sha Allah.', help: 'I would like to give' },
  graduate: { name: 'Graduation', ar: 'مبارك', to: 'all', ask: ['names', 'date'], title: 'Congratulations to our graduates', message: 'Years of sabaq, sabqi and manzil have brought them here. May Allah make the Quran a light for them and their parents.' },
  congrats: { name: 'Congratulations', ar: 'ما شاء الله', to: 'all', ask: ['names'], title: 'A proud day for our academy', message: 'We are proud of this effort. May Allah put barakah in it.' },
  event: { name: 'Invitation', ar: '', to: 'all', ask: ['date', 'time', 'place'], title: 'You are invited', message: 'We would be happy to see you there.' },
  eid: { name: 'Eid Mubarak', ar: 'عيد مبارك', to: 'all', ask: [], title: 'Eid Mubarak', message: 'May Allah accept your worship and fill your home with joy. Taqabbal Allahu minna wa minkum.' },
  ramadan: { name: 'Ramadan', ar: 'رمضان مبارك', to: 'all', ask: [], title: 'Ramadan Mubarak', message: 'May this month bring every home closer to the Quran.' },
  thanks: { name: 'Thank you', ar: 'جزاكم الله خيرا', to: 'families', ask: [], title: 'Thank you for your support', message: 'Your kindness has made a difference to our students.' },
  important: { name: 'Important', ar: '', to: '', ask: ['date'], title: '', message: '' },
};
const ASK = {
  need: ['Amount needed', 'text', 'Rs 15,000', 24], got: ['Collected so far (optional)', 'text', 'Rs 5,000', 24], per: ['How often', 'select', [['', 'One time'], ['every month', 'Every month']]],
  items: ['What is needed (one on each line)', 'lines', '10 Quran stands\n2 white boards', 600], names: ['Names (one on each line)', 'lines', '', 1000], date: ['Date', 'date'], time: ['Time', 'time'], place: ['Place', 'text', 'Main hall', 80],
};
const amount = t => { const d = String(t || '').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, c => c.charCodeAt(0) & 15).replace(/,/g, '').match(/\d+(\.\d+)?/); return d ? +d[0] : 0; };
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40);
const when = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
const hour = t => { const [h, m] = t.split(':').map(Number); return new Date(2026, 0, 1, h, m).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }); };

/* one announcement. foot: what comes at the end, such as the button to help */
function card(r, foot = ''){
  const k = DESIGN[r.design] ? r.design : 'important', d = r.details || {}, X = DESIGN[k], need = amount(d.need), got = amount(d.got), part = need && got ? Math.min(1, got / need) : 0, full = d.date && /^\d{4}-\d\d-\d\d$/.test(d.date) ? when(d.date) : null;
  const facts = [d.time && /^\d\d:\d\d/.test(d.time) ? ['Time', hour(d.time)] : 0, d.place ? ['Place', d.place] : 0].filter(Boolean);
  const mid = [
    d.need && k === 'support' ? `<div class="nneed"><small>Needed ${esc(d.per || '')}</small><b dir="auto">${esc(d.need)}</b></div>` : '',
    d.items ? `<ul class="nitems">${lines(d.items).map(x => `<li dir="auto">${esc(x)}</li>`).join('')}</ul>` : '',
    d.need && k !== 'support' ? `<p class="nline">Total needed: <b>${esc(d.need)}</b></p>` : '',
    d.closed ? '<p class="ndone">The goal is reached. JazakAllah khair to everyone who helped.</p>' : part ? `<div class="nbar"><i style="width:${part * 100}%"></i></div><p class="nline">${esc(d.got)} collected so far</p>` : '',
    d.names ? `<div class="nnames">${lines(d.names).map(x => `<b dir="auto">${esc(x)}</b>`).join('')}</div>` : '',
    full && k !== 'event' ? `<p class="nline">${esc(full.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>` : '',
    k === 'event' && facts.length ? `<dl class="nfacts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd dir="auto">${esc(b)}</dd></div>`).join('')}</dl>` : '' ].join('');
  const side = k === 'event' ? `<div class="ndate">${full ? `<small>${esc(full.toLocaleDateString('en-GB', { weekday: 'long' }))}</small><b>${full.getDate()}</b><span>${esc(full.toLocaleDateString('en-GB', { month: 'long' }))}</span>` : `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${star(50, 50, 44, .77)}" fill="none" stroke="currentColor" stroke-width="3"/><path d="${star(50, 50, 26, .5)}" fill="currentColor"/></svg>`}</div>` : k === 'important' ? `<div class="nbell">${BELL}</div>` : ART[k](d);
  return `<article class="nt nt-${k}">${side}<div class="nbody">${X.ar ? `<p class="nar" lang="ar" dir="rtl">${X.ar}</p>` : ''}${r.title ? `<h3 dir="auto">${esc(r.title)}</h3>` : ''}${k === 'support' ? mid : ''}<p class="nmsg" dir="auto">${esc(r.message)}</p>${k === 'support' ? '' : mid}${foot}</div></article>`;
}
/* the design in small, to choose from */
const tileOf = k => `<span class="nt nt-${k} nmini" aria-hidden="true">${k === 'event' ? '<span class="ndate"><small>Friday</small><b>12</b><span>June</span></span>' : k === 'important' ? `<span class="nbell">${BELL}</span>` : ART[k]({})}${k === 'thanks' ? `<span class="nar" lang="ar" dir="rtl">${DESIGN[k].ar}</span>` : ''}</span>`;
return { card, tile: tileOf, designs: DESIGN, asks: ASK, amount, lines, has: k => !!DESIGN[k] };
};
