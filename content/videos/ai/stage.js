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
const FLOORS = {van: 242, street: 272, shop: 284, doors: 268};
const floorOf = a => FLOORS[a] ?? 282;
// How far down the camera sits on each background (0 to 27).
const CAM_Y = {van: 6, street: 8, shop: 24, doors: 12};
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
  const sprites = video.thumbCast ?? [];
  el('scene').className = 'thumbnail';
  el('scene').innerHTML = `<div id="world" style="transform:translate(${-24*S}px,${-14*S}px)">
      <img class="bg" src="${art[video.thumbArt ?? 'street']}" style="width:${BG_W*S}px">
      ${sprites.map(([key, x]) => sprite(art, key, x, 1, false, 0, '', floorOf(video.thumbArt))).join('')}</div>
    <div class="thumb"><div class="label">AI COURSE &nbsp; / &nbsp; EPISODE ${video.episode}</div>
    <h1>${esc(top)}<br><em>${esc(bottom)}</em></h1>
    <strong>${esc(tag)}</strong><footer>DUNDER QUEST</footer></div>`;
};

window.setup = async tl => {
  timeline = tl;
  await loadArt(tl.art);
  render(0);
};

function sprite(art, key, x, scale = 1, flip = false, lift = 0, extra = '', floor = 282) {
  const [w, h] = dims[key] ?? [100, 150];
  const k = S * scale;
  const left = Math.round(x - w * scale / 2) * S;
  const top = (floor - Math.round(h * scale) - lift) * S;
  return `<img class="sprite" data-key="${key}" data-x="${x}" src="${art[key]}" style="left:${left}px;top:${top}px;width:${w*k}px;height:${h*k}px;${flip ? 'transform:scaleX(-1);' : ''}${extra}">`;
}

function highlight(line) {
  const parts = line.split(/("[^"]*"|'[^']*'|`[^`]*`|\b(?:const|function|async|await|return|if|new|export|default|null|true|false|npm|git|npx|ls|cat)\b|\b\d{3}\b)/g);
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
      ${chars.map(c => sprite(art, c.who, c.x ?? 264, c.scale ?? 1, c.flip, c.lift ?? 0, '', floorOf(a.art))).join('')}</div></div>`;
  }
  if (kind === 'scene' && a.heading) {
    html += `<div class="slam"><b>TOKEN'S ELEVEN &nbsp; / &nbsp; EPISODE ${video.episode}</b><h2>${esc(a.heading)}</h2>${a.detail ? `<p>${esc(a.detail)}</p>` : ''}</div>
      <div class="chip"><h3>${esc(a.heading)}</h3></div>`;
  }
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
        ${who ? sprite(art, who.who, 170, who.scale ?? 1, who.flip, 0, '', floorOf(a.art)) : ''}</div></div>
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
      const x = p.x ?? 264, scale = p.scale ?? 1.25;
      return `<div class="panel" style="left:${k * pw * S - 40}px;width:${pw * S + 80}px"><div class="inner" style="left:${Math.round((pw / 2 + 10 - x) * S)}px">
        <img class="bg" src="${art[p.art ?? a.art]}" style="width:${BG_W * S}px">${p.who ? sprite(art, p.who, x, scale, p.flip, 0, '', floorOf(p.art ?? a.art)) : ''}</div>
        <div class="tag"><h3>${esc(p.name)}</h3><p>${esc(p.note)}</p></div></div>`;
    }).join('')}</div>${a.heading ? `<div class="banner"><h2>${esc(a.heading)}</h2></div>` : ''}`;
  }
  if (kind === 'outro') {
    html += `<div class="slam outro"><b>NEXT TIME ON TOKEN'S ELEVEN</b><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
      <strong>${video.url}</strong><div class="label">LIKE &amp; SUBSCRIBE</div></div>`;
  }
  el('scene').className = kind;
  el('scene').innerHTML = html;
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
    if (a.zoom !== undefined) {
      const c = (a.chars ?? [])[a.zoom];
      const z = 1 + .55 * easeOut(age / .22);
      const fx = ((c?.x ?? 264) - pan) * S, fy = (floorOf(a.art) - 118 - (CAM_Y[a.art] ?? 14)) * S;
      cam.style.transformOrigin = `${fx}px ${fy}px`;
      cam.style.transform = `scale(${z.toFixed(3)})`;
    }
  }

  // Cast (Rob, 17 December 2026: less bouncing, more moving). Everything is in whole art pixels.
  // - Someone already in the last shot on the same background walks from their old spot to the new one;
  //   anyone new to the shot steps in from the nearer side.
  // - The speaker leans toward whoever they're talking to as the line starts, then moves a pixel at a
  //   time with the speech, in a pattern that varies by line.
  // - Listeners breathe, out of step with each other, and flinch away from a [shouting] line.
  const prev = actions[i - 1];
  const sameSet = prev && prev.art === a.art && prev.kind !== 'split' && a.kind !== 'split';
  const beatNo = beat ? beats.indexOf(beat) : -1;
  const shouting = beatNo >= 0 && /^\[shouting\]/.test(video.beats[beatNo]?.say ?? '');
  const lineAge = beat ? Math.max(0, t - beat.start) : 0;
  const sprites = [...document.querySelectorAll('.sprite')];
  const xs = sprites.map(img => Number(img.dataset.x));
  const speakerX = xs[sprites.findIndex(img => img.dataset.key.split('_')[0] === speaking)];
  sprites.forEach((img, n) => {
    const key = img.dataset.key, who = key.split('_')[0], x = xs[n];
    const talking = who === speaking;
    let dx = 0, dy = 0;
    // Entrances: walk over from the last shot, or step in from the side.
    const before = sameSet ? (prev.chars ?? []).find(c => c.who.split('_')[0] === who) : null;
    const from = before ? (before.x ?? 264) : (a.kind === 'scene' || a.kind === 'outro') && a.freeze !== who && age < .5 ? x + (x < 264 ? -22 : 22) : x;
    const walk = clamp(step(age, 12) / (before ? .55 : .35));
    if (from !== x && walk < 1) {
      dx += Math.round((from - x) * (1 - easeOut(walk)));
      dy -= Math.floor(age * 8) % 2;
    }
    if (talking) {
      // Lean toward the listener (or the middle of the shot) as the line starts.
      const toward = Math.sign(((sprites.length > 1 ? xs.find((_, k) => k !== n) : 264) ?? 264) - x) || 1;
      const lean = lineAge < .5 ? Math.round(Math.sin(clamp(lineAge / .5) * Math.PI) * 3) : 0;
      dx += toward * lean;
      const pattern = [[0, -1, -1, 0, 0, 0, -1, 0], [0, 0, -1, -1, 0, -1, 0, 0], [-1, 0, 0, -1, -1, 0, 0, 0]][Math.max(0, beatNo) % 3];
      dy += pattern[Math.floor(t * 7) % 8];
      if (shouting && Math.floor(t * 7) % 8 === 2) dx += toward;
    } else {
      // Breathing, offset per character, and a flinch away from a shout.
      dy -= Math.floor(t * 1.6 + n * .7) % 2;
      if (shouting && speakerX !== undefined && lineAge < .45) {
        const away = Math.sign(x - speakerX) || 1;
        dx += away * Math.round(Math.sin(clamp(lineAge / .45) * Math.PI) * 4);
        dy -= lineAge < .12 ? 1 : 0;
      }
    }
    // Cut off by max_tokens: perfectly still, and drained of colour.
    const frozen = a.freeze === who;
    if (frozen) dx = dy = 0;
    img.style.translate = `${dx * S}px ${dy * S}px`;
    img.style.filter = frozen ? 'grayscale(1) brightness(1.15)' : talking || !speaking ? 'none' : 'brightness(.82)';
  });

  // Title slam: punches in, holds, then shrinks to a corner chip so the scene gets the screen back.
  const slam = document.querySelector('.slam:not(.outro)'), chip = document.querySelector('.chip');
  if (slam) {
    const sa = step(age, 30);
    const hold = Math.min(2.6, span - .4);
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
  const split = document.querySelector('.split');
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
