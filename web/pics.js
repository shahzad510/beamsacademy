/* Pictures of a student's progress: rings, 16-line pages, the day calendar and badges.
   These only draw what they are given. What the numbers mean is worked out in app.js. */
window.makePics = ({ esc }) => {
const P = { // 24 by 24 line icons
  sabaq: 'M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13',
  sabqi: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4M12 8v4.200l2.800 1.800',
  manzil: 'M5 5.500h14v4H5zM6.500 9.500h11v4h-11zM4.500 13.500h15v5h-15zM8 16h4',
  tarjama: 'M4 5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9l-3.500 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM18 9h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-3.500-3H12M6 8h6M6 10.500h3.500',
  cal: 'M19.500 4.500c-5 .5-9 3.500-11 8.500l2.500 2.500c5-2 8-6 8.500-11zM8.500 13L5 19l6-3.500M4 21h15',
  star: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z',
  tick: 'M6 12.500l4 4 8-9', clock: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 8.500V12l2.500 1.500', bang: 'M12 6v7M12 17v.1', moon: 'M18 14.500A7 7 0 0 1 9.500 6a7 7 0 1 0 8.500 8.500z', cross: 'M7.500 7.500l9 9M16.500 7.500l-9 9',
  up: 'M5 17L17.500 6.500M9 6h9v9', level: 'M4 12h15M13.500 6.500L19 12l-5.500 5.500', hand: 'M12 19.500s-7-4.300-7-9.300A3.900 3.900 0 0 1 12 8a3.900 3.900 0 0 1 7 2.200c0 5-7 9.300-7 9.300z' };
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
  return `<div class="pgs" aria-hidden="true">${Array.from({ length: n }, (_, p) => `<svg viewBox="0 0 34 46"><rect class="pp" x=".7" y=".7" width="32.600" height="44.600" rx="3.500"/>${Array.from({ length: per }, (_, l) => { const i = p * per + l; return `<rect class="${i < lines ? goal && i >= goal ? 'x' : 'd' : goal && i >= goal ? 'o' : ''}" x="5" y="${(4 + l * 2.420).toFixed(2)}" width="24" height="1.500" rx=".6"/>`; }).join('')}</svg>`).join('')}</div>`;
}
/* The pages of one para, side by side: read, being read, still to come */
const strip = (at, n) => `<div class="pstrip" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < at ? 'd' : i === at ? 'c' : ''}"></i>`).join('')}</div>`;
/* One real page of the Quran in small, with the marked words in the colours of the pens.
   lay: lines of [word key, start, width], from the right. hits: {word key: kind} */
const mini = (lay, hits) => `<svg class="qmini" viewBox="0 0 100 138" aria-hidden="true"><rect class="pp" x="1" y="1" width="98" height="136" rx="6"/>${lay.map((l, i) => l.map(([k, a, w]) => { const h = hits[k], y = 9 + i * (120 / Math.max(lay.length, 1)); return `<rect class="${h ? 'h-' + h : ''}" x="${(93 - (a + w) * 86).toFixed(1)}" y="${(h ? y - 1.6 : y).toFixed(1)}" width="${Math.max(h ? 7 : 1, w * 86 - 1).toFixed(1)}" height="${h ? 6.6 : 3.4}" rx="1.500"/>`; }).join('')).join('')}</svg>`;
/* A round badge with the rays of the logo */
function badge(big, small, icon, locked){
  const rays = Array.from({ length: 30 }, (_, i) => `<path d="M60 8l3.200 15h-6.400z" transform="rotate(${i * 12} 60 60)"/>`).join('');
  return `<svg class="bdg ${locked ? 'lk' : ''}" viewBox="0 0 120 120" aria-hidden="true"><circle class="b0" cx="60" cy="60" r="58"/><g class="b1">${rays}</g><circle class="b2" cx="60" cy="60" r="35"/>${icon ? `<path class="bi" transform="translate(39 39) scale(1.75)" d="${P[icon]}"/>` : `<text class="bs" x="60" y="47">${esc(small)}</text><text class="bn" x="60" y="76">${esc(big)}</text>`}</svg>`;
}
/* fewer is better, so a falling line is good */
function line(vals){
  const v = vals.map((y, i) => [i, y]).filter(x => x[1] != null); if (v.length < 2) return '';
  const n = vals.length, mx = Math.max(1, ...v.map(x => x[1])), X = i => (i + .5) / n * 320, Y = y => 50 - y / mx * 34;
  return `<svg class="mline" viewBox="0 0 320 60" aria-hidden="true"><path d="M${v.map(([i, y]) => X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L')}"/>${v.map(([i, y]) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.500"/><text x="${X(i).toFixed(1)}" y="${(Y(y) - 9).toFixed(1)}">${y.toFixed(1).replace('.0', '')}</text>`).join('')}</svg>`;
}
return { ic, ring, pages, strip, mini, badge, line };
};
