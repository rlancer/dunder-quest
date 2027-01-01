// The cut-paper cast of What We Do in the Heap, drawn entirely in code from the line-up (../art/flat/lineup.webp): every
// puppet is an SVG string worked out from a pose (joint angles, a face) and how open its mouth is. The origin is between
// the feet, up is negative, and everyone faces right until flipped. (The machinery is The Golden Ruins'.)
const INK = '#150d14', GOLD = '#d9a441', PALEGOLD = '#f4d58a', CREAM = '#f6ead0', RED = '#a01c33', WINE = '#6e1228', BLACK = '#211a24', COAL = '#372c3b', STEEL = '#aeb4bf', DARKSTEEL = '#6d7480', WOOD = '#7a4a2a', DARKWOOD = '#472a1a', PAGE = '#fbf3df', NOTE = '#f3d964', NIGHT = '#1b2346';
const n = x => Number(x.toFixed(2));
const p = (d, fill = 'none', w = 4, extra = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const bare = (d, fill, o = 1) => `<path d="${d}" fill="${fill}" opacity="${o}"/>`;
const line = (d, w = 3.5, color = INK, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const c = (x, y, r, fill = 'none', w = 4, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const e = (x, y, rx, ry, fill = 'none', w = 4, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" stroke="${INK}" stroke-width="${w}" ${extra}/>`;
const blot = (x, y, rx, ry, fill, o = 1) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" opacity="${o}"/>`;
const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${n(sx)} ${n(sy)})` : ''}">${inner}</g>`;
const both = inner => inner + `<g transform="scale(-1 1)">${inner}</g>`; // the same piece on the other side
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const brad = (x, y, r = 6) => c(x, y, r, GOLD, 2.5) + `<circle cx="${n(x - 2)}" cy="${n(y - 2)}" r="${n(r * .32)}" fill="#fff3c9"/>`;
const words = (x, y, s, size, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${o.font ?? 'Gotisch'}" font-size="${size}" text-anchor="${o.anchor ?? 'middle'}" font-weight="${o.weight ?? (o.font === 'Mono' ? 800 : 800)}" fill="${o.fill ?? INK}" ${o.halo ? `stroke="${o.halo}" stroke-width="${o.haloWidth ?? 12}" paint-order="stroke" stroke-linejoin="round"` : ''} xml:space="preserve">${esc(s)}</text>`;
const mono = (x, y, s, size, o = {}) => words(x, y, s, size, { font: 'Mono', ...o });

// ---------- faces ----------
// `eye`: normal, wide, half, shut, tear, happy. `look`: -1..1, `lookY`. `brow`: how high, `tilt`: angry (+) or worried (-).
function eyes(x1, x2, y, r, f) {
  const one = (x, k) => {
    const lid = f.lid ?? '#ccc', bag = f.bags ? line(`M${x - r * .9} ${n(y + r * 1.25)} Q${x} ${n(y + r * 1.9)} ${x + r * .9} ${n(y + r * 1.25)}`, 2.5, f.bags) : '';
    if (f.eye === 'happy') return bag + line(`M${x - r} ${y + 4} Q${x} ${y - r * 1.1} ${x + r} ${y + 4}`, 5);
    if (f.shut || f.eye === 'shut') return bag + e(x, y, r, r * .9, lid, 3) + line(`M${x - r} ${y + 2} Q${x} ${y + r * .95} ${x + r} ${y + 2}`, 4.5);
    const wide = f.eye === 'wide' ? 1.3 : 1, dx = (f.look ?? .3) * r * .45, dy = (f.lookY ?? 0) * r * .4, R = r * wide;
    const droop = f.eye === 'half' ? .55 : f.eye === 'wide' ? 0 : f.droop ?? 0; // how much of the eye the lid covers
    const yb = y - R * 1.05 + droop * 2.1 * R, h = n(Math.sqrt(Math.max(0, 1 - ((yb - y) / (R * 1.05)) ** 2)) * R + 1);
    const top = droop ? `<path d="M${n(x - h)} ${n(yb)} A${n(R + 1)} ${n(R * 1.08)} 0 ${droop > .5 ? 1 : 0} 1 ${n(x + h)} ${n(yb)} Q${x} ${n(yb - 3)} ${n(x - h)} ${n(yb)} Z" fill="${lid}" stroke="${INK}" stroke-width="3.5"/>` : '';
    const wet = f.eye === 'tear' ? `<path d="M${x + (k ? 6 : -6)} ${y + r} q-8 17 0 24 q8 -7 0 -24 Z" fill="#9fd6ee" stroke="${INK}" stroke-width="2.5"/>` : '';
    return bag + e(x, y, R, R * 1.05, '#fbf5e6', 3.5) + `<circle cx="${n(x + dx)}" cy="${n(y + dy)}" r="${n(r * (f.eye === 'wide' ? .42 : .56))}" fill="${f.iris ?? '#5a3a26'}"/>` + `<circle cx="${n(x + dx)}" cy="${n(y + dy)}" r="${n(r * (f.eye === 'wide' ? .24 : .32))}" fill="${INK}"/><circle cx="${n(x + dx - 3)}" cy="${n(y + dy - 4)}" r="${n(r * .15)}" fill="#fff"/>` + top + wet;
  };
  return one(x1, 0) + one(x2, 1);
}
const brows = (x1, x2, y, w, f, d, color) => [[x1, 1], [x2, -1]].map(([x, s], i) => at(x, y - (f.brow ?? 0) - (i && f.cock ? f.cock : 0), p(d, color, 2.5), s * (f.tilt ?? 0), s, 1)).join('');
const mouth = (x, y, w, open, f, lips, fangs = true) => {
  const smile = f.smile ?? .3;
  if (open < 2) return line(`M${n(x - w * .85)} ${n(y - smile * 5)} Q${x} ${n(y + smile * 20)} ${n(x + w * .85)} ${n(y - smile * 5)}`, lips ? 8 : 4.5, lips ?? INK, 'stroke-linecap="round"') + (lips ? line(`M${n(x - w * .85)} ${n(y - smile * 5)} Q${x} ${n(y + smile * 20)} ${n(x + w * .85)} ${n(y - smile * 5)}`, 2) : '');
  const hole = `M${x - w} ${y} Q${x} ${n(y - 6 + smile * 4)} ${x + w} ${y} L${n(x + w * .78)} ${n(y + open)} Q${x} ${n(y + open + 10)} ${n(x - w * .78)} ${n(y + open)} Z`;
  const fang = s => `<path d="M${n(x + s * w * .6)} ${y} l${n(-s * 7)} 0 l${n(s * 3)} ${n(Math.min(12, open * .8))} Z" fill="#fffdf2"/>`;
  return (lips ? `<path d="${hole}" fill="${lips}" stroke="${lips}" stroke-width="10" stroke-linejoin="round"/>` : '') + `<path d="${hole}" fill="#3d0c18" stroke="${INK}" stroke-width="3"/>` + `<path d="M${n(x - w * .72)} ${y} L${n(x + w * .72)} ${y} L${n(x + w * .62)} ${n(y + Math.min(7, open * .35))} L${n(x - w * .62)} ${n(y + Math.min(7, open * .35))} Z" fill="#fffdf2"/>` + (fangs ? fang(-1) + fang(1) : '') + (open > 16 ? blot(x, y + open + 1, w * .42, 5, '#b0475a') : '');
};
// An arm of two jointed pieces. `a` is [shoulder, elbow] in degrees: 0 hangs down, 90 points right, -90 left, 180 up.
const arm = (x, y, a, up, low, upLen, lowLen, hand) => at(x, y, up + at(0, upLen, low + at(0, lowLen, hand), -a[1]) + brad(0, 0) + at(0, upLen, brad(0, 0, 5)), -a[0]);
const hand = (skin, s = 1, nails = '') => `<g transform="scale(${s})">` + p('M-13 -10 L13 -10 Q20 8 17 22 L15 40 Q10 45 6 39 L5 28 L4 43 Q-2 48 -5 42 L-5 28 L-8 39 Q-14 41 -15 35 L-16 18 Q-20 4 -13 -10 Z', skin, 3.5) + p('M12 -2 Q28 4 25 20 Q18 24 11 14', skin, 3.5) + (nails ? [[11, 38], [0, 42], [-11, 36]].map(([x, y]) => `<path d="M${x - 4} ${y - 3} h8 l-4 12 Z" fill="${nails}"/>`).join('') : '') + '</g>';
const level = q => q.ra[0] + q.ra[1]; // undoes the right arm's turn, so what's held stays upright
const levelL = q => q.la[0] + q.la[1];
const limbs = (q, L, R, aL, aR, body, head, behind = '') => `<g transform="rotate(${n(q.lean ?? 0)} 0 -60)">` + behind + (q.cross || q.frontL ? '' : aL) + body + (q.cross ? aL : '') + head + (q.frontL ? aL : '') + aR + '</g>';
const held = (q, L, R) => (q.held ? at(4, 26, q.held, level({ ra: R })) : '');
const heldL = (q, L) => (q.heldL ? at(-4, 26, q.heldL, levelL({ la: L })) : '');
const fur = (pts, out = 15, col = '#5b4030') => { // a shaggy strip round a run of points
  let d = '';
  pts.forEach(([x, y], i) => { const [px, py] = pts[(i + pts.length - 1) % pts.length], mx = (x + px) / 2, my = (y + py) / 2, a = Math.atan2(y - py, x - px) - Math.PI / 2, r = out * (i % 2 ? 1 : .7); d += i ? ` L${n(mx + Math.cos(a) * r)} ${n(my + Math.sin(a) * r)} L${x} ${y}` : `M${x} ${y}`; });
  return p(d + ' Z', col, 3.5);
};
const ring = (list, steps = 5) => list.flatMap(([x, y], i) => { const [a, b] = list[(i + 1) % list.length]; return Array.from({ length: steps }, (_, k) => [n(x + (a - x) * k / steps), n(y + (b - y) * k / steps)]); });

// ---------- Kor the Dumped: an ancient warlord who can't work the printer ----------
const SALLOW = '#dccfae', SALLOWDARK = '#b8a582';
function kor(q) {
  const open = [0, 12, 26][q.mouth ?? 0], walk = q.walk ?? 0, sway = q.sway ?? 0, L = q.la ?? [-16, 16], R = q.ra ?? [16, -16], hair = '#191419', shine = '#3a3340';
  const leg = (x, a) => at(x, -170, p('M-34 -20 L34 -20 L28 100 L-28 100 Z', '#3b1822') + p('M-34 58 L34 58 L28 146 Q54 150 62 170 L-32 170 Z', '#5a3a26') + p('M-38 52 L38 52 L35 78 L-35 78 Z', '#77502f') + line('M-28 112 L28 112', 3, '#3b2417'), a);
  const sleeve = p('M-30 -20 Q0 -42 30 -20 L32 88 L-30 88 Z', 'url(#brocade)') , low = p('M-28 -12 L28 -12 L24 52 L-24 52 Z', 'url(#brocade)') + p('M-27 26 L27 26 L24 68 L-24 68 Z', '#4a2f1e') + line('M-26 30 L26 30 M-24 62 L24 62', 5, GOLD) + p('M-22 66 q5 10 11 2 q5 10 11 0 q5 10 11 0 q5 8 11 -2 Z', CREAM, 3);
  const cloak = p(`M-98 -440 Q0 -484 98 -440 Q150 -330 ${n(168 + sway * 4)} -44 Q120 -20 84 -34 L-84 -34 Q-120 -20 ${n(-168 + sway * 4)} -44 Q-150 -330 -98 -440 Z`, '#241d27') + bare('M-120 -360 Q-140 -200 -146 -60 L-128 -52 Q-124 -200 -104 -350 Z M120 -360 Q140 -200 146 -60 L128 -52 Q124 -200 104 -350 Z', 'url(#damaskdark)', .9);
  const body = p('M-78 -430 Q0 -456 78 -430 Q88 -320 74 -230 L92 -96 Q0 -74 -92 -96 L-74 -230 Q-88 -320 -78 -430 Z', 'url(#brocade)') + line('M-91 -104 Q0 -82 91 -104', 9, GOLD) + line('M0 -440 V-86', 5, GOLD) + bare('M-90 -104 L-74 -230 L-48 -230 L-58 -90 Z M90 -104 L74 -230 L48 -230 L58 -90 Z', '#2c0a14', .35) +
    [-372, -322, -272].map(y => line(`M-44 ${y} H44`, 7, GOLD) + line(`M-44 ${y} H44`, 2, '#8a6120') + both(c(44, y, 9, GOLD, 2.5)) + c(0, y, 8, PALEGOLD, 2.5)).join('') + p('M-78 -240 Q0 -222 78 -240 L80 -208 Q0 -190 -80 -208 Z', '#3a2418') + p('M-22 -240 h44 v40 h-44 Z', GOLD) + c(0, -220, 9, RED, 3);
  const ruff = fur(ring([[-54, -452], [-112, -456], [-160, -412], [-158, -344], [-112, -340], [-62, -386], [0, -378], [62, -386], [112, -340], [158, -344], [160, -412], [112, -456], [54, -452], [0, -430]], 4), 20) + [[-130, -410], [-112, -384], [-138, -368], [130, -410], [112, -384], [138, -368], [-112, -430], [112, -430], [-146, -392], [146, -392]].map(([x, y]) => line(`M${x - 8} ${y - 8} l9 15`, 4, '#82614a')).join('') + line('M-66 -398 Q0 -340 66 -398', 11) + line('M-66 -398 Q0 -340 66 -398', 6, GOLD, 'stroke-dasharray="11 5"') + both(c(68, -402, 20, GOLD) + c(68, -402, 10, '#8a6120', 2) + line('M56 -402 h24 M68 -414 v24', 2.5, PALEGOLD));
  const lock = s => p(`M${s * 30} -150 Q${s * 92} -140 ${s * 88} -50 Q${n(s * 112 + sway * 2)} -8 ${s * 94} 34 Q${n(s * 116 + sway * 3)} 74 ${s * 86} 108 Q${s * 84} 78 ${s * 70} 92 Q${s * 72} 56 ${s * 54} 66 Q${s * 66} 10 ${s * 46} -20 Z`, hair) + line(`M${s * 66} -110 Q${s * 80} -40 ${s * 82} 20 Q${s * 90} 60 ${s * 82} 88 M${s * 54} -80 Q${s * 70} -10 ${s * 66} 48`, 3, shine);
  const head = lock(-1) + lock(1) + p('M-22 -30 L24 -30 L26 24 L-24 24 Z', SALLOWDARK, 3) + p('M-50 -142 Q2 -170 54 -142 Q64 -84 52 -34 Q2 4 -48 -34 Q-60 -84 -50 -142 Z', SALLOW) + bare('M54 -142 Q64 -84 52 -34 Q34 -14 18 -10 Q44 -60 40 -148 Z', SALLOWDARK, .55) + line('M-22 -132 Q2 -140 28 -132 M-16 -122 Q4 -128 24 -122', 2, SALLOWDARK) +
    at(0, open * .75, p('M-52 -66 Q-60 -12 -48 20 Q-38 44 -24 58 Q-16 50 -12 66 Q0 58 4 72 Q12 58 20 64 Q26 50 34 56 Q48 42 54 18 Q64 -12 58 -66 Q50 -44 36 -40 Q4 -30 -30 -40 Q-44 -44 -52 -66 Z', hair) + line('M-34 0 Q-26 30 -18 44 M-12 14 Q-6 40 2 56 M18 14 Q16 36 20 50 M38 0 Q36 24 30 42', 3, shine)) +
    mouth(4, -24, 20, open, { smile: -.35, ...q }, '#9c6a5c') + p('M4 -42 Q-18 -56 -38 -36 Q-46 -24 -44 -8 Q-30 -28 4 -30 Q38 -28 50 -8 Q54 -24 46 -36 Q26 -56 4 -42 Z', hair, 3) + line('M-28 -34 Q-16 -42 -4 -38 M36 -34 Q24 -42 12 -38', 2.5, shine) +
    eyes(-21, 29, -86, 14, { lid: '#c4b18d', bags: '#96805f', droop: .2, ...q }) + p('M-2 -98 Q-4 -72 -12 -58 Q-14 -46 -2 -46 Q5 -42 12 -46 Q24 -46 20 -58 Q12 -72 10 -98', SALLOW, 3) + blot(4, -52, 12, 7, '#c98d78', .55) +
    brows(-22, 30, -112, 22, { ...q, tilt: (q.tilt ?? 0) - 13 }, 'M-25 5 Q-4 -13 23 -7 Q26 0 22 5 Q-2 -2 -23 12 Z', hair) + both(p('M4 -158 Q-44 -176 -62 -126 Q-72 -92 -58 -56 Q-52 -104 -34 -128 Q-14 -146 4 -158 Z', hair)) + line('M-8 -156 Q-42 -150 -56 -100 M12 -156 Q46 -150 58 -100', 3, shine);
  return leg(-38, walk * 20) + leg(38, -walk * 20) + limbs(q, L, R, arm(-90, -404, L, sleeve, low, 90, 78, heldL(q, L) + hand(SALLOW, 1.1)), arm(90, -404, R, sleeve, low, 90, 78, held(q, L, R) + hand(SALLOW, 1.1)), body + ruff, at(0, -424, head, q.head ?? 0), cloak);
}

// ---------- Countess Malloca: takes whatever she wants ----------
const CHALK = '#ecdfd2', CHALKDARK = '#cbb5ab';
function malloca(q) {
  const open = [0, 11, 24][q.mouth ?? 0], sway = q.sway ?? 0, L = q.la ?? [-16, 16], R = q.ra ?? [16, -16], hair = '#1d1822', shine = '#453d52', lips = '#8f1430';
  const lace = (d) => line(d, 9, INK) + line(d, 4, '#54465a', 'stroke-dasharray="3 6"');
  const sleeve = p('M-22 -8 L22 -8 L20 78 L-18 78 Z', BLACK) + p('M-34 -14 Q-40 -48 0 -50 Q40 -48 34 -14 Q40 26 0 32 Q-40 26 -34 -14 Z', COAL) + line('M-20 -38 Q-10 0 -18 24 M4 -46 Q8 0 2 28 M24 -36 Q20 0 20 22', 3, BLACK), low = p('M-18 -10 L18 -10 L17 46 L-16 46 Z', BLACK) + p('M-18 40 Q0 32 19 40 L38 74 Q28 66 22 78 Q12 66 6 80 Q-2 68 -12 80 Q-16 66 -34 74 Z', COAL, 3);
  const gown = p(`M-46 -250 Q-118 -150 ${n(-150 + sway * 3)} -4 Q0 22 ${n(150 + sway * 3)} -4 Q118 -150 46 -250 Z`, BLACK) + p('M-26 -250 Q-58 -120 -62 8 Q0 18 62 8 Q58 -120 26 -250 Z', RED, 3) + line('M-14 -232 Q-30 -110 -32 6 M0 -240 V10 M14 -232 Q30 -110 32 6', 4, WINE) + line('M-56 -214 Q-110 -110 -126 -10 M56 -214 Q110 -110 126 -10', 3.5, COAL) + p('M-48 -256 Q-96 -206 -118 -122 Q-90 -112 -74 -132 Q-50 -190 -20 -236 Z M48 -256 Q96 -206 118 -122 Q90 -112 74 -132 Q50 -190 20 -236 Z', COAL) + lace('M-118 -122 Q-90 -112 -74 -132 Q-50 -190 -20 -236 M118 -122 Q90 -112 74 -132 Q50 -190 20 -236') + lace('M-146 -14 Q-100 4 -62 2 M146 -14 Q100 4 62 2');
  const bodice = p('M-58 -412 Q-34 -396 -28 -386 Q0 -368 28 -386 Q34 -396 58 -412 Q68 -340 46 -250 Q0 -232 -46 -250 Q-68 -340 -58 -412 Z', BLACK) + p('M-30 -386 Q0 -366 30 -386 Q26 -310 0 -242 Q-26 -310 -30 -386 Z', RED, 3) + [-352, -324, -298, -274].map((y, i) => line(`M${-22 + i * 4} ${y} L${22 - i * 4} ${y + 12} M${22 - i * 4} ${y} L${-22 + i * 4} ${y + 12}`, 3)).join('') + line('M-46 -396 Q-54 -320 -38 -256 M46 -396 Q54 -320 38 -256', 3, COAL);
  const chest = p('M-60 -414 Q-30 -432 -18 -446 L20 -446 Q32 -432 60 -414 Q34 -396 28 -384 Q0 -366 -28 -384 Q-34 -396 -60 -414 Z', CHALK) + lace('M-60 -412 Q-34 -396 -28 -384 Q0 -366 28 -384 Q34 -396 60 -412') + line('M-34 -426 Q0 -376 36 -426', 7) + line('M-34 -426 Q0 -376 36 -426', 4, GOLD) + [[-22, -410], [0, -400], [24, -410]].map(([x, y], i) => p(`M${x} ${y} l7 ${i === 1 ? 14 : 9} l-7 ${i === 1 ? 16 : 10} l-7 ${i === 1 ? -16 : -10} Z`, i === 1 ? RED : INK, 2.5)).join('');
  const fall = s => p(`M${s * 30} -130 Q${s * 84} -110 ${s * 72} -40 Q${n(s * 98 + sway * 2)} 10 ${s * 78} 50 Q${n(s * 106 + sway * 3)} 96 ${n(s * 78 + sway * 4)} 150 Q${n(s * 84 + sway * 4)} 176 ${n(s * 54 + sway * 4)} 186 Q${s * 66} 130 ${s * 48} 100 Q${s * 58} 50 ${s * 40} 16 Q${s * 50} -40 ${s * 30} -130 Z`, hair) + line(`M${s * 56} -90 Q${s * 60} -30 ${s * 66} 10 Q${s * 62} 60 ${s * 76} 100 Q${s * 72} 140 ${s * 62} 170 M${s * 46} -40 Q${s * 56} 10 ${s * 54} 50 Q${s * 60} 90 ${s * 66} 120`, 3, shine);
  const head = fall(-1) + fall(1) + p('M-15 -24 L18 -24 L20 26 L-18 26 Z', CHALKDARK, 3) + line('M-17 6 Q2 16 19 6', 15, INK) + line('M-16 6 Q2 16 18 6', 9, '#54465a', 'stroke-dasharray="3 4"') +
    at(2, open * .6, p('M-36 -50 Q-26 -4 2 10 Q32 -4 42 -50 Z', CHALK)) + p('M-46 -134 Q2 -156 52 -134 Q58 -84 42 -40 Q24 -12 2 -6 Q-22 -12 -38 -40 Q-54 -84 -46 -134 Z', CHALK) + bare('M52 -134 Q58 -84 42 -40 Q28 -16 12 -9 Q34 -60 36 -140 Z', CHALKDARK, .5) + bare('M-40 -58 Q-30 -40 -16 -38 Q-28 -32 -34 -40 Z M46 -58 Q36 -40 22 -38 Q34 -32 40 -40 Z', '#b98d8b', .7) +
    mouth(4, -28, 15, open, { smile: -.15, ...q }, lips) + blot(-21, -84, 23, 16, '#4d4058', .75) + blot(27, -84, 23, 16, '#4d4058', .75) + eyes(-21, 27, -82, 13, { lid: '#4d4058', droop: .3, iris: '#3c2b35', ...q }) + line('M-34 -88 Q-22 -98 -8 -86 M-34 -88 L-44 -98 M40 -88 Q28 -98 14 -86 M40 -88 L50 -98', 5) + line('M-38 -94 L-46 -104 M44 -94 L52 -104', 3) +
    brows(-22, 28, -112, 20, { ...q, tilt: (q.tilt ?? 0) + 12 }, 'M-24 0 Q-8 -14 22 2 L20 6 Q-6 -6 -24 0 Z', hair) + p('M2 -86 Q0 -62 -5 -52 Q-4 -44 4 -43 Q13 -44 14 -52', 'none', 3) + line('M-3 -46 l3 2 M9 -46 l-2 2', 3) +
    both(p('M4 -150 Q-38 -162 -54 -120 Q-58 -96 -50 -80 Q-46 -112 -28 -128 Q-10 -142 4 -150 Z', hair)) + p('M-50 -126 Q-64 -172 -44 -200 Q-46 -236 -8 -240 Q8 -254 28 -238 Q62 -234 56 -198 Q72 -168 56 -126 Q4 -160 -50 -126 Z', hair) + line('M-40 -150 Q-20 -182 4 -178 Q30 -182 46 -150 M-42 -190 Q-16 -216 6 -206 Q34 -216 50 -190 M-10 -232 Q6 -222 24 -232 M-28 -140 Q-4 -160 6 -158 Q24 -160 36 -142', 4, shine) + p('M-52 -138 Q4 -174 58 -138 L57 -128 Q4 -162 -51 -128 Z', INK, 2) +
    at(-47, -52, line('M0 0 V12', 3, GOLD) + p('M0 10 l9 14 l-9 18 l-9 -18 Z', INK, 3) + c(0, 24, 4, GOLD, 1.5), sway * 4) + at(51, -52, line('M0 0 V12', 3, GOLD) + p('M0 10 l9 14 l-9 18 l-9 -18 Z', INK, 3) + c(0, 24, 4, GOLD, 1.5), sway * 4);
  return limbs(q, L, R, arm(-62, -392, L, sleeve, low, 72, 66, heldL(q, L) + hand(CHALK, .88, lips)), arm(62, -392, R, sleeve, low, 72, 66, held(q, L, R) + hand(CHALK, .88, lips)), bodice + chest, at(0, -430, head, q.head ?? 0), gown);
}

// ---------- Baron Freeman: is going to give it back ----------
const PORK = '#e6c3aa', PORKDARK = '#c4977f';
function freeman(q) {
  const open = [0, 11, 25][q.mouth ?? 0], walk = q.walk ?? 0, sway = q.sway ?? 0, L = q.la ?? [-18, 16], R = q.ra ?? [18, -16], hair = '#3d281d', shine = '#694a35';
  const leg = (x, a) => at(x, -150, p('M-30 -16 L30 -16 L24 128 L-24 128 Z', '#33211f') + p('M-25 124 L24 124 Q50 130 58 150 L-28 150 Z', INK) + line('M-10 134 Q10 130 24 138', 3, '#5b4a50'), a);
  const sleeve = p('M-32 -20 Q0 -44 32 -20 L32 80 L-30 80 Z', 'url(#velvet)'), low = p('M-30 -12 L30 -12 L28 46 L-28 46 Z', 'url(#velvet)') + p('M-31 32 L31 32 L30 64 L-30 64 Z', WINE) + p('M-22 62 L22 62 L20 74 L-20 74 Z', CREAM, 3);
  const body = p('M-88 -388 Q0 -420 88 -388 Q108 -290 104 -226 L116 -84 Q0 -54 -116 -84 L-104 -226 Q-108 -290 -88 -388 Z', 'url(#velvet)') + p('M-40 -396 Q0 -408 40 -396 Q56 -290 50 -200 L0 -150 L-50 -200 Q-56 -290 -40 -396 Z', '#7a4530') + bare('M-40 -396 Q0 -408 40 -396 Q56 -290 50 -200 L0 -150 L-50 -200 Q-56 -290 -40 -396 Z', 'url(#damaskgold)', .5) + line('M0 -340 V-152', 3) + [-312, -284, -256, -228, -200].map(y => c(8, y, 6, GOLD, 2.5)).join('') +
    both(p('M30 -404 L88 -372 Q84 -320 66 -286 L72 -268 Q56 -220 20 -168 Q46 -280 30 -404 Z', WINE)) + p('M-106 -214 Q0 -186 106 -214 L110 -176 Q0 -146 -110 -176 Z', WINE) + p('M-64 -190 Q-84 -176 -78 -152 L-94 -96 L-66 -90 L-58 -150 L-40 -98 L-14 -104 L-44 -160 Q-44 -186 -64 -190 Z', RED) + bare('M-104 -226 L-116 -84 L-88 -76 L-84 -214 Z M104 -226 L116 -84 L88 -76 L84 -214 Z', '#2c0a14', .3);
  const cravat = p('M-34 -410 L0 -384 L34 -410 L30 -378 L0 -366 L-30 -378 Z', CREAM) + p('M-24 -396 Q0 -408 24 -396 Q34 -376 16 -368 Q34 -330 14 -302 Q0 -292 -14 -302 Q-34 -330 -16 -368 Q-34 -376 -24 -396 Z', '#5e1c26') + line('M-10 -366 Q-16 -330 -6 -304 M8 -366 Q16 -330 6 -304', 3, '#8c3a42') + c(0, -376, 7, GOLD, 3);
  const mane = s => p(`M${s * 30} -140 Q${s * 84} -132 ${s * 82} -80 Q${s * 98} -50 ${s * 84} -26 Q${n(s * 98 + sway)} 0 ${s * 78} 18 Q${s * 62} 26 ${s * 46} 8 L${s * 40} -60 Z`, hair) + line(`M${s * 62} -110 Q${s * 74} -60 ${s * 72} -20 Q${s * 78} 0 ${s * 68} 12`, 3, shine);
  const head = mane(-1) + mane(1) + p('M-24 -20 L28 -20 L28 20 L-24 20 Z', PORKDARK, 3) + p('M-54 -128 Q4 -154 60 -128 Q72 -76 58 -24 Q34 10 4 12 Q-28 10 -52 -24 Q-66 -76 -54 -128 Z', PORK) + bare('M60 -128 Q72 -76 58 -24 Q40 4 22 10 Q48 -50 42 -136 Z', PORKDARK, .5) + line('M-20 -116 Q4 -124 28 -116', 2, PORKDARK) + blot(-36, -46, 13, 9, '#d27a6c', .5) + blot(46, -46, 11, 9, '#d27a6c', .5) +
    at(2, open * .8, p('M-56 -58 Q-60 -16 -40 10 Q-20 30 4 38 Q28 30 46 10 Q66 -16 62 -58 Q56 -28 36 -18 Q4 -8 -30 -18 Q-50 -28 -56 -58 Z', hair) + line('M-34 -2 Q-20 18 -4 28 M40 -2 Q28 18 12 28 M2 4 V30', 3, shine)) + mouth(5, -22, 18, open, { smile: .45, ...q }, '#a8606a') +
    p('M4 -42 Q-16 -52 -34 -38 Q-52 -26 -60 -40 Q-70 -54 -60 -60 Q-74 -56 -70 -36 Q-60 -14 -32 -26 Q-12 -34 4 -30 Q20 -34 42 -26 Q70 -14 80 -36 Q84 -56 70 -60 Q80 -54 70 -40 Q62 -26 44 -38 Q24 -52 4 -42 Z', hair, 3) + line('M-44 -32 Q-26 -40 -6 -36 M52 -32 Q36 -40 14 -36', 2.5, shine) +
    eyes(-21, 31, -78, 14, { lid: '#d2a48c', droop: .42, bags: '#b58a75', iris: '#6a4a2a', ...q }) + p('M0 -88 Q-2 -66 -11 -56 Q-14 -44 0 -42 Q6 -39 12 -42 Q26 -44 22 -56 Q14 -66 12 -88', PORK, 3) + blot(6, -49, 13, 7, '#d08a78', .55) +
    brows(-22, 32, -104, 20, { ...q, tilt: (q.tilt ?? 0) + 3, cock: q.cock ?? 7 }, 'M-24 5 Q-6 -13 24 -3 Q24 3 20 7 Q-4 -3 -22 11 Z', hair) + p('M-58 -74 Q-76 -130 -40 -154 Q-20 -172 8 -160 Q44 -174 62 -148 Q82 -124 66 -74 Q58 -112 40 -126 Q22 -112 2 -128 Q-10 -112 -34 -122 Q-52 -108 -58 -74 Z', hair) + line('M-50 -112 Q-40 -144 -8 -150 M2 -130 Q14 -152 44 -148 M58 -108 Q56 -132 40 -142', 3.5, shine);
  return leg(-44, walk * 20) + leg(44, -walk * 20) + limbs(q, L, R, arm(-94, -362, L, sleeve, low, 82, 76, heldL(q, L) + hand(PORK, 1)), arm(94, -362, R, sleeve, low, 82, 76, held(q, L, R) + hand(PORK, 1)), body + cravat, at(0, -396, head, q.head ?? 0));
}

// ---------- Warren Inge: reads people their warnings ----------
const PUTTY = '#e0cdd0', PUTTYDARK = '#bda3ab';
function warren(q) {
  const open = [0, 7, 15][q.mouth ?? 0], walk = q.walk ?? 0, L = q.la ?? [-12, 16], R = q.ra ?? [12, -16], WOOL = '#b9a27d', WOOLDARK = '#8f7a58';
  const leg = (x, a) => at(x, -170, p('M-27 -14 L27 -14 L21 150 L-21 150 Z', '#6c6c70') + line('M0 0 V146', 2.5, '#55555a') + p('M-22 146 L21 146 Q48 150 54 170 L-25 170 Z', '#1d1b20'), a);
  const sleeve = p('M-24 -16 Q0 -34 24 -16 L25 84 L-23 84 Z', 'url(#knit)'), low = p('M-23 -10 L23 -10 L20 62 L-20 62 Z', 'url(#knit)') + p('M-21 52 L21 52 L20 70 L-20 70 Z', WOOLDARK, 3) + p('M-17 69 L17 69 L16 77 L-16 77 Z', CREAM, 2.5);
  const body = p('M-64 -396 Q0 -420 64 -396 Q76 -290 74 -176 Q0 -150 -74 -176 Q-76 -290 -64 -396 Z', CREAM) + p('M-12 -392 L12 -392 L16 -372 L22 -208 L0 -184 L-22 -208 L-16 -372 Z', '#7d3f22') + line('M-14 -350 L16 -330 M-16 -310 L19 -288 M-18 -268 L21 -246', 4, '#9c5a34') + p('M-34 -410 L0 -384 L-22 -366 L-44 -394 Z M34 -410 L0 -384 L22 -366 L44 -394 Z', CREAM) + both(p('M30 -410 Q52 -404 66 -396 Q84 -290 84 -158 Q54 -146 26 -152 Q34 -290 30 -410 Z', 'url(#knit)') + line('M32 -396 Q40 -290 32 -154', 8, WOOLDARK) + p('M42 -232 h34 v44 h-32 Z', WOOL, 3)) + [-330, -280, -230].map(y => c(-37, y, 6, '#5d4326', 2.5)).join('') +
    line('M-26 -400 Q-22 -330 4 -276 Q24 -330 28 -400', 6, '#26242b') + p('M-8 -284 h24 v14 h-24 Z', DARKSTEEL, 2.5) + at(4, -268, p('M-30 0 h60 v46 h-60 Z', '#f8f6ee', 3) + p('M-24 8 h18 v24 h-18 Z', '#a9b6c4', 2) + line('M2 14 h22 M2 24 h22 M2 34 h14', 3, DARKSTEEL), (q.sway ?? 0) * 3);
  const head = p('M-17 -24 L19 -24 L22 18 L-20 18 Z', PUTTYDARK, 3) + both(p('M50 -84 Q74 -96 72 -68 Q68 -44 48 -50 Z', PUTTY) + line('M56 -76 Q66 -76 60 -60', 2.5, PUTTYDARK) + p('M48 -124 Q62 -106 56 -76 L46 -80 Z', '#9a8670', 2.5)) + at(2, open * .7, p('M-36 -40 Q-28 8 2 12 Q32 8 40 -40 Z', PUTTY)) +
    p('M-50 -92 Q-60 -176 2 -182 Q66 -176 54 -92 Q52 -40 32 -16 Q2 2 -28 -16 Q-48 -40 -50 -92 Z', PUTTY) + bare('M54 -92 Q66 -176 2 -182 Q44 -160 36 -92 Q34 -40 14 -8 Q28 -12 32 -16 Q52 -40 54 -92 Z', PUTTYDARK, .5) + blot(-16, -150, 15, 9, '#fff', .4) + line('M-22 -128 Q2 -134 26 -128 M-16 -118 Q2 -122 22 -118', 2, PUTTYDARK) + mouth(4, -26, 17, open, { smile: .22, ...q }, null, false) + line('M-26 -34 Q-32 -28 -28 -18 M34 -34 Q40 -28 36 -18', 2.5, PUTTYDARK) +
    eyes(-20, 27, -76, 12, { lid: '#ccb3b9', droop: .4, bags: '#a98d96', iris: '#6f8798', ...q }) + p('M0 -80 Q-2 -62 -7 -54 Q-8 -45 4 -44 Q16 -45 14 -54', PUTTY, 2.5) + brows(-21, 28, -99, 16, { ...q, tilt: (q.tilt ?? 0) - 6 }, 'M-17 3 Q0 -7 17 0 L16 5 Q0 -2 -16 7 Z', '#9a8670') +
    `<g opacity=".95">` + line('M-41 -88 h40 v26 q-20 12 -40 0 Z M7 -88 h40 v26 q-20 12 -40 0 Z M-1 -80 Q3 -85 7 -80 M-41 -82 L-52 -84 M47 -82 L56 -84', 3.5, '#4a4650') + '</g>' + bare('M-37 -84 h12 l-10 20 h-2 Z M11 -84 h12 l-10 20 h-2 Z', '#fff', q.glint ?? .28);
  return leg(-31, walk * 15) + leg(31, -walk * 15) + limbs(q, L, R, arm(-68, -372, L, sleeve, low, 82, 76, heldL(q, L) + hand(PUTTY, .92)), arm(68, -372, R, sleeve, low, 82, 76, held(q, L, R) + hand(PUTTY, .92)), body, at(0, -400, head, q.head ?? 0));
}

// ---------- Doug Bugg: the human. Awake in daylight ----------
const TAN = '#b5703f', TANDARK = '#8f5330';
function doug(q) {
  const open = [0, 11, 23][q.mouth ?? 0], walk = q.walk ?? 0, L = q.la ?? [-14, 16], R = q.ra ?? [14, -16], JEAN = '#33466b';
  const leg = (x, a) => at(x, -140, p('M-28 -14 L28 -14 L24 104 L-24 104 Z', JEAN) + p('M-14 30 Q2 22 14 32 Q8 48 -10 46 Z', '#8ea3c4', 2.5) + p('M-27 90 L27 90 L26 110 L-26 110 Z', '#7f95b8', 3) + p('M-26 110 L22 110 Q34 120 56 124 L58 134 L-28 134 Z', '#b9562c') + p('M-30 130 H60 V140 H-30 Z', CREAM, 3) + line('M8 114 l12 -2 M18 120 l12 -3', 3.5, CREAM), a);
  const sleeve = p('M-23 -15 Q0 -32 23 -15 L24 68 L-22 68 Z', 'url(#fairisle)'), low = p('M-22 -10 L22 -10 L19 46 L-19 46 Z', 'url(#fairisle)') + p('M-20 38 L20 38 L19 56 L-19 56 Z', '#a98a62', 3);
  const body = p('M-62 -318 Q0 -342 62 -318 Q76 -230 72 -148 Q0 -126 -72 -148 Q-76 -230 -62 -318 Z', 'url(#fairisle)') + p('M-72 -160 Q0 -138 72 -160 L72 -136 Q0 -114 -72 -136 Z', '#a98a62', 3) + p('M-26 -330 Q2 -300 30 -330 L24 -338 L-22 -338 Z', CREAM, 3) + p('M-28 -334 L2 -310 L-14 -298 L-36 -322 Z M32 -334 L2 -310 L18 -298 L40 -322 Z', '#efe6cf', 3) + line('M-44 -326 L66 -150', 15) + line('M-44 -326 L66 -150', 9, '#8a6a44') + at(70, -140, p('M-34 -20 H34 V44 Q0 56 -34 44 Z', '#8a6a44') + p('M-36 -24 H36 V8 Q0 24 -36 8 Z', '#a5835a') + brad(0, 8, 5), 6);
  const glow = q.lamp === false ? '' : `<circle class="glow" cx="6" cy="-134" r="74" fill="url(#glow)"/>`;
  const curls = [[-50, -118, 20], [-56, -92, 15], [-34, -146, 23], [-8, -158, 25], [22, -156, 25], [46, -140, 22], [60, -114, 19], [62, -90, 14]].map(([x, y, r]) => c(x, y, r, '#231a1c', 3.5)).join('');
  const head = p('M-15 -20 L18 -20 L18 18 L-14 18 Z', TANDARK, 3) + curls + both(p('M52 -78 Q70 -86 68 -62 Q64 -44 50 -50 Z', TAN)) + at(2, open * .8, p('M-38 -38 Q-32 14 4 18 Q42 14 46 -38 Z', TAN)) + p('M-50 -112 Q4 -132 58 -112 Q66 -66 52 -30 Q30 2 4 4 Q-24 2 -44 -30 Q-58 -66 -50 -112 Z', TAN) + bare('M58 -112 Q66 -66 52 -30 Q36 -4 20 1 Q46 -50 42 -118 Z', TANDARK, .45) + blot(-32, -42, 13, 9, '#d0553d', .45) + blot(42, -42, 11, 9, '#d0553d', .45) + mouth(6, -25, 17, open, { smile: .25, ...q }, null, false) +
    eyes(-19, 29, -68, 13, { lid: '#99603a', droop: .12, bags: '#7d4828', iris: '#3a2418', ...q }) + p('M3 -72 Q1 -58 -4 -52 Q-4 -43 6 -42 Q17 -43 15 -52', TAN, 3) + brows(-20, 30, -93, 16, { ...q, tilt: (q.tilt ?? 0) - 10 }, 'M-18 4 Q0 -10 19 -2 L18 4 Q0 -3 -17 9 Z', '#231a1c') +
    line('M-42 -68 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M8 -68 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M2 -72 Q5 -77 8 -72 M-42 -72 L-52 -76 M52 -72 L60 -76', 4, '#6b4a2a') + bare('M-36 -78 l12 -6 l-10 22 l-5 -4 Z M14 -78 l12 -6 l-10 22 l-5 -4 Z', '#fff', .25) + [[-38, -124, 15], [-16, -134, 16], [30, -134, 16], [50, -122, 14]].map(([x, y, r]) => c(x, y, r, '#2c2124', 3)).join('') + p('M-58 -124 Q4 -152 66 -124 L65 -102 Q4 -130 -56 -102 Z', '#3d4552', 3.5) + p('M-18 -152 h48 q8 0 8 8 v20 q0 8 -8 8 h-48 q-8 0 -8 -8 v-20 q0 -8 8 -8 Z', '#8b95a3') + c(6, -134, 13, q.lamp === false ? '#a8a58c' : '#ffef9a') + glow;
  return leg(-32, walk * 24) + leg(32, -walk * 24) + limbs(q, L, R, arm(-62, -296, L, sleeve, low, 66, 62, heldL(q, L) + hand(TAN, .9)), arm(62, -296, R, sleeve, low, 66, 62, held(q, L, R) + hand(TAN, .9)), body, at(0, -322, head, q.head ?? 0));
}
// ---------- the agents: bats, upside down, typing all night ----------
function bat(q) { // hangs from y 0
  const k = q.clock ?? 0, tap = s => ((k + (s > 0 ? 1 : 0) + (q.seed ?? 0)) % 2 ? 5 : 0), FUR = '#4a3547', WING = '#2c2030', flap = q.fly ? Math.sin(k * 1.9) * 30 : 0;
  const wing = s => at(s * 20, 80, p(`M0 -26 Q${s * 40} -50 ${s * 62} -14 L${s * 54} 2 Q${s * 46} -4 ${s * 42} 14 Q${s * 30} 6 ${s * 24} 24 Q${s * 12} 14 0 22 Z`, WING, 3.5), s * flap);
  return line('M-10 0 V34 M10 0 V34', 6) + line('M-10 0 q-7 -8 -9 2 M10 0 q7 -8 9 2', 4) + wing(-1) + wing(1) + e(0, 76, 33, 44, FUR) + e(0, 74, 19, 29, '#7d6076', 0) + at(0, 128, p('M-30 20 L-38 62 L-12 38 Z M30 20 L38 62 L12 38 Z', FUR) + e(0, 8, 37, 33, FUR) + (q.asleep ? line('M-24 6 Q-14 -4 -4 6 M4 6 Q14 -4 24 6', 4, '#fff8dc') : e(-14, 6, 11, 12, '#fff8dc', 3) + e(14, 6, 11, 12, '#fff8dc', 3) + `<circle cx="-12" cy="2" r="5" fill="${INK}"/><circle cx="12" cy="2" r="5" fill="${INK}"/>` ) + p('M-15 -8 Q0 -28 15 -8 Z', '#fffdf2', 3) + line('M-40 6 Q-44 46 0 46 Q44 46 40 6', 5, '#7ec9c0') + p('M-46 -4 h12 v20 h-12 Z M34 -4 h12 v20 h-12 Z', '#7ec9c0', 3) + line('M40 12 Q34 -18 18 -16', 4, '#7ec9c0')) +
    (q.fly || q.asleep ? '' : at(0, 62, p('M-34 -26 H34 L30 4 H-30 Z', '#c9ced8', 3.5) + `<path d="M-26 -20 H26 L24 -2 H-24 Z" fill="#14263a"/>` + line(`M-20 -14 h${10 + (k + (q.seed ?? 0)) % 5 * 6} M-20 -8 h${8 + (k * 3 + (q.seed ?? 0)) % 4 * 7}`, 2.5, '#7ef0a8') + p('M-36 4 H36 L40 16 H-40 Z', STEEL, 3.5) + c(-18, 14 - tap(-1), 7, WING, 2.5) + c(18, 14 - tap(1), 7, WING, 2.5)));
}
function raven(q) { // stands on y 0
  const k = q.clock ?? 0, f = q.fly ? Math.sin(k * 1.5) : 0, C = '#1c1a26', S = '#3f3d57';
  return line('M-6 -22 V0 M12 -22 V0 M-14 0 H4 M4 0 H22', 5, DARKSTEEL) + p('M-96 -44 L-34 -74 L-20 -34 Z', C) + p('M-50 -54 Q-30 -112 24 -104 Q58 -96 48 -52 Q32 -16 -12 -20 Q-44 -26 -50 -54 Z', C) + p('M14 -98 Q20 -140 54 -138 Q84 -134 80 -102 Q70 -78 40 -82 Z', C) + p(`M76 -122 L122 ${n(-108 + (q.caw ? -10 : 0))} L78 -104 Z`, DARKSTEEL) + (q.caw ? p('M78 -102 L112 -90 L74 -92 Z', DARKSTEEL, 3) : '') + c(58, -116, 7, '#f6e27a', 2.5) + `<circle cx="59" cy="-116" r="3.4" fill="${INK}"/>` +
    (q.fly ? at(-4, -84, p(`M-20 10 Q-30 ${n(-90 * f - 20)} -70 ${n(-130 * f - 10)} Q0 ${n(-120 * f - 20)} 34 6 Z`, S)) : p('M-64 -46 Q-34 -92 20 -84 Q14 -44 -30 -36 Z', S) + line('M-44 -50 Q-20 -64 8 -66', 3, C)) + (q.letter ? at(100, -84, q.letter, 8, .42) : '');
}
const PUPPETS = { kor, malloca, freeman, warren, doug };
// The cloth everyone's cut from.
const CLOTH = `
<radialGradient id="glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".85"/><stop offset=".3" stop-color="#ffe98a" stop-opacity=".32"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient>
<pattern id="brocade" width="44" height="52" patternUnits="userSpaceOnUse"><rect width="44" height="52" fill="#641a2a"/><path d="M22 4 Q34 16 22 28 Q10 16 22 4 Z M0 30 Q12 42 0 54 M44 30 Q32 42 44 54" fill="none" stroke="#8c3140" stroke-width="3"/><circle cx="22" cy="16" r="2.5" fill="#b5713c"/></pattern>
<pattern id="damaskdark" width="40" height="60" patternUnits="userSpaceOnUse"><path d="M20 4 Q36 20 20 36 Q4 20 20 4 Z M20 36 V56 M8 46 Q20 40 32 46" fill="none" stroke="#6a5330" stroke-width="3"/></pattern>
<pattern id="damaskgold" width="26" height="30" patternUnits="userSpaceOnUse"><path d="M13 2 Q22 11 13 20 Q4 11 13 2 Z" fill="none" stroke="#c98a3e" stroke-width="2"/></pattern>
<pattern id="velvet" width="58" height="66" patternUnits="userSpaceOnUse"><rect width="58" height="66" fill="#8a1a35"/><path d="M29 6 Q44 18 29 34 Q14 18 29 6 Z M29 34 Q29 48 42 52 M29 34 Q29 48 16 52 M0 40 Q10 50 0 62 M58 40 Q48 50 58 62" fill="none" stroke="#b03a55" stroke-width="3.5"/></pattern>
<pattern id="knit" width="12" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#b9a27d"/><path d="M0 2 L6 8 L12 2" fill="none" stroke="#a18a64" stroke-width="2.4"/></pattern>
<pattern id="fairisle" width="36" height="92" patternUnits="userSpaceOnUse"><rect width="36" height="92" fill="#e9dcc0"/><rect y="2" width="36" height="20" fill="#2f5d5b"/><path d="M0 12 L9 5 L18 12 L27 5 L36 12 L27 19 L18 12 L9 19 Z" fill="#e9dcc0"/><path d="M4 30 h8 v6 h-8 Z M22 30 h8 v6 h-8 Z" fill="#a33b32"/><rect y="44" width="36" height="20" fill="#a33b32"/><path d="M18 46 L26 54 L18 62 L10 54 Z M0 46 L8 54 L0 62 Z M36 46 L28 54 L36 62 Z" fill="#f0c879"/><path d="M0 76 L6 70 L12 76 L18 70 L24 76 L30 70 L36 76" fill="none" stroke="#2f5d5b" stroke-width="4"/><path d="M4 84 h6 v4 h-6 Z M22 84 h6 v4 h-6 Z" fill="#2f5d5b"/></pattern>`;
