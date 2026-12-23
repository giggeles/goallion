/* Zeichnungen als SVG: Maulwurf, Stadion, Fundstücke, Modus-Bilder. */
(function () {
  const ink = '#1c0c22';
  const mole = (cls = '', o = {}) => `<svg class="mole ${cls}" viewBox="0 0 240 250" aria-hidden="true">
  ${o.beam === 0 ? '' : '<defs><linearGradient id="licht"><stop stop-color="#ffd726" stop-opacity=".42"/><stop offset="1" stop-color="#ffd726" stop-opacity="0"/></linearGradient></defs><path class="beam" d="M150 45 L330 -30 L330 130 Z" fill="url(#licht)"/>'}
  <ellipse cx="118" cy="236" rx="78" ry="10" fill="#000" opacity=".25"/>
  <g class="arm l"><path d="M62 150 Q26 152 20 184" stroke="#7d6070" stroke-width="26" stroke-linecap="round" fill="none"/><path d="M2 182 l14 -12 M6 200 l12 -10 M18 212 l8 -14 M34 212 l0 -16" stroke="#ffe9d2" stroke-width="9" stroke-linecap="round"/></g>
  <path d="M118 28 C62 28 46 84 44 144 C42 206 70 234 118 234 C166 234 194 206 192 144 C190 84 174 28 118 28Z" fill="#8f7081"/>
  <path d="M118 128 C86 128 74 160 76 188 C78 216 94 226 118 226 C142 226 158 216 160 188 C162 160 150 128 118 128Z" fill="#b99aa6"/>
  <g class="arm r"><path d="M176 150 Q214 146 220 116" stroke="#8f7081" stroke-width="26" stroke-linecap="round" fill="none"/><path d="M206 98 l4 14 M222 90 l0 18 M236 98 l-8 14 M240 114 l-12 6" stroke="#ffe9d2" stroke-width="9" stroke-linecap="round"/></g>
  <path d="M60 116 Q118 152 178 114 L182 136 Q118 172 56 138Z" fill="#ffd726"/><path d="M82 127 l-3 20 M104 134 l-1 20 M128 135 l1 20 M152 128 l4 20" stroke="${ink}" stroke-width="9"/>
  <path d="M74 146 L64 204 L86 208 L94 152Z" fill="#ffd726"/><path d="M71 166 l20 4 M67 188 l21 4" stroke="${ink}" stroke-width="8"/>
  <ellipse cx="126" cy="92" rx="34" ry="24" fill="#c7a9b4"/><ellipse cx="136" cy="82" rx="15" ry="11" fill="#ff8f9c"/><ellipse cx="131" cy="78" rx="5" ry="3" fill="#fff" opacity=".7"/>
  <path d="M112 102 q14 12 30 0" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M121 107 h9 v8 h-9z" fill="#fff6ec"/>
  <g class="eyes" fill="${ink}"><circle cx="94" cy="74" r="6"/><circle cx="152" cy="66" r="6"/></g><circle cx="96" cy="72" r="2" fill="#fff"/><circle cx="154" cy="64" r="2" fill="#fff"/>
  <path d="M60 58 Q118 14 176 50 L174 62 Q118 34 64 70Z" fill="#e8303a"/><circle cx="138" cy="42" r="15" fill="${ink}"/><circle cx="139" cy="42" r="10" fill="#fff1b8"/>
  <path d="M96 232 q-16 14 -30 2 M142 232 q16 14 30 2" stroke="#ffe9d2" stroke-width="11" stroke-linecap="round" fill="none"/></svg>`;

  const crowd = (() => { let s = ''; const c = ['#ffd726', '#fff6ec', '#e8303a', '#7a2b4d', '#ff9d7a']; for (let r = 0; r < 4; r++) for (let i = 0; i < 62; i++) { const x = 206 + i * 12.9 + (r % 2) * 6; s += `<circle cx="${x.toFixed(0)}" cy="${150 + r * 15}" r="4.6" fill="${c[(i * 7 + r * 3 + (i * i) % 5) % 5]}"/>`; } return s; })();
  const stadium = `<svg class="stadium" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="930" cy="92" r="58" fill="#ffd726"/><g fill="#d9482f"><path d="M0 240 V176 h40 v-22 h34 v22 h30 v-40 l22 -26 22 26 v40 h52 V240Z"/><path d="M1200 240 V170 h-44 v-30 h-40 v30 h-28 v-18 h-46 V240Z"/></g>
  <path d="M170 240 L196 118 H1004 L1030 240Z" fill="#5b1e3b"/><path d="M150 122 L230 78 H970 L1050 122 V134 H150Z" fill="#fff6ec"/><path d="M150 122 H1050 V134 H150Z" fill="#e3c9bd"/>${crowd}
  <path d="M190 212 H1010 V240 H184Z" fill="#fff6ec"/><path d="M190 212 h120 v28 h-126z M430 212 h120 v28 h-120z M670 212 h120 v28 h-120z M910 212 h100 l6 28 h-106z" fill="#e8303a"/>
  <g stroke="#3a1330" stroke-width="7" fill="none"><path d="M118 240 L134 40 M160 240 L146 40 M126 150 L154 110 M124 190 L156 150 M130 110 L152 72"/><path d="M1082 240 L1066 40 M1040 240 L1054 40 M1074 150 L1046 110 M1076 190 L1044 150"/></g>
  <g fill="#3a1330"><rect x="100" y="10" width="80" height="40" rx="5"/><rect x="1020" y="10" width="80" height="40" rx="5"/></g>
  <g fill="#fff1b8">${[0, 1, 2].map(i => [0, 1].map(j => `<circle cx="${118 + i * 22}" cy="${21 + j * 18}" r="6.5"/><circle cx="${1038 + i * 22}" cy="${21 + j * 18}" r="6.5"/>`).join('')).join('')}</g></svg>`;

  const ball = `<g><circle r="22" fill="#fff6ec"/><path d="M0 -9 L9 -3 L5 8 L-5 8 L-9 -3Z M0 -22 L-6 -17 L0 -13 L6 -17Z M21 -6 L15 -8 L13 -2 L18 4Z M-21 -6 L-15 -8 L-13 -2 L-18 4Z M12 18 L8 13 L13 9 L18 12Z M-12 18 L-8 13 L-13 9 L-18 12Z" fill="${ink}"/></g>`;
  // Fundstücke im Boden, je um den Nullpunkt gezeichnet
  const R = {
    ball: ball,
    boot: `<path d="M-30 -20 h22 q4 14 22 16 q18 3 18 14 v6 h-62z" fill="#a14a63"/><path d="M-30 16 h62 v6 h-62z" fill="#ffe9d2"/><path d="M-24 22 v7 M-8 22 v7 M12 22 v7 M26 22 v7" stroke="#ffe9d2" stroke-width="6"/><path d="M-4 -12 l12 -4 M2 -6 l11 -5" stroke="#ffe9d2" stroke-width="4"/>`,
    cup: `<path d="M-20 -30 h40 q0 34 -14 40 v10 h10 v10 h-32 v-10 h10 v-10 q-14 -6 -14 -40z" fill="#ffd726"/><path d="M-20 -24 q-16 0 -12 14 q4 12 18 12 M20 -24 q16 0 12 14 q-4 12 -18 12" stroke="#ffd726" stroke-width="6" fill="none"/>`,
    bone: `<path d="M-24 -6 a9 9 0 1 1 6 -10 L18 8 a9 9 0 1 1 10 8 a9 9 0 1 1 -14 2 L-22 0z" fill="#ffe9d2"/>`,
    whistle: `<path d="M-30 -12 h40 v10 h-14 a18 18 0 1 1 -26 0z" fill="#5cc4ff"/><circle cx="-14" cy="8" r="8" fill="${ink}"/>`,
    shirt: `<path d="M-16 -28 L-36 -16 L-28 2 L-20 -2 V28 H20 V-2 L28 2 L36 -16 L16 -28 Q0 -16 -16 -28Z" fill="#e8303a"/><path d="M-4 -4 h10 v24 h-8 v-15 h-5z" fill="#fff6ec"/>`,
    card: `<path d="M-14 -22 h28 v44 h-28z" fill="#ffd726" transform="rotate(14)"/>`,
    flag: `<path d="M-14 -34 V34" stroke="#ffe9d2" stroke-width="6" stroke-linecap="round"/><path d="M-11 -32 L26 -20 L-11 -6Z" fill="#e8303a"/>`,
    lamp: `<path d="M0 -40 V-18" stroke="#ffe9d2" stroke-width="4"/><path d="M-22 0 Q-22 -20 0 -20 Q22 -20 22 0Z" fill="#e8303a"/><circle cy="4" r="9" fill="#fff1b8"/><path d="M-20 6 L-48 60 H48 L20 6Z" fill="#fff1b8" opacity=".14"/>`
  };
  const relic = (k, x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${R[k]}</g>`;
  const one = (k, c = '') => `<svg class="relic ${c}" viewBox="-50 -50 100 100" aria-hidden="true">${R[k]}</svg>`;

  // Bilder der Modi
  const S = (b, v = '0 0 200 120') => `<svg class="pic" viewBox="${v}" aria-hidden="true">${b}</svg>`;
  const pics = {
    duel: S(`<path d="M20 34 h62 v62 h-62z" fill="#5cc4ff"/><path d="M118 34 h62 v62 h-62z" fill="#ff8a5c"/><path d="M20 34 l31 30 31 -30 M118 34 l31 30 31 -30" stroke="${ink}" stroke-width="5" fill="none"/><path d="M84 18 q16 -14 32 0" stroke="#ffd726" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M120 8 l0 16 -15 -5z" fill="#ffd726"/><path d="M116 108 q-16 12 -32 0" stroke="#ffd726" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M80 118 l0 -16 15 5z" fill="#ffd726"/>`),
    party: S(`<path d="M10 84 h180 v12 h-180z" fill="#a14a63"/><path d="M30 96 v22 M170 96 v22" stroke="#a14a63" stroke-width="10"/>${[40, 100, 160].map((x, i) => `<path d="M${x - 15} 40 h30 v44 h-30z" fill="#ffd726"/><path d="M${x + 15} 48 h9 q6 0 6 8 v10 q0 8 -6 8 h-9" stroke="#fff6ec" stroke-width="5" fill="none"/><path d="M${x - 18} 40 q0 -14 12 -12 q8 -10 16 0 q12 -2 10 12z" fill="#fff6ec"/>`).join('')}`),
    ball: S(`<path d="M126 30 q10 -26 30 -14" stroke="#ffe9d2" stroke-width="5" fill="none"/><path d="M156 2 l4 10 10 -2 -6 8 8 8 -11 0 -3 10 -5 -9 -10 2 6 -8 -6 -8 10 0z" fill="#ffd726"/><g transform="translate(100 68) scale(2)">${ball}</g>`),
    map: S(`<path d="M14 26 l56 -14 60 16 56 -14 v82 l-56 14 -60 -16 -56 14z" fill="#2fa85a"/><path d="M70 12 v82 M130 28 v82" stroke="#1c7d40" stroke-width="4"/><path d="M34 72 q30 -34 60 -6 t70 -26" stroke="#fff6ec" stroke-width="5" stroke-dasharray="9 9" fill="none"/><path d="M160 40 c-22 -26 -10 -40 0 -40 s22 14 0 40z" fill="#e8303a"/><circle cx="160" cy="14" r="6" fill="#fff6ec"/>`),
    train: S(`${[40, 84, 128].map((x, i) => `<path d="M${x} 96 l14 -52 h8 l14 52z" fill="${['#ff8a5c', '#ffd726', '#ff8a5c'][i]}"/><path d="M${x - 8} 96 h52 v10 h-52z" fill="#fff6ec"/>`).join('')}<path d="M18 40 q22 -40 46 -8 q20 24 42 -6 q22 -28 52 2" stroke="#5cc4ff" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round" fill="none"/><g transform="translate(172 38) scale(.8)">${ball}</g>`)
  };
  window.KK_BILD = { mole, stadium, relic, one, pics, laut: an => `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M2 8 h4 l6 -5 v16 l-6 -5 h-4z" fill="#fff6ec"/><path d="${an ? 'M15 7 q3 4 0 8 M17.5 4 q5.5 7 0 14' : 'M15 8 l6 6 M21 8 l-6 6'}" stroke="#fff6ec" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`, ballG: ball, ball: c => `<svg class="${c || ''}" viewBox="-24 -24 48 48" aria-hidden="true">${ball}</svg>` };
})();
