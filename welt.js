/* Die Welt hinter dem Spiel: ein Stadion in Pixelgrafik, Bild für Bild gerechnet.
   Maße in Metern: x quer, y hoch, z Richtung Tor (0 = eigene Torlinie, 100 = gegnerisches Tor). 1 Punkt = 1 Meter. */
window.KK_WELT = (() => {
const F = 170, BX = 24, REIHE = 1.4, PLATZ = 2.8;      // Brennweite, halbe Platzbreite, Stufenhöhe, Sitzbreite
const A = KK_ATLAS, PTS = [0, 10, 15, 30, 60, 85, 100];
const { rng } = KK, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, weich = u => u * u * (3 - 2 * u);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const pack = c => (255 << 24 | clamp(c[2], 0, 255) << 16 | clamp(c[1], 0, 255) << 8 | clamp(c[0], 0, 255)) >>> 0;
const css = c => `rgb(${c.map(v => clamp(Math.round(v), 0, 255)).join(',')})`;
const TIER = ['#9aa0b5', '#3fc05c', '#ff4b52', '#3f8cff', '#ff9a2b', '#a964f5', '#ffc928'].map(rgb);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };

// ---------- Tageszeiten: Nachmittag, Abendsonne, Dämmerung, Nacht unter Flutlicht
const ZEIT = [
  { himmel: ['#2468d2', '#3f8be4', '#74b9f2', '#bfe6fb', '#e6f7ff'], wolke: ['#ffffff', '#d9ebf8', '#a6c9e8'], berg: ['#8fbfd6', '#5d9f7e', '#3c8450'], licht: [1, 1, 1], rasen: ['#59b84c', '#4aa843', '#3f9a3c'], rand: '#3c8f3f', dunst: '#a9dcc4', nacht: 0 },
  { himmel: ['#3558b4', '#7a7cc0', '#d99a8c', '#ffb868', '#ffe09a'], wolke: ['#fff0cc', '#f9bd8d', '#cf8384'], berg: ['#c79a92', '#8c8a55', '#5d7440'], licht: [1.05, .93, .78], rasen: ['#86b23e', '#76a339', '#699535'], rand: '#648a34', dunst: '#e8c27a', nacht: .15 },
  { himmel: ['#191650', '#3d2a78', '#8a3d86', '#e0607a', '#ffa467'], wolke: ['#ff9d8a', '#ab5183', '#5f357a'], berg: ['#6a3f7c', '#43315f', '#2b2a4b'], licht: [.84, .76, .94], rasen: ['#3f9a62', '#368c59', '#2e7e51'], rand: '#2c6f50', dunst: '#a8688c', nacht: .65 },
  { himmel: ['#070619', '#0d0c30', '#15164a', '#212465', '#33377f'], wolke: ['#3f4288', '#282b63', '#1a1c48'], berg: ['#20235a', '#171943', '#0f1131'], licht: [.74, .8, 1.02], rasen: ['#38b063', '#2e9f58', '#26904e'], rand: '#1f7a47', dunst: '#4a72a8', nacht: 1 },
].map(z => ({ ...z, himmel: z.himmel.map(rgb), wolke: z.wolke.map(rgb), berg: z.berg.map(rgb), rasen: z.rasen.map(rgb), rand: rgb(z.rand), dunst: rgb(z.dunst) }));
const zeitMix = t => { const i = clamp(Math.floor(t), 0, 2), f = clamp(t - i, 0, 1), a = ZEIT[i], b = ZEIT[i + 1], m = k => Array.isArray(a[k][0]) ? a[k].map((c, j) => mix(c, b[k][j], f)) : mix(a[k], b[k], f); return { himmel: m('himmel'), wolke: m('wolke'), berg: m('berg'), rasen: m('rasen'), rand: m('rand'), dunst: m('dunst'), licht: m('licht'), nacht: lerp(a.nacht, b.nacht, f) }; };

// ---------- Tribünen: Querschnitte aus Strecken [Abstand, Höhe, Abstand, Höhe, Stoff]
const HIMMEL = 0, BODEN = 1, RANG = 2, BANDE = 3, WAND = 4, DACH = 5, KANTE = 6, RUECK = 7, HECKE = 8, HOLZ = 9, LICHT = 10;
const rang = (s, y, n, tief = 1.9, hoch = REIHE) => [s, y, s + n * tief, y + n * hoch, RANG, n];
const oben = g => [g[2], g[3]];
function stand(s, y, n, o = {}) { // Brüstung, Sitzreihen, Rückwand, Dach
  const r = rang(s, y, n, o.tief, o.hoch), [e, h] = oben(r), g = [[s, 0, s, y, o.vorn || WAND], r];
  if (o.r2) { const v = e - (o.ueber ?? 3), hy = h + 1.2; g.push([v, hy - 1.4, v, hy + 2, LICHT]); const r2 = rang(v, hy + 2, o.r2, 1.8, 1.65); g.push(r2); const [e2, h2] = oben(r2); g.push([e2, h2, e2, h2 + 5, RUECK], [e2 - o.dach, h2 + 6, e2 + 1, h2 + 4.6, DACH], [e2 - o.dach, h2 + 6, e2 - o.dach, h2 + 9, KANTE]); return g; }
  if (o.dach) g.push([e, h, e, h + 5, o.rueck || RUECK], [e - o.dach, h + 5.4, e + .6, h + 4.6, DACH], [e - o.dach, h + 5.4, e - o.dach, h + 7, KANTE]); else g.push([e, h, e, h + (o.zu ?? 1.2), o.rueck || WAND]);
  return g;
}
const hecke = (s, h = 2.4, y = 0) => [[s, y, s, y + h, HECKE], [s, y + h, s + 2.4, y + h, HECKE]];
const BAN = [26.4, 0, 26.4, 1.7, BANDE], BANH = [3.6, 0, 3.6, 1.7, BANDE];
const STUFEN = [
  { ab: 0, l: hecke(29.5), r: hecke(29.5), e: hecke(8), eb: 200, fuell: 0 },
  { ab: 2500, l: [...hecke(35, 2.6, 2.8), rang(29, .2, 2, 2.6, 1.3)], r: stand(29.5, 1.5, 5, { dach: 8, rueck: HOLZ, vorn: HOLZ }), e: [[7.6, 0, 7.6, .8, HOLZ], rang(7.6, .8, 3), ...hecke(13.6, 2.4, 3.6)], eb: 21, fuell: .62 },
  { ab: 15000, l: [BAN, ...stand(29.5, 1.8, 9)], r: [BAN, ...stand(29.5, 1.8, 9, { dach: 11 })], e: [BANH, ...stand(8, 1.8, 9)], eb: 30, fuell: .68 },
  { ab: 40000, l: [BAN, ...stand(29.5, 1.8, 15, { dach: 17 })], r: [BAN, ...stand(29.5, 1.8, 15, { dach: 17 })], e: [BANH, ...stand(8, 1.8, 14, { dach: 15 })], eb: 90, fuell: .8 },
  { ab: 75000, l: [BAN, ...stand(29.5, 1.8, 12, { r2: 10, dach: 15 })], r: [BAN, ...stand(29.5, 1.8, 12, { r2: 10, dach: 15 })], e: [BANH, ...stand(8, 1.8, 12, { r2: 10, dach: 15 })], eb: 90, fuell: .9 },
  { ab: 120000, l: [BAN, ...stand(29.5, 1.8, 13, { r2: 14, dach: 21 })], r: [BAN, ...stand(29.5, 1.8, 13, { r2: 14, dach: 21 })], e: [BANH, ...stand(8, 1.8, 13, { r2: 14, dach: 21 })], eb: 110, fuell: 1 },
];
const stufeVon = zu => { let s = 0; STUFEN.forEach((x, i) => { if (zu >= x.ab) s = i; }); return s; };

// ---------- Zustand
let cv, ctx, off, octx, img, buf, W = 0, H = 0, S = 2, yh = 0, cy = 10, cz = -11, ZT = ZEIT[0], zeit = 0, stufe = 0, zu = 0, wachs = 1, laeuft = false;
let atlas, atlasZ, AD, TE, EA, EB, T, RA, PY, MI, L = [], prof, erregt = 0, erregtZiel = 0, ola = -1, uhr = 0, tickC = 0, ruck = 0, blitz = 0, blitzF = '#fff';
let figuren = [], teil = [], leuchtet = PTS.map(() => 0), choreo = null, netz = 0, netzX = 0, ball = null, zuschauer = [], bewegt = 0, wolken = [], ruhig = false, nachBild = null, tempo = 1, iris = null, dach = true;
const plan = new Map(); // laufende Bewegungen

// ---------- Leute auf den Rängen: vier Größen, je Person zwei ruhige und zwei jubelnde Bilder
const MUST = [
  [['.ee.', 'sssS'], ['.ff.', 'sssS'], ['aeea', 'afsa'], ['aefa', 'assa']],
  [['..eeee..', '..ffff..', '.sFwwFs.', 'ssssssS.'], ['........', '..eeee..', '..ffff..', '.sswwss.'], ['a.eeee.a', 'a.ffff.a', 's.FkkF.s', '.ssssss.'], ['..eeee..', 'a.ffff.a', 'asFkkFsa', '.ssssss.']],
  [['....ee....ee....', '....eeeeeeee....', '...ffffffffff...', '...ffkffffkff...', '...FffwwwwffF...', '....FFwkkwFF....', '..sssSSSSSSsss..', '.ssssssssssssss.'],
   ['................', '....ee....ee....', '....eeeeeeee....', '...ffffffffff...', '...ffkffffkff...', '...FffwwwwffF...', '....FFwkkwFF....', '..sssSSSSSSsss..'],
   ['.aa.ee....ee.aa.', '.aa.eeeeeeee.aa.', '.aaffffffffffaa.', '.ssffkffffkffss.', '.sssffwwwwffsss.', '..ssFFkkkkFFss..', '..ssSSSSSSSSss..', '...ssssssssss...'],
   ['....ee....ee....', '.aa.eeeeeeee.aa.', '.aaffffffffffaa.', '.aaffkffffkffaa.', '.ssfffwwwwfffss.', '.sssFFkkkkFFsss.', '..ssSSSSSSSSss..', '...ssssssssss...']],
];
const LEER = [['cccc', 'tttT'], ['cccccccc', '.tttttt.', '.tttttt.', '.TTTTTT.'], ['cccccccccccccccc', 'CCCCCCCCCCCCCCCC', '..tttttttttttt..', '..tttttttttttt..', '..tttttttttttt..', '..tttttttttttt..', '..TTTTTTTTTTTT..', '................']];
const GANG = [['hhhh', 'HHHH'], ['hhhhhhhh', 'cccccccc', 'cccccccc', 'HHHHHHHH'], ['hhhhhhhhhhhhhhhh', 'cccccccccccccccc', 'cccccccccccccccc', 'HHHHHHHHHHHHHHHH', 'hhhhhhhhhhhhhhhh', 'cccccccccccccccc', 'cccccccccccccccc', 'HHHHHHHHHHHHHHHH']];
const doppelt = m => { const h = m.length, w = m[0].length, at = (x, y) => m[clamp(y, 0, h - 1)][clamp(x, 0, w - 1)], o = Array.from({ length: h * 2 }, () => []); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1); o[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p; o[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p; o[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p; o[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p; } return o.map(r => r.join('')); };
MUST.push(MUST[2].map(doppelt)); LEER.push(doppelt(LEER[2])); GANG.push(doppelt(GANG[2]));
const FELLE = ['#d98b45', '#b97f4e', '#e9c795', '#8f6243', '#a7a3b4', '#e8dccb'], HEMD = [['#2f62e0', '#2f62e0', '#2754c8', '#3f74ea', '#1d3fa8', '#f2f5ff', '#ffc928'], ['#2f62e0', '#c9d4ee', '#5d6da8', '#3f74ea', '#8b93b8', '#ffc928', '#2f8f6a'], ['#e8443f', '#c9323a', '#f2f5ff', '#e8443f']], KAPPE = [['#f2f5ff', '#2f62e0', '#ffc928', '#1d3fa8'], ['#3f4c88', '#c9d4ee'], ['#f2f5ff', '#e8443f']];
const NP = 56, KARTEN = 8, CB = new Int32Array(4); const HELL = new Set(); let CT, WERE, WER, ZEL, ZELE, PHA, FARB = [], PAL, SHR = new Uint8Array(64);
function leuteBauen() {
  const r = rng(7), F0 = [], idx = c => { let i = F0.indexOf(c); if (i < 0) { F0.push(c); i = F0.length - 1; } return i; };
  const dk = c => '#' + rgb(c).map(v => Math.round(v * .72).toString(16).padStart(2, '0')).join('');
  idx('#1b1430'); let n = 0; const total = NP + 4 + KARTEN; for (let m = 0; m < 4; m++) { CB[m] = n; n += total * 4 * (8 << 2 * m); } CT = new Uint8Array(n);
  const leg = (p, map) => { for (let m = 0; m < 4; m++) for (let f = 0; f < 4; f++) { const M = map(m, f), b = CB[m] + (p * 4 + f) * (8 << 2 * m), w = 4 << m; M.z.forEach((z, y) => { for (let x = 0; x < w; x++) CT[b + y * w + x] = M.f[z[x]] ?? 0; }); } };
  for (let p = 0; p < NP; p++) { const w = p < 32 ? 0 : p < 46 ? 1 : 2, f = FELLE[r() * FELLE.length | 0], h = HEMD[w][r() * HEMD[w].length | 0], k = r() < .45 ? KAPPE[w][r() * KAPPE[w].length | 0] : f, spiegel = r() < .5; const map = { '.': 0, f: idx(f), F: idx(dk(f)), a: idx(f), e: idx(k), s: idx(h), S: idx(dk(h)), w: idx('#fff1dc'), k: 0 }; leg(p, (m, i) => { let z = MUST[m][i]; if (spiegel) z = z.map(q => [...q].reverse().join('')); return { z, f: map }; }); }
  const sitz = ['#3a6fe0', '#8fa0c0', '#c23b46', '#8b6a44']; sitz.forEach((c, i) => leg(NP + i, m => ({ z: i === 3 ? GANG[m] : LEER[m], f: { '.': 0, c: idx('#8d93a8'), C: idx('#6d738a'), t: idx(c), T: idx(dk(c)), h: idx('#c3c8d6'), H: idx('#5a607a') } })));
  ['#f2f5fe', '#2f62e1', '#ffc929', '#e8443e', '#ff9a2c', '#a964f4', '#3fc05d', '#1b1431'].forEach((c, i) => HELL.add(idx(c)) && HELL.add(idx(dk(c))) && leg(NP + 4 + i, m => { const w = 4 << m, h = 2 << m, z = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => m > 0 && (x === w - 1 || y === h - 1) ? 'T' : 't').join('')); return { z, f: { t: idx(c), T: idx(dk(c)) } }; }));
  FARB = F0; WER = new Uint8Array(4096); WERE = new Uint8Array(4096); PHA = new Uint8Array(4096); ZEL = new Uint16Array(4096); ZELE = new Uint16Array(4096); for (let i = 0; i < 4096; i++) { const c = i & 63, y = i >> 6, gast = y >= 32 && c >= 24 && c < 36; WER[i] = gast ? 46 + r() * 10 | 0 : r() < .72 ? r() * 32 | 0 : 32 + r() * 14 | 0; WERE[i] = r() < .9 ? r() * 32 | 0 : 32 + r() * 14 | 0; PHA[i] = r() * 256 | 0; }
}
const leerR = (() => { const r = rng(99); return Float32Array.from({ length: 4096 }, r); })();
function leuteTick() {
  const fu = STUFEN[stufe], naechst = STUFEN[stufe + 1], voll = naechst ? lerp(fu.fuell, 1, clamp((zu - fu.ab) / (naechst.ab - fu.ab), 0, 1)) : 1, sitz = NP + (stufe === 1 ? 1 : 0), er = erregt * 255;
  const t2 = tickC, spalten = 16;
  for (let i = 0; i < 4096; i++) { const c = i & 63, ph = PHA[i]; let v; if (stufe > 1 && c % spalten === 8) v = (NP + 3) * 4; else if (leerR[i] > voll) v = sitz * 4; else { let e = er; if (ola >= 0) { const d = Math.abs(((c - ola) % 64 + 96) % 64 - 32); if (d < 5) e = 255; } const an = ph < e; v = WER[i] * 4 + (an ? 2 + (t2 + ph & 1) : ((t2 >> 2) + ph & 7) === 0 ? 1 : 0); } ZEL[i] = v; ZELE[i] = v >= NP * 4 ? v : WERE[i] * 4 + (v & 3); }
  if (choreo) { const { b, h, z, f, x0, y0 } = choreo; for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const q = z[y][x]; if (q === undefined || q === ' ') continue; ZELE[((y0 + h - 1 - y) & 63) * 64 + ((x0 + x) & 63)] = (NP + 4 + (q === '#' ? f[0] : f[1])) * 4; } }
}

// ---------- Banden: kleine Werbung aus dem Fußballalltag
const WERB = [['BRATWURST BERND', '#ffc928', '#a3222c'], ['BLUTGRÄTSCHE VERSICHERUNG', '#f2f5ff', '#c7323a'], ['VIERERKETTE JUWELIER', '#1b1430', '#ffc928'], ['FLUGKOPF BALLONFAHRTEN', '#f2f5ff', '#2a7ade'], ['HACKENTOR TRESORE', '#f2f5ff', '#2aa35a'], ['NOTBREMSE FAHRSCHULE', '#e8443f', '#f2f5ff'], ['FALLRÜCKZIEHER MATRATZEN', '#f2f5ff', '#6b46c8'], ['TUNNEL TIEFBAU', '#1b1430', '#ff9a2b'], ['BANANENFLANKE OBST', '#1b1430', '#ffd84a'], ['GOALLION', '#ffc928', '#1d3fa8']];
let BAND, BANDL = 1, BPAL = [];
function bandenBauen() {
  const [c, x] = leinwand(2400, 12); x.font = '10px "Jersey 10"'; x.textBaseline = 'alphabetic'; let p = 0; const f = []; BPAL = [];
  for (const [t, vg, hg] of WERB) { const w = Math.ceil(x.measureText(t).width) + 22; x.fillStyle = '#000'; f.push([p, w, vg, hg]); x.fillText(t, p + 11, 9); p += w; }
  BANDL = p; const d = x.getImageData(0, 0, p, 12).data; BAND = new Uint8Array(p * 10); BPAL = f.flatMap(([, , v, h]) => [h, v]);
  f.forEach(([a, w], i) => { for (let y = 0; y < 10; y++) for (let q = a; q < a + w; q++) BAND[y * p + q] = i * 2 + (d[((y + 1) * p + q) * 4 + 3] > 120 ? 1 : 0); });
}

// ---------- Farben einer Tageszeit und Stufe
let RAS, ERDE, STOFF = {}, BANDP;
function farben() {
  const l = ZT.licht, tint = (h, k = 1) => pack((typeof h === 'string' ? rgb(h) : h).map((v, i) => v * l[i] * k));
  PAL = new Uint32Array(64 * 64); const gold = stufe === 5;
  for (let s = 0; s < 64; s++) { const k = ZT.nacht > .5 ? lerp(1.06, .62, s / 40) : lerp(1.02, .74, s / 40); FARB.forEach((c, i) => { PAL[s << 6 | i] = HELL.has(i) ? pack(rgb(c)) : tint(c, k); }); }
  RAS = []; for (let d = 0; d < 8; d++) { const q = d / 7 * .42; const r = ZT.rasen.map(c => mix(c, ZT.dunst, q)); RAS.push({ a: pack(r[0]), b: pack(r[1]), c: pack(r[2]), h: pack(mix(r[0], [255, 255, 190], .12)), d: pack(mix(r[2], [10, 30, 50], .12)), r: pack(mix(ZT.rand, ZT.dunst, q)), rh: pack(mix(mix(ZT.rand, ZT.dunst, q), [255, 255, 180], .14)), rd: pack(mix(mix(ZT.rand, ZT.dunst, q), [10, 25, 40], .14)), w: pack(mix([246, 250, 244], r[0], stufe === 0 ? .22 : .04 + q * .5)) }); }
  ERDE = [tint('#a87b4a'), tint('#8f6439'), tint('#c0965f')]; const T3 = (a, b, c) => [a, b, c].map(h => tint(h));
  STOFF = { [WAND]: T3(...(stufe >= 4 ? ['#273268', '#1f2857', '#3a4a92'] : ['#7c84a0', '#6a7190', '#9aa2bc'])), [DACH]: T3('#2a2b52', '#1f1f40', '#43467a'), [KANTE]: gold ? ['#ffd34a', '#d9951c', '#fff3b8'].map(h => pack(rgb(h))) : T3(...(stufe >= 4 ? ['#4a78f0', '#2c4bb4', '#cfe0ff'] : stufe === 1 ? ['#c23b46', '#8f2836', '#e8756c'] : ['#e9edf7', '#b9c0d6', '#ffffff'])), [RUECK]: T3('#23234a', '#1a1a39', '#2f3164'), [HECKE]: T3('#2f8a45', '#246f3b', '#46a552'), [HOLZ]: T3('#a8743f', '#8b5c33', '#c08d52'), [LICHT]: gold ? ['#ffc928', '#e09a1e', '#fff6c8'].map(h => pack(rgb(h))) : ['#3d6cf0', '#2a4cc0', '#f2f5ff'].map(h => pack(rgb(h))) };
  BANDP = BPAL.map(h => stufe >= 4 ? pack(rgb(h)) : tint(h, .96));
  [atlasZ] = leinwand(atlas.width, atlas.height); const x = atlasZ.getContext('2d'); x.drawImage(atlas, 0, 0); if (zeit > .3) { const st = mix([255, 255, 255], l.map(v => Math.min(1, v + .12) * 255), 1); x.globalCompositeOperation = 'multiply'; x.fillStyle = css(st); x.fillRect(0, 0, atlas.width, atlas.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(atlas, 0, 0); } AD = new Uint32Array(x.getImageData(0, 0, atlas.width, atlas.height).data.buffer);
}

// ---------- Himmel, Wolken, Hügel
let himmelC, bergC, wolkC = [];
function himmel() {
  const [c, x] = leinwand(W, H), im = x.createImageData(W, H), d = new Uint32Array(im.data.buffer), st = ZT.himmel, n = 23, oben = Math.max(0, yh - Math.min(yh, 260)), F2 = Array.from({ length: n + 1 }, (_, i) => { const u = i / n * (st.length - 1), k = Math.min(st.length - 2, Math.floor(u)); return pack(mix(st[k], st[k + 1], u - k)); });
  const r = rng(5), stern = ZT.nacht > .5 ? Array.from({ length: Math.round(W * yh / 420) }, () => [r() * W | 0, r() * yh * .82 | 0, r()]) : [];
  for (let y = 0; y < H; y++) { const u = clamp((y - oben) / (yh - oben), 0, 1) ** .9 * n; for (let q = 0; q < W; q++) { const v = u + BAYER[(y & 3) * 4 + (q & 3)] - .5; d[y * W + q] = F2[clamp(Math.round(v), 0, n)]; } }
  const hell = pack(mix([255, 255, 255], st[1], .1)), matt = pack(mix([255, 255, 255], st[1], .55)); for (const [a, b, s] of stern) { d[b * W + a] = s > .5 ? hell : matt; if (s > .93 && b > 0) d[(b - 1) * W + a] = d[(b + 1) * W + a] = d[b * W + a - 1] = d[b * W + a + 1] = matt; }
  x.putImageData(im, 0, 0); 
  const sx = Math.round(W * .8), scheibe = (mx, my, ra, f) => { x.fillStyle = f; for (let y = -ra; y <= ra; y++) { const w = Math.round(Math.sqrt(ra * ra + ra * .8 - y * y)); x.fillRect(mx - w, my + y, 2 * w + 1, 1); } };
  if (ZT.nacht > .5) { const my = Math.round(yh * .3); scheibe(sx, my, 9, css(mix([255, 246, 214], st[1], .1))); x.fillStyle = css(mix([232, 214, 180], st[1], .2)); for (const [a, b, w, h] of [[-4, -3, 3, 2], [2, 1, 4, 3], [-2, 4, 2, 2]]) x.fillRect(sx + a, my + b, w, h); }
  else { const my = Math.round(lerp(yh * .3, yh * .8, clamp(zeit, 0, 1.6) / 1.6)); for (const [k, a] of [[2.6, .16], [1.8, .26]]) { x.globalAlpha = a; scheibe(sx, my, Math.round(9 * k), css(mix([255, 250, 200], st[4], .3))); } x.globalAlpha = 1; scheibe(sx, my, 9, css(mix([255, 244, 170], [255, 180, 90], clamp(zeit, 0, 1)))); }
  himmelC = c;
  wolkC = [0, 1, 2, 3].map(i => { const q = rng(40 + i * 7), w = 46 + i * 15, h = 16 + i * 4, [cc, cx] = leinwand(w, h), ci = cx.createImageData(w, h), cd = new Uint32Array(ci.data.buffer), K = []; for (let k = 0; k < 7 + i; k++) { const u = (k + .5) / (7 + i), rr = (h * .28 + q() * h * .2) * (1 - Math.abs(u - .5) * .9); K.push([w * .12 + u * w * .76, h - rr * .75 - q() * h * .3 * (1 - Math.abs(u - .5) * 2), rr]); }
    const P3 = ZT.wolke.map(pack); for (let y = 0; y < h; y++) for (let z = 0; z < w; z++) { let b = -9, li = 0; for (const [a, e, rr] of K) { const X = (z - a) / rr, Y = (y - e) / rr, d2 = X * X + Y * Y; if (d2 < 1) { const Z = Math.sqrt(1 - d2) * rr; if (Z > b) { b = Z; li = -Y * .75 - X * .35 + Math.sqrt(1 - d2) * .5; } } } if (b > -9 && y < h - 1) cd[y * w + z] = P3[li + (BAYER[(y & 3) * 4 + (z & 3)] - .5) * .3 > .45 ? 0 : li > -.15 ? 1 : 2]; } cx.putImageData(ci, 0, 0); return cc; });
  const bw = Math.round(W * 1.5), [bc, bx] = leinwand(bw, 60); [[.55, 26, 15, 3.1], [.95, 16, 11, 1.7], [1.5, 7, 7, .6]].forEach(([fr, hh, am, ph], i) => { for (let q = 0; q < bw; q++) { const u = q - bw / 2; const h = hh + am * (Math.sin(u * .021 * fr + ph) * .6 + Math.sin(u * .049 * fr + ph * 2) * .3) + (i > 0 ? Math.abs(Math.sin(u * .5 + i)) * 1.6 + (Math.sin(u * 1.9) > .3 ? 1 : 0) : 0); bx.fillStyle = css(ZT.berg[i]); bx.fillRect(q, Math.round(60 - h), 1, 60); } }); bergC = bc;
}

// ---------- Nachschlagetafel: was sieht jeder Bildpunkt? Gilt für jede Kameraposition in Längsrichtung
const vorbereiten = (P, k) => P.map(([a, b, c, d, m, n]) => { const ab = b < 0 ? 0 : k; return { s: a, b: b * ab - cy, es: c - a, ey: (d - b) * ab, m, n: n || 0, hoch: n ? (d - b) / n : 0, ho: d - b, r0: 0 }; });
function tafel() { L = new Array(2 * H); const P = STUFEN[stufe], reihen = (g, r = 0) => { for (const x of g) if (x.m === RANG) { x.r0 = r; r += x.n + 2; } return g; }; prof = { l: reihen(vorbereiten(P.l, wachs)), r: reihen(vorbereiten(P.r, wachs), 32), e: reihen(vorbereiten(P.e, wachs)), eb: P.eb }; }
const texZ = { [BANDE]: 10, [WAND]: 8, [DACH]: 24, [KANTE]: 8, [RUECK]: 8, [HECKE]: 8, [HOLZ]: 16, [LICHT]: 10 };
function treffer(g, ax, dy, tm) { const nen = ax * g.ey - dy * g.es; if (nen === 0) return 0; const t = (g.s * g.ey - g.b * g.es) / nen; if (!(t > .5 && t < tm)) return 0; const k = Math.abs(g.es) > Math.abs(g.ey) ? (ax * t - g.s) / g.es : (dy * t - g.b) / g.ey; if (k < 0 || k > 1) return 0; tK = k; return t; }
let tK = 0;
function detail(g, k, t, o, ax) { // Reihe, Zeile in der Person, Größe
  if (g.m === RANG) { const rp = g.hoch * F / t, m = rp < 2.9 ? 0 : rp < 5.8 ? 1 : rp < 11.5 ? 2 : 3, v = Math.min(k * g.n, g.n - .001), r = Math.floor(v); RA[o] = (r + g.r0) * 64; if (ax) T[o] = (g.s + (r + .5) * g.es / g.n) / ax; PY[o] = Math.floor((1 - (v - r)) * (2 << m) * .9999) << (2 + m); MI[o] = m; }
  else { const h = texZ[g.m]; RA[o] = Math.min(h - 1, Math.floor((1 - k) * h)); PY[o] = 0; MI[o] = 0; }
}
function zeile(rr) {
  const dy = -(rr - H + .5) / F, o = rr * W, tg = dy < 0 ? -cy / dy : 1e9, l = []; let pm = -1, st = 0; const mi = W >> 1;
  for (let x = 0; x < W; x++) { const dx = (x + .5 - W / 2) / F, ax = Math.abs(dx); let t = tg, s = null, k = 0; for (const g of dx < 0 ? prof.l : prof.r) { const tt = treffer(g, ax, dy, t); if (tt) { t = tt; s = g; k = tK; } } const m = s ? s.m : dy < 0 ? BODEN : HIMMEL; T[o + x] = t; if (s) detail(s, k, t, o + x, ax); if (m !== pm || x === mi) { if (pm >= 0) l.push(st, x, pm); pm = m; st = x; } }
  l.push(st, W, pm); return L[rr] = l;
}

// ---------- Bild
const RAUSCH = (() => { const r = rng(3), a = new Uint8Array(16384); for (let i = 0; i < 330; i++) { const p = r() * 16384 | 0, w = 1 + (r() * 2 | 0), v = r() < .6 ? 1 : 2; for (let k = 0; k < w; k++) a[p & ~127 | p + k & 127] = v; } return a; })();
const HALME = (() => { const r = rng(12); return Array.from({ length: 620 }, () => [(r() - .5) * 70, r() * 48, r() * 5 | 0, r()]); })();
const LAENGS = [[-BX, 0, 100], [BX, 0, 100], [-16, 83.5, 100], [16, 83.5, 100], [-10, 94.5, 100], [10, 94.5, 100]], QUER = [[0, -BX, BX], [50, -BX, BX], [83.5, -16, 16], [94.5, -10, 10], [100, -BX, BX]], KREIS = [[0, 50, 9, 0, 100], [0, 89, 9, 0, 83.5]];
const ZIF = { 0: '.###.#...##...##...##...##...#.###.', 1: '..#...##....#....#....#....#...###.', 2: '.###.#...#....#...#...#...#...#####', 3: '.###.#...#....#..##.....##...#.###.', 5: '######....####.....#....##...#.###.', 6: '..##..#...#....####.#...##...#.###.', 8: '.###.#...##...#.###.#...##...#.###.' };
const rasenZahl = (n, u, v) => { const s = String(n), i = Math.floor(u / 6); if (i < 0 || i >= s.length) return false; const x = Math.floor(u - i * 6); return x < 5 && v >= 0 && v < 7 && ZIF[s[i]][(v | 0) * 5 + x] === '#'; };
function boden(y, a, b, t) {
  const o = y * W, st = t / F, z = cz + t, d = clamp(t / 16 | 0, 0, 7), R = RAS[d], M = W / 2, px = m => Math.round(M + m / st);
  const r = y - yh, zo = cz + F * cy / Math.max(.05, r), zu_ = cz + F * cy / (r + 1), xl = clamp(px(-BX), a, b), xr = clamp(px(BX), a, b), innen = z >= -.1 && z <= 100;
  const fuell = (p, q, c) => { p = clamp(p, a, b); q = clamp(q, a, b); if (q > p) buf.fill(c, o + p, o + q); };
  if (!innen) fuell(a, b, R.r); else { fuell(a, xl, R.r); fuell(xr, b, R.r); const band = Math.floor(z / 6.25) & 1; if (stufe >= 3) for (let i = 0; i < 8; i++) fuell(px(-BX + i * 6), px(-BX + i * 6 + 6), (i + band) & 1 ? R.a : (stufe >= 4 ? (band ? R.b : R.c) : R.b)); else fuell(xl, xr, band ? R.a : R.b); }
  if (t < 64) { const sk = t < 13 ? 9 : t < 26 ? 4.5 : 2.2, zz = (z * sk * .42 & 127) << 7; for (let x = a; x < b; x++) { const n = RAUSCH[zz | (x + .5 - M) * st * sk & 127]; if (n) buf[o + x] = x >= xl && x < xr && innen ? n === 1 ? R.d : R.h : n === 1 ? R.rd : R.rh; } }
  if (stufe === 0) { for (const [ex, ez, er] of [[0, 97, 6], [0, .6, 3.6], [-9, 40, 2.6], [12, 66, 3.2]]) { const q = er * er - (z - ez) ** 2 * 3; if (q > 0) { const w = Math.sqrt(q), u0 = px(ex - w * (.86 + .2 * Math.sin(z * 2.3 + ex))), u1 = px(ex + w * (.86 + .2 * Math.sin(z * 1.7 + 2))), sa = Math.min(5, (u1 - u0) >> 2); for (let x = clamp(u0, a, b), e = clamp(u1, a, b); x < e; x++) { const kd = Math.min(x - u0, u1 - x, sa) / (sa + .01); if (BAYER[(y & 3) * 4 + (x & 3)] < .25 + kd) buf[o + x] = ERDE[RAUSCH[((z * 9 & 127) << 7) | ((x + .5 - M) * st * 9 & 127)]]; } } } }
  const w2 = Math.max(.17, st * .5), wq = .2, quer = zl => zu_ <= zl + wq && zo >= zl - wq;
  if (innen) for (const [x, z0, z1] of LAENGS) if (z >= z0 && z <= z1) { const p = px(x - w2); fuell(p, Math.max(p + 1, px(x + w2)), R.w); }
  for (const [zl, x0, x1] of QUER) if (quer(zl)) fuell(px(x0), px(x1), R.w);
  for (const [kx, kz, kr, k0, k1] of KREIS) { const f = q => { const v = kr * kr - (q - kz) ** 2; return v > 0 ? Math.sqrt(v) : -1; }; if (z < k0 || z > k1) continue; const p = f(zo), q = f(zu_); if (p < 0 && q < 0 && !(zu_ < kz - kr && zo > kz - kr)) continue; const lo = Math.max(0, Math.min(p, q)), hi = Math.max(p, q, 0); for (const s of [-1, 1]) { const u = px(kx + s * lo - w2), v = px(kx + s * hi + w2); fuell(Math.min(u, v), Math.max(u, v, Math.min(u, v) + 1), R.w); } }
  if (zahlen) for (let i = 1; i < 7; i++) { const zl = PTS[i], an = leuchtet[i], C = LF[i];
    if (i < 6 && quer(zl)) for (let x = clamp(px(-BX), a, b), e = clamp(px(BX), a, b); x < e; x++) { const m = (x + .5 - M) * st; if (an > .05 || ((m + 60) / 1.3 & 1)) buf[o + x] = an > .05 ? C : R.w; }
    else if (an > .3 && i < 6 && Math.abs(z - zl) < 1.6 * an) for (let x = clamp(px(-BX), a, b), e = clamp(px(BX), a, b); x < e; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < an * .6) buf[o + x] = C;
    if (i < 6 && z > zl + .8 && z < zl + 5.7) { const v = (zl + 5.7 - z) / .7, s = i % 2 ? 1 : -1, br = (String(zl).length * 6 - 1) * .5, x0 = s * 8.5 - br / 2; for (let x = clamp(px(x0), a, b), e = clamp(px(x0 + br), a, b); x < e; x++) if (rasenZahl(zl, ((x + .5 - M) * st - x0) / .5, v)) buf[o + x] = an > .05 ? C : R.w; } }
}
// Grasbüschel nahe der Kamera, im Dorf auch Gänseblümchen
function halme(by) { const weiss = pack(mix([255, 255, 255], ZT.dunst, .15)), gelb = pack([255, 205, 60]); for (const [x, z0, art, q] of HALME) { const z = z0 + Math.floor((cz + 2 - z0) / 48 + 1) * 48, d = z - cz; if (d < 3 || d > 30) continue; const X = Math.round(bildX(x, d)), Y = Math.round(by + F * cy / d), R = RAS[clamp(d / 16 | 0, 0, 7)], in_ = Math.abs(x) < BX && z < 100 && z > 0; if (X < 1 || X > W - 3 || Y > H - 2 || Y < 1 || Math.abs(x) > 28.5) continue; const o = Y * W + X, hell = in_ ? R.h : R.rh, dun = in_ ? R.d : R.rd; if (stufe < 2 && art === 4 && q < (in_ ? .35 : .9)) { buf[o - W] = gelb; buf[o - W - 1] = buf[o - W + 1] = buf[o - 2 * W] = weiss; buf[o] = weiss; continue; } if (stufe > 2 && q > .45) continue; buf[o] = dun; buf[o + 1] = dun; buf[o - W] = hell; if (d < 18) { buf[o - W + 2] = hell; buf[o + 2] = dun; if (d < 12) { buf[o - 2 * W - 1] = hell; buf[o - 1] = dun; buf[o - W - 1] = hell; } } } }
let zahlen = true, LF = TIER.map(pack);
const stoff = (m, u, v) => { const P = STOFF[m]; // Wände, Dächer, Hecken; u in Metern, v = Zeile von oben
  if (m === BANDE) { const w = Math.floor(u * 6 + (stufe >= 4 ? uhr * 9 : 0)) % BANDL; return BANDP[BAND[v * BANDL + (w < 0 ? w + BANDL : w)]]; }
  if (m === HECKE) { const n = RAUSCH[((v * 5 + 7) & 127) << 7 | (u * 3.1 & 127)] || RAUSCH[((v * 11) & 127) << 7 | (u * 2.3 + 40 & 127)]; return n ? P[n] : v < 1 ? P[2] : P[0]; }
  if (m === DACH) return (u / 7 % 1 + 1) % 1 < .09 || v === 12 ? P[2] : v > 18 ? P[1] : P[0];
  if (m === KANTE) return stufe >= 4 && v > 2 && v < 6 ? ((u / 1.6 - uhr * 3 | 0) & 3) === 0 ? P[2] : P[0] : v < 1 ? P[2] : v > 6 ? P[1] : P[0];
  if (m === LICHT) return v > 1 && v < 7 && ((u / 2.2 + uhr * 1.5 | 0) % 5) < 2 ? P[2] : v < 1 || v > 8 ? P[1] : P[0];
  if (m === HOLZ) return (u * 1.2 % 1 + 1) % 1 < .16 ? P[1] : v === 0 ? P[2] : P[0];
  if (m === WAND) { const q = Math.floor(u / 8), h = Math.imul(q + 9, 2654435761) >>> 0, r = (u / 8 - q); if (stufe > 1 && h % 5 < 3 && r > .1 && r < .9 && v > 0 && v < 7) { const c = h >>> 8 & 3; return v > 2 && v < 5 && (u * 2.7 | 0) * 7 % 5 < 3 && r > .2 && r < .8 ? TR[c === 1 ? 0 : 1] : TR[c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : 3]; } return v === 0 ? P[2] : v > 6 ? P[1] : P[0]; }
  return v < 1 ? P[2] : P[(u / 5 & 1)]; };
let TR = ['#2f62e0', '#f2f5ff', '#ffc928', '#e8443f'].map(h => pack(rgb(h)));
function male() {
  if (!laeuft || !prof) return; const Z = cz; const zack = ruck > 0 ? Math.round((Math.random() - .5) * ruck) : 0, by = Math.round(yh) + zack; const yh0 = yh; yh = by; const E = prof.e.map(g => ({ ...g, s: 100 + g.s - Z })), M = W / 2;
  for (let y = 0; y < H; y++) {
    const rr = y - by + H; if (rr < 0 || rr >= 2 * H) { buf.fill(0, y * W, y * W + W); continue; } const l = L[rr] || zeile(rr), o = y * W, lo = rr * W, dy = -(rr - H + .5) / F;
    let te = 1e9, g = null, k = 0; for (const q of E) { const t = treffer(q, 1, dy, te); if (t) { te = t; g = q; k = tK; } }
    let ea = W, eb = 0; if (g) { const hb = prof.eb * F / te; ea = Math.max(0, Math.ceil(M - hb)); eb = Math.min(W, Math.floor(M + hb)); } TE[y] = te; EA[y] = ea; EB[y] = eb;
    for (let i = 0; i < l.length; i += 3) { let a = l[i], b = l[i + 1]; const m = l[i + 2], links = a < M;
      if (m === HIMMEL) { buf.fill(0, o + a, o + b); continue; } if (m === BODEN) { if (!(T[lo + a] > te && ea <= a && eb >= b)) boden(y, a, b, T[lo + a]); continue; }
      if (g) { if (links) { let q = Math.min(b, eb); if (b <= eb) { while (b > a && T[lo + b - 1] >= te && b - 1 >= ea) b--; } } else if (a >= ea) while (a < b && T[lo + a] >= te && a < eb) a++; }
      if (m === RANG) for (let x = a; x < b; x++) { const p = lo + x, mi = MI[p], u = (Z + T[p] + 280) / PLATZ, c = u | 0, ra = RA[p], ze = ZEL[(ra | c & 63) & 4095]; buf[o + x] = PAL[SHR[ra >> 6] << 6 | CT[CB[mi] + (ze << 3 + 2 * mi) + PY[p] + ((u - c) * (4 << mi) | 0)]]; }
      else for (let x = a; x < b; x++) { const p = lo + x; buf[o + x] = stoff(m, links ? Z + T[p] + 300 : 700 - Z - T[p], RA[p]); }
    }
    if (g && eb > ea) { const t = te; detail(g, k, t, T.length - 1); const ra = RA[T.length - 1], py = PY[T.length - 1], mi = MI[T.length - 1], st = t / F;
      for (let x = ea; x < eb; x++) { if (T[lo + x] < t) continue; const u = (x + .5 - M) * st; if (g.m === RANG) { const w = (u + 89.6) / PLATZ, c = w | 0, ze = ZELE[(ra | c & 63) & 4095]; buf[o + x] = PAL[SHR[ra >> 6] << 6 | CT[CB[mi] + (ze << 3 + 2 * mi) + py + ((w - c) * (4 << mi) | 0)]]; } else buf[o + x] = stoff(g.m, u + 200, ra); } }
  }
  halme(by); kulisse(by); torBuf(); octx.putImageData(img, 0, 0);
  hintergrund(by); ctx.drawImage(off, 0, 0); vorn(by); yh = yh0;
}
// Größe einer Figur in der Entfernung d: schrumpft langsamer als in echt, damit die Tiere an den Linien erkennbar bleiben
const gross = d => 62 * (11 / Math.max(1.5, d)) ** .75;
const bodenY = d => yh + F * cy / d, bildX = (x, d) => W / 2 + F * x / d;
function hintergrund(by) {
  const versatz = by - Math.round(yh_0); if (versatz > 0) { ctx.fillStyle = css(ZT.himmel[0]); ctx.fillRect(0, 0, W, versatz); }
  ctx.drawImage(himmelC, 0, 0, W, H, 0, versatz, W, H);
  for (const w of wolken) { const c = wolkC[w.i], x = Math.round((((w.x + uhr * w.v) % (W + 160)) + W + 160) % (W + 160) - 100); ctx.drawImage(c, x, Math.round(by * w.y)); }
  const zoom = 1 + Math.max(0, cz) * .0022, bw = Math.round(bergC.width * zoom), bh = Math.round(60 * zoom); ctx.drawImage(bergC, Math.round(W / 2 - bw / 2), by - bh + 3, bw, bh);
  if (stufe >= 2 && stufe < 5 && ZT.nacht > .1) for (const [X, Y, d] of LAMPEN) schein(X, Y, Math.round((1000 / d + 18) * (.6 + ZT.nacht * .8)), ZT.nacht * .5);
}
// Dorf und Flutlicht: Bildpunkte mit Tiefenprobe, damit Tribünen und Hecken sie verdecken
const frei = (x, y, d) => x >= 0 && y >= 0 && x < W && y < H && T[(y - yh + H) * W + x] > d && !(TE[y] < d && x >= EA[y] && x < EB[y]);
const klotz = (x, y, w, h, c, d) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) if (frei(i, j, d)) buf[j * W + i] = c; };
let LAMPEN = [];
function kulisse(by) {
  if (stufe < 3) for (const [n, x, z, h] of DORF) { const d = z - cz; if (d < 6) continue; const kl = klein(n), n2 = gross(d) * h / eig(n) < .62 && A[kl] ? kl : n, [sx, sy, sw, sh, ax, ay] = A[n2], k0 = gross(d) * h / eig(n2), k = !bewegt && Math.abs(k0 - 1) < .16 ? 1 : k0, X = Math.round(bildX(x, d) - ax * k), Y = Math.round(by + F * cy / d - ay * k), w = Math.max(1, Math.round(sw * k)), hh = Math.max(1, Math.round(sh * k)); if (X >= W || X + w < 0) continue;
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const c = AD[(sy + (j * sh / hh | 0)) * atlas.width + sx + (i * sw / w | 0)]; if (c >>> 24 && frei(X + i, Y + j, d)) buf[(Y + j) * W + X + i] = c; } }
  LAMPEN = []; if (stufe >= 2 && stufe < 5) for (const s of [-1, 1]) for (const z of stufe > 2 ? [148] : [114, 34]) mast(by, s * [0, 0, 47, 72, 84][stufe], z);
  if (stufe >= 2) { const o = oben(STUFEN[stufe].e.find(g => g[4] === KANTE) || STUFEN[stufe].e.at(-1)), fd = 100 + o[0] - cz, n = stufe === 2 ? 3 : 4; for (let i = -n; i <= n; i++) if (i || stufe < 5) fahne(by, i * 9.5, o[1] * wachs, fd, i + 5); for (const [P, s] of [[STUFEN[stufe].l, -1], [STUFEN[stufe].r, 1]]) { const q = oben(P.find(g => g[4] === KANTE) || P.at(-1)); for (let i = 0; i < 9; i++) { const d = (i * 13 + 9) - ((cz + 11) % 13 + 13) % 13; fahne(by, s * q[0], q[1] * wachs, d, i + Math.floor((cz + 11) / 13)); } } }
}
let yh_0 = 0;
const klein = n => n.replace(/^([a-z]+?)(\d?)$/, (_, a, b) => a === 'baum' ? a + 'k' + b : a + b + 'k'), eig = n => EIG[n] || EIG[n.replace(/\d.*/, '')] || 62;
const DORF = [['kirche', -33, 150, 2.3], ['haus0', -52, 142, 1.5], ['haus1', -14, 156, 1.35], ['haus0', 17, 150, 1.5], ['haus1', 58, 140, 1.5], ['baum0', -70, 135, 1.6], ['baum1', -44, 146, 1.9], ['baum0', -22, 138, 1.3], ['baum2', 3, 150, 1.4], ['baum0', 34, 138, 1.7], ['baum1', 42, 144, 1.9], ['baum2', 48, 138, 1.5], ['baum0', 76, 132, 1.7], ['baum0', -40, 92, 1.5], ['baum2', 40, 88, 1.5], ['baum0', -44, 60, 1.7], ['baum1', 44, 64, 1.9], ['bude', 35, 104, 1.05]].sort((a, b) => b[2] - a[2]);
function fahne(by, x, y, d, n) { if (d < 9) return; const X = Math.round(bildX(x, d)), Y = Math.round(by - F * (y - cy) / d), g = 170 / d, h = Math.max(3, Math.round(4.6 * g)), w = Math.max(2, Math.round(4 * g)), c = TR[((n % 3) + 3) % 3], b = Math.max(2, Math.round(2.6 * g)); if (X < -20 || X > W + 20 || Y > H) return; klotz(X, Y - h, 1, h, STAB, d - 1); for (let i = 0; i < w; i++) { const v = Math.round(Math.sin(uhr * 5 + n - i * 2.4 / w) * g * .45 * i / w); klotz(X + 1 + i, Y - h + v, 1, b, c, d - 1); } }
const STAB = pack([210, 218, 238]);
function mast(by, x, z) { const d = z - cz; if (d < 8) return; const X = Math.round(bildX(x, d)), h = stufe > 3 ? 92 : stufe > 2 ? 66 : 34, Y0 = Math.round(by + F * cy / d), Y1 = Math.round(by - F * (h - cy) / d), w = Math.max(1, Math.round(110 / d)); if (X < -30 || X > W + 30) return; const st = pack(rgb(ZT.nacht > .5 ? '#454a80' : '#6d7492')), dk = pack(rgb('#2a2c55')), la = pack(rgb(ZT.nacht > .1 ? '#fffbe0' : '#d5dcf0')); klotz(X - (w >> 1), Y1, w, Y0 - Y1, st, d);
  const lw = Math.max(5, Math.round(1000 / d)), lh = Math.max(4, Math.round(640 / d)), x0 = X - (lw >> 1), y0 = Y1 - lh, n = Math.max(1, Math.round(lw / 6)); klotz(x0, y0, lw, lh, dk, d); for (let a = 1; a < lw - 1; a += n + 1) for (let b = 1; b < lh - 1; b += n + 1) klotz(x0 + a, y0 + b, Math.min(n, lw - 1 - a), Math.min(n, lh - 1 - b), la, d); LAMPEN.push([X, Y1 - (lh >> 1), d]); }
function schein(x, y, r, a, f = '#fff3c4') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = f; for (const k of [1, .72, .46, .26]) { ctx.globalAlpha = a * .22; const R = r * k; for (let q = -Math.floor(R); q <= R; q++) { const w = Math.round(Math.sqrt(R * R - q * q)); if (w > 0) ctx.fillRect(x - w, y + q, 2 * w, 1); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
/** Bild aus dem Atlas mit dem Fußpunkt auf (x, y); h = gewünschte Größe einer Figurenhöhe in Bildpunkten, 0 = Originalgröße */
const EIG = { lr: 62, lv: 82, t: 66, a: 38, b: 22, c: 13, kirche: 58, haus0: 50, haus1: 44, bude: 72, baum: 44, kuh: 38, bild: 56, pokal: 60, pfeife: 44, haus0k: 26, haus1k: 24, kirchek: 32, budek: 36, baumk: 24, kuhk: 20, lk: 38, bk: 25, zg: 66, pfeifek: 26, pokalk: 26 };
function bild(c, n, x, y, h, basis, spiegel) {
  const q = A[n]; if (!q) return; const [sx, sy, sw, sh, ax, ay] = q; let k = h ? h / (basis || eig(n)) : 1; if (!bewegt && Math.abs(k - 1) < .16) k = 1;
  const w = Math.max(1, Math.round(sw * k)), hh = Math.max(1, Math.round(sh * k)), X = Math.round(x - ax * k), Y = Math.round(y - ay * k); if (X > W || Y > H || X + w < 0 || Y + hh < 0) return;
  if (spiegel) { c.save(); c.translate(Math.round(x) * 2, 0); c.scale(-1, 1); c.drawImage(atlasZ, sx, sy, sw, sh, X, Y, w, hh); c.restore(); } else c.drawImage(atlasZ, sx, sy, sw, sh, X, Y, w, hh);
}
const schatten = (x, y, r) => { ctx.fillStyle = 'rgba(14,20,52,.34)'; const h = Math.max(1, Math.round(r * .3)); for (let q = -h; q <= h; q++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (q / (h + .5)) ** 2))); if (w) ctx.fillRect(Math.round(x) - w, Math.round(y) + q, 2 * w, 1); } };
// Tor samt Netz, direkt in den Bildpuffer
const punkt = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (a >= 1) { buf[i] = c; return; } const o = buf[i] || 0xff000000 | 0x806040, r = lerp(o & 255, c & 255, a), g = lerp(o >> 8 & 255, c >> 8 & 255, a), b = lerp(o >> 16 & 255, c >> 16 & 255, a); buf[i] = (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
const strich = (x0, y0, x1, y1, c, a = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) punkt(Math.round(lerp(x0, x1, i / n)), Math.round(lerp(y0, y1, i / n)), c, a); };
const TORB = 8, TORH = 5.4;
function torMass() { const d = 100 - cz, q = gross(d) / 4, X = W / 2, Y = bodenY(d); return { d, q, X, Y, l: X - TORB * q, r: X + TORB * q, o: Y - TORH * q }; }
function torBuf() {
  const { d, q, X, Y, l, r, o } = torMass(); if (d < 3) return; const w = pack([244, 248, 255]), Y2 = bodenY(d + 3.4) , T2 = Y2 - TORH * q * .8, nx = Math.max(6, Math.round(TORB * 2 * q / Math.max(3.2, q * .85))), ny = Math.max(3, Math.round(nx * .36)), beule = (u, v) => { const e = Math.exp(-(((u - .5) * 2 * TORB - netzX) ** 2) / 14 - ((v - .4) ** 2) * 5) * netz; return e * q; };
  const a = d > 70 ? .22 : .34, P = (i, j) => { const u = i / nx, v = j / ny, e = beule(u, v); return [lerp(l, r, u) * .94 + X * .06, lerp(T2, Y2, v) - e * 1.1]; };
  for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) { const [x0, y0] = P(i, j), [x1, y1] = P(i, j + 1); strich(x0, y0, x1, y1, w, a); if (i < nx) { const [x2, y2] = P(i + 1, j); strich(x0, y0, x2, y2, w, a); } }
  for (let i = 0; i <= nx; i++) { const [x1, y1] = P(i, 0); strich(lerp(l, r, i / nx), o, x1, y1, w, a); } for (let j = 1; j <= ny; j++) for (const s of [0, nx]) { const [x1, y1] = P(s, j); strich(s ? r : l, lerp(o, Y, j / ny), x1, y1, w, a); }
  const dk = Math.max(1, Math.round(q * .34)), g = pack([196, 206, 228]); for (let i = 0; i < dk; i++) { const c = i === dk - 1 && dk > 2 ? g : w; strich(l - i, o, l - i, Y, c); strich(r + (dk - 1 - i), o, r + (dk - 1 - i), Y, c); strich(l - dk + 1, o - dk + 1 + i, r + dk - 1, o - dk + 1 + i, c); }
}
function dachloewe(by) { const o = oben(STUFEN[5].e.find(g => g[4] === KANTE)), d = 100 + o[0] - cz, X = Math.round(W / 2), Y = Math.round(by - F * (o[1] * wachs - cy) / d); if (Y < 0) return; const n = 't6' + (d > 90 ? 'a_' : '_') + ((uhr * 1.5 | 0) & 1); schein(X, Y - 18, 34, .5, '#ffd34a'); ctx.fillStyle = '#d9951c'; const b = d > 90 ? 9 : 15; ctx.fillRect(X - b, Y - 4, 2 * b, 4); ctx.fillStyle = '#ffd34a'; ctx.fillRect(X - b, Y - 4, 2 * b, 1); bild(ctx, n, X, Y - 4, 0); }
function vorn(by) {
  const F1 = [...figuren, ...zuschauer]; if (stufe === 5 && dach) dachloewe(by); if (ball) F1.push({ ball: 1, z: ball.z, x: ball.x }); F1.sort((a, b) => b.z - a.z);
  for (const f of F1) { const d = f.z - cz; if (d < 2.4) continue; const X = bildX(f.x, d), Y = bodenY(d);
    if (f.ball) { const g = gross(d), r = Math.max(1.5, g * .125), yy = Y - ball.y * g / 4 - r; if (!ball.netz) schatten(X, Y, r * lerp(1, .5, clamp(ball.y / 8, 0, 1))); const R = [2.2, 3.1, 4.1, 5.2, 6.4, 8, 10.5, 15]; let i = 0; while (i < 7 && R[i + 1] <= r * 1.06) i++; if (ball.spur) for (const [k, q] of ball.spur.entries()) { const dd = q.z - cz; if (dd < 3) continue; const gg = gross(dd), rr = Math.max(1, gg * .125 * (k + 2) / (ball.spur.length + 3)); ctx.globalAlpha = .12 + .5 * k / ball.spur.length; ctx.fillStyle = ball.farbe || '#fff'; const u = Math.round(bildX(q.x, dd)), v = Math.round(bodenY(dd) - q.y * gg / 4 - gg * .125); for (let s = -Math.round(rr); s <= rr; s++) { const w = Math.round(Math.sqrt(Math.max(0, rr * rr - s * s))); ctx.fillRect(u - w, v + s, 2 * w + 1, 1); } ctx.globalAlpha = 1; }
      const n = `b${i}_${((ball.dreh | 0) % 8 + 8) % 8}`; bild(ctx, n, X, yy, r > 16 ? r : 0, 15); ball.sx = X; ball.sy = yy; ball.sr = r; continue; }
    const g = gross(d) * (f.gr || 1); if (!f.ohneSchatten) schatten(X, Y, g * .26); if (f.male) { f.male(X, Y, g, d); continue; } const [n, b] = f.bild(g); bild(ctx, n, X, Y - (f.y || 0) * g / 4, g, b, f.sp); f.sx = X; f.sy = Y; f.g = g; }
  if (ola >= 0 || ZT.nacht > .5 || erregt > .6) blitze();
  for (const p of teil) { ctx.fillStyle = p.f; ctx.globalAlpha = p.a ? clamp(p.l * p.a, 0, 1) : 1; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.dreh ? Math.max(1, Math.round(p.h * Math.abs(Math.cos(p.l * p.dreh)))) : p.h); } ctx.globalAlpha = 1;
  if (iris) { const R = iris.r * Math.hypot(W, H), a = Math.round(iris.x), b = Math.round(iris.y); ctx.fillStyle = '#1b1430'; for (let y = 0; y < H; y++) { const e = y - b, q = Math.abs(e) < R ? Math.round(Math.sqrt(R * R - e * e)) : 0; if (!q) ctx.fillRect(0, y, W, 1); else { if (a - q > 0) ctx.fillRect(0, y, a - q, 1); if (a + q < W) ctx.fillRect(a + q, y, W - a - q, 1); } } }
  if (blitz > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = blitz; ctx.fillStyle = blitzF; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}
function blitze() { if (stufe < 2 || ruhig) return; const n = Math.random() < (erregt > .6 ? .9 : .22) ? 1 + (erregt * 3 | 0) : 0; ctx.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const x = Math.random() * W | 0, y = Math.random() * yh * 1.02 | 0; if (off && buf[y * W + x]) { ctx.fillRect(x, y, 1, 1); if (Math.random() < .5) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } } } }

// ---------- Ablauf
const mipT = (n, f) => g => g > 50 ? [`t${n}_${f()}`, 66] : g > 29 ? [`t${n}a_${f() & 1}`, 38] : g > 17 ? [`t${n}b_${f() & 1}`, 22] : [`t${n}c_${f() & 1}`, 13];
const mipZ = f => g => g > 38 ? ['za_' + f(), 48] : g > 23 ? ['zb_' + f(), 30] : g > 14 ? ['zc_' + f(), 18] : ['zd_' + f(), 11];
const mipK = f => g => g > 45 ? ['ka_' + f(), 58] : g > 26 ? ['kb_' + f(), 34] : g > 15 ? ['kc_' + f(), 20] : ['kd_' + f(), 12];
const mipF = (i, f) => g => g > 21 ? [`fa${i}_${f()}`, 26] : g > 13 ? [`fb${i}_${f()}`, 17] : [`fc${i}_${f()}`, 10.5];
function schritt(dt) {
  uhr += dt; for (const [k, f] of plan) if (f(dt) === false) plan.delete(k);
  erregt += (erregtZiel - erregt) * Math.min(1, dt * 3.5); if (ruck > 0) ruck = Math.max(0, ruck - dt * 14); if (blitz > 0) blitz = Math.max(0, blitz - dt * 3.2); if (netz) netz *= Math.exp(-dt * 1.6);
  const tc = Math.floor(uhr * (erregt > .5 ? 9 : 6)); if (tc !== tickC) { tickC = tc; if (stufe > 0) leuteTick(); } for (let i = 1; i < 7; i++) if (leuchtet[i] > .12) leuchtet[i] = Math.max(.12, leuchtet[i] - dt * .5);
  teil = teil.filter(p => { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.wind) p.x += Math.sin(p.l * 5 + p.wind) * dt * 14; return p.l > 0 && p.y < H + 8; });
}
let vor = 0; const bildrate = () => ruhig ? 1000 / 4 : bewegt || teil.length || plan.size ? 14 : 1000 / 13; // 14 ms: 60 Bilder je Sekunde auch auf 120-Hertz-Handys, das schont den Akku
function schleife(jetzt) { requestAnimationFrame(schleife); if (!laeuft) return; const ab = jetzt - vor; if (ab < bildrate() - 4) return; vor = jetzt; if (!ruhig) schritt(Math.min(.05, ab / 1000) * tempo); male(); if (nachBild) nachBild(); }
/** Wer weniger Bewegung eingestellt hat, sieht Standbilder: Jede Bewegung springt sofort ans Ende */
function setzeRuhe(v) { ruhig = v; if (v) { plan.clear(); teil = []; } }

/** Bewegung über eine Dauer in Sekunden, läuft mit der Uhr der Welt; Ergebnis ist ein Promise */
let nr = 0;
const animiere = (dauer, f, name = 'a' + nr++) => ruhig ? (f(1, dauer), Promise.resolve()) : new Promise(ok => { let t = 0; plan.set(name, dt => { t += dt; const u = Math.min(1, t / dauer); f(u, t); if (u >= 1) { ok(); return false; } }); });
const warte = s => animiere(s, () => {});
const funken = (n, f) => { if (ruhig) return; for (let i = 0; i < n; i++) teil.push({ g: 60, l: 1, w: 1, h: 1, vx: 0, vy: 0, ...f(i) }); };
function groesse() {
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; S = Math.max(2, Math.floor(Math.min(w / 180, h / 236))); const nw = Math.ceil(w / S), nh = Math.ceil(h / S); if (nw === W && nh === H) return false; W = nw; H = nh; cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false; [off, octx] = leinwand(W, H); img = octx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
  TE = new Float32Array(H); EA = new Int16Array(H); EB = new Int16Array(H); T = new Float32Array(W * 2 * H + 1); RA = new Uint16Array(W * 2 * H + 1); PY = new Uint16Array(W * 2 * H + 1); MI = new Uint8Array(W * 2 * H + 1); return true;
}
function aufbau() { yh_0 = Math.round(yh); himmel(); farben(); tafel(); leuteTick(); }
/** Kreisblende wie in alten Spielen: zu, Szene wechseln, auf */
async function blende(wechsel) {
  if (ruhig) { wechsel(); male(); return; }
  const f = figuren[0]; iris = { x: f && f.sx != null ? clamp(f.sx, W * .2, W * .8) : W / 2, y: f && f.sy != null ? clamp(f.sy - 34, H * .2, H * .8) : H * .55, r: 1 }; bewegt = true;
  await animiere(.3, u => { iris.r = (1 - u) ** 1.6; }, 'iris'); wechsel(); iris = { x: W / 2, y: H * .62, r: 0 }; bewegt = true; await animiere(.36, u => { iris.r = u ** 1.5; }, 'iris'); iris = null; bewegt = false;
}
/** Alles Laufende anhalten und aufräumen */
function abbruch() { plan.clear(); iris = null; bewegt = false; blitz = ruck = 0; tempo = 1; nachBild = null; if (wachs !== 1) { wachs = 1; tafel(); } }
/** Horizont und Fußlinie einer Figur im Abstand d, in CSS-Pixeln von oben */
const zielblick = (horizont, fuss, d = 11) => { const y = Math.round(horizont / S); return [y, (fuss / S - y) * d / F]; };
function blick(horizont, fuss, d) { [yh, cy] = zielblick(horizont, fuss, d); aufbau(); }
/** Kamerafahrt zu einem neuen Blick, wahlweise mit neuer Stelle auf dem Platz */
function fahrt(sek, horizont, fuss, d, cz1 = cz) { const y0 = yh, c0 = cy, z0 = cz, [y1, c1] = zielblick(horizont, fuss, d); bewegt = true; return animiere(sek, u => { const e = weich(u); yh = lerp(y0, y1, e); cy = lerp(c0, c1, e); cz = lerp(z0, cz1, e); if (u < 1) tafel(); else { yh = y1; cy = c1; aufbau(); bewegt = false; } }, 'fahrt'); }

const api = {
  async init(canvas) { cv = canvas; ctx = cv.getContext('2d'); const im = new Image(); im.src = 'atlas.png'; await Promise.all([im.decode(), document.fonts.load('10px "Jersey 10"').catch(() => {})]); atlas = im; for (let i = 0; i < 64; i++) SHR[i] = i & 31; leuteBauen(); bandenBauen(); groesse(); wolken = [0, 1, 2, 3, 0, 2].map((i, k) => ({ i, x: k * 71 + 20, y: .1 + (k * .37 % .55), v: 1.2 + i * .7 })); laeuft = true; requestAnimationFrame(schleife); },
  groesse, blick, fahrt, blende, abbruch, setzeRuhe, get atlas() { return atlas; }, get ruhig() { return ruhig; }, set nachBild(f) { nachBild = f; }, set tempo(v) { tempo = v; }, linienZustand: i => leuchtet[i], get S() { return S; }, get W() { return W; }, get H() { return H; }, get cz() { return cz; }, get yh() { return yh; }, get cy() { return cy; }, get stufe() { return stufe; }, stufeVon, STUFEN,
  setze(o) { let neu = false; if (o.zeit != null && o.zeit !== zeit) { zeit = o.zeit; ZT = zeitMix(zeit); neu = true; } if (o.zu != null) { zu = o.zu; const s = o.stufe ?? stufeVon(zu); if (s !== stufe) { stufe = s; neu = true; } } if (o.cz != null) cz = o.cz; if (o.erregt != null) { erregtZiel = o.erregt; if (o.sofort) erregt = erregtZiel; } if (o.zahlen != null) zahlen = o.zahlen; if (o.dach != null) dach = o.dach; if (neu) aufbau(); if (o.publikum !== false && neu) publikum(); },
  figuren(f) { figuren = f; }, ball(b) { ball = b; }, get dieBall() { return ball; }, animiere, warte, funken, plan, linie(i, v = 1) { leuchtet[i] = v; }, linienAus() { leuchtet.fill(0); }, blitz(f, a = .5) { if (!ruhig) { blitz = a; blitzF = f; } }, ruck(a) { if (!ruhig) ruck = a; }, netz(x, a = 1) { netzX = x; netz = ruhig ? 0 : a; }, torMass, ola(v) { ola = v; }, choreo(c) { choreo = c; leuteTick(); }, get uhr() { return uhr; }, set bewegt(v) { bewegt = v; }, get bewegt() { return bewegt; }, set cz(v) { cz = v; }, set wachs(v) { wachs = v; tafel(); }, get wachs() { return wachs; }, get erregt() { return erregt; }, TIER, PTS, css, anhalten(v) { laeuft = !v; }, bild: (n, x, y, h, b, sp) => bild(ctx, n, x, y, h, b, sp), get ctx() { return ctx; }, schein, get stufeZu() { return zu; }, get zeit() { return zeit; }, get teile() { return teil.length; }, weich, lerp, clamp, F, tier: mipT, ziege: mipZ, paul: mipK, fan: mipF, male, schritt, gross, bodenY, bildX,
};
function publikum() { zuschauer = []; if (stufe > 1) return; const r = rng(21), n = stufe ? 14 : 11; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, hinten = i >= (stufe ? 99 : 6), k = i % 10, ph = r() * 8; zuschauer.push({ z: hinten ? 106 : 34 + i * 10 + r() * 6, x: hinten ? (i - 8) * 9 + r() * 3 : s * 27.4, gr: .8, bild: mipF(k, () => erregt > .4 ? (uhr * 5 + ph | 0) & 1 : (uhr * .7 + ph) % 6 < .3 ? 1 : 0) }); }
  if (!stufe) zuschauer.push({ z: 112, x: 26, gr: 1, bild: g => { const f = (uhr / 3 | 0) % 3 === 0 ? 1 : 0; return g < 25 ? ['kuhk_' + f, 20] : ['kuh_' + f, 38]; } }); }
return api;
})();
