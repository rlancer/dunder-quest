// Shared deterministic stage for Peep Scope (started from content/videos/ai/stage.js). The renderer supplies the
// timeline and calls render(t) for every frame; everything that moves is computed from t alone (no CSS transitions
// or keyframes), so any frame renders the same on any worker.
//
// The picture is pixel art on a 480x270 grid shown at 4x: backgrounds are 528x297 so the camera can pan, and the
// cast are layers from art/act/ (tools/act.py). What's new here is the point-of-view shot, `pov`: we look out of one
// flatmate's eyes at the other, who stares back into the lens. The eyelids open as the shot starts, the head sways,
// the looker's own hands come up from below (`hands`), and `head` says whose head we're in. A beat with "think" is
// said with nobody's mouth moving.
const el = id => document.getElementById(id);
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const S = 4, VIEW_W = 480, VIEW_H = 270, BG_W = 528, BG_H = 297;
// Where feet touch the ground in each background, in art pixels.
const FLOORS = {flat: 268, kitchen: 268, landing: 270, hall: 270, bedroom: 270, sink: 268, bathroom: 270, empty: 270};
const floorOf = a => FLOORS[a] ?? 288;
// How far down the camera sits on each background (0 to 27).
const CAM_Y = {flat: 14, kitchen: 14, landing: 14, pov_flat: 14, pov_kitchen: 14, pov_fridge: 14, hall: 14, pov_hall: 14, bedroom: 14, sink: 14, pov_sink: 14, bathroom: 14, peephole: 14, empty: 14, pov_landing: 14};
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
  el('scene').innerHTML = `<div id="world" style="transform:translate(${(-24 + (video.thumbPan ?? 0))*S}px,${-14*S}px)">
      <img class="bg" src="${art[video.thumbArt ?? 'street']}" style="width:${BG_W*S}px">
      ${sprites.map(([key, x]) => sprite(art, key, x, 1, false, 0, '', video.thumbFloor ?? floorOf(video.thumbArt))).join('')}</div>
    <div class="thumb"><div class="label">JAVASCRIPT COURSE &nbsp; / &nbsp; EPISODE ${video.episode}</div>
    <h1>${esc(top)}<br><em>${esc(bottom)}</em></h1>
    <strong>${esc(tag)}</strong><div class="thought"><span>${esc(video.thumbThought)}</span></div><footer>DUNDER QUEST</footer></div>`;
  document.querySelectorAll('.sprite').forEach(el => place(el, layers(art, el.dataset.key, 0, 0, false, 0, 0), el.dataset.key, Number(el.dataset.x)));
};

window.setup = async tl => {
  timeline = tl;
  await loadArt(tl.art);
  render(0);
};

// One of the cast: an empty slot that act() fills with layers from art/act/ (see tools/act.py). `x` is the spot
// they stand on; video.rig says how far left of it each pose starts, so feet and chairs stay put between poses.
function sprite(art, key, x, scale = 1, flip = false, lift = 0, extra = '', floor = 282, cues = null) {
  return `<div class="sprite" data-key="${key}" data-x="${x}" data-scale="${scale}" data-flip="${flip ? 1 : ''}" data-floor="${floor - lift}" data-cues="${cues ? esc(JSON.stringify(cues)).replaceAll('"', '&quot;') : ''}" style="${extra}"></div>`;
}
function layers(art, pose, body, mouth, shut, headX, headY) {
  const r = timeline?.video.rig[pose] ?? RIG[pose];
  const img = (name, dx = 0, dy = 0) => `<img src="${art[`act/${name}`]}" style="left:${dx * S}px;top:${dy * S}px;width:${r.w * S}px;height:${r.h * S}px">`;
  return img(`${pose}_b${body}`) + img(`${pose}_m${mouth}e${shut ? 1 : 0}`, headX, headY);
}
let RIG = {};

function highlight(line) {
  const parts = line.split(/("[^"]*"|'[^']*'|`[^`]*`|\b(?:const|let|var|function|async|await|return|if|else|for|of|try|catch|throw|new|typeof|null|undefined|true|false|NaN)\b|\b\d+\b|\/\/.*$)/g);
  return parts.map((part,i) => i%2 ? `<span class="${/^\/\//.test(part)?'comment':/^["'`]/.test(part)?'string':/^\d/.test(part)?'number':'keyword'}">${esc(part)}</span>` : esc(part)).join('');
}
// Largest font (46px down to 17px) at which the card fits, wrapping long lines.
function fit(code, height, width) {
  // If nothing need wrap at a comfortable size, don't wrap.
  const longest = Math.max(...code.map(line => line.length));
  const flat = Math.min(46, Math.floor((width - 40) / (longest * .602)));
  if (flat >= 24 && code.length * flat * 1.26 <= height) return flat;
  for (let size = 46; size > 17; size--) {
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
      ${chars.map(c => sprite(art, c.who, c.x ?? 264, c.scale ?? 1, c.flip, c.lift ?? 0, '', floorOf(a.art), c.cues)).join('')}</div></div>${a.head ? `<div class="inside ${a.head}"><span>Inside ${esc(timeline.cast[a.head].name)}’s head</span></div>` : ''}`;
  }
  if (kind === 'scene' && a.heading) {
    html += `<div class="slam"><b>${a.parody ? 'DUNDER QUEST PRESENTS' : `PEEP SCOPE &nbsp; / &nbsp; EPISODE ${video.episode}`}</b><h2>${esc(a.heading)}</h2>${a.detail ? `<p>${esc(a.detail)}</p>` : ''}${a.parody ? `<i>${esc(a.parody)}</i>` : ''}</div>
      <div class="chip"><h3>${esc(a.heading)}</h3></div>`;
  }
  // `turns`: a counter in the corner, [[seconds into the shot, turn], ...], over `cap`.
  if (a.turns) html += `<div class="turns"><b>TURN</b><h3 id="turn"></h3></div>`;
  if (kind === 'confess') {
    html += `<div class="plate"><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p></div>`;
  }
  if (kind === 'pov') {
    html += `<div id="cam"><div id="world"><img class="bg" src="${art[a.art]}" style="width:${BG_W*S}px">
      ${chars.map(c => sprite(art, c.who, c.x ?? 264, 1, false, 0, '', 14 + VIEW_H + 4, c.cues)).join('')}${a.art === 'pov_fridge' ? `<img class="bg shelf" src="${art[a.art]}" style="width:${BG_W*S}px">` : ''}</div></div>
      ${a.hands ? `<img id="hands" src="${art[a.hands]}">` : ''}<div id="lens"></div><div class="lid" id="lid0"></div><div class="lid" id="lid1"></div>
      ${a.head ? `<div class="inside ${a.head}"><span>Inside ${esc(timeline.cast[a.head].name)}’s head</span></div>` : a.label ? `<div class="inside"><span>${esc(a.label)}</span></div>` : ''}`;
  }
  if (kind === 'split') {
    const {code, lang, title} = video.snippets[a.snippet];
    const size = fit(code, 700, 1130);
    const who = chars[0];
    const sameCard = prev && prev.kind === 'split' && prev.snippet === a.snippet;
    html += `<img id="back" src="${art[a.art]}"><div class="split${sameCard ? ' same' : ''}">
      <div class="left"><div class="monitor"><div id="mini"><img class="bg" src="${art[a.art]}" style="width:${BG_W*S}px">
        ${who ? sprite(art, who.who, 170, who.scale ?? 1, who.flip, 0, '', floorOf(a.art), who.cues) : ''}</div></div>
        <h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p></div>
      <section><header>${esc(lang)} &nbsp; / &nbsp; ${esc(title)}</header>
      <pre style="font-size:${size}px">${code.map((line, n) => `<div class="${[].concat(a.focus ?? []).includes(n+1) ? 'current' : ''}">${highlight(line) || ' '}</div>`).join('')}</pre></section></div>`;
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
    html += `<div class="slam outro"><b>${esc(a.kicker ?? "NEXT TIME ON PEEP SCOPE")}</b><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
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

// The acting. Nobody's whole picture moves: the speaker's mouth follows the loudness of their voice (beats[].mouth,
// from render.ts) and their head nods into a sentence and tilts, everyone blinks on their own clock, and anyone
// standing breathes. `cues` on a character change their pose mid-shot: {at, pose}, `at` in seconds or a word.
const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
function act(t, i) {
  const {video, art, beats, actions} = timeline;
  const a = actions[i], age = Math.max(0, t - a.t), clock = Math.floor(t * 12 + 1e-6);
  const beatNo = beats.findLastIndex(b => t >= b.start && t <= b.end);
  const beat = beats[beatNo];
  document.querySelectorAll('.sprite').forEach(slot => {
    let pose = slot.dataset.key;
    const x = Number(slot.dataset.x), flip = Boolean(slot.dataset.flip), who = pose.split('_')[0], seed = hash(who);
    for (const c of slot.dataset.cues ? JSON.parse(slot.dataset.cues) : []) { if (age < c.at) break; pose = c.pose ?? pose; }
    const r = video.rig[pose], talking = beat?.who === who && !video.beats[beatNo].think;
    const mouth = talking ? beat.mouth[Math.min(beat.mouth.length - 1, Math.floor((t - beat.start) * 12))] : 0;
    const every = 38 + seed % 19, inBlink = (clock + seed) % every;
    const shut = inBlink < 2 || (inBlink >= 4 && inBlink < 6 && Math.floor((clock + seed) / every) % 4 === 0);
    let hx = 0, hy = 0;
    if (talking && r.head) {
      const s = beat.sentences.findLast(q => t >= q.start) ?? beat.sentences[0], into = t - s.start;
      if (into < .22) hy = 1;
      else hx = [0, 1, 0, -1][(beat.sentences.indexOf(s) + beatNo + Math.floor(into / 1.1)) % 4];
    }
    let body = 0;
    if (r.bodies > 1 && (clock + seed) % 32 < 14) { body = 1; hy -= 1; }
    place(slot, layers(art, pose, body, mouth, shut, hx, hy), pose, x, flip);
    slot.style.filter = talking || !beat || a.kind === 'pov' ? 'none' : 'brightness(.9)';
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

  // Point of view: a head that sways and never quite holds still, hands that bob a little behind it, and eyelids.
  if (a.kind === 'pov') {
    const q = step(t, 15), sway = [Math.round(Math.sin(q * .9) * 3), Math.round(Math.sin(q * 1.7 + 1) * 1.6)];
    const lean = 1 + (a.lean ?? .06) * clamp(step(age, 15) / Math.max(1.5, span));  // leaning in, a bit too close
    world.style.transform = `translate(${(-24 + sway[0]) * S}px,${(-14 + sway[1]) * S}px)`;
    cam.style.transformOrigin = '960px 470px';
    cam.style.transform = `scale(${(1.03 * lean).toFixed(4)})`;
    const hands = el('hands');
    if (hands) {
      const up = easeOut(step(age, 15) / .4), [hw, hh] = dims[a.hands];
      hands.style.width = `${hw * 2}px`;
      hands.style.left = `${960 - hw - sway[0] * 6}px`;
      hands.style.top = `${Math.round(1080 - hh * 2 * (a.show ?? .42) * up + sway[1] * 5)}px`;
    }
    const blinkAt = [0, ...(a.blinks ?? [])].findLast(b => age >= b) ?? 0, open = clamp((step(age, 30) - blinkAt) / .2);
    const cover = Math.round(560 * (1 - easeOut(open)));
    el('lid0').style.height = el('lid1').style.height = `${cover}px`;
  }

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
  el('hud').innerHTML = `<b>PEEP SCOPE &nbsp; / &nbsp; EPISODE ${video.episode}</b>
    <span>${esc(chapters[Math.max(0, chapter)].title)}</span><div class="meter">${chapters.map((_, n) => `<i class="${n <= chapter ? 'lit' : ''}"></i>`).join('')}</div>`;

  // No burned-in captions (Rob, 17 December 2026): the upload carries a CC track from render.ts's .srt.
};
