// Things the cast carry, tie labels to, shut in chests and set fire to. SVG strings, like puppets.js, centred on (0,0)
// unless they stand on something, when (0,0) is the middle of their base.
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const words = (x, y, s, size = 48, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${o.font ?? 'Pirata'}" font-size="${size}" text-anchor="${o.anchor ?? 'middle'}" fill="${o.fill ?? INK}" ${o.weight ? `font-weight="${o.weight}"` : ''} ${o.italic ? 'font-style="italic"' : ''} ${o.halo ? `stroke="${o.halo}" stroke-width="${o.haloWidth ?? 12}" stroke-linejoin="round" paint-order="stroke"` : ''} xml:space="preserve">${esc(s)}</text>`;
const mono = (x, y, s, size = 44, o = {}) => words(x, y, s, size, { font: 'Mono', weight: 800, ...o });

const ITEMS = {
  coin: () => c(0, 0, 44, GOLD) + c(0, 0, 32, 'none', 3) + p('M-5 -20 L5 -20 L5 -5 L20 -5 L20 5 L5 5 L5 20 L-5 20 L-5 5 L-20 5 L-20 -5 L-5 -5 Z', PALEGOLD, 3.5),
  map: () => p('M-60 -40 L-22 -50 L20 -38 L60 -50 L60 38 L20 48 L-22 36 L-60 48 Z', CREAM) + line('M-22 -48 L-22 34 M20 -38 L20 46', 3) + line('M-46 22 Q-30 -20 -4 8 Q20 34 34 -14', 5, RED, 'stroke-dasharray="11 8"') + line('M36 -30 L52 -14 M52 -30 L36 -14', 6, RED),
  torch: () => p('M-10 -6 L12 -6 L6 66 L-4 66 Z', BROWN) + p('M-18 -20 L20 -20 L14 4 L-12 4 Z', DARKSTEEL) + at(0, -18, flame(0, .62)),
  rope: () => [0, 1, 2].map(i => e(0, 26 - i * 24, 52 - i * 4, 19, '#cfa15c', 5)).join('') + e(0, -23, 20, 6, DARKBROWN, 4) + line('M44 -20 Q70 -30 62 8', 10) + line('M44 -20 Q70 -30 62 8', 4, '#cfa15c'),
  key: () => c(0, -36, 24, GOLD) + c(0, -36, 10, CREAM, 4) + p('M-6 -12 L6 -12 L6 58 L-6 58 Z', GOLD) + p('M6 26 L26 26 L26 38 L6 38 Z M6 46 L20 46 L20 58 L6 58 Z', GOLD, 4),
  hat: () => p('M-34 14 Q-34 -56 2 -58 Q38 -56 36 14 Z', PURPLE) + p('M-66 14 Q0 -6 68 14 Q64 34 0 34 Q-62 34 -66 14 Z', PURPLE) + p('M-34 0 Q0 -14 36 0 L36 14 Q0 0 -34 14 Z', GOLD, 4) + line('M30 -8 Q58 -60 84 -56', 6, RED),
  cloak: () => p('M-22 -52 Q0 -62 24 -52 Q56 10 58 54 Q0 70 -56 54 Q-54 10 -22 -52 Z', RED) + line('M-10 -40 L-18 54 M14 -40 L22 54', 4, DEEPRED) + c(0, -48, 9, GOLD, 4),
  sword: () => at(0, 0, p('M-9 30 L9 30 L7 -62 L0 -80 L-7 -62 Z', '#dfe5e8') + p('M-32 28 L32 28 L32 40 L-32 40 Z', GOLD) + p('M-6 40 L6 40 L6 64 L-6 64 Z', BROWN) + c(0, 70, 9, GOLD), 24),
  cheese: () => p('M-58 26 L-58 -6 L40 -44 Q62 -30 60 -4 L60 26 Z', GOLD) + p('M-58 -6 L60 -4', 'none', 4) + e(-24, 11, 11, 7, '#b77f12', 3) + e(28, 13, 8, 6, '#b77f12', 3) + e(18, -20, 9, 6, '#b77f12', 3),
  turnip: () => p('M-44 -8 Q-46 -36 0 -36 Q48 -36 46 -8 Q38 30 6 40 L0 66 L-6 40 Q-36 30 -44 -8 Z', CREAM) + `<path d="M-44 -8 Q-46 -36 0 -36 Q48 -36 46 -8 Q0 12 -44 -8 Z" fill="${PURPLE}" opacity=".8"/>` + p('M0 -36 Q-30 -56 -36 -82 Q-8 -78 0 -46 Q6 -82 34 -84 Q30 -54 0 -36 Z', GREEN),
  helmet: () => p('M-48 22 Q-52 -52 0 -56 Q54 -52 50 22 Z', STEEL) + p('M-66 18 Q0 0 68 18 L62 34 Q0 16 -60 34 Z', DARKSTEEL) + line('M0 -54 L0 8', 4),
  egg: () => p('M0 -46 Q36 -40 36 6 Q34 42 0 42 Q-34 42 -36 6 Q-36 -40 0 -46 Z', CREAM),
  slip: () => p('M-52 -36 L52 -40 L54 34 L-50 40 Z', CREAM),
  torn: () => p('M-52 -36 L14 -40 L2 -18 L20 -6 L0 14 L16 40 L-50 40 Z', '#e3cf9f') + line('M-36 -12 Q-18 -22 -10 -6 M-34 12 L-16 8', 4),
  mill: () => p('M-28 50 L-20 -28 L20 -28 L30 50 Z', CREAM) + p('M-26 -28 L0 -56 L26 -28 Z', RED) + [20, 110, 200, 290].map(a => at(0, -26, p('M-3 0 L-3 -58 L14 -54 L10 -6 Z', '#fffaf0', 3.5), a)).join('') + c(0, -26, 6, BROWN, 3) + p('M-9 50 L-9 24 Q0 14 10 24 L10 50 Z', DARKBROWN, 3),
  wood: () => [[-30, 8, .8], [26, 4, .9], [-2, 18, 1.05]].map(([x, y, s]) => at(x, y, p('M-6 10 L6 10 L6 34 L-6 34 Z', BROWN, 4) + p('M0 -66 Q38 -40 28 -10 Q34 16 0 14 Q-34 16 -28 -10 Q-38 -40 0 -66 Z', GREEN, 5) + line('M-8 -36 Q0 -28 8 -36 M-14 -12 Q0 -2 14 -12', 3, DEEPGREEN), 0, s)).join(''),
  keep: () => p('M-46 50 L-46 -34 L-54 -34 L-54 -58 L-38 -58 L-38 -46 L-22 -46 L-22 -58 L-6 -58 L-6 -46 L10 -46 L10 -58 L26 -58 L26 -46 L40 -46 L40 -58 L56 -58 L56 -34 L48 -34 L48 50 Z', '#c9c0ae') + p('M-15 50 L-15 14 Q0 -8 17 14 L17 50 Z', DARKBROWN) + p('M-32 -20 L-24 -20 L-24 0 L-32 0 Z M28 -20 L36 -20 L36 0 L28 0 Z', INK, 2) + line('M0 -58 L0 -98', 5) + p('M2 -98 L38 -88 L2 -76 Z', RED, 4),
};
const item = (k, x, y, s = 1, rot = 0) => at(x, y, ITEMS[k](), rot, s);

// A stack of coins that stands on (0,0).
const coins = (k) => Array.from({ length: k }, (_, i) => { const col = i % 4, row = Math.floor(i / 4), inRow = Math.min(4, k - row * 4); return at((col - (inRow - 1) / 2) * 92 + (row % 2) * 6, -44 - row * 74, ITEMS.coin()); }).join('');
// A luggage label with a name on it. (0,0) is the hole its string goes through, at the bottom.
const tag = (name, color = CREAM, size = 50) => { const w = name.length * size * .6 + 56; return p(`M${-w / 2} -98 L${w / 2} -98 L${w / 2} -30 L22 -12 L-22 -12 L${-w / 2} -30 Z`, color) + c(0, -24, 7, '#fffaf0', 4) + mono(0, -48, name, size); };
const string = (x1, y1, x2, y2, sag = 22) => line(`M${n(x1)} ${n(y1)} Q${n((x1 + x2) / 2 + sag)} ${n((y1 + y2) / 2)} ${n(x2)} ${n(y2)}`, 6, '#8a5a2e');
// A sack that stands on (0,0), with things poking out of the top.
const sack = (things, s = 1, color = '#c59a5f') => at(0, 0, things.map((k, i) => item(k, (i - (things.length - 1) / 2) * 84, -226 - (i % 2) * 14, .95, (i - (things.length - 1) / 2) * 12)).join('') +
  p('M-104 -196 Q0 -176 108 -196 Q148 -90 124 -8 Q0 14 -122 -8 Q-148 -90 -104 -196 Z', color, 6) + p('M-108 -206 Q0 -184 112 -206 L108 -178 Q0 -156 -104 -178 Z', RED, 5) + line('M-70 -130 Q-80 -80 -70 -40 M72 -126 Q84 -80 74 -36', 4, BROWN), 0, s);
const board = (w, h, fill = '#b98148') => p(`M${-w / 2} ${-h / 2} L${w / 2} ${-h / 2 - 6} L${w / 2 + 5} ${h / 2} L${-w / 2 - 4} ${h / 2 + 5} Z`, fill, 6) + line(`M${-w / 2 + 20} ${-h / 6} L${w / 2 - 24} ${-h / 6 - 3} M${-w / 2 + 14} ${h / 5} L${w / 2 - 20} ${h / 5}`, 3, '#8f5d2d');
// A signpost standing on (0,0).
const sign = (rows, s = 1, o = {}) => { const size = o.size ?? 56, w = o.w ?? Math.max(...rows.map(r => r.length)) * size * .46 + 80, h = rows.length * size * 1.12 + 44; return at(0, 0, p(`M-13 0 L13 0 L11 ${-(o.post ?? 300)} L-11 ${-(o.post ?? 300)} Z`, BROWN) + at(0, -(o.post ?? 300) - h / 2 + 60, board(w, h, o.fill) + rows.map((r, i) => words(0, -h / 2 + 22 + size * .85 + i * size * 1.12, r, size, { fill: o.ink })).join('')), 0, s); };
const puff = col => p(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, b = a + Math.PI / 4, m = a + Math.PI / 8; return `${i ? '' : `M${n(Math.cos(a) * 82)} ${n(Math.sin(a) * 82)} `}Q${n(Math.cos(m) * 136)} ${n(Math.sin(m) * 136)} ${n(Math.cos(b) * 82)} ${n(Math.sin(b) * 82)}`; }).join(' ') + 'Z', col, 8) + line('M34 6 Q30 -34 -6 -32 Q-42 -26 -38 8 Q-30 36 0 30 Q18 22 10 4 Q0 -8 -10 2', 6, '#9b8762');
// Tom's favourite. `k` is seconds since it went off.
const boom = (k, s = 1) => {
  if (k < 0 || k > 1.6) return '';
  const burst = (r, fill, spin) => at(0, 0, p(Array.from({ length: 24 }, (_, i) => { const a = Math.PI * i / 12, q = i % 2 ? r * .62 : r * (1 + .18 * Math.sin(i * 5)); return `${i ? 'L' : 'M'}${n(Math.cos(a) * q)} ${n(Math.sin(a) * q)}`; }).join(' ') + 'Z', fill, 7), spin);
  const g = Math.min(1, k / .17), out = k < .4 ? burst(330 * g, RED, k * 60) + burst(240 * g, '#e8622a', -k * 80) + burst(150 * g, PALEGOLD, k * 90) : '';
  const puffs = k < .12 ? '' : Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, d = 90 + 200 * Math.min(1, k / .7) * (.5 + (i * 37 % 10) / 16), r = (74 + (i * 29 % 40)) * (k < .5 ? 1 : Math.max(0, 1 - (k - .5) / 1.1)); return r < 5 ? '' : at(Math.cos(a) * d, Math.sin(a) * d * .8 - k * 70, puff(i % 3 ? '#e9dcc0' : '#cbb994'), i * 50, r / 100); }).join('');
  return at(0, 0, puffs + out, 0, s);
};
// A hen on a nest: a generator. It lays one when asked, and not before.
const hen = (q = {}) => at(0, 0, p('M-150 0 Q-168 -44 -128 -50 L130 -50 Q170 -44 150 0 Z', '#cfa15c', 6) + line('M-130 -30 L-70 -14 M-60 -40 L10 -16 M10 -42 L80 -14 M70 -40 L130 -20', 4, BROWN) +
  at(0, -(q.up ?? 0), p('M-128 -120 Q-150 -190 -176 -206 Q-120 -216 -92 -168 Q-40 -150 10 -180 Q44 -204 50 -250 L112 -244 Q128 -176 112 -130 Q90 -44 -10 -40 Q-110 -44 -128 -120 Z', '#fffaf0', 6) + p('M-60 -120 Q-10 -140 34 -116 Q10 -70 -30 -76 Q-56 -86 -60 -120 Z', GREY, 5) +
    at(80, -250, p('M-28 -26 Q-30 -58 -10 -46 Q-6 -72 12 -50 Q30 -66 28 -28 Z', RED, 4.5) + p('M-32 6 Q-34 -34 2 -36 Q38 -34 36 6 Z', '#fffaf0', 6) + p('M34 -16 L70 -6 L34 6 Z', GOLD, 4.5) + p('M18 10 Q12 34 24 38 Q36 32 32 8 Z', RED, 4) + (q.shut ? line('M2 -12 Q10 -6 18 -12', 5) : c(10, -14, 9, '#fff', 4) + c(12, -14, 4, INK, 0)), q.head ?? 0)));
// A chest of drawers: a dictionary. `drawers` is [key, contents, how far open 0..1].
const chest = (drawers, w = Math.max(...drawers.map(d => d[0].length)) * 28 + 200) => p(`M${-w / 2 - 20} -18 L${w / 2 + 20} -18 L${w / 2 + 14} 0 L${-w / 2 - 14} 0 Z`, DARKBROWN) + p(`M${-w / 2} ${-drawers.length * 128 - 26} L${w / 2} ${-drawers.length * 128 - 26} L${w / 2} -16 L${-w / 2} -16 Z`, BROWN, 6) +
  drawers.map(([key, val, open = 0, fill], i) => { const y = -drawers.length * 128 - 12 + i * 128, d = open * 60; return `<g transform="translate(${n(d * .9)} ${n(d * .35)})">` + (open ? p(`M${-w / 2 + 16 - d * .8} ${y - d * .3} L${w / 2 - 16} ${y} L${w / 2 - 16} ${y + 20} L${-w / 2 + 16} ${y + 20} Z`, DARKBROWN, 4) : '') + p(`M${-w / 2 + 16} ${y} h${w - 32} v112 h${-(w - 32)} Z`, fill ?? '#a8703a', 5) + mono(-w / 2 + 44, y + 72, key, 46, { anchor: 'start', fill: '#fff6e0' }) + c(w / 2 - 74, y + 56, 38, CREAM, 5) + mono(w / 2 - 74, y + 73, val, 46) + '</g>'; }).join('');
// A contraption: a function. Things go in the hopper on the left and come out on the right.
const machine = (name, k = 0, on = false) => { const j = on ? Math.sin(k * 40) * 4 : 0; return at(j, 0, p('M-200 -300 L-110 -300 L-126 -226 L-184 -226 Z', DARKSTEEL, 6) + p('M-220 -230 Q0 -262 220 -230 L232 0 L-232 0 Z', '#a8703a', 6) + p('M-226 -190 L228 -190 L229 -166 L-227 -166 Z', GOLD, 4) + p('M-230 -34 L231 -34 L232 -10 L-231 -10 Z', GOLD, 4) + p('M220 -120 L300 -108 L300 -52 L222 -60 Z', DARKSTEEL, 6) + mono(0, -82, name, 56, { fill: '#fff6e0' }) + at(150, -262, c(0, 0, 40, STEEL) + [0, 45, 90, 135].map(a => at(0, 0, line('M-54 0 L54 0', 13) + line('M-52 0 L52 0', 5, STEEL), a)).join('') + c(0, 0, 14, GOLD), on ? k * 200 : 0) + (on ? [0, 1, 2].map(i => { const q = (k * 1.3 + i / 3) % 1; return c(n(-20 + Math.sin(q * 6 + i) * 14), n(-262 - q * 120), n(14 + q * 22), '#e9dcc0', 4, `opacity="${n(1 - q)}"`); }).join('') : '')); };
// Musical-looking parchment banner.
const ribbon = (text, size = 76, fill = RED, ink = '#fff6e0') => { const w = text.length * size * .43 + 90, h = size * 1.35; return p(`M${-w / 2 - 70} ${-h / 2 + 22} L${-w / 2 + 30} ${-h / 2 + 22} L${-w / 2 + 30} ${h / 2 + 22} L${-w / 2 - 70} ${h / 2 + 22} L${-w / 2 - 34} 22 Z M${w / 2 + 70} ${-h / 2 + 22} L${w / 2 - 30} ${-h / 2 + 22} L${w / 2 - 30} ${h / 2 + 22} L${w / 2 + 70} ${h / 2 + 22} L${w / 2 + 34} 22 Z`, DEEPRED) + p(`M${-w / 2} ${-h / 2} Q0 ${-h / 2 - 16} ${w / 2} ${-h / 2} L${w / 2} ${h / 2} Q0 ${h / 2 - 16} ${-w / 2} ${h / 2} Z`, fill, 6) + words(0, size * .24, text, size, { fill: ink }); };
// The medieval pointing hand.
const manicule = () => p('M-86 -20 L-46 -24 L-46 26 L-86 24 Z', RED, 4) + p('M-46 -22 Q-18 -30 0 -20 L50 -16 Q62 -10 52 -2 L14 0 Q26 4 20 12 Q24 20 14 24 Q8 32 -10 30 Q-34 32 -46 24 Z', SKIN, 4) + line('M12 0 Q0 0 -4 -4 M18 12 L0 12 M12 23 L-4 22', 3);

// ---------- chapter 6 ----------
const wheel = (x, y, r, k = 0) => at(x, y, c(0, 0, r, BROWN) + c(0, 0, r - 12, CREAM, 4) + [0, 45, 90, 135].map(a => line(`M${n(-(r - 10) * Math.cos((a + k * 6) * Math.PI / 180))} ${n(-(r - 10) * Math.sin((a + k * 6) * Math.PI / 180))} L${n((r - 10) * Math.cos((a + k * 6) * Math.PI / 180))} ${n((r - 10) * Math.sin((a + k * 6) * Math.PI / 180))}`, 5)).join('') + c(0, 0, 9, DARKBROWN, 4));
// A cart of `k` turnips. It stands on (0,0).
const cart = (k, clock = 0) => Array.from({ length: k }, (_, i) => { const row = k === 1 ? 0 : i < 6 ? 0 : i < 11 ? 1 : i < 14 ? 2 : 3, first = [0, 6, 11, 14][row], wide = k === 1 ? 1 : [6, 5, 3, 2][row]; return item('turnip', (i - first - (wide - 1) / 2) * 62, -178 - row * 54, .92, (i * 37) % 50 - 25); }).reverse().join('') +
  p('M-210 -160 L206 -164 L180 -66 L-184 -64 Z', '#a8703a', 6) + line('M-196 -112 L192 -116', 4) + line('M200 -96 L300 -74', 12) + wheel(-96, -46, 46, clock) + wheel(104, -46, 46, clock);
// Where the Rust lives: a small keep, gone orange.
const rustKeep = () => p('M-150 106 L-150 -190 L-176 -190 L-176 -260 L-120 -260 L-120 -226 L-70 -226 L-70 -260 L-20 -260 L-20 -226 L30 -226 L30 -260 L80 -260 L80 -226 L126 -226 L126 -260 L178 -260 L178 -190 L152 -190 L152 106 Z', '#c4622d', 7) + p('M-52 106 L-52 0 Q0 -70 54 0 L54 106 Z', DARKBROWN, 6) + words(0, -110, 'RUST', 92, { fill: '#fff6e0' });
// The Oracle: a big stone head that has never once said it didn't know.
const oracle = (say = 'GREAT QUESTION!', lit = true) => p('M-250 0 L-226 -80 L226 -84 L252 0 Z', '#9d9788', 7) + p('M-186 -80 Q-226 -330 -150 -452 Q0 -540 152 -452 Q226 -330 188 -80 Z', '#c4bdab', 7) + line('M-150 -452 Q-110 -400 -128 -340 M150 -200 L120 -160 L138 -120 M-60 -500 L-40 -470 L-62 -446', 4) +
  p('M-130 -360 Q-76 -392 -28 -352 L-34 -334 Q-80 -366 -126 -340 Z M130 -360 Q76 -392 28 -352 L34 -334 Q80 -366 126 -340 Z', '#9d9788', 5) + e(-78, -308, 38, 24, lit ? PALEGOLD : '#8a8373', 5) + e(78, -308, 38, 24, lit ? PALEGOLD : '#8a8373', 5) + p('M-20 -322 L20 -322 L42 -216 Q0 -196 -42 -216 Z', '#b3ac99', 5) + p('M-92 -170 Q0 -190 94 -170 Q70 -112 0 -110 Q-72 -112 -92 -170 Z', DARKBROWN, 6) +
  (say ? at(0, -610, ribbon(say, 84, '#22439a')) : '');
// Brother Errol has never seen a walrus. He's been told: big, whiskers, two long teeth, lives in the sea.
const walrus = () => p('M-330 0 Q-370 -210 -190 -300 Q20 -380 190 -260 Q290 -190 300 0 Z', '#8a5a3a', 7) + p('M-330 -6 Q-440 -30 -470 -110 Q-400 -100 -380 -130 Q-350 -70 -300 -60 Z', '#6d3c1b', 6) + line('M-220 -90 Q-190 -120 -160 -90 M-120 -150 Q-90 -180 -60 -150 M-100 -60 Q-70 -90 -40 -60', 5, '#5a3016') +
  [-210, -80, 60, 200].map(x => p(`M${x - 24} -30 L${x + 24} -30 L${x + 20} 0 L${x + 44} 18 L${x - 24} 18 Z`, '#6d3c1b', 5)).join('') +
  at(250, -290, p('M-120 -40 Q-120 -150 10 -154 Q136 -148 130 -30 Q126 70 6 74 Q-116 66 -120 -40 Z', '#a06a45', 7) + p('M-92 -130 Q-120 -210 -66 -214 Q-30 -200 -44 -140 Z M66 -140 Q70 -214 110 -204 Q142 -180 104 -120 Z', '#a06a45', 5) + eyes(-36, 50, -66, 17, { eye: 'wide' }) + p('M-8 -30 L30 -30 L12 -8 Z', DARKBROWN, 4) +
    p('M-34 20 L-10 20 L-18 210 Z M34 20 L58 20 L42 210 Z', '#fffaf0', 5) + p('M10 -4 Q-24 -34 -70 -6 Q-118 26 -150 -4 Q-140 50 -80 44 Q-20 42 10 18 Q40 42 96 44 Q156 50 168 -6 Q138 26 92 -6 Q48 -34 10 -4 Z', '#b9591f', 5) + p('M-60 -154 L70 -158 L62 -250 L-52 -246 Z M-92 -150 L104 -156 L104 -136 L-92 -130 Z', DARKBROWN, 5));
globalThis.EXTRA = { cart, oracle, walrus, rustKeep };
