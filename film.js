/* Passfilm: Der Ball läuft übers Feld. Ein Punkt ist ein Meter, bei 100 liegt er im Netz. */
(function () {
  const M = 20, ink = '#1c0c22', cream = '#fff6ec'; // 20 Einheiten sind ein Meter, das eigene Tor liegt bei y = 0
  const X = m => m * M, Y = m => -m * M;
  const VIEW = 880; // sichtbare Höhe

  // Stationen je Stufe: [x, y] in Metern vom Anstoßpunkt des Films aus
  const WEG = [
    [[5, 13], [38.5, 24]],
    [[-6, 10]],
    [[5, 6], [-3, 15]],
    [[-8, 14], [4, 30]],
    [[8, 24], [-9, 41], [2, 60]],
    [[-9, 28], [9, 57], [-2, 82], [5.4, 100], [9, 85]],
    [[9, 30], [-10, 60], [3, 86], [-3.4, 101.6]]];

  const feld = (() => {
    let s = `<defs><pattern id="rang" width="44" height="34" patternUnits="userSpaceOnUse"><rect width="44" height="34" fill="#5b1e3b"/><circle cx="9" cy="10" r="7" fill="#ffd726"/><circle cx="31" cy="9" r="7" fill="${cream}"/><circle cx="20" cy="26" r="7" fill="#e8303a"/><circle cx="42" cy="26" r="7" fill="#8f4a68"/></pattern><pattern id="netz" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0 L16 16 M16 0 L0 16" stroke="${cream}" stroke-width="1.6" opacity=".75"/></pattern></defs>`;
    s += `<rect x="-2400" y="${Y(150)}" width="4800" height="${M * 200}" fill="url(#rang)"/>`;
    s += `<rect x="${X(-42)}" y="${Y(106)}" width="${X(84)}" height="${M * 112}" fill="#1f7d42"/>`;
    for (let i = 0; i < 10; i++) s += `<rect x="${X(-34)}" y="${Y(i * 10 + 10)}" width="${X(68)}" height="${M * 10}" fill="${i % 2 ? '#2fa85a' : '#268e4b'}"/>`;
    const bande = ['#e8303a', cream, '#ffd726', cream];
    for (let i = 0; i < 12; i++) for (const y of [109, -6]) s += `<rect x="${X(-42 + i * 7)}" y="${Y(y)}" width="${X(7)}" height="60" fill="${bande[i % 4]}"/>`;
    for (let i = 0; i < 16; i++) for (const x of [-45, 42]) s += `<rect x="${X(x)}" y="${Y(109 - i * 7)}" width="60" height="${M * 7}" fill="${bande[(i + 1) % 4]}"/>`;
    const box = (a, h, b) => `M${X(-b)} ${Y(a)} V${Y(a + h)} H${X(b)} V${Y(a)}`;
    s += `<g fill="none" stroke="${cream}" stroke-width="5"><path d="M${X(-34)} 0 H${X(34)} V${Y(100)} H${X(-34)}Z M${X(-34)} ${Y(50)} H${X(34)} ${box(0, 16.5, 20)} ${box(0, 5.5, 9)} ${box(100, -16.5, 20)} ${box(100, -5.5, 9)}"/><circle cy="${Y(50)}" r="${M * 9.15}"/><path d="M${X(-7.3)} ${Y(16.5)} A${M * 9.15} ${M * 9.15} 0 0 1 ${X(7.3)} ${Y(16.5)} M${X(-7.3)} ${Y(83.5)} A${M * 9.15} ${M * 9.15} 0 0 0 ${X(7.3)} ${Y(83.5)}"/></g><g fill="${cream}"><circle cy="${Y(50)}" r="7"/><circle cy="${Y(11)}" r="6"/><circle cy="${Y(89)}" r="6"/></g>`;
    return s;
  })();
  const tor = `<g transform="translate(0 ${Y(100)})"><path class="netz" d="M-124 0 L-108 -92 H108 L124 0Z" fill="url(#netz)" stroke="${cream}" stroke-width="3"/><path d="M-124 6 V-96 H124 V6" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/></g>`;

  /** Spielfigur, Fußpunkt im Ursprung */
  const figur = (x, y, trikot, cls = '', hose = ink) => `<g transform="translate(${X(x)} ${Y(y)})"><g class="fig ${cls}"><ellipse cy="2" rx="26" ry="8" fill="#0b3b1d" opacity=".45"/><path d="M-9 -24 V-2 M9 -24 V-2" stroke="#ffe0c2" stroke-width="9"/><path d="M-9 -10 V0 M9 -10 V0" stroke="${cream}" stroke-width="10"/><path d="M-17 -40 H17 V-20 H3 L0 -26 L-3 -20 H-17Z" fill="${hose}"/><path d="M-17 -78 L-32 -62 L-24 -52 L-17 -58 V-36 H17 V-58 L24 -52 L32 -62 L17 -78Z" fill="${trikot}"/><circle cy="-91" r="14" fill="#ffe0c2"/><path d="M-14 -92 A14 14 0 0 1 14 -92 Q0 -99 -14 -92Z" fill="${ink}"/></g></g>`;
  const linienrichter = `<g transform="translate(${X(36)} ${Y(27)})"><g class="fig fahne"><ellipse cy="2" rx="26" ry="8" fill="#0b3b1d" opacity=".45"/><path d="M-9 -24 V0 M9 -24 V0" stroke="${ink}" stroke-width="10"/><path d="M-17 -78 H17 V-22 H-17Z" fill="${ink}"/><circle cy="-91" r="14" fill="#ffe0c2"/><path d="M16 -72 L34 -118" stroke="#ffe0c2" stroke-width="8"/><path d="M30 -108 L46 -158" stroke="${cream}" stroke-width="4"/><path d="M46 -158 L88 -146 L36 -124Z" fill="#ffd726"/></g></g>`;

  function mitspieler(t) {
    const W = WEG[t]; let s = '';
    W.forEach(([x, y], i) => { if (y < 95 && Math.abs(x) < 35 && !(t === 5 && i === 4)) s += figur(x + .9, y - .9, '#ffd726', 'gelb g' + i); });
    if (t === 2) for (const x of [-15, 4, 13]) s += figur(x, 11.6, '#e8303a', 'rot', cream);
    if (t >= 3) for (const [x, y] of [[-3, 21], [9, 35], [-13, 33], [0, 49], [14, 47], [-15, 53], [5, 70], [-7, 74], [14, 78], [-12, 90], [7, 92]]) if (W.every(p => Math.hypot(p[0] - x, p[1] - y) > 4.5)) s += figur(x, y, '#e8303a', 'rot', cream);
    if (t >= 5) s += figur(t === 6 ? 2.2 : 1, 98.6, '#5cc4ff', 'huter');
    return s;
  }

  /** Spielt den Film zu einer Stufe. o: {pts, wort, einheit, mole, kick(), ziel()} */
  function play(t, o) {
    return new Promise(done => {
      const el = document.createElement('div'); el.className = 'film'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<svg class="platz" preserveAspectRatio="xMidYMid slice">${feld}${t === 2 ? `<path class="abs" d="M${X(-34)} ${Y(11.4)} H${X(34)}" stroke="#e8303a" stroke-width="9" stroke-dasharray="26 16"/>` : ''}<path class="spur" fill="none" stroke="#fff6ec" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>${mitspieler(t)}${t === 0 ? linienrichter : ''}${tor}<g transform="translate(${X(-3.4)} ${Y(1)})">${o.mole}</g><ellipse class="sch" rx="17" ry="8" fill="#0b3b1d" opacity=".5"/><g class="ball">${o.ball}</g></svg><p class="zahl"><b>0</b><span>${o.einheit}</span></p><p class="wort">${o.wort}</p>`;
      document.body.append(el);
      const q = s => el.querySelector(s), svg = q('.platz'), ball = q('.ball'), sch = q('.sch'), spur = q('.spur'), zahl = q('.zahl b');
      const P = [[0, 3.4], ...WEG[t]], D = [];
      for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); D.push(250 + d * (P[i][1] > 95 ? 13 : 11)); }
      if (t === 5) D[4] = 420;
      let seg = -1, t0 = performance.now() + 220, cam = null, over = false, raus = false, dreh = 0;
      const ende = () => { if (raus) return; raus = true; removeEventListener('keydown', taste); if (!over) { over = true; o.ziel(); } el.remove(); done(); };
      const taste = e => { if (!e.repeat) ende(); };
      el.addEventListener('click', ende); setTimeout(() => { if (!raus) addEventListener('keydown', taste); }, 250);
      const bild = (x, y, z) => {
        const a = innerWidth / innerHeight, h = a < .62 ? VIEW : a > 1.3 ? VIEW * .86 : VIEW, w = h * a;
        const rand = Math.max(6, 42 - w / 2 / M), zx = Math.max(-rand, Math.min(rand, x * (a < .8 ? .85 : .6))), zy = Math.max(16, Math.min(92, y + 5));
        if (!cam) cam = [zx, zy]; else { cam[0] += (zx - cam[0]) * .11; cam[1] += (zy - cam[1]) * .13; }
        svg.setAttribute('viewBox', `${X(cam[0]) - w / 2} ${Y(cam[1]) - h / 2} ${w} ${h}`);
        dreh += 9; sch.setAttribute('cx', X(x)); sch.setAttribute('cy', Y(y) + 8); sch.setAttribute('opacity', .5 - z * .02);
        ball.setAttribute('transform', `translate(${X(x)} ${Y(y) - 12 - z * M}) scale(${.85 + z * .06}) rotate(${over ? 0 : dreh})`);
      };
      const spurBis = (n, x, y) => spur.setAttribute('d', 'M' + [...P.slice(0, n + 1), [x, y]].map(p => X(p[0]) + ' ' + Y(p[1])).join('L'));
      const zeig = v => { const s = String(Math.round(Math.max(0, Math.min(o.pts, v)))); if (zahl.textContent !== s) zahl.textContent = s; };
      (function f(now) {
        if (raus) return;
        if (over) { bild(...P[P.length - 1], 0); return requestAnimationFrame(f); }
        if (now < t0) { bild(P[0][0], P[0][1], 0); return requestAnimationFrame(f); }
        let i = 0, r = now - t0; while (i < D.length && r > D[i]) r -= D[i++];
        if (i >= D.length) {
          over = true; const e = P[P.length - 1]; zeig(o.pts); spurBis(P.length - 2, ...e); el.classList.add('fertig', 'st' + t); o.ziel(); setTimeout(ende, t === 6 ? 1500 : t === 5 ? 950 : 750);
          return requestAnimationFrame(f);
        }
        if (i !== seg) { seg = i; const g = q('.g' + (i - 1)); if (g) g.classList.add('tritt'); if (t === 5 && i === 4) o.pfosten(); else o.kick(); }
        const u = r / D[i], v = 1 - (1 - u) ** 1.7, a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v, weit = Math.hypot(b[0] - a[0], b[1] - a[1]);
        bild(x, y, Math.sin(Math.PI * v) * Math.min(4, weit * .13)); spurBis(i, x, y); zeig(o.pts < 100 && t === 5 && i > 2 ? 85 : y);
        requestAnimationFrame(f);
      })(performance.now());
    });
  }
  window.KK_FILM = { play };
})();
