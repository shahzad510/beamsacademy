/* Drawn avatars for students and teachers who have no photo: girls and women in hijab, boys and men in a
   prayer cap, a turban or an Arab headscarf. The faces are left plain on purpose, as is the custom in Islamic art.
   An avatar is saved as "av:" and its key, so a key here must not be renamed or removed later. */
window.makeAvatars = () => {
const SKIN = ['#f0c9a4', '#dba67c', '#b9805a'];
const N = n => `<ellipse cx="50" cy="45" rx="14.500" ry="17.500" fill="${n}"/>`;
const neck = n => `<path d="M43 56h14v14q-7 6-14 0z" fill="${n}"/><path d="M43 60q7 6 14 0v5q-7 6-14 0z" fill="#000" opacity=".12"/>`;
/* shoulders: a kurta with a stand-up collar and buttons, a thobe, or a waistcoat over a kurta */
const body = (c, d, vest) => `<path d="M12 100c0-19 13-27 28-30q10 8 20 0c15 3 28 11 28 30z" fill="${c}"/>${vest ? `<path d="M22 100c0-14 5-23 17-28l7 28zM78 100c0-14-5-23-17-28l-7 28z" fill="${vest}"/><path d="M39 72l7 28M61 72l-7 28" stroke="#fff" stroke-opacity=".35" stroke-width="1" fill="none"/>` : ''}<path d="M40 70q10 9 20 0l1 5q-11 8-22 0z" fill="${d}"/><path d="M50 78v22" stroke="${d}" stroke-width="1.600"/><g fill="${d}"><circle cx="50" cy="83" r="1.500"/><circle cx="50" cy="90" r="1.500"/><circle cx="50" cy="97" r="1.500"/></g>`;
const HAIR = '#2b211d';
const sides = `<path d="M34.500 47c-1-8 0-14 2-17h27c2 3 3 9 2 17-1.500-1-2-6-2.500-10h-26c-.5 4-1 9-2.500 10z" fill="${HAIR}"/>`;
const BEARD = c => `<path d="M35.500 44c0 5 1 6 3.500 7.500 4-2 7-2.500 11-2.500s7 .5 11 2.500c2.500-1.500 3.500-2.500 3.500-7.500 2 12-3 27-14.500 27S33.500 56 35.500 44z" fill="${c}"/><path d="M45 54.500q5-2 10 0-5 2.500-10 0z" fill="#000" opacity=".2"/>`;
/* headwear */
const cap = (c, d, t) => `<path d="M33.500 35c-1-13 6-19 16.500-19s17.500 6 16.500 19q-16.500-5.500-33 0z" fill="${c}"/><path d="M33.300 35c0-3 0-5 .4-7q16.300-6 32.600 0c.4 2 .4 4 .4 7q-16.700-5.500-33.400 0z" fill="${d}"/><path d="M36 31l3-2 3 1 3-2.200 3 1 2-1.300 2 1.300 3-1 3 2.200 3-1 3 2" stroke="${t}" stroke-width="1.300" fill="none" stroke-linejoin="round"/>`;
const turban = (c, d, tail) => `${tail ? `<path d="M64 34c9 4 11 16 8 34-4 1-7 1-9-1 3-12 2-23-3-30z" fill="${d}"/>` : ''}<path d="M31 36c-5-15 6-25 19-25s24 10 19 25q-19-9-38 0z" fill="${c}"/><g fill="none" stroke="${d}" stroke-width="1.700" stroke-linecap="round"><path d="M31.500 34c12-3 25-9 33-20"/><path d="M30 27c10-2 20-7 27-15"/><path d="M42 32.500c10-3 19-8 26-15"/><path d="M54 32c6-2 11-5 15.500-9"/></g>`;
const ghutra = (c, d, check) => `<path d="M50 13c-15 0-21 11-21 24 0 15-5 26-13 37 5 6 13 8 21 7 0-10-4-20-3-34 1-9 7-13 16-13s15 4 16 13c1 14-3 24-3 34 8 1 16-1 21-7-8-11-13-22-13-37 0-13-6-24-21-24z" fill="${c}"/>${check ? `<path d="M50 13c-15 0-21 11-21 24 0 15-5 26-13 37 5 6 13 8 21 7 0-10-4-20-3-34 1-9 7-13 16-13s15 4 16 13c1 14-3 24-3 34 8 1 16-1 21-7-8-11-13-22-13-37 0-13-6-24-21-24z" fill="url(#avk)"/>` : ''}<g fill="none" stroke="${d}" stroke-width="1.200" stroke-linecap="round" opacity=".7"><path d="M31 40c0 14-4 25-9 35M69 40c0 14 4 25 9 35"/></g><path d="M30.500 28q19.500-10 39 0" stroke="#17171b" stroke-width="3.200" fill="none"/><path d="M30 32q20-10 40 0" stroke="#17171b" stroke-width="3.200" fill="none"/>`;
/* a hijab: the scarf round the face, its folds, and one end over the shoulder. "band" is the cap under it */
const hijab = (c, d, l, n, x = {}) => `<path d="M10 100c1-16 9-24 19-28h42c10 4 18 12 19 28z" fill="${x.dress || d}"/><path d="M50 12c-17 0-24 13-23 30 .5 12-3 19-10 27 6 15 20 23 33 23s27-8 33-23c-7-8-10.500-15-10-27 1-17-6-30-23-30z" fill="${c}"/>
  ${x.niqab ? `<path d="M36 38q14-6 28 0v8q-14 4-28 0z" fill="${n}"/><path d="M33 47q17 5 34 0l5 28q-22 13-44 0z" fill="${l}"/><path d="M42 53l-3 25M50 54v28M58 53l3 25" stroke="${d}" stroke-width="1.100" opacity=".5" fill="none"/>`
  : `<ellipse cx="50" cy="45" rx="16" ry="19.500" fill="${d}"/>${N(n)}<path d="M36 41c0-11 6-15.500 14-15.500S64 30 64 41c-3-7-8-10-14-10s-11 3-14 10z" fill="${x.band || l}"/>`}
  <g fill="none" stroke="${d}" stroke-width="1.300" stroke-linecap="round" opacity=".75">${x.niqab ? '' : '<path d="M31 62c7 9 20 12 36 3"/><path d="M26 69c10 11 27 14 45 4"/><path d="M23 77c12 9 28 11 46 4"/>'}<path d="M32 26c5-7 11-9.500 18-9.500"/></g>
  ${x.drape ? `<path d="M67 60c6 6 9 18 7 31-5 3-11 4-15 3 4-11 4-22-2-30z" fill="${l}"/><path d="M66 68c2 7 2 15 0 23" stroke="${d}" stroke-width="1.100" fill="none" opacity=".6"/>` : ''}
  ${x.trim ? `<path d="M31 45c0-15 7-23 19-23s19 8 19 23" fill="none" stroke="${x.trim}" stroke-width="1.500" stroke-dasharray="1.500 2.600" stroke-linecap="round"/>` : ''}
  ${x.pin ? `<circle cx="64" cy="65" r="3.200" fill="${x.pin}"/><circle cx="63" cy="64" r="1" fill="#fff" opacity=".8"/>` : ''}`;
const man = (n, hat, b, beard, hair = true) => neck(n) + b + N(n) + (hair ? sides : '') + (beard ? BEARD(beard) : '') + hat;
/* key: who it is for, its name for screen readers, the two colours behind it, the drawing */
const SET = {
  g1: ['girl', 'Girl in a rose hijab', '#fbe6ec', '#f0bfcd', () => hijab('#c9617f', '#9f4260', '#e5a0b4', SKIN[0], { band: '#f7dfe6', drape: 1, pin: '#f3c766' })],
  g2: ['girl', 'Girl in a sky blue hijab', '#e3eefb', '#b5d0ee', () => hijab('#4a83bd', '#2f6094', '#9cc3e6', SKIN[1], { band: '#f3f8fd', trim: '#dcecfb' })],
  g3: ['girl', 'Girl in a white hijab', '#e0efe9', '#a9cfc0', () => hijab('#fbfaf6', '#cfd3d0', '#e7ebe8', SKIN[1], { band: '#2c7d64', dress: '#1f6b54', drape: 1 })],
  g4: ['girl', 'Girl in a lilac hijab', '#ece6f8', '#c6b6e6', () => hijab('#8b70c4', '#684e9f', '#bda9e3', SKIN[2], { band: '#f0eafa', pin: '#fff' })],
  g5: ['girl', 'Girl in a mustard hijab', '#fcefd2', '#efcd86', () => hijab('#d39a2f', '#a87416', '#efc776', SKIN[0], { band: '#7a3f2a', dress: '#7a3f2a', trim: '#fff1cf' })],
  g6: ['girl', 'Girl in a teal hijab', '#def0f1', '#a4d0d3', () => hijab('#2a868c', '#176267', '#79bcc0', SKIN[2], { band: '#e7f5f5', drape: 1, pin: '#f3c766' })],
  b1: ['boy', 'Boy in a white prayer cap', '#e0efe9', '#a9cfc0', () => man(SKIN[0], cap('#ffffff', '#eceee9', '#c9a14a'), body('#fbfbf8', '#cfd4cf'))],
  b2: ['boy', 'Boy in a green prayer cap and waistcoat', '#fcefd2', '#efcd86', () => man(SKIN[1], cap('#1f7257', '#155640', '#f3c766'), body('#f6f4ee', '#c6c3b8', '#1f7257'))],
  b3: ['boy', 'Boy in a white turban', '#e3eefb', '#b5d0ee', () => man(SKIN[1], turban('#fbfaf6', '#c9cfd6', 1), body('#46719e', '#2f5680'))],
  b4: ['boy', 'Boy in an Arab headscarf', '#f6e6da', '#e6bfa3', () => man(SKIN[0], ghutra('#ffffff', '#c3c8cf'), body('#fdfdfb', '#cdd0cd'), null, false)],
  b5: ['boy', 'Boy in a red checked headscarf', '#ece6f8', '#c6b6e6', () => man(SKIN[2], ghutra('#fdf6f3', '#b9574b', 1), body('#fdfdfb', '#cdd0cd'), null, false)],
  b6: ['boy', 'Boy in a golden turban', '#def0f1', '#a4d0d3', () => man(SKIN[2], turban('#e0ab45', '#b17d1e', 1), body('#5a3a2a', '#3e2618'))],
  w1: ['woman', 'Woman in a navy hijab', '#e3eefb', '#b5d0ee', () => hijab('#2d3f69', '#1b2949', '#5b71a5', SKIN[0], { band: '#dfe6f4', drape: 1, pin: '#e8ebf2' })],
  w2: ['woman', 'Woman in a sand hijab', '#f6ece0', '#dfc7a6', () => hijab('#b8946a', '#8d6c46', '#dabf9b', SKIN[1], { band: '#fbf4e9', dress: '#5f4a35', drape: 1 })],
  w3: ['woman', 'Woman in a niqab', '#ece6f8', '#c6b6e6', () => hijab('#2b2a33', '#16151b', '#3a3944', SKIN[1], { niqab: 1 })],
  m1: ['man', 'Man in a white prayer cap', '#e0efe9', '#a9cfc0', () => man(SKIN[1], cap('#ffffff', '#eceee9', '#c9a14a'), body('#fbfbf8', '#cfd4cf', '#3b4a5e'), HAIR)],
  m2: ['man', 'Man in a white turban', '#fcefd2', '#efcd86', () => man(SKIN[2], turban('#fbfaf6', '#c9cfd6', 1), body('#1f5a46', '#123f30'), HAIR)],
  m3: ['man', 'Man in an Arab headscarf', '#f6e6da', '#e6bfa3', () => man(SKIN[0], ghutra('#ffffff', '#c3c8cf'), body('#fdfdfb', '#cdd0cd'), HAIR, false)],
  m4: ['man', 'Man with a grey beard and a black turban', '#e8eaee', '#bfc5cf', () => man(SKIN[1], turban('#2b2d35', '#50545f', 0), body('#f4f3ee', '#c4c1b6'), '#b9babd')] };
let uid = 0;
function draw(k){
  const a = SET[k]; if (!a) return ''; const id = 'av' + ++uid;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="${a[2]}"/><stop offset="1" stop-color="${a[3]}"/></linearGradient><pattern id="${id}k" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h2.600v2.600H0z" fill="#c2453a"/></pattern></defs><rect width="100" height="100" fill="url(#${id})"/>${a[4]().replace('#avk', `#${id}k`)}</svg>`;
}
return { draw, label: k => SET[k]?.[1] || '', keys: (...who) => Object.keys(SET).filter(k => who.includes(SET[k][0])) };
};
