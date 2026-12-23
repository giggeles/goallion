/* Regie: Besetzung auf dem Platz und der Ablauf eines Angriffs. */
window.KK_REGIE = (() => {
const W = KK_WELT, { PTS, weich, lerp, clamp } = W, r = Math.random;
let loewe, ball, tiere, ziegen, paul, held, modus = '', quer = 6.6;
const w = (t, n, a = 2) => (W.uhr * a + t | 0) % n;
const hpf = (u, h) => 4 * h * u * (1 - u);
/** Aufstellung vor dem Anstoß */
function aufstellung(vonVorn = false) {
  quer = W.W < 240 ? 6.6 : 9; modus = ''; held = null; W.linienAus(); W.choreo(null); W.ola(-1); W.netz(0, 0);
  const mm = Math.min(2, W.stufe >> 1);
  loewe = { x: -.35, z: 0, y: 0, f: null, bild: () => loewe.f != null ? [`${loewe.vorn ? 'lv' : 'lr'}${mm}_${loewe.f}`, loewe.vorn ? 82 : 62] : [`lr${mm}_${w(0, 23, 2.2) === 20 ? 4 : [0, 1, 2, 1][w(0, 4, 3)]}`, 62] };
  tiere = PTS.map((z, i) => i && i < 6 ? { t: i, z: z + .3, x: (i % 2 ? -1 : 1) * quer, y: 0, hop: 0, f: null, bild: W.tier(i, () => tiere[i].f ?? [0, 0, 1, 0][w(i * 1.7, 4, 1.6)]) } : null);
  ziegen = [[-4.6, 23], [5.4, 38.5], [-5, 53], [4, 73], [-8.5, 93]].map(([x, z], i) => ({ x, z, y: 0, f: null, bild: W.ziege(() => ziegen[i].f ?? (w(i * 2.3, 3, 2.4) === 0 ? 1 : 0)) }));
  paul = { x: 0, z: 99, y: 0, f: null, bild: W.paul(() => paul.f ?? (w(0, 2, 1.8))) };
  ball = { x: 1.65, z: .7, y: 0, dreh: 0 }; W.ball(ball); W.figuren([loewe, ...tiere.filter(Boolean), ...ziegen, paul]);
}
/** Startseite: Der Löwe jongliert. Tippt man ihn an, drischt er den Ball in den Himmel */
const HEIM = 22, VORN = HEIM + 7.6; // Kamera auf Startseite und Ergebnis; so weit vor ihr steht der Löwe in voller Größe
let takt = 0, seite = 1, hoch = 0;
let mitte = 0;
function jonglieren(x = 0) {
  mitte = x; modus = 'jongl'; held = null; W.linienAus(); W.choreo(null); W.netz(0, 0); takt = 0; seite = 1; hoch = 0;
  loewe = { x, z: VORN, y: 0, bild: () => ['lv' + Math.min(2, W.stufe >> 1) + '_' + (W.ruhig ? 0 : hoch > 1 && takt > .06 && takt < .3 ? 4 + w(0, 2, 6) : takt < .16 ? (hoch ? 10 : seite > 0 ? 9 : 8) : takt > .8 && hoch ? 10 : [0, 1, 0, 2][w(0, 4, 1.3)]), 82] };
  ball = { x: x + .95, z: VORN - .3, y: 0, dreh: 0 }; W.ball(ball); W.figuren([loewe]); W.setze({ zahlen: false, erregt: .06, cz: HEIM }); if (W.ruhig) return;
  W.plan.set('jongl', dt => {
    takt += dt / (hoch > 1 ? 1.7 : hoch ? 1.05 : .86); ball.dreh += dt * 9;
    if (takt >= 1) { takt = 0; hoch = hoch < 1 && r() < .22 ? 1 : hoch && r() < .4 ? 1 : 0; if (!hoch) seite = -seite; }
    ball.y = hoch ? 3.75 + hpf(takt, hoch > 1 ? 7 : 2.1) : 1 + hpf(takt, 2.7); ball.x = hoch ? lerp(ball.x, mitte, .2) : mitte + seite * .95 * (1 - 2 * takt);
  });
}
const hochschuss = () => { if (modus !== 'jongl' || W.ruhig) return; takt = 0; hoch = 2; W.setze({ erregt: 1 }); W.ruck(3); setTimeout(() => modus === 'jongl' && W.setze({ erregt: .06 }), 1600); };
/** Pose vor der Kamera: steh, traurig, winken, jubel, gold */
const POSEN = { steh: [0, 1, 0, 2], traurig: [6, 7], winken: [11, 12], jubel: [4, 5, 3, 4, 5] };
function pose(art, x = 0) {
  modus = 'pose'; W.plan.delete('jongl'); held = null; W.linienAus(); W.choreo(null); W.netz(0, 0); W.ball(null); W.setze({ zahlen: false, cz: HEIM });
  if (art === 'gold') loewe = { x, z: HEIM + 10.1, y: 0, ohneSchatten: 1, bild: () => ['t6_' + [0, 1, 0, 3][w(0, 4, 3)], 66], male(X, Y, g) { W.schein(X, Y - 52, 60, .5, '#ffd34a'); podest(X, Y); const [n, b] = loewe.bild(g); W.bild(n, X, Y - PODEST, 0, b); } };
  else { const P = POSEN[art]; loewe = { x, z: VORN, y: 0, bild: () => [`lv${Math.min(2, W.stufe >> 1)}_${P[w(0, P.length, art === 'jubel' ? 5 : art === 'winken' ? 3 : 1.4)]}`, 82] }; }
  W.figuren([loewe]);
}
const leer = () => { modus = ''; held = null; W.plan.delete('jongl'); W.ball(null); W.figuren([]); W.linienAus(); W.choreo(null); W.setze({ zahlen: false, erregt: 0, cz: HEIM }); };
// Goldenes Podest in drei Stufen, Oberkante PODEST Bildpunkte über dem Rasen
const PODEST = 17;
function podest(X, Y) {
  const c = W.ctx, x = Math.round(X), y = Math.round(Y), f = (a, b, w, h, k) => { c.fillStyle = k; c.fillRect(x + a, y + b, w, h); };
  f(-34, -1, 68, 3, 'rgba(14,20,52,.4)');
  for (const [b, o, h] of [[31, -5, 5], [25, -13, 8], [28, -17, 4]]) { f(-b - 1, o - 1, 2 * b + 2, h + 1, '#5d3410'); f(-b, o, 2 * b, h, '#f0b02c'); f(-b, o, 2 * b, 1, '#fff3b8'); f(-b, o + 1, Math.round(b * .5), h - 1, '#ffd95a'); f(b - Math.round(b * .45), o + 1, Math.round(b * .45), h - 1, '#c98518'); f(-b, o + h - 1, 2 * b, 1, '#a8701a'); }
  for (const [a, b, w] of [[0, -12, 1], [-1, -11, 3], [-3, -10, 7], [-2, -9, 5], [-2, -8, 2], [1, -8, 2], [-3, -7, 1], [3, -7, 1]]) f(a, b, w, 1, '#fff8dc');
}
const STAUB = ['#6fce5a', '#3f9a3c', '#a5e07a', '#c08d52'];
const staub = (x, z, n = 14, F = STAUB) => { const d = z - W.cz, X = W.bildX(x, d), Y = W.bodenY(d), k = W.gross(d) / 62; W.funken(n, () => ({ x: X + (r() - .5) * 12 * k, y: Y - r() * 3, vx: (r() - .5) * 90 * k, vy: -(30 + r() * 70) * k, g: 190 * k, l: .4 + r() * .4, a: 5, w: 1 + (r() * 2 | 0), h: 1 + (r() * 2 | 0), f: F[r() * F.length | 0] })); };
const KONF = ['#ffc928', '#2f62e0', '#f2f5ff', '#5ea2ff', '#ff4b52', '#ffe48a'];
const konfetti = (n = 120, F = KONF, oben = true) => W.funken(n, () => ({ x: r() * W.W, y: oben ? -r() * W.H * .7 : W.H * .5, vx: (r() - .5) * 20, vy: 22 + r() * 34, g: 6, l: 3.4 + r() * 2.6, a: 2, w: 2, h: 2 + (r() * 2 | 0), dreh: 5 + r() * 6, wind: r() * 6, f: F[r() * F.length | 0] }));
const rakete = (x = W.W * (.12 + r() * .76), y = W.yh * (.1 + r() * .45), F = KONF) => { const c = F[r() * F.length | 0]; W.funken(46, i => { const a = i / 46 * Math.PI * 2, v = 26 + (i % 3) * 16 + r() * 5; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 24, l: .7 + r() * .6, a: 2.4, w: i % 3 === 2 ? 2 : 1, h: i % 3 === 2 ? 2 : 1, f: i % 4 ? c : '#ffffff' }; }); };
const KARTE = { TOR: ['###..##..###.', '.#..#..#.#..#', '.#..#..#.#..#', '.#..#..#.###.', '.#..#..#.#.#.', '.#...##..#..#'], GOAL: ['.##..##..##..#..', '#...#..#.#..#.#..', '#.#.#..#.####.#..', '#.#.#..#.#..#.#..', '.##..##..#..#.###'] };
const choreoText = (t, f = [2, 1]) => { const z = KARTE[t], b = Math.max(...z.map(q => q.length)), Z = [' '.repeat(b).replace(/ /g, '.'), ...z, '.'.repeat(b)].map(q => '.' + q.padEnd(b, '.') + '.'); W.choreo({ z: Z, b: b + 2, h: Z.length, f, x0: 32 - Math.floor((b + 2) / 2), y0: 3 }); };
/** Kameraabstand zum Ball */
const start = () => { W.setze({ cz: -11, zahlen: true }); };
async function schuss() { // Ausholen, Treffer, Durchschwung
  W.bewegt = true; await W.animiere(.17, () => { loewe.f = 5; }); await W.animiere(.05, () => { loewe.f = 6; });
}
/** Der Angriff. t = Stufe 0..6. Rückrufe: linie(i), schuss(), landung(), schweb() */
async function angriff(t, o = {}) {
  const ziel = PTS[t], ruf = (n, ...a) => o[n] && o[n](...a); modus = 'flug'; await schuss(); ruf('schuss'); staub(1.6, .4, 10); loewe.f = 7; W.ruck(2);
  if (!t) return daneben(ruf);
  const D = [0, 1.45, 1.7, 2.35, 3.05, 3.6, 3.0][t], zEnde = t === 6 ? 87 : ziel, h0 = 2 + ziel * .05, bogen = (r() < .5 ? -1 : 1) * Math.min(3.2, ziel * .05), arcs = t === 6 ? [[0, .55, h0], [.55, .86, h0 * .34], [.86, 1.001, h0 * .16]] : [[0, .6, h0], [.6, .84, h0 * .3], [.84, .95, h0 * .1], [.95, 1.001, .1]];
  let naechst = 1; const T = tiere[t], x1 = t === 6 ? 0 : 1.15; ball.spur = [];
  const kamera = u => { const a = weich(clamp(u * 3.2, 0, 1)), b = weich(clamp((u - .62) / .38, 0, 1)); W.setze({ cz: ball.z - lerp(lerp(11.7, 14.4, a), t === 6 ? 13.5 : 10.4, b) }); };
  const spur = () => { ball.spur.push({ x: ball.x, y: ball.y, z: ball.z }); if (ball.spur.length > 7) ball.spur.shift(); };
  const pruefe = () => { while (naechst < 7 && ball.z >= PTS[naechst] - .02 && naechst < t) { W.linie(naechst); huepf(tiere[naechst]); ruf('linie', naechst); naechst++; } for (const g of ziegen) if (!g.weg && ball.z > g.z - 3) { g.weg = 1; graetsche(g); } };
  await W.animiere(D, u => { const s = 1 - (1 - u) ** 2.15; ball.z = .7 + (zEnde - .7) * s; ball.x = lerp(1.65, x1, s) + bogen * Math.sin(Math.PI * s); const g = arcs.find(q => s < q[1]) || arcs.at(-1), k = (s - g[0]) / (g[1] - g[0]); const y = Math.max(0, hpf(k, g[2])); if (ball.k !== g && ball.k) { ruf('aufprall', g[2]); staub(ball.x, ball.z, 5); } ball.k = g; ball.y = y; ball.dreh = ball.z * 1.1; spur(); pruefe(); kamera(u);
    if (T && !T.lauf && ball.z > ziel - Math.max(3, ziel * .09)) { T.lauf = 1; const xa = T.x; W.animiere(.62, v => { T.x = lerp(xa, 0, weich(v)); T.y = Math.abs(Math.sin(v * Math.PI * 3)) * .7; T.sp = false; }); } });
  if (t === 6) return tor(ruf, spur);
  ball.spur = null; ball.y = 0; held = T; W.linie(t); W.blitz(W.css(W.TIER[t]), .42); W.ruck(5); staub(0, ziel, 18); ruf('linie', t); ruf('landung');
  W.setze({ erregt: [0, .12, .06, .4, .8, 1][t] }); if (t >= 4) olaLauf(); if (t === 5) rakete();
  huepf(T, 1.6); await W.warte(.28); W.bewegt = false; T.f = null;
}
const huepf = (T, h = 1) => { if (!T || T.hop) return; T.hop = 1; W.animiere(.42, u => { T.y = hpf(u, h); T.f = u < 1 ? 1 : null; if (u >= 1) T.hop = 0; }); };
const graetsche = g => { const s = ball.x > g.x ? 1 : -1, xa = g.x; g.f = s > 0 ? 3 : 2; staub(g.x, g.z, 6); W.animiere(.34, u => { g.x = xa + s * 2.4 * (1 - (1 - u) ** 2); g.y = hpf(u, .35); }); };
const olaLauf = () => { W.animiere(2.6, u => W.ola(u * 70 - 4)).then(() => W.ola(-1)); };
async function tor(ruf, spur) {
  // Kurz bleibt die Zeit stehen, dann zieht der Ball in den Winkel
  ball.farbe = '#ffd34a'; ruf('schweb'); const z0 = ball.z, y0 = ball.y, x0 = ball.x, s = r() < .5 ? -1 : 1; W.setze({ erregt: .5 }); W.linie(6);
  await W.animiere(.5, u => { ball.z = z0 + u * .8; ball.y = lerp(y0, 1.7, weich(u)); ball.dreh += .5; W.setze({ cz: ball.z - lerp(13.5, 14.5, u) }); if (r() < .7) { const d = ball.z - W.cz; W.funken(2, () => ({ x: W.bildX(ball.x, d) + (r() - .5) * 26, y: ball.sy + (r() - .5) * 26, vx: 0, vy: -14, g: 0, l: .5, a: 3, w: 1, h: 2, f: '#ffe48a' })); } });
  ruf('schuss2'); const z1 = ball.z, y1 = ball.y; let gesprungen = 0;
  await W.animiere(.55, u => { const e = u * u * .4 + u * .6; ball.z = lerp(z1, 101.6, e); ball.x = lerp(x0, s * 6.1, e); ball.y = y1 + (4.1 - y1) * Math.sin(e * Math.PI / 2) + hpf(u, .5); ball.dreh += .8; spur(); W.setze({ cz: lerp(z1 - 14.5, 78.5, weich(u)) }); if (!gesprungen && u > .35) { gesprungen = 1; const xa = paul.x, e = s > 0 ? 2 : 4; paul.f = e; W.animiere(.5, v => { paul.x = xa - s * 3.4 * (1 - (1 - v) ** 2); paul.y = hpf(v * .7, 1.9); paul.f = e + (v > .4 ? 1 : 0); }); } });
  ball.spur = null; ball.netz = 1; W.netz(s * 6.1); W.blitz('#fff3c0', .85); W.ruck(9); W.setze({ erregt: 1 }); ruf('landung'); choreoText(o_lang === 'en' ? 'GOAL' : 'TOR'); konfetti(150); rakete(); rakete();
  W.animiere(.6, u => { const v = Math.min(1, u * 1.15); ball.y = lerp(4.1, 0, v * v) + (u > .87 ? hpf((u - .87) / .13, .3) : 0); ball.x = lerp(s * 6.1, s * 5.2, u); }); ziegen.forEach((g, i) => { g.f = 5; });
  await W.warte(.3); rakete(); const G = held = { t: 6, z: 89.4, x: 0, y: -4.6, ohneSchatten: 1, bild: W.tier(6, () => [0, 1, 0, 3][w(0, 4, 3)]), male(X, Y, g) { W.schein(X, Y - 46, 58, .55, '#ffd34a'); W.ctx.save(); W.ctx.beginPath(); W.ctx.rect(0, 0, W.W, Math.round(Y) - PODEST + 1); W.ctx.clip(); const [n, b] = G.bild(g); W.bild(n, X, Y - PODEST - G.y * g / 4, 0, b); W.ctx.restore(); podest(X, Y); } };
  W.figuren([...ziegen, paul, G]); ruf('held'); staub(0, 89.4, 20, ['#ffd34a', '#fff3b8', '#d9951c']); W.ruck(3); const a0 = W.animiere(.7, u => { G.y = lerp(-6.5, 0, 1 - (1 - u) ** 3); }); for (const k of [.25, .4, .4]) { await W.warte(k); rakete(); } await a0; W.bewegt = false;
}
let o_lang = 'de';
/** Null Punkte: Der Ball springt weg, und der Maulwurf hat ihn */
async function daneben(ruf) {
  const s = r() < .5 ? -1 : 1; ball.spur = [];
  await W.animiere(.75, u => { ball.x = 1.65 + s * 15 * u * u + u; ball.z = .7 + 15 * u; ball.y = hpf(u * .8, 6) + u; ball.dreh += .7; ball.spur.push({ x: ball.x, y: ball.y, z: ball.z }); if (ball.spur.length > 6) ball.spur.shift(); }); ruf('aus'); ball.spur = null; W.ball(null); loewe.f = 9; W.setze({ erregt: .3 });
  const M = { x: 0, z: 5.4, y: 0, ohneSchatten: 1, f: 4, bild: () => ['t0_' + M.f, 66] }; held = M; W.figuren([loewe, ...tiere.filter(Boolean), ...ziegen, paul, M]); loewe.x = -.35;
  await W.animiere(.55, u => { W.setze({ cz: lerp(-11, -5.1, weich(u)) }); M.f = u < .45 ? 4 : 5; if (r() < .5) staub(0, 5.4, 2, ['#8f6439', '#a87b4a', '#6b4526']); loewe.y = 0; });
  ruf('landung'); W.ruck(3); staub(0, 5.4, 22, ['#8f6439', '#a87b4a', '#6b4526']); M.f = null; M.bild = () => ['t0_' + [0, 1, 0, 2][w(0, 4, 3)], 66]; W.bewegt = false; await W.warte(.25);
}
/** Zurück zum eigenen Strafraum */
async function zurueck(neu) { const a = W.cz; W.bewegt = true; if (neu) neu(); await W.animiere(.35 + Math.min(.75, (a + 11) * .009), u => W.setze({ cz: lerp(a, -11, weich(u)) })); aufstellung(); W.bewegt = false; }
/** Das Stadion wächst */
const staubwand = () => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) staub(s * 28, W.cz + 14 + r() * 70, 3, ['#d8cdb4', '#b9a98a', '#efe6d0']); };
async function ausbau(zu, ruf) {
  W.setze({ zu, stufe: W.stufeVon(zu) }); W.bewegt = true; W.wachs = .3; let k = 0; ruf && ruf();
  await W.animiere(1.15, u => { if (k++ % 3 === 0) staubwand(); W.ruck(3 * (1 - u)); W.wachs = .3 + .7 * (1 - (1 - u) ** 2.4); }, 'ausbau'); W.wachs = 1; W.bewegt = false; konfetti(40);
}
/** Vorspann: vom Dorfplatz bis zur Arena in einem Zug */
async function vorspann(bis = 5) {
  for (let s = 1; s <= bis; s++) { W.setze({ zu: W.STUFEN[s].ab, stufe: s }); let k = 0; W.wachs = .35; await W.animiere(s === bis ? .8 : .5, u => { if (k++ % 4 === 0) staubwand(); W.wachs = .35 + .65 * (1 - (1 - u) ** 2.6); }, 'ausbau'); W.wachs = 1; }
}
return { HEIM, aufstellung, jonglieren, hochschuss, pose, leer, angriff, zurueck, ausbau, vorspann, start, konfetti, rakete, staub, choreoText, set sprache(l) { o_lang = l; }, get ball() { return ball; }, get held() { return held; }, get loewe() { return loewe; } };
})();
