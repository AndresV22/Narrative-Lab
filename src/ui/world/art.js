import { ic } from '../series/shared.js';
let seq = 0;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const sky = (night = false) => {
  const id = 'bay' + ++seq;
  let seed = 63;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sun = night ? '#fff2c5' : '#ffdc95',
    deep = night ? '#1b2039' : '#0a3035',
    water = night ? '#455675' : '#377d7b',
    mount = night ? '#39385d' : '#205358';
  const path = (d, c, o = 1) => `<path fill="${c}" opacity="${o}" d="${d}"/>`;
  const hills = (pts, c, a) =>
    path(
      pts.map(([x, y], i) => (i ? 'L' + x + ' ' + y : 'M' + x + ' ' + y)).join('') + 'V178H0Z',
      c,
      a
    );
  const spire = (x, y, h, w = 10) =>
    `<g transform="translate(${x} ${y})"><path fill="${deep}" d="M0 0h${w}v-${h}l-${w / 2} -${w * 1.1}l-${w / 2} ${w * 1.1}Z"/><path fill="${sun}" d="M1 0v-${h}l${w / 2 - 1} -${w * 1.1}L3 -${h}V0Z" opacity=".55"/><path stroke="${sun}" d="M${0.65 * w} -${h - 3}v3m0 4v2"/></g>`;
  const boat = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${deep}" d="M-26 -6Q0 0 26 -7L18 1H-15ZM-1 -4V-59H1V-4Z"/><path fill="${sun}" d="M-3 -53Q-2 -36 -24 -12L-3 -9ZM3 -44Q7 -22 23 -14L3 -10Z"/><path fill="#b86243" d="M0 -60L-15 -56L0 -53Z"/><path stroke="${sun}" d="M-28 4h56M-11 8H9" opacity=".4"/></g>`;
  return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" class="bay">
 <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${night ? '#222445' : '#154552'}"/><stop offset=".57" stop-color="${night ? '#70546c' : '#7fada1'}"/><stop offset="1" stop-color="${night ? '#f8ab81' : '#efbc76'}"/></linearGradient>
 <linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
 <linearGradient id="${id}a"><stop stop-color="${deep}"/><stop offset=".36" stop-color="${deep}" stop-opacity=".91"/><stop offset=".65" stop-color="${deep}" stop-opacity="0"/></linearGradient>
 </defs>
 <rect width="1200" height="180" fill="url(#${id})"/>
 ${many(88, () => `<circle cx="${r() * 1200}" cy="${r() * 103}" r="${0.25 + r() * 0.9}" fill="#feeed1" opacity=".6"/>`)}
 <circle cx="829" cy="105" r="55" fill="${sun}"/>
 <g stroke="${sun}" opacity=".45" fill="none"><circle cx="829" cy="105" r="62"/><circle cx="829" cy="105" r="66" stroke-dasharray="2 4"/>${many(60, (i) => `<path transform="rotate(${i * 6},829,105)" d="M829 34v-${i % 5 ? 4 : 11}"/>`)}</g>
 ${many(12, () => `<path d="M${r() * 700 + 460} ${45 + r() * 80}l${r() * 80 + 20} -1" stroke="${sun}" opacity=".4"/>`)}
 ${hills(
   [
     [0, 70],
     [490, 52],
     [530, 68],
     [563, 66],
     [665, 118],
     [770, 141],
     [832, 132],
     [860, 142],
     [930, 103],
     [973, 116],
     [1055, 98],
     [1139, 34],
     [1200, 72],
   ],
   mount,
   0.44
 )}
 ${hills(
   [
     [0, 35],
     [360, 90],
     [495, 70],
     [562, 102],
     [619, 119],
     [699, 156],
     [746, 162],
     [799, 174],
     [863, 163],
     [924, 133],
     [986, 120],
     [1023, 136],
     [1100, 104],
     [1148, 110],
     [1200, 73],
   ],
   mount,
   0.83
 )}
 <rect y="171" width="1200" height="89" fill="url(#${id}w)"/>
 ${many(320, (i) => {
   let y = 172 + r() * 87,
     x = 490 + 600 * r();
   return `<path d="M${x} ${y}h${2 + r() * 34}" stroke="${Math.abs(816 - x) < (y - 140) * 0.65 ? sun : i % 2 ? deep : '#b8e2d1'}" opacity="${0.12 + r() * 0.54}" stroke-width="${0.4 + r()}"/>`;
 })}
 ${path('M0 87L496 81L551 104L580 116L600 128L683 150L715 159L735 172L690 182L642 185L580 191L646 205L683 222L612 224L541 260H0Z', deep)}
 ${many(28, () => {
   const x = 530 + r() * 171;
   return spire(x, 137 + (x - 530) * 0.2, 10 + r() * 26, 6 + r() * 10);
 })}
 ${spire(618, 156, 57, 14)}${spire(641, 159, 43, 10)}
 ${boat(777, 194, 0.52)}${boat(873, 211, 0.95)}${boat(725, 183, 0.3)}
 <path d="M989 75L666 120L649 61Z" fill="#ffeaac" opacity=".25"/>
 <g transform="translate(990 70)"><path fill="${deep}" d="M-16 82L-10 16H10L17 82ZM-15 12H15V17H-15ZM-11 13V-5H11V13ZM-16 -5L0 -16L16 -5ZM-1 -22H1V-13H-1Z"/><path fill="${sun}" d="M-9 -3H1V10H-9ZM3 -3H8V10H3ZM-9 19H-4L-7 76L-15 79ZM0 30H3V37H0ZM0 49H3V55H0Z"/><path stroke="${deep}" fill="none" stroke-width="2" d="M-15 12V6H15V12M0 -21L13 -18L0 -16"/></g>
 ${spire(1013, 154, 17, 21)}
 ${path('M1200 80L1134 115L1089 133L1050 158L1006 143L975 145L956 156L951 168L928 175L957 180L1022 184L1066 202L1117 220L1058 235L999 260H1200Z', deep)}
 ${many(32, () => {
   let x = 1055 + r() * 145,
     h = 24 + r() * 76;
   return `<path fill="${deep}" transform="translate(${x} ${175 - (x - 1055) * 0.29}) scale(${h / 75})" d="M0 -75L-10 -41L-5 -43L-15 -19L-9 -21L-20 0H20L9 -21L15 -19L5 -43L10 -41Z"/>`;
 })}
 <g stroke="${deep}" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M730 69q8 -1 15 6q4 -9 13 -11M700 55q11 0 20 8q5 -11 16 -13M786 90q9 0 15 7q5 -9 13 -10"/></g>
 <rect width="1200" height="260" fill="url(#${id}a)"/></svg>`;
};
const colors = {
  organization: '#17505a',
  faction: '#803d2d',
  object: '#755531',
  rule: '#3a475c',
  culture: '#355847',
  religion: '#493f61',
  civilization: '#725532',
  government: '#70404d',
  custom: '#5f472f',
  economy: '#345960',
};
const marks = {
  organization: 'tower-observation',
  faction: 'sailboat',
  culture: 'wheat-awn',
  religion: 'moon',
  government: 'scale-balanced',
  object: 'compass-drafting',
  rule: 'shield-halved',
  civilization: 'landmark',
  economy: 'sack-dollar',
  custom: 'key',
  relationship: 'link',
  character: 'feather-pointed',
  place: 'anchor',
  currency: 'coins',
  unit: 'ruler',
};
function seal(k, cls = '') {
  return `<span aria-hidden="true" class="seal ${cls}" style="--c:${colors[k] || '#345453'}"><svg viewBox="0 0 100 100" class="rim"><g fill="none" stroke="currentColor" stroke-width=".8"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="33"/>${many(60, (i) => `<path transform="rotate(${6 * i},50,50)" d="M50 8V${i % 5 ? 10 : 14}"/>`)}</g><path fill="currentColor" d="M50 20L52 24L56 25L52 26L50 30L48 26L44 25L48 24ZM36 73Q50 68 64 73Q50 72 36 73M40 76Q50 73 60 76Z"/></svg>${ic(marks[k] || 'book-open')}</span>`;
}

export { seal, sky };

export function heron(one) {
  const birds = many(
    8,
    (i) =>
      `<path d="M${80 + i * 46} ${95 + Math.sin(i * 0.85) * 30}q9 -4 14 4 q6 -10 16 -10 -11 3 -16 15 -7 -8 -14 -9" fill="#234343" opacity=".78"/>`
  );
  return `<svg class="art" viewBox="0 0 820 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Una garza de penacho dorado entre los juncos de la isla"><defs><linearGradient id="mist" x2=".3" y2="1"><stop stop-color="#276365"/><stop offset=".8" stop-color="#edd699"/><stop offset="1" stop-color="#ffdfa5"/></linearGradient><linearGradient id="wing" x1=".2" x2=".5" y2="1"><stop stop-color="#fff9e4"/><stop offset="1" stop-color="#75a3a3"/></linearGradient></defs>
<rect width="820" height="330" fill="url(#mist)"/><circle cx="559" cy="133" r="105" fill="#ffe6a8"/><circle cx="559" cy="133" r="116" fill="none" stroke="#ffe6a8" stroke-dasharray="2 6"/>
${many(3, (j) => `<path d="M0 280 ${many(165, (i) => 'L' + i * 5 + ' ' + (157 + 26 * j + 19 * Math.cos(i * 0.123 + j) + 12 * Math.sin(i * 0.08) + 4 * Math.cos(i * 0.76)))} V290H0Z" fill="${['#618581', '#436963', '#234b4b'][j]}"/>`)}
${many(72, (i) => {
  const x = (i * 149) % 830,
    h = 12 + Math.cos(i * 17) * 9 + (x < 150 || x > 735 ? 60 : 18);
  return `<path d="M${x} 232 l-8 0 7 -22 -4 2 5 -11 -4 2 6 -${h} 6 ${h} -4 -2 5 11 -4 -2 7 22Z" fill="#214948"/>`;
})}
<path fill="#58938c" d="M0 231H820V330H0Z"/>${many(160, (i) => `<path stroke="${i % 4 ? '#a6c3a0' : '#fbe4a6'}" opacity=".64" d="M${(i * i * 39) % 823} ${235 + ((i * 31) % 96)}h${(i % 43) + 5}"/>`)}
${one ? '' : birds}
<g transform="translate(36 -4)">
<path fill="none" stroke="#262f2b" stroke-width="4" d="M397 216l10 47 -43 48M439 218l-5 83"/>
<path d="M235 226Q321 131 423 158Q496 191 504 158C511 123 434 89 492 58Q527 41 547 65L558 73 530 81C448 70 582 150 523 201Q486 244 406 231L354 213Z" fill="#f9f1d4"/>
<path d="M492 58Q455 83 493 115Q532 143 510 182Q500 211 435 218Q493 211 506 170C523 125 423 93 492 58" fill="#a2bfb0"/>
<path d="M233 227Q365 101 478 187Q449 243 301 217L246 236 279 214Z" fill="url(#wing)"/>
${many(13, (i) => `<path d="M${424 + i * 4} ${167 + i * 2}Q${360 + i * 5} ${159 + i * 6} ${253 + i * 12} ${216 + i * 1.45}Q${358 + i * 4} ${166 + i * 6} ${424 + i * 4} ${167 + i * 2}" fill="#507b7b" opacity=".76"/>`)}
<path d="M537 68L652 87 531 78Z" fill="#bc7028"/><path d="M537 72L652 87 532 76Z" fill="#393a31"/><path d="M536 67Q513 53 468 82L455 76Q500 52 536 67Z" fill="#253d40"/><path d="M530 60Q506 33 423 63Q491 43 504 61Q472 58 416 99Q478 65 501 66Z" fill="#db9c40"/><circle cx="519" cy="66" r="6" fill="#f4bb48"/><circle cx="520" cy="65" r="3" fill="#1c3032"/>
${one ? '<path d="M442 226L439 243" stroke="#bc7028" stroke-width="8"/>' : ''}</g>
${many(100, (i) => {
  const x = i % 2 ? (i * 17) % 285 : 824 - ((i * 149) % 166),
    h = 37 + ((i * 319) % 130);
  return `<g transform="translate(${x} 337) rotate(${((i * 33) % 48) - 24})" fill="${i % 3 ? '#183c3d' : '#255451'}"><path d="M0 0Q-8 -55 2 -${h}Q-1 -60 7 -42Q13 -83 37 -86Q13 -66 8 -12V1Z"/>${i % 4 ? '' : `<ellipse cy="-${h}" cx="2" rx="3" ry="13"/>`}</g>`;
})}
</svg>`;
}
export function glyph(s) {
  return `<svg class="script" viewBox="0 0 108 56" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="54" cy="28" r="27" stroke-width=".6" stroke-dasharray="2 3"/><path d="M2 28H106 M15 40L29 12 43 40 M29 12V45 M54 7L43 28 54 49 65 28Z M54 14V43 M79 10V44L96 33 M70 19L79 28 88 19" transform="${s ? 'translate(108) scale(-1 1)' : ''}"/></svg>`;
}
