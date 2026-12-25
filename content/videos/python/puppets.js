// The cut-out cast of Sir Render and the Holy Snail, drawn entirely in code: every puppet is an SVG string worked
// out from a pose (joint angles, a face) and how open its mouth is. Local origin is between the feet, y goes up as
// negative numbers, and everyone faces right until flipped. See content/videos/python/README.md.
const INK = '#2a1710', SKIN = '#efc49b', PINK = '#dd8f73', RED = '#c23a22', DEEPRED = '#8d2417', BLUE = '#2b4f9e', DEEPBLUE = '#1d3674',
  GREEN = '#3d8b72', DEEPGREEN = '#245c4c', GOLD = '#e0a92a', PALEGOLD = '#f4d675', CREAM = '#f6e8c6', STEEL = '#a9b1b8', DARKSTEEL = '#6d767e',
  BROWN = '#7a4a28', DARKBROWN = '#4d2c17', GREY = '#d9d4c6', PURPLE = '#6b3f7c';
const p = (d, fill = 'none', w = 5, extra = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const line = (d, w = 4, color = INK, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const c = (x, y, r, fill = 'none', w = 5, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const e = (x, y, rx, ry, fill = 'none', w = 5, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${n(sx)} ${n(sy)})` : ''}">${inner}</g>`;
const n = x => Number(x.toFixed(2));

// ---------- faces ----------
// `eye`: normal, wide, half, shut, cross. `look`: -1..1 left to right, `lookY` up and down.
function eyes(x1, x2, y, r, f) {
  const one = x => {
    const wide = f.eye === 'wide' ? 1.32 : 1, dx = (f.look ?? .4) * r * .42, dy = (f.lookY ?? 0) * r * .4;
    if (f.shut || f.eye === 'shut') return line(`M${x - r} ${y + 2} Q${x} ${y + r * .8} ${x + r} ${y + 2}`, 5);
    const white = e(x, y, r * wide, r * (f.eye === 'half' ? 1 : 1.12) * wide, '#fffaf0', 4.5);
    const dot = c(n(x + dx), n(y + dy), n(r * (f.eye === 'wide' ? .3 : .46)), INK, 0);
    const lid = f.eye === 'half' ? `<path d="M${x - r - 1} ${y - 1} A${r + 1} ${r * 1.15} 0 0 1 ${x + r + 1} ${y - 1} Z" fill="${f.lid ?? SKIN}" stroke="${INK}" stroke-width="4.5"/>` : '';
    return white + dot + lid;
  };
  return one(x1) + one(x2);
}
// `brow`: how high (pixels), `tilt`: angry (+) or worried (-), in degrees.
const brows = (x1, x2, y, w, f, color, thick = 9) => [[x1, 1], [x2, -1]].map(([x, s]) =>
  at(x, y - (f.brow ?? 0), line(`M${-w} 4 Q0 -7 ${w} 4`, thick, color, 'stroke-linecap="round"'), s * (f.tilt ?? 0))).join('');
const mouthHole = (x, y, w, open, teeth = true) => open < 2 ? '' :
  `<path d="M${x - w} ${y} Q${x} ${y - 4} ${x + w} ${y} L${x + w * .82} ${y + open} Q${x} ${y + open + 10} ${x - w * .82} ${y + open} Z" fill="#5c1512" stroke="${INK}" stroke-width="4"/>` +
  (teeth ? `<path d="M${x - w * .7} ${y} L${x + w * .7} ${y} L${x + w * .62} ${y + Math.min(9, open * .4)} L${x - w * .62} ${y + Math.min(9, open * .4)} Z" fill="#fff6e0"/>` : '');

// An arm of two jointed pieces. `a` is [shoulder, elbow] in degrees: 0 hangs down, 90 points right, -90 left, 180 up.
function arm(x, y, a, up, low, upLen, lowLen, hand) {
  return at(x, y, up + at(0, upLen, low + at(0, lowLen, hand), -a[1]), -a[0]);
}

// ---------- Sir Render: a knight who has never lost a battle he turned up for ----------
const mail = (d, id) => p(d, STEEL) + `<path d="${d}" fill="url(#mail)"/>`;
function render(q) {
  const m = q.mouth ?? 0, open = [0, 13, 27][m], walk = q.walk ?? 0, f = q;
  const leg = (x, a) => at(x, -196, mail('M-25 -6 L25 -6 L20 148 L-18 148 Z') +
    p('M-22 58 Q0 44 23 58 L20 84 Q0 96 -20 84 Z', DARKSTEEL, 4) +
    p('M-22 146 L22 146 Q30 166 62 172 Q92 176 104 190 L-24 192 Q-30 168 -22 146 Z', DARKSTEEL), a);
  const hand = bare => bare
    ? p('M-15 -8 L15 -8 Q22 14 14 34 Q2 46 -10 36 Q-24 16 -15 -8 Z', SKIN) + line('M-4 34 L-3 16 M6 35 L6 17', 3) + p('M13 0 Q28 6 24 20 Q16 22 10 14', SKIN, 4)
    : p('M-24 -16 L24 -16 L18 6 L-18 6 Z', DARKSTEEL) + p('M-17 4 L17 4 Q24 22 14 42 Q0 52 -13 42 Q-24 22 -17 4 Z', STEEL) + line('M-6 42 L-5 22 M5 43 L5 22', 3);
  const sleeve = mail('M-25 -14 Q0 -30 25 -14 L21 92 L-21 92 Z') + p('M-34 -22 Q0 -48 34 -22 Q36 18 0 26 Q-36 18 -34 -22 Z', DARKSTEEL);
  const fore = mail('M-20 -8 L20 -8 L16 80 L-16 80 Z') + c(0, -2, 20, DARKSTEEL, 4);
  const sword = q.sword ? at(0, 20, p('M-9 0 L9 0 L7 -250 L0 -276 L-7 -250 Z', '#dfe5e8', 5) + line('M0 -16 L0 -240', 3, DARKSTEEL) + p('M-44 -8 L44 -8 L44 8 L-44 8 Z', GOLD) + p('M-8 8 L8 8 L8 44 L-8 44 Z', BROWN) + c(0, 54, 13, GOLD), q.ra[0] + q.ra[1] + (q.sword === true ? 25 : q.sword)) : '';
  const flag = at(-2, -270, line('M-26 66 L-26 -36', 7) + p('M-24 -36 Q0 -50 20 -36 Q38 -24 52 -36 L52 6 Q34 18 14 6 Q-4 -6 -24 6 Z', '#fffaf0', 4));
  const body = p('M-72 -392 Q0 -424 72 -392 Q90 -300 84 -236 L112 -128 Q56 -106 4 -122 Q-52 -106 -108 -128 L-84 -236 Q-92 -300 -72 -392 Z', RED) +
    `<path d="M-72 -392 Q-36 -410 0 -409 L2 -121 Q-52 -106 -108 -128 L-84 -236 Q-92 -300 -72 -392 Z" fill="${DEEPRED}" opacity=".55"/>` +
    line('M-60 -212 L-76 -124 M-22 -210 L-26 -118 M26 -210 L30 -118 M62 -212 L78 -124', 4) + flag +
    p('M-87 -232 Q0 -212 87 -232 L85 -206 Q0 -186 -85 -206 Z', BROWN) + p('M-17 -226 L17 -226 L17 -190 L-17 -190 Z', GOLD, 5);
  const plume = `<g transform="rotate(${n((q.sway ?? 0) * 6)} 0 -176)">` + p('M-6 -168 Q-28 -232 -86 -234 Q-126 -230 -134 -192 Q-112 -206 -96 -192 Q-116 -184 -114 -158 Q-88 -180 -66 -166 Q-74 -152 -66 -140 Q-46 -162 -6 -160 Z', RED) +
    line('M-10 -166 Q-46 -202 -104 -208', 4, DEEPRED) + '</g>';
  const head = mail('M-76 -56 Q-92 34 -66 48 Q0 74 70 44 Q88 10 72 -58 Z') +
    at(0, open, p('M-50 -26 Q-50 26 2 32 Q52 28 56 -24 Z', SKIN)) +
    mouthHole(8, -22, 27, open) +
    p('M-54 -118 Q0 -140 58 -116 Q66 -66 54 -22 Q4 -14 -50 -24 Q-62 -70 -54 -118 Z', SKIN) +
    `<ellipse cx="-32" cy="-46" rx="13" ry="9" fill="${PINK}" opacity=".75"/><ellipse cx="50" cy="-46" rx="8" ry="9" fill="${PINK}" opacity=".75"/>` +
    eyes(-19, 28, -78, 15, f) + brows(-20, 31, -102, 17, f, '#a4501c', 10) +
    p('M4 -80 Q30 -74 46 -50 Q48 -34 28 -36 Q8 -36 4 -46', '#e8ad84', 4.5) +
    at(8, -30 + open * .25, p('M4 0 Q-22 -18 -44 -2 Q-62 12 -84 -6 Q-78 26 -46 24 Q-18 24 4 8 Q26 24 50 22 Q80 22 84 -8 Q64 12 46 -4 Q26 -18 4 0 Z', '#b9591f', 5) + line('M-20 4 Q-40 16 -58 14 M26 4 Q42 16 60 12', 3, '#7c3611')) +
    plume + p('M-78 -108 Q-74 -186 0 -192 Q76 -186 80 -106 Q0 -130 -78 -108 Z', STEEL) + line('M0 -190 L2 -122', 4) +
    p('M-104 -96 Q0 -136 106 -94 L100 -78 Q0 -118 -98 -80 Z', DARKSTEEL) + [-58, -20, 22, 60].map(x => c(x, -101 + Math.abs(x) * .16, 4, GOLD, 2)).join('');
  // The left arm (nearer the viewer's left) lost its gauntlet, and that matters in episode 5.
  return leg(-36, walk * 24 + (q.legs ?? 0)) + leg(36, -walk * 24 - (q.legs ?? 0)) +
    `<g transform="rotate(${n(q.lean ?? 0)} 0 -190)">` +
    (q.back ? arm(-74, -372, q.la, sleeve, fore, 86, 78, hand(!q.gloved)) : '') + body +
    (q.back ? '' : arm(-74, -372, q.la, sleeve, fore, 86, 78, hand(!q.gloved))) +
    at(0, -404, head, (q.head ?? 0)) +
    arm(76, -372, q.ra, sleeve, fore, 86, 78, sword + hand(false)) + '</g>';
}

// ---------- Tom the Enchanter: does magic nobody asked for ----------
const star = (x, y, r, fill = GOLD, w = 3) => p(Array.from({ length: 10 }, (_, i) => { const a = Math.PI * i / 5 - Math.PI / 2, k = i % 2 ? r * .45 : r; return `${i ? 'L' : 'M'}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; }).join(' ') + 'Z', fill, w);
const flame = (k = 0, s = 1) => `<g transform="scale(${s})">` + p(['M0 0 Q-34 -14 -26 -52 Q-16 -40 -12 -54 Q-10 -86 10 -104 Q8 -76 22 -66 Q30 -58 30 -76 Q44 -30 0 0 Z', 'M0 0 Q-36 -20 -20 -58 Q-14 -44 -4 -60 Q4 -84 -4 -108 Q22 -88 22 -62 Q32 -52 36 -62 Q40 -22 0 0 Z', 'M0 0 Q-30 -10 -32 -44 Q-20 -40 -16 -60 Q-6 -78 2 -96 Q14 -76 14 -58 Q28 -52 28 -82 Q48 -34 0 0 Z'][k % 3], '#e8622a', 5) +
  `<path d="M0 -4 Q-16 -18 -8 -40 Q0 -34 4 -52 Q20 -28 0 -4 Z" fill="${PALEGOLD}"/></g>`;
function tom(q) {
  const m = q.mouth ?? 0, open = [0, 12, 26][m], f = q, clock = q.clock ?? 0;
  const robe = p('M-66 -432 Q0 -462 66 -432 Q84 -330 92 -220 Q104 -90 128 -8 Q96 12 62 -4 Q30 14 0 -2 Q-34 14 -64 -4 Q-98 12 -126 -8 Q-104 -90 -90 -220 Q-84 -330 -66 -432 Z', GREEN) +
    line('M-46 -200 Q-60 -90 -66 -16 M-4 -190 L-2 -14 M44 -200 Q58 -90 64 -16', 4, DEEPGREEN) +
    star(-54, -128, 17) + star(38, -92, 19) + star(66, -178, 13) + star(-26, -54, 14) + star(-62, -258, 11) + star(56, -290, 12) +
    `<path d="M-120 -30 Q-96 -14 -64 -26 Q-34 -10 0 -24 Q30 -8 62 -26 Q96 -10 122 -30" fill="none" stroke="${GOLD}" stroke-width="9"/>` +
    p('M-90 -224 Q0 -200 91 -224 L93 -204 Q0 -178 -92 -204 Z', GOLD, 4);
  const shoe = p('M-60 -4 Q-60 -22 -28 -20 Q6 -18 20 -4 Q4 6 -60 2 Z', BROWN) + p('M22 -4 Q24 -22 56 -20 Q92 -18 104 -2 Q80 8 22 2 Z', BROWN);
  const up = p('M-28 -20 Q0 -38 28 -20 L34 84 L-32 84 Z', GREEN);
  const low = p('M-26 -14 L26 -14 L56 96 Q4 116 -48 96 Z', GREEN) + `<path d="M55 86 Q4 106 -46 86" fill="none" stroke="${GOLD}" stroke-width="8"/>`;
  const hand = p('M-13 -20 L13 -20 L14 6 Q24 22 22 48 L14 48 L11 30 L9 56 L1 57 L0 32 L-6 54 L-14 52 L-10 28 L-20 40 L-26 34 Q-20 10 -13 -20 Z', SKIN, 4);
  const staff = q.staff ? at(0, 24, line('M0 170 Q8 40 -2 -270', 15) + line('M0 168 Q8 40 -2 -268', 7, BROWN) + p('M-30 -300 Q-46 -262 -2 -256 Q42 -262 28 -300', 'none', 9) + c(-1, -298, 24, q.glow ? PALEGOLD : '#83b7c9') + `<circle cx="-8" cy="-306" r="7" fill="#fff" opacity=".8"/>`, (q.staffRight ? q.ra[0] + q.ra[1] : q.la[0] + q.la[1]) + (q.staffRot ?? 0)) : '';
  const beardSwing = (q.sway ?? 0) * 5;
  const head = p('M-52 -20 L52 -20 L40 34 L-40 34 Z', GREEN) +
    at(4, open * .8, `<g transform="rotate(${n(beardSwing)} 0 -20)">` + p('M-58 -64 Q-74 6 -54 66 Q-46 118 -20 160 Q-14 128 0 112 Q16 134 30 164 Q50 112 58 62 Q74 4 62 -64 Q4 -20 -58 -64 Z', GREY) +
      line('M-38 -20 Q-44 40 -28 96 M-12 -6 Q-14 50 -10 96 M20 -6 Q24 50 22 100 M42 -20 Q48 34 38 84', 3.5, '#a29b88') + '</g>') +
    (open ? `<path d="M-24 -30 Q4 -36 32 -30 L26 ${-28 + open} Q4 ${-16 + open} -18 ${-28 + open} Z" fill="#5c1512" stroke="${INK}" stroke-width="4"/><path d="M-10 -31 L4 -32 L4 -23 L-9 -23 Z M8 -32 L20 -31 L19 -24 L8 -24 Z" fill="#fff6e0"/>` : line('M-16 -26 Q4 -20 26 -28', 4)) +
    p('M-54 -132 Q4 -150 60 -130 Q70 -80 58 -44 Q42 -58 6 -48 Q-34 -58 -54 -42 Q-66 -84 -54 -132 Z', '#e7b98f') +
    `<ellipse cx="-34" cy="-66" rx="12" ry="8" fill="${PINK}" opacity=".7"/>` +
    eyes(-20, 30, -96, 16, { ...f, lid: '#e7b98f' }) +
    brows(-22, 33, -122, 21, f, '#c9c2b0', 14) + brows(-22, 33, -122, 21, f, GREY, 9) +
    p('M8 -100 Q34 -84 60 -58 Q58 -44 34 -48 Q12 -50 6 -60', '#dba37a', 4.5) +
    p('M4 -46 Q-20 -62 -44 -40 Q-62 -26 -76 -34 Q-64 -8 -36 -18 Q-12 -24 6 -32 Q28 -24 48 -18 Q74 -8 84 -36 Q66 -26 52 -40 Q28 -62 4 -46 Z', GREY, 4.5) +
    `<g transform="rotate(${n((q.sway ?? 0) * 2)} 0 -140)">` + p('M-66 -136 Q-44 -250 -18 -318 Q6 -372 78 -372 Q50 -350 52 -322 Q60 -240 74 -136 Z', DEEPGREEN) + line('M-14 -310 Q20 -300 50 -318 M-34 -262 Q10 -244 54 -262', 3.5, '#173e33') +
    p('M-128 -120 Q0 -176 134 -116 Q70 -148 4 -146 Q-66 -146 -128 -120 Z', DEEPGREEN) + p('M-128 -122 Q0 -178 134 -118 L128 -104 Q0 -154 -122 -106 Z', GREEN) +
    p('M22 -222 A26 26 0 1 0 38 -184 A20 20 0 1 1 22 -222 Z', GOLD, 4) + star(-22, -204, 13) + star(16, -286, 11) +
    (q.fire ? at(74, -362, flame(Math.floor(clock / 2), .9), 12) + at(-96, -124, flame(Math.floor(clock / 2) + 1, .5), -16) : '') +
    (q.smoke ? [0, 1, 2].map(i => { const k = ((clock / 26 + i / 3) % 1); return `<circle cx="${n(76 + Math.sin(k * 7 + i) * 16)}" cy="${n(-374 - k * 110)}" r="${n(8 + k * 18)}" fill="#6b5f55" opacity="${n(.6 * (1 - k))}"/>`; }).join('') : '') + '</g>';
  return shoe + `<g transform="rotate(${n(q.lean ?? 0)} 0 -40)">` + arm(-66, -402, q.la, up, low, 80, 88, staff && !q.staffRight ? staff + hand : hand) + robe + at(2, -432, head, q.head ?? 0) + arm(68, -402, q.ra, up, low, 80, 88, staff && q.staffRight ? staff + hand : hand) + '</g>';
}

// ---------- Colin, a python: does what it says, not what you meant ----------
// Snakes don't have ears. Brother Errol had never seen a snake.
function colinHead(q) {
  const open = [0, 13, 28][q.mouth ?? 0], clock = q.clock ?? 0, tongue = !q.mouth && clock % 46 < 5;
  const ear = x => p(`M${x} -52 Q${x - 26} -98 ${x + 4} -106 Q${x + 34} -100 ${x + 24} -54 Z`, SKIN) + line(`M${x + 6} -62 Q${x - 6} -88 ${x + 8} -92 Q${x + 18} -88 ${x + 12} -74`, 3.5, PINK);
  return ear(-84) +
    at(-70, -6, p('M-6 -14 Q40 0 128 -4 Q148 0 144 12 Q124 30 60 32 Q10 32 -16 14 Z', GOLD) + line('M30 14 L34 28 M62 14 L66 30 M94 12 L98 26', 3, '#a87413'), open * .9) +
    (open ? `<path d="M-60 -12 L66 -14 L${60} ${-10 + open * 1.1} L-50 ${open * .3} Z" fill="#5c1512" stroke="${INK}" stroke-width="4"/>` : '') +
    (tongue ? line('M72 -8 L108 -4 L124 -14 M108 -4 L124 8', 5, RED) : '') +
    p('M-94 -20 Q-100 -62 -46 -72 Q0 -78 40 -54 Q84 -44 90 -20 Q86 -4 60 -6 Q0 -2 -54 -4 Q-86 0 -94 -20 Z', BLUE) +
    `<path d="M-78 -40 Q-60 -62 -30 -58 M-40 -30 Q-20 -40 0 -34" stroke="${GOLD}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    e(72, -30, 3, 4, INK, 0) +
    eyes(-8, 30, -58, 17, { ...q, eye: q.eye ?? 'half', lid: '#3a62b8' }) + ear(-50) +
    (q.specs === false ? '' : c(-8, -56, 23, 'none', 4) + c(33, -56, 21, 'none', 4) + line('M-31 -60 L-52 -66', 4));
}
// The body is a fat stroke along `d`: ink, blue, a gold belly line and diamonds.
const colinBody = (d, w = 62, phase = 0) => line(d, w + 10, INK, 'stroke-linecap="round" stroke-linejoin="round"') + line(d, w, BLUE, 'stroke-linecap="round" stroke-linejoin="round"') +
  line(d, w * .52, GOLD, `stroke-dasharray="26 44" stroke-dashoffset="${n(phase)}"`) + line(d, w * .26, DEEPRED, `stroke-dasharray="13 57" stroke-dashoffset="${n(phase - 6.5)}"`);
// Colin sitting up on a coil, for scenes.
function colin(q) {
  const s = (q.sway ?? 0) * 8;
  return colinBody('M-150 -34 Q-190 -60 -140 -70 L120 -70 Q176 -64 128 -32 L-120 -32', 58) + colinBody('M-112 -92 Q-140 -120 -90 -126 L84 -126 Q126 -118 96 -92 L-70 -92', 54, 20) +
    colinBody(`M60 -138 Q-96 -150 -70 -214 Q-40 -270 ${n(-8 + s)} -300 Q${n(26 + s)} -340 ${n(-26 + s)} -372`, 58, 8) + at(6 + s, -384, colinHead(q), q.head ?? 0);
}

// ---------- The Holy Snail: nobody knows why ----------
function snail(q) {
  const clock = q.clock ?? 0, k = Math.sin(clock / 7), stretch = 1 + (q.crawl === false ? 0 : .03 * k), open = [0, 7, 13][q.mouth ?? 0];
  const stalk = (x, tipx, tipy, look) => line(`M${x} -96 Q${x + 4} -130 ${tipx} ${tipy}`, 17) + line(`M${x} -92 Q${x + 4} -130 ${tipx} ${tipy}`, 8, '#dcb98a') + c(tipx, tipy, 14, '#fffaf0', 4.5) + c(tipx + 5 * (q.look ?? 1), tipy, 5.5, INK, 0) + (q.shut ? c(tipx, tipy, 14, '#dcb98a', 4.5) + line(`M${tipx - 11} ${tipy} L${tipx + 11} ${tipy}`, 4) : '');
  const spiral = 'M6 -88 Q16 -108 -4 -114 Q-34 -112 -34 -82 Q-28 -50 10 -52 Q52 -62 46 -112 Q30 -154 -18 -150 Q-74 -138 -74 -78';
  const glove = q.glove === false ? '' : at(128, -196 + k * 2, p('M-22 34 L24 34 L18 10 L-16 10 Z', DARKSTEEL) + p('M-16 12 L16 12 Q24 -8 18 -34 L8 -36 L6 -18 L2 -42 L-8 -42 L-8 -18 L-16 -32 L-24 -28 Q-26 -6 -16 12 Z', STEEL, 4), -8);
  return `<g transform="scale(${n(stretch)} ${n(2 - stretch)})">` +
    p('M-150 0 Q-120 -26 -84 -30 L70 -34 Q88 -60 96 -92 Q112 -122 142 -112 Q170 -96 156 -58 Q146 -10 118 0 Z', '#dcb98a') +
    line('M-116 -6 Q-90 -14 -60 -10 M-20 -10 Q10 -18 40 -12 M70 -12 Q92 -18 104 -26', 3.5, '#a97e4d') +
    (open ? e(148, -62, 9, open, '#5c1512', 4) : line('M138 -58 Q150 -54 157 -64', 4)) + `<ellipse cx="124" cy="-70" rx="10" ry="7" fill="${PINK}" opacity=".7"/>` +
    stalk(118, 110, -164) + stalk(138, 152, -158) + '</g>' +
    at(-8, -12, c(-4, -88, 88, RED) + `<path d="M-88 -110 A88 88 0 0 1 60 -146 A100 100 0 0 0 -88 -110" fill="${GOLD}" opacity=".55"/>` + line(spiral, 13, INK, 'stroke-linecap="round"') + line(spiral, 5.5, GOLD, 'stroke-linecap="round"'), k * 1.5) + glove +
    (q.halo === false ? '' : at(132, -248 + k * 3, e(0, 0, 50, 14, 'none', 15) + `<ellipse cx="0" cy="0" rx="50" ry="14" fill="none" stroke="${PALEGOLD}" stroke-width="8"/>`, -6));
}

// ---------- Brother Errol, who is drawing all this ----------
const QUILL = line('M-14 34 Q0 -30 34 -94', 6) + p('M0 -20 Q-14 -90 42 -146 Q62 -86 16 -14 Z', CREAM, 4) + line('M2 -16 Q14 -70 40 -134', 3);
function errol(q) {
  const open = [0, 9, 20][q.mouth ?? 0];
  const sleeve = p('M-26 -18 Q0 -34 26 -18 L30 70 L-28 70 Z', BROWN), low = p('M-22 -10 L22 -10 L36 74 Q0 88 -32 74 Z', BROWN);
  const hand = p('M-13 -14 L13 -14 Q20 10 12 30 Q0 40 -11 30 Q-20 10 -13 -14 Z', SKIN, 4);
  const ra = q.ra ?? [40, 84], quill = at(4, 16, QUILL, ra[0] + ra[1]);
  const head = at(2, open, p('M-48 -34 Q-46 26 2 34 Q50 28 52 -34 Z', SKIN)) + mouthHole(8, -26, 20, open) +
    p('M-60 -100 Q-58 -152 0 -156 Q60 -152 62 -100 Q66 -58 54 -28 Q4 -20 -50 -28 Q-64 -60 -60 -100 Z', SKIN) +
    p('M-62 -72 Q-82 -118 -48 -142 Q-56 -112 -34 -110 Q-20 -120 0 -114 Q24 -122 40 -110 Q58 -112 52 -142 Q84 -116 64 -70 Q56 -88 44 -92 Q0 -102 -44 -92 Q-56 -88 -62 -72 Z', '#8a5a2e') +
    `<ellipse cx="-32" cy="-46" rx="13" ry="8" fill="${PINK}" opacity=".75"/><ellipse cx="46" cy="-46" rx="9" ry="8" fill="${PINK}" opacity=".75"/><path d="M-26 -140 Q0 -150 20 -142" stroke="#fff" stroke-width="7" opacity=".6" fill="none" stroke-linecap="round"/>` +
    eyes(-18, 26, -72, 13, { eye: 'half', ...q }) + brows(-19, 28, -88, 15, q, '#8a5a2e', 7) + p('M6 -72 Q28 -62 30 -48 Q22 -38 6 -44', '#e8ad84', 4);
  return p('M-96 0 Q-104 -150 -62 -214 Q0 -244 62 -214 Q106 -150 98 0 Z', BROWN) + line('M-34 -150 Q-46 -70 -44 -4 M36 -150 Q48 -70 46 -4', 4, DARKBROWN) +
    arm(-68, -188, q.la ?? [12, 30], sleeve, low, 66, 68, hand) + p('M-70 -206 Q0 -160 72 -206 Q54 -244 0 -246 Q-54 -244 -70 -206 Z', DARKBROWN) + at(0, -222, head, q.head ?? 0) +
    arm(70, -188, ra, sleeve, low, 66, 68, quill + hand);
}

// ---------- A villager, for crowds: `kind` picks a hat and a tunic ----------
function villager(q) {
  const v = q.kind ?? 0, tunic = [BLUE, GOLD, PURPLE, GREEN, RED][v % 5], hatc = [RED, GREEN, GOLD, BROWN, BLUE][v % 5];
  const open = [0, 9, 18][q.mouth ?? 0], walk = q.walk ?? 0;
  const leg = (x, a) => at(x, -120, p('M-13 -6 L13 -6 L10 96 L-10 96 Z', BROWN, 4) + p('M-13 92 L12 92 Q22 104 46 106 L48 118 L-14 118 Z', DARKBROWN, 4), a);
  const sl = p('M-17 -12 Q0 -22 17 -12 L15 60 L-15 60 Z', tunic, 4), lo = p('M-13 -6 L13 -6 L10 50 L-10 50 Z', SKIN, 4), ha = c(0, 6, 13, SKIN, 4) + (q.held ?? '');
  const hats = [p('M-52 -98 Q-30 -150 40 -146 Q86 -150 96 -118 Q50 -112 48 -92 Q0 -108 -52 -98 Z', hatc, 4), p('M-60 -92 Q0 -118 60 -92 L56 -82 Q0 -104 -56 -82 Z', hatc, 4) + p('M-36 -98 Q-30 -146 0 -146 Q32 -146 36 -98 Q0 -112 -36 -98 Z', hatc, 4),
    p('M-50 -60 Q-62 -140 0 -142 Q62 -140 52 -60 Q46 -96 0 -98 Q-44 -96 -50 -60 Z', hatc, 4), p('M-46 -92 Q-40 -130 4 -128 Q48 -128 48 -90 Q0 -106 -46 -92 Z', hatc, 4) + line('M40 -122 Q64 -154 84 -148', 5, RED), p('M-48 -90 Q0 -170 52 -88 Q0 -108 -48 -90 Z', hatc, 4)];
  const head = at(0, open, p('M-38 -28 Q-34 18 2 22 Q40 18 42 -28 Z', SKIN, 4)) + mouthHole(6, -22, 15, open, v % 2) + p('M-46 -96 Q0 -114 48 -94 Q54 -52 42 -22 Q0 -16 -40 -22 Q-52 -52 -46 -96 Z', SKIN, 4) +
    eyes(-14, 22, -62, 10, q) + brows(-15, 24, -78, 11, q, DARKBROWN, 6) + p('M4 -60 Q22 -52 26 -40 Q20 -32 4 -36', '#e8ad84', 3.5) + (v % 3 === 1 ? p('M-36 -24 Q-30 40 4 46 Q38 38 40 -24 Q22 -8 4 -12 Q-16 -8 -36 -24 Z', '#6d3c1b', 4) : '') + hats[v % 5];
  return leg(-18, walk * 24) + leg(18, -walk * 24) + arm(-44, -246, q.la ?? [-10, -8], sl, lo, 56, 48, ha.replace(q.held ?? '\0', '')) + p('M-48 -264 Q0 -284 48 -264 L66 -100 Q0 -84 -64 -100 Z', tunic, 5) + p('M-55 -172 Q0 -160 55 -172 L57 -158 Q0 -146 -57 -158 Z', DARKBROWN, 3) +
    at(0, -268, head, q.head ?? 0) + arm(44, -246, q.ra ?? [14, 14], sl, lo, 56, 48, ha);
}
const PUPPETS = { render, tom, colin, snail, errol, villager };
const DEFS = `<defs><pattern id="mail" width="13" height="11" patternUnits="userSpaceOnUse"><path d="M0 3 Q3.2 9 6.5 3 Q9.7 9 13 3" fill="none" stroke="#59626a" stroke-width="2.1"/></pattern></defs>`;
