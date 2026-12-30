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
  ...window.noticeScenes({ at, many, star, moon, rays, lamp, twinkle, tile, book, svg }),
};
const BELL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500q2 1.500 4 0"/></svg>';
/* the groups of the gallery */
const GROUPS = [['holiday', 'Holidays'], ['islamic', 'Islamic days'], ['academy', 'Academy'], ['praise', 'Achievements'], ['help', 'Support']];
/* g: group, name, ar: the line above the title, who it usually goes to, the questions, and words to start from.
   Holidays: on = the same day every year (month-day), moon = the day is known only when the moon is seen. */
const OFF = ['date', 'until', 'back'];
const DESIGN = {
  kashmir: { g: 'holiday', on: '02-05', name: 'Kashmir Day', title: 'Kashmir Day', message: 'The academy is closed today. Please remember the people of Kashmir in your duas.' },
  pakday: { g: 'holiday', on: '03-23', name: 'Pakistan Day', title: 'Pakistan Day', message: 'The academy is closed for Pakistan Day. May Allah keep our country in peace and safety.' },
  eidfitr: { g: 'holiday', moon: 1, name: 'Eid ul Fitr holidays', ar: 'عيد الفطر', title: 'Eid ul Fitr holidays', message: 'Enjoy these days with your family. Please keep a little sabqi and manzil every day, so nothing is forgotten.' },
  labour: { g: 'holiday', on: '05-01', name: 'Labour Day', title: 'Labour Day', message: 'The academy is closed today, with respect for everyone who earns a halal living with their own hands.' },
  eidadha: { g: 'holiday', moon: 1, name: 'Eid ul Adha holidays', ar: 'عيد الأضحى', title: 'Eid ul Adha holidays', message: 'May Allah accept your qurbani and your worship. Please keep a little sabqi and manzil every day.' },
  takbeer: { g: 'holiday', on: '05-28', name: 'Youm-e-Takbeer', title: 'Youm-e-Takbeer', message: 'The academy is closed for Youm-e-Takbeer. May Allah keep Pakistan strong and safe.' },
  ashura: { g: 'holiday', moon: 1, name: 'Muharram holidays', title: '9 and 10 Muharram', message: 'The academy is closed for Ashura. May Allah have mercy on the ummah and accept our fasts and duas.' },
  azadi: { g: 'holiday', on: '08-14', name: 'Independence Day', ar: 'جشنِ آزادی مبارک', title: 'Independence Day', message: 'We thank Allah for our homeland. May He make us people who serve it with honesty.' },
  milad: { g: 'holiday', moon: 1, name: '12 Rabi ul Awwal', ar: 'صلى الله عليه وسلم', title: '12 Rabi ul Awwal', message: 'The academy is closed today. Let us send much durood, and bring one more sunnah into our homes.' },
  iqbal: { g: 'holiday', on: '11-09', name: 'Iqbal Day', title: 'Iqbal Day', message: 'The academy is closed for Iqbal Day. May our children aim high and stay close to the Quran.' },
  quaid: { g: 'holiday', on: '12-25', name: 'Quaid-e-Azam Day', title: 'Quaid-e-Azam Day', message: 'The academy is closed today. May Allah have mercy on the founder of our country.' },
  summer: { g: 'holiday', name: 'Summer holidays', title: 'Summer holidays', message: 'Have a happy and safe break. Please read your sabqi and manzil every day, so the hifz stays fresh.' },
  winter: { g: 'holiday', name: 'Winter holidays', title: 'Winter holidays', message: 'Stay warm and keep the Quran with you. A little manzil every day is enough to stay fresh.' },
  weather: { g: 'holiday', name: 'Closed for weather', title: 'No classes because of the weather', message: 'Please stay safe at home. We will tell you if anything changes.' },
  closed: { g: 'holiday', name: 'Any other holiday', ask: [...OFF, 'tone'], title: 'The academy is closed', message: 'There will be no classes. Please keep up the revision at home.' },
  hijri: { g: 'islamic', name: 'Islamic new year', ar: 'سنة هجرية مباركة', title: 'A new Islamic year', message: 'May Allah make this year better than the last, with more Quran in every home.' },
  jummah: { g: 'islamic', name: 'Jummah', ar: 'جمعة مباركة', title: 'Jummah Mubarak', message: 'Remember Surah Al-Kahf, and send much durood today.' },
  qadr: { g: 'islamic', name: 'Laylat ul Qadr', ar: 'ليلة القدر', title: 'The last ten nights', message: 'Please remember your teachers and every student of the academy in your duas tonight.' },
  hajj: { g: 'islamic', name: 'Hajj or Umrah', ar: 'تقبل الله', to: 'all', ask: ['names'], title: 'Hajj Mubarak', message: 'May Allah accept your Hajj, forgive your sins and call you there again.' },
  dua: { g: 'islamic', name: 'Request for dua', title: 'Please make dua', message: 'Someone from our academy family is not well. Please ask Allah for a complete and quick recovery.' },
  condole: { g: 'islamic', name: 'Condolence', ask: ['names', 'date', 'time', 'place'], title: 'With deep sorrow', message: 'May Allah forgive the deceased, grant them Jannah and give the family patience.' },
  meeting: { g: 'academy', to: 'families', name: 'Parents meeting', ask: ['date', 'time', 'end', 'place'], title: 'Parents and teachers meeting', message: 'Please come and talk with the teacher about how your child is doing.' },
  exam: { g: 'academy', name: 'Test or exam', ask: ['date', 'time', 'items', 'place'], title: 'Hifz test', message: 'Please help your child revise. May Allah make it easy for every student.' },
  timing: { g: 'academy', name: 'New timings', ask: ['date', 'time', 'end'], title: 'New class timings', message: 'Please note the new timings and send your child on time.' },
  admission: { g: 'academy', name: 'Admissions open', ask: ['items', 'date', 'place'], title: 'Admissions are open', message: 'If you know a family who would like their child to learn the Quran, please tell them about us.' },
  ameen: { g: 'praise', ar: 'ما شاء الله', name: 'Ameen ceremony', ask: ['names', 'date', 'time', 'place'], title: 'The Quran is complete', message: 'Please join us for the dua and share the joy of the family.' },
  support: { g: 'help', name: 'Support a student', ar: '', to: 'families', ask: ['need', 'per', 'got'], title: 'Help a student keep learning', message: 'A student of our academy needs help with their fees. Any amount helps, and it stays between you and the academy.', help: 'I would like to help' },
  donate: { g: 'help', name: 'Donation for the academy', ar: '', to: 'families', ask: ['items', 'need', 'got'], title: 'Something our academy needs', message: 'If you would like to give one of these, please let us know. Every student who uses it will be part of your reward, in sha Allah.', help: 'I would like to give' },
  graduate: { g: 'praise', name: 'Graduation', ar: 'مبارك', to: 'all', ask: ['names', 'date'], title: 'Congratulations to our graduates', message: 'Years of sabaq, sabqi and manzil have brought them here. May Allah make the Quran a light for them and their parents.' },
  congrats: { g: 'praise', name: 'Congratulations', ar: 'ما شاء الله', to: 'all', ask: ['names'], title: 'A proud day for our academy', message: 'We are proud of this effort. May Allah put barakah in it.' },
  event: { g: 'academy', name: 'Invitation', ar: '', to: 'all', ask: ['date', 'time', 'place'], title: 'You are invited', message: 'We would be happy to see you there.' },
  eid: { g: 'islamic', name: 'Eid Mubarak', ar: 'عيد مبارك', to: 'all', ask: [], title: 'Eid Mubarak', message: 'May Allah accept your worship and fill your home with joy. Taqabbal Allahu minna wa minkum.' },
  ramadan: { g: 'islamic', name: 'Ramadan', ar: 'رمضان مبارك', to: 'all', ask: [], title: 'Ramadan Mubarak', message: 'May this month bring every home closer to the Quran.' },
  thanks: { g: 'help', name: 'Thank you', ar: 'جزاكم الله خيرا', to: 'families', ask: [], title: 'Thank you for your support', message: 'Your kindness has made a difference to our students.' },
  important: { g: 'academy', name: 'Important', ar: '', to: '', ask: ['date'], title: '', message: '' },
};
for (const x of Object.values(DESIGN)) { x.ar ??= ''; x.to ??= 'all'; x.ask ??= x.g === 'holiday' ? OFF : []; }
const ASK = {
  until: ['Last day off (if more than one)', 'date'], back: ['Classes start again', 'date'], end: ['Until (time)', 'time'], tone: ['Colour', 'select', [['', 'Blue'], ['maroon', 'Maroon'], ['green', 'Green'], ['grey', 'Grey']]],
  need: ['Amount needed', 'text', 'Rs 15,000', 24], got: ['Collected so far (optional)', 'text', 'Rs 5,000', 24], per: ['How often', 'select', [['', 'One time'], ['every month', 'Every month']]],
  items: ['What is needed (one on each line)', 'lines', '10 Quran stands\n2 white boards', 600], names: ['Names (one on each line)', 'lines', '', 1000], date: ['Date', 'date'], time: ['Time', 'time'], place: ['Place', 'text', 'Main hall', 80],
};
const amount = t => { const d = String(t || '').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, c => c.charCodeAt(0) & 15).replace(/,/g, '').match(/\d+(\.\d+)?/); return d ? +d[0] : 0; };
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40);
const when = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
const hour = t => { const [h, m] = t.split(':').map(Number); return new Date(2026, 0, 1, h, m).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }); };

/* which days are off, and when classes start again */
function closedDays(a, b, back){
  const say = (d, o) => d.toLocaleDateString('en-GB', o), long = { weekday: 'long', day: 'numeric', month: 'long' }, more = b && b > a;
  const days = !more ? say(a, long) : a.getMonth() === b.getMonth() ? `${a.getDate()} to ${say(b, { day: 'numeric', month: 'long' })}` : `${say(a, { day: 'numeric', month: 'long' })} to ${say(b, { day: 'numeric', month: 'long' })}`;
  return `<div class="nclose"><div><small>No classes</small><b>${days}</b></div>${back && back > (more ? b : a) ? `<div><small>Classes start again</small><b>${say(back, long)}</b></div>` : ''}</div>`;
}
/* one announcement. foot: what comes at the end, such as the button to help */
function card(r, foot = ''){
  const k = DESIGN[r.design] ? r.design : 'important', d = r.details || {}, X = DESIGN[k], need = amount(d.need), got = amount(d.got), part = need && got ? Math.min(1, got / need) : 0, day = ds => ds && /^\d{4}-\d\d-\d\d$/.test(ds) ? when(ds) : null, full = day(d.date), off = X.g === 'holiday';
  const clock = t => t && /^\d\d:\d\d/.test(t) ? hour(t) : '', facts = [clock(d.time) ? ['Time', clock(d.time) + (clock(d.end) ? ` to ${clock(d.end)}` : '')] : 0, d.place ? ['Place', d.place] : 0].filter(Boolean);
  const mid = [
    d.need && k === 'support' ? `<div class="nneed"><small>Needed ${esc(d.per || '')}</small><b dir="auto">${esc(d.need)}</b></div>` : '',
    d.items ? `<ul class="nitems">${lines(d.items).map(x => `<li dir="auto">${esc(x)}</li>`).join('')}</ul>` : '',
    d.need && k !== 'support' ? `<p class="nline">Total needed: <b>${esc(d.need)}</b></p>` : '',
    d.closed ? '<p class="ndone">The goal is reached. JazakAllah khair to everyone who helped.</p>' : part ? `<div class="nbar"><i style="width:${part * 100}%"></i></div><p class="nline">${esc(d.got)} collected so far</p>` : '',
    d.names ? `<div class="nnames">${lines(d.names).map(x => `<b dir="auto">${esc(x)}</b>`).join('')}</div>` : '',
    off && full ? closedDays(full, day(d.until), day(d.back)) : '',
    full && k !== 'event' && !off ? `<p class="nline">${esc(full.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>` : '',
    facts.length ? `<dl class="nfacts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd dir="auto">${esc(b)}</dd></div>`).join('')}</dl>` : '' ].join('');
  const side = k === 'event' ? `<div class="ndate">${full ? `<small>${esc(full.toLocaleDateString('en-GB', { weekday: 'long' }))}</small><b>${full.getDate()}</b><span>${esc(full.toLocaleDateString('en-GB', { month: 'long' }))}</span>` : `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${star(50, 50, 44, .77)}" fill="none" stroke="currentColor" stroke-width="3"/><path d="${star(50, 50, 26, .5)}" fill="currentColor"/></svg>`}</div>` : k === 'important' ? `<div class="nbell">${BELL}</div>` : ART[k](d), tone = k === 'closed' && /^[a-z]+$/.test(d.tone || '') ? ' tone-' + d.tone : '';
  return `<article class="nt nt-${k}${off ? ' nt-off' : ''}${tone}">${side}<div class="nbody">${X.ar ? `<p class="nar" lang="ar" dir="rtl">${X.ar}</p>` : ''}${r.title ? `<h3 dir="auto">${esc(r.title)}</h3>` : ''}${k === 'support' ? mid : ''}<p class="nmsg" dir="auto">${esc(r.message)}</p>${k === 'support' ? '' : mid}${foot}</div></article>`;
}
/* the design in small, to choose from */
const tileOf = k => `<span class="nt nt-${k} nmini" aria-hidden="true">${k === 'event' ? '<span class="ndate"><small>Friday</small><b>12</b><span>June</span></span>' : k === 'important' ? `<span class="nbell">${BELL}</span>` : ART[k]({})}${k === 'thanks' ? `<span class="nar" lang="ar" dir="rtl">${DESIGN[k].ar}</span>` : ''}</span>`;
return { card, tile: tileOf, designs: DESIGN, groups: GROUPS, asks: ASK, amount, lines, has: k => !!DESIGN[k] };
};
