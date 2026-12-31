// Draws every Blood Short from its short.json alone. An animated Short's beats each name a `shot`: a clip in its clips/
// folder (shots.ts cuts them into out/frames/), or a list of [clip, seconds on screen (0: the rest of the beat), seconds into it to start, pixels to lift it clear of the code]. A
// beat without a `title` has none. The older kind, made of cut-outs, names its `title`, its `set` (art/<set>.jpg) and its `actors`,
// each [pose, x of its middle, height, flipped?]. A "code" action shows programs from "programs" (`lines`: only the
// first few so far); a refused one shows what its compiler said once the Short stamps it. render(t) says whether every
// program on screen `compiles` or `passes`: verify.ts has run them, so a stamp can't claim otherwise.
"use strict";
const ROOT = "../../../videos/blood/art/", $ = (id) => document.getElementById(id);
const clamp = (x) => Math.min(1, Math.max(0, x)), pop = (x) => 1 - Math.exp(-9 * x) * Math.cos(12 * x);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const HUE = { buffer: "#ff8b95", files: "#ffc94a", count: "#a9d4f5", ferrous: "#ffa45c" };
document.body.innerHTML = `<main><div id="amb" class="fill"></div><div id="room" class="fill"></div><div id="shade" class="fill"></div>
<div id="brand">BUFFER <b>THE VAMPIRE SLAYER</b></div><div id="title"></div><div id="code"></div><div id="stamp"></div>
<div id="subs"><div id="who"></div><div id="words"></div></div><div id="foot">DUNDER QUEST</div>
<section id="end" class="fill"><article><h1>DUNDER<br><em>QUEST</em></h1><p>Learn real code, free<br>in your browser.</p>
<nav><div>LIKE</div><div>SUBSCRIBE</div></nav><b>dunderquest.com</b><small>Lessons · quizzes · playgrounds<br>No sign-up</small></article></section></main><div id="loop" class="fill"></div>`;
const stage = document.querySelector("main");
let TL, RATIO = {};
const CUTS = [], PICTURES = {};
const picture = (clip, n) => PICTURES[`${clip}/${n}`] ??= new Promise((ok, no) => {
  const i = new Image(); i.decoding = "sync"; i.className = "film"; i.onload = () => ok(PICTURES[`${clip}/${n}`] = i); i.onerror = () => no(Error(`${clip} has no frame ${n}`));
  i.src = `out/frames/${clip}/${String(n + 1).padStart(4, "0")}.jpg`;
});

async function setup(tl) {
  TL = tl;
  for (const [i, beat] of tl.short.beats.entries()) if (beat.shot) {
    let at = tl.beats[i].start;
    if (i === 0) at = 0;
    const next = tl.beats[i + 1]?.start ?? tl.T;
    for (const [clip, secs, from = 0, lift = 0] of typeof beat.shot === "string" ? [[beat.shot]] : beat.shot) {
      const until = secs ? Math.min(next, at + secs) : next;
      CUTS.push({ clip, at, until, from, lift });
      at = until;
    }
  }
  if (CUTS.length) {
    const count = await new Promise((ok) => { const s = document.createElement("script"); s.src = "out/frames/index.js"; s.onload = () => ok(window.FRAMES); document.head.append(s); });
    await Promise.all(CUTS.flatMap((c) => {
      c.frames = count[c.clip];
      if (!c.frames) throw Error(`no clip called ${c.clip}`);
      return Array.from({ length: Math.min(c.frames, Math.ceil((c.from + (c.until - c.at) * tl.short.tempo) * 24) + 2) }, (_, n) => picture(c.clip, n));
    }));
    document.body.className = "film";
    render(0);
    $("loop").append(stage.cloneNode(true));
    await Promise.all(["400 100px Title", "900 70px Libre", "800 40px Libre", "700 28px Code"].map((f) => document.fonts.load(f)));
    return;
  }
  const names = new Set(tl.short.beats.flatMap((b) => [`${b.set}.jpg`, `amb_${b.set}.jpg`, ...b.actors.map((a) => `${a[0]}.webp`)]));
  await Promise.all([...names].map(async (n) => { const i = new Image(); i.src = ROOT + n; await i.decode(); RATIO[n] = i.width / i.height; }));
  await Promise.all(["400 100px Title", "900 70px Libre", "800 40px Libre", "700 28px Code"].map((f) => document.fonts.load(f)));
  render(0);
  $("loop").append(stage.cloneNode(true));
}

const TOKEN = /("(?:[^"\\]|\\.)*")|('[a-z]+\b)|\b(fn|let|if|else|move|needs|provide|test|assert|view|clone|drop)\b|(\b[a-z_]+!?)(?=\()|\b(\d+)\b/g;
function paint(line, marks) {
  // Colour the words, then lay each mark behind the characters it names.
  const cls = Array(line.length).fill(""), lit = Array(line.length).fill(false);
  for (const m of line.matchAll(TOKEN)) cls.fill(m[1] ? "s" : m[2] ? "l" : m[3] ? "k" : m[4] ? "f" : "n", m.index, m.index + m[0].length);
  for (const mark of marks) for (let i = line.indexOf(mark); i >= 0; i = line.indexOf(mark, i + 1)) lit.fill(true, i, i + mark.length);
  let html = "", i = 0;
  while (i < line.length) {
    let j = i; while (j < line.length && cls[j] === cls[i] && lit[j] === lit[i]) j++;
    const word = `<span class="${cls[i]}">${esc(line.slice(i, j))}</span>`;
    html += lit[i] ? `<mark>${word}</mark>` : word;
    i = j;
  }
  return html.replaceAll("</mark><mark>", "");
}

function card(name, at, shown, stamped, typing, most) {
  const p = TL.short.programs[name];
  const rows = p.lines.map((line, i) => {
    if (i >= shown) return `<div></div>`;
    const cut = i < typing.from ? line.length : Math.ceil(line.length * clamp((at - typing.t - (i - typing.from) * 0.12) / 0.4));
    return `<div class="${stamped && p.hot?.includes(i) ? "hot" : ""}">${paint(line.slice(0, cut), cut === line.length ? p.mark ?? [] : [])}</div>`;
  }).join("");
  // As big as its longest line allows: a character is 0.6 of the size, and a card has room for 850 px of them.
  const size = Math.min(most, Math.floor(850 / (0.6 * Math.max(...p.lines.map((l) => l.length)))));
  const tool = p.lang === "rust" ? "RUST" : p.lang === "c" ? "C" : `BLOOD v${TL.short.blood}`;
  const said = !stamped ? "" : p.refused ? `<b>${p.refused.code}</b><br>${esc(p.refused.message)}` : p.tests ? `<b>blood test</b> ${p.tests}` : p.prints ? `<b>prints</b> ${esc(p.prints)}` : "";
  return `<div class="card ${stamped ? (p.refused ? "bad" : "good") : ""}"><div class="bar"><span>${tool}</span><span>${stamped ? (p.refused ? "REFUSED" : p.tests ? "PASSED" : "COMPILES") : ""}</span></div><div class="src" style="font-size:${size}px">${rows}</div>${said ? `<div class="says">${said}</div>` : ""}</div>`;
}

function render(t) {
  $("loop").style.opacity = clamp((t - TL.T + 0.4) / 0.37);
  const n = Math.max(0, TL.beats.findLastIndex((b) => b.start <= t)), beat = TL.beats[n], script = TL.short.beats[n], d = Math.max(0, t - beat.start);
  const end = TL.actions.find((a) => a.kind === "end"), over = t >= end.t;

  // The set, drifting, with a push in on every cut; actors bounce in and the one talking moves.
  const cut = CUTS.findLast((c) => c.at <= t);
  if (cut) {
    const n = Math.min(cut.frames - 1, Math.floor((cut.from + (t - cut.at) * TL.short.tempo) * 24)), img = PICTURES[`${cut.clip}/${n}`];
    if (img && $("room").firstChild !== img) $("room").replaceChildren(img);
    if (img) img.style.top = `${-cut.lift}px`;
  } else {
  $("amb").style.backgroundImage = `url(${ROOT}amb_${script.set}.jpg)`;
  $("room").innerHTML = `<div class="set" style="background-image:url(${ROOT}${script.set}.jpg);transform:scale(${1.05 + 0.05 * Math.exp(-4 * d) + 0.02 * Math.sin(t * 0.7)}) translateX(${12 * Math.sin(t * 0.5)}px)"></div>`
    + script.actors.map(([pose, x, height, flip], i) => {
      const talks = pose.startsWith(beat.who) && t < beat.end, w = height * RATIO[`${pose}.webp`];
      const bob = talks ? 7 * Math.abs(Math.sin(t * 9)) : 0, lean = talks ? 1.6 * Math.sin(t * 6) : 0.5 * Math.sin(t * 2 + i);
      return `<img src="${ROOT}${pose}.webp" style="left:${x - w / 2 + (x < 540 ? -1 : 1) * 90 * Math.exp(-11 * d)}px;top:${300 - bob}px;height:${height}px;transform:rotate(${lean}deg) scale(${flip ? -1 : 1},1) scale(${0.97 + 0.03 * pop(d)})">`;
    }).join("");
  }

  $("end").style.display = over ? "block" : "none";
  for (const id of ["brand", "title", "code", "subs", "foot"]) $(id).style.visibility = over ? "hidden" : "visible";
  $("stamp").style.display = "none";
  if (over) { $("end").querySelector("article").style.transform = `scale(${0.88 + 0.12 * pop(t - end.t)})`; return {}; }

  const title = $("title");
  title.innerHTML = script.title ?? ""; title.style.fontSize = "150px"; title.style.transform = "none";
  const range = document.createRange(), width = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect().width; };
  const wide = width(title); if (wide > 810) title.style.fontSize = `${(150 * 810) / wide}px`;
  title.style.transform = `scale(${n ? 0.85 + 0.15 * pop(d) : 1})`;

  // The code stays up while the beats that follow are about it: until a beat with a "cue" and no code.
  const past = TL.actions.filter((a) => a.t <= t), last = past.findLastIndex((a) => a.kind === "code"), cleared = past.findLastIndex((a) => a.kind === "cue");
  let state = {};
  $("code").innerHTML = "";
  if (last > cleared) {
    const show = past[last], stamp = past.slice(last).findLast((a) => a.kind === "stamp"), programs = show.show.map((p) => TL.short.programs[p]);
    const before = past.slice(cleared + 1, last).findLast((a) => a.kind === "code" && a.show.join() === show.show.join());
    const typing = { t: show.t, from: before?.lines ?? 0 };
    $("code").innerHTML = show.show.map((p) => card(p, t, show.lines ?? 99, !!stamp, typing, show.show.length > 1 ? 31 : 38)).join("");
    const whole = !show.lines;
    state = { compiles: whole && programs.every((p) => !p.refused), passes: whole && programs.every((p) => !p.refused && p.tests) };
    if (stamp && t - stamp.t < 1.7) {
      const el = $("stamp"), k = t - stamp.t;
      el.style.display = "block"; el.className = `${stamp.ok ? "good" : "bad"} ${show.show.length > 1 ? "two" : ""}`; el.textContent = stamp.text;
      el.style.top = `${$("code").offsetTop - el.offsetHeight - 22}px`;
      if (cut) el.style.top = `${$("code").offsetTop - el.offsetHeight * 0.55}px`;
      el.style.opacity = clamp((1.7 - k) / 0.2);
      el.style.transform = `translateX(-50%) rotate(-4deg) scale(${1 + 0.9 * Math.exp(-22 * k)})`;
    }
  }

  // Captions, a few words at a time.
  if (cut) $("subs").style.opacity = clamp((beat.end + 0.7 - t) / 0.15);
  $("who").textContent = TL.cast[beat.who].name; $("who").style.background = HUE[beat.who];
  const words = (beat.sentences.findLast((s) => t >= s.start) ?? beat.sentences[0]).words, now = Math.max(0, words.findLastIndex((w) => t >= w.start));
  const size = Math.ceil(words.length / Math.ceil(words.length / 5)), from = Math.floor(now / size) * size, box = $("words");
  box.innerHTML = words.slice(from, from + size).map((w, i) => `<span style="color:${from + i === now ? HUE[beat.who] : "#fff"}">${esc(w.text)}</span>`).join(" ");
  let font = 70;
  for (box.style.fontSize = "70px"; box.offsetHeight > 165 || box.scrollWidth > 900; box.style.fontSize = `${--font}px`) if (font < 46) throw Error(`caption too long: ${box.innerText}`);

  for (const el of document.querySelectorAll("main .src div, main .says, main #title, main #words, main .bar")) {
    if (!el.textContent) continue;
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.left < 20 || r.right > 940 || r.bottom > 1650) throw Error(`out of its place at ${t.toFixed(2)}: ${el.textContent} ${JSON.stringify(r)}`);
    if (el.parentElement.className === "src" && r.right > 916) throw Error(`a line of code is too long for its card: ${el.textContent} (${r.right})`);
  }
  if ($("code").innerHTML && $("code").offsetTop < 470) throw Error(`the code is too tall at ${t.toFixed(2)}`);
  return state;
}
