/* Klänge: fertige kleine Aufnahmen aus ton/, im Browser gemischt. Kurve, Kapelle und Pfiffe entstehen mit werkzeug/klang/bauen.py. */
window.KK_TON = (() => {
  const VON = 'ton/', LAENGE = { k0: 14, k1: 13, k2: 12.8, k3: 12.8, k4: 12.8, k5: 12.864, spannung: 4.2 }; // Schleifen: jede Stelle passt nach dieser Dauer nahtlos auf sich selbst
  const REIHE = ['ok', 'frage', 'kick', 'spannung', 'linie1', 'linie2', 'linie3', 'linie4', 'linie5', 'linie6', 'aufprall', 'p10', 'p0', 'pfiff0', 'p30', 'p15', 'p60', 'falsch', 'tick', 'aus', 'nadel', 'p85', 'schweb', 'kick2', 'p100', 'zaehl', 'ausbau', 'bruell', 'schluss2', 'schluss3', 'schluss1', 'schluss4', 'zuender', 'boom'];
  const LANG = /^(p\d|schluss|ausbau|bruell|aus$)/, DUCKT = { p30: .6, p60: .5, p85: .45, p100: .35, ausbau: .5, schluss1: .4, schluss2: .4, schluss3: .35, schluss4: .3, boom: .5, bruell: .5 };
  const roh = {}, spiele = new Set(); let ac, haupt, effekte, rang, ducke, sieb, schleife = null, wunsch = [-1, 0], raun = null, wach = false, still = false;
  const decke = b => new Promise((ja, nein) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(2, 64, 44100), p = c.decodeAudioData(b, ja, nein); if (p && p.then) p.then(ja, nein); });
  const lade = n => roh[n] || (roh[n] = fetch(`${VON}${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(decke).then(b => (roh[n].b = b), () => { delete roh[n]; return null; }));
  const bereit = n => roh[n] && roh[n].b;
  function start() {
    if (ac) return true; const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ac = new C({ latencyHint: 'interactive' });
    const K = ac.createDynamicsCompressor(); K.threshold.value = -7; K.knee.value = 5; K.ratio.value = 12; K.attack.value = .003; K.release.value = .16; haupt = ac.createGain(); haupt.gain.value = 1; haupt.connect(K).connect(ac.destination);
    effekte = ac.createGain(); effekte.connect(haupt); ducke = ac.createGain(); sieb = ac.createBiquadFilter(); sieb.type = 'lowpass'; sieb.frequency.value = 5200; sieb.Q.value = .4; rang = ac.createGain(); rang.connect(sieb).connect(ducke).connect(haupt); return true;
  }
  /** Browser geben Ton erst nach einer Berührung frei, iPhones nach jeder Unterbrechung wieder neu */
  function wecken() {
    if (still || !start()) return; if (ac.state !== 'running') { const p = ac.resume(); if (p) p.then(weiter, () => {}); if (!wach) { const q = ac.createBufferSource(); q.buffer = ac.createBuffer(1, 1, 22050); q.connect(ac.destination); q.start(); } } wach = true; weiter();
  }
  const weiter = () => { if (ac && ac.state === 'running' && wunsch[0] >= 0 && !schleife) kulisse(...wunsch); };
  const gleite = (p, v, t) => { const j = ac.currentTime; p.cancelScheduledValues(j); p.setTargetAtTime(v, j, Math.max(.01, t / 3)); };
  function ab(n, g = 1, rate = 1, ziel = effekte) {
    const b = bereit(n); if (!b) { lade(n); return null; } const q = ac.createBufferSource(), a = ac.createGain(); q.buffer = b; q.playbackRate.value = rate; a.gain.value = g; q.connect(a).connect(ziel); q.start();
    const x = { n, q, a }; spiele.add(x); q.onended = () => spiele.delete(x); return x;
  }
  const aus = (x, t = .4) => { gleite(x.a.gain, 0, t); try { x.q.stop(ac.currentTime + t * 1.6); } catch {} };
  const raeume = (t, wen = LANG) => { for (const x of spiele) if (wen.test(x.n)) aus(x, t); };
  /** Kulisse leiser, solange etwas Großes klingt */
  function ducken(v, d) { const p = ducke.gain, j = ac.currentTime; p.cancelScheduledValues(j); p.setTargetAtTime(v, j, .05); p.setTargetAtTime(1, j + d, .7); }
  /** Das Raunen der Kurve: beginnt mit dem Schuss, steigt mit jeder Linie */
  function raunen(i) {
    if (i < 0) { if (raun) { aus(raun, .22); raun = null; } return; }
    if (!raun) { const b = bereit('spannung'); if (!b) return lade('spannung'); raun = ab('spannung', .0001, .92); raun.q.loop = true; raun.q.loopStart = .15; raun.q.loopEnd = .15 + LAENGE.spannung; }
    gleite(raun.a.gain, [.14, .24, .35, .48, .64, .8, 1.05][i], i ? .25 : .5); gleite(raun.q.playbackRate, .92 + .035 * i, .4);
  }
  const zufall = v => 1 + (Math.random() * 2 - 1) * v;
  const REGEL = {
    ok: () => { raeume(.5); ab('ok', 1, zufall(.02)); }, falsch: () => ab('falsch'), frage: () => { raeume(.35); raunen(-1); ab('frage', 1, zufall(.008)); }, aus: () => ab('aus'),
    tick: x => ab('tick', .7 + .12 * (5 - x), 1 + .045 * (5 - x)), nadel: () => ab('nadel', 1, zufall(.03)), zaehl: u => ab('zaehl', .7 + .3 * u, .8 + .9 * u), zuender: r => ab('zuender', 1.15 - .5 * r, 1.45 - .45 * r),
    kick: x => { if (x === 2) ab('kick2'); else { ab('kick', 1, zufall(.03)); raunen(0); } }, aufprall: h => ab('aufprall', Math.min(1.1, .3 + h / 7), 1.18 - Math.min(.35, h * .035)),
    linie: i => { ab('linie' + i); raunen(i); }, schweb: () => { ab('schweb'); raunen(6); }, pfiff0: () => { raunen(-1); ab('pfiff0'); },
    ausbau: s => ab('ausbau', 1, 2 ** ((s - 3) / 24)), schluss: f => { raeume(.3); gross('schluss' + (f < .18 ? 1 : f < .36 ? 2 : f < .72 ? 3 : 4)); }, bruell: () => { raeume(.1, /^bruell/); gross('bruell'); }, boom: () => gross('boom'),
  };
  const gross = (n, g = 1) => { const x = ab(n, g); if (x && DUCKT[n]) ducken(DUCKT[n], x.q.buffer.duration * .8); return x; };
  function play(n, f) {
    if (still || !start()) return; if (ac.state !== 'running') { wecken(); if (ac.state !== 'running' && !wach) return; }
    if (/^p\d/.test(n)) { raunen(-1); return gross(n); } if (n === 'ausbau') ducken(DUCKT.ausbau, 2.2); return REGEL[n] ? REGEL[n](f) : ab(n);
  }
  /** Kulisse der Stadionstufe (0 Dorfplatz bis 5 Goallion-Arena), -1 schaltet sie ab */
  function kulisse(stufe, laut = .5) {
    wunsch = [stufe, laut]; if (stufe < 0) { if (schleife) { aus(schleife, .4); schleife = null; } raunen_aus(); return; }
    const n = 'k' + stufe; if (!bereit(n)) { lade(n).then(b => { if (b && wunsch[0] === stufe && wach) kulisse(...wunsch); }); return; } if (!wach || !ac) return;
    if (schleife && schleife.n === n) return gleite(schleife.a.gain, laut * 2, 1.2);
    if (schleife) aus(schleife, 1.6); const b = bereit(n); schleife = ab(n, .0001, 1, rang); if (!schleife) return; schleife.q.loop = true; schleife.q.loopStart = .15; schleife.q.loopEnd = .15 + LAENGE[n]; schleife.q.stop && 0; gleite(schleife.a.gain, laut * 2, 1.8);
    if (stufe < 5) setTimeout(() => lade('k' + (stufe + 1)), 4000);
  }
  const raunen_aus = () => { if (ac) raunen(-1); };
  const pause = v => { if (!ac) return; if (v) ac.suspend && ac.suspend(); else if (wach && !still) ac.resume(); };
  const vorladen = () => { let i = 0; const f = () => { if (i < REIHE.length) lade(REIHE[i++]).then(f, f); }; f(); f(); f(); };
  for (const e of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(e, () => { if (!ac || ac.state !== 'running') wecken(); }, { capture: true, passive: true });
  if (document.readyState === 'complete') setTimeout(vorladen, 60); else addEventListener('load', () => setTimeout(vorladen, 60));
  return { play, kulisse, pause, lade, get zustand() { return { ac: ac && ac.state, schleife: schleife && schleife.n, raunen: !!raun, spielt: [...spiele].map(x => x.n), geladen: Object.keys(roh).filter(bereit) }; }, get ac() { return ac; }, get haupt() { return haupt; }, set stumm(v) { still = v; if (v && ac) { kulisse(-1); raeume(.1, /./); } } };
})();
