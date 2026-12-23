/* Spielregeln ohne Oberfläche: Antworten erkennen, Punkte, Tagesrätsel, Duell-Codes. Läuft im Browser und in Node. */
(function (root) {
  const TR = { 'ø': 'o', 'ł': 'l', 'ß': 'ss', 'đ': 'd', 'ı': 'i', 'æ': 'ae', 'œ': 'oe', 'ð': 'd', 'þ': 'th', 'ə': 'a' };
  function fold(s) {
    return s.toLowerCase().replace(/[øłßđıæœðþə]/g, c => TR[c]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’`´]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/\s+/g, ' ').trim();
  }
  // Abstand mit Buchstabendrehern
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 99;
    let p2, p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let lo = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c.push(v); if (v < lo) lo = v;
      }
      if (lo > max) return 99;
      p2 = p; p = c;
    }
    return p[b.length];
  }
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Stufen: Index 0 = falsch/keine Antwort
  const TIERS = [
    { id: 'aus', pts: 0 }, { id: 'stamm', pts: 10 }, { id: 'abseits', pts: 15 }, { id: 'joker', pts: 30 },
    { id: 'tipp', pts: 60 }, { id: 'scout', pts: 85 }, { id: 'keller', pts: 100 }];
  const STOP = /\b(fc|sv|sc|vfl|vfb|tsv|ac|as|us|cf|cd|ud|sd|rcd|afc|ssc|ssv|fsv|tsg|spvgg|calcio|city|town|united|\d+)\b/g;

  function make(D) {
    const E = D.e, Q = D.q, byId = {}; Q.forEach((q, i) => { byId[q.id] = i; });
    const name = (i, l) => { const e = E[i]; return typeof e === 'string' ? e : (l === 'en' && e[1]) || e[0]; };
    const forms = i => { const e = E[i]; if (typeof e === 'string') return [e]; const o = [e[0]]; if (e[1]) o.push(e[1]); if (e[2]) o.push(...e[2].split('|')); return o; };
    const cache = {};
    function index(qi) {
      if (cache[qi]) return cache[qi];
      const q = Q[qi], full = new Map(), part = new Map();
      const put = (m, k, i) => { if (k.length > 1 && !m.has(k)) m.set(k, i); };
      q.a.forEach((e, i) => { for (const f of forms(e)) put(full, fold(f), i); });
      q.a.forEach((e, i) => {
        for (const f of forms(e)) {
          const t = fold(f).split(' ');
          if (q.k) { if (t.length > 1) { put(part, t[t.length - 1], i); put(part, t.slice(1).join(' '), i); if (t.length > 2) { put(part, t.slice(-2).join(' '), i); put(part, t[0] + ' ' + t[t.length - 1], i); put(part, t.slice(0, 2).join(' '), i); } } }
          else { const s = fold(f).replace(STOP, '').replace(/\s+/g, ' ').trim(); if (s.length > 3) put(part, s, i); }
          put(part, t.join(''), i);
        }
      });
      return cache[qi] = { full, part };
    }
    let glob;
    function known(f) {
      if (!glob) { glob = new Map(); E.forEach((_, i) => { for (const x of forms(i)) { const k = fold(x); if (!glob.has(k)) glob.set(k, i); } }); }
      return glob.has(f) ? glob.get(f) : -1;
    }
    /** Ergebnis: {i} Treffer (Position in q.a), {known} bekannte, aber hier falsche Antwort, {} unbekannt */
    function match(qi, text) {
      const f = fold(text); if (f.length < 2) return {};
      const ix = index(qi);
      if (ix.full.has(f)) return { i: ix.full.get(f) };
      if (ix.part.has(f)) return { i: ix.part.get(f) };
      const g = known(f); if (g >= 0) return { known: g };
      if (f.length < 4) return {};
      const max = f.length < 7 ? 1 : f.length < 12 ? 2 : 3;
      let best = 99, at = -1;
      for (const [m, pen] of [[ix.full, 0], [ix.part, .5]]) for (const [k, i] of m) {
        if (k.length < 4 || (pen && k[0] !== f[0])) continue;
        const lim = pen ? Math.min(max, k.length < 6 ? 1 : 2) : max;
        const d = dist(f, k, lim); if (d > lim) continue;
        if (d + pen < best || (d + pen === best && i < at)) { best = d + pen; at = i; }
      }
      return at >= 0 ? { i: at, fuzzy: true } : {};
    }
    function tier(qi, i) {
      if (i == null || i < 0) return 0;
      const q = Q[qi]; if (q.t && q.t.includes(i)) return 2;
      let t = 0; while (t < 4 && i >= q.b[t]) t++;
      return [1, 3, 4, 5, 6][t];
    }
    const prob = (qi, i) => (Q[qi].p[i] || 0) / 1e5;
    /** je tieferer Stufe ein Beispiel, das man hätte nennen können */
    function better(qi, i, r) {
      const q = Q[qi], my = tier(qi, i), out = [];
      const lims = [0, ...q.b, q.a.length];
      for (let t = 0; t < 5; t++) {
        const T = [1, 3, 4, 5, 6][t]; if (T <= my) continue;
        const c = []; for (let x = lims[t]; x < lims[t + 1]; x++) if (x !== i && tier(qi, x) === T) c.push(x);
        // lieber etwas Bekannteres aus der Stufe: das löst eher ein "Ach, der!" aus
        if (c.length) out.push({ i: c[Math.floor(r() * Math.min(c.length, 8))], tier: T });
      }
      return out;
    }

    // ---- Tagesrätsel
    const CATS = { klub: 'klub', doppel: 'klub', legion: 'markt', transfer: 'markt', turnier: 'turnier', geo: 'geo', laender: 'geo', geburt: 'geburt' };
    const cat = qi => CATS[Q[qi].c];
    const pool = {}; Q.forEach((q, i) => { (pool[q.c] = pool[q.c] || []).push(i); });
    const SLOTS = [['geo'], ['klub'], ['turnier'], null, ['legion', 'transfer'], ['geburt', 'laender'], ['doppel']];
    // Beutel: jede Frage kommt erst wieder, wenn alle anderen ihres Platzes dran waren
    function bag(cs, n, salt) {
      const all = cs.flatMap(c => pool[c]); // feste Reihenfolge, damit sich nichts vor Ablauf des Beutels wiederholt
      return shuffle(all, rng(hash('kk' + salt)))[n % all.length];
    }
    function mapBag(n, salt) { return shuffle(D.m.map((_, i) => i), rng(hash('karte' + salt)))[n % D.m.length]; }
    /** 7 Runden: {q:Index} oder {m:Kartenindex} */
    const daily = n => SLOTS.map((s, i) => s ? { q: bag(s, n, i) } : { m: mapBag(n, 'tag') });
    function mix(seed, n, cats) {
      const r = rng(hash('mix' + seed)); const cs = cats && cats.length ? cats : ['klub', 'markt', 'turnier', 'geo', 'geburt'];
      const order = shuffle(cs, r), used = new Set(), out = [];
      for (let i = 0; out.length < n; i++) {
        const c = order[i % order.length]; const all = Q.map((_, x) => x).filter(x => cat(x) === c && !used.has(x)); if (!all.length) { if (used.size >= Q.length) break; continue; }
        const x = all[Math.floor(r() * all.length)]; used.add(x); out.push({ q: x });
      }
      return out;
    }
    const maps = (seed, n) => shuffle(D.m.map((_, i) => i), rng(hash('gh' + seed))).slice(0, n).map(m => ({ m }));

    return { D, E, Q, byId, name, match, tier, prob, better, daily, mix, maps, cat, index };
  }

  // ---- Karte
  function km(a, b, c, d) { const R = Math.PI / 180, x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }
  const mapTier = d => d <= 40 ? 6 : d <= 90 ? 5 : d <= 180 ? 4 : d <= 350 ? 3 : d <= 700 ? 1 : 0;

  // ---- Datum: Berliner Kalendertag, Spieltag 1 = 23.12.2026
  const dayKey = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const dayNo = key => Math.round((Date.parse(key + 'T00:00:00Z') - Date.UTC(2026, 11, 22)) / 864e5);

  // ---- Duell-Code: k1-<seed>-<antworten>-<name>-<prüfziffer>
  const PRUEF = '0123456789abcdefghijklmnopqrstuvwxyz';
  const check = s => PRUEF[hash(s) % 36];
  const clean = n => n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFKD').replace(/[^a-z0-9]/g, '').slice(0, 14) || 'anonym';
  function encode(seed, ans, nm) {
    const r = rng(hash('x' + seed));
    const a = ans.map(v => (((v == null ? 0 : v + 1) ^ Math.floor(r() * 4096)) >>> 0).toString(36).padStart(3, '0')).join('');
    const s = `k1-${seed}-${a}-${clean(nm)}`; return s + '-' + check(s);
  }
  function decode(text) {
    const m = /k1-([a-z0-9]{4,8})-([a-z0-9]{15})-([a-z0-9]{1,14})-([a-z0-9])(?![a-z0-9])/.exec(String(text).toLowerCase()); if (!m) return null;
    if (check(m[0].slice(0, -2)) !== m[4]) return null;
    const r = rng(hash('x' + m[1])); const ans = [];
    for (let i = 0; i < 5; i++) { const v = parseInt(m[2].slice(i * 3, i * 3 + 3), 36) ^ Math.floor(r() * 4096); ans.push(v ? v - 1 : null); }
    return { seed: m[1], ans, name: m[3][0].toUpperCase() + m[3].slice(1), code: m[0] };
  }
  const newSeed = () => Math.floor(Math.random() * 36 ** 5).toString(36).padStart(5, '0');

  root.KK = { fold, dist, hash, rng, shuffle, TIERS, make, km, mapTier, dayKey, dayNo, encode, decode, newSeed };
})(typeof window !== 'undefined' ? window : globalThis);
