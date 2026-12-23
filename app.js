/* Oberfläche. Jede Spielart ist ein Ablauf aus ask() (Frage stellen) und reveal() (Angriff und Auflösung).
   Dahinter läuft die Welt: welt.js zeichnet das Stadion, regie.js führt die Figuren. */
{
const G = KK.make(KK_DATA), T = KK.TIERS, B = KK_BILD, K = KK_KARTE, W = KK_WELT, R = KK_REGIE;
const app = document.getElementById('app'), live = document.getElementById('live'), wurzel = document.documentElement;
const SECS = 25, JE = 1750; // Sekunden pro Frage, Zuschauer je Punkt (geteilt durch die Rundenzahl)
const SHARE = 'https://giggeles.github.io/goallion/'; // Adresse für geteilte Texte, bei einem Umzug hier ändern
const mem = {}; // Ersatz, falls der Browser das Speichern verbietet
const store = { get(k, d) { try { const v = localStorage.getItem('kk:' + k) ?? mem[k]; return v ? JSON.parse(v) : d; } catch { return mem[k] ? JSON.parse(mem[k]) : d; } }, set(k, v) { mem[k] = JSON.stringify(v); try { localStorage.setItem('kk:' + k, mem[k]); } catch {} } };
let lang = store.get('lang', (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en');
let L = KK_TEXTE[lang], sound = store.get('ton', true);
let run = 0; // steigt bei jedem Bildschirmwechsel: alte Abläufe hören dann auf
const NIE = new Promise(() => {});
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s, e = app) => e.querySelector(s), $$ = (s, e = app) => [...e.querySelectorAll(s)];
const ruhe = matchMedia('(prefers-reduced-motion:reduce)'), calm = () => ruhe.matches;
const say = t => { live.textContent = t; };
const zahl = n => Math.round(n).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE');
const nm = i => G.name(i, lang), qText = q => G.Q[q][lang];
const det = (q, i) => { const d = (G.Q[q].d || [])[i] || ''; const p = d.split('|'); const s = p[lang === 'en' && p[1] ? 1 : 0].replace(/^1 Spiele$/, '1 Spiel').replace(/\b1\.F/g, '1. F'); return lang === 'en' ? s : s.replace(/Bayern Munich/g, 'Bayern München').replace(/Nuremberg/g, 'Nürnberg').replace(/Inter Milan/g, 'Inter Mailand').replace(/AC Milan/g, 'AC Mailand'); };
const quelle = s => { s = (s || '').replace('results.csv', 'international_results').replace('REST Countries', 'mledoze/countries'); return lang === 'en' ? s.replace(/\bbis\b/, 'up to') : s; };
const today = () => new Date(Date.now() + (+store.get('versatz', 0)) * 864e5);
const dayNo = () => Math.max(1, KK.dayNo(KK.dayKey(today()))), tagKey = n => 'tag' + KK_DATA.v + ':' + n;

// ---------- Punkte und Zuschauer
const tierOf = (rd, r) => rd.m != null ? (r.km == null ? 0 : KK.mapTier(r.km)) : G.tier(rd.q, r.i);
const ptsOf = (rd, r) => T[tierOf(rd, r)].pts;
const sumUp = (rds, rs) => rs.reduce((s, r, i) => s + ptsOf(rds[i], r), 0);
const zuVon = (p, runden) => Math.round(p * JE / runden);
const tore = (rds, rs) => L.goals(rds.filter((d, i) => tierOf(d, rs[i]) === 6).length);
const fakt = (von, bis) => { const f = KK_ZAHLEN.filter(z => z[0] <= bis && z[0] > von).at(-1); return f ? f[lang === 'en' ? 2 : 1] : ''; };

// ---------- Ton
const ton = (n, f) => { if (sound) try { KK_TON.play(n, f); } catch {} };
KK_TON.stumm = !sound;
const kulisse = (stufe, laut) => { try { KK_TON.kulisse(sound ? stufe : -1, laut); } catch {} };
const tonKnopf = () => `<button class="x" id="mute" aria-pressed="${sound}" aria-label="${L.sound}" title="${sound ? L.soundOn : L.soundOff}">${B.laut(sound)}</button>`;

let nachFenster = null; // was sich nach einer Größenänderung neu ausrichten muss
function show(html, cls = '') { run++; nachFenster = W.nachBild = null; W.tempo = 1; app.className = cls; app.innerHTML = html; return run; }
const on = (sel, fn, ev = 'click') => $$(sel).forEach(e => e.addEventListener(ev, fn));
const kopfzeile = (id, text, bild) => `<div class="oben"><button class="x" id="${id}">${B.zeichen(bild)}<span>${text}</span></button>${tonKnopf()}</div>`;
/** Knöpfe, die auf vielen Bildschirmen vorkommen */
const quit = () => { on('#quit', home); on('#hm', home); on('#mute', e => { sound = !sound; store.set('ton', sound); KK_TON.stumm = !sound; kulisse(sound ? W.stufe : -1); ton('ok'); const b = e.currentTarget; b.innerHTML = B.laut(sound); b.title = sound ? L.soundOn : L.soundOff; b.setAttribute('aria-pressed', sound); }); };

// ---------- Blick in die Welt: Horizont und Fußlinie richten sich nach dem, was die Oberfläche frei lässt
let hoehe = innerHeight, ansicht = 'heim', szene = '';
const quer = () => innerWidth >= 900 && innerWidth > hoehe;
const lage = e => { let y = 0; for (; e && e !== app; e = e.offsetParent) y += e.offsetTop; return y; }; // ohne laufende Einblendungen
const oberkante = s => { const e = $(s); return e ? lage(e) : hoehe; }, unterkante = s => { const e = $(s); return e ? lage(e) + e.offsetHeight : hoehe * .7; };
const BLICK = {
  heim() { const s = W.S, f = Math.min(hoehe - 6 * s, unterkante('.platz') - 3 * s); return [f - (quer() ? 74 : 64) * s, f, 7.6]; },
  spiel() { const s = W.S; return [hoehe * (quer() ? .43 : .44), Math.min(hoehe * (quer() ? .84 : .8), oberkante('.dock:not(.weg)') - 5 * s), 11]; },
  aufl() { const s = W.S, f = Math.min(hoehe * .9, oberkante('.dock') - 5 * s); return [quer() ? hoehe * .43 : f - 118 * s, f, 10.4]; },
  seite() { const s = W.S, f = $('.luft') ? unterkante('.luft') - 4 * s : hoehe * .8; return [f - 70 * s, f, 7.6]; },
  gabe() { const s = W.S, f = hoehe - 14 * s; return [f - 74 * s, f, 7.6]; },
};
function sicht(a) { if (a) ansicht = a; W.blick(...BLICK[ansicht]()); }
/** Lange Fragen kleiner setzen, wenn über der Tastatur der Platz knapp wird */
function einpassen() {
  const f = $('.frage'); if (!f || f.hidden) return; f.classList.remove('klein'); const c = $('.crew'), voll = c && c.offsetHeight > c.parentNode.clientHeight;
  f.classList.toggle('klein', voll || f.scrollHeight > f.clientHeight + 1);
}
function fenster() {
  const v = window.visualViewport; if (v && v.scale > 1.02) return; // von Hand vergrößert: nichts verrücken
  hoehe = Math.round(v ? v.height : innerHeight); wurzel.style.setProperty('--vh', hoehe + 'px'); wurzel.style.setProperty('--oben', Math.round(v ? v.offsetTop : 0) + 'px');
  const neu = W.groesse(); wurzel.dataset.s = W.S; wurzel.style.setProperty('--s', W.S + 'px'); wurzel.classList.toggle('eng', hoehe < 500); wurzel.classList.toggle('flach', hoehe < 300 && innerWidth > 560); einpassen(); if (neu) { sicht(); if (nachFenster) nachFenster(); }
}
const beiseite = () => quer() && unterkante('.gabe .tafel') > hoehe - 100 * W.S ? .33 * W.W * 7.6 / W.F : 0;
const stufeZeigen = () => { wurzel.dataset.stufe = W.stufe; };
/** Laufende Bewegungen abbrechen, etwa wenn jemand das Spiel verlässt */
const halt = () => W.abbruch();
const tageszeit = () => { const h = new Date().getHours(); return h < 5 || h >= 21 ? 3 : h < 9 ? 1 : h < 16 ? 0 : h < 18 ? 1 : 2; };

// ---------- Startseite
let tick, vorspann = true;
const ARTEN = ['duel', 'party', 'ball', 'map', 'train'];
function home() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const n = dayNo(), d = store.get(tagKey(n)), st = stats(), rds = G.daily(n), done = d && d.r.length >= 7, p = d ? sumUp(rds, d.r) : 0;
  halt();
  show(`<main class="heim"><div class="innen"><div class="oben"><button class="x" id="rules">${L.rules}</button>${tonKnopf()}<button class="x" id="lang" lang="${lang === 'de' ? 'en' : 'de'}" aria-label="${L.langL}">${lang === 'de' ? 'EN' : 'DE'}</button></div>
  <div class="held"><h1 class="logo" role="img" aria-label="Goallion"></h1><p class="sub">${L.sub}</p></div><div class="platz"></div>
  <div class="los"><button class="btn big" id="daily">${done ? L.dailyDone : d && d.r.length ? L.dailyOn(n) : L.dailyGo(n)}</button>
  <p class="unter">${done ? `${L.next} <b id="cd"></b>` : st.streak ? `<b>${st.streak}</b> ${L.streak(st.streak)}, ${L.bestS} <b>${st.best}</b>` : L.dailyD}</p></div>
  <nav class="arten" aria-label="${L.andere}">${ARTEN.map((m, i) => `<button data-m="${m}">${B.fig('bk' + i)}<span>${L[m]}</span></button>`).join('')}</nav></div></main>`, 'home');
  // Vor dem Anpfiff zeigt die Startseite, wohin die Reise geht: vom Dorfplatz zur Arena. Danach steht dort das eigene Stadion
  szene = 'heim'; const zeit = tageszeit();
  if (d && d.r.length) { W.setze({ zu: zuVon(p, 7), zeit }); vorspann = false; } else if (vorspann && !calm()) { W.setze({ zu: 0, zeit }); vorspann = false; R.vorspann().then(stufeZeigen); } else W.setze({ zu: 130000, zeit });
  stufeZeigen(); W.setze({ dach: quer() }); const pl = $('.platz').getBoundingClientRect(); R.jonglieren(((pl.left + pl.right) / 2 / W.S - W.W / 2) * 7.6 / W.F); sicht('heim'); kulisse(d && d.r.length ? W.stufe : 5, .35);
  on('#daily', () => done ? dailyResult(n) : playDaily(n)); on('#rules', rules); quit();
  on('#lang', () => { lang = lang === 'de' ? 'en' : 'de'; L = KK_TEXTE[lang]; wurzel.lang = R.sprache = lang; store.set('lang', lang); home(); });
  on('.platz', () => { R.hochschuss(); ton('bruell'); }); on('[data-m]', e => ({ duel: duelMenu, party: () => crew('party', 2, 6), ball: () => crew('ball', 2, 8), map: playMap, train: trainMenu })[e.currentTarget.dataset.m]());
  clearInterval(tick); if (done) { const f = () => { const c = $('#cd'); if (!c) return clearInterval(tick); if (dayNo() !== n) return home(); const s = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number); const x = 86400 - s[0] * 3600 - s[1] * 60 - s[2]; c.textContent = [x / 3600, x / 60 % 60, x % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); }; f(); tick = setInterval(f, 1000); }
}
function rules() {
  const d = document.createElement('dialog'); d.setAttribute('aria-labelledby', 'rt');
  d.innerHTML = `<div class="tafel"><h2 id="rt">${L.rulesT}</h2><p>${L.how1} ${L.how2} ${L.how3}</p><ol class="leiter" reversed>${[6, 5, 4, 3, 2, 1, 0].map(t => `<li style="--c:var(--t${t})">${B.fig(`t${t}a_0`)}<span><strong>${L.tiers[t]}</strong><small>${L.tierD[t]}</small></span><b>${T[t].pts}</b></li>`).join('')}</ol><ul class="punkte">${L.rulesP.map(x => `<li>${x}</li>`).join('')}</ul><p class="soft">${L.est}</p><p class="soft">${L.src}</p><button class="btn">${L.close}</button></div>`;
  document.body.append(d); $('button', d).onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => d.remove(); d.showModal(); $('.tafel', d).scrollTop = 0;
}
function stats() {
  const p = store.get('tage', {}); const ks = Object.keys(p).map(Number).sort((a, b) => a - b); let s = 0, n = dayNo(); if (!(n in p)) n--; while (n in p) { s++; n--; }
  return { n: ks.length, best: Math.max(0, ...Object.values(p)), streak: s };
}

// ---------- Rahmen einer Runde
const hud = o => `<header class="hud"><button class="x" id="quit" aria-label="${L.leave}">${B.zeichen('zu')}</button><span class="wert l">${o.who ? `<b>${esc(o.who)}</b>` : `<b id="zu">${zahl(o.zu || 0)}</b>${L.zu}`}</span><span class="kast" role="img" aria-label="${L.round(o.no, o.of)}">${Array.from({ length: o.of }, (_, i) => `<i class="${(o.t || [])[i] != null ? 'f' : i === o.no - 1 ? 'an' : ''}" style="--c:var(--t${(o.t || [])[i] ?? 0})"></i>`).join('')}</span><span class="wert r sc">${o.total != null ? `<b id="pkt">${o.total}</b>${L.pts}` : ''}</span>${tonKnopf()}<span class="rd vh">${o.who ? esc(o.who) + ', ' : ''}${L.round(o.no, o.of)}</span></header>`;
const uhr = () => `<div class="clock" role="timer"><div class="leiste"><i></i></div><span>${SECS}</span></div>`;
function timer(id, secs, end, delay) {
  const c = $('.clock'), s = $('span', c), t0 = performance.now() + delay; let stop = false; s.textContent = secs;
  (function f() {
    if (stop || id !== run) return; const t = performance.now() - t0, r = t < 0 ? Math.min(1, Math.max(0, 1 + t / Math.min(900, delay))) : Math.max(0, 1 - t / 1000 / secs), x = t < 0 ? secs : Math.ceil(r * secs);
    c.style.setProperty('--r', r); if (s.textContent !== String(x)) { s.textContent = x; if (x <= 5 && x > 0) ton('tick', x); }
    c.classList.toggle('halb', t > 0 && x <= 10); c.classList.toggle('hot', t > 0 && x <= 5); if (r <= 0 && t > 0) { stop = true; ton('aus'); return end(); } setTimeout(f, 50);
  })();
  return () => { stop = true; };
}
/** Das Spielfeld bereit machen: Kamera zurück zum Löwen, Stadion ausbauen, oder von einem anderen Bildschirm herüberblenden */
async function buehne(o) {
  const id = run, zeit = o.of > 1 ? 3 * (o.no - 1) / (o.of - 1) : 0, zu = o.zu ?? 45000;
  if (szene === 'flug') { szene = 'platz'; const weit = W.cz + 11; ansicht = 'spiel'; W.setze({ zeit, erregt: 0 }); await W.fahrt(.35 + Math.min(.75, weit * .009), ...BLICK.spiel(), -11); if (id !== run) return NIE; R.aufstellung(); if (W.stufeVon(zu) > W.stufe) await wachse(zu); else W.setze({ zu, stufe: W.stufe }); }
  else if (szene !== 'platz') { szene = 'platz'; await W.blende(() => { if (id !== run) return; halt(); W.setze({ zu, zeit, cz: -11, zahlen: true, dach: true, erregt: 0 }); R.aufstellung(); stufeZeigen(); sicht('spiel'); }); }
  else { W.setze({ zu, zeit }); stufeZeigen(); }
  if (id !== run) return NIE; kulisse(W.stufe, .5);
}
async function wachse(zu) {
  const s = W.stufeVon(zu), g = $('.game') || app, m = document.createElement('section'); m.className = 'meldung tafel'; m.setAttribute('role', 'status'); m.innerHTML = `<p>${L.ausbau}</p><h2>${L.stufen[s]}</h2>`; g.append(m); ton('ausbau', s);
  const los = () => { W.tempo = 4; }; for (const e of ['pointerdown', 'input']) g.addEventListener(e, los); // Tippen kürzt den Ausbau ab
  await R.ausbau(zu, stufeZeigen); await W.warte(1); for (const e of ['pointerdown', 'input']) g.removeEventListener(e, los); W.tempo = 1; m.remove();
}

/** Frage stellen. Liefert {i} (Position der Antwort oder null) oder bei Karten {lat, lon, km} */
function ask(rd, o) { return rd.m != null ? askMap(rd.m, o) : askQ(rd.q, o); }
/** Kopfzeile und Eingabe. Steht schon, während die Kamera noch fährt, damit das Handy die Tastatur gleich öffnet */
const eingabe = () => `<form autocomplete="off"><input type="text" id="a" aria-labelledby="q" placeholder="${L.ph}" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="60"><button class="btn">${L.send}</button></form>`;
function huelle(o) {
  show(`<main class="game spiel" data-huelle="1">${hud(o)}<section class="frage tafel haengt" hidden><h2 id="q"></h2></section><div class="dock"><div class="zeile"><p class="msg" role="status"></p><button class="link" id="pass">${L.giveup}</button></div>${uhr()}${eingabe()}</div></main>`);
  quit(); on('form', e => e.preventDefault(), 'submit'); $('#a').focus({ preventScroll: true });
}
const vorbereitet = () => { const g = $('.game[data-huelle]'); if (g) g.removeAttribute('data-huelle'); return !!g; };
function shake(f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
async function askQ(q, o) {
  if (!vorbereitet()) { huelle(o); vorbereitet(); } const id = run; await buehne(o); if (id !== run) return NIE;
  return new Promise(res => {
    const f = $('.frage'), a = $('#a'), msg = $('.msg'); f.hidden = false; f.classList.add('runter'); $('#q').textContent = qText(q); einpassen();
    msg.textContent = L.ready; ton('frage'); if (document.activeElement !== a) a.focus({ preventScroll: true }); sicht('spiel');
    const delay = calm() ? 1500 : Math.min(2600, 900 + qText(q).length * 14); setTimeout(() => { if (id === run && msg.textContent === L.ready) msg.textContent = ''; }, delay);
    const fin = r => { if (id !== run) return; stop(); res(r); }, stop = timer(id, SECS, () => fin({ i: null, why: 'time' }), delay); let fertig = false;
    on('form', () => { if (fertig) return; const t = a.value.trim(); if (!t) return a.focus();
      const m = G.match(q, t); if (m.i != null) { fertig = true; ton('ok'); return fin({ i: m.i, fuzzy: m.fuzzy }); }
      ton('falsch'); msg.textContent = m.known != null && !G.Q[q].o ? (G.Q[q].ab ? L.knownAb : L.known)(nm(m.known), G.Q[q].ab) : L.unk; shake($('form')); a.select(); a.focus(); }, 'submit');
    on('#pass', () => { if (fertig) return; fertig = true; fin({ i: null, why: 'pass' }); });
  });
}

// ---------- Karte: Europa als gemähter Rasen, Grenzen aus Kreide
const RAD = Math.PI / 180, merc = b => Math.log(Math.tan(Math.PI / 4 + b * RAD / 2)), KX = K.w / ((K.l1 - K.l0) * RAD);
const px = (lat, lon) => [(lon - K.l0) * RAD * KX, (merc(K.b1) - merc(lat)) * KX];
const ll = (x, y) => [(2 * Math.atan(Math.exp(merc(K.b1) - y / KX)) - Math.PI / 2) / RAD, x / KX / RAD + K.l0];
let PFADE; const RASEN = ['#4fae4a', '#63bd55', '#419a45', '#72c65f', '#57b44e'], MEER = ['#2a63bd', '#3a7ad2', '#5a9be6'], KREIDE = '#f2f8ea';
const NADEL = ['..#####..', '.#rrrrr#.', '#rrhhrrr#', '#rhhhhrr#', '#rhhhhrd#', '#rrhhrrd#', '.#rrrrd#.', '.#rrrdd#.', '..#rrd#..', '..#rrd#..', '...#r#...', '...#r#...', '....#....'];
function karte(box, onTap) {
  PFADE = PFADE || K.p.map(d => new Path2D(d)); box.innerHTML = `<canvas></canvas><div class="zoom"><button type="button" class="x" aria-label="${L.zoomIn}">${B.zeichen('plus')}</button><button type="button" class="x" aria-label="${L.zoomOut}">${B.zeichen('minus')}</button></div>`;
  const c = $('canvas', box), x = c.getContext('2d', { willReadFrequently: true }), P = W.S; let w = box.clientWidth, h = box.clientHeight, v, pins = [], bestellt = 0;
  const klein = .12, full = () => Math.max(K.w / w, K.h / h); let s = Math.min(K.w / w, K.h / h), cx = K.w * .41, cy = K.h * .6;
  const PAL = [...RASEN, ...MEER, KREIDE].map(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)));
  const male = () => {
    bestellt = 0; const B2 = Math.max(1, Math.ceil(w / P)), H2 = Math.max(1, Math.ceil(h / P)); if (c.width !== B2 || c.height !== H2) { c.width = B2; c.height = H2; }
    s = Math.min(full(), Math.max(klein, s)); const gw = w * s, gh = h * s; cx = gw >= K.w ? K.w / 2 : Math.min(K.w - gw / 2, Math.max(gw / 2, cx)); cy = gh >= K.h ? K.h / 2 : Math.min(K.h - gh / 2, Math.max(gh / 2, cy)); v = [cx - gw / 2, cy - gh / 2];
    const k = 1 / (s * P); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = MEER[0]; x.fillRect(0, 0, B2, H2); x.setTransform(k, 0, 0, k, -v[0] * k, -v[1] * k); x.lineJoin = 'round';
    for (const [b, f] of [[9, MEER[1]], [4, MEER[2]]]) { x.strokeStyle = f; x.lineWidth = b / k; for (const p of PFADE) x.stroke(p); }
    PFADE.forEach((p, i) => { x.fillStyle = RASEN[i * 7 % 5]; x.fill(p); }); x.strokeStyle = KREIDE; x.lineWidth = .8 / k; for (const p of PFADE) x.stroke(p);
    x.setTransform(1, 0, 0, 1, 0, 0); const im = x.getImageData(0, 0, B2, H2), d = im.data; // Zwischentöne auf die Palette runden, damit es Pixelgrafik bleibt
    for (let i = 0; i < d.length; i += 4) { let b = 1e9, n = 0; for (let q = 0; q < PAL.length; q++) { const e = PAL[q], a = d[i] - e[0], g = d[i + 1] - e[1], u = d[i + 2] - e[2], t = a * a + g * g + u * u; if (t < b) { b = t; n = q; } } const px_ = i >> 2, X = px_ % B2, Y = px_ / B2 | 0; let e = PAL[n]; if (n === 5 && (X + Y * 3 & 15) === 0) e = PAL[6]; d[i] = e[0]; d[i + 1] = e[1]; d[i + 2] = e[2]; }
    x.putImageData(im, 0, 0); const bild = (X, Y) => [Math.round((X - v[0]) * k), Math.round((Y - v[1]) * k)];
    for (const p of pins) {
      if (p.line) { const [a, b] = bild(...p.line[0]), [e, f] = bild(...p.line[1]), n = Math.max(1, Math.abs(e - a), Math.abs(f - b)); for (const [o, g, fa] of [[-1, 3, '#1b1430'], [0, 1, '#ffffff']]) { x.fillStyle = fa; for (let i = 0; i <= n; i++) if (i % 8 < 5) x.fillRect(Math.round(a + (e - a) * i / n) + o, Math.round(b + (f - b) * i / n) + o, g, g); } }
      if (p.c) { const [a, b] = bild(p.x, p.y), F = p.c === 'ziel' ? { r: '#ffc928', d: '#d9951c', h: '#1b1430' } : { r: '#ff4b52', d: '#c02a3c', h: '#fff4dc' }; x.fillStyle = 'rgba(20,30,40,.4)'; x.fillRect(a - 3, b, 7, 1); NADEL.forEach((z, j) => { for (let i = 0; i < 9; i++) { const q = z[i]; if (q !== '.') { x.fillStyle = q === '#' ? '#1b1430' : F[q]; x.fillRect(a - 4 + i, b - 12 + j - (p.hoch || 0), 1, 1); } } }); }
    }
  };
  const draw = () => { if (!bestellt) bestellt = requestAnimationFrame(male); };
  const at = e => { const r = box.getBoundingClientRect(); return [v[0] + (e.clientX - r.left) * s, v[1] + (e.clientY - r.top) * s]; };
  const zoom = (f, X = cx, Y = cy) => { const o = s; s = Math.min(full(), Math.max(klein, s * f)); cx = X + (cx - X) * s / o; cy = Y + (cy - Y) * s / o; draw(); };
  const Z = new Map(); let moved = 0, pinch = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('.zoom')) return; Z.set(e.pointerId, e); box.setPointerCapture(e.pointerId); if (Z.size === 1) moved = 0; else { moved = 99; pinch = 0; } });
  box.addEventListener('pointermove', e => { const o = Z.get(e.pointerId); if (!o) return; Z.set(e.pointerId, e);
    if (Z.size === 2) { const [a, b] = [...Z.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) { const m = at({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); zoom(pinch / d, m[0], m[1]); } pinch = d; return; }
    moved += Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY); if (moved > 7) { cx -= (e.clientX - o.clientX) * s; cy -= (e.clientY - o.clientY) * s; draw(); } });
  const up = e => { const had = Z.delete(e.pointerId); if (had && e.type === 'pointerup' && moved <= 7 && onTap) onTap(...at(e)); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, ...at(e)); }, { passive: false });
  const z = $$('.zoom button', box); z[0].onclick = () => pins[0] && pins[0].c ? zoom(1 / 1.7, pins[0].x, pins[0].y) : zoom(1 / 1.7); z[1].onclick = () => zoom(1.7);
  new ResizeObserver(() => { if (box.clientWidth) { w = box.clientWidth; h = box.clientHeight; male(); } }).observe(box); male();
  return { pins(p) { pins = p; draw(); }, fitTo(a, b) { const gw = Math.abs(a[0] - b[0]) + 260, gh = Math.abs(a[1] - b[1]) + 260; s = Math.max(gw / w, gh / h); cx = (a[0] + b[0]) / 2; cy = (a[1] + b[1]) / 2; draw(); }, get lage() { return [s, cx, cy]; }, setLage(a, b, d) { s = a; cx = b; cy = d; draw(); }, ziel(a, b) { const gw = Math.abs(a[0] - b[0]) + 260, gh = Math.abs(a[1] - b[1]) + 300; return [Math.min(full(), Math.max(klein, gw / w, gh / h)), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 20]; } };
}
const mName = m => { const x = KK_DATA.m[m]; return lang === 'en' && x[1] || x[0]; }, mPlace = m => { const x = KK_DATA.m[m]; return lang === 'en' && x[6] || x[5]; };
const mapQ = m => ({ k: L.mapQk, g: L.mapQg, o: L.mapQo })[KK_DATA.m[m][7]](mName(m)); // Klub, Geburtsort, kurioser Ort
let blatt; // die Karte der laufenden Runde
async function askMap(m, o) {
  const x = KK_DATA.m[m]; let id;
  if (szene === 'flug') { show(`<main class="game spiel">${hud(o)}</main>`); quit(); }
  id = run; if (szene === 'flug') await buehne(o); if (id !== run) return NIE;
  id = show(`<main class="game spiel karten">${hud(o)}<section class="frage tafel haengt runter"><h2 id="q">${esc(mapQ(m))}</h2></section><div class="mapbox auf" id="map"></div><div class="dock">${uhr()}<div class="mapgo"><button class="btn" id="here" hidden>${L.here}</button><p class="msg" role="status">${L.mapHint}</p></div></div></main>`); quit(); einpassen(); ton('frage');
  if (szene !== 'platz') { szene = 'platz'; halt(); W.setze({ zu: o.zu, zeit: o.of > 1 ? 3 * (o.no - 1) / (o.of - 1) : 0, cz: -11, zahlen: true, erregt: 0 }); R.aufstellung(); stufeZeigen(); } ansicht = 'spiel'; W.blick(hoehe * .44, hoehe * .8); kulisse(W.stufe, .4);
  return new Promise(res => {
    let g = null; blatt = karte($('#map'), (a, b) => { g = [a, b]; blatt.pins([{ x: a, y: b, c: 'du' }]); $('#here').hidden = false; $('.msg').hidden = true; ton('nadel'); });
    const fin = why => { if (id !== run) return; stop(); if (!g) return res({ i: null, why, km: null }); const [lat, lon] = ll(...g); res({ lat, lon, km: Math.round(KK.km(lat, lon, x[2], x[3])) }); };
    const stop = timer(id, SECS, () => fin('time'), 1500); on('#here', () => { ton('ok'); fin(); });
  });
}
/** Auf der Karte: Strecke von der eigenen Nadel zum Ziel, dann erst der Schuss */
async function strecke(rd, r) {
  if (calm() || !blatt) return; const x = KK_DATA.m[rd.m], b = px(x[2], x[3]), id = run, go = $('.mapgo'); if (!go) return;
  if (r.km == null) { const [s0, x0, y0] = blatt.lage, [s1, x1, y1] = blatt.ziel(b, b); go.innerHTML = `<p class="msg">${esc(mPlace(rd.m))}</p>`; ton('nadel'); await W.animiere(.7, u => { const e = W.weich(u); blatt.setLage(W.lerp(s0, s1, e), W.lerp(x0, x1, e), W.lerp(y0, y1, e)); blatt.pins([{ x: b[0], y: b[1], c: 'ziel', hoch: Math.round(30 * (1 - e)) }]); }); await W.warte(.7); return; }
  const a = px(r.lat, r.lon), [s0, x0, y0] = blatt.lage, [s1, x1, y1] = blatt.ziel(a, b); go.innerHTML = `<p class="km"></p>`; const km = $('.km');
  await W.animiere(1, u => { const e = W.weich(u), p = [W.lerp(a[0], b[0], e), W.lerp(a[1], b[1], e)]; blatt.setLage(W.lerp(s0, s1, e), W.lerp(x0, x1, e), W.lerp(y0, y1, e)); blatt.pins([{ line: [a, p] }, { x: a[0], y: a[1], c: 'du' }, ...(u >= 1 ? [{ x: b[0], y: b[1], c: 'ziel' }] : [])]); km.textContent = `${zahl(r.km * e)} km`; }); if (id !== run) return NIE;
  ton('nadel'); await W.warte(.75);
}

// ---------- Der Angriff: Die Antwort fliegt mit dem Ball, bis die Punkte aufgebraucht sind
async function flug(t, o) {
  const p = T[t].pts, id = run, g = $('.game'); if (!g) return;
  $$('.frage,.dock,.mapbox', g).forEach(e => { e.classList.add('weg'); e.inert = true; }); if (document.activeElement) document.activeElement.blur(); szene = 'flug';
  if (calm()) { ton('p' + p); await R.angriff(t, {}); return; }
  const f = document.createElement('div'); f.className = 'film'; f.innerHTML = o.text ? `<b class="schild" style="visibility:hidden">${esc(o.text)}</b>` : ''; g.append(f); const schild = $('.schild', f), linien = [], zu = $('#zu'), pkt = $('#pkt'), s = W.S, breit = innerWidth;
  const sw = schild ? schild.offsetWidth : 0, sh = schild ? schild.offsetHeight : 0; let gelandet = false;
  const schneller = () => { W.tempo = 3.2; }, taste = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); schneller(); } }; g.addEventListener('pointerdown', e => { if (!e.target.closest('button')) schneller(); }); addEventListener('keydown', taste);
  W.nachBild = () => {
    const b = R.ball; if (schild) { if (b && b.sx != null && W.dieBall && !gelandet) schild.style.cssText = `transform:translate3d(${Math.round(Math.min(breit - sw - 6 * s, Math.max(6 * s, b.sx * s - sw / 2)))}px,${Math.round(Math.max(28 * s, (b.sy - b.sr) * s - sh - 5 * s))}px,0)`; else if (gelandet) schild.hidden = true; }
    for (const l of linien) { const d = W.PTS[l.i] - W.cz; l.e.hidden = d < 3.4 || d > 60; if (!l.e.hidden) l.e.style.transform = `translate3d(0,${Math.round(W.bodenY(d) * s - l.h - s)}px,0)`; }
    if (zu && b && !gelandet && t) zu.textContent = zahl(o.zu + Math.min(p, Math.max(0, b.z)) * o.je);
  };
  const oben = (html, cls, ab) => { const e = document.createElement('b'); e.className = cls; e.style.cssText = `--c:var(--t${t});top:${ab}px`; e.innerHTML = html; f.append(e); };
  await R.angriff(t, {
    schuss() { ton('kick'); }, aufprall(h) { ton('aufprall', h); },
    linie(i) { ton('linie', i); const e = document.createElement('span'); e.className = 'lab an'; e.style.setProperty('--c', `var(--t${i})`); e.textContent = L.tiers[i]; f.append(e); linien.push({ i, e, h: e.offsetHeight }); },
    schweb() { ton('schweb'); }, schuss2() { ton('kick', 2); }, aus() { ton('pfiff0'); },
    landung() { gelandet = true; ton('p' + p); const y = hoehe * (t === 6 ? .2 : .32); oben(t === 6 ? L.schreiTor : t ? `+${p}` : L.tiers[0], t === 6 ? 'schrei' : 'plus', y); if (zu) zu.textContent = zahl(o.zu + p * o.je); if (pkt && p) W.animiere(.55, u => { pkt.textContent = Math.round(o.vor + p * u); }, 'pkt'); },
  });
  removeEventListener('keydown', taste); if (id !== run) return NIE; W.tempo = 1; W.nachBild = null;
}
const tcard = t => `<p class="tcard">${B.fig(`t${t}b_0`)}<span>${L.tiers[t]}</span><b>${T[t].pts}</b></p>`;
const line = (q, i, t) => `<li class="ln" style="--c:var(--t${t})"><span class="p">${T[t].pts}</span><span><strong>${esc(nm(G.Q[q].a[i]))}</strong>${det(q, i) ? `<small>${esc(det(q, i))}</small>` : ''}</span></li>`;
/** Angriff und Auflösung. o.t und o.total stehen schon auf dem neuen Stand, o.vor und o.zu auf dem alten */
async function reveal(rd, r, o) {
  const t = tierOf(rd, r), last = o.no === o.of, id0 = run; if (rd.m != null) await strecke(rd, r); if (id0 !== run) return NIE;
  await flug(t, { text: rd.m != null ? (r.km == null ? '' : `${zahl(r.km)} km`) : r.i != null ? nm(G.Q[rd.q].a[r.i]) : '', zu: o.zu, je: JE / o.of, vor: o.vor }); if (id0 !== run) return NIE;
  const neu = zuVon(o.total, o.of), fk = fakt(o.zu, neu), fz = fk ? `<p class="fakt">${L.zuL(zahl(neu), esc(fk))}</p>` : ''; let links, rechts;
  if (rd.m != null) {
    links = `<p class="q">${esc(mapQ(rd.m))}</p><p class="said">${esc(mPlace(rd.m))}</p><p class="say">${r.km == null ? L.time : `${L.kmOff(zahl(r.km))} ${L.mapD_[t]}`}</p>`; rechts = `<div class="mapbox" id="map"></div>${fz}`;
  } else {
    const q = rd.q, Q = G.Q[q], p = r.i != null ? Math.round(G.prob(q, r.i) * 100) : 0, b = G.better(q, r.i, KK.rng(KK.hash(Q.id + (r.i ?? 'x')))).slice(-3);
    links = `<p class="said">${r.i != null ? esc(nm(Q.a[r.i])) : r.why === 'pass' ? L.passed : L.time}</p><p class="say">${r.i != null ? `${L.tierD[t]} <span class="soft">${det(q, r.i) ? esc(det(q, r.i)) + '. ' : ''}${L.of100(p)}.</span>` : `${L.tierD[0]} <span class="soft">${L.topA(esc(nm(Q.a[0])))}</span>`}</p>`;
    rechts = `<div class="more"><h3>${b.length ? L.deeper : L.deepest}</h3>${b.length ? `<ul>${b.reverse().map(x => line(q, x.i, x.tier)).join('')}</ul>` : `<p>${L.topA(esc(nm(Q.a[0])))}</p>`}</div>${fz}<p class="q">${esc(qText(q))} <span>${L.source(esc(quelle(Q.s)))}</span></p>`;
  }
  return new Promise(res => {
    show(`<main class="game spiel">${hud({ ...o, zu: neu })}<div class="tafeln${rd.m != null ? ' mitkarte' : ''}" style="--c:var(--t${t})"><section>${tcard(t)}${links}</section><section>${rechts}</section></div><div class="dock go"><button class="btn big" id="nx">${last ? L.toRes : L.nextR}</button></div></main>`); quit(); say(`${T[t].pts} ${L.pts}. ${L.tiers[t]}`);
    if (rd.m != null) { const x = KK_DATA.m[rd.m], b = px(x[2], x[3]), M = karte($('#map')); if (r.km != null) { const a = px(r.lat, r.lon); M.pins([{ line: [a, b] }, { x: a[0], y: a[1], c: 'du' }, { x: b[0], y: b[1], c: 'ziel' }]); M.fitTo(a, b); } else { M.pins([{ x: b[0], y: b[1], c: 'ziel' }]); M.fitTo(b, b); } }
    W.setze({ zu: neu, stufe: W.stufe }); ansicht = 'aufl'; if (t) W.fahrt(.35, ...BLICK.aufl()); else sicht('aufl');
    const n = $('#nx'); n.focus({ preventScroll: true }); n.onclick = () => { ton('ok'); if (o.next && o.next.q != null) huelle({ no: o.no + 1, of: o.of, t: o.t, total: o.total, zu: neu }); res(); };
  });
}
/** Vor dem allerersten Spiel: worum es geht, in drei Zeilen */
const erklaere = () => new Promise(r => {
  halt(); show(`<main class="gabe">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt runter"><h2>${L.erstT}</h2><ul class="erst"><li>${B.fig('t1b_0')}<span>${L.erst1}</span></li><li>${B.fig('t6b_0')}<span>${L.erst2}</span></li></ul><p>${L.how2}</p><button class="btn big" id="los">${L.start}</button></section></main>`);
  szene = 'pose'; W.setze({ erregt: 0 }); R.pose('winken', beiseite()); sicht('gabe'); quit(); const b = $('#los'); b.onclick = () => { ton('ok'); r(); }; b.focus({ preventScroll: true });
});
/** Mehrere Runden nacheinander, optional mit Zwischenspeicher */
async function series(rds, o = {}) {
  if (!store.get('erklaert') && !stats().n) { await erklaere(); store.set('erklaert', true); }
  const rs = o.have || [], of = rds.length, stand = () => ({ t: rs.map((r, i) => tierOf(rds[i], r)), total: sumUp(rds, rs), zu: zuVon(sumUp(rds, rs), of) });
  if (rds[rs.length] && rds[rs.length].q != null) huelle({ no: rs.length + 1, of, ...stand() }); // noch im Klick, damit die Tastatur aufgeht
  for (let i = rs.length; i < of; i++) {
    const v = stand(), r = await ask(rds[i], { no: i + 1, of, ...v }); rs.push(r); if (o.save) o.save(rs);
    const n = stand(); await reveal(rds[i], r, { no: i + 1, of, t: n.t, total: n.total, vor: v.total, zu: v.zu, next: rds[i + 1] });
  }
  // Schlussbild: zurück zum Löwen, und wenn es noch gereicht hat, wächst das Stadion ein letztes Mal
  if (szene === 'flug') { const id = show('<main class="game"></main>'), z = stand().zu; ansicht = 'spiel'; W.setze({ erregt: 0 }); await W.fahrt(.3 + Math.min(.6, Math.abs(W.cz - R.HEIM) * .012), hoehe * .4, hoehe * .8, 11, R.HEIM); if (id !== run) return NIE; R.leer(); if (W.stufeVon(z) > W.stufe) await wachse(z); if (id !== run) return NIE; }
  return rs;
}
const roundList = (rds, rs) => `<div class="cmp">${rds.map((d, i) => { const r = rs[i], t = tierOf(d, r); return `<section><p>${esc(d.m != null ? mapQ(d.m) : qText(d.q))}</p><div class="ln" style="--c:var(--t${t})"><span class="p">${T[t].pts}</span><strong>${esc(d.m != null ? (r.km == null ? L.none : `${zahl(r.km)} km, ${mPlace(d.m)}`) : r.i == null ? L.none : nm(G.Q[d.q].a[r.i]))}</strong></div></section>`; }).join('')}</div>`;
const verdict = f => L.resT[f < .18 ? 0 : f < .36 ? 1 : f < .54 ? 2 : f < .72 ? 3 : 4];
async function copy(text, btn, out) {
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { try { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch {} }
  if (ok) ton('ok'); out.textContent = ok ? L.copied : L.copyF; btn.focus();
}

// ---------- Ergebnis
/** Das Spielfeld von oben: eine Bahn pro Runde, jeder Ball liegt so weit vorn, wie er geflogen ist */
function platzbild(c, ts) {
  const w = c.width = Math.max(120, Math.floor(c.clientWidth / W.S)), h = c.height = 128, x = c.getContext('2d'), n = ts.length, b = w / n, y = p => Math.round(h - 12 - p * (h - 40) / 100), A = KK_ATLAS, bild = KK_WELT.atlas;
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#3f9a3c' : '#4aa843'; x.fillRect(0, i * 10, w, 10); } x.fillStyle = 'rgba(242,248,234,.5)';
  for (const p of [10, 15, 30, 60, 85]) for (let i = 0; i < w; i += 4) x.fillRect(i, y(p), 2, 1); x.fillStyle = '#f2f8ea'; x.fillRect(0, y(0), w, 1); x.fillRect(0, y(100), w, 1);
  ts.forEach((t, i) => { const m = Math.round(b * (i + .5)), z = y(T[t].pts), q = A[`t${t}b_0`]; if (t) { x.fillStyle = getComputedStyle(wurzel).getPropertyValue('--t' + t); for (let k = y(0) - 2; k > z; k -= 3) x.fillRect(m - 1, k - 1, 2, 2); } x.drawImage(bild, q[0], q[1], q[2], q[3], m - q[4], z - q[5] + (t ? 2 : 9), q[2], q[3]); });
}
/** o: kopf, rds, rs, neu (gerade gespielt), knoepfe, nach */
async function ergebnis(o) {
  const p = sumUp(o.rds, o.rs), of = o.rds.length, f = p / of / 100, z = zuVon(p, of), ts = o.rds.map((d, i) => tierOf(d, o.rs[i])), frisch = o.neu && !calm(); halt();
  const id = show(`<main class="seite"><div class="innen">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt total runter">${o.kopf ? `<p>${o.kopf}</p>` : ''}<p class="n">${frisch ? 0 : p}</p><p>${L.pts}, ${tore(o.rds, o.rs)}</p><h2>${verdict(f)}</h2></section><div class="luft"></div><div class="row mitte">${o.knoepfe}</div>
  <section class="tafel"><h3>${L.stadion(L.stufen[W.stufeVon(z)])}</h3><p>${L.zuL(zahl(z), esc(fakt(-1, z)))}</p><canvas class="log" role="img" aria-label="${L.verlauf}: ${ts.map(t => T[t].pts).join(', ')}"></canvas><p class="soft">${L.verlauf}</p></section>${o.nach || ''}<section class="tafel"><h3>${L.details}</h3>${roundList(o.rds, o.rs)}</section></div></main>`);
  szene = 'pose'; W.setze({ zu: z, zeit: 3, erregt: 0 }); stufeZeigen(); R.pose(f >= .72 ? 'gold' : f >= .36 ? 'jubel' : f >= .18 ? 'winken' : 'traurig'); sicht('seite'); platzbild($('.log'), ts); quit(); kulisse(W.stufe, .45);
  if (!frisch) return; const n = $('.total .n'); let alt = -1; await W.animiere(.5 + 1.3 * Math.min(1, p / 500), u => { const v = Math.round(p * (1 - (1 - u) ** 2)); n.textContent = v; const s = Math.floor(v / 12); if (s !== alt) { alt = s; ton('zaehl', u); } }); if (id !== run) return;
  ton('schluss', f); if (f >= .36) { W.setze({ erregt: Math.min(1, f + .2) }); R.konfetti(f >= .72 ? 220 : 90); for (let i = 0; i < (f >= .72 ? 7 : 3); i++) { R.rakete(); await W.warte(.35); if (id !== run) return; } }
}
const teilen = text => `<button class="btn big" id="sh">${B.zeichen('kopie')}${text}</button><span id="cp" role="status"></span>`;

// ---------- Spieltag
async function playDaily(n) {
  const rds = G.daily(n), d = store.get(tagKey(n), { r: [] }), rs = await series(rds, { have: d.r, save: r => store.set(tagKey(n), { r }) });
  const t = store.get('tage', {}); t[n] = sumUp(rds, rs); store.set('tage', t); dailyResult(n, true);
}
const SQ = ['⬛', '🟩', '🚩', '🟦', '🟧', '🟪', '⚽'];
function dailyResult(n, neu) {
  const rds = G.daily(n), rs = store.get(tagKey(n)).r, p = sumUp(rds, rs), t = store.get('tage', {}); if (!(n in t)) { t[n] = p; store.set('tage', t); } const st = stats();
  const text = `${L.shareT(n, p, tore(rds, rs))}\n${rds.map((d, i) => SQ[tierOf(d, rs[i])]).join('')}${SHARE ? '\n' + SHARE : ''}`;
  ergebnis({ kopf: `${L.daily} ${n}`, rds, rs, neu, knoepfe: teilen(L.share), nach: `<section class="tafel"><div class="stats"><span><b>${st.streak || 1}</b>${L.streak(st.streak || 1)}</span><span><b>${Math.max(st.best, p)}</b>${L.bestS}</span><span><b>${st.n || 1}</b>${L.played(st.n || 1)}</span></div><div class="code">${esc(text)}</div></section>` });
  on('#sh', e => copy(text, e.currentTarget, $('#cp')));
}

// ---------- Menüs über dem leeren Stadion
function menue(bild, titel, html) {
  halt(); const id = show(`<main class="seite matt"><div class="innen">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt runter"><div class="titel">${bild != null ? B.fig(`bild${bild}_0`) : ''}<h2>${titel}</h2></div>${html}</section></div></main>`); if (szene !== 'menue') { szene = 'menue'; R.leer(); if (W.stufe < 3) W.setze({ zu: 45000, zeit: tageszeit() }); stufeZeigen(); } ansicht = 'seite'; W.blick(hoehe * .42, hoehe * .8); quit(); kulisse(W.stufe, .3); return id;
}
function trainMenu() {
  let c = store.get('themen2', Object.keys(L.cats));
  menue(4, L.train, `<p class="lead">${L.trainD}</p><h3>${L.catsAll}</h3><div class="chips">${Object.entries(L.cats).map(([k, v]) => `<button data-c="${k}" aria-pressed="${c.includes(k)}">${v}</button>`).join('')}</div><button class="btn big" id="go">${L.start}</button>`); $('#go').disabled = !c.length;
  on('[data-c]', e => { ton('ok'); const k = e.currentTarget.dataset.c; c = c.includes(k) ? c.filter(x => x !== k) : [...c, k]; e.currentTarget.setAttribute('aria-pressed', c.includes(k)); $('#go').disabled = !c.length; store.set('themen2', c); });
  on('#go', () => c.length && solo(() => G.mix(KK.newSeed(), 5, c)));
}
const playMap = () => solo(() => G.maps(KK.newSeed(), 8));
async function solo(make) { const rds = make(), rs = await series(rds); ergebnis({ rds, rs, neu: true, knoepfe: `<button class="btn big" id="ag">${L.again}</button>` }); on('#ag', () => solo(make)); }

// ---------- Fernduell
const duelRds = G.duell;
function duelMenu(err) {
  menue(0, L.duel, `<p class="lead">${L.duelFromD}</p><h3>${L.duelNew}</h3><p>${L.duelNewD}</p><form id="f1"><label for="nm">${L.name}</label><input type="text" id="nm" maxlength="14" value="${esc(store.get('name', ''))}" autocomplete="off"><button class="btn">${L.start}</button></form><hr><h3>${L.duelJoin}</h3><p>${L.duelJoinD}</p><form id="f2"><label for="cd">${L.duelCode}</label><input type="text" id="cd" autocomplete="off"><p class="msg" role="status">${err === true ? L.duelBad : ''}</p><button class="btn sec">${L.duelJoin}</button></form>`);
  on('#f1', e => { e.preventDefault(); const n = $('#nm').value.trim() || L.you; store.set('name', n); duelPlay(KK.newSeed(), n, null); }, 'submit');
  on('#f2', e => { e.preventDefault(); const c = KK.decode($('#cd').value); if (!c) { ton('falsch'); $('.msg').textContent = L.duelBad; return shake($('#f2')); } duelOpen(c); }, 'submit');
}
function duelOpen(c) {
  const mine = store.get('duelle', {})[c.seed];
  if (mine) { if (KK.encode(c.seed, mine.ans, mine.name) === c.code) return duelSend(c.seed, mine, true); return duelResult(c.seed, mine, c, false); }
  menue(0, L.duelFrom(esc(c.name)), `<p class="lead">${L.duelFromD}</p><form><label for="nm">${L.name}</label><input type="text" id="nm" maxlength="14" value="${esc(store.get('name', ''))}" autocomplete="off"><button class="btn big">${L.duelJoin}</button></form>`);
  on('form', e => { e.preventDefault(); const n = $('#nm').value.trim() || L.you; store.set('name', n); duelPlay(c.seed, n, c); }, 'submit');
}
async function duelPlay(seed, name, foe) {
  const rs = await series(duelRds(seed)), me = { name, ans: rs.map(r => r.i) };
  const d = store.get('duelle', {}); d[seed] = me; store.set('duelle', d); foe ? duelResult(seed, me, foe, true) : duelSend(seed, me);
}
const duelText = (seed, me, key) => { const p = duelRds(seed).reduce((s, d, i) => s + ptsOf(d, { i: me.ans[i] }), 0), c = KK.encode(seed, me.ans, me.name); return { p, text: `${L[key](me.name, p)}\n${SHARE ? SHARE + '#' + c + '\n' : ''}${L.codeL}\n${c}` }; };
function duelSend(seed, me, own) {
  const { p, text } = duelText(seed, me, 'duelMsg'); halt();
  show(`<main class="seite"><div class="innen">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt total runter"><p>${L.duel}</p><p class="n">${p}</p><p>${L.pts}</p><p class="lead">${own ? L.duelOwn : L.duelSendD}</p></section><div class="luft"></div><div class="row mitte">${teilen(L.duelSend)}</div><section class="tafel"><div class="code">${esc(text)}</div></section></div></main>`);
  szene = 'pose'; W.setze({ zu: zuVon(p, 5), zeit: 3, erregt: 0 }); stufeZeigen(); R.pose('winken'); sicht('seite'); quit(); kulisse(W.stufe, .4); if (!own) ton('schluss', p / 500); on('#sh', e => copy(text, e.currentTarget, $('#cp')));
}
function duelResult(seed, me, foe, reply) {
  const rds = duelRds(seed); let a = 0, b = 0;
  const rows = rds.map((d, i) => { const x = me.ans[i], y = foe.ans[i], ok = v => v != null && v < G.Q[d.q].a.length ? v : null, X = ok(x), Y = ok(y), same = X != null && X === Y, h = same ? .5 : 1, pa = T[G.tier(d.q, X)].pts * h, pb = T[G.tier(d.q, Y)].pts * h; a += pa; b += pb;
    const l = (n, v, p) => `<div class="ln" style="--c:var(--t${G.tier(d.q, v)})"><span class="p">${p}</span><span><strong>${v == null ? L.none : esc(nm(G.Q[d.q].a[v]))}</strong><small>${esc(n)}${same ? ', ' + L.same : ''}</small></span></div>`;
    return `<section><p>${esc(qText(d.q))}</p>${l(me.name, X, pa)}${l(foe.name, Y, pb)}</section>`; }).join('');
  const { text } = duelText(seed, me, 'duelMsg2'); halt();
  show(`<main class="seite"><div class="innen">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt total runter"><h2>${a === b ? L.draw : L.win(esc(a > b ? me.name : foe.name))}</h2><div class="vs"><div class="${a > b ? 'w' : ''}"><b>${a}</b>${esc(me.name)}</div><div class="${b > a ? 'w' : ''}"><b>${b}</b>${esc(foe.name)}</div></div></section><div class="luft"></div>
  ${reply ? `<div class="row mitte">${teilen(L.duelReply)}</div><section class="tafel"><p>${L.duelReplyD(esc(foe.name))}</p><div class="code">${esc(text)}</div></section>` : ''}<section class="tafel"><h3>${L.details}</h3><div class="cmp">${rows}</div></section></div></main>`);
  szene = 'pose'; W.setze({ zu: zuVon(a, 5), zeit: 3, erregt: 0 }); stufeZeigen(); R.pose(a > b ? 'jubel' : a === b ? 'winken' : 'traurig'); sicht('seite'); quit(); kulisse(W.stufe, .4); if (reply) { ton('schluss', a / 500); if (a > b) R.konfetti(120); } on('#sh', e => copy(text, e.currentTarget, $('#cp')));
}

// ---------- Mehrere an einem Gerät
function crew(mode, min, max) {
  let ps = store.get('runde', ['', '']).slice(0, max); while (ps.length < min) ps.push('');
  const draw = foc => {
    menue(mode === 'ball' ? 2 : 1, L[mode], `<p class="lead">${mode === 'ball' ? L.ballRule : L.partyD}</p><form><div class="names">${ps.map((p, i) => `<div>${B.kopf(i)}<input type="text" id="p${i}" aria-label="${L.player(i + 1)}" placeholder="${L.player(i + 1)}" maxlength="14" value="${esc(p)}" autocomplete="off">${ps.length > min ? `<button type="button" class="x" data-x="${i}" aria-label="${L.delP}: ${L.player(i + 1)}">${B.zeichen('weg')}</button>` : ''}</div>`).join('')}</div><div class="row">${ps.length < max ? `<button type="button" class="btn sec" id="add">${L.addP}</button>` : ''}<button class="btn">${L.start}</button></div></form>`);
    const read = () => { ps = ps.map((_, i) => $('#p' + i).value.trim()); };
    on('#add', () => { ton('ok'); read(); ps.push(''); draw(ps.length - 1); }); on('[data-x]', e => { read(); ps.splice(+e.currentTarget.dataset.x, 1); draw(); });
    on('form', e => { e.preventDefault(); read(); store.set('runde', ps); const seen = {}; const names = ps.map((p, i) => { p = p || L.player(i + 1); seen[p] = (seen[p] || 0) + 1; return seen[p] > 1 ? p + ' ' + seen[p] : p; }); (mode === 'ball' ? hotBall : table)(names); }, 'submit');
    if (foc != null) $('#p' + foc).focus();
  }; draw();
}
const hand = (n, sub, btn, extra = '', art = 'winken', klick) => new Promise(r => {
  halt(); show(`<main class="gabe">${kopfzeile('hm', L.leave, 'zu')}<section class="tafel haengt runter"><h2>${esc(n)}</h2><p class="lead">${sub}</p>${extra}<button class="btn big" id="ok">${btn}</button></section></main>`);
  szene = 'pose'; W.setze({ zu: Math.max(45000, W.stufeZu), erregt: 0 }); stufeZeigen(); R.pose(art, beiseite()); sicht('gabe'); quit(); const b = $('#ok'); b.onclick = () => { ton('ok'); if (klick) klick(); r(); }; b.focus({ preventScroll: true });
});
const rank = (names, val, unit) => `<ol class="table">${names.map((n, i) => [n, val[i], i]).sort((a, b) => b[1] - a[1]).map(([n, v, i]) => [n, v, 1 + val.filter(x => x > v).length, i]).map(([n, v, r, i]) => `<li class="${r === 1 ? 'top1' : ''}"><b>${r}</b>${B.kopf(i)}<span>${esc(n)}</span><b>${v}${unit || ''}</b></li>`).join('')}</ol>`;
async function table(names) {
  const rds = G.mix(KK.newSeed(), 5), sum = names.map(() => 0), of = rds.length;
  for (let i = 0; i < of; i++) {
    const q = rds[i].q, an = [], o = { no: i + 1, of, zu: 45000 };
    for (let k = 0; k < names.length; k++) { const p = (k + i) % names.length; await hand(L.pass(names[p]), L.passD, L.passGo, '', 'winken', () => huelle({ ...o, who: names[p] })); an[p] = (await askQ(q, { ...o, who: names[p] })).i; }
    const row = names.map((n, p) => { const v = an[p], dup = v != null && an.filter(x => x === v).length > 1, t = G.tier(q, v), pt = T[t].pts * (dup ? .5 : 1); sum[p] += pt; return { n, v, dup, t, pt, p }; }).sort((a, b) => b.pt - a.pt), top = row.reduce((a, b) => b.t > a.t ? b : a);
    await hand(L.reveal, L.round(i + 1, of), L.reveal, '', 'steh', () => { show(`<main class="game spiel">${hud({ ...o, who: L.reveal })}</main>`); quit(); }); const id = run; await buehne(o); if (id !== run) return; await flug(top.t, { text: top.v == null ? '' : nm(G.Q[q].a[top.v]), zu: 0, je: 0, vor: 0 }); if (id !== run) return;
    await new Promise(r => { show(`<main class="seite matt"><div class="innen">${kopfzeile('hm', L.leave, 'zu')}<section class="tafel haengt runter"><h2>${esc(qText(q))}</h2><ul class="more">${row.map(x => `<li class="ln" style="--c:var(--t${x.t})"><span class="p">${x.pt}</span><span><strong>${esc(x.n)}: ${x.v == null ? L.none : esc(nm(G.Q[q].a[x.v]))}</strong><small>${L.tiers[x.t]}${x.dup ? ', ' + L.same : ''}${x.v != null && det(q, x.v) ? ', ' + esc(det(q, x.v)) : ''}</small></span></li>`).join('')}</ul></section><section class="tafel"><h3>${i === of - 1 ? L.rank : L.rankM}</h3>${rank(names, sum)}<button class="btn big" id="nx">${i === of - 1 ? L.toRes : L.nextR}</button></section></div></main>`); quit(); $('#nx').onclick = () => { ton('ok'); r(); }; }); szene = 'pose';
  }
  const m = Math.max(...sum), w = names.filter((_, i) => sum[i] === m); sieger(w.length > 1 ? L.draw : L.win(esc(w[0])), rank(names, sum), m / 500, () => table(names));
}
function sieger(titel, html, f, nochmal) {
  halt(); show(`<main class="seite"><div class="innen">${kopfzeile('hm', L.home, 'heim')}<section class="tafel haengt total runter"><h2>${titel}</h2>${html}</section><div class="luft"></div><div class="row mitte"><button class="btn big" id="ag">${L.again}</button></div></div></main>`);
  szene = 'pose'; W.setze({ zeit: 3, erregt: .6 }); R.pose('jubel'); sicht('seite'); quit(); ton('schluss', f); R.konfetti(140); on('#ag', nochmal);
}
async function hotBall(names) {
  const life = names.map(() => 3), qs = KK.shuffle(G.Q.map((_, i) => i).filter(i => G.Q[i].a.length >= 40), Math.random); let at = 0, k = 0;
  const alive = () => life.filter(x => x > 0).length, step = i => { do i = (i + 1) % names.length; while (life[i] <= 0); return i; };
  const lv = n => `<span class="lives" role="img" aria-label="${L.lives(n)}">${[0, 1, 2].map(i => B.zeichen('herz', 'var(--s)', i < n ? '' : 'aus')).join('')}</span>`;
  const rahmen = () => { show(`<main class="game spiel heiss" data-huelle="1"><header class="hud"><button class="x" id="quit" aria-label="${L.leave}">${B.zeichen('zu')}</button><span class="wert l"><b class="rd" id="who"></b></span>${tonKnopf()}</header><section class="frage tafel haengt" hidden><h2 id="q"></h2></section><div class="reihe"><div class="crew" style="--n:${names.length};--m:${names.length > 4 ? Math.ceil(names.length / 2) : names.length}">${names.map((n, i) => `<div data-i="${i}">${B.spieler(i)}${B.kopf(i)}<span>${esc(n)}</span>${lv(life[i])}</div>`).join('')}</div><span class="bombe" hidden>${B.fig('bk2')}</span></div><div class="dock"><div class="zeile"><p class="msg" role="status"></p></div><div class="saidl"></div>${eingabe()}</div></main>`); quit(); on('form', e => e.preventDefault(), 'submit'); $('#a').focus({ preventScroll: true }); };
  await hand(L.ball, L.ballRule, L.ballStart, '', 'steh', rahmen);
  while (alive() > 1) {
    const q = qs[k++ % qs.length], used = new Map(); vorbereitet(); const id = run; R.leer(); szene = 'menue'; ansicht = 'spiel'; W.setze({ zu: 90000, zeit: 3, erregt: .1 }); stufeZeigen(); sicht(); kulisse(4, .5);
    const loser = await new Promise(res => {
      const f = $('.frage'), a = $('#a'), msg = $('.msg'), bo = $('.bombe'); let end = performance.now() + 16000 + Math.random() * 26000; f.hidden = false; f.classList.add('runter'); $('#q').textContent = qText(q); einpassen(); ton('frage'); bo.hidden = false;
      const ort = i => { const e = $$(`[data-i="${i}"] .fig`).find(x => x.offsetWidth).getBoundingClientRect(), r = $('.reihe').getBoundingClientRect(); return [e.left - r.left + e.width / 2 - bo.offsetWidth / 2, e.top - r.top - bo.offsetHeight + (wurzel.classList.contains('eng') ? 12 : 3) * W.S]; }; let wo = ort(at);
      const setz = (x, y) => { bo.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`; }, wurf = i => { const a0 = wo, b0 = wo = ort(i), h = 40 * W.S; W.animiere(.34, u => { setz(W.lerp(a0[0], b0[0], u), W.lerp(a0[1], b0[1], u) - 4 * h * u * (1 - u) * .7); }, 'wurf'); };
      const draw = () => { $$('.crew>div').forEach((e, i) => { e.className = (i === at ? 'on ' : '') + (life[i] ? '' : 'dead'); }); $('#who').textContent = L.ballT(names[at]); $('.saidl').innerHTML = [...used.keys()].reverse().map(i => `<span>${esc(nm(G.Q[q].a[i]))}</span>`).join(''); a.value = ''; a.focus({ preventScroll: true }); }; draw(); setz(...wo); nachFenster = () => setz(...(wo = ort(at)));
      (function f() { if (id !== run) return; const left = end - performance.now(); if (left <= 0) return res(at); ton('zuender', left / 30000); bo.classList.toggle('groß'); setTimeout(f, Math.min(620, left)); })();
      on('form', () => { if (id !== run) return; const m = G.match(q, a.value); if (m.i == null || used.has(m.i)) { ton('falsch'); msg.textContent = m.i != null ? L.usedA(nm(G.Q[q].a[m.i])) : m.known != null && !G.Q[q].o ? L.known(nm(m.known)) : a.value.trim() ? L.unk : ''; shake($('form')); a.select(); return; }
        ton('kick'); used.set(m.i, at); msg.textContent = ''; at = step(at); end = Math.max(end, performance.now() + 6000); draw(); wurf(at); }, 'submit');
    });
    life[loser]--; ton('boom'); W.blitz('#ffb050', .8); W.ruck(9); $('.bombe').hidden = true; const e = $$(`[data-i="${loser}"] .fig`).find(x => x.offsetWidth).getBoundingClientRect(); W.funken(70, i => { const w = i / 70 * Math.PI * 2, v = 40 + Math.random() * 110; return { x: (e.left + e.width / 2) / W.S, y: (e.top + e.height / 2) / W.S, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 30, g: 150, l: .5 + Math.random() * .6, a: 3, w: 2, h: 2, f: ['#ffc928', '#ff9a2b', '#ff4b52', '#fff4dc'][i % 4] }; });
    if (document.activeElement) document.activeElement.blur(); await W.warte(.9); if (id !== run) return; const ex = [...G.Q[q].a.keys()].filter(i => !used.has(i)).slice(0, 3).map(i => nm(G.Q[q].a[i])).join(', ');
    if (alive() > 1) { await hand(L.boom(names[loser]), life[loser] ? `${L.boomD} ${L.lives(life[loser])}.` : L.out + '.', L.ballGo, `<p class="soft">${L.topA(esc(ex))}</p>`, 'traurig', rahmen); at = life[loser] ? loser : step(loser); }
  }
  const w = life.findIndex(x => x > 0); sieger(L.ballWin(esc(names[w])), `<p>${lv(life[w])}</p>`, .7, () => hotBall(names));
}

// ---------- Werkstatt: alles ansehen und ausprobieren (Bedienung nur auf Deutsch)
function lab() {
  let q = 0; const off = +store.get('versatz', 0), n = dayNo();
  menue(null, 'Werkstatt', `<p class="lead">Hier siehst du jede Frage mit allen Antworten. Achtung, das verrät Lösungen.</p>
  <div class="box"><h3>Spieltage</h3><p class="soft">Heute ist Spieltag ${n}${off ? ` (${off} Tage vorgestellt)` : ''}.</p><div class="row"><button class="btn sec" id="plus">Einen Tag vor</button><button class="btn sec" id="null">Zurück auf heute</button><button class="btn sec" id="neu">Diesen Spieltag neu spielen</button></div><ol class="punkte">${G.daily(n).map(d => `<li>${esc(d.m != null ? mapQ(d.m) + ' (' + mPlace(d.m) + ')' : qText(d.q))}</li>`).join('')}</ol></div>
  <div class="box"><h3>Angriffe ansehen</h3><div class="row">${[0, 1, 2, 3, 4, 5, 6].map(t => `<button class="btn sec" data-t="${t}">${T[t].pts}</button>`).join('')}</div></div>
  <div class="box"><h3>Fragen</h3><label for="wahl">Frage wählen</label><select id="wahl">${G.Q.map((x, i) => `<option value="${i}">${esc(x.de)}</option>`).join('')}</select><label for="probe">Antwort testen</label><input type="text" id="probe" autocomplete="off"><p class="msg" role="status"></p><div id="liste" class="cmp"></div></div>
  <div class="box"><h3>Balance</h3><p class="soft">Drei erfundene Fan-Typen spielen je 1.000 Spieltage.</p><button class="btn sec" id="bots">Simulation starten</button><div id="bo" class="cmp"></div></div>`);
  on('#plus', () => { store.set('versatz', off + 1); lab(); }); on('#null', () => { store.set('versatz', 0); lab(); });
  on('#neu', () => { store.set(tagKey(n), { r: [] }); const t = store.get('tage', {}); delete t[n]; store.set('tage', t); playDaily(n); });
  on('[data-t]', async e => { const t = +e.currentTarget.dataset.t, o = { no: 4, of: 7, zu: 60000, total: 0, t: [] }; show(`<main class="game spiel">${hud(o)}</main>`); quit(); const id = run; await buehne(o); await flug(t, { text: 'Testantwort', zu: 60000, je: 250, vor: 0 }); await W.warte(1.5); if (id === run) lab(); });
  const list = () => { const Q = G.Q[q]; $('#liste').innerHTML = `<p class="soft">${Q.a.length} Antworten. Quelle: ${esc(Q.s || '')}</p>` + [1, 2, 3, 4, 5, 6].map(t => { const A = Q.a.map((_, i) => i).filter(i => G.tier(q, i) === t); return A.length ? `<div class="ln" style="--c:var(--t${t})"><span class="p">${T[t].pts}</span><span><strong>${L.tiers[t]} (${A.length})</strong><small>${A.slice(0, 160).map(i => { const p = G.prob(q, i) * 100; return esc(nm(Q.a[i])) + (p >= .1 ? ` ${p.toFixed(1).replace('.', ',')} %` : ''); }).join(', ')}${A.length > 160 ? ` und ${A.length - 160} weitere` : ''}</small></span></div>` : ''; }).join(''); };
  on('#wahl', e => { q = +e.target.value; list(); $('#probe').value = ''; $('.msg').textContent = ''; }, 'change'); list();
  on('#probe', e => { const v = e.target.value; const m = G.match(q, v); $('.msg').textContent = !v.trim() ? '' : m.i != null ? `${nm(G.Q[q].a[m.i])}: ${T[G.tier(q, m.i)].pts} Punkte, ${L.tiers[G.tier(q, m.i)]}${m.fuzzy ? ' (Tippfehler verziehen)' : ''}` : m.known != null ? L.known(nm(m.known)) : 'Keine Antwort erkannt.'; }, 'input');
  on('#bots', () => { const r = Math.random; $('#bo').innerHTML = [['Gelegenheitsfan', 1, .22, 420], ['Sportschau-Stammgast', .75, .1, 220], ['Nerd', .45, .05, 90]].map(([nme, pw, miss, kd]) => { const V = {}, s = []; for (let k = 0; k < 1000; k++) { let p = 0; for (const d of G.daily(1 + k % 200)) { if (d.m != null) { p += T[KK.mapTier(-Math.log(1 - r()) * kd)].pts; continue; } if (r() < miss) continue; const w = V[d.q] || (V[d.q] = (() => { let c = 0; return G.Q[d.q].a.map((_, i) => c += Math.max(G.prob(d.q, i), 2e-6) ** pw); })()); const x = r() * w[w.length - 1]; p += T[G.tier(d.q, w.findIndex(v => v >= x))].pts; } s.push(p); } s.sort((a, b) => a - b); return `<div class="ln" style="--c:var(--gold)"><span class="p">${s[500]}</span><span><strong>${nme}</strong><small>Mittlerer Punktestand. Neun von zehn Spieltagen liegen unter ${s[900]} Punkten.</small></span></div>`; }).join(''); });
}

// ---------- Anpfiff
function route() { const c = KK.decode(location.hash); if (c) return duelOpen(c); if (location.hash === '#werkstatt') return lab(); home(); }
(async () => {
  wurzel.lang = R.sprache = lang; $('.boot').textContent = L.laden; W.setzeRuhe(calm()); ruhe.addEventListener('change', () => W.setzeRuhe(calm()));
  await W.init(document.getElementById('welt')); await Promise.race([Promise.all(['15px J15', '20px J20', '25px J25', '10px J10'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  fenster(); route(); const v = window.visualViewport || window; v.addEventListener('resize', fenster); v.addEventListener('scroll', fenster); addEventListener('resize', fenster);
  addEventListener('hashchange', () => { if (location.hash) route(); }); document.addEventListener('visibilitychange', () => { W.anhalten(document.hidden); try { KK_TON.pause(document.hidden); } catch {} });
})();
}
