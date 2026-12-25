// Curb Your Oxidation's page at /curb/, its play page's tags, and its
// trailer's facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, CURB, CURB_TRAILER_ID, Json, QUEST_PAGE, REPO, RESUME_JS, SITE, SITE_URL, WORDMARK, esc, headTags, otherGames, read, rep, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { pyJson } from "../dunder-quest/page.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";
import { NUMBER, W } from "../flatmates/page.ts";

// Curb Your Oxidation's trailer (games/curb/trailer/). The chapters are the
// ones `make_trailer.py` writes to `recut.log`.
export const CURB_YOUTUBE_TITLE = "Curb Your Oxidation – Learn Rust, One Petty Dispute at a Time | Official Trailer";
export const CURB_YOUTUBE_DESCRIPTION = `The borrow checker is the unwritten social contract.

Curb Your Oxidation is a free pixel-art game that teaches Rust. Barry Danvers, a semi-retired TV writer on the Westside of LA, lives by rules nobody else has heard of, and every petty dispute he gets into is settled by a plan: a short Rust program on his yellow legal pad. He plays it through in his head first, the way rustc reads your whole program before anything runs. Break the rules and Sharon bursts in at the exact line with the real rustc error, and an opinion about it. Get it right and the scene plays out, one println! at a time.

▶ Play free in your browser: ${SITE_URL}curb/play/
▶ The ten episodes and their plans: ${SITE_URL}curb/
▶ Prefer Python? Dunder Quest: ${SITE_URL}
▶ Or JavaScript? Flatmates.js: ${SITE_URL}flatmates/
▶ Or Git? Prince of Versions: ${SITE_URL}prince/

What's inside
• 10 episodes, 10 pieces of Rust: let and mut, functions, ownership and moves, borrowing, &mut, structs and methods, enums and Option, Result and ?, Vec and loops, lifetimes
• Real rustc error codes, from E0382 to E0597, delivered by Sharon
• Every plan compiled with the real rustc, in every combination of its blanks
• A second latte, the last shrimp, a regifted candle, and a houseguest who said one night
• Keyboard, gamepad or touch. No signup.

How it was made
Opus 5.5 built the game: every line of Godot code, a small Rust checker written in GDScript, the cast painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. Image and music models made the backdrops and soundtrack. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/curb

0:00 Barry has rules
0:24 The season, the panic, the squint
0:44 Freeze frames

An homage to a certain LA cringe-comedy series. The names, lines and music are original, not the show's own; it isn't affiliated with or endorsed by anyone who made it.

#rust #rustlang #learnrust #indiegame #pixelart #godot #codinggame`;
export const CURB_YOUTUBE_TAGS = "learn rust, rust for beginners, rustlang, borrow checker, coding game, educational game, "
  + "pixel art, indie game, godot, sitcom, curb your oxidation, dunder quest";
export const CURB_THUMB_ALT = GAMES.curb.trailer.thumbAlt;

export const CURB_ALT = GAMES.curb.ogAlt;
export const CURB_DESC = "Curb Your Oxidation, a Dunder Quest game that teaches Rust: the borrow checker is the unwritten "
  + "social contract, and every petty dispute is settled by a Rust program. Play it free in your browser.";

/** The same tags for Curb Your Oxidation, the Rust game in curb/, which
 * Godot exports to curb/play/index.html. */
export function tagCurbPage(index: string): void {
  const desc = "Play Curb Your Oxidation, the Dunder Quest game that teaches Rust, right in your browser.";
  tagGamePage(index, "Play Curb Your Oxidation · Dunder Quest", desc, "curb/play/", "curb.png", CURB_ALT, "curb");
}

// Curb Your Oxidation's own page at /curb/: black title cards in heavy Franklin Gothic
// on a bright Westside page. Everything about the season comes from
// `curb/data/scenes.json`, the data the game plays, and every pad answers
// from `site/curb_cases.json`, the in-game checker's verdict on each
// combination of blanks (both made by `site/curb_art.py`, which also copies
// the art).
export const CURB_RS_KEYWORDS = new Set(["fn", "let", "mut", "match", "if", "else", "for", "in", "impl", "struct", "enum", "self",
  "Self", "return", "pub", "use", "while", "loop", "as", "ref", "move", "true", "false"]);
export const CURB_RS_TYPES = new Set(["i32", "i64", "u32", "usize", "f64", "bool", "str", "String", "Vec", "Option", "Result",
  "Some", "None", "Ok", "Err"]);
export const CURB_TOKEN = new RegExp(String.raw`(?<c>//[^\n]*)|(?<s>"(?:\\.|[^"\\])*")|(?<l>'[a-z_]+(?!${W})(?!'))`
  + String.raw`|(?<n>${NUMBER})|(?<w>[A-Za-z_]${W}*)(?<bang>!)?(?<call>\s*\()?`, "gu");
// The cast on the page, in the order they're introduced.
export const CURB_CAST = ["barry", "gil", "sharon", "carol", "lamont", "ted"];
export const CURB_CAST_NOTES: Record<string, string> = {
  barry: "Semi-retired TV writer on the Westside. Lives by rules nobody else has heard of, and holds everyone to them.",
  gil: "Barry's manager and best friend. Endlessly patient, which Barry tests daily.",
  sharon: "Gil's wife, and the borrow checker. When a plan breaks the rules, she bursts in at the exact line, with rustc's own error and an opinion about it.",
  carol: "Barry's ex-wife, somehow still on speaking terms. Counts his minutes.",
  lamont: "The houseguest who came for one night. It's been six weeks.",
  ted: "The neighbor whose lawnmower has been in Barry's garage for six weeks.",
};

/** Rust as HTML spans, in the pad's ink colors: keywords, types, strings,
 * numbers, lifetimes, comments, macros and calls. Private-use characters
 * (the blanks) pass through untouched. */
export function highlightRs(code: string): string {
  const out: string[] = [];
  let pos = 0;
  for (const m of code.matchAll(CURB_TOKEN)) {
    const g = m.groups!;
    out.push(esc(code.slice(pos, m.index)));
    pos = m.index! + m[0].length;
    if (g.w) {
      const word = g.w;
      if (g.bang) {
        out.push(`<span class="m">${esc(word)}!</span>`);
      } else {
        const cls = CURB_RS_KEYWORDS.has(word) ? "k" : CURB_RS_TYPES.has(word) || /^\p{Lu}/u.test(word) ? "t"
          : g.call ? "b" : "";
        out.push(cls ? `<span class="${cls}">${esc(word)}</span>` : esc(word));
      }
      out.push(esc(g.call ?? ""));
    } else {
      const cls = g.c ? "c" : g.s ? "s" : g.l ? "l" : "n";
      out.push(`<span class="${cls}">${esc(m[0])}</span>`);
    }
  }
  out.push(esc(code.slice(pos)));
  return out.join("");
}

// Python's str.title(), for a name the cast list doesn't have.
export function pyTitle(text: string): string {
  return text.replace(/\p{L}+/gu, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
}

/** One line of dialogue, as a script would print it. */
export function curbSaid(data: Json, line: Json[]): string {
  const who = data.cast[line[0]]?.name ?? pyTitle(line[0]);
  return `<p><b>${esc(who)}</b> ${esc(line[1])}</p>`;
}

// A string split once, the way Python's str.split(sep, 1) does it.
export function splitOnce(text: string, sep: string): [string, string] {
  const at = text.indexOf(sep);
  return [text.slice(0, at), text.slice(at + sep.length)];
}

/** What the scene does with one combination of blanks, the way the game
 * plays it: Sharon's interruption, the scene playing out, or a panic. */
export function curbVerdict(data: Json, plan: Json, c: Json): Json {
  const lines = (say: Json[]): Json[] => say.map(([w, t]) => [data.cast[w].name, t]);
  if (!c.ok) {
    const [code, rest] = splitOnce(c.first, " line ");
    const [line, msg] = splitOnce(rest, ": ");
    const rant = plan.rants?.[code] || (data.rants[code] ?? data.rants.syntax);
    return { kind: "err", head: `error[${code}]: ${msg}`, at: `--> ${plan.file}:${line}`, lines: [["Sharon", rant]] };
  }
  const out = [...c.stdout];
  if (c.panic) {
    out.push(`thread 'main' panicked: ${c.panic}`);
    return { kind: "panic", out, lines: lines(plan.panic_line?.length ? plan.panic_line : [["sharon", data.rants.panic]]) };
  }
  if (JSON.stringify(c.stdout) === JSON.stringify(plan.expect)) {
    const key = Object.entries(c.picks).map(([k, v]) => `${k}=${v}`).join(",");
    return { kind: "ok", out, lines: lines([...(plan.remarks?.[key] ?? []), ...plan.success]) };
  }
  return { kind: "wrong", out, lines: lines(plan.wrong?.length ? plan.wrong : [[plan.npc, data.rants.wrong]]) };
}

/** A plan on Barry's yellow legal pad: tap a blank to cycle its options,
 * then Run it (static/pad.js). It opens on the scene's starting picks, so
 * the first run fails the way the game's does. Without JavaScript the
 * options and the answer still show. */
export function curbPad(data: Json, plan: Json, cases: Json[]): string {
  const order: string[] = [];
  for (const line of plan.code) {
    for (const [, n] of line.matchAll(/«(\w+)»/g)) if (!order.includes(n)) order.push(n);
  }
  let src = plan.code.join("\n");
  order.forEach((name, i) => { src = rep(src, `«${name}»`, String.fromCharCode(0xE000 + i)); });
  let code = highlightRs(src);
  order.forEach((name, i) => {
    const opts = plan.slots[name];
    const start = opts.indexOf(plan.start[name]);
    code = rep(code, String.fromCharCode(0xE000 + i),
      `<button class="blank" type="button" data-pick="${start}" `
      + `data-options='${esc(pyJson(opts))}' aria-label="Blank ${i + 1}: tap to change it" disabled>`
      + `${esc(opts[start]) || "…"}</button>`);
  });
  // A Map, so keys like "0" keep the cases' order instead of sorting first.
  const verdicts = new Map<string, Json>();
  for (const c of cases) {
    if (c.plan === plan.id) {
      const key = order.map((n) => String(plan.slots[n].indexOf(c.picks[n]))).join(",");
      verdicts.set(key, curbVerdict(data, plan, c));
    }
  }
  const options = order.map((n, i) =>
    `<li><span>Blank ${i + 1}:</span> `
    + plan.slots[n].map((o: string) => `<code>${o ? esc(o) : "(nothing)"}</code>`).join(" · ") + "</li>").join("");
  const solution = order.map((n) => `<code>${esc(plan.solution[n]) || "(nothing)"}</code>`).join(" and ");
  const said = plan.expect.map((line: string) => `<li><code>${esc(line)}</code></li>`).join("");
  return `<figure class="pad" data-pad data-verdicts='${esc(pyJson(verdicts, false))}'>
  <figcaption><b>${esc(plan.file)}</b> ${esc(plan.title)}</figcaption>
  <pre><code>${code}</code></pre>
  <ul class="pad-options">${options}</ul>
  <p class="pad-hint"><b>Barry, thinking:</b> ${esc(plan.hint)}</p>
  <div class="pad-bar"><span>Tap a blank to change it.</span><button class="run" type="button" disabled>Run it</button></div>
  <div class="pad-out" role="status" hidden></div>
  <details><summary>Show the answer</summary><p>${solution}. Then the scene plays out, one line per <code>println!</code>:</p><ol class="pad-said">${said}</ol></details>
</figure>`;
}

export function curbCard(data: Json, card: Json): string {
  const who = data.cast[card.who].name;
  const tail = card.error ? `<p class="rule-err">error[${esc(card.error)}]</p>`
    : '<p class="rule-out">prints ' + (card.output ?? []).map((o: string) => `<code>${esc(o)}</code>`).join(" ") + "</p>";
  return `<article class="rule">
  <p class="rule-kick">${esc(who)} explains</p>
  <h4>${esc(card.title)}</h4>
  <figure class="code"><pre><code>${highlightRs(card.code.join("\n"))}</code></pre></figure>
  ${tail}
  <p>${esc(card.text)}</p>
</article>`;
}

/** The Curb Your Oxidation page. `prefix` reaches the site root; the game
 * itself is in `play/` next to this page. */
export function buildCurb(prefix: string): string {
  const img = `${prefix}static/img/curb/`;
  const data = JSON.parse(read(join(CURB, "data", "scenes.json")));
  const cases = JSON.parse(read(join(SITE, "curb_cases.json")));
  const scenes: Json[] = data.scenes;
  const guide = scenes.map((s) =>
    `<li><a href="#ep${s.id}"><span class="ep-n">Episode ${s.id}</span>`
    + `<span class="ep-t">${esc(s.title)}</span><span class="ep-l">${esc(s.lesson)}</span></a></li>`).join("");
  const episodes = scenes.map((s) => {
    const cards = s.plans.map((p: Json) => curbCard(data, data.cards[p.card])).join("");
    const cast = s.cast.map(([c]: Json[]) => data.cast[c].name).join(", ");
    return `
<article class="ep" id="ep${s.id}">
  <header class="title-card"><p>Episode ${s.id}</p><h3>${esc(s.title)}</h3></header>
  <p class="ep-meta"><b>${esc(s.place)}</b> · ${esc(s.lesson)} · with ${esc(cast)}</p>
  <div class="ep-grid">
    <div>
      <img src="${img}${String(s.id).padStart(2, "0")}_opening.png" alt="${esc(s.place)}, as the episode opens" width="480" height="270" loading="lazy">
      <div class="script">${s.opening.map((line: Json[]) => curbSaid(data, line)).join("")}</div>
    </div>
    ${curbPad(data, s.plans[0], cases)}
  </div>
  <div class="rules">${cards}</div>
</article>`;
  });
  const cast = CURB_CAST.map((w) =>
    `<li class="who-${w}"><img src="${img}${w}_face.png" alt="" width="96" height="96">`
    + `<div><h3>${esc(data.cast[w].full)}</h3><p>${esc(CURB_CAST_NOTES[w])}</p></div></li>`).join("");
  const codes: string[] = [];
  for (const s of scenes) {
    for (const p of s.plans) {
      if (!codes.includes(p.start_error)) codes.push(p.start_error);
    }
  }
  const rulebook = codes.map((c) => `<li><code>error[${c}]</code><q>${esc(data.rants[c])}</q></li>`).join("");
  const controls = [
    ["Walk", "← / → or A / D", "D-pad or left stick"],
    ["Talk, open a plan", "E, Space or Enter", "X / Square or A / Cross"],
    ["Pick a blank on the pad", "← / →", "D-pad left and right"],
    ["Change the blank", "↑ / ↓", "D-pad up and down"],
    ["Run the plan", "Enter or R", "LB / L1"],
    ["Close the pad, pause", "Esc or P", "Start / Options"],
  ];
  const rows = controls.map(([a, k, p]) => `<tr><th scope=row>${a}</th><td data-label=Keyboard>${k}</td><td data-label=Gamepad>${p}</td></tr>`).join("");
  // No trailer yet: the section appears once CURB_TRAILER_ID is set.
  const trailer = !CURB_TRAILER_ID ? "" : `
<section class="section" id="trailer" aria-labelledby="trailer-h">
  <p class="kicker">The trailer</p>
  <h2 id="trailer-h">Previously, on the Westside</h2>
  ${trailerPlayer(CURB_TRAILER_ID, `${img}trailer.png`, CURB_THUMB_ALT, "Curb Your Oxidation")}
  <p class="fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const total = Object.keys(data.cards).length;
  const plans = scenes.reduce((n, s) => n + s.plans.length, 0);
  const body = `
<section class="cy-hero">
  <div class="title-card cy-title">
    <p class="prompt" aria-hidden="true">$ cargo run --bin barry</p>
    <h1>Curb Your Oxidation</h1>
    <p class="tag">The borrow checker is the unwritten social contract. Learn Rust.</p>
    <p class="hero-sub">Barry Danvers lives by rules nobody else has heard of. Every petty dispute on the Westside, over a latte, a lawnmower or the last shrimp, is settled by a plan, and every plan is a short Rust program on his yellow legal pad. Break the rules and Sharon will let you know. At the exact line.</p>
    <div class="cta">
      <a class="btn" href="play/">Play in your browser</a>
      <a class="btn btn-ghost" href="#season">See the ten episodes</a>
      ${quizLink("curb", prefix, "btn btn-ghost")}
    </div>
    ${resumePanel("curb", "btn btn-small")}
    <p class="fine">Free, no signup. Keyboard, gamepad or touch.</p>
  </div>
  <img class="cy-strip" src="${img}title.png" alt="Pixel art of a palm-lined Westside street at sunset, a silver hybrid parked at the curb" width="480" height="270">
</section>
${trailer}${shortsSection("curb", prefix, "section", "Barry and Sharon teach")}
<section class="section" id="how" aria-labelledby="how-h">
  <p class="kicker">How an episode goes</p>
  <h2 id="how-h">Plan it. Rehearse it. Get interrupted.</h2>
  <p class="lede">The way rustc reads your whole program before anything runs, Barry plays every plan through in his head first. If it breaks the rules, it never happens. If it compiles, every <code>println!</code> is somebody saying that line out loud.</p>
  <ol class="loop">
    <li><img src="${img}03_pad.png" alt="Barry's legal pad open on gift.rs, with the blank in let host_gift = wine; picked out and three options below" width="480" height="270" loading="lazy">
      <h3>Write the plan</h3><p>Talk to someone and the dispute turns into a short Rust program on Barry's legal pad, with blanks to fill. Pick what goes in each.</p></li>
    <li><img src="${img}03_rant.png" alt="Sharon bursting in with error[E0382]: borrow of moved value" width="480" height="270" loading="lazy">
      <h3>Rehearse it, in sepia</h3><p>Barry runs it in his head, line by line. Break a rule and Sharon bursts in at that line with the real rustc error, <code>error[E0382]</code> and all, and an opinion about it.</p></li>
    <li><img src="${img}03_run.png" alt="The plan playing out for real: Sharon says Thanks for the Barolo while the code highlights her println! line" width="480" height="270" loading="lazy">
      <h3>Watch it happen</h3><p>When it compiles, the scene plays it out for real, and only moves on if the program prints exactly what should happen. Then a squint, a freeze frame, and the tuba.</p></li>
  </ol>
</section>

<section class="section" id="cast" aria-labelledby="cast-h">
  <p class="kicker">Starring</p>
  <h2 id="cast-h">The cast</h2>
  <ul class="cast">${cast}</ul>
  <p class="fine">Also appearing: Sol at the deli, who counts the samples; Whit Thornbury, who manages the country club; Philippe, maître d' of a bistro Barry can't get into; Dana at returns, who has heard it all; and Rain, the barista.</p>
</section>

<section class="section" id="season" aria-labelledby="season-h">
  <p class="kicker">The season</p>
  <h2 id="season-h">Ten episodes, ten pieces of Rust</h2>
  <p class="lede">Each episode is one petty dispute and one idea, and they build on each other: from <code>let mut</code> to ownership, borrowing and lifetimes. Every episode below has one of its plans on a pad to try. It opens on Barry's first idea, which is wrong.</p>
  <ol class="guide">${guide}</ol>
  ${episodes.join("")}
  <p class="count"><b>${total}</b> lesson cards · <b>${plans}</b> plans · every one compiled with the real rustc</p>
</section>

<section class="section" id="rules" aria-labelledby="rules-h">
  <p class="kicker">The rulebook</p>
  <h2 id="rules-h">rustc, as Sharon puts it</h2>
  <p class="lede">The error codes are the compiler's own. The delivery is Sharon's.</p>
  <ul class="rulebook">${rulebook}</ul>
</section>

<section class="section" id="controls" aria-labelledby="controls-h">
  <p class="kicker">Controls</p>
  <h2 id="controls-h">How to play</h2>
  <div class="table-wrap"><table class="controls">
    <thead><tr><th scope=col>Action</th><th scope=col>Keyboard</th><th scope=col>Gamepad</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="fine">On a phone or tablet, turn it sideways and tap: tap someone to talk, tap a blank to change it. Your progress saves in this browser, separately from the other games'.</p>
  <a class="btn" href="play/">Play Curb Your Oxidation</a>
</section>

<section class="section cy-family" aria-labelledby="family-h">
  <p class="kicker">a ${WORDMARK} game</p>
  <h2 id="family-h">More Rust, and the rest of the games</h2>
  <p class="lede">Compile Rust live in your browser, take the ten-question Rust quiz, or watch the one-minute lessons on <a href="${prefix}learn/rust/">Learn Rust</a>. Curb Your Oxidation is one of ten free <a href="${prefix}">Dunder Quest games</a> teaching Python, JavaScript, Rust, Git, SQL, regex, bash, HTTP, Docker and CSS — see every topic on <a href="${prefix}learn/">Learn by topic</a>.</p>
  <p class="fine">Curb Your Oxidation is an homage to a certain LA cringe-comedy series. The names, lines and music are original, not the show's own, and it isn't affiliated with or endorsed by anyone who made it.</p>
</section>`;
  return curbPage(body, prefix);
}

export const CURB_NAV = [["#cast", "The cast"], ["#season", "Episodes"], ["#controls", "How to play"]];

export function curbPage(body: string, prefix: string): string {
  const links = CURB_NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join("");
  const title = "Curb Your Oxidation · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(CURB_DESC)}">
${headTags(title, CURB_DESC, "curb/", "curb.png", CURB_ALT)}
<link rel="icon" href="${prefix}static/img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Libre+Franklin:ital,wght@0,400..900;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/style.css">
<link rel="stylesheet" href="${prefix}static/curb.css">
</head>
<body class="cy">
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="./"><img src="${prefix}static/img/curb/barry.png" alt="" width="12" height="24"><span>Curb Your Oxidation</span></a>
  <nav aria-label="Curb Your Oxidation">${links}<a class="cy-home" href="${prefix}learn/">All topics</a></nav>
  <a class="btn btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p><img src="${prefix}static/img/curb/sharon.png" alt="" width="12" height="24"> Curb Your Oxidation. One Westside, ten petty disputes, ten pieces of Rust.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="#season">The episodes</a> · ${otherGames("curb", prefix)} · <a href="${REPO}/tree/main/games/curb">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-curb">Dunder Club</a> · <a href="${prefix}feedback/?game=curb">Feedback</a></p>
</footer>
<script src="${prefix}static/pad.js"></script>
<script src="${prefix}static/trailer.js"></script>
<script src="${prefix}static/fun/curb.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
