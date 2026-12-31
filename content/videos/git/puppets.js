// The cut-paper cast of The Golden Ruins, drawn entirely in code: every puppet is an SVG string worked out from a pose
// (joint angles, a face) and how open its mouth is. The origin is between the feet, up is negative, and everyone faces
// right until flipped. The commands are people here (and one elephant). See content/videos/git/README.md.
const INK = '#160f26', SKIN = '#d9a273', PALE = '#ecd3bd', BROWNSKIN = '#a96d45', PINK = '#d9785f', RED = '#cf3345', DEEPRED = '#8c1d35', GOLD = '#e9b949', PALEGOLD = '#f8dc8c',
  PLUM = '#4a2560', VIOLET = '#8d55c4', TEAL = '#1f9c98', DEEPTEAL = '#12605f', ROSE = '#e58aa6', NAVY = '#1d2550', CREAM = '#fff3d6', STEEL = '#b9c1cf', DARKSTEEL = '#737c91', WOOD = '#9a6034', DARKWOOD = '#5d3618', GREY = '#8f95a8', GREEN = '#58b368';
const n = x => Number(x.toFixed(2));
const p = (d, fill = 'none', w = 5, extra = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const line = (d, w = 4, color = INK, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const c = (x, y, r, fill = 'none', w = 5, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const e = (x, y, rx, ry, fill = 'none', w = 5, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const blot = (x, y, rx, ry, fill, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${o}"/>`;
const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${n(sx)} ${n(sy)})` : ''}">${inner}</g>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- faces ----------
// `eye`: normal, wide, half, shut, love, tear. `look`: -1..1, `lookY`. `brow`: how high, `tilt`: angry (+) or worried (-).
function eyes(x1, x2, y, r, f) {
  const one = (x, k) => {
    if (f.eye === 'happy') return line(`M${x - r} ${y + 4} Q${x} ${y - r * 1.1} ${x + r} ${y + 4}`, 6);
    if (f.shut || f.eye === 'shut') return line(`M${x - r} ${y + 2} Q${x} ${y + r * .8} ${x + r} ${y + 2}`, 5);
    if (f.eye === 'star') return p(Array.from({ length: 10 }, (_, i) => { const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .6 : r * 1.4; return `${i ? 'L' : 'M'}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join(' ') + 'Z', PALEGOLD, 4);
    const wide = f.eye === 'wide' ? 1.36 : 1, dx = (f.look ?? .4) * r * .42, dy = (f.lookY ?? 0) * r * .4;
    const lid = f.eye === 'half' ? `<path d="M${x - r - 1} ${y - 1} A${r + 1} ${r * 1.15} 0 0 1 ${x + r + 1} ${y - 1} Z" fill="${f.lid ?? SKIN}" stroke="${INK}" stroke-width="4.5"/>` : '';
    const wet = f.eye === 'tear' ? `<path d="M${x + (k ? 6 : -6)} ${y + r} q-9 18 0 26 q9 -8 0 -26 Z" fill="#8fd3f0" stroke="${INK}" stroke-width="3"/>` : '';
    return e(x, y, r * wide, r * 1.12 * wide, '#fffaf0', 4.5) + c(x + dx, y + dy, r * (f.eye === 'wide' ? .3 : f.eye === 'tear' ? .62 : .46), INK, 0) + (f.eye === 'tear' ? `<circle cx="${n(x + dx - 3)}" cy="${n(y + dy - 4)}" r="4" fill="#fff"/>` : '') + lid + wet;
  };
  return one(x1, 0) + one(x2, 1);
}
const brows = (x1, x2, y, w, f, color, thick = 9) => [[x1, 1], [x2, -1]].map(([x, s]) =>
  at(x, y - (f.brow ?? 0), line(`M${-w} 4 Q0 -7 ${w} 4`, thick, color, 'stroke-linecap="round"'), s * (f.tilt ?? 0))).join('');
const mouth = (x, y, w, open, f, shut = 'smile') => {
  const smile = f.smile ?? { smile: .5, flat: 0, sour: -.6 }[shut];
  if (open < 2) return line(`M${x - w * .8} ${y} Q${x} ${n(y + smile * 26)} ${x + w * .8} ${y}`, 5, INK, 'stroke-linecap="round"');
  return `<path d="M${x - w} ${y} Q${x} ${n(y - 5 + smile * 4)} ${x + w} ${y} L${n(x + w * .8)} ${y + open} Q${x} ${y + open + 11} ${n(x - w * .8)} ${y + open} Z" fill="#5c1522" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M${n(x - w * .7)} ${y} L${n(x + w * .7)} ${y} L${n(x + w * .6)} ${n(y + Math.min(9, open * .4))} L${n(x - w * .6)} ${n(y + Math.min(9, open * .4))} Z" fill="#fff6e0"/>` + (open > 18 ? blot(x, y + open + 1, w * .45, 6, PINK) : '');
};
// An arm of two jointed pieces. `a` is [shoulder, elbow] in degrees: 0 hangs down, 90 points right, -90 left, 180 up.
const arm = (x, y, a, up, low, upLen, lowLen, hand) => at(x, y, up + at(0, upLen, low + at(0, lowLen, hand), -a[1]), -a[0]);
const hand = (skin, s = 1) => `<g transform="scale(${s})">` + p('M-14 -10 L14 -10 Q22 12 14 34 Q2 45 -10 36 Q-24 14 -14 -10 Z', skin, 5) + line('M-4 35 L-3 17 M6 35 L6 18', 3) + p('M13 0 Q28 6 24 20 Q16 22 10 14', skin, 4) + '</g>';
const level = q => q.ra[0] + q.ra[1]; // undoes the right arm's turn, so what's held stays upright

// ---------- Grand Vizier Rebasir: host, villain, owner of the envelopes ----------
function vizier(q) {
  const m = q.mouth ?? 0, open = [0, 14, 30][m], sway = q.sway ?? 0;
  const sleeve = p('M-26 -18 Q0 -36 26 -18 L34 86 L-32 86 Z', PLUM), low = p('M-26 -12 L26 -12 L52 86 Q4 108 -46 86 Z', PLUM) + line('M51 76 Q4 98 -45 76', 9, GOLD);
  const robe = p('M-62 -424 Q0 -452 62 -424 Q86 -320 88 -230 Q104 -90 136 -6 Q70 14 0 2 Q-70 14 -136 -6 Q-104 -90 -88 -230 Q-86 -320 -62 -424 Z', PLUM) +
    `<path d="M-24 -400 L-30 0 Q0 8 30 0 L24 -400 Z" fill="${VIOLET}" stroke="${INK}" stroke-width="4"/>` + line('M-30 -210 L-36 -4 M30 -210 L36 -4', 6, GOLD) + line('M-66 -200 Q-86 -90 -92 -14 M66 -200 Q86 -90 92 -14', 4, '#321843') +
    `<path d="M-134 -12 Q-70 8 0 -4 Q70 8 134 -12" fill="none" stroke="${GOLD}" stroke-width="12"/>` + p('M-90 -240 Q0 -216 90 -240 L92 -206 Q0 -180 -92 -206 Z', GOLD) + p('M0 -240 L22 -212 L0 -184 L-22 -212 Z', RED, 5);
  const collar = p('M-20 -424 L-104 -520 Q-96 -430 -46 -384 Z', VIOLET) + p('M20 -424 L104 -520 Q96 -430 46 -384 Z', VIOLET) + line('M-98 -508 Q-88 -432 -46 -394 M98 -508 Q88 -432 46 -394', 5, GOLD);
  const head = at(3, open * .9, p('M-46 -34 Q-50 10 -22 34 Q-6 62 4 116 Q14 62 32 34 Q54 10 50 -34 Z', '#1b1226')) + mouth(6, -30, 24, open, { smile: .4, ...q }, 'smile') +
    p('M-50 -124 Q4 -144 56 -122 Q64 -76 54 -38 Q30 -52 4 -44 Q-24 -52 -46 -38 Q-60 -78 -50 -124 Z', PALE) + blot(-30, -60, 12, 7, PINK, .5) +
    eyes(-18, 28, -88, 15, { ...q, lid: '#d8b8c9' }) + brows(-20, 31, -112, 20, { ...q, tilt: (q.tilt ?? 0) + 14 }, '#1b1226', 10) + p('M6 -90 Q34 -74 50 -46 Q44 -36 24 -42 Q10 -46 6 -54', '#dcb9a2', 4.5) +
    p('M4 -42 Q-16 -54 -34 -42 Q-50 -32 -62 -48 Q-56 -26 -34 -28 Q-12 -30 4 -36 Q24 -30 44 -28 Q64 -26 70 -48 Q58 -32 44 -42 Q24 -54 4 -42 Z', '#1b1226', 3) +
    at(0, 0, p('M-70 -118 Q-104 -190 -46 -230 Q4 -262 58 -228 Q112 -186 76 -114 Q4 -142 -70 -118 Z', VIOLET) + line('M-84 -160 Q-20 -200 70 -128 M-66 -212 Q10 -214 88 -156 M-22 -242 Q40 -238 86 -196', 5, PLUM) + p('M-74 -122 Q4 -152 80 -118 L78 -98 Q4 -132 -72 -102 Z', '#a872da') +
      (q.plume === false ? '' : at(2, -186, p('M0 0 Q-34 -70 14 -132 Q60 -146 58 -112 Q34 -112 30 -84 Q40 -40 0 0 Z', '#fffaf0', 4.5) + line('M2 -6 Q-2 -70 36 -120', 3, GREY), sway * 6)) + c(2, -176, 19, GOLD) + c(2, -176, 11, RED, 3), (q.wonky ?? 0));
  const L = q.la ?? [-30, -20], R = q.ra ?? [30, 20];
  return p('M-70 -4 Q-66 -26 -30 -24 L-20 -2 Z M20 -2 L30 -24 Q80 -30 96 -2 Z', '#2b1838') + `<g transform="rotate(${n(q.lean ?? 0)} 0 -40)">` + collar + (q.cross ? '' : arm(-64, -396, L, sleeve, low, 82, 82, hand(PALE))) + robe + (q.cross ? arm(-64, -396, L, sleeve, low, 82, 82, hand(PALE)) : '') + at(2, -420, head, q.head ?? 0) + arm(66, -396, R, sleeve, low, 82, 82, (q.held ? at(4, 30, q.held, level({ ra: R })) : '') + hand(PALE)) + '</g>';
}

// ---------- Princess Shirin: the judge. She has run all of these ----------
function princess(q) {
  const open = [0, 11, 23][q.mouth ?? 0], sway = q.sway ?? 0;
  const sleeve = p('M-20 -14 Q0 -30 20 -14 L20 74 L-18 74 Z', TEAL), low = p('M-18 -10 L18 -10 L24 70 L-22 70 Z', TEAL) + line('M23 62 L-21 62', 7, GOLD);
  const veil = `<g transform="rotate(${n(sway * 2)} 0 -470)">` + p('M-56 -500 Q0 -560 58 -500 Q92 -380 108 -190 Q60 -170 40 -200 L-44 -200 Q-66 -170 -108 -190 Q-92 -380 -56 -500 Z', ROSE) + line('M-70 -420 Q-84 -300 -88 -200 M72 -420 Q84 -300 90 -200', 4, '#c0637f') + '</g>';
  const gown = p('M-50 -368 Q0 -392 50 -368 Q62 -300 48 -232 Q84 -110 112 -4 Q0 16 -112 -4 Q-84 -110 -48 -232 Q-62 -300 -50 -368 Z', TEAL) + line('M-26 -210 Q-44 -90 -48 -8 M2 -214 L2 -4 M28 -210 Q46 -90 50 -8', 4, DEEPTEAL) + `<path d="M-110 -16 Q0 4 110 -16" fill="none" stroke="${GOLD}" stroke-width="13"/>` +
    p('M-50 -246 Q0 -230 50 -246 L52 -222 Q0 -204 -52 -222 Z', GOLD) + p('M-26 -376 Q2 -336 30 -376 Q2 -390 -26 -376 Z', SKIN, 4);
  const hair = p('M-60 -86 Q-76 40 -58 104 Q-30 118 -26 60 L-30 -60 Z M62 -86 Q78 40 60 104 Q34 118 32 60 L34 -60 Z', '#241426');
  const head = p('M-15 -26 L17 -26 L17 22 L-13 22 Z', SKIN, 4) + hair + at(2, open * .8, p('M-38 -30 Q-32 20 4 26 Q38 20 44 -30 Z', SKIN)) + p('M-46 -110 Q0 -132 52 -110 Q60 -66 46 -26 Q4 -14 -40 -26 Q-54 -66 -46 -110 Z', SKIN) + mouth(8, -26, 16, open, { smile: .3, ...q }, 'smile') +
    blot(-28, -44, 11, 8, PINK, .6) + blot(42, -44, 7, 8, PINK, .6) + eyes(-17, 27, -72, 14, q) + line('M-34 -80 L-42 -88 M44 -80 L52 -88', 5) + brows(-18, 29, -98, 15, q, '#241426', 7) + p('M8 -70 Q22 -56 22 -48 Q16 -42 6 -46', '#c48a5c', 4) +
    p('M-56 -80 Q-66 -146 4 -152 Q74 -146 62 -78 Q50 -120 4 -124 Q-38 -120 -56 -80 Z', '#241426') + p('M-58 -112 Q4 -146 66 -110 L64 -96 Q4 -132 -56 -98 Z', GOLD, 4) + p('M4 -148 L18 -128 L4 -108 L-10 -128 Z', TEAL, 4);
  const L = q.la ?? [-16, -10], R = q.ra ?? [20, 30];
  return `<g transform="rotate(${n(q.lean ?? 0)} 0 -40)">` + veil + (q.cross ? '' : arm(-48, -344, L, sleeve, low, 68, 68, hand(SKIN, .86))) + gown + (q.cross ? arm(-48, -344, L, sleeve, low, 68, 68, hand(SKIN, .86)) : '') + at(0, -376, head, q.head ?? 0) + arm(50, -344, R, sleeve, low, 68, 68, (q.held ? at(4, 26, q.held, level({ ra: R })) : '') + hand(SKIN, .86)) + '</g>';
}

// ---------- The Prince: he brought the work ----------
function prince(q) {
  const open = [0, 12, 26][q.mouth ?? 0], walk = q.walk ?? 0, sway = q.sway ?? 0;
  const leg = (x, a) => at(x, -160, p('M-26 -10 L24 -10 L20 128 L-20 128 Z', CREAM) + p('M-20 126 L20 126 Q34 142 66 146 Q72 160 60 162 L-22 162 Z', RED), a);
  const sleeve = p('M-21 -14 Q0 -28 21 -14 L20 66 L-19 66 Z', CREAM), low = p('M-16 -8 L16 -8 L13 58 L-13 58 Z', SKIN);
  const body = p('M-54 -322 Q0 -344 54 -322 L50 -160 Q0 -146 -50 -160 Z', CREAM) + p('M-56 -322 Q-34 -334 -18 -334 L-12 -170 Q-34 -160 -52 -164 Z M56 -322 Q34 -334 18 -334 L20 -170 Q36 -160 52 -164 Z', '#2f63c4') + p('M-54 -186 Q0 -170 54 -186 L56 -154 Q0 -138 -56 -154 Z', RED) +
    p('M-50 -178 Q-86 -160 -92 -108 Q-74 -112 -62 -128 Q-58 -104 -46 -98 Q-44 -140 -36 -164 Z', DEEPRED) + (q.key === false ? '' : line('M-20 -330 Q2 -286 22 -330', 4, GOLD) + at(2, -284, KEY, 0, .5));
  const head = p('M-15 -22 L17 -22 L17 18 L-13 18 Z', SKIN, 4) + at(2, open * .85, p('M-42 -30 Q-38 22 4 28 Q44 22 48 -30 Z', SKIN)) + p('M-50 -112 Q0 -134 56 -112 Q64 -66 50 -26 Q4 -14 -44 -26 Q-58 -66 -50 -112 Z', SKIN) + mouth(8, -27, 21, open, q, 'smile') + blot(-30, -44, 12, 8, PINK, .6) + blot(44, -44, 8, 8, PINK, .6) +
    eyes(-18, 28, -72, 15, q) + p('M-66 -84 Q-84 -170 0 -172 Q84 -172 66 -84 Q56 -120 40 -116 Q0 -104 -36 -116 Q-56 -120 -66 -84 Z', '#33201c') + brows(-19, 30, -99, 16, q, '#33201c', 9) + p('M8 -70 Q26 -56 26 -46 Q18 -40 6 -44', '#c48a5c', 4) +
    `<g transform="rotate(${n(sway * 7)} -62 -118)">` + p('M-58 -128 Q-104 -130 -124 -96 Q-104 -100 -98 -92 Q-112 -78 -110 -58 Q-84 -84 -56 -104 Z', '#fffaf0', 4.5) + '</g>' + p('M-66 -122 Q2 -152 70 -120 L68 -98 Q2 -130 -64 -100 Z', '#fffaf0', 5);
  const L = q.la ?? [-14, -10], R = q.ra ?? [14, 20];
  return leg(-26, walk * 26 + (q.legs ?? 0)) + leg(26, -walk * 26 - (q.legs ?? 0)) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -160)">` + (q.back ? arm(-52, -300, L, sleeve, low, 60, 56, hand(SKIN, .9)) : '') + body + (q.back ? '' : arm(-52, -300, L, sleeve, low, 60, 56, hand(SKIN, .9))) + at(0, -334, head, q.head ?? 0) + arm(54, -300, R, sleeve, low, 60, 56, (q.held ? at(4, 26, q.held, level({ ra: R })) : '') + hand(SKIN, .9)) + '</g>';
}
const KEY = c(0, -34, 26, GOLD, 5) + c(0, -34, 11, INK, 0) + p('M-7 -10 L7 -10 L7 62 L28 62 L28 46 L18 46 L18 34 L7 34 L7 76 L-7 76 Z', GOLD, 5);

// ---------- git branch -D: an executioner who believes in good service ----------
function axeman(q) {
  const open = [0, 9, 18][q.mouth ?? 0], walk = q.walk ?? 0;
  const leg = (x, a) => at(x, -130, p('M-30 -10 L30 -10 L24 104 L-24 104 Z', '#2c2f45') + p('M-26 100 L26 100 Q42 114 76 118 L78 132 L-28 132 Z', INK), a);
  const sleeve = p('M-30 -20 Q0 -44 30 -20 L28 78 L-26 78 Z', '#f4efe4'), low = p('M-22 -10 L22 -10 L18 66 L-18 66 Z', SKIN) + p('M-24 -14 L24 -14 L24 6 L-24 6 Z', '#f4efe4', 4);
  const body = p('M-98 -352 Q0 -388 98 -352 Q112 -230 84 -128 Q0 -104 -84 -128 Q-112 -230 -98 -352 Z', '#f4efe4') + p('M-98 -352 Q-60 -372 -34 -374 L-6 -270 L-10 -116 Q-52 -114 -84 -128 Q-112 -230 -98 -352 Z M98 -352 Q60 -372 34 -374 L6 -270 L10 -116 Q52 -114 84 -128 Q112 -230 98 -352 Z', '#363a56') + c(0, -232, 6, GOLD, 3) + c(0, -196, 6, GOLD, 3) + p('M-70 -312 h34 v26 h-34 Z', CREAM, 3);
  const bow = at(0, -366, p('M0 0 L-44 -24 L-44 24 Z M0 0 L44 -24 L44 24 Z', RED, 5) + c(0, 0, 11, DEEPRED, 4));
  const head = at(2, open, p('M-44 -36 Q-40 18 4 24 Q44 18 50 -36 Z', '#22253a')) + p('M-66 0 Q-82 -90 -40 -140 Q-10 -176 10 -196 Q22 -168 46 -138 Q86 -88 70 0 Q50 -14 48 -34 L-42 -34 Q-46 -12 -66 0 Z', '#22253a') + p('M-46 -92 Q4 -110 54 -92 Q60 -72 50 -58 Q4 -48 -42 -58 Q-54 -72 -46 -92 Z', SKIN, 4) + eyes(-17, 27, -76, 13, { eye: 'happy', ...q, ...(q.shut ? { eye: 'shut' } : {}) }) +
    p('M-20 -36 Q4 -46 32 -36 Q34 -20 4 -14 Q-22 -20 -20 -36 Z', SKIN, 4) + mouth(6, -32, 14, open, { smile: .7, ...q });
  const L = q.la ?? [-20, 20], R = q.ra ?? [24, 40], axe = q.axe === false ? '' : at(0, 20, line('M0 190 L0 -170', 20) + line('M0 188 L0 -168', 11, WOOD) + p('M-6 -178 Q50 -200 92 -230 Q118 -140 92 -62 Q50 -92 -6 -112 Z', STEEL) + line('M84 -218 Q106 -140 84 -74', 5, '#fff'), -(L[0] + L[1]));
  return leg(-44, walk * 20) + leg(44, -walk * 20) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -130)">` + body + bow + at(0, -386, head, q.head ?? 0) + arm(-92, -330, L, sleeve, low, 72, 64, axe + hand(SKIN)) + arm(92, -330, R, sleeve, low, 72, 64, (q.held ? at(4, 26, q.held, level({ ra: R })) : '') + hand(SKIN)) + '</g>';
}

// ---------- git reset --hard: does one thing ----------
function hard(q) {
  const open = [0, 13, 30][q.mouth ?? 0], walk = q.walk ?? 0;
  const leg = (x, a) => at(x, -120, p('M-34 -14 L34 -14 L24 96 L-24 96 Z', BROWNSKIN) + p('M-28 84 L28 84 Q44 104 74 108 L76 122 L-30 122 Z', DARKWOOD), a);
  const sleeve = p('M-40 -26 Q0 -66 40 -26 Q54 30 28 84 L-28 84 Q-54 30 -40 -26 Z', BROWNSKIN) + line('M-14 30 Q10 46 26 24', 4, '#7d4d2f'), low = p('M-28 -14 Q0 -26 28 -14 Q38 30 20 72 L-20 72 Q-38 30 -28 -14 Z', BROWNSKIN) + p('M-24 52 L24 52 L22 74 L-22 74 Z', DARKWOOD, 4);
  const body = p('M-150 -352 Q-80 -410 0 -396 Q80 -410 150 -352 Q136 -210 74 -118 Q0 -98 -74 -118 Q-136 -210 -150 -352 Z', BROWNSKIN) + p('M-86 -374 Q-50 -300 0 -296 Q50 -300 86 -374 L104 -368 Q112 -230 76 -112 Q0 -92 -76 -112 Q-112 -230 -104 -368 Z', RED) + [-262, -222, -182, -142].map(y => line(`M${n(-101 - (y + 262) * .16)} ${y} Q0 ${y + 16} ${n(101 + (y + 262) * .16)} ${y}`, 12, CREAM)).join('') + p('M-82 -142 Q0 -122 82 -142 L80 -112 Q0 -92 -80 -112 Z', DARKWOOD) + c(0, -122, 16, GOLD);
  const head = at(4, open, p('M-48 -40 Q-46 22 4 28 Q52 22 54 -40 Z', BROWNSKIN)) + p('M-50 -110 Q4 -146 58 -110 Q68 -66 54 -24 Q4 -14 -46 -24 Q-60 -66 -50 -110 Z', BROWNSKIN) + mouth(6, -24, 25, open, { smile: -.3, ...q }, 'flat') + eyes(-14, 26, -74, 11, { ...q, lid: '#8d5836' }) + p('M-42 -96 Q4 -114 54 -96 L52 -82 Q4 -98 -38 -82 Z', '#2b1a16', 3) + p('M4 -70 Q30 -66 32 -48 Q20 -38 0 -44', '#8d5836', 4) +
    p('M4 -38 Q-20 -54 -46 -36 Q-74 -22 -74 -54 Q-88 -10 -46 -16 Q-14 -18 4 -28 Q26 -18 54 -16 Q96 -10 82 -54 Q82 -22 54 -36 Q28 -54 4 -38 Z', '#2b1a16', 4);
  const L = q.la ?? [-40, 60], R = q.ra ?? [40, 50], mal = q.mallet === false ? '' : at(2, 24, line('M0 170 L0 -150', 24) + line('M0 168 L0 -150', 14, WOOD) + p('M-96 -236 Q0 -252 96 -236 L96 -136 Q0 -120 -96 -136 Z', WOOD, 6) + p('M-96 -236 L-66 -240 L-66 -132 L-96 -136 Z M96 -236 L66 -240 L66 -132 L96 -136 Z', DARKSTEEL, 5), level({ ra: R }) + (q.swing ?? 0));
  return leg(-48, walk * 18) + leg(48, -walk * 18) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -120)">` + arm(-132, -340, L, sleeve, low, 80, 70, hand(BROWNSKIN, 1.25)) + body + at(0, -388, head, q.head ?? 0) + arm(134, -340, R, sleeve, low, 80, 70, mal + hand(BROWNSKIN, 1.25)) + '</g>';
}

// ---------- git clean -fdx: loves her job ----------
function cleaner(q) {
  const open = [0, 13, 27][q.mouth ?? 0], walk = q.walk ?? 0;
  const leg = (x, a) => at(x, -100, p('M-14 -10 L14 -10 L12 80 L-12 80 Z', PALE, 4) + p('M-16 74 L14 74 Q26 86 54 90 L56 102 L-18 102 Z', '#e4572e'), a);
  const sleeve = p('M-22 -16 Q0 -34 22 -16 L22 60 L-20 60 Z', '#6fc2e8'), low = p('M-16 -8 L16 -8 L14 40 L-14 40 Z', PALE, 4) + p('M-20 24 L20 24 L17 66 L-17 66 Z', '#ffd23f');
  const body = p('M-60 -310 Q0 -334 60 -310 Q74 -230 64 -190 L96 -84 Q0 -58 -96 -84 L-64 -190 Q-74 -230 -60 -310 Z', '#6fc2e8') + p('M-38 -300 L38 -300 L46 -196 L66 -78 Q0 -60 -66 -78 L-46 -196 Z', CREAM) + line('M-62 -196 Q0 -180 62 -196', 9, '#e4572e') + p('M-24 -160 h48 v40 q-24 14 -48 0 Z', '#ffe6b0', 4) + [-80, -20, 30, 76].map((x, i) => c(x * .9, -100 - (i % 2) * 14, 5, '#fff', 0)).join('');
  const head = p('M-14 -20 L16 -20 L16 16 L-12 16 Z', PALE, 4) + at(2, open * .9, p('M-42 -32 Q-38 24 4 30 Q44 24 48 -32 Z', PALE)) + p('M-50 -108 Q0 -128 56 -108 Q64 -66 50 -26 Q4 -14 -44 -26 Q-58 -66 -50 -108 Z', PALE) + mouth(8, -30, 24, open, { smile: 1, ...q }) + blot(-30, -46, 14, 10, PINK, .85) + blot(46, -46, 9, 10, PINK, .85) + eyes(-17, 27, -72, 14, q) + brows(-18, 29, -98, 14, q, '#b5502a', 7) + p('M8 -68 Q24 -56 24 -48 Q16 -42 6 -46', '#d9b092', 4) +
    p('M-40 -112 Q-30 -146 4 -132 Q36 -148 48 -110 Q30 -120 22 -108 Q4 -122 -12 -108 Q-26 -120 -40 -112 Z', '#e0733a', 4) + p('M-62 -84 Q-84 -168 0 -172 Q88 -168 68 -82 Q56 -128 4 -132 Q-44 -128 -62 -84 Z', '#e4572e') + [[-44, -128], [-14, -152], [24, -154], [54, -126]].map(([x, y]) => c(x, y, 7, CREAM, 0)).join('') + at(6, -170, p('M0 4 Q-40 -44 -50 -10 Q-40 12 0 4 Q46 -46 54 -10 Q42 14 0 4 Z', '#e4572e', 4.5));
  const L = q.la ?? [-20, 40], R = q.ra ?? [30, 40], broom = q.broom === false ? '' : at(4, 24, line('M0 -190 L0 120', 15) + line('M0 -188 L0 120', 8, WOOD) + p('M-34 112 L34 112 L58 196 Q0 214 -58 196 Z', PALEGOLD) + line('M-26 124 L-40 196 M-8 124 L-12 202 M10 124 L14 202 M26 124 L42 196', 3.5, '#a87413') + p('M-36 104 L36 104 L38 126 L-38 126 Z', RED, 4), level({ ra: R }) + (q.sweep ?? 0));
  return leg(-28, walk * 26) + leg(28, -walk * 26) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -100)">` + arm(-56, -288, L, sleeve, low, 58, 58, hand('#ffd23f')) + body + at(0, -318, head, q.head ?? 0) + arm(58, -288, R, sleeve, low, 58, 58, broom + hand('#ffd23f')) + '</g>';
}

// ---------- git add . : just picks things up ----------
function dot(q) {
  const open = [0, 9, 19][q.mouth ?? 0], walk = q.walk ?? 0, full = q.full ?? 0; // full: how stuffed her bag is, 0 to 1
  const shoes = at(-22, 0, p('M-22 -20 L14 -20 Q34 -12 36 0 L-22 0 Z', DARKWOOD, 4), walk * 12) + at(24, 0, p('M-22 -20 L14 -20 Q34 -12 36 0 L-22 0 Z', DARKWOOD, 4), -walk * 12);
  const sleeve = p('M-18 -14 Q0 -28 18 -14 L18 48 L-17 48 Z', '#b79ae0'), low = p('M-16 -8 L16 -8 L14 40 L-13 40 Z', '#b79ae0');
  const body = p('M-54 -196 Q0 -224 54 -196 Q78 -110 82 -18 Q0 2 -82 -18 Q-78 -110 -54 -196 Z', '#6d7fce') + [[-46, -70], [-10, -100], [30, -64], [54, -100], [-54, -120], [8, -44], [-26, -36], [56, -34]].map(([x, y]) => c(x, y, 5.5, CREAM, 0)).join('') + p('M-60 -200 Q0 -232 60 -200 Q84 -150 74 -112 Q30 -134 4 -108 Q-26 -134 -74 -112 Q-84 -150 -60 -200 Z', '#b79ae0') + line('M-66 -120 L-72 -104 M-46 -128 L-50 -110 M-24 -126 L-24 -108 M28 -126 L30 -108 M48 -128 L54 -110 M68 -120 L76 -104', 4, '#8a6bbd') + c(4, -150, 13, GOLD, 4);
  const k = (1 + full * .75) * .62, bag = q.bag === false ? '' : at(0, 14, line('M-40 34 Q-44 -26 0 -28 Q44 -26 40 34', 12) + line('M-40 34 Q-44 -26 0 -28 Q44 -26 40 34', 5, WOOD) + (q.stuff ?? '') + `<g transform="translate(0 12) scale(${n(k)} ${n(.62 + full * .16)})">` + p('M-60 30 L60 30 Q82 84 70 126 Q0 142 -70 126 Q-82 84 -60 30 Z', '#b8433f') + p('M-64 24 L64 24 L62 46 Q0 58 -62 46 Z', GOLD, 4) + c(0, 92, 20, CREAM, 4) + '</g>', 0);
  const head = at(2, open * .7, p('M-40 -34 Q-36 16 4 22 Q42 16 48 -34 Z', PALE)) + c(-4, -148, 34, '#dfe3ee') + line('M-24 -156 Q-4 -138 18 -158 M-20 -140 Q0 -126 16 -142', 3.5, GREY) + p('M-48 -100 Q0 -124 56 -100 Q64 -62 50 -24 Q4 -12 -42 -24 Q-56 -62 -48 -100 Z', PALE) + p('M-58 -64 Q-74 -134 4 -138 Q80 -134 64 -64 Q56 -104 26 -110 Q4 -96 -22 -110 Q-50 -104 -58 -64 Z', '#dfe3ee') + mouth(8, -28, 17, open, { smile: 1.1, ...q }) + blot(-28, -40, 14, 10, PINK, .8) + blot(46, -40, 9, 10, PINK, .8) + line('M-40 -30 Q-46 -36 -44 -44 M56 -30 Q60 -36 58 -44', 3) +
    eyes(-17, 29, -66, 12, { eye: 'happy', ...q }) + c(-17, -66, 24, 'none', 5) + c(29, -66, 24, 'none', 5) + line('M7 -68 Q6 -74 5 -68', 5) + `<circle cx="-17" cy="-66" r="22" fill="#fff" opacity="${q.glint ?? .16}"/><circle cx="29" cy="-66" r="22" fill="#fff" opacity="${q.glint ?? .16}"/>` + p('M8 -58 Q20 -50 20 -42 Q12 -38 4 -42', '#d9b092', 3.5);
  const L = q.la ?? [-10, 26], R = q.ra ?? [14, 10];
  return shoes + `<g transform="rotate(${n(q.lean ?? 0)} 0 0)">` + (q.bagLeft ? '' : arm(-50, -184, L, sleeve, low, 46, 42, hand(PALE, .74))) + body + at(4, -204, head, q.head ?? 0) + arm(50, -184, R, sleeve, low, 46, 42, (q.held ? at(4, 20, q.held, level({ ra: R })) : at(2, 10, bag, level({ ra: R }) + (q.sway ?? 0) * 2)) + hand(PALE, .74)) + '</g>';
}

// ---------- git push --force: means no harm, does it anyway ----------
function elephant(q) {
  const walk = q.walk ?? 0, sway = q.sway ?? 0, G = '#8c93b8', D = '#666d94', lift = q.trunk ?? 0; // trunk: 0 hangs, 1 trumpets
  const leg = (x, a, col) => at(x, -170, p('M-46 -20 L46 -20 L42 166 Q0 178 -42 166 Z', col) + [-24, 0, 24].map(y => line(`M${y - 9} 168 Q${y} 152 ${y + 9} 168`, 4)).join(''), a);
  const trunk = `M246 -300 Q${n(322)} ${n(-250 - lift * 120)} ${n(318 + lift * 30)} ${n(-150 - lift * 250)} Q${n(312 + lift * 40)} ${n(-90 - lift * 330)} ${n(352 + lift * 34)} ${n(-84 - lift * 380)}`;
  const head = p('M108 -400 Q190 -466 266 -404 Q314 -340 268 -262 Q210 -210 130 -250 Q72 -320 108 -400 Z', G) + line(trunk, 74, INK, 'stroke-linecap="round"') + line(trunk, 62, G, 'stroke-linecap="round"') + line(`M${n(292)} ${n(-226 - lift * 80)} l26 -10 M${n(296 + lift * 14)} ${n(-186 - lift * 160)} l30 -4`, 4, D) +
    p('M226 -254 Q250 -196 300 -206 Q286 -226 268 -268 Z', '#fffaf0') + eyes(206, 254, -340, 13, { look: .5, ...q, lid: G }) + brows(206, 256, -366, 15, q, D, 8) + blot(214, -296, 16, 10, PINK, .6) +
    `<g transform="rotate(${n((q.flap ?? 0) * 18 + sway * 3)} 130 -380)">` + p('M140 -420 Q20 -470 2 -340 Q-2 -230 76 -214 Q130 -240 146 -300 Z', G) + p('M120 -398 Q44 -430 30 -336 Q30 -262 78 -246 Q112 -268 122 -312 Z', ROSE, 4) + '</g>' + at(196, -424, p('M-46 4 Q0 -14 46 4 L36 -62 Q0 -76 -36 -62 Z', RED) + c(0, -72, 12, GOLD, 4) + line('M-42 -10 Q0 -26 42 -10', 9, GOLD), 6);
  return leg(-150, walk * 13, D) + leg(110, -walk * 13, D) + line(`M-270 -300 Q-330 -260 ${n(-310 + sway * 16)} -180`, 16) + line(`M-270 -300 Q-330 -260 ${n(-310 + sway * 16)} -182`, 8, G) + p('M-280 -260 Q-280 -440 -60 -444 Q150 -440 176 -290 Q180 -160 60 -146 Q-120 -128 -220 -156 Q-280 -190 -280 -260 Z', G) + p('M-190 -440 Q-60 -474 60 -440 L78 -262 Q-60 -232 -206 -262 Z', RED) + line('M-196 -276 Q-60 -246 72 -276', 12, GOLD) + at(-84, -330, words(0, 0, 'PUSH', 66, { fill: PALEGOLD, halo: INK, haloWidth: 10 }), 0, q.mirrored ? -1 : 1, 1) + leg(-90, -walk * 13, G) + leg(170, walk * 13, G) + head;
}
const words = (x, y, s, size, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${o.font ?? 'Limelight'}" font-size="${size}" text-anchor="${o.anchor ?? 'middle'}" ${o.bold ? 'font-weight="800"' : ''} fill="${o.fill ?? INK}" ${o.halo ? `stroke="${o.halo}" stroke-width="${o.haloWidth ?? 12}" paint-order="stroke" stroke-linejoin="round"` : ''} xml:space="preserve">${esc(s)}</text>`;
const PUPPETS = { vizier, princess, prince, axeman, hard, cleaner, dot, elephant };
