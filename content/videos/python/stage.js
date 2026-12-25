// The stage for Sir Render and the Holy Snail: a medieval manuscript whose pictures move. Every frame is one SVG worked
// out from the time alone, stepped at 12 pictures a second like cut-out animation, so any frame renders the same on
// any worker. Shots: `scene` (a painted miniature), `code` (a leaf of code, and Colin reading it), `viz` (a drawn
// diagram, from viz.js) and `outro`. The snail in the bottom margin is the progress bar.
const FPS = 12, V = { x: 60, y: 80, w: 1800, h: 860 }, FLOOR = 806;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - (1 - clamp(x)) ** 3;
const backOut = x => { x = clamp(x); return 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = s => [...s].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) % 997, 7);
let TL, svg;

// ---------- poses ----------
const POSES = {
  render: {
    idle: { la: [-16, -14], ra: [18, 22] }, hips: { la: [-42, 78], ra: [42, -78], head: -3 }, point: { la: [-18, -20], ra: [82, 6], lean: 3, brow: 4, tilt: 8 }, declare: { la: [-24, -30], ra: [128, 24], head: -6, brow: 8 },
    both: { la: [-70, -44], ra: [70, 44], brow: 9 }, shrug: { la: [-34, -92], ra: [34, 92], head: 7, brow: 10, tilt: -8 }, think: { la: [-14, 60], ra: [28, 138], head: 5, eye: 'half', lookY: -.7 },
    hero: { la: [-42, 78], ra: [148, 14], sword: 12, head: -7, brow: 5, tilt: 12, lean: -2 }, sword: { la: [-30, -20], ra: [62, 52], sword: 70, brow: 2, tilt: 16, lean: 4 }, chop: { la: [-40, -40], ra: [96, 10], sword: 118, tilt: 18, lean: 9 },
    fear: { la: [-138, -36], ra: [138, 36], eye: 'wide', brow: 17, tilt: -16, head: -5, lean: -7 }, gasp: { la: [-30, 120], ra: [30, 128], eye: 'wide', brow: 16, tilt: -14, lean: -4 }, sad: { la: [-8, -4], ra: [8, 4], head: 13, eye: 'half', brow: 3, tilt: -18, lookY: .7 },
    angry: { la: [-46, 58], ra: [112, 48], tilt: 24, brow: -3, lean: 5 }, read: { la: [-24, 88], ra: [24, 88], head: 9, lookY: .8 }, kneel: { la: [-18, 40], ra: [40, 60], head: 16, eye: 'half', tilt: -16, brow: 3, lookY: .8 }, trip: { la: [-150, -10], ra: [150, 10], eye: 'wide', brow: 16, head: 10 },
  },
  tom: {
    idle: { la: [-32, -30], ra: [14, 40], staff: true }, behold: { la: [-122, -30], ra: [122, 40], staff: true, brow: 12, head: -5, eye: 'wide' }, explain: { la: [-32, -30], ra: [66, 50], staff: true, brow: 5 }, count: { la: [-32, -30], ra: [48, 112], staff: true, brow: 3, head: 4 },
    point: { la: [-32, -30], ra: [92, 4], staff: true, lean: 2 }, whisper: { la: [-32, -30], ra: [30, 142], staff: true, head: 9, lean: 5, eye: 'half' }, slump: { la: [-14, -10], ra: [14, 10], staff: true, head: 14, eye: 'half', brow: -2, tilt: -16, lookY: .6 },
    shrug: { la: [-44, -76], ra: [44, 92], brow: 12, tilt: -9, head: 6 }, cross: { la: [-34, 100], ra: [34, 100], tilt: 16, brow: -2 }, angry: { la: [-120, -30], ra: [104, 50], staff: true, tilt: 24, brow: -3, eye: 'wide' }, read: { la: [-28, 86], ra: [28, 86], head: 9, lookY: .8 },
  },
  colin: { idle: {}, bored: { head: 5, lookY: -.6 }, stern: { tilt: 10, head: -4 }, wide: { eye: 'wide', head: -6 }, sly: { head: 9 }, away: { look: -1, head: -8 }, shut: { eye: 'shut' }, faint: { eye: 'shut', head: 100 } },
  errol: { idle: { la: [-20, 74], ra: [40, 84] }, write: { la: [-20, 74], ra: [52, 62], head: 10, lookY: .8 }, up: { la: [-20, 74], ra: [70, 80], head: -4, brow: 6 }, shrug: { la: [-40, -70], ra: [40, 90], brow: 9, head: 6 }, sad: { la: [-10, 30], ra: [30, 60], head: 13, tilt: -12, lookY: .6 } },
  snail: { idle: {}, down: { look: .2 }, shut: { shut: true } },
  villager: { idle: { la: [-10, -8], ra: [14, 14] }, cheer: { la: [-150, -20], ra: [150, 20], brow: 6, head: -5 }, wave: { la: [-10, -8], ra: [150, 24], brow: 7 }, hold: { la: [-10, -8], ra: [56, 74] }, sad: { la: [-4, 0], ra: [4, 0], head: 14, tilt: -16, eye: 'half' }, look: { la: [-14, -10], ra: [40, 118], eye: 'wide', brow: 5 }, scared: { la: [-140, -30], ra: [140, 30], eye: 'wide', brow: 8, tilt: -14 }, fold: { la: [-34, 100], ra: [34, 100], eye: 'half' }, pet: { la: [-20, -20], ra: [58, -4], head: 6, eye: 'shut' } },
};
// What someone does with their hands while they talk, a gesture a sentence, unless the shot says otherwise.
const TALK = { render: ['declare', 'hips', 'point', 'both'], tom: ['explain', 'count', 'point', 'explain', 'shrug'], colin: ['idle', 'sly', 'bored'], errol: ['idle', 'up', 'write'], snail: ['idle'], villager: ['idle'] };
const SIZE = { render: .98, tom: .86, colin: .98, errol: 1.5, snail: 1, villager: 1.05 };
const NUM = { head: 0, lean: 0, brow: 0, tilt: 0, lookY: 0, legs: 0 };
const blend = (a, b, k) => {
  const o = { ...b };
  for (const [key, z] of Object.entries(NUM)) o[key] = lerp(a[key] ?? z, b[key] ?? z, k);
  for (const key of ['la', 'ra']) if (a[key] && b[key]) o[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  if (typeof a.sword === 'number' && typeof b.sword === 'number') o.sword = lerp(a.sword, b.sword, k);
  return o;
};
const kindOf = who => who.startsWith('villager') ? 'villager' : who;
const beatAt = t => TL.beats.findLast(b => t >= b.start - .02 && t <= b.end + .05);

// Who's doing what right now. `ch`: { who, x, y, s, flip, pose, from, cues: [{at, pose, x, speed, flip, ...}] }.
function acting(ch, i, t) {
  const a = TL.actions[i], age = t - a.t, who = kindOf(ch.who), beat = beatAt(t), talking = beat?.who === ch.who, clock = Math.round(t * FPS), seed = hash(ch.who + (ch.kind ?? ''));
  const next = TL.actions[i + 1]?.t ?? TL.T;
  let x = ch.x ?? 500, walk = 0, facing = null, extra = {};
  if (ch.from) { // walks (or drops) in at the start of the shot
    const start = ch.from === 'left' ? -260 : ch.from === 'right' ? 2060 : x, need = Math.abs(x - start) / (430 * (ch.speed ?? 1)), k = age / need;
    if (k < 1) { walk = Math.sin(age * 11 * (ch.speed ?? 1)); facing = x > start ? 1 : -1; x = lerp(start, x, clamp(k)); }
  }
  // The poses this shot, in order: the cues, or a gesture for each sentence.
  const poses = [[-9, ch.pose ?? 'idle']];
  let y = ch.y ?? FLOOR, flip = ch.flip;
  for (const q of ch.cues ?? []) {
    if (q.x !== undefined && age >= q.at) {
      const gone = age - q.at, need = Math.abs(q.x - x) / (430 * (q.speed ?? 1));
      if (gone < need) { walk = Math.sin(gone * 11 * (q.speed ?? 1)); facing = q.x > x ? 1 : -1; x = lerp(x, q.x, gone / need); } else x = q.x;
    }
    if (q.y !== undefined && age >= q.at) y = lerp(y, q.y, clamp((age - q.at) / (q.dur ?? .35)) ** 2);
    if (q.flip !== undefined && age >= q.at) flip = q.flip;
    if (q.pose) poses.push([q.at, q.pose]);
    if (age >= q.at) { const { at: _, pose, x: __, y: ___, flip: ____, speed, dur, ...rest } = q; Object.assign(extra, rest); }
  }
  if (!ch.pose && !(ch.cues ?? []).some(q => q.pose)) for (const b of TL.beats) if (b.who === ch.who && b.end > a.t && b.start < next) {
    b.sentences.forEach((s, k) => { if (s.start >= a.t - .1) poses.push([s.start - a.t, TALK[who][(k + seed + Math.round(b.start)) % TALK[who].length]]); });
    poses.push([b.end - a.t + .1, 'idle']);
  }
  poses.sort((p1, p2) => p1[0] - p2[0]);
  const idx = Math.max(0, poses.findLastIndex(p1 => p1[0] <= age)), cur = POSES[who][poses[idx][1]] ?? {};
  let before = idx > 0 ? POSES[who][poses[idx - 1][1]] : cur, since = age - poses[idx][0];
  const o = { ...blend(before ?? cur, cur, backOut(since / .28)), ...ch.face, ...extra, clock, walk };
  // Mouth, blinks, and a head that never sits quite still.
  o.mouth = talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.max(0, Math.floor((t - beat.start) * 12)))] ?? 0 : 0;
  if (extra.mouthOpen) o.mouth = extra.mouthOpen;
  o.shut = (clock + seed) % (38 + seed % 19) < 2;
  o.sway = Math.sin((clock + seed) / 9) * (talking ? 1 : .55);
  const s = talking ? beat.sentences.findLastIndex(q => t >= q.start) : 0;
  o.head = (o.head ?? 0) + (talking ? (o.mouth - 1) * -2.4 + [-3, 2, -1, 3][(s + seed) % 4] : [0, 0, 1.5, 0, -1.5][Math.floor((clock + seed) / 22) % 5]);
  if (facing === null) { // look at whoever's talking
    flip = flip ?? (x > 960 && who !== 'errol');
    const other = beat && !talking ? (a.chars ?? []).find(q => q.who === beat.who) : null;
    if (o.look === undefined) o.look = other ? clamp(((other.x ?? 500) - x) / 260, -1, 1) * (flip ? -1 : 1) : a.kind === 'code' && !talking ? .9 * (flip ? -1 : 1) : [.4, .4, .75, .1][Math.floor((clock + seed) / 30) % 4];
  } else flip = facing < 0;
  const k = (ch.s ?? 1) * SIZE[who];
  return { x, y, flip, k, q: { ...o, kind: ch.kind, held: ch.held ? item(ch.held, 0, 20, .8) : undefined, ...(ch.props ?? {}) }, who };
}
// Cut paper: a fat cream copy of the shape behind it, and a flat shadow behind that. (An SVG filter does the same, five
// times slower.)
const flat = (svg, col) => svg.replace(/ stroke-dash(?:array|offset)="[^"]*"/g, '').replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${col}"`).replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + 11}"`).replace(/ opacity="[^"]*"/g, '');
const PAPER = inner => { const cream = flat(inner, '#fdf3da'); return `<g transform="translate(7 9)" opacity=".4">${cream.replaceAll('#fdf3da', '#2a1408')}</g>${cream}${inner}`; };
const puppet = (ch, i, t) => { const a = acting(ch, i, t); return PAPER(at(a.x, a.y, PUPPETS[a.who](a.q), ch.tip ?? 0, a.flip ? -a.k : a.k, a.k)); };

// ---------- pieces of the page ----------
const BUST = { render: [4, -480, .74], tom: [6, -500, .62], colin: [0, -384, .8], errol: [4, -262, .92], snail: [60, -130, .72], villager: [0, -300, .9] };
// A speaker who isn't in the picture talks from a gold roundel.
function roundel(who, x, y, r, t, i, flip = false) {
  const b = beatAt(t), k = backOut((t - b.start) / .2), w = kindOf(who), [bx, by, bs] = BUST[w], z = bs * r / 128;
  const a = acting({ who, x: 0, y: 0 }, i, t);
  return at(x, y, c(0, 0, r + 15, GOLD, 6) + c(0, 0, r, { errol: '#8d2417', colin: '#d9b04c', tom: '#5e4a86', render: '#2d53a4', snail: '#24468f' }[w] ?? '#7fb08a', 6) +
    `<clipPath id="rd${who}"><path d="M${-r} ${-r - 60} H${r} V0 A${r} ${r} 0 0 1 ${-r} 0 Z"/></clipPath><g clip-path="url(#rd${who})">` + PAPER(at(-bx * z * (flip ? -1 : 1), -by * z + 18, PUPPETS[w](a.q), 0, flip ? -z : z, z)) + '</g>' +
    Array.from({ length: 12 }, (_, j) => c(Math.cos(j * Math.PI / 6) * (r + 8), Math.sin(j * Math.PI / 6) * (r + 8), 5, RED, 2.5)).join(''), 0, Math.max(.01, k));
}
const frame = (x, y, w, h) => `<path d="M${x} ${y} h${w} v${h} h${-w} Z" fill="none" stroke="${INK}" stroke-width="24"/><path d="M${x} ${y} h${w} v${h} h${-w} Z" fill="none" stroke="${GOLD}" stroke-width="15"/><path d="M${x} ${y} h${w} v${h} h${-w} Z" fill="none" stroke="${PALEGOLD}" stroke-width="4"/>` +
  [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => at(a, b, p('M0 -24 L24 0 L0 24 L-24 0 Z', RED, 5) + c(0, 0, 8, GOLD, 3))).join('');

// Scene props: { p: 'sign', args: [...], x, y, s, rot, at, until, front, pop, boom, drop }.
const PROPS = { item: (k, s = 1) => item(k, 0, 0, s), coins, tag, sack, sign, hen, chest, ribbon, machine: (name, on) => machine(name, 0, on), words: (s, size, o) => words(0, 0, s, size, o), mono: (s, size, o) => mono(0, 0, s, size, o), stall: (col) => stall(0, 0, col), tree: () => tree(0, 0), manicule, flame: s => flame(0, s), ...(globalThis.EXTRA ?? {}) };
function props(list, age, front) {
  return (list ?? []).filter(q => !!q.front === front && age >= (q.at ?? -1) && age < (q.until ?? 1e9)).map(q => {
    const since = age - (q.at ?? -9);
    if (q.p === 'boom') return at(q.x, q.y, boom(since, q.s ?? 1));
    let { x, y, rot = 0 } = q, k = q.pop === false || q.at === undefined ? 1 : Math.max(.01, backOut(since / .22));
    if (q.to) { const j = clamp((since - (q.to.after ?? 0)) / q.to.dur); x = lerp(x, q.to.x ?? x, j); y = lerp(y, q.to.y ?? y, j) - (q.to.arc ?? 0) * Math.sin(j * Math.PI); rot = lerp(rot, q.to.rot ?? rot, j); }
    const live = typeof PROPS[q.p] === 'function' ? PROPS[q.p](...(q.args ?? [])) : '';
    return (q.plain ? z => z : PAPER)(at(x, y, live, rot, (q.flip ? -1 : 1) * (q.s ?? 1) * k, (q.s ?? 1) * k));
  }).join('');
}
function camera(a, i, t) {
  const age = t - a.t, wide = { x: 900, y: 430, z: 1 }, span = (TL.actions[i + 1]?.t ?? TL.T) - a.t;
  const spot = q => {
    if (!q.on) return { ...wide, ...q };
    const ch = a.chars.find(z => z.who === q.on), w = kindOf(q.on), k = (ch.s ?? 1) * SIZE[w], b = BUST[w], x = [...(ch.cues ?? [])].filter(z => z.x !== undefined && z.at <= q.at).at(-1)?.x ?? ch.x ?? 500;
    const y = (ch.cues ?? []).filter(z => z.y !== undefined).at(-1)?.y ?? ch.y ?? FLOOR; return { x: x + (q.dx ?? 0), y: y + b[1] * k + 60 * k + (q.dy ?? 0), z: q.z ?? 1.75 };
  };
  let cur = { ...wide };
  for (const q of a.cams ?? []) { if (age < q.at) break; const to = spot(q), j = q.at <= 0 ? 1 : q.slow ? clamp((age - q.at) / q.slow) : easeOut((age - q.at) / .3); cur = { x: lerp(cur.x, to.x, j), y: lerp(cur.y, to.y, j), z: lerp(cur.z, to.z, j) }; }
  const drift = clamp(age / Math.max(span, 1)), z = cur.z * (1 + .025 * drift);
  let x = clamp(cur.x, 900 / z, 1800 - 900 / z), y = clamp(cur.y, 430 / z, 860 - 430 / z);
  for (const q of a.shakes ?? []) { const s = age - q.at; if (s >= 0 && s < .55) { const k = (1 - s / .55) * 26; x += Math.sin(s * 71) * k / z; y += Math.cos(s * 83) * k / z; } }
  return { x, y, z };
}
const image = (key, x, y, w, h) => `<image href="${TL.art[key]}" x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
function scene(a, i, t, box = V, id = 'v') {
  const age = t - a.t, k = camera(a, i, t), night = a.dim ? `<rect x="-90" y="-60" width="1980" height="960" fill="#0d1740" opacity="${a.dim}"/>` : '';
  return `<clipPath id="${id}"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}"/></clipPath><g clip-path="url(#${id})"><g transform="translate(${box.x + box.w / 2} ${box.y + box.h / 2}) scale(${n(k.z)}) translate(${n(-k.x)} ${n(-k.y)})">` +
    image(a.back, -90, -60, 1980, 960) + night + props(a.props, age, false) + (a.chars ?? []).map(ch => puppet(ch, i, t)).join('') + props(a.props, age, true) + '</g></g>' + frame(box.x, box.y, box.w, box.h);
}

// ---------- code ----------
// What Brother Errol draws in the bottom of a leaf when there's room.
const DOODLES = {
  hen: k => hen({ shut: k % 40 < 3, head: [0, 0, 6, 0, -6][Math.floor(k / 14) % 5] }), snail: k => PUPPETS.snail({ clock: k, halo: true }), gerald: k => PUPPETS.villager({ kind: 3, shut: k % 44 < 2, ra: [14 + 130 * (Math.floor(k / 30) % 3 === 1), 14 + (k % 6 < 3 ? 20 : 0)], la: [-10, -8] }),
  castle: () => castle(20, 0, .7), sack: () => sack(['cheese', 'turnip']), coins: () => coins(7), five: () => coins(5), none: () => '',
};
const KEYWORDS = /^(for|in|if|else|elif|and|or|not|is|try|except|continue|break|def|return|yield|while|import|from|assert|lambda)$/;
function ink(text) { // tokens -> tspans, in a scribe's inks
  return text.split(/('[^']*'|"[^"]*"|#.*$|\b\w+\b)/g).filter(Boolean).map(w => {
    const col = /^#/.test(w) ? '#8a6a3c' : /^['"]/.test(w) ? '#1f6b52' : KEYWORDS.test(w) ? '#b02a16' : /^(True|False|None)$/.test(w) ? '#6b3f7c' : /^\d/.test(w) ? '#6b3f7c' : /^(print|range|int|list|next|len|sum|bytes|\w+Error)$/.test(w) ? '#22439a' : INK;
    return `<tspan fill="${col}">${esc(w)}</tspan>`;
  }).join('');
}
const outLines = (s) => [s.out, s.err].filter(Boolean).join('\n').split('\n');
function codeLeaf(a, i, t) {
  const age = t - a.t, S = TL.video.snippets[a.snippet], prev = TL.actions[i - 1], same = prev?.kind === 'code' && prev.snippet === a.snippet, sameLeaf = prev?.kind === 'code';
  const L = { x: 742, y: 104, w: 1086, h: 812 }, slide = sameLeaf ? 0 : 1250 * (1 - easeOut(age / .33));
  // How many lines are written: `type` is [{at, n}]; by default, all of them, straight away.
  const prevShown = same ? Math.max(0, ...(prev.type ?? [{ n: S.code.length }]).map(q => q.n)) : 0;
  const seenBefore = TL.actions.slice(0, i).some(q => q.kind === 'code' && q.snippet === a.snippet);
  const type = a.type ?? [{ at: seenBefore ? -9 : .3, n: S.code.length }];
  const long = Math.max(...S.code.map(s => s.length)), room = S.code.length > 7 ? 460 : 520, size = Math.min(S.code.length < 4 ? 58 : 48, Math.floor(930 / (long * .6)), Math.floor(room / S.code.length / 1.42)), lh = size * 1.42, x0 = L.x + 96, y0 = L.y + 128 + size;
  const ruled = Array.from({ length: Math.floor(560 / lh) }, (_, r) => `<path d="M${L.x + 70} ${n(y0 + r * lh + size * .28)} H${L.x + L.w - 70}" stroke="#c9826a" stroke-width="2" opacity=".5"/>`).join('');
  let shown = prevShown, tip = null, from = prevShown, lines = '';
  const vis = Array(S.code.length).fill(0); // characters of each line
  for (let r = 0; r < shown; r++) vis[r] = 999;
  for (const q of type) {
    if (age < q.at) break;
    const todo = S.code.slice(from, q.n).reduce((s, l) => s + l.length + 2, 0), cps = Math.max(46, todo / (q.dur ?? 2.1));
    let left = (age - q.at) * cps;
    for (let r = from; r < q.n; r++) { const len = S.code[r].length; if (left >= len) vis[r] = 999; else { vis[r] = Math.max(0, Math.floor(left)); if (left > 0) tip = [x0 + vis[r] * size * .6, y0 + r * lh]; } left -= len + 2; if (left <= 0 && vis[r] !== 999) break; }
    from = Math.max(from, q.n);
  }
  let focus = []; for (const q of a.focus ?? []) if (age >= q.at) focus = [q.lines].flat();
  S.code.forEach((text, r) => {
    const y = y0 + r * lh;
    if (focus.includes(r + 1) && vis[r]) lines += `<path d="M${x0 - 18} ${n(y - size * .98)} h${n(Math.max(8, text.length) * size * .6 + 36)} l8 ${n(lh * .47)} l-8 ${n(lh * .47)} h${n(-Math.max(8, text.length) * size * .6 - 36)} Z" fill="${GOLD}" opacity=".5"/>`;
    if (vis[r]) lines += `<text x="${x0}" y="${n(y)}" font-family="Mono" font-weight="800" font-size="${size}" xml:space="preserve">${ink(vis[r] === 999 ? text : text.slice(0, vis[r]))}</text>`;
  });
  if (focus.length && vis[focus[0] - 1]) lines += at(x0 - 62 + Math.sin(t * 6) * 5, y0 + (focus[0] - 1) * lh - size * .32, manicule(), 0, .85);
  const quill = tip ? PAPER(at(tip[0] + 12, tip[1] - 26, QUILL, Math.sin(t * 40) * 7, 1.2)) : '';
  const doodle = S.code.length < 5 ? PAPER(at(L.x + 175, L.y + L.h - 46, DOODLES[S.doodle ?? Object.keys(DOODLES)[hash(a.snippet) % 5]](Math.round(t * FPS)), 0, .62)) : '';
  const head = a.heading ? words(L.x + 72, L.y + 92, a.heading, a.heading.length > 26 ? 60 : 74, { fill: RED, anchor: 'start' }) : '';
  const leaf = p(`M${L.x} ${L.y} L${L.x + L.w} ${L.y - 6} L${L.x + L.w + 5} ${L.y + L.h} L${L.x - 6} ${L.y + L.h + 5} Z`, '#f7ebcb', 5);
  // Colin hangs down the side of the leaf and says what comes out, on a scroll.
  const faint = a.faint !== undefined && age >= a.faint, colinCh = { who: 'colin', x: 0, y: 0, ...(a.colin ?? {}), ...(faint ? { pose: 'faint' } : {}) }, q = acting(colinCh, i, t).q, sway = Math.sin(Math.round(t * FPS) / 13) * 10;
  const hy = 806 + (faint ? 60 * easeOut((age - a.faint) / .3) : 0), body = `M1990 150 Q1780 160 1868 360 Q1935 520 1822 ${600 + sway / 2} Q1742 690 ${1786 + sway / 3} ${hy - 6}`;
  let out = '', wide = false;
  const say = a.out !== undefined && age >= a.out ? (age - a.out) : -1;
  if (say >= 0) {
    const rows = outLines(S), osize = Math.min(50, Math.floor(760 / (Math.max(...rows.map(r => r.length), 6) * .6))), w = Math.max(250, Math.max(...rows.map(r => r.length)) * osize * .6 + 110), h = rows.length * osize * 1.3 + 50, k = easeOut(say / .28), x2 = 1630, y1 = 806 - h / 2;
    const ww = w * k; wide = x2 - w < L.x + 330;
    out = PAPER(p(`M${n(x2 - ww)} ${n(y1)} Q${n(x2 - ww / 2)} ${n(y1 - 16)} ${x2} ${n(y1)} L${x2 + 34} ${n(806)} L${x2} ${n(y1 + h)} Q${n(x2 - ww / 2)} ${n(y1 + h - 16)} ${n(x2 - ww)} ${n(y1 + h)} Z`, S.err ? '#f3cdbd' : '#fffaf0', 6) + at(x2 - ww, 806, p(`M-16 ${n(-h / 2 - 10)} q30 -8 34 8 L18 ${n(h / 2 + 8)} q-20 14 -34 0 Z`, S.err ? '#dfa08a' : '#e6d4a4', 5)) +
      (k > .95 ? rows.map((r, j) => mono(x2 - w + 50, y1 + 27 + osize * .86 + j * osize * 1.3, r, osize, { anchor: 'start', fill: S.err ? '#9c1f10' : INK })).join('') : ''));
  }
  return `<g transform="translate(${n(slide)} 0)">` + PAPER(leaf) + ruled + (wide ? '' : doodle) + head + lines + quill + out + PAPER(colinBody(body, 58, t * 0) + at(1766 + sway / 3, hy, colinHead(q), faint ? -(q.head ?? 0) : -(q.head ?? 0) * .5, -1.02, 1.02)) + '</g>';
}

// ---------- the page around it ----------
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
function margins(t) {
  const { video, chapters, T } = TL, ch = chapters[Math.max(0, chapters.findLastIndex(q => q.seconds <= t))], x0 = 130, x1 = 1772, prog = clamp(t / (T - 2.4)), sx = lerp(x0, x1 - 96, prog), clock = Math.round(t * FPS);
  const line1 = `<path d="M${x0 - 30} 1046 Q400 1040 760 1047 T1400 1045 T${x1 + 62} 1046" fill="none" stroke="${INK}" stroke-width="5"/>`;
  const marks = chapters.slice(1).map(q => { const x = lerp(x0, x1 - 96, q.seconds / (T - 2.4)) + 30, on = q.seconds <= t; return on ? flower(x, 1046, RED, 1.15) : line(`M${n(x)} 1046 Q${n(x + 3)} 1030 ${n(x)} 1018`, 5, DEEPGREEN) + c(n(x), 1014, 6, GREEN, 3); }).join('');
  const near = prog > .8, q = { ...(near ? POSES.render.fear : POSES.render.idle), look: -.9, clock, sway: Math.sin(clock / 9), shut: clock % 47 < 2, eye: near ? 'wide' : undefined };
  return words(72, 54, 'Sir Render and the Holy Snail', 42, { anchor: 'start', fill: RED }) + words(960, 54, `Chapter ${ROMAN[video.episode]}`, 42, { fill: INK }) + words(1848, 54, ch.title, 42, { anchor: 'end', fill: '#22439a' }) +
    line1 + marks + at(sx, 1048, PUPPETS.snail({ clock, look: 1 }), 0, .33) + at(x1 + 26, 1048, PUPPETS.render(q), 0, -.175, .175);
}

function draw(t) {
  const { actions, chapters, video, T } = TL;
  let i = actions.findLastIndex(q => q.t <= t + 1e-6); if (i < 0) i = 0;
  const a = actions[i], age = t - a.t, beat = beatAt(t);
  let body = '', inside = (a.chars ?? []).map(q => q.who);
  if (a.kind === 'scene') {
    body = scene(a, i, t);
    // On the right if somebody tall is standing on the left.
    const right = a.roundel === 'right' || (a.roundel !== 'left' && (a.chars ?? []).some(q => q.who !== 'snail' && (q.x < 430 || q.from === 'left')));
    if (beat && !inside.includes(beat.who) && !a.mute) body += roundel(beat.who, right ? 1690 : 232, 250, 138, t, i, right);
  } else if (a.kind === 'code') {
    const box = { x: 78, y: 104, w: 610, h: 812 };
    const cast = a.chars ?? [], many = cast.length > 1; // everyone squeezes into the narrow picture
    const small = { ...a, chars: cast.map((q, j) => ({ ...q, x: many ? [742, 1050, 900][j] : 900, s: (q.s ?? 1) * (many ? .8 : 1), flip: q.flip ?? (many && j === 1) })), cams: [{ at: 0, x: 900, y: 430, z: 1 }] };
    body = scene(small, i, t, box, 'cv') + codeLeaf(a, i, t);
    if (beat && beat.who !== 'colin' && !inside.includes(beat.who)) body += roundel(beat.who, 250, 270, 128, t, i);
  } else if (a.kind === 'viz') {
    const m = a.marks ?? {}, on = k => m[k] === undefined ? -1 : age - m[k], go = (k, d = .4) => easeOut(on(k) / d);
    body = (a.heading ? words(960, 178, a.heading, 104, { fill: RED }) : '') + `<g transform="translate(960 560) scale(1.12) translate(-960 -545)">` + VIZ[a.viz]({ age, t, on, go, clock: Math.round(t * FPS), ...(a.args ?? {}) }) + '</g>';
    if (beat) body += roundel(beat.who, beat.who === 'colin' ? 1700 : 220, 800, 122, t, i, beat.who === 'colin');
  } else if (a.kind === 'outro') {
    body = scene(a, i, t) + PAPER(at(960, 232, ribbon(a.title ?? 'Here endeth the chapter', 92), 0, Math.max(.01, backOut(age / .3)))) +
      PAPER(at(960, 432, p('M-520 -84 L520 -90 L528 92 L-526 86 Z', '#f7ebcb', 6) + mono(0, -8, 'dunderquest.com/learn/python', 50, { fill: '#22439a' }) + words(0, 58, 'every lesson, free  ·  like & subscribe', 50), 0, Math.max(.01, backOut((age - .25) / .3))));
    if (beat && !inside.includes(beat.who)) body += roundel(beat.who, 960, 700, 118, t, i);
  }
  // The title, over whatever's on: punches in, then clears off.
  if (a.slam && age >= (a.slam.at ?? 0) && age < (a.slam.at ?? 0) + (a.slam.dur ?? 2.6)) {
    const s = age - (a.slam.at ?? 0), k = backOut(s / .28), off = clamp((s - (a.slam.dur ?? 2.6) + .2) / .2);
    body += `<rect x="60" y="80" width="1800" height="860" fill="#1c0d06" opacity="${n(.5 * clamp(s / .1) * (1 - off))}"/>` + PAPER(at(960, 500, p('M-760 -250 L760 -262 L770 250 L-768 262 Z', '#f7ebcb', 8) + `<path d="M-732 -224 L734 -234 L742 224 L-740 234 Z" fill="none" stroke="${RED}" stroke-width="6"/>` + words(0, -112, a.slam.top ?? `Chapter ${ROMAN[video.episode]}`, 84, { fill: '#22439a' }) + words(0, 44, a.slam.title, a.slam.size ?? 168, { fill: RED }) + words(0, 160, a.slam.sub ?? '', 74, { fill: INK }), -2, Math.max(.01, k * (1 - off))));
  }
  return DEFS + `<image href="${TL.art.page}" width="1920" height="1080"/>` + body + margins(t);
}

async function load(art) {
  await Promise.all(Object.values(art).map(async src => { const im = new Image(); im.src = src; await im.decode(); }));
  await Promise.all(['40px Pirata', '40px Fell', 'italic 40px Fell', '800 40px Mono', '700 40px Mono'].map(f => document.fonts.load(f)));
}
window.setup = async tl => { TL = tl; await load(tl.art); svg = document.getElementById('stage'); window.render(0); };
let last = -1;
window.render = t => { const clock = Math.floor(t * FPS + 1e-4); if (clock !== last) { svg.innerHTML = draw(clock / FPS); last = clock; } };
// The thumbnail: a picture from the episode, `video.thumb` = { back, lines, chars, props, x, size }.
window.setupThumb = async ({ video, art }) => {
  await load(art); svg = document.getElementById('stage');
  const th = video.thumb; TL = { video, art, beats: [], actions: [{ t: 0, kind: 'scene', ...th }], T: 9, chapters: [] };
  const a = TL.actions[0];
  svg.innerHTML = DEFS + `<g transform="scale(1.0667 1.1163)">` + image(a.back, -90, -40, 1980, 1008) + '</g>' + at(0, 200, props(a.props, 5, false) + a.chars.map(ch => puppet(ch, 0, 5)).join('') + props(a.props, 5, true)) +
    PAPER(th.lines.map(([s, x, y, size, fill = '#fffaf0']) => words(x, y, s, size, { fill, anchor: 'start', halo: INK, haloWidth: size * .17 })).join('')) +
    at(1500, 78, p('M-370 -52 L370 -56 L374 52 L-372 56 Z', RED, 6) + words(0, 22, `Python, chapter ${ROMAN[video.episode]}`, 66, { fill: '#fff6e0' })) + frame(20, 20, 1880, 1040);
};
