// What We Do in the Heap, stood on its end: the stage for the Shorts (content/shorts/blood/), after stage.js, whose people,
// props and poses it uses. A Short's script (tools/shorts.ts) says where things are in the picture's own pixels, 1080 by 1920.
// From the top: the series' name, the code in its gilt frame, whoever's on, what they're saying, and the night. What matters
// stays clear of YouTube's buttons (x 956) and of its own words along the bottom (y 1680).
const GROUND = 1530, DX = 420, DY = FLOOR - GROUND, GROW = 1.25, ROOF = 1752, LOOP = .4; // the picture's (0, 0) is (DX, DY) on the stage
const shifted = a => ({
  ...a, hand: a.hand ?? (a.back === 'tall-nook' ? .25 : .8), talkinghead: a.back === 'tall-nook',
  chars: (a.chars ?? []).map(ch => ({ ...ch, x: ch.x + DX, y: (ch.y ?? GROUND) + DY, s: (ch.s ?? 1) * GROW, cues: (ch.cues ?? []).map(q => ({ ...q, ...(q.x === undefined ? {} : { x: q.x + DX }), ...(q.y === undefined ? {} : { y: q.y + DY }) })) })),
  props: (a.props ?? []).map(q => ({ ...q, x: q.x + DX, y: q.y + DY, ...(q.to ? { to: [q.to].flat().map(z => ({ ...z, ...(z.x === undefined ? {} : { x: z.x + DX }), ...(z.y === undefined ? {} : { y: z.y + DY }) })) } : {}) })),
});
// cams: { at, on: "kor", z }: a face, two fifths of the way down; or { at, x, y, z }: a spot in the picture.
function tallCamera(a, i, t) {
  const age = t - a.t, wide = { x: 540 + DX, y: 960 + DY, z: 1 }, span = (TL.actions[i + 1]?.t ?? TL.T) - a.t;
  const spot = q => {
    if (!q.on) return { x: q.x + DX, y: q.y + DY, z: q.z };
    const ch = a.chars.find(z => z.who === q.on), x = [...ch.cues].filter(z => z.x !== undefined && z.at <= q.at).at(-1)?.x ?? ch.x;
    return { x: x + (q.dx ?? 0), y: ch.y + FACE[q.on] * ch.s * SIZE[q.on] + (a.code ? -60 : 190) / q.z + (q.dy ?? 0), z: q.z };
  };
  let cur = wide;
  for (const q of a.cams ?? []) { if (age < q.at && q.at > 0) break; const to = spot(q), j = q.at <= 0 && !q.slow ? 1 : q.slow ? clamp((age - q.at) / q.slow) : easeOut((age - q.at) / .25); cur = { x: lerp(cur.x, to.x, j), y: lerp(cur.y, to.y, j), z: lerp(cur.z, to.z, j) }; }
  const z = cur.z * (1 + .025 * clamp(age / Math.max(span, 1)));
  let x = cur.x + (Math.sin(t * 1.3) * 5 + Math.sin(t * 2.9 + 1) * 2.5) * a.hand, y = cur.y + (Math.cos(t * 1.7) * 4 + Math.sin(t * 3.7) * 2) * a.hand;
  for (const q of a.shakes ?? []) { const s = age - q.at; if (s >= 0 && s < .55) { const k = (1 - s / .55) * 26 * (q.k ?? 1); x += Math.sin(s * 71) * k / z; y += Math.cos(s * 83) * k / z; } }
  return { x: clamp(x, DX - 28 + 540 / z, DX + 1108 - 540 / z), y: clamp(y, DY - 28 + 960 / z, DY + 1948 - 960 / z), z };
}
// The Baron, after he's been outside: sunburn, as red as it goes, and a singed coat. Never soot on his face.
const BURN = { [PORK]: '#f0604c', [PORKDARK]: '#c93f33', '#d2a48c': '#f58a72', '#b58a75': '#c93f33', '#d08a78': '#d8402f', 'url(#velvet)': '#54202e', [WINE]: '#35131f' };
function tallPuppet(ch, i, t) {
  const age = t - TL.actions[i].t; if (age < (ch.at ?? -1) || age >= (ch.until ?? 1e9)) return '';
  const b = beatAt(t), who = b?.who; if (b?.also?.includes(ch.who)) b.who = ch.who; // two of them, saying the same thing
  const a = acting(ch, i, t); if (b) b.who = who;
  let s = PUPPETS[a.who](a.q); if (ch.burnt) for (const [from, to] of Object.entries(BURN)) s = s.replaceAll(`"${from}"`, `"${to}"`);
  return PAPER(at(a.x, a.y, s, a.q.tip ?? ch.tip ?? 0, a.flip ? -a.k : a.k, a.k));
}
function tallScene(a, i, t) {
  const age = t - a.t, k = tallCamera(a, i, t);
  return `<g transform="translate(540 960) scale(${n(k.z)}) translate(${n(-k.x)} ${n(-k.y)})"><image href="${TL.art[a.back]}" x="${DX - 30}" y="${DY - 30}" width="1140" height="1980" preserveAspectRatio="none"/>` + props(a.props, age, false, t) + a.chars.map(ch => tallPuppet(ch, i, t)).join('') + props(a.props, age, true, t) + '</g>';
}

// ---------- the code, and what came back ----------
// a.code: { program, lit: [{ at, line, bad, word }], runs: [{ at, cmd, out: [{ text, bad, good, at }] }] }. A lit line stays lit
// until the next one; a lit word (every place it's on that line) stays.
const LANG = { c: 'C', rust: 'Rust', blood: 'Blood' }, PLAQUE = { c: '#3c4a5c', rust: '#8a4a22', blood: RED };
const TALLTOKENS = /("[^"]*")|('a)\b|\b(char|let|move|int|fn|view|needs|provide|test|assert|str|bool|if|else)\b|([A-Za-z_]+)(?=\()|\b(\d+)\b/g;
const paint = s => { let o = '', last = 0; for (const m of s.matchAll(TALLTOKENS)) { o += esc(s.slice(last, m.index)) + `<tspan fill="${m[1] ? SYN.str : m[2] ? '#ffb454' : m[3] ? SYN.kw : m[4] ? SYN.fn : SYN.num}">${esc(m[0])}</tspan>`; last = m.index + m[0].length; } return o + esc(s.slice(last)); };
function frame(a, i, t) {
  const q = a.code; if (!q) return '';
  const age = t - a.t, X = 34, WD = 968, IN = 46, w = WD - IN * 2, f = TL.short.programs[q.program], code = q.hide ? [] : f.lines, runs = q.runs ?? [], before = TL.actions[i - 1]?.code;
  const drop = before ? (before.program === q.program ? 0 : 40 * (1 - easeOut(age / .2))) : -760 * (1 - backOut(age / .35));
  const LH = 1.52, top = 196, ROOM = 654; // its bottom's at 850, above Doug's hair
  let size = Math.min(56, Math.floor(w / (Math.max(1, ...code.map(l => l.length)) * .602))), rs = Math.min(50, Math.floor(w / (Math.max(1, ...runs.map(r => r.cmd.length + 2)) * .602)));
  const rows = s => runs.reduce((z, r) => z + 1.3 + r.out.reduce((u, l) => u + wrap(l.text, Math.floor(w / (s * .602))).length, 0), 0);
  const tall = () => 112 + code.length * size * LH + (runs.length ? rows(rs) * rs * 1.34 + (code.length ? rs * .7 : 0) : 0);
  while (tall() > ROOM && (size > 40 || rs > 36)) size > 40 && size >= rs - 4 ? size-- : rs > 36 ? rs-- : size--;
  const HT = tall(); if (HT > ROOM) throw new Error(`${q.program}: the code's frame is ${Math.round(HT)} tall, and comes down over their faces`);
  let y = top + 74 + size * .62, o = ''; const cw = size * .602, lines = (q.lit ?? []).filter(z => !z.word && age >= z.at).at(-1), marks = (q.lit ?? []).filter(z => z.word && age >= z.at);
  const band = (x, yy, bw, h, z, since) => `<rect x="${n(x)}" y="${n(yy)}" width="${n(bw * easeOut(since / .16))}" height="${n(h)}" rx="8" fill="${z.bad ? '#b8213d' : '#c98f22'}" opacity="${z.bad ? .8 : .55}"/>`;
  code.forEach((l, j) => {
    if (lines?.line === j) o += band(X + 26, y - size * 1.02, WD - 52, size * 1.4, lines, age - lines.at);
    for (const m of marks) if (m.line === j) for (let k = l.indexOf(m.word); k >= 0; k = m.once ? -1 : l.indexOf(m.word, k + 1)) o += band(X + IN + k * cw - 5, y - size * 1.0, m.word.length * cw + 10, size * 1.34, m, age - m.at);
    o += `<g opacity="${lines && lines.line !== j && !marks.some(m => m.line === j) ? .55 : 1}">${text(X + IN, y, paint(l), size, SYN.plain)}</g>`; y += size * LH;
  });
  if (code.length && runs.length) { o += line(`M${X + IN} ${n(y - size * .55)} H${X + WD - IN}`, 3, '#5a4a66'); y += rs * .55; }
  const rw = rs * .602, cols = Math.floor(w / rw);
  for (const r of runs) {
    if (age < r.at) break;
    const typed = r.at < -5 ? 999 : Math.floor((age - r.at) * 46);
    o += text(X + IN, y, `<tspan fill="${SYN.good}">$ </tspan>${esc(r.cmd.slice(0, typed))}`, rs, '#ffffff'); y += rs * 1.42;
    for (const l of r.out) {
      const when = l.at ?? r.at + r.cmd.length / 46 + .1, ls = wrap(l.text, cols);
      if (age >= when) { if (l.bad || l.good) o += `<rect x="${X + 26}" y="${n(y - rs * 1.02)}" width="${WD - 52}" height="${n(ls.length * rs * 1.34)}" rx="8" fill="${l.bad ? '#b8213d' : '#2f7a50'}" opacity=".7"/>`; ls.forEach((s, j) => { o += text(X + IN, y + j * rs * 1.34, esc(s), rs, '#fff6ee'); }); }
      y += ls.length * rs * 1.34;
    }
    y += rs * .25;
  }
  const title = `${f.file}  ·  ${LANG[f.lang]}`, tw = title.length * 19 + 64, curl = p('M0 0 Q46 -8 52 34 Q30 20 20 44 Q8 22 -16 30 Q-10 10 0 0 Z', PALEGOLD, 3);
  const gilt = line(`M${X + 160} -900 V${top + 20} M${X + WD - 160} -900 V${top + 20}`, 9, '#6b4a24') + p(`M${X} ${top} h${WD} v${HT} h${-WD} Z`, GOLD, 6) + line(`M${X + 8} ${top + 8} h${WD - 16} v${HT - 16} h${16 - WD} Z`, 4, PALEGOLD) + p(`M${X + 20} ${top + 20} h${WD - 40} v${HT - 40} h${40 - WD} Z`, '#150f22', 5) + [[X, top, 1, 1], [X + WD, top, -1, 1], [X, top + HT, 1, -1], [X + WD, top + HT, -1, -1]].map(([x, yy, sx, sy]) => `<g transform="translate(${x} ${yy}) scale(${sx} ${sy})">${curl}</g>`).join('');
  return `<g transform="translate(0 ${n(drop)}) rotate(${n(Math.sin(t * 1.3) * .2)} 520 -200)">` + PAPER(gilt) + o + PAPER(p(`M${X + WD / 2 - tw / 2} ${top - 22} h${tw} v58 h${-tw} Z`, PLAQUE[f.lang]) + words(X + WD / 2, top + 20, title, 42, { fill: CREAM }), 3, .5) + '</g>';
}

// ---------- what they're saying, a few words at a time ----------
// The words in capitals are for the voice: this type's capitals are hard to read in a row, so they're bigger here instead.
const loud = w => /^[^a-z]*[A-Z][^a-z]*[A-Z][^a-z]*$/.test(w.replace(/'s\b/, '')), calm = (w, first) => { if (!loud(w)) return w; const s = w.toLowerCase(); return first ? s.replace(/[a-z]/, q => q.toUpperCase()) : s; };
function caption(t) {
  const b = TL.beats.findLast(q => t >= q.start - .02 && t <= q.end + .14); if (!b) return '';
  const chunks = [];
  for (const s of b.sentences) { let now = []; for (const [j, q0] of s.words.entries()) { const w = { ...q0, text: calm(q0.text, !j), loud: loud(q0.text) }; if (now.length && [...now, w].map(q => q.text).join(' ').length > 20) { chunks.push(now); now = []; } now.push(w); } if (now.length) chunks.push(now); }
  const chunk = chunks.findLast(q => q[0].start <= t + .05) ?? chunks[0], hot = chunk.findLast(q => q.start <= t + .05), all = chunk.map(w => w.text).join(' ');
  const spans = chunk.map((w, j) => `<tspan fill="${w === hot ? '#ffd34d' : '#fffdf4'}"${w.loud ? ' font-size="1.22em"' : ''}>${esc(w.text)}${j < chunk.length - 1 ? ' ' : ''}</tspan>`).join('');
  return at(510, 1648, `<text text-anchor="middle" font-family="Gotisch" font-weight="800" font-size="${n(Math.min(112, 1900 / all.length))}" stroke="${INK}" stroke-width="22" stroke-linejoin="round" paint-order="stroke" xml:space="preserve">${spans}</text>`, 0, lerp(.86, 1, backOut((t - chunk[0].start + .05) / .14)));
}
// ---------- the night, along the bottom, behind YouTube's own words: the moon's how far through it is ----------
function tallNight(t) {
  const k = clamp(t / TL.T), up = t >= TL.sun, mix = (a, b, j) => '#' + [1, 3, 5].map(q => Math.round(lerp(parseInt(a.slice(q, q + 2), 16), parseInt(b.slice(q, q + 2), 16), j)).toString(16).padStart(2, '0')).join('');
  const roofs = HOUSES.slice(0, 19).map(({ x, w, h, kind }) => `<path d="M${x} 1920 V${1872 - h} ${kind === 1 ? `L${x + w / 2} ${1840 - h} L${x + w} ${1872 - h}` : kind === 2 ? `h${w * .2} v-22 h12 v22 H${x + w}` : `H${x + w}`} V1920 Z" fill="#0d0916"/>`).join('');
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up ? '#8fc4e0' : mix('#0d1230', '#4a3a68', k)}"/><stop offset="1" stop-color="${up ? '#ffd27a' : mix('#1d2756', '#b0603f', k)}"/></linearGradient></defs><rect y="${ROOF}" width="1080" height="170" fill="url(#sky)"/>` + (up ? `<circle cx="540" cy="1800" r="40" fill="#ffe27a"/>` : `<circle cx="${n(lerp(50, 1030, k))}" cy="1796" r="34" fill="#f7e9bb" opacity=".22"/><circle cx="${n(lerp(50, 1030, k))}" cy="1796" r="22" fill="#f7e9bb"/>`) + `<rect y="${ROOF - 6}" width="1080" height="8" fill="#0d0916"/>` + roofs;
}
function tall(t) {
  const { actions, short } = TL, i = Math.max(0, actions.findLastIndex(q => q.t <= t + 1e-6)), a = actions[i], age = t - a.t, hook = short.hook;
  let o = tallScene(a, i, t) + `<defs><linearGradient id="lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08050c" stop-opacity=".85"/><stop offset="1" stop-color="#08050c" stop-opacity="0"/></linearGradient></defs><rect width="1080" height="330" fill="url(#lid)"/>` + frame(a, i, t);
  for (const q of [a.tag].flat().filter(Boolean)) o += `<g transform="translate(-20 ${1322 - 806})">${tag(q, age)}</g>`;
  if (!a.code) o += words(510, 138, 'What We Do in the Heap', 64, { fill: PALEGOLD, halo: INK, haloWidth: 14, weight: 600 });
  if (t < TL.hookUntil) { // from the first frame
    const off = 1 - clamp((TL.hookUntil - t) / .2);
    o += at(510, 330 - off * 500, hook.big.map((s, j) => words(0, j * 148, s, hook.size ?? 168, { fill: '#e3203f', halo: '#f6ead0', haloWidth: 16 }) + words(0, j * 148, s, hook.size ?? 168, { fill: '#d8203f' })).join('') + words(0, hook.big.length * 148 - 44, hook.small, 66, { fill: CREAM, halo: INK, haloWidth: 14, weight: 600 }), -2);
  }
  if (a.link) o += PAPER(at(510, 330, p('M-452 -128 L448 -136 L454 132 L-448 140 Z', PAGE, 6) + mono(0, -34, 'dunderquest.com', 84, { fill: '#8f1430' }) + words(0, 42, 'learn real code, free', 62, { fill: INK, weight: 600 }) + words(0, 106, 'like & subscribe', 62, { fill: INK }), -1, Math.max(.01, backOut((age - .1) / .3))));
  return `<defs>${CLOTH}</defs>` + o + `<image href="${TL.art.grain}" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:soft-light" opacity=".5"/>` + tallNight(t) + caption(t);
}
window.setup = async tl => {
  const { short } = tl, beats = tl.beats.map((b, i) => ({ ...b, also: short.beats[i].also }));
  TL = { ...tl, video: short, beats, chapters: [], art: Object.fromEntries(Object.entries(short.art).map(([k, f]) => [k, `../../../../${f}`])), actions: tl.actions.filter(a => a.kind === 'scene').map(shifted) };
  TL.hookUntil = beats[short.hook.beats ?? 0].end + .15; TL.sun = TL.actions.find(a => a.sunup)?.t ?? 1e9;
  await load(TL.art); svg = document.getElementById('stage'); window.render(0);
};
let shownTall = '';
window.render = t => { // the last moments fade back to the first frame, so it loops
  const end = clamp((t - (TL.T - LOOP)) / LOOP), clock = Math.floor(t * FPS + 1e-4), key = `${clock} ${n(end)}`;
  if (key !== shownTall) { shownTall = key; svg.innerHTML = tall(clock / FPS) + (end > 0 ? `<g opacity="${n(end)}">${tall(0)}</g>` : ''); }
  return {};
};
