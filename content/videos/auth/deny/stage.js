// The stage of Deny: sets far too big for the people in them, in widescreen. Every frame is one SVG worked out from the time
// alone, stepped at 12 pictures a second, so any frame renders the same on any worker. (The acting is Sir Render's:
// content/videos/python/stage.js.) Shots: `scene`, `slab` (code, carved in a monolith) and `outro`. The progress bar is
// Alice, coming along under the sand.
const FPS = 12, W = 1920, H = 1080, FLOOR = 872, TOP = 62, LIP = 950;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - (1 - clamp(x)) ** 3, easeIO = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const backOut = x => { x = clamp(x); return 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = s => [...s].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) % 997, 7);
let TL, svg;

// ---------- poses ----------
const POSES = {
  otto: {
    idle: { la: [-16, -8], ra: [16, 18] }, hero: { la: [-44, 80], ra: [44, -80], head: -7, brow: 7, smile: .9, lookY: -.5 }, talk: { la: [-18, -14], ra: [58, 52], brow: 5 }, both: { la: [-72, -46], ra: [72, 46], brow: 10, tilt: -8 }, point: { la: [-18, -20], ra: [88, 4], lean: 3, brow: 5 }, plead: { la: [-28, 122], ra: [28, -122], brow: 12, tilt: -22, smile: -.6 },
    shock: { la: [-126, -84], ra: [126, 84], eye: 'wide', brow: 17, tilt: -14, lean: -5 }, fear: { la: [-138, -36], ra: [138, 36], eye: 'wide', brow: 18, tilt: -20, lean: -8, smile: -.8 }, sad: { la: [-8, -4], ra: [8, 4], head: 14, eye: 'half', tilt: -26, lookY: .8, smile: -.9 }, angry: { la: [-40, 76], ra: [96, 40], tilt: 24, brow: -2, lean: 5, smile: -.8 }, flat: { la: [-12, -6], ra: [12, 6], eye: 'half', smile: -.1, look: 0 },
    silly1: { la: [-150, -40], ra: [40, -100], lean: 18, head: -14, brow: 12 }, silly2: { la: [40, 100], ra: [160, 20], lean: -20, head: 16, eye: 'wide' }, silly3: { la: [-90, -90], ra: [90, 90], head: 0, eye: 'shut', smile: 1 },
    up: { la: [-14, -8], ra: [14, 8], head: -15, lookY: -1, eye: 'wide', brow: 12 }, box: { la: [-18, 20], ra: [76, 8], lean: 5, brow: 8, tilt: -14 }, pain: { la: [-150, -20], ra: [76, 8], lean: -9, head: -13, eye: 'wide', brow: 18, tilt: -26, smile: -1 }, knock: { la: [-16, -8], ra: [96, 60], lean: 3 }, read: { la: [-20, 96], ra: [20, 96], head: 8, lookY: .8 }, hold: { la: [-16, -8], ra: [40, 104], brow: 6, smile: .9 }, vision: { la: [-60, -20], ra: [96, 100], head: -10, eye: 'shut', brow: 10, tilt: -10 }, pant: { la: [-10, 60], ra: [10, -60], lean: 22, head: 8, eye: 'half', tilt: -16 },
  },
  mother: {
    idle: { la: [-20, 40], ra: [20, -40], cross: true }, portent: { la: [-70, -60], ra: [70, 60], head: -5, brow: 7 }, point: { la: [-20, 40], ra: [84, 8], lean: 2 }, explain: { la: [-20, 40], ra: [60, 62], brow: 4 }, count: { la: [-20, 40], ra: [40, 112], brow: 4, head: 3 }, flat: { la: [-20, 40], ra: [20, -40], cross: true, eye: 'half', smile: 0, look: 0, tilt: -8 }, silly1: { la: [-140, -40], ra: [50, -90], lean: 16, head: -12, eye: 'half' }, silly2: { la: [30, 90], ra: [150, 30], lean: -18, head: 12, eye: 'half' }, silly3: { la: [-90, -90], ra: [90, 90], eye: 'half', smile: 0 }, mind: { la: [-20, 40], ra: [20, -40], cross: true, eye: 'tear', smile: .3, head: 6 },
    tone: { la: [-60, -30], ra: [104, 20], lean: 7, eye: 'wide', tilt: 16, glint: .75 }, slow: { la: [-20, 40], ra: [20, -40], cross: true, head: 9, eye: 'half' }, hush: { la: [-20, 40], ra: [36, 140], brow: 6 }, turn: { la: [-20, 40], ra: [20, -40], cross: true, head: -8, look: 1 },
  },
  noah: { silly1: { la: [-140, -40], ra: [40, -60], lean: 12, head: -10, eye: 'wide' }, silly2: { la: [40, 60], ra: [150, 30], lean: -14, head: 10, eye: 'wide' }, silly3: { la: [-90, -90], ra: [90, 90], eye: 'happy' }, idle: { la: [-14, 14], ra: [18, 34] }, halt: { la: [-14, 14], ra: [86, 74], brow: 4, tilt: 10 }, shrug: { la: [-40, -80], ra: [40, 80], brow: 10 }, fond: { la: [-14, 14], ra: [30, 70], eye: 'happy', head: 7, smile: .8 }, no: { la: [-14, 14], ra: [18, 34], eye: 'half', smile: -.2, look: 0 }, read: { la: [-14, 14], ra: [44, 92], head: 9, lookY: .8 }, mug: { la: [-14, 14], ra: [40, 104], head: 5 }, alarm: { la: [-120, -60], ra: [120, 60], eye: 'wide', brow: 14, tilt: -16 }, wave: { la: [-14, 14], ra: [140, 20], eye: 'happy', head: -5 }, cry: { la: [-14, 14], ra: [110, 100], eye: 'tear', tilt: -20, head: 8 } },
  baron: { idle: { la: [-40, -20], ra: [40, 20] }, both: { la: [-104, -40], ra: [104, 40], brow: 8, smile: 1 }, sly: { la: [-24, 110], ra: [24, -110], head: 6, eye: 'half', smile: 1 }, present: { la: [-30, -10], ra: [92, 30], brow: 6, smile: 1, lean: 4 }, shock: { la: [-140, -40], ra: [140, 40], eye: 'wide', brow: 14, tilt: -40, smile: -.8 }, fall: { la: [-160, 0], ra: [160, 0], eye: 'wide', brow: 16, tilt: -40, smile: -1 } },
  polly: { idle: { la: [-14, -10], ra: [14, 20] }, reach: { la: [-14, -10], ra: [88, 14], brow: 5 }, away: { la: [-14, -10], ra: [14, 20], look: -1 } },
  samuel: { idle: { la: [-20, 30], ra: [30, 60] }, declaim: { la: [-50, -30], ra: [126, 30], head: -9, brow: 10 }, read: { la: [-20, 40], ra: [44, 92], head: 6, lookY: .7 }, point: { la: [-30, 60], ra: [92, 6], brow: 8, lean: 3 }, huff: { la: [-40, 78], ra: [40, -78], head: -8, eye: 'half', smile: -.7 } },
  bob: { idle: { la: [-12, 10], ra: [14, 24] }, hope: { la: [-28, 118], ra: [28, -118], brow: 12, tilt: -14, eye: 'wide' }, joy: { la: [-130, -30], ra: [130, 30], brow: 14, eye: 'happy', smile: 1, head: -6 }, shrug: { la: [-34, -80], ra: [34, 80], brow: 9 }, shifty: { la: [-14, 40], ra: [100, 110], eye: 'half', look: -1 }, wave: { la: [-12, 10], ra: [140, 20], eye: 'happy', smile: 1 } },
  worker: { idle: {} },
  kerry: { idle: { la: [-14, 0], ra: [14, 0] }, stern: { la: [-14, 0], ra: [14, 0], tilt: 16, brow: 0, eye: 'half' }, point: { la: [-14, 0], ra: [70, 0], brow: 6 }, shock: { la: [-60, 0], ra: [60, 0], eye: 'wide', brow: 12 }, soft: { la: [-14, 0], ra: [14, 0], eye: 'happy', brow: 8 } },
  alice: { idle: { gape: .3 }, lean: { gape: .05, eye: 'half' }, wide: { gape: 1 }, small: { gape: .02 }, hum: { gape: .55, hum: 1 } },
};
// What someone does with their hands while they talk, a gesture a sentence, unless the shot says otherwise.
const TALK = { otto: ['talk', 'both', 'point'], mother: ['explain', 'count', 'portent', 'point'], noah: ['idle', 'shrug', 'read'], baron: ['both', 'present', 'sly'], polly: ['idle'], alice: ['hum'], samuel: ['declaim', 'read', 'point'], bob: ['idle', 'hope', 'shrug'], worker: ['idle'], kerry: ['idle', 'point', 'stern'] };
const SIZE = { otto: .92, mother: .94, noah: 1.02, baron: .95, polly: 1, alice: 1, samuel: .96, bob: .94, worker: 1, kerry: 1.02 };
const NUM = { head: 0, lean: 0, brow: 0, tilt: 0, lookY: 0, gape: 0 };
const blend = (a, b, k) => {
  const o = { ...b };
  for (const [key, z] of Object.entries(NUM)) if (a[key] !== undefined || b[key] !== undefined) o[key] = lerp(a[key] ?? z, b[key] ?? z, k);
  for (const key of ['la', 'ra']) if (a[key] && b[key]) o[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  return o;
};
const beatAt = t => TL.beats.findLast(b => t >= b.start - .02 && t <= b.end + .05);

// What a shot can put straight on a character: costumes, and how they hold themselves.
const worn = ch => Object.fromEntries(['crown', 'balloons', 'boxhat', 'lanyard', 'necklace', 'hatless', 'mouthOpen', 'hop', 'shiver', 'act', 'dusty', 'gape', 'eye', 'look', 'lookY'].filter(k => ch[k] !== undefined).map(k => [k, ch[k]]));
// Who's doing what right now. `ch`: { who, x, y, s, flip, pose, from, cues: [{at, pose, x, speed, flip, ...}] }.
function acting(ch, i, t) {
  const a = TL.actions[i], age = t - a.t, who = ch.who, beat = beatAt(t), talking = beat?.who === who && !ch.mute, clock = Math.round(t * FPS), seed = hash(who);
  const next = TL.actions[i + 1]?.t ?? TL.T, stride = who === 'noah' ? 7 : 11;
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
  const o = { ...blend(before ?? cur, cur, backOut((age - poses[idx][0]) / .28)), ...worn(ch), ...ch.face, ...extra, clock, walk };
  // Mouth, blinks, and a head that never sits quite still.
  o.mouth = talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.max(0, Math.floor((t - beat.start) * 12)))] ?? 0 : 0;
  if (o.mouthOpen !== undefined) o.mouth = o.mouthOpen;
  o.shut = !ch.stare && (clock + seed) % (38 + seed % 19) < 2;
  o.sway = ch.still ? 0 : Math.sin((clock + seed) / 9) * (talking ? 1 : .55);
  const s = talking ? beat.sentences.findLastIndex(q => t >= q.start) : 0;
  if (!ch.still) o.head = (o.head ?? 0) + (talking ? (o.mouth - 1) * -2.4 + [-3, 2, -1, 3][(s + seed) % 4] : [0, 0, 1.5, 0, -1.5][Math.floor((clock + seed) / 22) % 5]);
  if (o.shiver) { x += Math.sin(clock * 2.3) * o.shiver; o.head = (o.head ?? 0) + Math.sin(clock * 1.9) * o.shiver * .5; }
  if (o.up !== undefined && ch.rise) o.up = lerp(ch.rise.from ?? 0, o.up, easeOut((age - (ch.rise.at ?? 0)) / (ch.rise.dur ?? 1)));
  if (o.sink !== undefined) o.up = 1 - clamp((age - o.sink) / 1.6) ** 2;
  if (facing === null) { // look at whoever's talking
    flip = flip ?? x > 960;
    const other = beat && !talking ? (a.chars ?? []).find(q => q.who === beat.who) : null;
    if (o.look === undefined) o.look = other ? clamp(((other.x ?? 500) - x) / 260, -1, 1) * (flip ? -1 : 1) : a.kind !== 'scene' && !talking ? .9 * (flip ? -1 : 1) : [.4, .4, .75, .1][Math.floor((clock + seed) / 30) % 4];
  } else flip = facing < 0;
  const k = (ch.s ?? 1) * SIZE[who], hold = 'held' in o ? o.held : ch.held;
  return { x, y: y - Math.abs(walk) * (who === 'mother' ? 0 : 9) - (o.hop ? Math.abs(Math.sin(clock * .8)) * o.hop : 0), flip, k, q: { ...o, mirrored: flip, held: hold ? at(0, 0, PROPS[hold[0]](...hold.slice(1)), 0, flip ? -1 : 1, 1) : undefined }, who };
}
const flat = (svg, col) => svg.replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${col}"`).replace(/ opacity="[^"]*"/g, '').replace(/<text.*?<\/text>/g, '');
// Everyone throws a long hard shadow along the floor, away from the sun.
const puppet = (ch, i, t) => {
  const age = t - TL.actions[i].t; if (age < (ch.at ?? -1) || age >= (ch.until ?? 1e9)) return '';
  const a = acting(ch, i, t), art = PUPPETS[a.who](a.q), sx = a.flip ? -a.k : a.k;
  const shadow = ch.noShadow || a.who === 'alice' || a.who === 'baron' ? '' : `<g opacity=".32" transform="translate(${n(a.x)} ${n((ch.y ?? FLOOR) - 4)}) matrix(1 0 -1.15 -.2 0 0) scale(${n(sx)} ${n(-a.k)})">${flat(art, '#1a0708')}</g>`;
  return shadow + at(a.x, a.y, art, a.q.tip ?? ch.tip ?? 0, sx, a.k);
};

// ---------- props ----------
// { p: 'glass', args: [...], x, y, s, rot, at, until, front, pop, drop, to: { x, y, rot, s, dur, after, arc } }.
const PROPS = { token: (...z) => at(0, 16, tablet(...z), 0, .66), code: () => at(92, 6, ticket(), 0, .58), pass: (...z) => at(112, 6, stub(...z), 0, .62), tape: () => at(0, 50, cassette(), 0, .7), cup: (v = 1) => at(0, 40, glass(v), 0, .62), sheet: () => at(0, 20, scroll(['xmlns:', 'samlp=', 'urn:']), 0, .62), glass, plinth, beam, box, fakebox, tablet, ticket, mug, clip, slabnum, chip, pain, puff, wellsign, scroll, seal, letter, phone, giftshop, oldmap, envelope, crowd, sundial, window3, counter, stub, cassette, bigtap, splash, halo, words: (s, size, o) => words(0, 0, s, size, o), mono: (s, size, o) => mono(0, 0, s, size, o) };
const LIVE = { dust: (k) => dust(k), knock: (k) => knock(k * 1.6), shock: (k) => shock(k), runner: (k, clock) => runner(clock) };
function props(list, age, front, t) {
  return (list ?? []).filter(q => !!q.front === front && age >= (q.at ?? -1) && age < (q.until ?? 1e9)).map(q => {
    const since = age - (q.at ?? -9), clock = Math.round(t * FPS);
    let { x, y, rot = 0, s = 1 } = q, k = q.pop === false || q.at === undefined ? 1 : Math.max(.01, backOut(since / .22));
    if (q.drop) { y -= (1 - clamp(since / .16) ** 2) * 900; k = 1; } // falls out of the sky, like masonry
    if (q.to) { const j = clamp((since - (q.to.after ?? 0)) / q.to.dur), z = q.to.ease ? easeIO(j) : j; x = lerp(x, q.to.x ?? x, z); y = lerp(y, q.to.y ?? y, z) - (q.to.arc ?? 0) * Math.sin(z * Math.PI); rot = lerp(rot, q.to.rot ?? rot, z); s = lerp(s, q.to.s ?? s, z); }
    if (LIVE[q.p]) { if (q.p !== 'runner' && since > .9 || q.p === 'dust' && since > .5) return ''; if (q.p === 'dust') s *= 1 - (since / .55) ** 3; return at(x, y, LIVE[q.p](since, clock), rot, s); }
    return at(x, y, PROPS[q.p](...(q.args ?? [])), rot + (q.wobble ? Math.sin(clock * 1.7) * q.wobble : 0), (q.flip ? -1 : 1) * s * k, s * k);
  }).join('');
}
const BUST = { otto: [2, -390, .78], mother: [2, -530, .62], noah: [2, -450, .64], baron: [2, -290, .86], polly: [2, -400, .74], alice: [0, -1000, .2], samuel: [2, -430, .7], bob: [4, -350, .78], worker: [0, -150, .8], kerry: [2, -400, .55] };
function camera(a, i, t) {
  const age = t - a.t, wide = { x: 960, y: 540, z: 1 }, span = (TL.actions[i + 1]?.t ?? TL.T) - a.t;
  const spot = q => {
    if (!q.on) return { ...wide, ...q };
    const ch = a.chars.find(z => z.who === q.on), k = (ch.s ?? 1) * SIZE[q.on], b = BUST[q.on], x = [...(ch.cues ?? [])].filter(z => z.x !== undefined && z.at <= q.at).at(-1)?.x ?? ch.x ?? 500;
    return { x: x + (q.dx ?? 0), y: (ch.y ?? FLOOR) + b[1] * k + 60 * k + (q.dy ?? 0), z: q.z ?? 1.75 };
  };
  let cur = { ...wide };
  for (const q of a.cams ?? []) { if (age < q.at) break; const to = spot(q), j = q.at <= 0 && !q.slow ? 1 : q.slow ? easeIO((age - q.at) / q.slow) : easeOut((age - q.at) / .3); cur = { x: lerp(cur.x, to.x, j), y: lerp(cur.y, to.y, j), z: lerp(cur.z, to.z, j) }; }
  const z = cur.z * (1 + .03 * clamp(age / Math.max(span, 1)));
  let x = clamp(cur.x, 960 / z, W - 960 / z), y = clamp(cur.y, 540 / z, H - 540 / z);
  for (const q of a.shakes ?? []) { const s = age - q.at, len = q.len ?? .55; if (s >= 0 && s < len) { const k = (1 - s / len) * 26 * (q.k ?? 1); x += Math.sin(s * 71) * k / z; y += Math.cos(s * 83) * k / z; } }
  return { x, y, z };
}
const image = key => `<image href="${TL.art[key]}" x="-30" y="-30" width="1980" height="1140" preserveAspectRatio="none"/>`;
// The whole wall can open, not just the door: `part: { at, gap, dur }`.
const back = (a, age) => {
  if (!a.part) return image(a.back);
  const gap = (a.part.gap ?? 760) * easeIO((age - a.part.at) / (a.part.dur ?? 1.4)), x = 1300; if (gap <= 0) return image(a.back);
  return image('inside') + `<clipPath id="wl"><rect x="-1200" y="-30" width="${1200 + x}" height="901"/></clipPath><clipPath id="wr"><rect x="${x}" y="-30" width="1900" height="901"/></clipPath><g transform="translate(${n(-gap)} 0)"><g clip-path="url(#wl)">${image(a.back)}</g></g><g transform="translate(${n(gap)} 0)"><g clip-path="url(#wr)">${image(a.back)}</g></g>`;
};
// Sand in the air, always.
const motes = t => { const k = Math.round(t * FPS); return Array.from({ length: 26 }, (_, i) => { const x = ((i * 397 + k * (5 + i % 7)) % 2040) - 60, y = 120 + (i * 211) % 760 + Math.sin(k / 9 + i) * 16; return `<circle cx="${n(x)}" cy="${n(y)}" r="${1.5 + i % 3}" fill="#ffe0ac" opacity="${n(.18 + (i % 4) * .09)}"/>`; }).join(''); };
const stage = (a, i, t, bare) => { const age = t - a.t, k = camera(a, i, t); return [`<g transform="translate(960 540) scale(${n(k.z)}) translate(${n(-k.x)} ${n(-k.y)})">`, bare ? '' : back(a, age), '</g>']; };
function scene(a, i, t, bare) {
  const age = t - a.t, [open, bg, close] = stage(a, i, t, bare), dim = a.dim ? `<rect x="-30" y="-30" width="1980" height="1140" fill="#0c0608" opacity="${a.dim}"/>` : '';
  return open + bg + dim + props(a.props, age, false, t) + (a.chars ?? []).map(ch => puppet(ch, i, t)).join('') + props(a.props, age, true, t) + close + (bare ? '' : motes(t));
}

// ---------- the slab: code, carved in a monolith ----------
const DIM = '#a89184', LIT = '#ffe9c4', KEYW = '#ff9d5c', STR = '#ffcf6b', NUMC = '#7fd0ff';
const colour = (s, lang) => { // one colour per character
  const col = Array(s.length).fill(LIT), paint = (re, k) => { for (const m of s.matchAll(re)) for (let j = m.index; j < m.index + m[0].length; j++) col[j] = k; };
  if (lang === 'TypeScript') { paint(/\b(const|function|return|new|if|type|throw|async|await|import|from|for)\b/g, KEYW); paint(/\b\d+\b/g, NUMC); paint(/"[^"]*"|'[^']*'|`[^`]*`/g, STR); paint(/(?<=\s)\/\/ .*$/g, DIM); }
  else if (lang === 'JSON') { paint(/\b\d+\b/g, NUMC); paint(/"[^"]*"/g, STR); paint(/"[^"]*"(?=:)/g, KEYW); }
  else { paint(/^(GET|POST|HTTP\/1\.1)\b/g, KEYW); paint(/^[A-Z][\w-]+:/g, KEYW); paint(/\b\d{3}\b(?= [A-Z])/g, NUMC); }
  return col;
};
// A long line wraps, and what's left hangs under it: [text, where it starts in the line].
const wrap = (s, w) => { const out = []; let from = 0, pad = 0; while (s.length - from > w - pad) { const room = s.slice(from, from + w - pad); let k = room.search(/[ &?](?=[^ &?]*$)/); if (k < w * .35) k = room.search(/[/,](?=[^/,]*$)/); k = k < w * .35 ? w - pad : k + (/[&?/]/.test(s[from + k]) ? 0 : 1); out.push([from, from + k, pad]); from += k; pad = 4; } out.push([from, s.length, pad]); return out; };
const lay = (code, w, h) => { for (let size = 54; size > 20; size--) { const cols = Math.floor(w / (size * .6)), rows = code.map(l => wrap(l, cols)), longest = Math.max(...code.map(l => l.length)); if (rows.flat().length * size * 1.4 <= h && (longest <= cols || size <= 34 || rows.flat().length - code.length <= (longest > 110 ? 9 : Math.max(3, code.length * .34)))) return { size, rows }; } throw new Error('too much on the slab'); };
function slab(a, i, t) {
  const age = t - a.t, prev = TL.actions[i - 1], X = 640, Y = 104, SW = 1200, SH = 800, snip = TL.video.snippets[a.snippet], code = a.lines ? snip.code.slice(a.lines[0] - 1, a.lines[1]) : snip.code;
  const again = prev?.kind === 'slab', same = again && prev.snippet === a.snippet && !a.clear, rise = again ? 0 : (1 - backOut(age / .5)) * 980;
  const { size, rows } = lay(code, SW - 110, SH - 176), cw = size * .6, lh = size * 1.4, tall = rows.flat().length * lh;
  let y = Y + 118 + Math.max(0, (SH - 176 - tall) / 2) + size * .8, o = '', focus = (a.focus ?? []).filter(q => age >= q.at).at(-1), first = a.lines?.[0] ?? 1;
  rows.forEach((parts, r) => {
    const s = code[r], col = colour(s, snip.lang), lit = !focus || [focus.lines].flat().includes(r + first), carve = same ? 1 : clamp((age - .25 - r * .035) / .18);
    for (const [from, end, pad] of parts) {
      const x = X + 56 + pad * cw;
      if (focus && lit) o += `<rect x="${X + 22}" y="${n(y - size * 1.0)}" width="${SW - 44}" height="${n(lh)}" fill="#ff8a3c" opacity=".16"/><rect x="${X + 22}" y="${n(y - size * 1.0)}" width="9" height="${n(lh)}" fill="#ff8a3c"/>`;
      let ink = Array.from({ length: end - from }, (_, j) => col[from + j]);
      for (const m of a.mark ?? []) if (age >= m.at && !(age >= (m.until ?? 1e9))) for (let k = s.indexOf(m.text); k >= 0; k = m.all ? s.indexOf(m.text, k + 1) : -1) { const p0 = Math.max(k, from), p1 = Math.min(k + m.text.length, end); if (p1 <= p0) continue; const g0 = backOut((age - m.at) / .2); o += `<rect x="${n(x + (p0 - from) * cw - 6)}" y="${n(y - size * .96)}" width="${n(((p1 - p0) * cw + 12) * Math.max(.01, g0))}" height="${n(size * 1.26)}" fill="#ffbe5c"/>`; for (let j = p0; j < p1; j++) ink[j - from] = '#1b0d0a'; }
      let run = ''; for (let j = 0; j < ink.length;) { let z = j; while (z < ink.length && ink[z] === ink[j]) z++; run += `<tspan fill="${ink[j]}">${esc(s.slice(from + j, from + z))}</tspan>`; j = z; }
      o += `<text x="${n(x)}" y="${n(y)}" font-family="Mono" font-weight="700" font-size="${size}" opacity="${n((focus && !lit ? .42 : 1) * carve)}" xml:space="preserve">${run}</text>`;
      y += lh;
    }
  });
  const stone = f(`M${X} ${Y + 10} L${X + 26} ${Y} H${X + SW} V${Y + SH} H${X} Z`, '#1c1315') + f(`M${X + SW} ${Y} l34 26 V${Y + SH} h-34 Z`, '#0c0708') + f(`M${X} ${Y + 10} L${X + 26} ${Y} H${X + SW} l34 26 H${X + 20} Z`, '#5b423a') + `<rect x="${X + 56}" y="${Y + 84}" width="${SW - 112}" height="3" fill="#5b423a"/>` + words(X + 56, Y + 62, a.heading.toUpperCase(), Math.min(34, 1500 / a.heading.length), { anchor: 'start', font: 'Jost', weight: 700, fill: AMBER, space: 5 });
  return `<g transform="translate(0 ${n(rise)})">${stone}${o}</g>` + (rise > 4 && age < .6 ? at(X + SW / 2, LIP - 40, dust(age), 0, 2.6) : '');
}

// ---------- the frame: black bars, and Alice coming along under the sand ----------
const along = t => clamp(t / (TL.T - 2.4));
function frame(t, a) {
  const k = Math.round(t * FPS), x0 = 70, x1 = 1850, x = lerp(x0, x1, along(t)), h = 44 + Math.sin(k / 2.5) * 4, y0 = LIP + 62;
  const ground = `<rect x="0" y="${LIP}" width="${W}" height="${H - LIP}" fill="#0c0809"/>` + f(`M0 ${y0} L${n(x - 190)} ${y0} Q${n(x - 90)} ${y0 - 4} ${n(x - 40)} ${n(y0 - h * .7)} Q${n(x)} ${n(y0 - h * 1.25)} ${n(x + 40)} ${n(y0 - h * .6)} Q${n(x + 62)} ${y0} ${n(x + 100)} ${y0} L${W} ${y0} V${H} H0 Z`, '#a9602f') + f(`M${n(x)} ${n(y0 - h)} Q${n(x + 26)} ${n(y0 - h)} ${n(x + 40)} ${n(y0 - h * .6)} Q${n(x + 62)} ${y0} ${n(x + 100)} ${y0} L${n(x + 40)} ${y0 + 20} Q${n(x + 10)} ${y0 - 6} ${n(x)} ${n(y0 - h)} Z`, '#7a3f22') +
    [0, 1, 2, 3, 4].map(j => c(x - 60 - j * 34 + (k * 5) % 34, y0 - 8 - (j * 13 + k * 3) % 26, 7 - j, '#d9964f', `opacity="${n(.8 - j * .14)}"`)).join('') + line(`M${x0} ${y0 + 34} H${n(x - 60)}`, 4, '#7a3f22', 'stroke-dasharray="26 16"');
  const marks = TL.chapters.slice(1).map(q => { const mx = lerp(x0, x1, along(q.seconds)); return f(`M${n(mx - 9)} ${y0 + 2} L${n(mx - 5)} ${y0 - 26} H${n(mx + 5)} L${n(mx + 9)} ${y0 + 2} Z`, q.seconds <= t ? AMBER : '#5b423a'); }).join('');
  return `<rect width="${W}" height="${TOP}" fill="#0c0809"/>` + ground + marks;
}
function title(s, t) {
  const age = t - s.t0; if (age < 0 || age > s.dur) return '';
  const off = clamp((age - s.dur + .3) / .3), size = 330, gap = lerp(300, 345, age / s.dur);
  return `<g opacity="${n(1 - off)}"><rect width="${W}" height="${H}" fill="#0c0608" opacity="${n(.74 * clamp(age / .1))}"/>` + [...'DENY'].map((ch, j) => { const k = clamp((age - j * .12) / .14); return k <= 0 ? '' : at(960 + (j - 1.5) * gap, 560 - (1 - k * k) * 500, words(14, 12, ch, size, { fill: '#2a0f0c' }) + words(0, 0, ch, size, { fill: BONE })); }).join('') +
    (age > .7 ? words(960, 700, s.sub.toUpperCase(), 60, { font: 'Jost', weight: 700, fill: AMBER, space: 26 }) : '') + (age > 1.1 ? words(960, 790, s.sub2, 40, { font: 'Jost', fill: BONE, space: 3 }) : '') + '</g>';
}
// The solemn captions that tell you where you are: super: { at, until, text, sub }.
const superOf = (q, age) => { if (!q || age < (q.at ?? 0) || age > (q.until ?? 1e9)) return ''; const k = clamp((age - (q.at ?? 0)) / .25); return `<g opacity="${n(k)}" transform="translate(0 ${q.top ? -660 : 0})">` + words(96, 838, q.text.toUpperCase(), 46, { anchor: 'start', font: 'Jost', weight: 700, fill: BONE, space: 9, halo: '#1a0b0a', haloWidth: 9 }) + words(98, 892, q.sub ?? '', 36, { anchor: 'start', font: 'Jost', fill: AMBER, space: 2, halo: '#1a0b0a', haloWidth: 8 }) + '</g>'; };
// A speaker who isn't in the picture talks from a round window.
function porthole(who, x, y, r, t, i) {
  const b = beatAt(t), k = backOut((t - b.start) / .2), [bx, by, bs] = BUST[who], z = bs * r / 128, a = acting({ who, x: 0, y: 0 }, i, t);
  return at(x, y, c(0, 0, r + 12, BONE) + c(0, 0, r, { otto: '#8a4526', mother: '#26343f', noah: '#5b423a', baron: '#4c2540', polly: '#d97b34', samuel: '#5b423a', bob: '#4a3438', kerry: '#26343f' }[who]) + `<clipPath id="ph"><circle cx="0" cy="0" r="${r}"/></clipPath><g clip-path="url(#ph)">` + at(-bx * z, -by * z + 20, PUPPETS[who](a.q), 0, z) + '</g>', 0, Math.max(.01, k));
}
function draw(t) {
  const { actions } = TL; let i = actions.findLastIndex(q => q.t <= t + 1e-6); if (i < 0) i = 0;
  const a = actions[i], age = t - a.t, beat = beatAt(t), inside = (a.chars ?? []).filter(q => !(q.until !== undefined && age >= q.until)).map(q => q.who);
  let body = a.kind === 'slab' ? scene({ ...a, dim: .45, chars: [], props: [], cams: [] }, i, t) + slab(a, i, t) + scene({ ...a, dim: 0 }, i, t, true) : scene(a, i, t);
  if (a.vision) body = `<g>${body}</g><rect width="${W}" height="${H}" fill="#ffb45c" opacity="${n(.18 + Math.sin(t * 5) * .05)}"/>` + [.92, .97].map((r, j) => `<ellipse cx="${n(960 + Math.sin(t * 1.7 + j * 2) * 30)}" cy="520" rx="${n(980 * r)}" ry="${n(560 * r)}" fill="none" stroke="#fff3d6" stroke-width="${70 + j * 60}" opacity=".13"/>`).join('') + `<rect width="${W}" height="${H}" fill="#fff6e0" opacity="${n(1 - clamp(age / .3))}"/>`;
  if (a.kind === 'outro') body += at(1130, 330, f('M-640 -190 H640 V190 H-640 Z', '#1c1315') + `<rect x="-640" y="-190" width="1280" height="12" fill="${EMBER}"/>` + mono(0, -66, 'dunderquest.com/learn/auth', 66, { fill: LIT }) + words(0, 28, 'TWELVE LESSONS, FREE', 50, { font: 'Jost', weight: 700, fill: AMBER, space: 8 }) + words(0, 118, a.next, 46, { font: 'Jost', fill: BONE, space: 2 }), 0, Math.max(.01, backOut(age / .3)));
  if (beat && !inside.includes(beat.who) && !a.mute) body += porthole(beat.who, 260, 260, 138, t, i);
  if (a.black && age < a.black) body = `<rect width="${W}" height="${H}" fill="#0c0809"/>`;
  return body + superOf(a.super, age) + frame(t, a) + TL.slams.map(s => title(s, t)).join('');
}
async function load(art) {
  await Promise.all(Object.values(art).map(async src => { const im = new Image(); im.src = src; await im.decode(); }));
  await Promise.all(['40px Krona', '400 40px Jost', '700 40px Jost', '800 40px Mono', '700 40px Mono'].map(q => document.fonts.load(q)));
}
window.setup = async tl => {
  TL = tl; await load(tl.art); svg = document.getElementById('stage');
  TL.slams = tl.actions.filter(a => a.slam).map(a => ({ ...a.slam, t0: a.t + a.slam.at }));
  window.render(0);
};
let last = -1;
window.render = t => { const clock = Math.floor(t * FPS + 1e-4); if (clock !== last) { svg.innerHTML = draw(clock / FPS); last = clock; } };
// The thumbnail: a picture from the show, `video.thumb` = { back, lines, chars, props, dim }.
window.setupThumb = async ({ video, art }) => {
  await load(art); svg = document.getElementById('stage');
  const th = video.thumb; TL = { video, art, beats: [], actions: [{ t: 0, kind: 'scene', ...th }], T: 9, chapters: [], slams: [] };
  svg.innerHTML = scene(TL.actions[0], 0, 5) + th.lines.map(([s, x, y, size, fill = BONE]) => words(x, y, s, size, { fill, anchor: 'start', halo: '#1a0b0a', haloWidth: size * .2 })).join('');
};
