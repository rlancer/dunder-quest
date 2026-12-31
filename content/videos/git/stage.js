// The stage of The Golden Ruins: a paper theatre in a palace. Every frame is one SVG worked out from the time alone,
// stepped at 12 pictures a second like cut-out animation, so any frame renders the same on any worker. (The machinery is
// Sir Render's: content/videos/python/stage.js.) Shots: `scene`, `term` (a terminal let down on ropes), `board` (the
// tiers) and `outro`. The progress bar is Dot, who walks along the front of the stage picking things up.
const FPS = 12, W = 1920, H = 1080, FLOOR = 892, LIP = 962;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - (1 - clamp(x)) ** 3;
const backOut = x => { x = clamp(x); return 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = s => [...s].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) % 997, 7);
let TL, svg;

// ---------- poses ----------
const POSES = {
  vizier: {
    idle: { la: [-24, 60], ra: [24, 40] }, host: { la: [-58, -40], ra: [58, 50], brow: 6 }, declare: { la: [-24, 50], ra: [128, 24], head: -6, brow: 8 }, both: { la: [-120, -30], ra: [120, 30], brow: 12, head: -5 }, point: { la: [-26, 60], ra: [84, 4], lean: 3 },
    scheme: { la: [-26, 108], ra: [26, -108], cross: true, head: 7, eye: 'half', tilt: 8, lookY: .3 }, laugh: { la: [-34, 92], ra: [34, -92], cross: true, head: -13, eye: 'shut', smile: 1.2, lean: -5 }, gasp: { la: [-24, 60], ra: [104, 100], eye: 'wide', brow: 16, tilt: -20, lean: -4 }, horror: { la: [-118, -96], ra: [118, 96], eye: 'wide', brow: 18, tilt: -26, head: -3 },
    fear: { la: [-138, -36], ra: [138, 36], eye: 'wide', brow: 17, tilt: -24, lean: -7 }, sad: { la: [-8, -4], ra: [8, 4], head: 14, eye: 'half', tilt: -34, lookY: .7, wonky: 5 }, cry: { la: [-10, -6], ra: [104, 112], head: 12, eye: 'tear', tilt: -34, brow: 6, wonky: 9 }, envelope: { la: [-20, 40], ra: [42, 96], head: 4, lookY: .4 }, peek: { la: [-20, 40], ra: [42, 96], head: 12, eye: 'wide', lookY: .8, brow: 8 },
    pray: { la: [-28, 128], ra: [28, -128], cross: true, eye: 'shut', head: -8, brow: 8, tilt: -20 }, cradle: { la: [-34, 88], ra: [40, 104], eye: 'tear', head: 9, tilt: -24, brow: 6 }, bow: { la: [-60, 20], ra: [60, 20], lean: 20, head: 14 }, awe: { la: [-28, 128], ra: [28, -128], cross: true, eye: 'star', brow: 14, tilt: -14 }, look: { la: [-14, 20], ra: [20, 30], eye: 'wide', brow: 9 },
  },
  princess: {
    idle: { la: [-16, -10], ra: [18, 26] }, explain: { la: [-16, 40], ra: [64, 52], brow: 5 }, count: { la: [-16, 40], ra: [44, 104], brow: 3, head: 4 }, point: { la: [-16, 30], ra: [92, 4], lean: 2 }, fold: { la: [-30, 104], ra: [30, -106], cross: true, eye: 'half', head: 3 }, flat: { la: [-16, -10], ra: [16, 10], eye: 'half', smile: -.2 }, shrug: { la: [-34, -88], ra: [34, 88], brow: 10, head: 6 },
    gasp: { la: [-122, -92], ra: [122, 92], eye: 'wide', brow: 14, tilt: -14 }, angry: { la: [-44, 76], ra: [96, 40], tilt: 24, brow: -3, lean: 4 }, book: { la: [-22, 92], ra: [22, 92], head: 8, lookY: .8 }, smug: { la: [-30, 104], ra: [30, -106], cross: true, eye: 'half', head: -7, brow: 6, smile: .9 }, stop: { la: [-20, 30], ra: [84, 70], tilt: 12 }, down: { la: [-16, -10], ra: [60, 10], head: 14, lookY: .8, eye: 'half' }, grave: { la: [-20, 66], ra: [20, -66], cross: true, eye: 'half', smile: -.5, head: 6 },
  },
  prince: {
    idle: { la: [-14, -10], ra: [14, 20] }, proud: { la: [-42, 78], ra: [42, -78], head: -6, brow: 6, smile: 1 }, talk: { la: [-20, -20], ra: [60, 50], brow: 4 }, both: { la: [-70, -44], ra: [70, 44], brow: 9 }, fear: { la: [-138, -36], ra: [138, 36], eye: 'wide', brow: 17, tilt: -16, head: -5, lean: -7 }, gasp: { la: [-126, -84], ra: [126, 84], eye: 'wide', brow: 16, tilt: -14 }, sad: { la: [-8, -4], ra: [8, 4], head: 14, eye: 'half', brow: 3, tilt: -18, lookY: .7, smile: -.8 },
    cry: { la: [-10, -4], ra: [10, 4], head: 10, eye: 'tear', tilt: -22, brow: 5, smile: -1 }, point: { la: [-18, -20], ra: [86, 6], lean: 3, brow: 6 }, type: { la: [40, 60], ra: [54, 40], head: 6, lookY: .5 }, freeze: { la: [40, 60], ra: [54, 40], head: -3, eye: 'wide', brow: 18, tilt: -12, smile: -.4, look: 0 }, neck: { la: [-14, -10], ra: [50, 192], eye: 'wide', brow: 15, tilt: -14, lookY: .6 }, shifty: { la: [-14, 40], ra: [112, 104], eye: 'half', look: -1, brow: 7, tilt: -12, head: 5 }, kneel: { la: [-30, 60], ra: [30, 60], head: 16, eye: 'half', tilt: -18, lookY: .9, smile: -1 }, dive: { la: [-170, 0], ra: [170, 0] }, sniff: { la: [-20, 100], ra: [20, 100], head: 12, eye: 'half', smile: -.9, tilt: -8, lookY: .7 },
  },
  axeman: { idle: { la: [-18, 16], ra: [22, 30] }, bow: { la: [-18, 16], ra: [50, 100], lean: 9, head: 8 }, up: { la: [-128, -36], ra: [30, 60], brow: 4 }, chop: { la: [40, 46], ra: [40, 30], lean: 12 }, give: { la: [-18, 16], ra: [76, 26], lean: 3 }, coy: { la: [-18, 16], ra: [104, 108], head: 9 }, shudder: { la: [-18, 16], ra: [110, 100], eye: 'half', head: -6 } },
  hard: { idle: { la: [-30, 60], ra: [40, 50] }, up: { la: [-30, 60], ra: [140, 40], swing: -20, eye: 'wide' }, smash: { la: [-30, 60], ra: [70, 10], swing: 84, lean: 12, smile: -.6 }, sad: { la: [-20, 40], ra: [20, 20], head: 16, eye: 'half', lookY: .8, smile: -.9 } },
  cleaner: { idle: { la: [-24, 60], ra: [30, 40] }, glee: { la: [-120, -40], ra: [50, 60], brow: 8, head: -6 }, sweep: { la: [20, 60], ra: [40, 50], lean: 7, sweep: 16 }, look: { la: [-34, 100], ra: [30, 40], head: 9, lookY: .7 }, hug: { la: [40, 90], ra: [40, 90], head: 8, eye: 'half' } },
  dot: { idle: {}, wave: { la: [-130, -30], brow: 5 }, chuckle: { head: -5, hop: 7 }, stare: { eye: 'wide', look: 0, glint: .5 }, give: { la: [-60, -40] } },
  elephant: { idle: {}, trumpet: { trunk: 1, flap: 1, head: -4 }, shy: { trunk: .1, flap: .6, eye: 'half', tilt: -20 }, happy: { trunk: .5, eye: 'happy', flap: .3 } },
};
// What someone does with their hands while they talk, a gesture a sentence, unless the shot says otherwise.
const TALK = { vizier: ['host', 'declare', 'point', 'scheme'], princess: ['explain', 'count', 'explain', 'point'], prince: ['talk', 'both', 'point'], axeman: ['idle', 'give', 'coy'], hard: ['idle'], cleaner: ['idle', 'glee', 'look'], dot: ['idle', 'chuckle', 'wave'], elephant: ['idle'] };
const SIZE = { vizier: .84, princess: .92, prince: .98, axeman: .94, hard: 1.02, cleaner: .98, dot: 1.04, elephant: 1.12 };
const NUM = { head: 0, lean: 0, brow: 0, tilt: 0, lookY: 0, swing: 0, sweep: 0, trunk: 0, flap: 0, wonky: 0 };
const blend = (a, b, k) => {
  const o = { ...b };
  for (const [key, z] of Object.entries(NUM)) if (a[key] !== undefined || b[key] !== undefined) o[key] = lerp(a[key] ?? z, b[key] ?? z, k);
  for (const key of ['la', 'ra']) if (a[key] && b[key]) o[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  return o;
};
const beatAt = t => TL.beats.findLast(b => t >= b.start - .02 && t <= b.end + .05);
const strolled = t => clamp(t / (TL.T - 2.4)); // how far along Dot is, and how full her bag is

// Who's doing what right now. `ch`: { who, x, y, s, flip, pose, from, cues: [{at, pose, x, speed, flip, ...}] }.
function acting(ch, i, t) {
  const a = TL.actions[i], age = t - a.t, who = ch.who, beat = beatAt(t), talking = beat?.who === who && !ch.mute, clock = Math.round(t * FPS), seed = hash(who);
  const next = TL.actions[i + 1]?.t ?? TL.T, stride = who === 'elephant' || who === 'hard' ? 6 : 11;
  let x = ch.x ?? 500, walk = 0, facing = null, extra = {}, y = ch.y ?? FLOOR, flip = ch.flip;
  if (ch.from) { // walks in at the start of the shot
    const start = ch.from === 'left' ? -360 : 2280, need = Math.abs(x - start) / (470 * (ch.speed ?? 1)), k = age / need;
    if (k < 1) { walk = Math.sin(age * stride * (ch.speed ?? 1)); facing = x > start ? 1 : -1; x = lerp(start, x, clamp(k)); }
  }
  const poses = [[-9, ch.pose ?? 'idle']];
  for (const q of ch.cues ?? []) {
    if (q.x !== undefined && age >= q.at) {
      const gone = age - q.at, need = Math.abs(q.x - x) / (470 * (q.speed ?? 1));
      if (gone < need) { walk = Math.sin(gone * stride * (q.speed ?? 1)); facing = q.x > x ? 1 : -1; x = lerp(x, q.x, gone / need); } else x = q.x;
      if (q.back) facing = null;
    }
    if (q.y !== undefined && age >= q.at) y = lerp(y, q.y, clamp((age - q.at) / (q.dur ?? .35)) ** 2);
    if (q.flip !== undefined && age >= q.at) flip = q.flip;
    if (q.pose) poses.push([q.at, q.pose]);
    if (age >= q.at) { const { at: _, pose, x: __, y: ___, flip: ____, speed, dur, back, ...rest } = q; Object.assign(extra, rest); }
  }
  if (!ch.pose && !(ch.cues ?? []).some(q => q.pose)) for (const b of TL.beats) if (b.who === who && b.end > a.t && b.start < next) {
    b.sentences.forEach((s, k) => { if (s.start >= a.t - .1) poses.push([s.start - a.t, TALK[who][(k + seed + Math.round(b.start)) % TALK[who].length]]); });
    poses.push([b.end - a.t + .1, 'idle']);
  }
  poses.sort((p1, p2) => p1[0] - p2[0]);
  const idx = Math.max(0, poses.findLastIndex(p1 => p1[0] <= age)), cur = POSES[who][poses[idx][1]] ?? {}, before = idx > 0 ? POSES[who][poses[idx - 1][1]] : cur;
  const o = { ...blend(before ?? cur, cur, backOut((age - poses[idx][0]) / .28)), ...ch.face, ...extra, clock, walk };
  // Mouth, blinks, and a head that never sits quite still.
  o.mouth = talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.max(0, Math.floor((t - beat.start) * 12)))] ?? 0 : 0;
  if (o.mouthOpen !== undefined) o.mouth = o.mouthOpen;
  o.shut = !ch.stare && (clock + seed) % (38 + seed % 19) < 2;
  o.sway = ch.still ? 0 : Math.sin((clock + seed) / 9) * (talking ? 1 : .55);
  const s = talking ? beat.sentences.findLastIndex(q => t >= q.start) : 0;
  if (!ch.still) o.head = (o.head ?? 0) + (talking ? (o.mouth - 1) * -2.4 + [-3, 2, -1, 3][(s + seed) % 4] : [0, 0, 1.5, 0, -1.5][Math.floor((clock + seed) / 22) % 5]);
  if (o.sweep) { o.sweep = Math.sin(clock * .9) * 22; o.lean = (o.lean ?? 0) + Math.sin(clock * .9) * 3; }
  if (facing === null) { // look at whoever's talking
    flip = flip ?? x > 960;
    const other = beat && !talking ? (a.chars ?? []).find(q => q.who === beat.who) : null;
    if (o.look === undefined) o.look = other ? clamp(((other.x ?? 500) - x) / 260, -1, 1) * (flip ? -1 : 1) : a.kind !== 'scene' && !talking ? .9 * (flip ? -1 : 1) : [.4, .4, .75, .1][Math.floor((clock + seed) / 30) % 4];
  } else flip = facing < 0;
  if (who === 'dot' && o.full === undefined) o.full = strolled(t);
  if (who === 'prince' && (ch.keyless || o.keyless)) o.key = false;
  const k = (ch.s ?? 1) * SIZE[who];
  return { x, y: y - Math.abs(walk) * (who === 'elephant' ? 5 : 9) - (o.hop ? Math.abs(Math.sin(clock * .8)) * o.hop : 0), flip, k, q: { ...o, ...(o.stuff === 'plume' ? { stuff: PLUME } : {}), mirrored: flip, held: (o.held ?? ch.held) ? PROPS[(o.held ?? ch.held)[0]](...(o.held ?? ch.held).slice(1)) : undefined }, who };
}
// Cut paper: a pale fat copy of the shape behind it for the cut edge, and a flat shadow behind that.
const flat = (svg, col, w = 9) => svg.replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${col}"`).replace(/stroke-width="([\d.]+)"/g, (_, q) => `stroke-width="${+q + w}"`).replace(/ opacity="[^"]*"/g, '');
const PAPER = inner => { const pale = flat(inner, '#ffe9bd'); return `<g transform="translate(10 11)" opacity=".42">${pale.replaceAll('#ffe9bd', '#0b0620')}</g>${pale}${inner}`; };
const puppet = (ch, i, t) => {
  const age = t - TL.actions[i].t; if (age < (ch.at ?? -1) || age >= (ch.until ?? 1e9)) return '';
  const a = acting(ch, i, t); return PAPER(at(a.x, a.y, PUPPETS[a.who](a.q), a.q.tip ?? ch.tip ?? 0, a.flip ? -a.k : a.k, a.k));
};

// ---------- props ----------
// { p: 'palace', args: [...], x, y, s, rot, at, until, front, pop, to: { x, y, rot, s, dur, after, arc } }.
const PROPS = { palace, plinth, bridge, branch, block, receipt, coat, bin, diary, trophy, envelope, file, list, lamp, teapot, cat, sock, coin, crate, key, sandwich, shelf, sign, desk, beam, bubble, dust, badge, spiral, ticket: id => p('M-110 -40 H110 V40 H-110 Z', CREAM) + mono(0, 16, id, 40, { fill: RED }), words: (s, size, o) => words(0, 0, s, size, o), mono: (s, size, o) => mono(0, 0, s, size, o), confetti: () => '', keys: () => '', flies: () => '' };
function props(list, age, front, t) {
  return (list ?? []).filter(q => !!q.front === front && age >= (q.at ?? -1) && age < (q.until ?? 1e9)).map(q => {
    const since = age - (q.at ?? -9);
    if (q.p === 'confetti' || q.p === 'keys') return rain(q.p === 'keys' ? 'key' : 'paper', since + (q.at === undefined ? 0 : 0), ...(q.args ?? []));
    let { x, y, rot = 0, s = 1 } = q, k = q.pop === false || q.at === undefined ? 1 : Math.max(.01, backOut(since / .22));
    if (q.p === 'dust') k = Math.max(.01, backOut(since / .16)) * (1 - clamp((since - .75) / .25));
    if (q.to) { const j = clamp((since - (q.to.after ?? 0)) / q.to.dur); x = lerp(x, q.to.x ?? x, j); y = lerp(y, q.to.y ?? y, j) - (q.to.arc ?? 0) * Math.sin(j * Math.PI); rot = lerp(rot, q.to.rot ?? rot, j); s = lerp(s, q.to.s ?? s, j); }
    const clock = Math.round(t * FPS), live = q.p === 'flies' ? flies(clock) : q.p === 'desk' ? desk(clock) : PROPS[q.p](...(q.args ?? []));
    const wob = q.wobble ? Math.sin(clock * 1.7) * q.wobble : 0;
    return (q.p === 'beam' ? z => z : PAPER)(at(x, y, live, rot + wob, (q.flip ? -1 : 1) * s * k, s * k));
  }).join('');
}
const BUST = { vizier: [2, -480, .56], princess: [2, -440, .74], prince: [2, -400, .72], axeman: [2, -470, .66], hard: [2, -450, .66], cleaner: [2, -385, .72], dot: [4, -275, .86], elephant: [200, -330, .6] };
function camera(a, i, t) {
  const age = t - a.t, wide = { x: 960, y: 540, z: 1 }, span = (TL.actions[i + 1]?.t ?? TL.T) - a.t;
  const spot = q => {
    if (!q.on) return { ...wide, ...q };
    const ch = a.chars.find(z => z.who === q.on), k = (ch.s ?? 1) * SIZE[q.on], b = BUST[q.on], x = [...(ch.cues ?? [])].filter(z => z.x !== undefined && z.at <= q.at).at(-1)?.x ?? ch.x ?? 500;
    return { x: x + (q.dx ?? 0), y: (ch.y ?? FLOOR) + b[1] * k + 70 * k + (q.dy ?? 0), z: q.z ?? 1.75 };
  };
  let cur = { ...wide };
  for (const q of a.cams ?? []) { if (age < q.at) break; const to = spot(q), j = q.at <= 0 && !q.slow ? 1 : q.slow ? clamp((age - q.at) / q.slow) : easeOut((age - q.at) / .3); cur = { x: lerp(cur.x, to.x, j), y: lerp(cur.y, to.y, j), z: lerp(cur.z, to.z, j) }; }
  const z = cur.z * (1 + .025 * clamp(age / Math.max(span, 1)));
  let x = clamp(cur.x, 960 / z, W - 960 / z), y = clamp(cur.y, 540 / z, H - 540 / z);
  for (const q of a.shakes ?? []) { const s = age - q.at; if (s >= 0 && s < .55) { const k = (1 - s / .55) * 26 * (q.k ?? 1); x += Math.sin(s * 71) * k / z; y += Math.cos(s * 83) * k / z; } }
  return { x, y, z };
}
const image = key => `<image href="${TL.art[key]}" x="-30" y="-30" width="1980" height="1140" preserveAspectRatio="none"/>`;
function scene(a, i, t) {
  const age = t - a.t, k = camera(a, i, t), dim = a.dim ? `<rect x="-30" y="-30" width="1980" height="1140" fill="#070418" opacity="${a.dim}"/>` : '';
  return `<g transform="translate(960 540) scale(${n(k.z)}) translate(${n(-k.x)} ${n(-k.y)})">` + image(a.back ?? 'stage') + dim + props(a.props, age, false, t) + (a.chars ?? []).map(ch => puppet(ch, i, t)).join('') + props(a.props, age, true, t) + '</g>';
}

// ---------- the terminal, let down on ropes ----------
const PLAIN = '#e8e6ff', PROMPT = '#8fe3b0', CMD = '#ffffff', DIM = '#a9a8d8', BAD = '#ff9c94', WIN = '#ffd977';
const outColor = s => /rejected|^error|forced update/.test(s) ? BAD : /^hint|^To /.test(s) ? DIM : /^Removing|^Dropped|^Deleted/.test(s) ? BAD : PLAIN;
const wrap = (s, w) => { const o = []; while (s.length > w) { let k = s.lastIndexOf(' ', w); if (k < w * .5) k = w; o.push(s.slice(0, k)); s = '  ' + s.slice(k).trimStart(); } o.push(s); return o; };
// As big as fits: the longest line may wrap once, if that's what it takes to be read on a phone.
function fitTerm(a, steps, w, h) {
  for (let size = 62; size > 32; size--) {
    const cols = Math.floor(w / (size * .6)), rows = a.steps.reduce((r, q) => { const s = steps[q.i], out = q.lines ? q.lines.map(j => s.out[j]) : s.out.length ? s.out : q.none ? [q.none] : []; return r + wrap(s.cmd, cols - 2).length + out.reduce((z, l) => z + wrap(l, cols).length, 0) + .38; }, 0);
    const longest = Math.max(...a.steps.flatMap(q => [steps[q.i].cmd.length + 2, ...(q.lines ? q.lines.map(j => steps[q.i].out[j]) : steps[q.i].out).map(l => l.length)]));
    if (rows * size * 1.42 <= h && (longest <= cols || size <= 40)) return size;
  }
  return 32;
}
function term(a, i, t) {
  const age = t - a.t, prev = TL.actions[i - 1], again = prev?.kind === 'term' && prev.run === a.run && !a.clear, X = 640, Y = 108, TW = 1180, TH = 690;
  const drop = prev?.kind === 'term' ? 0 : -860 * (1 - backOut(age / .4)), steps = TL.video.runs[a.run];
  const size = fitTerm(a, steps, TW - 90, TH - 190), cw = size * .6, lh = size * 1.42, cols = Math.floor((TW - 90) / cw);
  let y = Y + 128 + (a.heading ? 26 : 0), o = '', cursor = null;
  for (const q of a.steps) {
    if (age < q.at && q.at > -5) break;
    const s = steps[q.i], typed = q.at <= -5 ? 999 : Math.floor((age - q.at) * Math.max(34, s.cmd.length / .9)), rows = wrap(s.cmd, cols - 2), doneAt = q.at <= -5 ? -9 : q.at + s.cmd.length / Math.max(34, s.cmd.length / .9);
    let left = typed;
    rows.forEach((row, r) => {
      const text = row.slice(0, Math.max(0, left)); left -= row.length;
      o += `<text x="${X + 45}" y="${n(y)}" font-family="Mono" font-weight="800" font-size="${size}" xml:space="preserve"><tspan fill="${PROMPT}">${r ? ' ' : '$'} </tspan><tspan fill="${CMD}">${esc(text)}</tspan></text>`;
      if (left < 0 && left + row.length >= 0) cursor = [X + 45 + (2 + text.length) * cw, y];
      y += lh;
    });
    const outAt = q.out ?? doneAt + .12;
    if (age >= outAt || q.at <= -5) {
      const lines = q.lines ? s.out.filter((_, j) => q.lines.includes(j)) : s.out;
      if (!lines.length && q.none) { o += mono(X + 45, y, q.none, size * .86, { anchor: 'start', fill: DIM }); y += lh; }
      for (const text of lines) for (const row of wrap((a.mark ?? []).reduce((l, z) => l.replaceAll(z.text, z.text.replaceAll(' ', '\u00a0')), text), cols).map(l => l.replaceAll('\u00a0', ' '))) {
        const m = (a.mark ?? []).filter(z => age >= z.at && row.includes(z.text)).at(-1);
        if (m) { const c0 = row.indexOf(m.text); o += `<rect x="${n(X + 45 + c0 * cw - 7)}" y="${n(y - size * .92)}" width="${n(m.text.length * cw + 14)}" height="${n(size * 1.28)}" rx="6" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>`; o += `<text x="${X + 45}" y="${n(y)}" font-family="Mono" font-weight="700" font-size="${size}" xml:space="preserve"><tspan fill="${outColor(row)}">${esc(row.slice(0, c0))}</tspan><tspan fill="${INK}">${esc(m.text)}</tspan><tspan fill="${outColor(row)}">${esc(row.slice(c0 + m.text.length))}</tspan></text>`; }
        else o += `<text x="${X + 45}" y="${n(y)}" font-family="Mono" font-weight="700" font-size="${size}" fill="${outColor(row)}" xml:space="preserve">${esc(row)}</text>`;
        y += lh;
      }
    }
    y += lh * .38;
  }
  if (cursor && Math.round(t * FPS) % 8 < 5) o += `<rect x="${n(cursor[0])}" y="${n(cursor[1] - size * .8)}" width="${n(cw)}" height="${size}" fill="${PROMPT}"/>`;
  const sway = Math.sin(t * 1.3) * .35;
  const frame = line(`M${X + 130} -40 V${Y} M${X + TW - 130} -40 V${Y}`, 12) + line(`M${X + 130} -40 V${Y} M${X + TW - 130} -40 V${Y}`, 5, '#caa46a') + p(`M${X} ${Y} h${TW} v${TH} h${-TW} Z`, GOLD, 7) + p(`M${X + 18} ${Y + 18} h${TW - 36} v${TH - 36} h${-(TW - 36)} Z`, '#0e1130', 5) + p(`M${X + 330} ${Y - 26} h${TW - 660} v76 h${-(TW - 660)} Z`, RED) + words(X + TW / 2, Y + 30, a.heading ?? 'Exhibit', 46, { fill: CREAM });
  return `<g transform="translate(0 ${n(drop)}) rotate(${n(sway)} ${X + TW / 2} -200)">` + PAPER(frame) + (again ? '' : '') + o + '</g>';
}

// ---------- the tiers ----------
const ROWS = ['S', 'A', 'B', 'C', 'D', 'F'];
// a.has: [{cmd, tier}] already up; a.put: { cmd, tier, at, wrong?, moved? }: goes up (first in the wrong tier, if it says so).
function board(a, i, t) {
  const age = t - a.t, X = 640, Y = 74, TW = 1180, RH = 124, prev = TL.actions[i - 1]?.kind === 'board', drop = prev ? 0 : -980 * (1 - backOut(age / .4));
  let o = p(`M${X} ${Y} h${TW} v${RH * 6 + 30} h${-TW} Z`, GOLD, 7);
  ROWS.forEach((r, j) => { const y = Y + 15 + j * RH; o += p(`M${X + 15} ${y} h136 v${RH} h-136 Z`, TIERS[r][0], 5) + p(`M${X + 151} ${y} h${TW - 166} v${RH} h${-(TW - 166)} Z`, j % 2 ? '#232a66' : '#1c2254', 5) + words(X + 83, y + 78, r, 82, { fill: '#fffdf4', halo: INK, haloWidth: 10 }) + words(X + 83, y + 110, TIERS[r][1], Math.min(28, 210 / TIERS[r][1].length), { fill: INK }); });
  const spot = (tier, k) => [X + 390 + k * 440, Y + 15 + ROWS.indexOf(tier) * RH + RH / 2], count = {};
  const plaque = (cmd, tier) => p('M-212 -46 H212 V46 H-212 Z', TIERS[tier]?.[0] ? CREAM : CREAM, 6) + mono(0, 13, cmd, Math.min(40, 640 / cmd.length)) + c(-194, -28, 5, GOLD, 3) + c(194, -28, 5, GOLD, 3);
  let ups = '';
  for (const q of a.has ?? []) { const [x, y] = spot(q.tier, count[q.tier] = (count[q.tier] ?? -1) + 1); ups += PAPER(at(x, y, plaque(q.cmd, q.tier), hash(q.cmd) % 5 - 2)); }
  for (const q of [a.put].flat().filter(Boolean)) if (age >= q.at) {
    const k = (count[q.tier] ?? -1) + 1, to = spot(q.tier, k), since = age - q.at; count[q.tier] = k;
    let [x, y] = to, s = lerp(2.6, 1, easeOut(since / .2)), rot = hash(q.cmd) % 5 - 2;
    if (q.wrong) { const w = spot(q.wrong, 0), j = age >= q.moved.at ? clamp((age - q.moved.at) / .5) : 0; x = lerp(w[0], x, j); y = lerp(w[1], y, j * j); rot += Math.sin(j * Math.PI) * 22; if (age < q.moved.at) rot += Math.sin(age * 9) * 1.5; }
    ups += PAPER(at(x, y, plaque(q.cmd, q.tier), rot, s));
  }
  return `<g transform="translate(0 ${n(drop)})">` + line(`M${X + 130} -940 V${Y} M${X + TW - 130} -940 V${Y}`, 10) + PAPER(o) + ups + '</g>';
}

// ---------- the front of the house ----------
const LITTER = [[.045, 'coin', .9], [.1, 'sock', .55], [.17, 'coin', .9], [.23, 'teapot', .42], [.31, 'sandwich', .55], [.38, 'lamp', .42], [.45, 'cat', .5], [.53, 'coin', .9], [.6, 'crate', .3], [.665, 'key', .42]];
function house(t, a) {
  const clock = Math.round(t * FPS), prog = strolled(t), x0 = 110, x1 = 1810, x = lerp(x0, x1, prog), up = TL.dotUp ?? 1e9, gone = t >= up && t < (TL.dotDown ?? 1e9);
  const drape = (side) => { const s = side ? -1 : 1, X = side ? W : 0, sw = Math.sin(clock / 14 + side) * 5; return `<g transform="translate(${X} 0) scale(${s} 1)">` + p(`M-20 -20 H96 Q${n(74 + sw)} 330 58 560 Q${n(84 + sw)} 700 78 ${LIP + 6} H-20 Z`, '#a3203c', 7) + line(`M24 -10 Q${n(20 + sw)} 400 20 ${LIP} M60 -10 Q${n(48 + sw)} 400 30 560 Q${n(56 + sw)} 760 50 ${LIP}`, 5, '#6d1230') + p('M-20 540 Q30 580 70 548 L66 588 Q30 614 -20 580 Z', GOLD, 5) + '</g>'; };
  const scallop = Array.from({ length: 13 }, (_, i) => p(`M${i * 160 - 80} -20 H${i * 160 + 80} V26 Q${i * 160} ${74 + Math.sin(clock / 12 + i) * 3} ${i * 160 - 80} 26 Z`, i % 2 ? '#a3203c' : '#b82a46', 6) + line(`M${i * 160 - 78} 24 Q${i * 160} ${66 + Math.sin(clock / 12 + i) * 3} ${i * 160 + 78} 24`, 6, GOLD)).join('');
  const apron = `<path d="M0 ${LIP} H${W} V${H} H0 Z" fill="#1a1036"/>` + p(`M-10 ${LIP} H${W + 10} V${LIP + 16} H-10 Z`, GOLD, 5) + `<path d="M0 1058 H${W} V${H} H0 Z" fill="#0f0923"/>`;
  const heads = Array.from({ length: 25 }, (_, i) => { const happy = a.clap ? Math.abs(Math.sin(clock * .7 + i * 1.7)) * 12 : Math.sin(clock / 12 + i * 2.1) * 1.5; return at(i * 80 + (i * 37) % 30 - 10, 1086 - happy, `<path d="M-42 40 Q-40 0 -14 -6 A24 26 0 1 1 14 -6 Q40 0 42 40 Z" fill="#0f0923"/>` + (i % 6 === 2 ? `<path d="M-20 -40 L0 -74 L20 -40 Z" fill="#0f0923"/>` : i % 7 === 4 ? `<circle cx="0" cy="-60" r="15" fill="#0f0923"/>` : '') + (a.clap ? `<path d="M-34 0 L-24 -56 M34 0 L24 -56" stroke="#0f0923" stroke-width="11"/>` : '')); }).join('');
  const bits = LITTER.filter(([at0]) => prog < at0).map(([at0, what, s]) => at(lerp(x0, x1, at0) + 34, what === 'key' ? 1040 : 1056, PROPS[what]('node_modules'), 0, s)).join('');
  const picked = LITTER.findLast(([at0]) => prog >= at0), since = picked ? (prog - picked[0]) * (TL.T - 2.4) : 9, bend = since < .7 ? Math.sin(clamp(since / .7) * Math.PI) : 0;
  const walk = Math.sin(t * 7), dot = gone ? '' : at(x, 1058 - Math.abs(walk) * 3, PUPPETS.dot({ walk, full: prog, sway: walk * .6, lean: bend * 20, shut: clock % 40 < 2, stuff: t > up ? PLUME : '' }), 0, .33);
  const track = marks(t, x0, x1);
  return apron + track + `<g>${bits}</g>` + (gone && x < x1 ? at(clamp(x, 200, 1700), 1058, sign('BACK IN 5 MINUTES', 48), 0, .55) : '') + dot + heads + drape(0) + drape(1) + scallop;
}
const PLUME = at(20, 30, p('M0 0 Q-34 -70 14 -132 Q60 -146 58 -112 Q34 -112 30 -84 Q40 -40 0 0 Z', '#fffaf0', 4.5), -14, .8);
const marks = (t, x0, x1) => TL.chapters.slice(1).map(q => { const x = lerp(x0, x1, strolled(q.seconds)), on = q.seconds <= t; return `<circle cx="${n(x)}" cy="${LIP + 8}" r="9" fill="${on ? RED : PALEGOLD}" stroke="${INK}" stroke-width="4"/>`; }).join('');

// A speaker who isn't in the picture talks from a spotlight.
function spotlight(who, x, y, r, t, i, flip) {
  const b = beatAt(t), k = backOut((t - b.start) / .2), [bx, by, bs] = BUST[who], z = bs * r / 128, a = acting({ who, x: 0, y: 0 }, i, t);
  return at(x, y, c(0, 0, r + 14, GOLD, 6) + c(0, 0, r, { vizier: '#2f6d8c', princess: '#7a3f8c', prince: '#d98a3a', cleaner: '#4d8a5c' }[who] ?? '#4a5aa8', 6) + `<clipPath id="sp${who}"><path d="M${-r} ${-r - 90} H${r} V0 A${r} ${r} 0 0 1 ${-r} 0 Z"/></clipPath><g clip-path="url(#sp${who})">` + PAPER(at(-bx * z * (flip ? -1 : 1), -by * z + 26, PUPPETS[who](a.q), 0, flip ? -z : z, z)) + '</g>', 0, Math.max(.01, k));
}
const DEFS = '';
function draw(t) {
  const { actions, video } = TL;
  let i = actions.findLastIndex(q => q.t <= t + 1e-6); if (i < 0) i = 0;
  const a = actions[i], age = t - a.t, beat = beatAt(t), inside = (a.chars ?? []).filter(q => !(q.until !== undefined && age >= q.until)).map(q => q.who);
  let body = scene(a, i, t);
  if (a.kind === 'term') body = scene({ ...a, dim: .35, cams: a.cams ?? [], chars: [], props: [] }, i, t) + term(a, i, t) + scene({ ...a, back: null, dim: 0 }, i, t).replace(/<image [^>]*>/, '');
  if (a.kind === 'board') body = scene({ ...a, dim: .35, chars: [], props: [] }, i, t) + board(a, i, t) + scene({ ...a, dim: 0 }, i, t).replace(/<image [^>]*>/, '');
  if (a.kind === 'outro') body += PAPER(at(1000, 250, p('M-560 -96 L560 -104 L568 104 L-566 98 Z', '#fffdf4', 7) + mono(0, 6, 'dunderquest.com/learn/git', 60, { fill: '#2f63c4' }) + words(0, 72, 'more Git, free  ·  like & subscribe', 46), 0, Math.max(.01, backOut(age / .3))));
  if (beat && !inside.includes(beat.who) && !a.mute) { const right = a.kind === 'scene' && a.spot === 'right'; body += spotlight(beat.who, right ? 1680 : 250, a.kind === 'scene' ? 250 : 300, 142, t, i, right); }
  // The title, over whatever's on: punches in, then clears off.
  if (a.slam && age >= a.slam.at && age < a.slam.at + a.slam.dur) {
    const s = age - a.slam.at, k = backOut(s / .28), off = clamp((s - a.slam.dur + .2) / .2);
    body += `<rect width="${W}" height="${H}" fill="#070418" opacity="${n(.62 * clamp(s / .1) * (1 - off))}"/>` + PAPER(at(960, 500, p('M-790 -290 L790 -304 L800 290 L-798 304 Z', RED, 8) + `<path d="M-760 -262 L762 -274 L770 262 L-768 274 Z" fill="none" stroke="${GOLD}" stroke-width="8"/>` + words(0, -150, a.slam.top, 66, { fill: PALEGOLD }) + words(0, 40, a.slam.title, a.slam.size ?? 190, { fill: CREAM, halo: INK, haloWidth: 20 }) + words(0, 166, a.slam.sub, 58, { fill: CREAM }) + words(0, 236, a.slam.sub2 ?? '', 58, { fill: CREAM }), -2, Math.max(.01, k * (1 - off)))) + (s > .2 ? at(300, 830, trophy(), -8, 1.3 * Math.max(.01, backOut((s - .2) / .25) * (1 - off))) + at(1640, 830, trophy(), 8, 1.3 * Math.max(.01, backOut((s - .3) / .25) * (1 - off))) : '');
  }
  if (a.black && age < a.black) body = `<rect width="${W}" height="${H}" fill="#070418"/>`;
  return body + house(t, a);
}
async function load(art) {
  await Promise.all(Object.values(art).map(async src => { const im = new Image(); im.src = src; await im.decode(); }));
  await Promise.all(['40px Limelight', '800 40px Mono', '700 40px Mono'].map(f => document.fonts.load(f)));
}
window.setup = async tl => {
  TL = tl; await load(tl.art); svg = document.getElementById('stage');
  // Dot leaves the front of the house when her name's called, and comes back with company.
  TL.dotUp = tl.actions.find(a => a.dotUp)?.t; TL.dotDown = tl.actions.find(a => a.dotDown)?.t;
  window.render(0);
};
let last = -1;
window.render = t => { const clock = Math.floor(t * FPS + 1e-4); if (clock !== last) { svg.innerHTML = draw(clock / FPS); last = clock; } };
// The thumbnail: a picture from the show, `video.thumb` = { back, lines, chars, props, dim }.
window.setupThumb = async ({ video, art }) => {
  await load(art); svg = document.getElementById('stage');
  const th = video.thumb; TL = { video, art, beats: [], actions: [{ t: 0, kind: 'scene', ...th }], T: 9, chapters: [] };
  svg.innerHTML = scene(TL.actions[0], 0, 5) + PAPER(th.lines.map(([s, x, y, size, fill = '#fffaf0']) => words(x, y, s, size, { fill, anchor: 'start', halo: INK, haloWidth: size * .17 })).join(''));
};
