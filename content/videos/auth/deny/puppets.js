// The cast of Deny, drawn entirely in code: flat shapes in hard desert light, no ink lines. Every puppet is an SVG string
// worked out from a pose (joint angles, a face) and how open its mouth is. The origin is between the feet, up is
// negative, and everyone faces right until flipped. See content/videos/auth/README.md.
const INK = '#1b1216', SAND = '#d99a5b', BONE = '#efe3cf', BONE2 = '#cdbda3', RUST = '#b4451f', EMBER = '#ff8a3c', AMBER = '#ffbe5c', NIGHT = '#22304f', NIGHT2 = '#152038', STONE = '#8d8783', STONE2 = '#67615f', COAL = '#2b2426',
  MAGENTA = '#c2246b', PLUMB = '#7d1450', TEAL = '#1f8f8c', BLUE = '#2fa8ff', SKIN = '#f0bf98', SKIN2 = '#d89f78', OLD = '#e6c9b4', OLD2 = '#c4a18c', BROWN = '#a86f4a', BROWN2 = '#86532f', GOLD = '#dba53a', WORM = '#c98a6a', WORM2 = '#a8664c', WORM3 = '#7a4236';
const n = x => Number(x.toFixed(2));
const f = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, w = 4, color = INK, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const c = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${n(sx)} ${n(sy)})` : ''}">${inner}</g>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = (x, y, s, size, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${o.font ?? 'Krona'}" font-size="${size}" text-anchor="${o.anchor ?? 'middle'}" font-weight="${o.weight ?? 400}" ${o.space ? `letter-spacing="${o.space}"` : ''} fill="${o.fill ?? INK}" ${o.halo ? `stroke="${o.halo}" stroke-width="${o.haloWidth ?? 12}" paint-order="stroke" stroke-linejoin="round"` : ''} xml:space="preserve">${esc(s)}</text>`;
const mono = (x, y, s, size, o = {}) => words(x, y, s, size, { font: 'Mono', weight: 800, ...o });

// ---------- faces ----------
// Everyone's eyes are blue. It's the login pages. `eye`: normal, wide, half, shut, happy, tear.
function eyes(x1, x2, y, r, q) {
  const one = x => {
    if (q.eye === 'happy') return line(`M${x - r} ${y + 4} Q${x} ${y - r} ${x + r} ${y + 4}`, 7, INK, 'stroke-linecap="round"');
    if (q.shut || q.eye === 'shut') return line(`M${x - r} ${y + 1} Q${x} ${y + r * .8} ${x + r} ${y + 1}`, 6, INK, 'stroke-linecap="round"');
    const k = q.eye === 'wide' ? 1.34 : 1, dx = (q.look ?? .4) * r * .4, dy = (q.lookY ?? 0) * r * .4, i = r * (q.eye === 'wide' ? .46 : .62);
    return e(x, y, r * k, r * 1.1 * k, '#fffaf0') + c(x + dx, y + dy, i, BLUE) + c(x + dx, y + dy, i * .5, INK) + c(x + dx - i * .4, y + dy - i * .4, i * .24, '#fff') +
      (q.eye === 'half' ? f(`M${x - r * 1.15} ${y + 1} A${r * 1.15} ${r * 1.3} 0 0 1 ${x + r * 1.15} ${y + 1} Z`, q.lid ?? SKIN2) : '') + (q.eye === 'tear' ? f(`M${x - 6} ${y + r} q-10 20 0 28 q10 -8 0 -28 Z`, '#8fd3f0') : '');
  };
  return one(x1) + one(x2);
}
const brows = (x1, x2, y, w, q, color, thick = 10) => [[x1, 1], [x2, -1]].map(([x, s]) => at(x, y - (q.brow ?? 0), line(`M${-w} 4 Q0 -7 ${w} 4`, thick, color, 'stroke-linecap="round"'), s * (q.tilt ?? 0))).join('');
const mouth = (x, y, w, open, q, rest = .4) => {
  const smile = q.smile ?? rest;
  if (open < 2) return line(`M${x - w * .8} ${y} Q${x} ${n(y + smile * 26)} ${x + w * .8} ${y}`, 6, '#5c1c22', 'stroke-linecap="round"');
  return f(`M${x - w} ${y} Q${x} ${n(y - 5 + smile * 4)} ${x + w} ${y} L${n(x + w * .8)} ${y + open} Q${x} ${y + open + 11} ${n(x - w * .8)} ${y + open} Z`, '#5c1c22') + f(`M${n(x - w * .75)} ${y} L${n(x + w * .75)} ${y} L${n(x + w * .6)} ${n(y + Math.min(9, open * .4))} L${n(x - w * .6)} ${n(y + Math.min(9, open * .4))} Z`, '#fff6e0') + (open > 18 ? e(x, y + open + 1, w * .45, 6, '#d0605a') : '');
};
// An arm of two jointed pieces. `a` is [shoulder, elbow] in degrees: 0 hangs down, 90 points right, -90 left, 180 up.
const arm = (x, y, a, up, low, upLen, lowLen, end) => at(x, y, up + at(0, upLen, low + at(0, lowLen, end), -a[1]), -a[0]);
const hand = (skin, s = 1) => `<g transform="scale(${s})">` + f('M-14 -10 L14 -10 Q23 12 15 34 Q2 46 -11 36 Q-24 14 -14 -10 Z M12 0 Q30 4 27 20 Q18 24 9 16 Z', skin) + '</g>';
const level = q => q.ra[0] + q.ra[1];
const held = (q, R, y = 28) => q.held ? at(4, y, q.held, level({ ra: R })) : '';

// ---------- Otto Rized: the chosen one. He came in for a glass of water. Say his name out loud ----------
function otto(q) {
  const open = [0, 13, 28][q.mouth ?? 0], walk = q.walk ?? 0, sway = q.sway ?? 0, blow = Math.sin((q.clock ?? 0) / 5) * 7 + walk * 10;
  const leg = (x, a) => at(x, -120, f('M-20 -10 L18 -10 L15 96 L-15 96 Z', '#3a2c30') + f('M-18 92 L16 92 Q34 104 58 108 L60 122 L-20 122 Z', INK), a);
  const cape = f(`M-46 -300 Q-120 -190 -150 -60 Q-190 -10 ${n(-250 + blow)} 2 Q-120 14 -30 -8 L70 -10 Q96 -150 50 -300 Z`, NIGHT2) + f('M-40 -290 Q-60 -150 -70 -14 L44 -10 Q66 -150 44 -290 Z', RUST);
  const body = f('M-44 -296 Q0 -316 46 -296 Q56 -200 50 -112 Q0 -98 -48 -112 Q-54 -200 -44 -296 Z', BONE) + f('M4 -306 Q40 -300 46 -296 Q56 -200 50 -112 Q28 -104 6 -103 Z', BONE2) + f('M-50 -176 h102 v22 h-102 Z', COAL) + f('M-12 -182 h26 v34 h-26 Z', GOLD);
  const sleeve = f('M-18 -14 Q0 -26 18 -14 L17 58 L-16 58 Z', NIGHT), low = f('M-16 -8 L16 -8 L14 48 L-13 48 Z', NIGHT) + f('M-15 34 L15 34 L14 50 L-13 50 Z', GOLD);
  const collar = f('M-58 -282 L-104 -418 Q-40 -350 -6 -298 Z', NIGHT) + f('M58 -282 L108 -418 Q44 -350 12 -298 Z', NIGHT) + f('M-58 -282 L-104 -418 Q-62 -350 -30 -296 Z', NIGHT2);
  const mantle = f('M-74 -278 Q-44 -326 0 -314 Q48 -326 78 -278 Q50 -246 0 -240 Q-46 -246 -74 -278 Z', NIGHT) + c(2, -262, 17, GOLD) + at(2, -253, words(0, 0, 'R', 22, { fill: NIGHT2 }), 0, q.mirrored ? -1 : 1, 1);
  const head = f('M-14 -22 L16 -22 L16 18 L-12 18 Z', SKIN2) + e(-52, -62, 13, 18, SKIN2) + at(2, open * .85, f('M-44 -34 Q-38 22 4 26 Q46 22 50 -34 Z', SKIN)) + f('M-52 -108 Q2 -132 58 -108 Q66 -62 52 -28 Q4 -14 -46 -28 Q-60 -62 -52 -108 Z', SKIN) + f('M30 -120 Q50 -114 58 -108 Q66 -62 52 -28 Q42 -24 32 -22 Q48 -70 30 -120 Z', SKIN2, 'opacity=".5"') +
    mouth(8, -28, 19, open, q, .3) + [[-32, -46], [-24, -40], [-38, -38], [44, -46], [38, -40]].map(([x, y]) => c(x, y, 2.6, '#c47b52')).join('') + eyes(-18, 29, -70, 16, q) + f('M6 -62 Q18 -56 17 -48 Q8 -44 0 -50 Z', SKIN2) +
    f('M-62 -62 Q-80 -158 0 -164 Q84 -160 68 -64 L58 -84 Q56 -102 54 -106 L-46 -104 Q-52 -92 -62 -62 Z', '#e8b64a') + f('M-46 -104 L54 -106 L52 -96 L-46 -94 Z', '#b98425') + f('M20 -162 Q82 -154 68 -64 L58 -84 Q56 -120 20 -162 Z', '#c99332') + f(`M-8 -160 Q${n(-18 + sway * 6)} -194 ${n(-40 + sway * 9)} -192 Q-26 -180 6 -160 Z`, '#e8b64a') + brows(-19, 30, -98 + 4, 15, { ...q, brow: (q.brow ?? 0) * .7 }, '#8a5a1c', 8);
  const L = q.la ?? [-14, -10], R = q.ra ?? [14, 20];
  return `<g transform="rotate(${n(q.lean ?? 0)} 0 -120)">` + cape + '</g>' + leg(-20, walk * 28) + leg(22, -walk * 28) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -120)">` + collar + body + arm(-52, -272, L, sleeve, low, 54, 48, hand(SKIN, .84)) + at(0, -304, head + (q.crown ? at(4, -158, f('M-34 0 L-42 -48 L-16 -26 L0 -60 L16 -26 L42 -48 L34 0 Z', GOLD), 5) : '') + (q.boxhat ? f('M-78 -172 H82 V6 H-78 Z', '#c99a62') + f('M46 -172 H82 V6 H46 Z', '#a87b48') + f('M-44 -96 H-6 V-62 H-44 Z M12 -96 H50 V-62 H12 Z', '#2a1a10') + c(-22, -78, 9, BLUE) + c(32, -78, 9, BLUE) + at(2, -20, words(0, 0, 'BILLING', 27, { fill: RUST }), 0, q.mirrored ? -1 : 1, 1) + line('M2 -172 V-214', 6, STONE2) + c(2, -222, 12, RUST) : ''), q.head ?? 0) + mantle + (q.balloons ? [[-90, -600, '#ffcf5a'], [96, -630, '#4fc3d9'], [4, -720, '#ff6f61']].map(([x, y, col]) => line(`M-62 -280 Q${x * .4 - 50} ${y * .7} ${n(x + blow)} ${y + 74}`, 3, '#e9d9c8') + at(x + blow, y, f('M0 74 Q-62 30 -56 -20 Q-50 -72 0 -74 Q50 -72 56 -20 Q62 30 0 74 Z M-10 84 L0 70 L10 84 Z', col) + e(-24, -34, 9, 16, '#fff', 'opacity=".55"'), blow * .5)).join('') : '') + arm(56, -272, R, sleeve, low, 54, 48, held(q, R, 24) + hand(SKIN, .84)) + '</g>';
}

// ---------- Mother Superuser: the identity provider. In our examples, Keycloak ----------
function mother(q) {
  const open = [0, 9, 20][q.mouth ?? 0], sway = q.sway ?? 0, blow = Math.sin((q.clock ?? 0) / 9) * 6;
  const robe = f(`M-58 -430 Q0 -458 60 -430 Q104 -240 150 -4 Q${n(60 + blow)} 16 0 4 Q-70 16 ${n(-160 + blow)} 0 Q-104 -240 -58 -430 Z`, BONE) + f(`M4 -444 Q40 -442 60 -430 Q104 -240 150 -4 Q80 14 26 6 Q56 -200 4 -444 Z`, BONE2) + f('M-20 -440 L-26 4 L14 4 L18 -440 Z', COAL) + [-380, -320, -260, -200, -140, -80].map(y => c(-3, y, 7, GOLD)).join('');
  const sleeve = f('M-24 -16 Q0 -34 24 -16 L34 84 L-32 84 Z', BONE), low = f('M-28 -12 L28 -12 L46 76 L-42 76 Z', BONE2) + f('M-42 62 L44 62 L46 78 L-42 78 Z', COAL);
  const keys = at(-62, -250, line('M0 -30 V10', 5, GOLD) + `<circle cx="0" cy="26" r="24" fill="none" stroke="${GOLD}" stroke-width="7"/>` + [-34, -10, 14, 38].map((a, i) => at(0, 48, f('M-4 0 H4 V44 H16 V54 H-4 Z M-10 -6 h20 v14 h-20 Z', i % 2 ? '#b98425' : GOLD), a + sway * 7)).join(''));
  // Her hat is a keyhole.
  const hat = f('M-92 -40 L-78 -250 Q-70 -330 4 -334 Q78 -330 88 -250 L102 -40 Z', BONE) + f('M4 -334 Q78 -330 88 -250 L102 -40 L40 -40 Z', BONE2) + c(5, -246, 34, COAL) + f('M-8 -236 L18 -236 L32 -160 L-22 -160 Z', COAL) + f('M-96 -58 L106 -58 L110 -28 L-100 -28 Z', COAL) + f('M-98 -40 L-112 60 L-54 40 L-50 -30 Z M108 -40 L122 60 L64 40 L60 -30 Z', BONE2);
  const laptop = f('M-92 -40 Q-80 -96 4 -100 Q92 -96 102 -40 Z', '#d9d3c9') + f('M-84 -98 H94 L104 -84 H-94 Z', '#4a4f55') + f('M-78 -98 L-90 -216 H100 L88 -98 Z', '#2b3036') + f('M-70 -108 L-79 -206 H89 L80 -108 Z', '#101a24') + words(5, -148, 'KEYCLOAK', 24, { fill: AMBER }) + words(5, -122, 'START-DEV', 15, { fill: BONE });
  const hat0 = at(0, -30, hat, 0, .92);
  const head = f('M-14 -10 L18 -10 L18 40 L-12 40 Z', OLD2) + at(2, open * .8, f('M-36 -8 Q-26 48 4 54 Q36 48 46 -8 Z', OLD)) + f('M-50 -90 L58 -90 Q64 -40 48 -2 Q4 14 -40 -2 Q-58 -40 -50 -90 Z', OLD) + f('M36 -90 L58 -90 Q64 -40 48 -2 Q40 4 28 6 Q50 -40 36 -90 Z', OLD2, 'opacity=".6"') + mouth(8, 4, 15, open, q, -.25) + line('M-22 2 Q-30 -10 -24 -22 M40 2 Q48 -10 42 -22 M-6 24 q14 7 28 0', 3.5, OLD2) +
    f('M4 -46 Q26 -28 26 -16 Q14 -8 0 -14 Z', OLD2) + eyes(-19, 31, -50, 14, { ...q, lid: OLD2 }) + [[-19], [31]].map(([x]) => `<circle cx="${x}" cy="-50" r="26" fill="${AMBER}" opacity="${q.glint ?? .22}"/><circle cx="${x}" cy="-50" r="26" fill="none" stroke="${GOLD}" stroke-width="6"/>`).join('') + line('M4 -52 Q6 -58 8 -52', 6, GOLD) + brows(-20, 32, -84, 17, { ...q, tilt: (q.tilt ?? 0) + 10 }, '#8f8279', 7) + hat0;
  const L = q.la ?? [-22, 30], R = q.ra ?? [22, 30], A = arm(-58, -402, L, sleeve, low, 82, 72, hand(OLD, .95));
  return `<g transform="rotate(${n(q.lean ?? 0)} 0 -40)">` + (q.cross ? '' : A) + robe + keys + (q.cross ? A : '') + at(0, -436, q.hatless ? head.replace(hat0, at(0, -30, laptop, 0, .92)) : head, q.head ?? 0) + arm(62, -402, R, sleeve, low, 82, 72, held(q, R, 30) + hand(OLD, .95)) + '</g>';
}

// ---------- Noah Entry: the door. Lovely man. No ----------
function noah(q) {
  const open = [0, 10, 22][q.mouth ?? 0], walk = q.walk ?? 0;
  const leg = (x, a) => at(x, -110, f('M-40 -10 L38 -10 L36 88 L-38 88 Z', STONE2) + f('M-44 74 L44 74 L60 112 L-48 112 Z', COAL), a);
  const body = f('M-138 -386 L130 -386 L150 -110 L-150 -110 Z', STONE) + f('M40 -386 L130 -386 L150 -110 L64 -110 Z', STONE2) + f('M-150 -150 L150 -150 L152 -118 L-152 -118 Z', COAL) + line('M-138 -300 L136 -300 M-144 -224 L142 -224 M-50 -386 L-56 -300 M10 -300 L12 -224 M-84 -224 L-88 -150', 5, STONE2) + c(0, -134, 22, GOLD) + f('M-6 -140 a7 7 0 1 1 12 0 l5 16 h-22 Z', COAL);
  const pads = f('M-186 -330 L-172 -412 L-74 -412 L-86 -330 Z', STONE2) + f('M80 -330 L68 -412 L170 -412 L186 -330 Z', COAL);
  const sleeve = f('M-28 -18 L28 -18 L26 78 L-26 78 Z', STONE2), low = f('M-26 -12 L26 -12 L22 60 L-22 60 Z', STONE) + f('M-26 40 L26 40 L26 66 L-26 66 Z', COAL);
  const head = f('M-26 -20 L30 -20 L30 24 L-24 24 Z', BROWN2) + at(2, open * .9, f('M-46 -34 Q-42 24 4 30 Q50 24 54 -34 Z', BROWN)) + f('M-52 -104 L60 -104 Q68 -60 54 -22 Q4 -10 -46 -22 Q-60 -60 -52 -104 Z', BROWN) + f('M36 -104 L60 -104 Q68 -60 54 -22 Q42 -18 30 -16 Q52 -60 36 -104 Z', BROWN2) + mouth(6, -14, 22, open, q, 0) + eyes(-17, 29, -68, 13, { ...q, lid: BROWN2 }) + e(8, -46, 17, 14, BROWN2) +
    f(`M6 -38 Q-26 -50 -58 -26 Q-84 -4 -92 -26 Q-90 12 -50 6 Q-14 4 6 -16 Q26 4 62 6 Q102 12 104 -26 Q96 -4 70 -26 Q38 -50 6 -38 Z`, '#d9d0c4') + brows(-18, 30, -92, 17, q, '#d9d0c4', 12) +
    f('M-66 -90 Q-66 -168 4 -172 Q76 -168 76 -90 Z', STONE) + f('M4 -172 Q76 -168 76 -90 L40 -90 Q44 -140 4 -172 Z', STONE2) + f('M-76 -98 h162 v18 h-162 Z', COAL) + f('M-8 -190 h26 v40 h-26 Z', RUST);
  const L = q.la ?? [-16, 20], R = q.ra ?? [20, 40];
  return leg(-62, walk * 17) + leg(64, -walk * 17) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -110)">` + arm(-140, -366, L, sleeve, low, 74, 58, hand(BROWN, 1.1)) + body + at(0, -384, head, q.head ?? 0) + pads + (q.lanyard ? line('M-70 -392 Q-30 -300 -4 -290 Q30 -300 76 -392', 9, TEAL) + at(-2, -290, f('M-48 0 h96 v70 h-96 Z', BONE) + at(0, 0, words(0, 30, 'SEALS', 21, { fill: TEAL }) + words(0, 54, 'LEVEL 1', 16, { fill: INK }), 0, q.mirrored ? -1 : 1, 1)) : '') + (q.necklace ? line('M-70 -392 Q-20 -270 4 -262 Q30 -270 76 -392', 5, GOLD) + at(4, -262, f('M-20 0 h30 l12 12 v34 h-42 Z', BONE) + line('M-12 18 H12 M-12 30 H6', 4, RUST)) : '') + arm(142, -366, R, sleeve, low, 74, 58, held(q, R, 26) + hand(BROWN, 1.1)) + '</g>';
}

// ---------- The Baron Mallory: makes his own tokens. Kept up by balloons ----------
function baron(q) {
  const open = [0, 13, 28][q.mouth ?? 0], k = q.clock ?? 0, sway = q.sway ?? 0, pops = q.pops ?? 0;
  const bob = Math.sin(k / 6) * 12, blow = Math.sin(k / 5) * 14;
  const balloon = (x, y, col, dark, i) => i < pops ? '' : line(`M${n(x * .1)} -236 Q${n(x * .4)} ${n(y * .55 - 130)} ${n(x + blow * .6)} ${y + 74}`, 3, '#e9d9c8') + at(x + blow * .6, y, f('M0 74 Q-62 30 -56 -20 Q-50 -72 0 -74 Q50 -72 56 -20 Q62 30 0 74 Z M-10 84 L0 70 L10 84 Z', col) + f('M14 -72 Q50 -66 56 -20 Q62 30 0 74 Q44 10 14 -72 Z', dark) + e(-24, -34, 9, 16, '#fff', 'opacity=".55"'), blow * .3);
  const cape = f(`M-34 -232 Q-110 -110 ${n(-170 + blow)} 40 Q${n(-150 + blow)} 130 ${n(-220 + blow * 1.6)} 210 Q${n(-90 + blow)} 170 ${n(-20 + blow)} 220 Q${n(50 + blow)} 160 ${n(130 + blow * 1.3)} 190 Q90 90 104 10 Q86 -120 38 -232 Z`, MAGENTA) + f(`M10 -232 L38 -232 Q86 -120 104 10 Q90 90 ${n(130 + blow * 1.3)} 190 Q${n(60 + blow)} 160 ${n(30 + blow)} 190 Q64 0 10 -232 Z`, PLUMB);
  const legs = at(-14, -96, f('M-10 0 h20 l-2 62 h-16 Z M-12 58 h22 q18 6 26 14 h-48 Z', COAL), -12 + sway * 9) + at(16, -96, f('M-10 0 h20 l-2 62 h-16 Z M-12 58 h22 q18 6 26 14 h-48 Z', INK), 14 - sway * 9);
  const body = f('M-32 -226 Q0 -240 34 -226 L38 -92 Q0 -80 -36 -92 Z', COAL) + f('M-6 -232 L10 -232 L8 -84 L-4 -84 Z', AMBER) + f('M-60 -232 Q0 -262 62 -232 Q36 -196 0 -200 Q-36 -196 -60 -232 Z', AMBER);
  const sleeve = f('M-13 -10 Q0 -20 13 -10 L12 42 L-11 42 Z', COAL), low = f('M-12 -6 L12 -6 L10 36 L-10 36 Z', COAL) + f('M-14 26 L14 26 L13 40 L-13 40 Z', AMBER);
  const head = at(2, open * .9, f('M-38 -32 Q-26 14 4 38 Q38 14 46 -32 Z', '#dfd2c6')) + f('M-46 -104 Q4 -126 54 -104 Q60 -60 46 -26 Q4 -12 -38 -26 Q-54 -60 -46 -104 Z', '#ece0d4') + f('M34 -112 Q50 -108 54 -104 Q60 -60 46 -26 Q36 -22 26 -20 Q46 -66 34 -112 Z', '#c9b8ab') + mouth(8, -22, 20, open, q, .7) + eyes(-16, 28, -68, 14, { ...q, lid: '#c9b8ab' }) + `<circle cx="28" cy="-68" r="24" fill="#fff" opacity=".16"/><circle cx="28" cy="-68" r="24" fill="none" stroke="${GOLD}" stroke-width="5"/>` + line('M50 -58 Q66 -20 44 8', 3, GOLD) + f('M8 -58 L34 -38 L8 -40 Z', '#c9b8ab') +
    line('M6 -32 Q-16 -40 -34 -34 Q-50 -30 -52 -50 M10 -32 Q32 -40 50 -34 Q66 -30 68 -50', 7, INK, 'stroke-linecap="round"') + brows(-18, 30, -96, 14, { ...q, tilt: (q.tilt ?? 0) + 18 }, INK, 8) + f('M-48 -92 Q-60 -140 -20 -132 L4 -112 L28 -134 Q70 -140 56 -92 Q30 -112 4 -106 Q-24 -112 -48 -92 Z', INK) + at(4, -124, f('M-26 0 L-32 -36 L-12 -20 L0 -46 L12 -20 L32 -36 L26 0 Z', GOLD), 6);
  const L = q.la ?? [-40, -20], R = q.ra ?? [40, 20];
  return at(0, bob, balloon(-96, -560, '#ffcf5a', '#dba53a', 0) + balloon(92, -590, '#4fc3d9', '#2b93ab', 1) + balloon(0, -690, '#ff6f61', '#cf4438', 2) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -200)">` + cape + legs + arm(-32, -212, L, sleeve, low, 40, 36, hand('#ece0d4', .7)) + body + at(0, -226, head, q.head ?? 0) + arm(34, -212, R, sleeve, low, 40, 36, held(q, R, 20) + hand('#ece0d4', .7)) + '</g>');
}

// ---------- Polly Cy: the woman in the visions. Has been trying to reach him ----------
function polly(q) {
  const open = [0, 10, 20][q.mouth ?? 0], k = q.clock ?? 0, blow = Math.sin(k / 6) * 16;
  const robe = f(`M-46 -330 Q0 -352 48 -330 Q80 -150 96 0 Q0 14 -96 0 Q-80 -150 -46 -330 Z`, TEAL) + f('M6 -344 Q30 -340 48 -330 Q80 -150 96 0 Q60 8 26 8 Q50 -170 6 -344 Z', '#14635f');
  const scarf = f(`M-40 -346 Q-150 ${n(-350 + blow)} -230 ${n(-300 + blow)} Q-300 ${n(-270 - blow)} -360 ${n(-310 - blow)} Q-310 ${n(-220 - blow)} -220 ${n(-240 + blow)} Q-120 -270 -30 -300 Z`, EMBER);
  const head = at(2, open * .8, f('M-38 -30 Q-32 22 4 28 Q40 22 46 -30 Z', BROWN)) + f('M-48 -106 Q2 -128 54 -106 Q62 -62 48 -26 Q4 -14 -42 -26 Q-56 -62 -48 -106 Z', BROWN) + f('M-64 -10 Q-86 -160 4 -168 Q92 -160 70 -10 Q62 20 46 18 Q66 -60 48 -104 Q4 -126 -44 -104 Q-60 -60 -40 18 Q-58 20 -64 -10 Z', EMBER) + f('M20 -166 Q92 -156 70 -10 Q62 20 46 18 Q70 -70 20 -166 Z', '#d9622a') + mouth(8, -28, 15, open, q, .5) + eyes(-16, 28, -70, 14, { ...q, lid: BROWN2 }) + brows(-17, 29, -94, 13, q, '#3a2418', 7) + f('M6 -58 Q18 -50 16 -44 Q8 -40 0 -46 Z', BROWN2);
  const sleeve = f('M-18 -12 L18 -12 L18 62 L-17 62 Z', TEAL), low = f('M-17 -8 L17 -8 L22 54 L-20 54 Z', '#14635f'), L = q.la ?? [-14, -10], R = q.ra ?? [14, 20];
  return scarf + `<g transform="rotate(${n(q.lean ?? 0)} 0 -40)">` + arm(-46, -306, L, sleeve, low, 60, 52, hand(BROWN, .84)) + robe + at(0, -330, head, q.head ?? 0) + f('M-60 -330 Q0 -372 62 -330 Q50 -296 0 -298 Q-46 -296 -60 -330 Z', EMBER) + arm(48, -306, R, sleeve, low, 60, 52, held(q, R, 24) + hand(BROWN, .84)) + '</g>';
}

// ---------- Alice: a worm the size of a cathedral. She's an auditor ----------
// up: how far she's out of the sand, 0 to 1. gape: how open her mouth is, 0 to 1.
function alice(q) {
  const k = q.clock ?? 0, gape = Math.max(q.gape ?? .35, (q.mouth ?? 0) * .3), hum = Math.sin(k / 3) * (q.hum ? 5 : 1.5);
  const rings = Array.from({ length: 7 }, (_, i) => { const y = -120 - i * 118, w = 330 + Math.sin(i * 1.3) * 10 - Math.max(0, i - 4) * 18; return f(`M${n(-w)} ${y + 130} Q${n(-w - 34)} ${y + 60} ${n(-w)} ${y} Q0 ${y - 56} ${n(w)} ${y} Q${n(w + 34)} ${y + 60} ${n(w)} ${y + 130} Q0 ${y + 190} ${n(-w)} ${y + 130} Z`, i % 2 ? WORM : '#bd7d5e') + f(`M${n(w * .35)} ${n(y - 34)} Q${n(w * .8)} ${y - 26} ${n(w)} ${y} Q${n(w + 34)} ${y + 60} ${n(w)} ${y + 130} Q${n(w * .8)} ${y + 160} ${n(w * .35)} ${y + 158} Q${n(w * .62)} ${y + 60} ${n(w * .35)} ${n(y - 34)} Z`, WORM2, 'opacity=".75"'); }).join('');
  const r = 58 + gape * 145, teeth = Array.from({ length: 18 }, (_, i) => at(0, 0, f(`M-15 ${n(-r - 4)} L15 ${n(-r - 4)} L0 ${n(-r + 42)} Z`, '#fff6e0'), i * 20)).join('');
  const lens = x => c(x, 0, 78, '#fffaf0') + c(x + (q.look ?? 0) * 30, 8 + (q.lookY ?? .3) * 26, 40, BLUE) + c(x + (q.look ?? 0) * 30, 8 + (q.lookY ?? .3) * 26, 21, INK) + c(x + (q.look ?? 0) * 30 - 14, -6 + (q.lookY ?? .3) * 26, 9, '#fff') + (q.shut ? c(x, 0, 78, WORM2) + line(`M${x - 60} 10 Q${x} 44 ${x + 60} 10`, 9, WORM3) : q.eye === 'half' ? f(`M${x - 79} 6 A79 79 0 0 1 ${x + 79} 6 Z`, WORM2) : '') + `<circle cx="${x}" cy="0" r="84" fill="none" stroke="${INK}" stroke-width="15"/>`;
  const head = f('M-346 60 Q-372 -190 -230 -330 Q0 -450 230 -330 Q372 -190 346 60 Q0 170 -346 60 Z', WORM) + f('M90 -386 Q180 -370 230 -330 Q372 -190 346 60 Q260 92 170 104 Q330 -130 90 -386 Z', WORM2, 'opacity=".8"') +
    at(0, -20 + hum, c(0, 0, r + 22, WORM3) + c(0, 0, r, '#2c1013') + teeth + c(0, 0, r * .42, '#120608')) + at(0, -286 + hum * .4, lens(-98) + lens(98) + line('M-18 -6 Q0 -18 18 -6', 13, INK) + line('M-182 -10 L-232 -34 M182 -10 L232 -34', 13, INK));
  const badge = line('M-300 210 Q-120 400 -20 430 Q110 400 300 210', 15, TEAL) + at(-10, 500 + hum, f('M-118 -78 h236 v176 h-236 Z', BONE) + f('M-118 -78 h236 v46 h-236 Z', TEAL) + at(0, 0, words(0, -43, 'ACME', 28, { fill: BONE }) + words(0, 24, 'ALICE', 46, { fill: INK }) + words(0, 72, 'AUDITOR', 28, { fill: RUST }), 0, q.mirrored ? -1 : 1, 1), hum * .5);
  return at(0, (1 - (q.up ?? 1)) * 1300, rings + at(0, -920, head + badge, (q.head ?? 0) * .5 + (q.sway ?? 0)));
}

// ---------- Lord Samuel: SAML. Older than OpenID Connect, and can't say anything without announcing its namespaces ----------
function samuel(q) {
  const open = [0, 13, 30][q.mouth ?? 0], walk = q.walk ?? 0, G = '#3f7d5a', G2 = '#2a5a40';
  const frill = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * 2 * i / 13; return e(Math.cos(a) * 62, Math.sin(a) * 24, 23, 17, i % 2 ? '#fffaf0' : BONE2); }).join('');
  const leg = (x, a) => at(x, -130, f('M-15 -10 L15 -10 L11 104 L-11 104 Z', '#fffaf0') + f('M-15 100 H13 Q28 108 46 114 L48 130 L-17 130 Z', INK) + c(2, 112, 6, GOLD), a);
  const body = f('M-60 -350 Q0 -374 62 -350 Q84 -240 96 -112 Q0 -84 -96 -112 Q-82 -240 -60 -350 Z', G) + f('M6 -366 Q40 -362 62 -350 Q84 -240 96 -112 Q64 -100 30 -98 Q44 -240 6 -366 Z', G2) + f('M-16 -362 H20 L30 -98 H-24 Z', GOLD) + [-320, -270, -220, -170, -124].map(y => c(2, y, 7, G2)).join('');
  const sleeve = f('M-26 -18 Q0 -38 26 -18 L24 70 L-24 70 Z', G), low = f('M-20 -10 L20 -10 L18 56 L-18 56 Z', G2) + f('M-28 40 L28 40 L34 64 L-34 64 Z', '#fffaf0');
  const curl = (x, y) => c(x, y, 24, '#efe9e0') + c(x + 3, y + 2, 10, BONE2);
  const head = [[-62, -96], [-68, -56], [-62, -16], [68, -96], [74, -56], [68, -16]].map(([x, y]) => curl(x, y)).join('') + at(2, open * .9, f('M-42 -32 Q-38 24 4 30 Q44 24 50 -32 Z', '#f2c4a4')) + f('M-50 -108 Q2 -130 56 -108 Q64 -62 50 -26 Q4 -12 -44 -26 Q-58 -62 -50 -108 Z', '#f2c4a4') + mouth(8, -26, 22, open, q, .2) + e(-30, -44, 13, 9, '#e58a7a', 'opacity=".7"') + e(46, -44, 10, 9, '#e58a7a', 'opacity=".7"') + eyes(-17, 29, -72, 14, { ...q, lid: '#d8a482' }) + f('M6 -68 Q34 -50 26 -40 Q12 -36 2 -42 Z', '#d8a482') + brows(-18, 30, -98, 16, q, '#b8b0a6', 9) + f('M-66 -100 Q-60 -186 4 -190 Q74 -186 72 -100 Q40 -126 4 -124 Q-36 -126 -66 -100 Z', '#efe9e0') + f('M4 -190 Q74 -186 72 -100 Q56 -114 40 -120 Q44 -160 4 -190 Z', BONE2);
  const L = q.la ?? [-20, 30], R = q.ra ?? [30, 60];
  return leg(-24, walk * 22) + leg(28, -walk * 22) + `<g transform="rotate(${n(q.lean ?? 0)} 0 -120)">` + arm(-62, -326, L, sleeve, low, 68, 58, hand('#f2c4a4', .9)) + body + at(2, -352, frill) + at(0, -366, head, q.head ?? 0) + arm(64, -326, R, sleeve, low, 68, 58, held(q, R, 24) + hand('#f2c4a4', .9)) + '</g>';
}

// ---------- Bob Okafor: exists only in the directory. Came in to change his password ----------
function bob(q) {
  const open = [0, 9, 20][q.mouth ?? 0], walk = q.walk ?? 0, K = '#c9a26b', K2 = '#a37f4c', S = '#7a4b32', S2 = '#5f3824';
  const leg = (x, a) => at(x, -100, f('M-17 -10 L17 -10 L15 78 L-15 78 Z', '#5c5563') + f('M-18 74 H16 Q36 82 46 92 L46 102 H-20 Z', '#8a4a3a'), a);
  const web = q.dusty === false ? '' : line('M-52 -270 L-96 -330 M-52 -270 L-110 -288 M-52 -270 L-104 -240 M-74 -300 Q-90 -290 -84 -270 M-88 -318 Q-112 -296 -100 -256', 3, '#e9dfd0', 'opacity=".75"');
  const body = f('M-58 -290 Q0 -314 58 -290 Q80 -190 74 -88 Q0 -68 -74 -88 Q-80 -190 -58 -290 Z', K) + f('M8 -306 Q40 -302 58 -290 Q80 -190 74 -88 Q50 -80 26 -78 Q44 -190 8 -306 Z', K2) + line('M0 -290 V-78', 5, K2) + [-240, -190, -140].map(y => c(9, y, 7, '#6b4a2a')).join('') + f('M-56 -170 h36 v46 h-36 Z', K2) + line('M-46 -128 Q-10 -110 -20 -80', 4, '#e9dfd0', 'opacity=".5"');
  const sleeve = f('M-20 -14 Q0 -28 20 -14 L18 58 L-18 58 Z', K), low = f('M-18 -8 L18 -8 L15 46 L-15 46 Z', K2);
  const head = f('M-14 -20 L16 -20 L16 18 L-12 18 Z', S2) + at(2, open * .8, f('M-38 -30 Q-34 20 4 26 Q40 20 46 -30 Z', S)) + f('M-48 -100 Q2 -122 54 -100 Q62 -60 48 -26 Q4 -12 -42 -26 Q-56 -60 -48 -100 Z', S) + f('M32 -110 Q46 -106 54 -100 Q62 -60 48 -26 Q36 -20 26 -18 Q48 -64 32 -110 Z', S2) + mouth(6, -20, 17, open, { smile: .7, ...q }) + f('M-34 -34 Q4 -56 44 -34 Q30 -26 4 -32 Q-20 -26 -34 -34 Z', '#f1ece4') + eyes(-17, 29, -64, 14, { ...q, lid: S2 }) + `<circle cx="-17" cy="-64" r="23" fill="none" stroke="#3a2a22" stroke-width="5"/><circle cx="29" cy="-64" r="23" fill="none" stroke="#3a2a22" stroke-width="5"/>` + brows(-18, 30, -94, 15, { brow: 3, ...q }, '#f1ece4', 9) + [[-52, -82, 17], [-58, -58, 14], [58, -82, 17], [64, -58, 14]].map(([x, y, r]) => c(x, y, r, '#f1ece4')).join('') + (q.dusty === false ? '' : e(2, -112, 40, 9, '#d9cdbb') + line('M-30 -112 L-58 -150 M-30 -112 L-20 -148', 3, '#e9dfd0', 'opacity=".7"'));
  const L = q.la ?? [-12, 10], R = q.ra ?? [14, 24];
  return leg(-22, walk * 24) + leg(24, -walk * 24) + `<g transform="rotate(${n(q.lean ?? 4)} 0 -90)">` + arm(-58, -268, L, sleeve, low, 56, 48, hand(S, .84)) + body + web + at(4, -294, head, q.head ?? 0) + arm(58, -268, R, sleeve, low, 56, 48, held(q, R, 24) + hand(S, .84)) + '</g>';
}

// ---------- The billing worker: nights. No person, no browser ----------
function worker(q) {
  const k = q.clock ?? 0, roll = (q.walk ?? 0) * 3, on = q.mouth ? 1 : .25;
  return c(-44, -24, 26, INK) + c(-44, -24, 11, STONE) + c(44, -24, 26, INK) + c(44, -24, 11, STONE) + at(0, roll, f('M-78 -240 H78 L88 -40 H-88 Z', '#b9c4c6') + f('M34 -240 H78 L88 -40 H42 Z', '#8d9a9d') + f('M-56 -216 H56 V-142 H-56 Z', '#12191b') + words(0, -166, q.mouth ? '••' : '– –', 44, { fill: '#7dffb0', font: 'Mono', weight: 800 }) + f('M-46 -122 H46 V-104 H-46 Z', '#12191b') + f('M-28 -112 h56 v34 h-56 Z', BONE) + line('M-18 -100 H18 M-18 -90 H8', 4, RUST) + line('M0 -240 V-286', 6, STONE2) + c(0, -296, 14, `rgb(${q.mouth ? '255,90,60' : '120,60,50'})`, `opacity="${on + .4}"`) + at(0, -240, f('M-40 0 L-28 -26 L28 -26 L40 0 Z', TEAL) + f('M20 -8 H62 L58 0 H20 Z', '#14635f'), 0) + at(-86, -180, f('M-8 0 h16 v70 h-16 Z', STONE2) + c(0, 78, 13, STONE), Math.sin(k / 3) * 14) + at(86, -180, f('M-8 0 h16 v70 h-16 Z', STONE2) + c(0, 78, 13, STONE), -Math.sin(k / 3) * 14));
}

// ---------- Kerry B. Ross: the key distribution centre. Three heads, one dog. Say her name out loud ----------
function kerry(q) {
  const k = q.clock ?? 0, F = '#8a5a44', F2 = '#69412f', M2 = '#e8cfae', act = q.act ?? 1;
  const head = (i, x, y, rot, s) => {
    const m = i === act ? q.mouth ?? 0 : 0, open = [0, 16, 34][m], z = { ...q, shut: (k + i * 13) % 41 < 2, look: i === act ? q.look : (i - 1) * -.7 };
    return at(x, y, f('M-46 40 L-40 150 H40 L46 40 Z', F2) + f('M-30 118 H32 V140 H-30 Z', [RUST, TEAL, GOLD][i]) + at(0, 0, f('M-58 -78 Q-104 -60 -100 24 Q-80 38 -62 10 Z M58 -78 Q104 -60 100 24 Q80 38 62 10 Z', F2) + at(2, open * .8, f('M-34 20 Q-30 62 4 64 Q38 62 42 20 Z', M2)) + (open > 2 ? e(6, 34 + open * .4, 24, open * .6 + 5, '#5c1c22') + (open > 18 ? f(`M-8 ${30 + open * .4} Q6 ${66 + open * .5} 20 ${30 + open * .4} Z`, '#e0707a') : '') : '') + f('M-60 -70 Q0 -110 62 -70 Q74 -10 50 26 Q4 44 -46 26 Q-70 -10 -60 -70 Z', F) + f('M36 -88 Q54 -80 62 -70 Q74 -10 50 26 Q40 32 26 34 Q58 -20 36 -88 Z', F2, 'opacity=".7"') + e(6, 14, 38, 27, M2) + e(8, -4, 17, 12, INK) + eyes(-20, 32, -38, 15, { ...z, lid: F2 }) + brows(-21, 33, -66, 15, { ...q, brow: i === act ? (q.brow ?? 0) + 4 : 0 }, '#4a2c1f', 8) + f('M-26 -92 Q6 -126 38 -92 L32 -78 Q6 -100 -20 -78 Z', [RUST, TEAL, GOLD][i]), rot + (i === act ? (q.head ?? 0) : Math.sin((k + i * 20) / 14) * 4)), 0, s);
  };
  const body = f('M-150 0 Q-176 -170 -96 -250 Q0 -300 100 -250 Q176 -170 152 0 Z', F) + f('M40 -278 Q80 -268 100 -250 Q176 -170 152 0 H86 Q130 -150 40 -278 Z', F2, 'opacity=".75"') + f('M-112 -238 Q0 -190 112 -238 L132 -60 Q0 -30 -132 -60 Z', '#26343f') + f('M56 -214 L112 -238 L132 -60 Q104 -50 74 -46 Z', '#182329') + f('M-70 -150 h96 v52 h-96 Z', BONE) + at(-22, 0, words(0, -126, 'KERRY', 22, { fill: INK }) + words(0, -106, 'B. ROSS', 16, { fill: RUST }), 0, q.mirrored ? -1 : 1, 1);
  const paw = (x, a) => at(x, -196, f('M-24 -10 L24 -10 L22 84 L-22 84 Z', F) + e(0, 92, 28, 20, M2), a), L = q.la ?? [-14, 0], R = q.ra ?? [14, 0];
  return paw(-122, -L[0]) + body + head(0, -118, -330, -9, .82) + head(2, 122, -330, 9, .82) + head(1, 2, -366, 0, 1) + at(122, -196, f('M-24 -10 L24 -10 L22 84 L-22 84 Z', F) + e(0, 92, 28, 20, M2) + (q.held ? at(0, 96, q.held, R[0]) : ''), -R[0]);
}
const PUPPETS = { otto, mother, noah, baron, polly, alice, samuel, bob, worker, kerry };
