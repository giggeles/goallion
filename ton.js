/* Alle Geräusche entstehen im Browser, es gibt keine Tondateien. */
(function () {
  let ac, out, rausch;
  function start(ctx) { // eigener Kontext nur für Tests
    if (ctx) { ac = ctx; } else if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); }
    if (ac.state === 'suspended' && ac.resume && !ctx) ac.resume();
    if (!out || out.context !== ac) {
      const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; out = ac.createGain(); out.gain.value = 1.5; out.connect(k); k.connect(ac.destination);
      rausch = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ac.currentTime + .01;
  }
  const kurve = (p, t, L) => { p.setValueAtTime(.0001, t); for (const [dt, v] of L) p.linearRampToValueAtTime(Math.max(.0001, v), t + dt); };
  function tone(t, f, d, g, type = 'triangle', f2) {
    const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .02);
  }
  function wind(t, d, L, f, f2, q = .8, type = 'bandpass') {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = rausch; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f2, t + d);
    kurve(a.gain, t, L); s.connect(b).connect(a).connect(out); s.start(t, Math.random()); s.stop(t + d);
  }
  /** Trillerpfeife: zwei hohe Töne, von der Kugel zerhackt */
  function pfiff(t, d, g = .16) {
    const a = ac.createGain(), z = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    z.gain.value = .6; l.frequency.value = 38; lg.gain.value = .4; l.connect(lg).connect(z.gain); l.start(t); l.stop(t + d);
    kurve(a.gain, t, [[.015, g], [d - .04, g * .9], [d, 0]]);
    for (const [f, v] of [[2750, 1], [3120, .55]]) { const o = ac.createOscillator(), h = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * .93, t); o.frequency.linearRampToValueAtTime(f, t + .04); h.gain.value = v; o.connect(h).connect(z); o.start(t); o.stop(t + d); }
    z.connect(a).connect(out); wind(t, d, [[.02, g * .3], [d, 0]], 3000, 3000, 3);
  }
  /** Publikum: raunen (tief, fallend) bis jubeln (hell, steigend) */
  const kurvenlaerm = (t, d, g, hell) => { const L = [[d * .18, g], [d * .55, g * .8], [d, 0]]; wind(t, d, L, 480, 480 + hell * 500, .9); wind(t, d, L.map(([x, v]) => [x, v * .7]), 950, 950 + hell * 900, 1.2); };
  const klatschen = (t, n, g) => { for (let i = 0; i < n; i++) { const s = t + i * .045 + Math.random() * .04; wind(s, .05, [[.003, g * (1 - i / n * .6)], [.05, 0]], 1500 + Math.random() * 900, 1300, 1.4); } };
  const leiter = (t, N, g, dt = .1, d = .28, type) => N.forEach((f, i) => tone(t + i * dt, f, i === N.length - 1 ? d * 2 : d, g, type));
  const C = 523.25, E = 659.25, G = 783.99, C2 = 1046.5, E2 = 1318.5;

  const TON = {
    frage: t => { pfiff(t, .13, .11); pfiff(t + .17, .2, .11); },
    kick: t => { tone(t, 170, .13, .75, 'sine', 48); wind(t, .04, [[.002, .35], [.04, 0]], 1800, 900, .7); },
    pfosten: t => { for (const [f, g] of [[620, .28], [1490, .2], [2380, .12], [3550, .06]]) tone(t, f, .9, g, 'sine'); tone(t, 150, .1, .5, 'sine', 60); },
    falsch: t => tone(t, 170, .2, .2, 'sawtooth', 110),
    ok: t => { tone(t, 520, .1, .14); tone(t + .08, 780, .16, .14); },
    tick: t => tone(t, 900, .06, .1, 'sine'),
    aus: t => { pfiff(t, .5, .13); },
    boom: t => { tone(t, 110, .8, .8, 'sine', 30); wind(t, .7, [[.005, .8], [.7, 0]], 700, 90, .5, 'lowpass'); },
    // je Punktzahl ein eigener Klang, von enttäuscht bis Tor
    p0: t => { kurvenlaerm(t, 1, .42, -.7); leiter(t + .05, [311, 294, 277, 220], .16, .17, .22, 'sawtooth'); },
    p10: t => { tone(t, C / 2, .3, .32); klatschen(t + .1, 4, .3); },
    p15: t => { pfiff(t, .1, .14); pfiff(t + .16, .1, .14); pfiff(t + .32, .3, .14); tone(t + .7, 196, .35, .25, 'triangle', 165); },
    p30: t => { leiter(t, [C, E], .28); klatschen(t + .1, 12, .3); },
    p60: t => { leiter(t, [C, E, G], .28); kurvenlaerm(t, 1.4, .3, .5); klatschen(t + .2, 22, .32); },
    p85: t => { kurvenlaerm(t, 1.8, .55, -.2); leiter(t + .15, [C, E, G, C2], .26); klatschen(t + .5, 26, .32); },
    p100: t => { wind(t, .25, [[.01, .5], [.25, 0]], 2600, 900, .6); kurvenlaerm(t, 3.2, .85, 1); leiter(t + .12, [C, E, G, C2, G, C2, E2], .24, .12, .3, 'square'); for (const f of [233, 294, 349]) tone(t + .15, f, 1.3, .13, 'sawtooth'); klatschen(t + .4, 50, .3); }
  };
  /** Schlusspfiff, danach so viel Jubel wie Punkte. f = Anteil der möglichen Punkte */
  function schluss(t, f) {
    pfiff(t, .22); pfiff(t + .34, .22); pfiff(t + .68, .8); const u = t + 1.45;
    kurvenlaerm(u - .25, 1.2 + f * 3.4, .25 + f * .75, f < .18 ? -.6 : f * 1.4); klatschen(u, Math.round(8 + f * 70), .32);
    leiter(u, f < .18 ? [G / 2, E / 2, C / 2] : f < .36 ? [C, E, G] : f < .54 ? [C, E, G, C2] : [C, C, C, E, G, E, G, C2], .24, f < .54 ? .16 : .13, .35, f < .54 ? 'triangle' : 'square');
  }
  window.KK_TON = { play(n, f, ctx) { const t = start(ctx); n === 'schluss' ? schluss(t, f) : TON[n](t); }, namen: [...Object.keys(TON), 'schluss'] };
})();
