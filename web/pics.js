/* Pictures of a student's progress: rings, 16-line pages, the day calendar and badges.
   These only draw what they are given. What the numbers mean is worked out in app.js. */
window.makePics = ({ esc }) => {
const P = { // 24 by 24 line icons
  sabaq: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13',
  sabqi: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4M12 8v4.2l2.8 1.8',
  manzil: 'M5 5.5h14v4H5zM6.5 9.5h11v4h-11zM4.5 13.5h15v5h-15zM8 16h4',
  tarjama: 'M4 5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM18 9h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-3.5-3H12M6 8h6M6 10.5h3.5',
  cal: 'M19.5 4.5c-5 .5-9 3.5-11 8.5l2.5 2.5c5-2 8-6 8.5-11zM8.5 13L5 19l6-3.5M4 21h15',
  mic: 'M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4zM6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20M9 20h6', wave: 'M4 10v4M8 7v10M12 4.5v15M16 8v8M20 10.5v3',
  heart: 'M12 19.5s-7.5-4.6-7.5-10A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 1.9c0 5.4-7.5 10-7.5 10z', peak: 'M3 19.5L9.5 8l4 7 2.5-3.5 5 8zM9.5 8V3.5l4 1.5-4 1.5',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z',
  tick: 'M6 12.5l4 4 8-9', clock: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 8.5V12l2.5 1.5', bang: 'M12 6v7M12 17v.1', moon: 'M18 14.5A7 7 0 0 1 9.5 6a7 7 0 1 0 8.5 8.5z', cross: 'M7.5 7.5l9 9M16.5 7.5l-9 9',
  up: 'M5 17L17.5 6.5M9 6h9v9', level: 'M4 12h15M13.5 6.5L19 12l-5.5 5.5', hand: 'M12 19.5s-7-4.3-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.2c0 5-7 9.3-7 9.3z' };
const ic = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;

/* A ring in parts, one for each colour given. null is a part that was not done. */
function ring(parts, inside, w = 9){
  const n = parts.length || 1, r = 50 - w / 2, gap = n === 1 ? 0 : Math.min(.35, 1.1 / n), pt = a => `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`, st = Math.PI * 2 / n;
  const arc = (a, b) => `M${pt(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${pt(b)}`;
  const seg = n === 1 ? `<circle cx="50" cy="50" r="${r}" style="stroke:${parts[0] || 'var(--rest)'}"/>` : parts.map((c, i) => `<path d="${arc((i + gap / 2) * st, (i + 1 - gap / 2) * st)}" style="stroke:${c || 'var(--rest)'}"/>`).join('');
  return `<span class="ring"><svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-width="${w}">${seg}</svg>${inside}</span>`;
}
/* New lines as pages of the 16-line Quran. The first "goal" lines are the goal, more than that is gold. */
function pages(lines, goal, per = 16){
  const n = Math.max(1, Math.ceil(Math.max(lines, goal || 0) / per));
  return `<div class="pgs" aria-hidden="true">${Array.from({ length: n }, (_, p) => `<svg viewBox="0 0 34 46"><rect class="pp" x=".7" y=".7" width="32.6" height="44.6" rx="3.5"/>${Array.from({ length: per }, (_, l) => { const i = p * per + l; return `<rect class="${i < lines ? goal && i >= goal ? 'x' : 'd' : goal && i >= goal ? 'o' : ''}" x="5" y="${(4 + l * 2.420).toFixed(2)}" width="24" height="1.5" rx=".6"/>`; }).join('')}</svg>`).join('')}</div>`;
}
/* The pages of one para, side by side: read, being read, still to come */
const strip = (at, n) => `<div class="pstrip" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < at ? 'd' : i === at ? 'c' : ''}"></i>`).join('')}</div>`;
/* One real page of the Quran in small, with the marked words in the colours of the pens.
   lay: lines of [word key, start, width], from the right. hits: {word key: kind} */
const mini = (lay, hits) => `<svg class="qmini" viewBox="0 0 100 138" aria-hidden="true"><rect class="pp" x="1" y="1" width="98" height="136" rx="6"/>${lay.map((l, i) => l.map(([k, a, w]) => { const h = hits[k], y = 9 + i * (120 / Math.max(lay.length, 1)); return `<rect class="${h ? 'h-' + h : ''}" x="${(93 - (a + w) * 86).toFixed(1)}" y="${(h ? y - 1.6 : y).toFixed(1)}" width="${Math.max(h ? 7 : 1, w * 86 - 1).toFixed(1)}" height="${h ? 6.6 : 3.4}" rx="1.5"/>`; }).join('')).join('')}</svg>`;
/* the colours of a badge: light, middle, dark */
const TONE = { green: ['#137a5b', '#0b4a37', '#06291e'], blue: ['#1d6f93', '#10465f', '#082634'], plum: ['#84447f', '#4f2453', '#28102b'], red: ['#a84636', '#6d271d', '#38100b'], navy: ['#4359ab', '#263670', '#111a3b'], bronze: ['#94661f', '#5d3f10', '#332105'] };
/* A round badge with the rays of the logo */
function badge(big, small, icon, locked, tone = 'green'){
  const rays = Array.from({ length: 30 }, (_, i) => `<path d="M60 8l3.2 15h-6.4z" transform="rotate(${i * 12} 60 60)"/>`).join('');
  return `<svg class="bdg ${locked ? 'lk' : ''}" style="--t0:${TONE[tone][0]};--t1:${TONE[tone][1]}" viewBox="0 0 120 120" aria-hidden="true"><circle class="b0" cx="60" cy="60" r="58"/><g class="b1">${rays}</g><circle class="b2" cx="60" cy="60" r="35"/>${icon ? `<path class="bi" transform="translate(39 39) scale(1.75)" d="${P[icon]}"/>` : `<text class="bs" x="60" y="47">${esc(small)}</text><text class="bn" x="60" y="76">${esc(big)}</text>`}</svg>`;
}
/* fewer is better, so a falling line is good */
function line(vals){
  const v = vals.map((y, i) => [i, y]).filter(x => x[1] != null); if (v.length < 2) return '';
  const n = vals.length, mx = Math.max(1, ...v.map(x => x[1])), X = i => (i + .5) / n * 320, Y = y => 50 - y / mx * 34;
  return `<svg class="mline" viewBox="0 0 320 60" aria-hidden="true"><path d="M${v.map(([i, y]) => X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L')}"/>${v.map(([i, y]) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.5"/><text x="${X(i).toFixed(1)}" y="${(Y(y) - 9).toFixed(1)}">${y.toFixed(1).replace('.0', '')}</text>`).join('')}</svg>`;
}
return { path: k => P[k], tone: k => TONE[k] || TONE.green, ic, ring, pages, strip, mini, badge, line };
};
