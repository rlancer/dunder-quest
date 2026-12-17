// Shared deterministic stage for Hosting Nightmares. The renderer supplies the timeline and calls
// render(t) for every frame; everything that moves is computed from t alone (no CSS transitions or
// keyframes), so any frame renders the same on any worker.
//
// The picture is pixel art on a 480x270 grid shown at 4x: backgrounds are 528x297 so the camera can
// pan, and the cast are separate sprites, so whoever is speaking bobs while the others breathe.
// Motion is stepped at 12 fps, like the games it borrows its look from.
const el = id => document.getElementById(id);
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const S = 4, VIEW_W = 480, VIEW_H = 270, BG_W = 528, BG_H = 297, FLOOR = 282;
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
      ${sprites.map(([key, x]) => sprite(art, key, x, 1, false, 0)).join('')}</div>
    <div class="thumb"><div class="label">HOSTING COURSE &nbsp; / &nbsp; EPISODE ${video.episode}</div>
    <h1>${esc(top)}<br><em>${esc(bottom)}</em></h1>
    <strong>${esc(tag)}</strong><footer>DUNDER QUEST</footer></div>`;
};

window.setup = async tl => {
  timeline = tl;
  await loadArt(tl.art);
  render(0);
};

function sprite(art, key, x, scale = 1, flip = false, lift = 0, extra = '') {
  const [w, h] = dims[key] ?? [100, 150];
  const k = S * scale;
  const left = Math.round(x - w * scale / 2) * S;
  const top = (FLOOR - Math.round(h * scale) - lift) * S;
  return `<img class="sprite" data-key="${key}" src="${art[key]}" style="left:${left}px;top:${top}px;width:${w*k}px;height:${h*k}px;${flip ? 'transform:scaleX(-1);' : ''}${extra}">`;
}

function highlight(line) {
  const parts = line.split(/("[^"]*"|'[^']*'|`[^`]*`|\b(?:const|function|async|await|return|if|new|export|default|null|true|false|npm|git|npx|ls|cat)\b|\b\d{3}\b)/g);
  return parts.map((part,i) => i%2 ? `<span class="${/^["'`]/.test(part)?'string':/^\d/.test(part)?'number':'keyword'}">${esc(part)}</span>` : esc(part)).join('');
}
// Largest font (38px down to 17px) at which the card fits, wrapping long lines.
function fit(code, height, width) {
  for (let size = 38; size > 17; size--) {
    const per = Math.floor(width / (size * .6));
    const rows = code.reduce((n, line) => n + Math.max(1, Math.ceil(line.length / per)), 0);
    if (rows * size * 1.26 <= height) return size;
  }
  return 17;
}

// Rain for the street: fixed drops whose positions depend only on t.
const DROPS = Array.from({length: 70}, (_, i) => [(i * 137.5) % VIEW_W, (i * 71.3) % VIEW_H, 150 + (i * 37) % 90]);
function rain(t) {
  const s = step(t, 15);
  return DROPS.map(([x, y, v]) => {
    const yy = (y + s * v) % (VIEW_H + 20) - 10;
    const xx = (x - s * v * .18 + VIEW_W * 4) % VIEW_W;
    return `<i class="drop" style="left:${Math.round(xx)*S}px;top:${Math.round(yy)*S}px"></i>`;
  }).join('');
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
      ${chars.map(c => sprite(art, c.who, c.x ?? 264, c.scale ?? 1, c.flip, c.lift ?? 0)).join('')}</div>
      ${a.art === 'street' ? '<div id="rain"></div>' : ''}</div>`;
  }
  if (kind === 'scene' && a.heading) {
    html += `<div class="slam"><b>HOSTING NIGHTMARES &nbsp; / &nbsp; EPISODE ${video.episode}</b><h2>${esc(a.heading)}</h2>${a.detail ? `<p>${esc(a.detail)}</p>` : ''}</div>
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
        ${who ? sprite(art, who.who, 170, who.scale ?? 1, who.flip, 0) : ''}</div></div>
        <h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p></div>
      <section><header>${esc(lang)} &nbsp; / &nbsp; ${esc(title)}</header>
      <pre style="font-size:${size}px">${code.map((line, n) => `<div class="${[].concat(a.focus ?? []).includes(n+1) ? 'current' : ''}">${highlight(line) || ' '}</div>`).join('')}</pre></section></div>`;
  }
  if (kind === 'diagram') {
    html += `<div class="diagram"><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
      <div class="columns">${a.columns.map(([key, value, note]) => `<section><b>${esc(key)}</b><h3>${esc(value)}</h3><p>${esc(note)}</p></section>`).join('')}</div></div>`;
  }
  if (kind === 'outro') {
    html += `<div class="slam outro"><b>NEXT TIME ON HOSTING NIGHTMARES</b><h2>${esc(a.heading)}</h2><p>${esc(a.detail ?? '')}</p>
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
    world.style.transform = `translate(${(-pan + sx) * S}px,${(-14 + sy) * S}px)`;
    if (a.zoom !== undefined) {
      const c = (a.chars ?? [])[a.zoom];
      const z = 1 + .55 * easeOut(age / .22);
      const fx = ((c?.x ?? 264) - pan) * S, fy = (FLOOR - 120 - 14) * S;
      cam.style.transformOrigin = `${fx}px ${fy}px`;
      cam.style.transform = `scale(${z.toFixed(3)})`;
    }
    const r = el('rain');
    if (r) r.innerHTML = rain(t);
  }

  // Cast: the speaker bobs at 12 fps, everyone else breathes; a hop when the shot cuts in.
  for (const img of document.querySelectorAll('.sprite')) {
    const key = img.dataset.key, who = key.split('_')[0];
    const talking = who === speaking;
    const bob = talking ? [0, -2, -3, -1][Math.floor(t * 10) % 4] : [0, -1][Math.floor(t * 2.2) % 2];
    const hop = age < .3 ? -Math.round(Math.sin((age / .3) * Math.PI) * 6) : 0;
    const flash = key === 'meter_alarm' && Math.floor(t * 4) % 2 ? 'brightness(1.35) saturate(1.4)' : '';
    img.style.translate = `0 ${(bob + hop) * S}px`;
    img.style.filter = `${talking || !speaking ? '' : 'brightness(.82)'} ${flash}`.trim() || 'none';
  }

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
    if (mini) mini.style.transform = `scale(.5) translate(${-Math.round(30 + 24 * clamp(step(age) / Math.max(1, span))) * S}px,${-(FLOOR - 192) * S}px)`;
  }

  // Diagram columns pop in one after another.
  document.querySelectorAll('.diagram section').forEach((s, n) => {
    const k = backOut((step(age, 30) - .25 - n * .3) / .22);
    s.style.transform = `scale(${Math.max(0, k).toFixed(3)})`;
    s.style.opacity = k > 0 ? '1' : '0';
  });
  const dh = document.querySelector('.diagram>h2');
  if (dh) dh.style.transform = `scale(${(1.6 - .6 * backOut(step(age, 30) / .25)).toFixed(3)})`;

  const chapter = chapters.findLastIndex(c => c.seconds <= t);
  el('hud').innerHTML = `<b>HOSTING NIGHTMARES &nbsp; / &nbsp; EPISODE ${video.episode}</b>
    <span>${esc(chapters[Math.max(0, chapter)].title)}</span><div class="meter">${chapters.map((_, n) => `<i class="${n <= chapter ? 'lit' : ''}"></i>`).join('')}</div>`;

  if (!beat) { el('caption').innerHTML = ''; return; }
  const words = (beat.sentences.findLast(s => s.start <= t) || beat.sentences[0]).words;
  const active = Math.max(0, words.findLastIndex(w => w.start <= t));
  // Break long sentences into short, stable groups before highlighting the spoken word.
  let start = 0, end = 0;
  while (end <= active) {
    start = end;
    let n = 0;
    while (end < words.length && n + words[end].text.length < 51) n += words[end++].text.length + 1;
    if (start === end) end++;
  }
  el('caption').className = beat.who;
  el('caption').innerHTML = `<b>${esc(cast[beat.who].name)}</b><span>${words.slice(start, end).map((w, n) => n + start === active ? `<em>${esc(w.text)}</em>` : esc(w.text)).join(' ')}</span>`;
};
