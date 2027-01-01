// The stage of What We Do in the Heap: a documentary crew in a house of paper vampires. Every frame is one SVG worked out
// from the time alone, stepped at 12 pictures a second like cut-out animation, so any frame renders the same on any worker.
// (The machinery is The Golden Ruins' and Sir Render's.) Shots: `scene`, and `panel` (code and what the compiler said, in a
// gilt frame on the wall). Along the bottom is the night: the moon crosses the rooftops, and when it's over the sun's up.
const FPS = 12, W = 1920, H = 1080, FLOOR = 905, ROOFS = 1004;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - (1 - clamp(x)) ** 3;
const backOut = x => { x = clamp(x); return 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = s => [...s].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) % 997, 7);
let TL, svg;

// ---------- poses: one set of bones, so one set of poses ----------
const POSES = {
  idle: { la: [-14, 16], ra: [14, -16] }, talk: { la: [-16, 24], ra: [46, 66], brow: 4 }, both: { la: [-60, -44], ra: [60, 44], brow: 8 }, declare: { la: [-30, 52], ra: [132, 20], head: -5, brow: 9 }, arms: { la: [-122, -24], ra: [122, 24], head: -6, brow: 12 },
  point: { la: [-18, 26], ra: [84, 6], lean: 3 }, pointup: { la: [-18, 26], ra: [56, 110], brow: 7 }, count: { la: [-18, 40], ra: [36, 110], head: 4, brow: 3 }, fold: { la: [-26, 106], ra: [26, -106], cross: true, head: 3 }, hips: { la: [-50, 92], ra: [50, -92], head: -3 },
  shrug: { la: [-32, -92], ra: [32, 92], brow: 11, head: 7 }, gasp: { la: [-118, -96], ra: [118, 96], eye: 'wide', brow: 15, tilt: -10 }, horror: { la: [-136, -60], ra: [136, 60], eye: 'wide', brow: 17, tilt: -14, lean: -6 }, sad: { la: [-8, 6], ra: [8, -6], head: 13, eye: 'half', tilt: -14, lookY: .7, smile: -.8 },
  cry: { la: [-10, 8], ra: [100, 116], head: 11, eye: 'tear', tilt: -16, brow: 5, smile: -1 }, proud: { la: [-46, 90], ra: [46, -90], head: -7, brow: 7, smile: .8 }, scheme: { la: [-22, 112], ra: [22, -112], cross: true, head: 7, eye: 'half', lookY: .2, tilt: 7, smile: .7 }, stare: { la: [-14, 16], ra: [14, -16], look: 0, lookY: 0 },
  deadpan: { la: [-14, 16], ra: [14, -16], look: 0, lookY: 0, eye: 'half' }, hold: { la: [-14, 16], ra: [30, 92] }, read: { la: [-14, 30], ra: [26, 100], head: 9, lookY: .8 }, offer: { la: [-14, 16], ra: [78, 20], lean: 4 }, clutch: { la: [-20, 116], ra: [26, 104], head: 6 }, angry: { la: [-44, 80], ra: [84, 50], tilt: 16, lean: 4, brow: -2 },
  shield: { la: [-138, -122], ra: [112, 150], eye: 'shut', lean: -11, head: -6, smile: -1, frontL: true }, comb: { la: [-46, 90], ra: [142, 104], head: -8, brow: 8, smile: .9, eye: 'half' }, tinker: { la: [-26, 70], ra: [40, 50], head: 12, lookY: .8, lean: 5 }, lean: { la: [-16, 30], ra: [16, -30], lean: 17, head: 5, eye: 'wide', brow: 12, smile: .8 }, bow: { la: [-50, 30], ra: [60, 60], lean: 16, head: 12 }, type: { la: [34, 62], ra: [48, 44], head: 7, lookY: .6 }, asleep: { la: [-10, 8], ra: [10, -8], head: 24, eye: 'shut', lean: 8, smile: -.2, lookY: .8 }, press: { la: [-118, -58], ra: [118, 58], eye: 'wide', brow: 14, lean: 7, smile: -1, tilt: -10 }, sip: { la: [-14, 16], ra: [30, 126], head: -3, eye: 'half', look: 0 },
};
// What someone does with their hands while they talk, a gesture a sentence, unless the shot says otherwise.
const TALK = { kor: ['talk', 'both', 'declare'], malloca: ['hips', 'declare', 'talk'], freeman: ['talk', 'hips', 'both'], warren: ['idle', 'read', 'idle'], doug: ['talk', 'both', 'count'], helga: ['hips', 'talk', 'both'] };
const SIZE = { kor: 1.1, malloca: 1.02, freeman: 1.1, warren: 1.1, doug: 1.12, helga: 1.1 };
const NUM = { head: 0, lean: 0, brow: 0, tilt: 0, lookY: 0 };
const blend = (a, b, k) => {
  const o = { ...b };
  for (const [key, z] of Object.entries(NUM)) if (a[key] !== undefined || b[key] !== undefined) o[key] = lerp(a[key] ?? z, b[key] ?? z, k);
  for (const key of ['la', 'ra']) if (a[key] && b[key]) o[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  return o;
};
const beatAt = t => TL.beats.findLast(b => t >= b.start - .02 && t <= b.end + .05);
const THINGS = { spoons: () => spoons(), spoon: () => spoon(), mug: () => mug(), notes: () => notes(), sheet: () => sheet(), comb: () => comb(), axe: () => at(20, -60, bareaxe(), -62, .95), net: () => net(), brush: () => brush(), broom: () => broom(), phone: () => phone(), greenaxe: () => at(20, -60, bareaxe('Helga', 'green'), -62, .95), clayaxe: () => at(20, -60, bareaxe('Kor', 'clay'), -62, .8), axea: () => at(12, -40, bareaxe('a'), -62, .6), axeb: () => at(20, -60, bareaxe('b'), -62, 1.02) };
const thing = name => name && THINGS[name] ? THINGS[name]() : undefined;

// Who's doing what right now. `ch`: { who, x, y, s, flip, pose, from, cues: [{at, pose, x, speed, flip, held, ...}] }.
function acting(ch, i, t) {
  const a = TL.actions[i], age = t - a.t, who = ch.who, beat = beatAt(t), talking = beat?.who === who && !ch.mute, clock = Math.round(t * FPS), seed = hash(who);
  const next = TL.actions[i + 1]?.t ?? TL.T;
  let x = ch.x ?? 500, walk = 0, facing = null, extra = {}, y = ch.y ?? FLOOR, flip = ch.flip;
  if (ch.from) { // walks in at the start of the shot
    const start = ch.from === 'left' ? -320 : 2240, need = Math.abs(x - start) / (520 * (ch.speed ?? 1)), k = age / need;
    if (k < 1) { walk = Math.sin(age * 11 * (ch.speed ?? 1)); facing = x > start ? 1 : -1; x = lerp(start, x, clamp(k)); }
  }
  const poses = [[-9, ch.pose ?? 'idle']];
  for (const q of ch.cues ?? []) {
    if (q.x !== undefined && age >= q.at) {
      const gone = age - q.at, need = Math.abs(q.x - x) / (520 * (q.speed ?? 1));
      if (gone < need) { walk = q.slide ? 0 : Math.sin(gone * 11 * (q.speed ?? 1)); if (!q.back) facing = q.x > x ? 1 : -1; x = lerp(x, q.x, q.slide ? easeOut(gone / need) : gone / need); } else x = q.x;
    }
    if (q.y !== undefined && age >= q.at) y = lerp(y, q.y, clamp((age - q.at) / (q.dur ?? .35)));
    if (q.flip !== undefined && age >= q.at) flip = q.flip;
    if (q.pose) poses.push([q.at, q.pose]);
    if (age >= q.at) { const { at: _, pose, x: __, y: ___, flip: ____, speed, dur, back, slide, ...rest } = q; Object.assign(extra, rest); }
  }
  if (!ch.pose && !(ch.cues ?? []).some(q => q.pose)) for (const b of TL.beats) if (b.who === who && b.end > a.t && b.start < next) {
    b.sentences.forEach((s, k) => { if (s.start >= a.t - .1) poses.push([s.start - a.t, TALK[who][(k + seed + Math.round(b.start)) % TALK[who].length]]); });
    poses.push([b.end - a.t + .1, 'idle']);
  }
  poses.sort((p1, p2) => p1[0] - p2[0]);
  const idx = Math.max(0, poses.findLastIndex(p1 => p1[0] <= age)), cur = POSES[poses[idx][1]] ?? {}, before = idx > 0 ? POSES[poses[idx - 1][1]] : cur;
  const o = { ...blend(before ?? cur, cur, backOut((age - poses[idx][0]) / .28)), ...ch.face, ...extra, clock, walk };
  // Mouth, blinks, and a head that never sits quite still.
  o.mouth = talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.max(0, Math.floor((t - beat.start) * 12)))] ?? 0 : 0;
  if (o.mouthOpen !== undefined) o.mouth = o.mouthOpen;
  o.shut = !ch.stare && !o.stare && (clock + seed) % (38 + seed % 19) < 2;
  o.sway = ch.still ? 0 : Math.sin((clock + seed) / 9) * (talking ? 1 : .55);
  const s = talking ? beat.sentences.findLastIndex(q => t >= q.start) : 0;
  if (!ch.still && !o.still) o.head = (o.head ?? 0) + (talking ? (o.mouth - 1) * (who === 'warren' ? -.7 : -2.4) + (who === 'warren' ? 0 : [-3, 2, -1, 3][(s + seed) % 4]) : [0, 0, 1.5, 0, -1.5][Math.floor((clock + seed) / 22) % 5]);
  if (facing === null) { // look at whoever's talking
    flip = flip ?? x > 960;
    const other = beat && !talking ? (a.chars ?? []).find(q => q.who === beat.who) : null;
    if (o.look === undefined) o.look = other ? clamp(((other.x ?? 500) - x) / 260, -1, 1) * (flip ? -1 : 1) : a.kind === 'panel' && !talking ? .9 * (flip ? -1 : 1) : a.talkinghead ? [0, 0, 0, .7][Math.floor((clock + seed) / 26) % 4] : [.4, .4, .75, .1][Math.floor((clock + seed) / 30) % 4];
  } else flip = facing < 0;
  o.held = thing('held' in o ? o.held : ch.held); o.heldL = thing('heldL' in o ? o.heldL : ch.heldL);
  const k = (ch.s ?? 1) * SIZE[who];
  return { x, y: y - Math.abs(walk) * 9, flip, k, q: o, who };
}
// Cut paper: a pale edge where the card was cut, a dark shadow on the wall behind it.
const flat = (s, col, w) => s.replace(/<circle class="glow"[^>]*>/g, '').replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${col}"`).replace(/stroke-width="([\d.]+)"/g, (_, q) => `stroke-width="${+q + w}"`).replace(/ opacity="[^"]*"/g, '');
const PAPER = (inner, edge = 5, shade = 1) => `<g transform="translate(${13 * shade} ${15 * shade})" opacity=".45">${flat(inner, '#07040a', 4)}</g>${flat(inner, '#cdbb98', edge)}${inner}`;
const puppet = (ch, i, t) => {
  const age = t - TL.actions[i].t; if (age < (ch.at ?? -1) || age >= (ch.until ?? 1e9)) return '';
  const a = acting(ch, i, t); return PAPER(at(a.x, a.y, PUPPETS[a.who](a.q), a.q.tip ?? ch.tip ?? 0, a.flip ? -a.k : a.k, a.k));
};

// ---------- props ----------
// { p: 'letter', args: [...], x, y, s, rot, at, until, front, pop, to: { x, y, rot, s, dur, after, arc } }.
const PROPS = { printer, table, letter, sheet, axe, spoons, spoon, mug, notes, note, boom, comb, bird, chair, sofa, coffin, puff, beam, bubble, crate, plug, bareaxe, door, gate, sun, house, net, stars, cushion, shards, feast, hearse, deckchair, phone, words: words_, mono: (s, size, o) => mono(0, 0, s, size, o), smoke: () => '', bat: () => '', raven: () => '', moth: () => '' };
function props(list, age, front, t) {
  return (list ?? []).filter(q => !!q.front === front && age >= (q.at ?? -1) && age < (q.until ?? 1e9)).map(q => {
    const since = age - (q.at ?? -9), clock = Math.round(t * FPS);
    let { x, y, rot = 0, s = 1 } = q, k = q.pop === false || q.at === undefined ? 1 : Math.max(.01, backOut(since / .22));
    if (q.p === 'puff') k = Math.max(.01, backOut(since / .16)) * (1 - clamp((since - .5) / .3));
    for (const to of [q.to].flat().filter(Boolean)) { const gone = age - (q.at ?? 0) - (to.after ?? 0); if (gone < 0) continue; const raw = clamp(gone / to.dur), j = to.ease ? easeOut(raw) : raw; x = lerp(x, to.x ?? x, j); y = lerp(y, to.y ?? y, j) - (to.arc ?? 0) * Math.sin(j * Math.PI); rot = lerp(rot, to.rot ?? rot, j); s = lerp(s, to.s ?? s, j); }
    const o = q.o ?? {}, live = q.p === 'smoke' ? smoke(clock) : q.p === 'bat' ? bat({ clock, ...o }) : q.p === 'raven' ? raven({ clock, ...o, letter: o.letter ? sheet() : '' }) : PROPS[q.p](...(q.args ?? []));
    const wob = q.wobble ? Math.sin(clock * 1.7) * q.wobble : 0, bob = q.p === 'boom' ? Math.sin(clock / 7) * 7 : q.fly ? Math.sin(clock / 3) * 12 : 0;
    return (q.p === 'beam' || q.p === 'smoke' ? z => z : PAPER)(at(x, y + bob, live, rot + wob, (q.flip ? -1 : 1) * s * k, s * k));
  }).join('');
}
const FACE = { kor: -508, malloca: -512, freeman: -466, warren: -488, doug: -388, helga: -438 };
function camera(a, i, t) {
  const age = t - a.t, span = (TL.actions[i + 1]?.t ?? TL.T) - a.t, wide = { x: 960, y: 540, z: 1 };
  const spot = q => {
    if (!q.on) return { ...wide, ...q };
    const ch = a.chars.find(z => z.who === q.on), k = (ch.s ?? 1) * SIZE[q.on], x = [...(ch.cues ?? [])].filter(z => z.x !== undefined && z.at <= q.at).at(-1)?.x ?? ch.x ?? 500;
    return { x: x + (q.dx ?? 0), y: (ch.y ?? FLOOR) + FACE[q.on] * k + 84 + (q.dy ?? 0), z: q.z ?? 1.75 };
  };
  let cur = { ...wide };
  for (const q of a.cams ?? []) { if (age < q.at) break; const to = spot(q), j = q.at <= 0 && !q.slow ? 1 : q.slow ? clamp((age - q.at) / q.slow) : easeOut((age - q.at) / .25); cur = { x: lerp(cur.x, to.x, j), y: lerp(cur.y, to.y, j), z: lerp(cur.z, to.z, j) }; }
  const z = cur.z * (1 + .02 * clamp(age / Math.max(span, 1)));
  // Held on somebody's shoulder.
  const hand = a.hand ?? (a.talkinghead ? .25 : 1), h1 = Math.sin(t * 1.3) * 5 + Math.sin(t * 2.9 + 1) * 2.5, h2 = Math.cos(t * 1.7) * 4 + Math.sin(t * 3.7) * 2;
  let x = clamp(cur.x + h1 * hand, 960 / z - 12, W - 960 / z + 12), y = clamp(cur.y + h2 * hand, 540 / z - 12, H - 540 / z + 12);
  for (const q of a.shakes ?? []) { const s = age - q.at; if (s >= 0 && s < .55) { const k = (1 - s / .55) * 26 * (q.k ?? 1); x += Math.sin(s * 71) * k / z; y += Math.cos(s * 83) * k / z; } }
  return { x, y, z };
}
const image = key => `<image href="${TL.art[key]}" x="-30" y="-30" width="1980" height="1140" preserveAspectRatio="none"/>`;
// Over the parlour's bare panel, in every shot of it. An episode's "wall": "hooks" is after he's found it.
const wall = () => PAPER(at(1083, 236, TL.video.wall === 'hooks' ? hooks() + pegs() : axe(), 0, .8));
function scene(a, i, t) {
  const age = t - a.t, k = camera(a, i, t), back = a.back ?? 'parlour', dim = a.dim ? `<rect x="-30" y="-30" width="1980" height="1140" fill="#0a0610" opacity="${a.dim}"/>` : '';
  return `<g transform="translate(960 540) scale(${n(k.z)}) translate(${n(-k.x)} ${n(-k.y)})">` + image(back) + (back === 'parlour' || back === 'morning' ? wall() : '') + dim + props(a.props, age, false, t) + (a.chars ?? []).map(ch => puppet(ch, i, t)).join('') + props(a.props, age, true, t) + '</g>';
}

// ---------- code, and what the compiler said about it, in a gilt frame ----------
const SYN = { kw: '#ff8fa0', fn: '#8fd6ff', str: '#ffd98a', num: '#c9a6ff', plain: '#f2ecff', dim: '#a79fc4', bad: '#ff8d85', good: '#8fe3b0' };
const TOKENS = /("[^"]*")|\b(char|let|move|int|fn)\b|([A-Za-z_]+)(?=\()|\b(\d+)\b/g;
const colour = s => { let o = '', last = 0; for (const m of s.matchAll(TOKENS)) { o += esc(s.slice(last, m.index)) + `<tspan fill="${m[1] ? SYN.str : m[2] ? SYN.kw : m[3] ? SYN.fn : SYN.num}">${esc(m[0])}</tspan>`; last = m.index + m[0].length; } return o + esc(s.slice(last)); };
const wrap = (s, w) => { const o = []; while (s.length > w) { let k = s.lastIndexOf(' ', w); if (k < w * .5) k = w; o.push(s.slice(0, k)); s = '  ' + s.slice(k).trimStart(); } o.push(s); return o; };
const text = (x, y, s, size, fill) => `<text x="${x}" y="${n(y)}" font-family="Mono" font-weight="700" font-size="${size}" fill="${fill}" xml:space="preserve">${s}</text>`;
// a.fact: which one; a.code: false to leave the program out; a.lit: [{ at, line, bad }]: the line to look at;
// a.runs: [{ at, cmd, out: [{ text, bad, good, at }] }]: what's typed under it, and the parts of what came back.
function panel(a, i, t) {
  const age = t - a.t, prev = TL.actions[i - 1], X = a.px ?? 600, TW = 1240, IN = 62, w = TW - IN * 2, f = TL.video.facts[a.fact], code = a.code === false ? [] : f?.code ?? [];
  const drop = prev?.kind === 'panel' ? 0 : -960 * (1 - backOut(age / .4)), runs = a.runs ?? [];
  const wide = Math.max(1, ...code.map(l => l.length + 1)), size = Math.min(runs.length && code.length > 4 ? 46 : 60, Math.floor(w / (wide * .602))), outs = runs.flatMap(r => [r.cmd.length + 2]);
  let rs = Math.min(54, Math.max(36, Math.floor(w / (Math.max(1, ...outs) * .602))));
  const rows = s => runs.reduce((z, r) => z + 1.25 + (r.out ?? []).reduce((q, l) => q + wrap(l.text, Math.floor(w / (s * .602))).length, 0), 0);
  const room = 720 - code.length * size * 1.7; while (rs > 30 && rows(rs) * rs * 1.42 > room) rs--;
  const TH = a.tall ?? Math.max(430, 150 + code.length * size * 1.7 + (runs.length ? rows(rs) * rs * 1.42 + rs * (code.length ? 1.1 : .4) : 0)), Y = Math.max(70, 430 - TH / 2);
  let y = Y + 128 + size * .3, o = '';
  const lit = (a.lit ?? []).filter(q => age >= q.at).at(-1);
  code.forEach((l, j) => {
    const typedAt = a.typing === undefined ? -9 : a.typing + j * .28; if (age < typedAt) { y += size * 1.7; return; }
    const on = lit && lit.line === j;
    if (on) o += `<rect x="${X + 34}" y="${n(y - size * 1.05)}" width="${TW - 68}" height="${n(size * 1.5)}" rx="8" fill="${lit.bad ? '#a01c33' : '#d9a441'}" opacity="${lit.bad ? .62 : .34}"/>`;
    o += `<g opacity="${lit && !on && !lit.soft ? .5 : 1}">${text(X + IN, y, colour(l), size, SYN.plain)}</g>`;
    if (on && lit.bad) o += at(X + TW - 74, y - size * .3, line('M-20 -20 L20 20 M20 -20 L-20 20', 14, '#ff8d85', 'stroke-linecap="round"'), 0, .9);
    y += size * 1.7;
  });
  if (code.length && runs.length) { o += line(`M${X + IN} ${n(y - size * .5)} H${X + TW - IN}`, 3, '#5a4a66'); y += rs * .75; }
  const cw = rs * .602, cols = Math.floor(w / cw);
  for (const r of runs) {
    if (age < r.at) break;
    const typed = r.at <= -5 ? 999 : Math.floor((age - r.at) * Math.max(34, r.cmd.length / .8));
    o += text(X + IN, y, `<tspan fill="${SYN.good}">$ </tspan>${esc(r.cmd.slice(0, typed))}`, rs, '#ffffff');
    if (typed <= r.cmd.length && Math.round(t * FPS) % 8 < 5) o += `<rect x="${n(X + IN + (2 + Math.min(typed, r.cmd.length)) * cw)}" y="${n(y - rs * .8)}" width="${n(cw)}" height="${rs}" fill="${SYN.good}"/>`;
    y += rs * 1.5;
    for (const l of r.out ?? []) {
      const when = l.at ?? (r.at <= -5 ? -9 : r.at + Math.min(.8, r.cmd.length / 34) + .15), lines = wrap(l.text, cols);
      if (age >= when) { if (l.bad || l.good) o += `<rect x="${X + 34}" y="${n(y - rs * 1.04)}" width="${TW - 68}" height="${n(lines.length * rs * 1.42)}" rx="8" fill="${l.bad ? '#a01c33' : '#2f6b4a'}" opacity=".5"/>`; lines.forEach((s, j) => { o += text(X + IN, y + j * rs * 1.42, esc(s), rs, l.bad ? '#ffe3df' : l.good ? '#e2ffe9' : l.dim ? SYN.dim : SYN.plain); }); }
      y += lines.length * rs * 1.42;
    }
    y += rs * .3;
  }
  const curl = p('M0 0 Q46 -8 52 34 Q30 20 20 44 Q8 22 -16 30 Q-10 10 0 0 Z', PALEGOLD, 3);
  const frame = line(`M${X + 200} -60 V${Y + 20} M${X + TW - 200} -60 V${Y + 20}`, 9, '#6b4a24') + p(`M${X} ${Y} h${TW} v${TH} h${-TW} Z`, GOLD, 6) + line(`M${X + 9} ${Y + 9} h${TW - 18} v${TH - 18} h${-(TW - 18)} Z`, 4, PALEGOLD) + p(`M${X + 26} ${Y + 26} h${TW - 52} v${TH - 52} h${-(TW - 52)} Z`, '#150f22', 5) + [[X, Y, 1, 1], [X + TW, Y, -1, 1], [X, Y + TH, 1, -1], [X + TW, Y + TH, -1, -1]].map(([x, yy, sx, sy]) => `<g transform="translate(${x} ${yy}) scale(${sx * 1.2} ${sy * 1.2})">${curl}</g>`).join('');
  const title = a.heading ?? (f ? `${f.title}  ·  ${f.lang === 'c' ? 'C' : 'Blood'}` : ''), tw = title.length * 21 + 70;
  return `<g transform="translate(0 ${n(drop)}) rotate(${n(Math.sin(t * 1.3) * .25)} ${X + TW / 2} -200)">` + PAPER(frame) + o + (title ? PAPER(p(`M${X + TW / 2 - tw / 2} ${Y - 20} h${tw} v62 h${-tw} Z`, f?.lang === 'c' ? '#3c4a5c' : RED) + words(X + TW / 2, Y + 27, title, 46, { fill: CREAM }), 3, .5) : '') + '</g>';
}

// ---------- the night, along the bottom ----------
const along = t => clamp(t / (TL.sun ?? TL.T - 2.4));
const HOUSES = Array.from({ length: 33 }, (_, i) => ({ x: i * 60 + 10, w: 46 + (i * 17) % 30, h: 22 + (i * 23) % 30, kind: i % 4 }));
function night(t) {
  const k = along(t), up = t >= (TL.sun ?? 1e9), mix = (a, b, j) => '#' + [1, 3, 5].map(q => Math.round(lerp(parseInt(a.slice(q, q + 2), 16), parseInt(b.slice(q, q + 2), 16), j)).toString(16).padStart(2, '0')).join('');
  const dawn = clamp((k - .72) / .28), low = up ? '#ffd27a' : mix(mix('#1d2756', '#33306a', k), '#e0824a', dawn), high = up ? '#8fc4e0' : mix('#0d1230', '#4a3a68', dawn);
  const x = lerp(70, 1850, k), chapters = TL.chapters.slice(1).map(q => [lerp(70, 1850, along(q.seconds)), q.seconds <= t]);
  const roof = HOUSES.map(({ x: hx, w, h, kind }) => `<path d="M${hx} ${H} V${H - h} ${kind === 1 ? `L${hx + w / 2} ${H - h - 24} L${hx + w} ${H - h}` : kind === 2 ? `h${w * .2} v-16 h10 v16 H${hx + w}` : kind === 3 ? `L${hx + w * .5} ${H - h - 10} L${hx + w} ${H - h}` : `H${hx + w}`} V${H} Z" fill="#0d0916"/>`).join('');
  const disc = up ? `<circle cx="1800" cy="${ROOFS + 34}" r="62" fill="#fff2b8" opacity=".5"/><circle cx="1800" cy="${ROOFS + 34}" r="34" fill="#ffe27a"/>` : `<circle cx="${n(x)}" cy="${ROOFS + 28}" r="30" fill="#f7e9bb" opacity=".22"/><circle cx="${n(x)}" cy="${ROOFS + 28}" r="19" fill="#f7e9bb"/><circle cx="${n(x - 6)}" cy="${ROOFS + 23}" r="4" fill="#d9c88f"/><circle cx="${n(x + 6)}" cy="${ROOFS + 33}" r="5" fill="#d9c88f"/>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${high}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect x="0" y="${ROOFS}" width="${W}" height="${H - ROOFS}" fill="url(#sky)"/>` + disc + `<rect x="0" y="${ROOFS - 5}" width="${W}" height="6" fill="#0d0916"/>` + roof + chapters.map(([cx, on]) => `<path d="M${n(cx - 15)} ${H} V${H - 52} L${n(cx)} ${H - 74} L${n(cx + 15)} ${H - 52} V${H} Z" fill="#0d0916"/><rect x="${n(cx - 6)}" y="${H - 46}" width="12" height="17" fill="${on ? '#ffd76a' : '#2a2238'}"/>`).join('');
}

// Somebody talking who isn't in the picture: their portrait, on the wall.
const TINT = { kor: '#4a3a2c', malloca: '#3d2f4a', freeman: '#4d2230', warren: '#4a4e44', doug: '#2f4d55', helga: '#7a5a3a' };
function portrait(who, x, y, r, t, i) {
  const b = beatAt(t), k = backOut((t - b.start) / .2), a = acting({ who, x: 0, y: 0 }, i, t), z = r / 118;
  return at(x, y, PAPER(e(0, 0, r + 20, r * 1.18 + 20, GOLD, 6) + e(0, 0, r + 8, r * 1.18 + 8, PALEGOLD, 2)) + e(0, 0, r, r * 1.18, TINT[who], 5) + `<clipPath id="po${who}"><ellipse cx="0" cy="0" rx="${r - 2}" ry="${r * 1.18 - 2}"/></clipPath><g clip-path="url(#po${who})">` + at(0, -FACE[who] * z + 8, PUPPETS[who](a.q), 0, z) + '</g>', -2, Math.max(.01, k));
}
// Who somebody is, as documentaries say it. a.tag: { at, until, name, line, side }.
function tag(q, age) {
  if (age < q.at || age >= (q.until ?? q.at + 3.2)) return '';
  const k = easeOut((age - q.at) / .25), w = Math.max(q.name.length * 31, q.line.length * 20) + 96, right = q.side === 'right';
  return `<g transform="translate(${n(right ? lerp(W + 40, W - w - 70, k) : lerp(-w - 40, 70, k))} 806)">` + PAPER(p(`M0 4 L${w} -4 L${w - 8} 142 L6 148 Z`, '#1b131f', 4) + p(`M0 4 L14 3 L20 147 L6 148 Z`, RED, 3), 4, .7) + words(44, 66, q.name, 68, { fill: CREAM, anchor: 'start' }) + words(44, 120, q.line, 46, { fill: PALEGOLD, anchor: 'start', weight: 600 }) + '</g>';
}
function draw(t) {
  const { actions } = TL;
  let i = actions.findLastIndex(q => q.t <= t + 1e-6); if (i < 0) i = 0;
  const a = actions[i], age = t - a.t, beat = beatAt(t), inside = (a.chars ?? []).filter(q => !(q.until !== undefined && age >= q.until) && !(q.at !== undefined && age < q.at)).map(q => q.who);
  let body = a.kind === 'panel' ? scene({ ...a, dim: .5, cams: [], chars: [], props: [] }, i, t) + panel(a, i, t) + scene({ ...a, cams: [], hand: 0 }, i, t).replace(/<image [^>]*>/, '').replace(wall(), '') : scene(a, i, t);
  if (beat && !inside.includes(beat.who) && !a.mute) body += portrait(beat.who, a.kind === 'panel' ? 300 : a.spot === 'right' ? 1690 : 230, a.kind === 'panel' ? 300 : 230, a.kind === 'panel' ? 150 : 118, t, i);
  for (const q of [a.tag].flat().filter(Boolean)) body += tag(q, age);
  if (a.link) body += PAPER(at(960, 210, p('M-620 -120 L616 -128 L622 120 L-616 128 Z', PAGE, 6) + mono(0, -12, 'dunderquest.com/learn/blood', 64, { fill: '#8f1430' }) + words(0, 76, a.link, 64, { fill: INK }), -1, Math.max(.01, backOut((age - .2) / .3))));
  // The title, over whatever's on: slams in, then clears off.
  if (a.slam && age >= a.slam.at && age < a.slam.at + a.slam.dur) {
    const s = age - a.slam.at, k = backOut(s / .28), off = clamp((s - a.slam.dur + .2) / .2);
    body += `<rect width="${W}" height="${H}" fill="#07040c" opacity="${n(.72 * clamp(s / .1) * (1 - off))}"/>` + at(960, 490, words(0, -150, a.slam.top, 84, { fill: PALEGOLD, halo: INK, haloWidth: 14, weight: 600 }) + words(0, 70, a.slam.title, a.slam.size ?? 260, { fill: '#d8203f', halo: '#f6ead0', haloWidth: 16 }) + words(0, 70, a.slam.title, a.slam.size ?? 260, { fill: '#d8203f' }) + words(0, 200, a.slam.sub, 78, { fill: CREAM, halo: INK, haloWidth: 14, weight: 600 }), -2, Math.max(.01, k * (1 - off)));
  }
  return `<defs>${CLOTH}</defs>` + body + (TL.grain ? `<image href="${TL.grain}" width="${W}" height="${H}" style="mix-blend-mode:soft-light" opacity=".55"/>` : '') + night(t);
}
async function load(art) {
  await Promise.all(Object.values(art).map(async src => { const im = new Image(); im.src = src; await im.decode(); }));
  await Promise.all(['800 40px Gotisch', '600 40px Gotisch', '800 40px Mono', '700 40px Mono'].map(f => document.fonts.load(f)));
}
window.setup = async tl => {
  TL = { ...tl, grain: tl.art.grain }; await load(tl.art); svg = document.getElementById('stage');
  TL.sun = tl.actions.find(a => a.sunup)?.t; window.render(0);
};
let last = -1;
window.render = t => { const clock = Math.floor(t * FPS + 1e-4); if (clock !== last) { svg.innerHTML = draw(clock / FPS); last = clock; } };
// The thumbnail: a picture from the show, `video.thumb` = { back, lines, chars, props, dim }.
window.setupThumb = async ({ video, art }) => {
  await load(art); svg = document.getElementById('stage');
  const th = video.thumb; TL = { video, art, beats: [], actions: [{ t: 0, kind: 'scene', hand: 0, ...th }], T: 9, chapters: [] };
  svg.innerHTML = `<defs>${CLOTH}</defs>` + scene(TL.actions[0], 0, 5) + `<image href="${art.grain}" width="${W}" height="${H}" style="mix-blend-mode:soft-light" opacity=".55"/>` + th.lines.map(([s, x, y, size, fill = '#fbf3df']) => words(x, y, s, size, { fill, anchor: 'start', halo: INK, haloWidth: size * .16 })).join('');
};
