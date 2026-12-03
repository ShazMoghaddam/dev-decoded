/**
 * KNOK Matrix digits: ten numerals drawn from SVG circles, rectangles and polygons.
 * From KNOK Matrix / Mono by Shaz Moghaddam (MIT): https://github.com/ShazMoghaddam/knok-matrix
 * Colours come from the --c1 to --c7 slots in decoded.css, so both themes work.
 * Holes use class="knockout" and take the colour of the surface they sit on (--knockout).
 */

const GLYPHS = [
  `<path d="M 250,140 C 360,140 410,210 410,350 C 410,490 360,560 250,560 C 140,560 90,490 90,350 C 90,210 140,140 250,140 Z" fill="var(--c4)"/> <path d="M 250,225 C 310,225 330,260 330,350 C 330,440 310,475 250,475 C 190,475 170,440 170,350 C 170,260 190,225 250,225 Z" class="knockout"/> <rect x="90" y="230" width="55" height="240" fill="var(--c1)"/>`,
  `<rect x="210" y="150" width="80" height="430" fill="var(--c1)"/> <rect x="150" y="150" width="160" height="60" fill="var(--c-red)"/> <polygon points="210,150 250,100 290,150 250,200" fill="var(--c2)"/>`,
  `<path d="M 420,250 A 110,110 0 0,0 120,280" fill="none" stroke="var(--c3)" stroke-width="80" stroke-linecap="square"/> <polygon points="390,260 100,580 190,580 430,300" fill="var(--c2)"/> <rect x="90" y="520" width="320" height="70" fill="var(--c6)"/>`,
  `<path d="M 150,160 L 390,160 L 260,350" fill="none" stroke="var(--c-red)" stroke-width="70" stroke-linejoin="miter" stroke-miterlimit="4"/> <path d="M 240,330 A 125,125 0 1,1 150,540" fill="none" stroke="var(--c4)" stroke-width="80"/> <rect x="230" y="315" width="120" height="60" fill="var(--c1)"/>`,
  `<polygon points="340,550 340,130 90,450" fill="none" stroke="var(--c2)" stroke-width="75" stroke-linecap="square" stroke-linejoin="miter"/> <rect x="50" y="400" width="400" height="75" fill="var(--c6)"/> <rect x="302" y="250" width="76" height="330" fill="var(--c1)"/>`,
  `<rect x="130" y="150" width="260" height="70" fill="var(--c-red)"/> <rect x="130" y="150" width="70" height="200" fill="var(--c7)"/> <path d="M 150,330 L 340,330 A 120,120 0 1,1 120,500" fill="none" stroke="var(--c2)" stroke-width="80" stroke-linecap="square"/>`,
  `<path d="M 370,180 A 140,140 0 0,0 120,450" fill="none" stroke="var(--c1)" stroke-width="80"/> <circle cx="270" cy="460" r="140" fill="var(--c3)"/> <circle cx="270" cy="460" r="60" class="knockout"/> <polygon points="320,130 140,400 200,450 380,180" fill="var(--c6)"/>`,
  `<rect x="100" y="140" width="300" height="75" fill="var(--c6)"/> <polygon points="360,140 410,140 220,580 170,580" fill="var(--c2)"/> <rect x="160" y="320" width="180" height="60" fill="var(--c4)"/>`,
  `<circle cx="250" cy="260" r="115" fill="var(--c3)"/> <circle cx="250" cy="260" r="45" class="knockout"/> <circle cx="250" cy="460" r="140" fill="var(--c6)"/> <circle cx="250" cy="460" r="60" class="knockout"/> <rect x="150" y="335" width="200" height="50" fill="var(--c-red)"/>`,
  `<circle cx="230" cy="250" r="135" fill="var(--c3)"/> <circle cx="230" cy="250" r="55" class="knockout"/> <polygon points="325,220 370,220 260,560 215,560" fill="var(--c2)"/> <rect x="160" y="115" width="230" height="60" fill="var(--c6)"/>`,
];

/** Returns the digits of `value` as inline SVG, hidden from screen readers. */
export function knokNumber(value) {
  return String(value).split('').map(ch => {
    const glyph = GLYPHS[Number(ch)];
    return glyph === undefined ? '' : `<svg viewBox="40 90 420 510" aria-hidden="true" focusable="false">${glyph}</svg>`;
  }).join('');
}
