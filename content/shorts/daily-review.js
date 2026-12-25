// Draws every Short made from a daily code review (content/daily/reviews.ts).
// Such a Short's page.html only loads this and daily-review.css; everything
// else is in its short.json: the review's id, the code (`programs.bug`, and
// `programs.fix` unless the AI was right), the examples with what each version
// returns, `marks` (the part of the code to light up) and `stage` (the scene).
// A browser can't run Python or SQL, so the answers come from short.json and
// the Short's verify.ts (daily-review.ts) proves them before a frame is drawn.
//
// The order of play: `task`, `ask`, `count` 3 2 1 0, `result` for each row, a
// stamp ("C IS WRONG", or "D. IT WORKS"), `mark`, `fix`, the results again, and
// "ALL THREE RIGHT". content/shorts/README.md says how to make one.
//
// `"sticker": true` leaves STICKER (below) empty on every frame, for a YouTube
// quiz sticker added by hand in the app. A sticker has two answers, so the
// question is "does it work?", the examples have no letters, and there's no D.
"use strict";
document.body.innerHTML = `<img class="amb" alt=""><div id="wash"></div>
  <div id="hook"><div class="small"></div><div class="big"></div></div>
  <div id="strip">
    <img id="bg" alt=""><img id="mid" alt="">
    <div id="left" class="actor"></div><div id="right" class="actor"></div>
    <div id="scrim"></div>
    <div id="count"></div><div id="stamp"></div>
    <div id="subs"><div id="who"></div><div id="words"></div></div>
  </div>
  <div id="task" class="panel"><div class="head">WHAT IT SHOULD DO</div><p></p></div>
  <div id="code" class="panel"><div class="head"></div><div id="lines"></div></div>
  <div id="ex" class="panel"><div class="head">WHICH EXAMPLE IS WRONG?</div><table id="rows"></table></div>
  <div id="foot">DUNDERQUEST.COM/DAILY</div>
  <div id="end">
    <img class="amb" alt=""><div class="vig" style="left:0;right:0"></div>
    <div class="eyebrow"></div><div class="name"></div><div class="tag"></div>
    <div class="url"><span></span></div><div class="sub"></div>
    <div class="cta">
      <span class="btn" style="background:#fff;color:#000"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 20h4V9H2v11zm20-10c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 7.59 6.59C7.22 6.95 7 7.45 7 8v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1z"/></svg>LIKE</span>
      <span class="btn" style="background:#e62117;color:#fff"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>SUBSCRIBE</span>
    </div>
    <div id="end-left" class="actor"></div><div id="end-right" class="actor"></div>
  </div>`;

const $ = (id) => document.getElementById(id);
const LOOP = 0.4;
const STICKER = { top: 172, bottom: 432 }; // the room for the sticker, right across the frame
const FLOOR = 412;             // where the cast stand, in the scene
const CODE_TOP = 1070, BOTTOM = 1650, GAP = 14;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const up = (p) => "../../../../" + p;
/** Each character: a frame's size in the sheet, how much bigger it's drawn, the
    frames for talking and jumping, which way it faces, and its name tab's colour. */
const CAST = {
  squire: { w: 16, h: 24, k: 11, talk: 0, tint: "#ff8278" },
  tom: { w: 18, h: 28, k: 11, flicker: true, tint: "#ffb852" },
  clive: { w: 16, h: 24, k: 12, talk: 5, jump: 3, side: 1, tint: "#75a8fa" },
  jazz: { w: 16, h: 24, k: 12, talk: 5, jump: 3, side: 1, tint: "#ff8278" },
  lt: { w: 64, h: 128, k: 2.5, talk: 1, side: 1, tint: "#e8cf96" },
  sloane: { w: 64, h: 128, k: 2.5, talk: 1, side: 1, tint: "#5fd0c8" },
  brandt: { w: 64, h: 128, k: 2.5, talk: 1, side: 1, tint: "#c39bff" },
};
const KEYWORDS = {
  javascript: "const|for|function|in|let|new|of|return|if",
  python: "and|def|else|for|if|in|is|lambda|not|or|return",
  sql: "AND|AS|BETWEEN|BY|COUNT|DESC|DISTINCT|ESCAPE|FROM|IS|JOIN|LIKE|LIMIT|MAX|NOT|ON|OR|ORDER|SELECT|SUM|AVG|COALESCE|WHERE",
};
let TL, SHORT, SIDES;

function setup(tl) {
  TL = tl; SHORT = tl.short;
  const q = (sel, text) => { document.querySelector(sel).textContent = text; };
  q("#hook .small", SHORT.hook.small);
  document.querySelector("#hook .big").innerHTML = SHORT.hook.big.map(esc).join("<br>");
  q("#task p", SHORT.task);
  document.body.classList.toggle("sticker", !!SHORT.sticker);
  const [front, end] = document.querySelectorAll(".amb");
  front.src = SHORT.stage.ambient; end.src = SHORT.stage.endAmbient;
  $("bg").src = tl.background; $("bg").style.cssText = SHORT.stage.bg;
  if (SHORT.stage.mid) { $("mid").src = up(SHORT.stage.mid); $("mid").style.cssText = SHORT.stage.midStyle; } else $("mid").remove();
  SIDES = Object.keys(SHORT.cast);
  ["left", "right"].forEach((side, i) => {
    const c = CAST[SIDES[i]];
    for (const [el, x, floor] of [[$(side), SHORT.sticker ? (i ? 880 : 136) : i ? 690 : 310, FLOOR], [$("end-" + side), i ? 640 : 420, 1625]]) {
      el.style.width = c.w * c.k + "px"; el.style.height = c.h * c.k + "px";
      el.style.left = x - c.w * c.k / 2 + "px"; el.style.right = "auto";
      el.style.top = floor - c.h * c.k + "px";
      el.style.backgroundImage = `url("${tl.cast[SIDES[i]].sprite}")`;
      el.style.backgroundSize = `auto ${c.h * c.k}px`;
      if (i && c.side) el.style.transform = "scaleX(-1)";
    }
  });
  q("#end .eyebrow", SHORT.endCard.eyebrow);
  document.querySelector("#end .name").innerHTML = SHORT.endCard.name.map(esc).join("<br>");
  q("#end .tag", tl.tagline); q("#end .url span", tl.url); q("#end .sub", SHORT.endCard.sub);
  return Promise.all([document.fonts.load('900 40px "Franklin"'), ...[...document.images].map((i) => i.decode())]).then(layout);
}

/** Size the code to its panel, and the examples to what's left. */
let codeSize = {}, codeLines = 0, exSize = 0;
function layout() {
  for (const [name, lines] of Object.entries(SHORT.programs)) {
    codeSize[name] = Math.min(48, Math.floor(850 / (Math.max(...lines.map((l) => l.length)) * 0.603)));
    codeLines = Math.max(codeLines, lines.length);
  }
  const lh = Math.min(62, Math.max(36, Math.floor(216 / codeLines)));
  const height = 46 + 8 + 12 + codeLines * lh;
  $("code").style.height = height + "px"; $("lines").style.lineHeight = lh + "px";
  $("ex").style.top = CODE_TOP + height + GAP + "px";
  $("ex").style.height = BOTTOM - CODE_TOP - height - GAP + "px";
  // The widest the rows ever get: every result showing.
  for (exSize = 36; exSize > 20; exSize -= 0.5) {
    $("rows").style.width = "auto";
    const fits = Object.keys(SHORT.programs).every((p) => { rows(p, [0, 1, 2]); return $("rows").getBoundingClientRect().width <= 898; });
    if (fits) break;
  }
  if (exSize <= 20) throw new Error("the examples are too long to read");
  $("rows").style.width = "";
}

const seen = (e, p) => `<small>got</small> <i>${esc(e[p])}</i> ${e[p] === e.want ? "✓" : "✗"}`;
function rows(program, shown) {
  const all = SHORT.examples.every((e, i) => shown.includes(i) && e[program] === e.want);
  $("rows").style.fontSize = exSize + "px";
  // Hidden results keep their room, so nothing moves when they appear.
  $("rows").innerHTML = SHORT.examples.map((e, i) => {
    const on = shown.includes(i);
    return `<tr class="${on ? (e[program] === e.want ? "right" : "wrong") : ""}">${SHORT.sticker ? "" : `<td><b>${"ABC"[i]}</b></td>`}<td class="call">${esc(e.call)}</td>`
      + `<td class="want"><small>should return</small> <i>${esc(e.want)}</i></td><td class="got" style="visibility:${on ? "visible" : "hidden"}">${seen(e, program)}</td></tr>`;
  }).join("") + (SHORT.sticker ? "" : `<tr class="${all && program === "bug" ? "right" : ""}"><td><b>D</b></td><td colspan="3">None. It gets all three right.</td></tr>`);
}

function colour(line, mark, cls) {
  const re = new RegExp(`("[^"]*"|'[^']*')|\\b(${KEYWORDS[SHORT.language]})\\b|\\b(\\d+)\\b`, "g");
  const paint = (s) => { let out = "", last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(s))) { out += esc(s.slice(last, m.index)) + `<span class="${m[1] ? "str" : m[2] ? "kw" : "num"}">${esc(m[0])}</span>`; last = re.lastIndex; }
    return out + esc(s.slice(last)); };
  const at = mark ? line.indexOf(mark) : -1;
  return at < 0 ? paint(line) : paint(line.slice(0, at)) + `<span class="op ${cls}">${esc(mark)}</span>` + paint(line.slice(at + mark.length));
}

function render(t) {
  const looping = t > TL.T - LOOP;
  const at = looping ? 0 : t;
  let program = "bug", marked = false, count = null, stamp = null, task = null, jump = null, shown = [];
  for (const a of TL.actions) {
    if (a.t > at) break;
    if (a.kind === "task") task = a.t;
    if (a.kind === "count") count = a;
    if (a.kind === "result") shown.push(a.row);
    if (a.kind === "mark") marked = true;
    if (a.kind === "fix") { program = "fix"; marked = true; shown = []; }
    if (a.kind === "jump" && at - a.t < a.dur) jump = a;
    if (a.kind === "stamp" && at - a.t < 1.5) stamp = a;
  }
  const works = !SHORT.programs.fix;

  // The panels.
  document.querySelector("#code .head").textContent = program === "bug" ? "WHAT THE AI WROTE" : "THE FIX";
  $("lines").style.fontSize = codeSize[program] + "px";
  $("lines").innerHTML = SHORT.programs[program].map((l) =>
    `<div class="ln">${colour(l, marked && SHORT.marks[program], program === "fix" || works ? "good" : "bad")}</div>`).join("");
  if (marked && !$("lines").querySelector(".op")) throw new Error(`nothing to mark: ${SHORT.marks[program]}`);
  $("task").classList.toggle("lit", task !== null && at - task < 3.4);
  document.querySelector("#ex .head").textContent = (program === "fix" ? "EVERY EXAMPLE, RUN AGAIN" : SHORT.sticker ? "THREE EXAMPLES" : "WHICH EXAMPLE IS WRONG?")
    + (SHORT.table ? `  ·  ROWS IN ${SHORT.table}` : "");
  const head = document.querySelector("#ex .head");
  for (let size = 25; head.style.fontSize = size + "px", head.scrollWidth > head.clientWidth; size--) if (size < 18) throw new Error("the table's name is too long");
  rows(program, shown);

  // The scene.
  let beat = TL.beats[0];
  for (const b of TL.beats) if (b.start <= at) beat = b;
  const talking = at >= beat.start && at < beat.end;
  ["left", "right"].forEach((side, i) => {
    const who = SIDES[i], c = CAST[who], el = $(side);
    const mine = talking && beat.who === who;
    const leap = jump && jump.who === who;
    const hop = leap ? Math.sin(Math.PI * (at - jump.t) / jump.dur) * 60 : mine ? Math.abs(Math.sin(at * 11)) * 7 : 0;
    const frame = c.flicker ? Math.floor(at * 4) % 2 : leap && c.jump ? c.jump : mine && Math.floor(at * 2.5) % 2 ? c.talk : 0;
    el.style.top = FLOOR - c.h * c.k - hop + "px";
    el.style.backgroundPosition = `${-frame * c.w * c.k}px 0`;
  });
  const ticking = count && count.n > 0;
  $("count").style.opacity = ticking ? 1 : 0;
  if (ticking) {
    $("count").textContent = count.n;
    $("count").style.transform = `scale(${1.35 - 0.35 * ease((at - count.t) / 0.2)})`;
  }
  const st = $("stamp");
  st.style.opacity = stamp ? 1 - clamp((at - stamp.t - 1.25) / 0.25) : 0;
  if (stamp) {
    st.textContent = stamp.text; st.className = stamp.tone;
    st.style.transform = `translate(-50%, -50%) rotate(-2deg) scale(${1.8 - 0.8 * clamp((at - stamp.t) / 0.1)})`;
  }

  // The captions.
  let sentence = beat.sentences[0];
  for (const x of beat.sentences) if (x.start <= at) sentence = x;
  const said = sentence.words.filter((w) => w.start <= at).length;
  $("who").textContent = SHORT.cast[beat.who].name.toUpperCase();
  $("who").style.background = CAST[beat.who].tint;
  $("words").innerHTML = sentence.words.map((w, i) =>
    `<span class="${i >= said ? "later" : i === said - 1 && at < sentence.end ? "now" : ""}">${esc(w.text)}</span>`).join(" ");

  // The end card, and the loop back to the first frame.
  const end = TL.actions.find((a) => a.kind === "end");
  let e = t >= end.t ? ease((t - end.t) / 0.3) : 0;
  if (looping) e = 1 - clamp((t - (TL.T - LOOP)) / LOOP);
  $("end").style.opacity = e;
  ["left", "right"].forEach((side, i) => {
    const c = CAST[SIDES[i]];
    const frame = c.flicker ? Math.floor(t * 4) % 2 : beat.who === SIDES[i] && Math.floor(t * 2.5) % 2 ? c.talk : 0;
    $("end-" + side).style.backgroundPosition = `${-frame * c.w * c.k}px 0`;
  });

  // Nothing may leave its panel, or reach YouTube's buttons.
  if (document.querySelector("#rows i") && [...document.querySelectorAll("#rows .call")].some((el, i) => el.innerText !== SHORT.examples[i].call)) throw new Error("an example isn't drawn as it's written");
  for (const panel of ["task", "code", "ex"]) {
    const el = $(panel);
    if (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) throw new Error(`#${panel} runs out of its panel at ${t.toFixed(2)}`);
  }
  if (SHORT.sticker) for (const el of document.querySelectorAll(e > 0 ? "#end > div:not(.vig)" : "#hook > div, #strip")) {
    const r = el.getBoundingClientRect();
    if (r.top < STICKER.bottom && r.bottom > STICKER.top) throw new Error(`#${el.id || el.className} is where the sticker goes at ${t.toFixed(2)}`);
  }
  if ($("words").getBoundingClientRect().height > 112) throw new Error(`three lines of caption at ${t.toFixed(2)}: ${sentence.words.map((w) => w.text).join(" ")}`);

  const right = SHORT.examples.map((x) => x[program] === x.want);
  const all = right.every((_, i) => shown.includes(i));
  return {
    program, shown,
    foundIt: program === "bug" && all && right.filter((x) => !x).length === 1 && (!stamp || stamp.text === (SHORT.sticker ? "NO, IT DOESN'T" : `${"ABC"[right.indexOf(false)]} IS WRONG`)),
    allRight: (works || program === "fix") && all && right.every(Boolean),
  };
}
