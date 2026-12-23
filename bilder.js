/* Kleine Bilder für die Oberfläche: Ausschnitte aus dem Atlas und Zeichen aus einzelnen Bildpunkten. */
window.KK_BILD = (() => {
const A = KK_ATLAS, esc = s => String(s);
const Z = {
  zu: ['#.....#', '##...##', '.##.##.', '..###..', '.##.##.', '##...##', '#.....#'],
  laut: ['...#....#.', '..##..#..#', '####...#.#', '####.#.#.#', '####.#.#.#', '####...#.#', '..##..#..#', '...#....#.'],
  stumm: ['...#......', '..##.#...#', '####..#.#.', '####...#..', '####...#..', '####..#.#.', '..##.#...#', '...#......'],
  frage: ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'],
  heim: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.##...##.', '.##...##.', '.##...##.'],
  leute: ['.##...##.', '.##...##.', '.........', '####.####', '####.####', '####.####'],
  plus: ['..##..', '..##..', '######', '######', '..##..', '..##..'], minus: ['......', '......', '######', '######', '......', '......'],
  weg: ['##..##', '.####.', '..##..', '.####.', '##..##'],
  haken: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  herz: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  kopie: ['######..', '#....#..', '#.######', '#.#....#', '#.#....#', '###....#', '..######'],
};
/** Zeichen als SVG aus Quadraten, k = Größe eines Bildpunkts in CSS-Pixeln oder CSS-Ausdruck */
const zeichen = (n, k = 'var(--s)', kl = '') => { const z = Z[n], w = z[0].length, h = z.length; let d = ''; z.forEach((r, y) => { for (let x = 0; x < w; x++) if (r[x] === '#') { let e = x; while (r[e + 1] === '#') e++; d += `M${x} ${y}h${e - x + 1}v1h${x - e - 1}z`; x = e; } }); return `<svg class="zeichen ${kl}" viewBox="0 0 ${w} ${h}" style="width:calc(${w}*${k});height:calc(${h}*${k})" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`; };
/** Figur aus dem Atlas, k = CSS-Größe eines Bildpunkts */
const fig = (n, k = 'var(--s)', kl = '') => { const q = A[n]; if (!q) return ''; const [x, y, w, h] = q; return `<i class="fig ${esc(kl)}" style="width:calc(${w}*${k});height:calc(${h}*${k});background-position:calc(${-x}*${k}) calc(${-y}*${k});background-size:calc(${A.B}*${k}) auto" aria-hidden="true"></i>`; };
/** Köpfe der Mitspieler: Ausschnitt von 20 Bildpunkten aus der Tierfigur, dazu die Farbe dahinter */
const KOPF = [['t4a_0', 2, 0, '#ffc928'], ['t3a_0', 1, 7, '#62a4ff'], ['t2a_0', 3, 12, '#6fd07f'], ['t5a_0', 7, 0, '#c08bff'], ['t1a_0', 4, 0, '#5fd0e6'], ['t0a_0', 5, 14, '#ffb36b'], ['lk1_0', 2, 0, '#5c7cf0'], ['zb_0', -1, 0, '#ff8a86']];
const kopf = (i, k = 'var(--s)') => { const [n, a, b, f] = KOPF[i % 8], [x, y] = A[n]; return `<i class="fig kopf" style="width:calc(20*${k});height:calc(20*${k});background-color:${f};background-position:calc(${-x - a}*${k}) calc(${-y - b}*${k});background-size:calc(${A.B}*${k}) auto" aria-hidden="true"></i>`; };
const spieler = i => fig(KOPF[i % 8][0], 'var(--s)', 'voll');
return { zeichen, fig, kopf, spieler, laut: an => zeichen(an ? 'laut' : 'stumm') };
})();
