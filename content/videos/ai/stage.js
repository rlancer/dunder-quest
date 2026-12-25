// Shared deterministic stage for Token's Eleven (started from content/videos/hosting/stage.js; what's new here is
// the split-screen `panels` shot, a floor height per background, and `freeze`, for when Max hits max_tokens). The renderer supplies the timeline and calls
// render(t) for every frame; everything that moves is computed from t alone (no CSS transitions or
// keyframes), so any frame renders the same on any worker.
//
// The picture is pixel art on a 480x270 grid shown at 4x: backgrounds are 528x297 so the camera can
// pan, and the cast are separate sprites, so they walk between spots, lean into their lines and breathe.
// Motion is stepped at 12 fps, like the games it borrows its look from.
const el = id => document.getElementById(id);
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const S = 4, VIEW_W = 480, VIEW_H = 270, BG_W = 528, BG_H = 297;
// Where feet touch the ground in each background, in art pixels.
const FLOORS = {van: 242, street: 272, shop: 284, doors: 268, dining: 262, porto: 274, archive: 272, kitchen: 272, mock: 272, dining_bare: 262};
const floorOf = a => FLOORS[a] ?? 282;
// How far down the camera sits on each background (0 to 27).
const CAM_Y = {van: 6, street: 8, shop: 24, doors: 12, dining: 14, porto: 12, archive: 16, kitchen: 16, mock: 14, dining_bare: 14};
const step = (t, fps = 12) => Math.floor(t * fps) / fps;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const backOut = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
let timeline, dims = {}, built = -1;

async function loadArt(art) {
  await Promise.all(Object.entries(art).map(async ([key, src]) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    dims[key] = [image.naturalWidth, image.naturalHeight];
  }));
  await document.fonts.ready;
}

// ---------- thumbnail ----------
window.setupThumb = async cfg => {
  const {video, art} = cfg;
  await loadArt(art);
  const [top, bottom, tag] = video.thumb;
  RIG = video.rig;
  const sprites = video.thumbCast ?? [];
  el('scene').className = 'thumbnail';
  el('scene').innerHTML = `<div id="world" style="transform:translate(${-24*S}px,${-14*S}px)">
      <img class="bg" src="${art[video.thumbArt ?? 'street']}" style="width:${BG_W*S}px">
      ${sprites.map(([key, x, scale = 1]) => sprite(art, key, x, scale, false, 0, '', floorOf(video.thumbArt))).join('')}</div>
    <div class="thumb"><div class="label">AI COURSE &nbsp; / &nbsp; EPISODE ${video.episode}</div>
    <h1>${esc(top)}<br><em>${esc(bottom)}</em></h1>
    <strong>${esc(tag)}</strong><footer>DUNDER QUEST</footer></div>`;
  document.querySelectorAll('.sprite').forEach(el => place(el, layers(art, el.dataset.key, 0, el.dataset.key === 'max_explain' ? 2 : 0, false, 0, 0, 0), el.dataset.key, Number(el.dataset.x)));
};

window.setup = async tl => {
  timeline = tl;
  await loadArt(tl.art);
  render(0);
};

// One of the cast: an empty slot that act() fills with layers from art/act/ (see tools/act.py). `x` is the spot
// they stand on; video.rig says how far left of it each pose starts, so feet and chairs stay put between poses.
function sprite(art, key, x, scale = 1, flip = false, lift = 0, extra = '', floor = 282, cues = null) {
  return `<div class="sprite" data-key="${key}" data-x="${x}" data-scale="${scale}" data-floor="${floor - lift}" data-cues="${cues ? esc(JSON.stringify(cues)).replaceAll('"', '&quot;') : ''}" style="${extra}"></div>`;
}
function layers(art, pose, body, mouth, shut, tape, headX, headY) {
  const r = timeline?.video.rig[pose] ?? RIG[pose];
  const img = (name, dx = 0, dy = 0) => `<img src="${art[`act/${name}`]}" style="left:${dx * S}px;top:${dy * S}px;width:${r.w * S}px;height:${r.h * S}px">`;
  if (pose.includes('walk')) return img(`${pose}_b0`);
  return img(`${pose}_b${body}`) + img(`${pose}_m${mouth}e${shut && r.blink ? 1 : 0}`, headX, headY) + (r.tape ? img(`${pose}_t${tape}`) : '');
}
let RIG = {};

// Prose (a SKILL.md) has no keywords, and neither do names like handle-return.
function highlight(line, lang) {
  if (lang === 'Markdown') return line.split(/(`[^`]*`)/g).map((part,i) => i%2 ? `<span class="string">${esc(part)}</span>` : esc(part)).join('');
  const parts = line.split(/("[^"]*"|'[^']*'|`[^`]*`|(?<!-)\b(?:const|function|async|await|return|if|new|export|default|null|true|false|npm|git|npx|ls|cat)\b|\b\d{3}\b)/g);
  return parts.map((part,i) => i%2 ? `<span class="${/^["'`]/.test(part)?'string':/^\d/.test(part)?'number':'keyword'}">${esc(part)}</span>` : esc(part)).join('');
}
// Largest font (38px down to 17px) at which the card fits, wrapping long lines.
function fit(code, height, width) {
  // If nothing need wrap at a comfortable size, don't wrap.
  const longest = Math.max(...code.map(line => line.length));
  const flat = Math.min(38, Math.floor((width - 40) / (longest * .602)));
  if (flat >= 27 && code.length * flat * 1.26 <= height) return flat;
  for (let size = 38; size > 17; size--) {
    const per = Math.floor(width / (size * .6));
    const rows = code.reduce((n, line) => n + Math.max(1, Math.ceil(line.length / per)), 0);
    if (rows * size * 1.26 <= height) return size;
  }
  return 17;
}

function build(i) {
  const {video, art, actions} = timeline;
  const a = actions[i];
  const prev = actions[i - 1];
  const kind = a.kind;
  let html = '';
  const chars = a.chars ?? [];
  if (kind === 'scene' || kind === 'confess' || kind === 'diagram' || kind === 'outro') {
    html += `<div id="cam"><div id="world"><img class="bg" src="${art[a.art]}" style="width:${BG_W*S}px">
      ${chars.map(c => sprite(art, c.who, c.x ?? 264, c.scale ?? 1, c.flip, c.lift ?? 0, '', floorOf(a.art), c.cues)).join('')}</div></div>`;
  }
  if (kind === 'scene' && a.heading) {
    html += `<div class="slam"><b>TOKEN'S ELEVEN &nbsp; / &nbsp; EPISODE ${video.episode}</b><h2>${esc(a.heading)}</h2>${a.detail ? `<p>${esc(a.detail)}</p>` : ''}</div>
      <div class="chip"><h3>${esc(a.heading)}</h3></div>`;
  }
  // `turns`: a counter in the corner, [[seconds into the shot, turn], ...], over `cap`.
  if (a.turns) html += `<div class="turns"><b>TURN</b><h3 id="turn"></h3></div>`;
  if (kind === 'confess') {
    html += `<div class="plate"><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p></div>`;
  }
  if (kind === 'split') {
    const {code, lang, title} = video.snippets[a.snippet];
    const size = fit(code, 640, 1000);
    const who = chars[0];
    const sameCard = prev && prev.kind === 'split' && prev.snippet === a.snippet;
    html += `<div class="split${sameCard ? ' same' : ''}">
      <div class="left"><div class="monitor"><div id="mini"><img class="bg" src="${art[a.art]}" style="width:${BG_W*S}px">
        ${who ? sprite(art, who.who, 170, who.scale ?? 1, who.flip, 0, '', floorOf(a.art), who.cues) : ''}</div></div>
        <h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p></div>
      <section><header>${esc(lang)} &nbsp; / &nbsp; ${esc(title)}</header>
      <pre style="font-size:${size}px">${code.map((line, n) => `<div class="${[].concat(a.focus ?? []).includes(n+1) ? 'current' : ''}">${highlight(line, lang) || ' '}</div>`).join('')}</pre></section></div>`;
  }
  if (kind === 'diagram') {
    html += `<div class="diagram"><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
      <div class="columns">${a.columns.map(([key, value, note]) => `<section><b>${esc(key)}</b><h3>${esc(value)}</h3><p>${esc(note)}</p></section>`).join('')}</div></div>`;
  }
  if (kind === 'panels') {
    // The caper's split screen: one slanted panel per crew member (or idea), each with its own backdrop.
    const n = a.panels.length, pw = VIEW_W / n;
    html += `<div class="panels">${a.panels.map((p, k) => {
      const x = p.x ?? 264, scale = p.scale ?? 1.5;
      // Low enough that nobody's hair goes under the bar at the top; their feet go behind the name instead.
      const ground = p.art ?? a.art, floor = Math.max(floorOf(ground), (CAM_Y[ground] ?? 14) + 28 + (p.who ? Math.round(video.rig[p.who].h * scale) : 0));
      return `<div class="panel" style="left:${k * pw * S - 40}px;width:${pw * S + 80}px"><div class="inner" style="left:${Math.round((pw / 2 + 10 - x) * S)}px">
        <img class="bg" src="${art[p.art ?? a.art]}" style="width:${BG_W * S}px">${p.who ? sprite(art, p.who, x, scale, p.flip, 0, '', floor, p.cues) : ''}</div>
        <div class="tag"><h3>${esc(p.name)}</h3><p>${esc(p.note)}</p></div></div>`;
    }).join('')}</div>${a.heading ? `<div class="banner"><h2>${esc(a.heading)}</h2></div>` : ''}`;
  }
  if (kind === 'outro') {
    html += `<div class="slam outro"><b>${esc(a.kicker ?? "NEXT TIME ON TOKEN'S ELEVEN")}</b><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
      <strong>${video.url}</strong><div class="label">LIKE &amp; SUBSCRIBE</div></div>`;
  }
  el('scene').className = kind;
  el('scene').innerHTML = html;
}

// Put a character's layers in their slot. Only touches the page when something changed, so still frames stay identical.
function place(slot, html, pose, x, flip = false) {
  const r = timeline?.video.rig[pose] ?? RIG[pose], scale = Number(slot.dataset.scale);
  if (slot.dataset.html !== html) { slot.innerHTML = html; slot.dataset.html = html; }
  slot.style.left = `${(x + (flip ? -r.left : r.left) * scale) * S}px`;
  slot.style.top = `${(Number(slot.dataset.floor) - Math.round(r.h * scale)) * S}px`;
  slot.style.transform = scale === 1 && !flip ? '' : `scale(${flip ? -scale : scale},${scale})`;
}

// The acting (Rob, 21 December 2026: the bouncing looked weird). Nobody's whole picture moves unless they walk.
// - The speaker's mouth follows the loudness of their voice (beats[].mouth, from render.ts), and only their head
//   moves: a nod as a sentence starts, a small tilt now and then.
// - Everyone blinks, each on their own clock. Fingers breathes. Penny types when she isn't looking up, and her
//   paper tape feeds while she does.
// - `cues` on a character change what they do mid-shot: {at, pose, x, wag, type}, `at` in seconds from the start of
//   the shot. A new x is walked to, in real steps, facing the way they go, at WALK art pixels a second (`speed` times
//   that, for someone in a hurry).
const WALK = 74;
const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
function act(t, i) {
  const {video, art, beats, actions} = timeline;
  const a = actions[i], age = Math.max(0, t - a.t), clock = Math.floor(t * 12 + 1e-6);
  const beatNo = beats.findLastIndex(b => t >= b.start && t <= b.end);
  const beat = beats[beatNo];
  document.querySelectorAll('.sprite').forEach(slot => {
    let pose = slot.dataset.key, x = Number(slot.dataset.x), wag = false, type = null, walking = null, back = false;
    const who = pose.split('_')[0], seed = hash(who);
    for (const c of slot.dataset.cues ? JSON.parse(slot.dataset.cues) : []) {
      if (age < c.at) break;
      if (c.x !== undefined && c.x !== x) {
        const need = Math.abs(c.x - x) / (WALK * (c.speed ?? 1)), gone = Math.floor((age - c.at) * 12) / 12;
        if (gone < need) { walking = Math.floor(gone * 8 * (c.speed ? Math.min(1.5, c.speed) : 1)) % 4; back = c.x < x; x += Math.sign(c.x - x) * Math.round(gone * WALK * (c.speed ?? 1)); break; }
        x = c.x;
      }
      if (c.pose) pose = c.pose;
      wag = !!c.wag; type = c.type ?? null;
    }
    if (walking !== null) { place(slot, layers(art, `fingers_walk${walking}`), `fingers_walk${walking}`, x, back); slot.style.filter = 'none'; return; }
    const r = video.rig[pose], frozen = a.freeze === who, talking = beat?.who === who && !frozen;
    // Mouth, blink, head.
    const mouth = frozen ? 2 : talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.floor((t - beat.start) * 12))] : 0;
    const every = 34 + seed % 17, inBlink = (clock + seed) % every;
    const shut = !frozen && (inBlink < 2 || (inBlink >= 4 && inBlink < 6 && Math.floor((clock + seed) / every) % 4 === 0));
    let hx = 0, hy = 0;
    if (talking) {
      const s = beat.sentences.findLast(q => t >= q.start) ?? beat.sentences[0], into = t - s.start;
      const n = beat.sentences.indexOf(s) + beatNo;
      if (into < .22) hy = 1;                                   // a nod into the sentence
      else hx = [0, 1, 0, -1][(n + Math.floor(into / 1.1)) % 4];  // then a slow tilt from side to side
    }
    // Body.
    let body = 0, tape = 0;
    if (r.breath) { const b = (clock + seed) % 32 < 14; if (b) { body = 1; hy -= 1; } }
    if (wag) body = [1, 0, 2, 0][Math.floor(clock / 2) % 4];
    const typing = pose === 'penny_type' && (type ?? true) && !(talking && mouth === 0);
    if (typing) { body = [1, 0, 2, 1, 2, 0][clock % 6]; tape = Math.floor(clock / 2) % 3; }
    place(slot, layers(art, pose, frozen ? 0 : body, mouth, shut, tape, hx, hy), pose, x);
    slot.style.filter = frozen ? 'grayscale(1) brightness(1.15)' : talking || !beat ? 'none' : 'brightness(.86)';
  });
}

window.render = t => {
  const {video, beats, actions, chapters, cast} = timeline;
  let i = actions.findLastIndex(a => a.t <= t);
  if (i < 0) i = 0;
  if (i !== built) { build(i); built = i; }
  const a = actions[i];
  const age = Math.max(0, t - a.t);
  const span = (actions[i + 1]?.t ?? timeline.T) - a.t;
  const beat = beats.find(b => t >= b.start - .03 && t <= b.end + .14);
  const speaking = beat?.who;
  const st = step(t);

  // Camera: a slow pan across the background, alternating direction, in whole art pixels; a dramatic
  // zoom onto one of the cast when the action asks for it; a shake on bad news.
  const cam = el('cam'), world = el('world');
  if (world && cam) {
    const p = clamp(step(age, 12) / Math.max(1, span));
    const pan = Math.round((i % 2 ? p : 1 - p) * 40) + 4;
    let sx = 0, sy = 0;
    if (a.shake && age < .5) {
      const k = (1 - age / .5) * 5;
      sx = Math.round(Math.sin(step(age, 30) * 90) * k); sy = Math.round(Math.cos(step(age, 30) * 70) * k);
    }
    world.style.transform = `translate(${(-pan + sx) * S}px,${(-(CAM_Y[a.art] ?? 14) + sy) * S}px)`;
    if (a.zoom !== undefined || a.lookAt !== undefined) {
      // `lookAt` zooms in on a spot in the background (an x) instead of on one of the cast.
      const c = a.lookAt !== undefined ? {who: 'spot', x: a.lookAt} : (a.chars ?? [])[a.zoom];
      // Already zoomed in on them in the last shot? Stay there.
      const before = actions[i - 1], same = before && before.art === a.art && before.zoom !== undefined && before.chars?.[before.zoom]?.who.split('_')[0] === c?.who.split('_')[0];
      // 1.5 keeps every art pixel exactly 3 screen pixels (2 in a wide shot).
      const z = 1 + .5 * (same ? 1 : easeOut(age / .22));
      const fx = ((c?.x ?? 264) - pan) * S, fy = (floorOf(a.art) - 118 - (CAM_Y[a.art] ?? 14)) * S;
      cam.style.transformOrigin = `${fx}px ${fy}px`;
      cam.style.transform = `scale(${z.toFixed(3)})`;
    }
  }

  act(t, i);

  if (a.turns) {
    const now = a.turns.findLast(([at]) => age >= at) ?? a.turns[0], over = a.cap && now[1] >= a.cap;
    el('turn').textContent = String(now[1]);
    const box = document.querySelector('.turns'), pop = backOut((step(age, 30) - now[0]) / .2);
    box.classList.toggle('over', !!over);
    box.style.transform = `scale(${(now[1] === a.turns[0][1] && !now[0] ? 1 : 1.25 - .25 * pop).toFixed(3)})`;
  }

  // Title slam: punches in, holds, then shrinks to a corner chip so the scene gets the screen back.
  const slam = document.querySelector('.slam:not(.outro)'), chip = document.querySelector('.chip');
  if (slam) {
    const sa = step(age, 30);
    const hold = Math.min(a.slam ?? 2.6, span - .4);
    const inS = 2.1 - 1.1 * backOut(sa / .28);
    const out = clamp((sa - hold) / .25);
    slam.style.opacity = sa < hold + .25 ? String(clamp(sa / .08)) : '0';
    slam.style.transform = `translate(-50%,-50%) scale(${(inS * (1 - .7 * out)).toFixed(3)}) rotate(${(-2 * (1 - clamp(sa / .28))).toFixed(2)}deg)`;
    if (chip) chip.style.opacity = sa >= hold + .2 ? '1' : '0';
  }
  const outro = document.querySelector('.slam.outro');
  if (outro) outro.style.transform = `translate(-50%,-50%) scale(${(2 - backOut(step(age, 30) / .3)).toFixed(3)})`;

  // Confessional nameplate slides in from the left.
  const plate = document.querySelector('.plate');
  if (plate) plate.style.transform = `translateX(${Math.round(-900 * (1 - easeOut(step(age, 30) / .35)))}px)`;

  // Code: the inspector slides in (unless it's the same card as the last shot), lines type in fast.
  const split = document.querySelector('#scene .split');  // not #scene itself, which has the class too
  if (split) {
    const sa = step(age, 30);
    const sec = split.querySelector('section');
    if (!split.classList.contains('same')) sec.style.transform = `translateX(${Math.round(1100 * (1 - easeOut(sa / .3)))}px)`;
    split.querySelectorAll('pre div').forEach((d, n) => {
      d.style.opacity = split.classList.contains('same') || sa > .25 + n * .06 ? '1' : '0';
    });
    const mini = el('mini');
    if (mini) mini.style.transform = `scale(.5) translate(${-Math.round(30 + 24 * clamp(step(age) / Math.max(1, span))) * S}px,${-(floorOf(a.art) - 190) * S}px)`;
  }

  // Split-screen panels slide in from the top and bottom in turn, then drift.
  document.querySelectorAll('.panel').forEach((p, n) => {
    const k = easeOut((step(age, 30) - n * .16) / .3);
    p.style.transform = `translateY(${Math.round((n % 2 ? 1 : -1) * 1100 * (1 - k))}px)`;
    p.querySelector('.inner').style.transform = `translate(${(n % 2 ? 1 : -1) * Math.round(6 * clamp(step(age) / Math.max(1, span))) * S}px,${-(CAM_Y[a.panels[n].art ?? a.art] ?? 14) * S}px)`;
  });
  const banner = document.querySelector('.banner');
  if (banner) banner.style.transform = `translateX(-50%) scale(${Math.max(0, backOut((step(age, 30) - .6) / .28)).toFixed(3)})`;

  // Diagram columns pop in one after another.
  document.querySelectorAll('.diagram section').forEach((s, n) => {
    const k = backOut((step(age, 30) - .25 - n * .3) / .22);
    s.style.transform = `scale(${Math.max(0, k).toFixed(3)})`;
    s.style.opacity = k > 0 ? '1' : '0';
  });
  const dh = document.querySelector('.diagram>h2');
  if (dh) dh.style.transform = `scale(${(1.6 - .6 * backOut(step(age, 30) / .25)).toFixed(3)})`;

  const chapter = chapters.findLastIndex(c => c.seconds <= t);
  el('hud').innerHTML = `<b>TOKEN'S ELEVEN &nbsp; / &nbsp; EPISODE ${video.episode}</b>
    <span>${esc(chapters[Math.max(0, chapter)].title)}</span><div class="meter">${chapters.map((_, n) => `<i class="${n <= chapter ? 'lit' : ''}"></i>`).join('')}</div>`;

  // No burned-in captions (Rob, 17 December 2026): the upload carries a CC track from render.ts's .srt.
};
