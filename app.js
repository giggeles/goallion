/* Oberfläche. Jede Spielart ist ein Ablauf aus ask() (Frage stellen) und reveal() (Auflösung). */
{
const G = KK.make(KK_DATA), T = KK.TIERS, B = KK_BILD, K = KK_KARTE;
const app = document.getElementById('app'), live = document.getElementById('live');
const SECS = 25;
const SHARE = 'https://giggeles.github.io/kickillion/'; // Adresse für geteilte Texte, bei einem Umzug hier ändern
const mem = {}; // Ersatz, falls der Browser das Speichern verbietet
const store = { get(k, d) { try { const v = localStorage.getItem('kk:' + k) ?? mem[k]; return v ? JSON.parse(v) : d; } catch { return mem[k] ? JSON.parse(mem[k]) : d; } }, set(k, v) { mem[k] = JSON.stringify(v); try { localStorage.setItem('kk:' + k, mem[k]); } catch {} } };
let lang = store.get('lang', (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en');
let L = KK_TEXTE[lang], sound = store.get('ton', true);
let run = 0; // steigt bei jedem Bildschirmwechsel: alte Abläufe hören dann auf
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s, e = app) => e.querySelector(s), $$ = (s, e = app) => [...e.querySelectorAll(s)];
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const say = t => { live.textContent = t; };
const nm = i => G.name(i, lang), qText = q => G.Q[q][lang];
const det = (q, i) => { const d = (G.Q[q].d || [])[i] || ''; const p = d.split('|'); const s = p[lang === 'en' && p[1] ? 1 : 0].replace(/^1 Spiele$/, '1 Spiel').replace(/\b1\.F/g, '1. F'); return lang === 'en' ? s : s.replace(/Bayern Munich/g, 'Bayern München').replace(/Nuremberg/g, 'Nürnberg').replace(/Inter Milan/g, 'Inter Mailand').replace(/AC Milan/g, 'AC Mailand'); };
const tore = (rds, rs) => L.goals(rds.filter((d, i) => tierOf(d, rs[i]) === 6).length);
const S = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];
const today = () => new Date(Date.now() + (+store.get('versatz', 0)) * 864e5);
const dayNo = () => Math.max(1, KK.dayNo(KK.dayKey(today())));

// ---------- Ton
const ton = (n, f) => { if (sound) try { KK_TON.play(n, f); } catch {} };
const tonKnopf = () => `<button class="x" id="mute" aria-pressed="${sound}" aria-label="${L.sound}" title="${sound ? L.soundOn : L.soundOff}">${B.laut(sound)}</button>`;

function show(html, cls = '') { run++; app.className = cls; app.innerHTML = html; scrollTo(0, 0); return run; }
const on = (sel, fn, ev = 'click') => $$(sel).forEach(e => e.addEventListener(ev, fn));

// ---------- Startseite
let tick;
function home() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const n = dayNo(), d = store.get('tag' + KK_DATA.v + ':' + n), st = stats();
  const done = d && d.r.length >= 7;
  show(`<header class="hero"><div class="top"><button id="rules">${L.rules}</button><button id="snd" aria-pressed="${sound}" title="${L.sound}">${sound ? L.soundOn : L.soundOff}</button><button id="lang" lang="${lang === 'de' ? 'en' : 'de'}" aria-label="${L.langL}">${L.lang}</button></div>
  <div class="sky">${B.stadium}</div><div class="turf"></div>
  <div class="dig"><div class="burrow"><div class="hole"></div>${B.mole()}</div><div class="wrap">
   <h1 class="logo" aria-label="Kickillion">${[...'KICKILLION'].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h1>
   <div class="intro"><p class="sub">${L.sub}</p><div class="row"><button class="btn big" id="daily">${done ? L.dailyDone : d && d.r.length ? L.dailyOn(n) : L.dailyGo(n)}</button></div>
   <p class="soft">${done ? `${L.next} <b id="cd"></b>` : L.dailyD}</p>
   ${st.n ? `<div class="stats"><span><b>${st.streak}</b>${L.streak}</span><span><b>${st.best}</b>${L.bestS}</span><span><b>${st.n}</b>${L.played}</span></div>` : ''}</div>
  </div></div></header>
  <section class="modes"><div class="wrap"><div class="cham">${['duel', 'party', 'ball', 'map', 'train'].map(m => `<button data-m="${m}">${B.pics[m]}<span><h3>${L[m]}</h3><p>${L[m + 'D']}</p></span></button>`).join('')}</div></div></section>
  <section class="strata" style="background:var(--s4)"><div class="hd"><div class="wrap" style="display:block"><h2>${L.rulesT}</h2><ul class="how"><li>${L.how1}</li><li>${L.how2}</li><li>${L.how3}</li></ul></div></div>
  ${[1, 2, 3, 4, 5, 6].map(t => `<div class="band" style="background:${S[t - 1]}"><div class="wrap"><b style="color:var(--t${t})">${T[t].pts}</b><h3>${L.tiers[t]}</h3><span class="soft">${L.tierD[t]}</span><div aria-hidden="true">${bahn(t)}</div></div></div>`).join('')}</section>
  <footer><div class="wrap"><p>${L.est}</p><p>${L.src}</p></div></footer>`, 'home');
  on('#daily', () => done ? dailyResult(n) : playDaily(n));
  on('#rules', rules); on('#lang', () => { lang = lang === 'de' ? 'en' : 'de'; L = KK_TEXTE[lang]; document.documentElement.lang = lang; store.set('lang', lang); home(); });
  on('#snd', () => { sound = !sound; store.set('ton', sound); ton('ok'); const b = $('#snd'); b.textContent = sound ? L.soundOn : L.soundOff; b.setAttribute('aria-pressed', sound); });
 
  on('[data-m]', e => ({ duel: duelMenu, party: () => crew('party', 2, 6), ball: () => crew('ball', 2, 8), map: playMap, train: trainMenu })[e.currentTarget.dataset.m]());
  clearInterval(tick); if (done) { const f = () => { const c = $('#cd'); if (!c) return clearInterval(tick); if (dayNo() !== n) return home(); const s = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number); const x = 86400 - s[0] * 3600 - s[1] * 60 - s[2]; c.textContent = [x / 3600, x / 60 % 60, x % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); }; f(); tick = setInterval(f, 1000); }
}
function rules() {
  const d = document.createElement('dialog'); d.innerHTML = `<h2>${L.rulesT}</h2><ul style="margin:18px 0">${[L.how1, L.how2, ...L.rulesP].map(x => `<li>${x}</li>`).join('')}</ul><button class="btn">${L.close}</button>`;
  document.body.append(d); d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); d.showModal();
}
function stats() {
  const p = store.get('tage', {}); const ks = Object.keys(p).map(Number).sort((a, b) => a - b); let s = 0, n = dayNo(); if (!(n in p)) n--; while (n in p) { s++; n--; }
  return { n: ks.length, best: Math.max(0, ...Object.values(p)), streak: s };
}

// ---------- Rahmen einer Runde
function frame({ no, of, total, max, who, clock = true, inner, wide }) {
  const f = max ? Math.min(1, total / max) : 0;
  return `<main class="game" style="--bg:${S[Math.min(4, Math.floor(f * 6))]};--d:${f}"><div class="bar"><button class="x" id="quit" aria-label="${L.leave}"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 2 L16 16 M16 2 L2 16" stroke="#fff6ec" stroke-width="3.4" stroke-linecap="round"/></svg></button><span class="rd">${who ? esc(who) + '<br>' : ''}${of ? L.round(no, of) : ''}</span>${total != null ? `<span class="sc">${total} <small>${L.pts}</small></span>` : ''}${tonKnopf()}</div>
  ${clock ? `<div class="clock" role="timer"><i></i>${B.ball()}<span></span></div>` : '<div></div>'}<div class="play ${wide ? 'wide' : ''}">${inner}</div>${!wide ? soil(no || 0) : ''}${max && !wide ? `<div class="gauge" aria-hidden="true"><i></i>${B.ball()}</div>` : ''}</main>`;
}
// Fundstücke im Boden unter der Frage
const FUND = ['boot', 'whistle', 'shirt', 'cup', 'bone', 'flag', 'card', 'ball'];
const soil = n => `<div class="soil" aria-hidden="true">${[0, 3, 5].map((d, i) => B.one(FUND[(n + d) % 8], 'f' + i)).join('')}</div>`;
function timer(id, secs, end, delay) {
  const c = $('.clock'), s = $('span', c); let t0 = performance.now() + delay, stop = false; s.textContent = secs;
  (function f() { if (stop || id !== run) return; const r = Math.min(1, Math.max(0, 1 - (performance.now() - t0) / 1000 / secs)); c.style.setProperty('--r', r); const x = Math.ceil(r * secs); if (s.textContent !== String(x)) { s.textContent = x; if (x <= 5 && x > 0) ton('tick'); } c.classList.toggle('hot', x <= 5); if (r <= 0) { stop = true; ton('aus'); return end(); } setTimeout(f, 50); })();
  return () => { stop = true; };
}
const quit = () => { on('#quit', home); on('#mute', e => { sound = !sound; store.set('ton', sound); ton('ok'); const b = e.currentTarget; b.innerHTML = B.laut(sound); b.title = sound ? L.soundOn : L.soundOff; b.setAttribute('aria-pressed', sound); }); };

/** Frage stellen. Liefert {i} (Position der Antwort oder null) oder bei Karten {lat, lon, km} */
function ask(rd, o) { return rd.m != null ? askMap(rd.m, o) : askQ(rd.q, o); }
function askQ(q, o) {
  return new Promise(res => {
    const id = show(frame({ ...o, inner: `<h2 id="q">${esc(qText(q))}</h2><form autocomplete="off"><input type="text" id="a" aria-labelledby="q" placeholder="${L.ph}" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="60"><button class="btn">${L.send}</button></form><p class="msg" role="status">${L.ready}</p><button class="link" id="pass">${L.giveup}</button>` }));
    ton('frage'); const a = $('#a'), msg = $('.msg'); quit(); a.focus({ preventScroll: true });
    const delay = calm() ? 1500 : Math.min(2600, 900 + qText(q).length * 14);
    setTimeout(() => { if (id === run && msg.textContent === L.ready) msg.textContent = ''; }, delay);
    const fin = r => { halt(); res(r); }; const halt = timer(id, SECS, () => fin({ i: null, why: 'time' }), delay);
    $('form').addEventListener('submit', e => { e.preventDefault(); const t = a.value.trim(); if (!t) return a.focus();
      const m = G.match(q, t); if (m.i != null) { ton('ok'); return fin({ i: m.i, fuzzy: m.fuzzy }); }
      ton('falsch'); msg.textContent = m.known != null ? (G.Q[q].ab ? L.knownAb : L.known)(nm(m.known), G.Q[q].ab) : L.unk; const f = $('form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); a.select(); a.focus(); });
    on('#pass', () => fin({ i: null, why: 'pass' }));
  });
}
// ---------- Karte
const RAD = Math.PI / 180, merc = b => Math.log(Math.tan(Math.PI / 4 + b * RAD / 2)), KX = K.w / ((K.l1 - K.l0) * RAD);
const px = (lat, lon) => [(lon - K.l0) * RAD * KX, (merc(K.b1) - merc(lat)) * KX];
const ll = (x, y) => [(2 * Math.atan(Math.exp(merc(K.b1) - y / KX)) - Math.PI / 2) / RAD, x / KX / RAD + K.l0];
const pin = (x, y, c, u) => `<g transform="translate(${x} ${y}) scale(${u})"><path d="M0 0 C-20 -24 -15 -42 0 -42 S20 -24 0 0Z" fill="${c}" stroke="#1c0c22" stroke-width="2.5"/><circle cy="-27" r="6" fill="#fff6ec"/></g>`;
function mapSvg(box, onTap) {
  box.innerHTML = `<svg class="eu" preserveAspectRatio="xMidYMid slice"><g>${K.p.map(p => `<path class="l" d="${p}"/>`).join('')}</g><g class="pins"></g></svg><div class="zoom"><button type="button" aria-label="${L.zoomIn}">+</button><button type="button" aria-label="${L.zoomOut}">−</button></div>`;
  const svg = $('svg', box); let W = box.clientWidth, H = box.clientHeight, fit = Math.max(K.w / W, 0), v, pins = [];
  const full = Math.max(K.w / W, K.h / H); let s = Math.min(K.w / W, K.h / H), cx = K.w * .41, cy = K.h * .6;
  const draw = () => { s = Math.min(full, Math.max(.12, s)); const w = W * s, h = H * s; cx = w >= K.w ? K.w / 2 : Math.min(K.w - w / 2, Math.max(w / 2, cx)); cy = h >= K.h ? K.h / 2 : Math.min(K.h - h / 2, Math.max(h / 2, cy)); v = [cx - w / 2, cy - h / 2]; svg.setAttribute('viewBox', `${v[0]} ${v[1]} ${w} ${h}`); $('.pins', svg).innerHTML = pins.map(p => (p.line ? `<path d="M${p.line.join(' ')}" stroke="#e8303a" stroke-width="${3 * s}" stroke-dasharray="${8 * s} ${6 * s}"/>` : '') + (p.c ? pin(p.x, p.y, p.c, s) : '')).join(''); };
  const at = e => { const r = box.getBoundingClientRect(); return [v[0] + (e.clientX - r.left) * s, v[1] + (e.clientY - r.top) * s]; };
  const zoom = (f, x = cx, y = cy) => { const o = s; s = Math.min(full, Math.max(.12, s * f)); cx = x + (cx - x) * s / o; cy = y + (cy - y) * s / o; draw(); };
  const P = new Map(); let moved = 0, pinch = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('.zoom')) return; P.set(e.pointerId, e); box.setPointerCapture(e.pointerId); if (P.size === 1) moved = 0; else { moved = 99; pinch = 0; } });
  box.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; P.set(e.pointerId, e);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) { const m = at({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); zoom(pinch / d, m[0], m[1]); } pinch = d; return; }
    moved += Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY); if (moved > 7) { cx -= (e.clientX - o.clientX) * s; cy -= (e.clientY - o.clientY) * s; draw(); } });
  const up = e => { const had = P.delete(e.pointerId); if (had && e.type === 'pointerup' && moved <= 7 && onTap) onTap(...at(e)); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, ...at(e)); }, { passive: false });
  const z = $$('.zoom button', box); z[0].onclick = () => pins[0] ? zoom(1 / 1.7, pins[0].x, pins[0].y) : zoom(1 / 1.7); z[1].onclick = () => zoom(1.7);
  const ro = new ResizeObserver(() => { if (box.clientWidth) { W = box.clientWidth; H = box.clientHeight; draw(); } }); ro.observe(box); draw();
  return { pins(p) { pins = p; draw(); }, fitTo(a, b) { const w = Math.abs(a[0] - b[0]) + 260, h = Math.abs(a[1] - b[1]) + 260; s = Math.max(w / W, h / H); cx = (a[0] + b[0]) / 2; cy = (a[1] + b[1]) / 2; draw(); } };
}
const mName = m => { const x = KK_DATA.m[m]; return lang === 'en' && x[1] || x[0]; }, mPlace = m => { const x = KK_DATA.m[m]; return lang === 'en' && x[6] || x[5]; };
const mapQ = m => (KK_DATA.m[m][7] === 'k' ? L.mapQk : L.mapQg)(mName(m));
function askMap(m, o) {
  return new Promise(res => {
    const x = KK_DATA.m[m];
    const id = show(frame({ ...o, wide: 1, inner: `<h2>${esc(mapQ(m))}</h2><div class="mapbox" id="map"></div><div class="mapgo"><button class="btn" id="here" hidden>${L.here}</button><p class="msg" style="margin:0" role="status">${L.mapHint}</p></div>` })); quit(); ton('frage');
    let g = null; const M = mapSvg($('#map'), (a, b) => { g = [a, b]; M.pins([{ x: a, y: b, c: '#e8303a' }]); $('#here').hidden = false; $('.msg').textContent = ''; });
    const fin = why => { halt(); if (!g) return res({ i: null, why, km: null }); const [lat, lon] = ll(...g); res({ lat, lon, km: Math.round(KK.km(lat, lon, x[2], x[3])) }); };
    const halt = timer(id, SECS, () => fin('time'), 1500); on('#here', () => { ton('ok'); fin(); });
  });
}
const tierOf = (rd, r) => rd.m != null ? (r.km == null ? 0 : KK.mapTier(r.km)) : G.tier(rd.q, r.i);
const ptsOf = (rd, r) => T[tierOf(rd, r)].pts;

// ---------- Passfilm und Auflösung
async function pass(t) {
  const klang = () => ton('p' + T[t].pts);
  if (calm()) return klang();
  await KK_FILM.play(t, { pts: T[t].pts, wort: L.film[t], einheit: L.pts, mole: B.mole('', { beam: 0 }).replace('<svg class="mole ', '<svg x="-62" y="-112" width="120" height="125" class="trainer '), ball: B.ballG, kick: () => ton('kick'), pfosten: () => ton('pfosten'), ziel: klang });
}
const card = (t, x = '') => `<div class="tcard" style="--c:var(--t${t})"><b>${T[t].pts}</b><span>${L.tiers[t]}${x}</span></div>`;
const line = (q, i, t) => `<div class="ln" style="--c:var(--t${t})"><span class="p">${T[t].pts}</span><span><strong>${esc(nm(G.Q[q].a[i]))}</strong><small>${[L.tiers[t], det(q, i)].filter(Boolean).map(esc).join(', ')}</small></span></div>`;
function reveal(rd, r, o) {
  return new Promise(async res => {
    const id0 = run, t = tierOf(rd, r), last = o.no === o.of; await pass(t); if (id0 !== run) return;
    let inner;
    if (rd.m != null) {
      inner = `<div class="rev">${card(t)}<div><p class="q">${esc(mapQ(rd.m))}</p><p class="said">${esc(mPlace(rd.m))}</p><p class="say">${r.km == null ? (r.why === 'time' ? L.time : '') + ' ' + esc(mPlace(rd.m)) + '.' : `${L.kmOff(r.km.toLocaleString(lang), esc(mPlace(rd.m)))} ${L.mapD_[t]}`}</p></div><div class="mapbox go" id="map" style="height:min(44vh,420px)"></div><div class="go"><button class="btn" id="nx">${last ? L.toRes : L.nextR}</button></div></div>`;
    } else {
      const q = rd.q, Q = G.Q[q], p = r.i != null ? Math.round(G.prob(q, r.i) * 100) : 0;
      const b = G.better(q, r.i, KK.rng(KK.hash(Q.id + (r.i ?? 'x')))).slice(-3);
      inner = `<div class="rev">${card(t)}<div><p class="q">${esc(qText(q))}</p><p class="said">${r.i != null ? esc(nm(Q.a[r.i])) : r.why === 'pass' ? L.passed : L.time}</p><p class="say">${r.i != null ? `${L.tierD[t]}<br><span class="soft">${det(q, r.i) ? esc(det(q, r.i)) + '. ' : ''}${L.of100(p)}.</span>` : L.topA(esc(nm(Q.a[0])))}</p></div>
      <div class="more"><h3>${b.length ? L.deeper : L.deepest}</h3>${b.length ? b.map(x => line(q, x.i, x.tier)).join('') : `<p class="soft">${L.topA(esc(nm(Q.a[0])))}</p>`}<p class="small soft" style="margin-top:10px">${L.source(esc(Q.s || ''))}</p></div><div class="go"><button class="btn" id="nx">${last ? L.toRes : L.nextR}</button></div></div>`;
    }
    show(frame({ ...o, clock: false, wide: rd.m != null, inner })); quit(); say(`${T[t].pts} ${L.pts}. ${L.tiers[t]}`);
    if (rd.m != null) { const x = KK_DATA.m[rd.m], b = px(x[2], x[3]), M = mapSvg($('#map')); if (r.km != null) { const a = px(r.lat, r.lon); M.pins([{ line: [a, 'L', b] }, { x: a[0], y: a[1], c: '#e8303a' }, { x: b[0], y: b[1], c: '#ffd726' }]); M.fitTo(a, b); } else { M.pins([{ x: b[0], y: b[1], c: '#ffd726' }]); M.fitTo(b, b); } }
    const n = $('#nx'); n.focus({ preventScroll: true }); n.onclick = res;
  });
}
/** Mehrere Runden nacheinander, optional mit Zwischenspeicher */
async function series(rds, o = {}) {
  const rs = o.have || []; const sum = () => rs.reduce((s, r, i) => s + ptsOf(rds[i], r), 0);
  for (let i = rs.length; i < rds.length; i++) {
    const f = { no: i + 1, of: rds.length, max: rds.length * 100, who: o.who };
    const r = await ask(rds[i], { ...f, total: sum() }); rs.push(r); if (o.save) o.save(rs);
    if (!o.blind) await reveal(rds[i], r, { ...f, total: sum() });
  }
  return rs;
}
// Jede Runde ist ein Pass: je mehr Punkte, desto näher am Tor
const bahn = (t, i = 0) => `<div class="bahn" style="--c:var(--t${t});--p:${T[t].pts / 100};--i:${i}"><i></i>${B.ball()}<b>${T[t].pts}</b></div>`;
const prof = (rds, rs) => `<div class="prof" aria-hidden="true">${rds.map((d, i) => bahn(tierOf(d, rs[i]), i)).join('')}</div>`;
const sumUp = (rds, rs) => rds.reduce((s, d, i) => s + ptsOf(d, rs[i]), 0);
const roundList = (rds, rs) => `<div class="cmp">${rds.map((d, i) => { const r = rs[i], t = tierOf(d, r); return `<section><p>${esc(d.m != null ? mapQ(d.m) : qText(d.q))}</p><div class="ln" style="--c:var(--t${t});padding:0"><span class="p">${T[t].pts}</span><strong>${esc(d.m != null ? (r.km == null ? L.none : `${r.km.toLocaleString(lang)} km`) : r.i == null ? L.none : nm(G.Q[d.q].a[r.i]))}</strong></div></section>`; }).join('')}</div>`;
const verdict = f => L.resT[f < .18 ? 0 : f < .36 ? 1 : f < .54 ? 2 : f < .72 ? 3 : 4];
async function copy(text, btn, out) {
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { try { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch {} }
  out.textContent = ok ? L.copied : L.copyF; btn.focus();
}

// ---------- Spieltag
async function playDaily(n) {
  const rds = G.daily(n), d = store.get('tag' + KK_DATA.v + ':' + n, { r: [] });
  const rs = await series(rds, { have: d.r, save: r => store.set('tag' + KK_DATA.v + ':' + n, { r }) });
  const t = store.get('tage', {}); t[n] = sumUp(rds, rs); store.set('tage', t); dailyResult(n, true);
}
const SQ = ['⬛', '🟩', '🚩', '🟦', '🟧', '🟪', '⚽'];
function dailyResult(n, neu) {
  const rds = G.daily(n), rs = store.get('tag' + KK_DATA.v + ':' + n).r, p = sumUp(rds, rs); const st = stats();
  const t = store.get('tage', {}); if (!(n in t)) { t[n] = p; store.set('tage', t); }
  const text = `${L.shareT(n, p, tore(rds, rs))}\n${rds.map((d, i) => SQ[tierOf(d, rs[i])]).join('')}${SHARE ? '\n' + SHARE : ''}`;
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.home}</button><div class="total"><div><p class="lead" style="margin:0 0 14px">${L.daily} ${n}</p><div class="n">${p}</div></div>${B.mole()}</div><h2>${verdict(p / 700)}</h2><p class="lead" style="margin:0">${p} ${L.pts}, ${tore(rds, rs)}</p>${prof(rds, rs)}
  <div class="row" style="margin-top:22px"><button class="btn big" id="sh">${L.share}</button><span id="cp" role="status"></span></div><div class="code">${esc(text)}</div>
  <div class="stats" style="margin:22px 0"><span><b>${st.streak || 1}</b>${L.streak}</span><span><b>${Math.max(st.best, p)}</b>${L.bestS}</span><span><b>${st.n || 1}</b>${L.played}</span></div>${roundList(rds, rs)}</div></main>`);
  on('#hm', home); on('#sh', e => copy(text, e.currentTarget, $('#cp'))); if (neu) ton('schluss', p / 700);
}

// ---------- Training und Auswärtsfahrt
function trainMenu() {
  let c = store.get('themen', Object.keys(L.cats));
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.back}</button><h2>${L.train}</h2><p class="lead">${L.catsAll}</p><div class="chips">${Object.entries(L.cats).map(([k, v]) => `<button data-c="${k}" aria-pressed="${c.includes(k)}">${v}</button>`).join('')}</div><button class="btn big" id="go">${L.start}</button></div></main>`);
  on('#hm', home); on('[data-c]', e => { const k = e.currentTarget.dataset.c; c = c.includes(k) ? c.filter(x => x !== k) : [...c, k]; e.currentTarget.setAttribute('aria-pressed', c.includes(k)); $('#go').disabled = !c.length; store.set('themen', c); });
  on('#go', () => c.length && solo(() => G.mix(KK.newSeed(), 5, c)));
}
const playMap = () => solo(() => G.maps(KK.newSeed(), 8));
async function solo(make) {
  const rds = make(), rs = await series(rds), p = sumUp(rds, rs);
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.home}</button><div class="total"><div class="n">${p}</div>${B.mole()}</div><h2>${verdict(p / rds.length / 100)}</h2><p class="lead" style="margin:0">${p} ${L.pts}, ${tore(rds, rs)}</p>${prof(rds, rs)}<div class="row" style="margin:22px 0"><button class="btn big" id="ag">${L.again}</button></div>${roundList(rds, rs)}</div></main>`);
  on('#hm', home); on('#ag', () => solo(make)); ton('schluss', p / rds.length / 100);
}

// ---------- Fernduell
const duelRds = s => G.mix('d' + s, 5);
function duelMenu(err) {
  const me = store.get('name', '');
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.back}</button><h2>${L.duel}</h2><p class="lead">${L.duelFromD}</p>
  <div class="box"><h3>${L.duelNew}</h3><p class="soft">${L.duelNewD}</p><form id="f1" style="margin-top:16px"><label for="nm">${L.name}</label><input type="text" id="nm" maxlength="14" value="${esc(me)}" autocomplete="off"><button class="btn" style="margin-top:14px">${L.start}</button></form></div>
  <div class="box"><h3>${L.duelJoin}</h3><p class="soft">${L.duelJoinD}</p><form id="f2" style="margin-top:16px"><label for="cd">${L.duelCode}</label><input type="text" id="cd" autocomplete="off"><p class="msg" role="status">${err === true ? L.duelBad : ''}</p><button class="btn sec">${L.duelJoin}</button></form></div></div></main>`);
  on('#hm', home);
  on('#f1', e => { e.preventDefault(); const n = $('#nm').value.trim() || L.you; store.set('name', n); duelPlay(KK.newSeed(), n, null); }, 'submit');
  on('#f2', e => { e.preventDefault(); const c = KK.decode($('#cd').value); if (!c) return void ($('.msg').textContent = L.duelBad); duelOpen(c); }, 'submit');
}
function duelOpen(c) {
  const mine = store.get('duelle', {})[c.seed];
  if (mine) { if (KK.encode(c.seed, mine.ans, mine.name) === c.code) return duelSend(c.seed, mine, true); return duelResult(c.seed, mine, c, false); }
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.home}</button><h2>${L.duelFrom(esc(c.name))}</h2><p class="lead">${L.duelFromD}</p><form class="box"><label for="nm">${L.name}</label><input type="text" id="nm" maxlength="14" value="${esc(store.get('name', ''))}" autocomplete="off"><button class="btn big" style="margin-top:16px">${L.duelJoin}</button></form></div></main>`);
  on('#hm', home); on('form', e => { e.preventDefault(); const n = $('#nm').value.trim() || L.you; store.set('name', n); duelPlay(c.seed, n, c); }, 'submit');
}
async function duelPlay(seed, name, foe) {
  const rs = await series(duelRds(seed), { who: name, blind: false }); const me = { name, ans: rs.map(r => r.i) };
  const d = store.get('duelle', {}); d[seed] = me; store.set('duelle', d); foe ? duelResult(seed, me, foe, true) : duelSend(seed, me);
}
const duelText = (seed, me, key) => { const p = duelRds(seed).reduce((s, d, i) => s + ptsOf(d, { i: me.ans[i] }), 0), c = KK.encode(seed, me.ans, me.name); return { p, text: `${L[key](me.name, p)}\n${SHARE ? SHARE + '#' + c + '\n' : ''}${L.codeL}\n${c}` }; };
function duelSend(seed, me, own) {
  if (!own) ton('schluss', duelText(seed, me, 'duelMsg').p / 500);
  const { p, text } = duelText(seed, me, 'duelMsg');
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.home}</button><div class="total"><div class="n">${p}</div>${B.mole()}</div><h2>${L.duelSend}</h2><p class="lead">${own ? L.duelOwn : L.duelSendD}</p><div class="row"><button class="btn big" id="sh">${L.duelSend}</button><span id="cp" role="status"></span></div><div class="code">${esc(text)}</div></div></main>`);
  on('#hm', home); on('#sh', e => copy(text, e.currentTarget, $('#cp')));
}
function duelResult(seed, me, foe, reply) {
  const rds = duelRds(seed); let a = 0, b = 0;
  const rows = rds.map((d, i) => { const x = me.ans[i], y = foe.ans[i], ok = v => v != null && v < G.Q[d.q].a.length ? v : null, X = ok(x), Y = ok(y), same = X != null && X === Y, h = same ? .5 : 1, pa = T[G.tier(d.q, X)].pts * h, pb = T[G.tier(d.q, Y)].pts * h; a += pa; b += pb;
    const l = (n, v, p) => `<div class="ln" style="--c:var(--t${G.tier(d.q, v)})"><span class="p">${p}</span><span><strong>${v == null ? L.none : esc(nm(G.Q[d.q].a[v]))}</strong><small>${esc(n)}${same ? ', ' + L.same : ''}</small></span></div>`;
    return `<section><p>${esc(qText(d.q))}</p>${l(me.name, X, pa)}${l(foe.name, Y, pb)}</section>`; }).join('');
  const { text } = duelText(seed, me, 'duelMsg2'); if (reply) ton('schluss', a / 500);
  show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.home}</button><h2>${a === b ? L.draw : L.win(esc(a > b ? me.name : foe.name))}</h2><div class="vs"><div class="${a > b ? 'w' : ''}"><b>${a}</b>${esc(me.name)}</div><div class="${b > a ? 'w' : ''}"><b>${b}</b>${esc(foe.name)}</div></div>
  ${reply ? `<div class="box" style="margin-bottom:20px"><h3>${L.duelReply}</h3><p class="soft">${L.duelReplyD(esc(foe.name))}</p><div class="row" style="margin-top:14px"><button class="btn" id="sh">${L.duelReply}</button><span id="cp" role="status"></span></div><div class="code">${esc(text)}</div></div>` : ''}<div class="cmp">${rows}</div></div></main>`);
  on('#hm', home); on('#sh', e => copy(text, e.currentTarget, $('#cp')));
}

// ---------- Mehrere an einem Gerät
function crew(mode, min, max) {
  let ps = store.get('runde', ['', '']).slice(0, max); while (ps.length < min) ps.push('');
  const draw = foc => {
    show(`<main class="page"><div class="wrap"><button class="link" id="hm">${L.back}</button><h2>${L[mode]}</h2><p class="lead">${mode === 'ball' ? L.ballRule : L.partyD}</p><form><div class="names">${ps.map((p, i) => `<div><input type="text" id="p${i}" aria-label="${L.player(i + 1)}" placeholder="${L.player(i + 1)}" maxlength="14" value="${esc(p)}" autocomplete="off">${ps.length > min ? `<button type="button" class="link" data-x="${i}">${L.delP}</button>` : ''}</div>`).join('')}</div><div class="row">${ps.length < max ? `<button type="button" class="btn sec" id="add">${L.addP}</button>` : ''}<button class="btn">${L.start}</button></div></form></div></main>`);
    const read = () => { ps = ps.map((_, i) => $('#p' + i).value.trim()); };
    on('#hm', home); on('#add', () => { read(); ps.push(''); draw(ps.length - 1); }); on('[data-x]', e => { read(); ps.splice(+e.currentTarget.dataset.x, 1); draw(); });
    on('form', e => { e.preventDefault(); read(); store.set('runde', ps); const seen = {}; const names = ps.map((p, i) => { p = p || L.player(i + 1); seen[p] = (seen[p] || 0) + 1; return seen[p] > 1 ? p + ' ' + seen[p] : p; }); (mode === 'ball' ? hotBall : table)(names); }, 'submit');
    if (foc != null) $('#p' + foc).focus();
  }; draw();
}
const hand = (n, sub, btn, extra = '') => new Promise(r => { show(`<main class="hand">${B.mole()}<h2>${esc(n)}</h2><p class="lead" style="margin:0">${sub}</p>${extra}<button class="btn big" id="ok">${btn}</button><button class="link" id="hm">${L.leave}</button></main>`); on('#hm', home); const b = $('#ok'); b.onclick = r; b.focus({ preventScroll: true }); });
const rank = (names, val, unit) => `<ol class="table">${names.map((n, i) => [n, val[i]]).sort((a, b) => b[1] - a[1]).map(([n, v]) => [n, v, 1 + val.filter(x => x > v).length]).map(([n, v, r]) => `<li class="${r === 1 ? 'top1' : ''}"><b>${r}</b><span>${esc(n)}</span><b>${v}${unit || ''}</b></li>`).join('')}</ol>`;
async function table(names) {
  const rds = G.mix(KK.newSeed(), 5), sum = names.map(() => 0);
  for (let i = 0; i < rds.length; i++) {
    const q = rds[i].q, an = [];
    for (let k = 0; k < names.length; k++) { const p = (k + i) % names.length; await hand(L.pass(names[p]), L.passD, L.passGo); an[p] = (await askQ(q, { no: i + 1, of: rds.length, who: names[p] })).i; }
    const row = names.map((n, p) => { const v = an[p], dup = v != null && an.filter(x => x === v).length > 1, t = G.tier(q, v), pt = T[t].pts * (dup ? .5 : 1); sum[p] += pt; return { n, v, dup, t, pt }; }).sort((a, b) => b.pt - a.pt);
    await hand(L.reveal, L.round(i + 1, rds.length), L.reveal); await pass(row[0].t);
    await new Promise(r => { show(`<main class="page"><div class="wrap"><h2>${esc(qText(q))}</h2><div class="more">${row.map(x => `<div class="ln" style="--c:var(--t${x.t})"><span class="p">${x.pt}</span><span><strong>${esc(x.n)}: ${x.v == null ? L.none : esc(nm(G.Q[q].a[x.v]))}</strong><small>${L.tiers[x.t]}${x.dup ? ', ' + L.same : ''}${x.v != null && det(q, x.v) ? ', ' + esc(det(q, x.v)) : ''}</small></span></div>`).join('')}</div><h3 style="margin-top:26px">${i === rds.length - 1 ? L.rank : L.rankM}</h3>${rank(names, sum)}<button class="btn" id="nx">${i === rds.length - 1 ? L.toRes : L.nextR}</button></div></main>`); $('#nx').onclick = r; });
  }
  const m = Math.max(...sum), w = names.filter((_, i) => sum[i] === m); ton('schluss', m / 500);
  show(`<main class="page"><div class="wrap"><div class="total"><h2>${w.length > 1 ? L.draw : L.win(esc(w[0]))}</h2>${B.mole()}</div>${rank(names, sum)}<div class="row"><button class="btn big" id="ag">${L.again}</button><button class="btn sec" id="hm">${L.home}</button></div></div></main>`);
  on('#hm', home); on('#ag', () => table(names));
}
async function hotBall(names) {
  const life = names.map(() => 3), qs = KK.shuffle(G.Q.map((_, i) => i).filter(i => G.Q[i].a.length >= 40), Math.random); let at = 0, k = 0;
  const alive = () => life.filter(x => x > 0).length, step = i => { do i = (i + 1) % names.length; while (life[i] <= 0); return i; };
  const lv = n => `<span class="lives" aria-label="${L.lives(n)}">${[0, 1, 2].map(i => B.ball(i < n ? '' : 'off')).join('')}</span>`;
  await hand(L.ball, L.ballRule, L.ballStart);
  while (alive() > 1) {
    const q = qs[k++ % qs.length], used = new Map();
    const loser = await new Promise(res => {
      ton('frage'); const id = show(`<main class="game" style="--bg:var(--s2);grid-template-rows:auto 1fr"><div class="bar"><button class="x" id="quit" aria-label="${L.leave}"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 2 L16 16 M16 2 L2 16" stroke="#fff6ec" stroke-width="3.4" stroke-linecap="round"/></svg></button><span class="rd" id="who"></span>${tonKnopf()}</div><div class="play"><div class="crew"></div><div class="hotball">${B.ball()}</div><h2 id="q">${esc(qText(q))}</h2><form autocomplete="off"><input type="text" id="a" aria-labelledby="q" placeholder="${L.ph}" spellcheck="false" autocorrect="off" enterkeyhint="send" maxlength="60"><button class="btn">${L.send}</button></form><p class="msg" role="status"></p><p class="small soft">${L.said}</p><div class="saidl"></div></div></main>`); quit();
      const a = $('#a'), msg = $('.msg'); let end = performance.now() + 16000 + Math.random() * 26000;
      const draw = () => { $('.crew').innerHTML = names.map((n, i) => `<div class="${i === at ? 'on' : ''} ${life[i] ? '' : 'dead'}">${esc(n)}${life[i] ? lv(life[i]) : ''}</div>`).join(''); $('#who').textContent = L.ballT(names[at]); $('.saidl').innerHTML = [...used.keys()].map(i => `<span>${esc(nm(G.Q[q].a[i]))}</span>`).join(''); a.value = ''; a.focus({ preventScroll: true }); }; draw();
      const hb = $('.hotball'); (function f() { if (id !== run) return; const left = end - performance.now(); if (left <= 0) { res(at); return; } ton('tick'); hb.style.animationDuration = '.7s'; setTimeout(f, Math.min(700, left)); })();
      $('form').addEventListener('submit', e => { e.preventDefault(); if (id !== run) return; const m = G.match(q, a.value); if (m.i == null || used.has(m.i)) { ton('falsch'); msg.textContent = m.i != null ? L.usedA(nm(G.Q[q].a[m.i])) : m.known != null ? L.known(nm(m.known)) : a.value.trim() ? L.unk : ''; a.select(); return; }
        ton('ok'); used.set(m.i, at); msg.textContent = ''; at = step(at); end = Math.max(end, performance.now() + 6000); draw(); });
    });
    life[loser]--; ton('boom'); const ex = [...G.Q[q].a.keys()].filter(i => !used.has(i)).slice(0, 3).map(i => nm(G.Q[q].a[i])).join(', ');
    if (alive() > 1) { await hand(L.boom(names[loser]), life[loser] ? `${L.boomD} ${L.lives(life[loser])}.` : L.out + '.', L.ballGo, `<p class="soft">${L.topA(esc(ex))}</p>`); at = life[loser] ? loser : step(loser); }
  }
  const w = life.findIndex(x => x > 0); ton('schluss', .7);
  show(`<main class="hand">${B.mole()}<h2>${L.ballWin(esc(names[w]))}</h2>${lv(life[w])}<div class="row"><button class="btn big" id="ag">${L.again}</button><button class="btn sec" id="hm">${L.home}</button></div></main>`); on('#hm', home); on('#ag', () => hotBall(names));
}

// ---------- Werkstatt: alles ansehen und ausprobieren (Bedienung nur auf Deutsch)
function lab() {
  let q = 0, off = +store.get('versatz', 0);
  show(`<main class="page"><div class="wrap" style="width:min(1100px,100% - 40px)"><button class="link" id="hm">${L.home}</button><h2>Werkstatt</h2><p class="lead">Hier siehst du jede Frage mit allen Antworten. Achtung, das verrät Lösungen.</p>
  <div class="box"><h3>Spieltage</h3><p class="soft">Heute ist Spieltag ${dayNo()}${off ? ` (${off} Tage vorgestellt)` : ''}.</p><div class="row" style="margin-top:12px"><button class="btn sec" id="plus">Einen Tag vor</button><button class="btn sec" id="null">Zurück auf heute</button><button class="btn sec" id="neu">Diesen Spieltag neu spielen</button></div><div id="tage" style="margin-top:14px"></div></div>
  <div class="box"><h3>Fragen</h3><label for="wahl" style="margin-top:12px">Frage wählen</label><select id="wahl" style="width:100%;min-height:52px;font:600 16px var(--body);padding:8px 12px;border-radius:8px;border:0;background:var(--cream);color:var(--ink)">${G.Q.map((x, i) => `<option value="${i}">${esc(x.de)}</option>`).join('')}</select><label for="probe" style="margin-top:16px">Antwort testen</label><input type="text" id="probe" autocomplete="off"><p class="msg" role="status"></p><div id="liste"></div></div>
  <div class="box"><h3>Balance</h3><p class="soft">Drei erfundene Fan-Typen spielen je 1.000 Spieltage.</p><button class="btn sec" id="bots" style="margin-top:12px">Simulation starten</button><div id="bo"></div></div></div></main>`);
  on('#hm', home); const n = dayNo();
  $('#tage').innerHTML = `<ol style="padding-left:22px;margin:0">${G.daily(n).map(d => `<li>${esc(d.m != null ? mapQ(d.m) + ' (' + mPlace(d.m) + ')' : qText(d.q))}</li>`).join('')}</ol>`;
  on('#plus', () => { store.set('versatz', off + 1); lab(); }); on('#null', () => { store.set('versatz', 0); lab(); });
  on('#neu', () => { store.set('tag' + KK_DATA.v + ':' + n, { r: [] }); const t = store.get('tage', {}); delete t[n]; store.set('tage', t); playDaily(n); });
  const list = () => { const Q = G.Q[q]; $('#liste').innerHTML = `<p class="soft">${Q.a.length} Antworten. Quelle: ${esc(Q.s || '')}</p>` + [1, 2, 3, 4, 5, 6].map(t => { const A = Q.a.map((_, i) => i).filter(i => G.tier(q, i) === t); return A.length ? `<div class="ln" style="--c:var(--t${t})"><span class="p">${T[t].pts}</span><span><strong>${L.tiers[t]} (${A.length})</strong><small>${A.slice(0, 160).map(i => { const p = G.prob(q, i) * 100; return esc(nm(Q.a[i])) + (p >= .1 ? ` ${p.toFixed(1).replace('.', ',')} %` : ''); }).join(', ')}${A.length > 160 ? ` und ${A.length - 160} weitere` : ''}</small></span></div>` : ''; }).join(''); };
  on('#wahl', e => { q = +e.target.value; list(); $('#probe').value = ''; $('.msg').textContent = ''; }, 'change'); list();
  on('#probe', e => { const v = e.target.value; const m = G.match(q, v); $('.msg').textContent = !v.trim() ? '' : m.i != null ? `${nm(G.Q[q].a[m.i])}: ${T[G.tier(q, m.i)].pts} Punkte, ${L.tiers[G.tier(q, m.i)]}${m.fuzzy ? ' (Tippfehler verziehen)' : ''}` : m.known != null ? L.known(nm(m.known)) : 'Keine Antwort erkannt.'; }, 'input');
  on('#bots', () => { const r = Math.random; $('#bo').innerHTML = [['Gelegenheitsfan', 1, .22, 420], ['Sportschau-Stammgast', .75, .1, 220], ['Nerd', .45, .05, 90]].map(([nme, pw, miss, kd]) => { const W = {}, s = []; for (let k = 0; k < 1000; k++) { let p = 0; for (const d of G.daily(1 + k % 200)) { if (d.m != null) { p += T[KK.mapTier(-Math.log(1 - r()) * kd)].pts; continue; } if (r() < miss) continue; const w = W[d.q] || (W[d.q] = (() => { let c = 0; return G.Q[d.q].a.map((_, i) => c += Math.max(G.prob(d.q, i), 2e-6) ** pw); })()); const x = r() * w[w.length - 1]; p += T[G.tier(d.q, w.findIndex(v => v >= x))].pts; } s.push(p); } s.sort((a, b) => a - b); return `<div class="ln" style="--c:var(--card)"><span class="p">${s[500]}</span><span><strong>${nme}</strong><small>Mittlerer Punktestand. Neun von zehn Spieltagen liegen unter ${s[900]} Punkten.</small></span></div>`; }).join(''); });
}

document.documentElement.lang = lang;
function route() { const c = KK.decode(location.hash); if (c) return duelOpen(c); if (location.hash === '#werkstatt') return lab(); home(); }
addEventListener('hashchange', () => { if (location.hash) route(); });
route();
}
