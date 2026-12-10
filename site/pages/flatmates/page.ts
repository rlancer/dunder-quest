// Flatmates.js's page at /flatmates/, its play page's tags, and its trailer's
// facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, FLATMATES, FM_TRAILER_ID, Json, QUEST_PAGE, REPO, RESUME_JS, SITE_URL, WORDMARK, esc, headTags, otherGames, read, rep, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const FM_TRAILER_FACTS = [
  ["Length", "66 seconds, with a cold open"],
  ["Music", "A sitcom band cue, 123 BPM, with a piano breakdown for the awkward bit"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Drawn at 480×270, scaled ×4 for 1080p and ×8 for 4K"],
];
// The Flatmates.js trailer's chapters follow `cue_flat` (see `edit()` in
// flatmates/tools/make_trailer.py): the stops at bar 8 (18 s), the piano
// breakdown at bar 16 (34 s), the finale at bar 22 (45 s).
export const FM_YOUTUBE_TITLE = "Flatmates.js – Learn JavaScript in a Very Small Croydon Flat | Official Trailer";
export const FM_YOUTUBE_DESCRIPTION = `Two flatmates. Two points of view. One of them runs your JavaScript.

Flatmates.js is a free pixel-art game where you write the other flatmate's to-do list in real JavaScript, then swap into his head and live with what he does. Clive can't jump much. Jazz can jump, and that's about it. Script one to get the other across Croydon, from Flat 5B to a wedding he really shouldn't be playing.

▶ Play free in your browser: ${SITE_URL}flatmates/play/
▶ The six stops and their scripts: ${SITE_URL}flatmates/
▶ Prefer Python? Dunder Quest: ${SITE_URL}
▶ Or Rust? Curb Your Oxidation: ${SITE_URL}curb/
▶ Or Git? Prince of Versions: ${SITE_URL}prince/

What's inside
• 6 stops, 6 pieces of JavaScript: methods, template literals, loops, events, timers, async/await
• Real scripts with blanks to fill, every snippet checked against Node
• Lesson cards in whoever's inner voice you're in
• A tram line, a stag do, a ticket barrier, and six custard creams per stop
• Keyboard, gamepad or touch. No signup.

How it was made
Opus 5.5 built the game: every line of Godot code, the sprites painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. Image and music models made the backdrops and soundtrack. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/flatmates

0:00 Earlier that Saturday
0:18 Six stops
0:34 The awkward bit
0:45 The wedding

An homage to a certain Croydon flat-share sitcom. The names and jokes are winks, not the show's own; it isn't affiliated with or endorsed by anyone who made it.

#javascript #learnjavascript #indiegame #pixelart #godot #codinggame`;
export const FM_YOUTUBE_TAGS = "learn javascript, javascript for beginners, coding game, educational game, pixel art, "
  + "indie game, godot, sitcom, flatmates.js, dunder quest";
export const FM_THUMB_ALT = GAMES.flatmates.trailer.thumbAlt;
export const FLATMATES_ALT = GAMES.flatmates.ogAlt;
export const FLATMATES_DESC = "Flatmates.js, a Dunder Quest game: two mismatched flatmates, two points of view, and the JavaScript "
  + "one of them runs. Play it free in your browser.";

/** The same tags for Flatmates.js, the JavaScript game in flatmates/,
 * which Godot exports to flatmates/play/index.html. */
export function tagFlatmatesPage(index: string): void {
  const desc = "Play Flatmates.js, the Dunder Quest game that teaches JavaScript, right in your browser.";
  tagGamePage(index, "Play Flatmates.js · Dunder Quest", desc, "flatmates/play/", "flatmates.png", FLATMATES_ALT, "flatmates");
}

export type FmStop = {
  id: number; slug: string; name: string; stop: string; puzzle: string; file: string; runs: string; code: string;
  options: [string, boolean, string][];
};

// Flatmates.js's own page at /flatmates/, in its Croydon colors. Its lesson
// cards come from `flatmates/data/lessons.json`, the bank the game reads.
// The stops match `flatmates/core/progress.gd`, each puzzle is the one its
// `flatmates/stages/stage_N.gd` lays out, and each laptop is a script from
// that stage with one blank, as the game's editor shows it. `{}` is the
// blank; every option is [text, works, what happens]. Art comes from
// `flatmates/tools/site_art.py`.
export const FM_STOPS: FmStop[] = [
  {
    id: 1, slug: "flat-5b", name: "Flat 5B", stop: "Hermes House",
    puzzle: "The kitchen door only stays open while someone stands on the doormat, and left alone Jazz drifts back to the sofa. So Clive scripts him onto the mat. In the hall the floorboards are up, a hole five boards wide that Clive can't jump. Jazz has to walk to the edge, jump it and step onto the rug that folds the boards down, in that order.",
    file: "jazz.js", runs: "Jazz runs this.",
    code: "// To the edge, over the hole, onto the rug.\njazz.walk(3);\n{}\njazz.walk(1);",
    options: [
      ["jazz.jump();", true, "Jazz walks to the edge, clears the hole and lands on the rug. The boards fold down for Clive."],
      ["jazz.walk(5);", false, "Jazz walks five more boards, straight into the hole. He seems fine. He usually does."],
      ["jazz.jump;", false, "Without the brackets nothing calls the method, so Jazz only thinks about jumping. He stops at the edge."],
    ],
  },
  {
    id: 2, slug: "croydon-credit", name: "Croydon Credit", stop: "Croydon Credit",
    puzzle: "Jazz has come into Clive's office to ask for a loan, which Clive is not allowed to give him. The staff door's keypad wants the desk number, then the extension, and the building's laptop builds the code from two constants. Past the door, the lift goes to whatever floor its script says, but only for a number: \"2\" in quotes is a string, and the lift refuses it.",
    file: "door.js", runs: "The building runs this.",
    code: "const desk = 12;\nconst ext = 7;\nconst code = {};\nkeypad.enter(code);",
    options: [
      ["`${desk}${ext}`", true, "The keypad gets \"127\": the value of desk, then the value of ext. The staff door opens."],
      ["`desk${ext}`", false, "Outside ${ }, desk is just the word desk. The keypad gets \"desk7\" and beeps at you."],
      ["desk + ext", false, "Two numbers added together make 19. The keypad wanted them side by side."],
    ],
  },
  {
    id: 3, slug: "band-practice", name: "Band Practice", stop: "The Cellar Bar",
    puzzle: "The band's stage in the cellar bar is five tiles up. Every strum lifts the speaker stack one notch, so a loop that strums four times carries Clive up to where he can climb off. Five is too loud, and the landlord pulls the plug. Up top, three amps each raise a riser into a stair, and only a for...of over the whole array switches on all three.",
    file: "jazz.js", runs: "Jazz runs this.",
    code: "// Each strum lifts the speakers one notch.\nfor (let i = 0; i {} 4; i++) {\n  jazz.strum();\n}",
    options: [
      ["<", true, "i goes 0, 1, 2, 3: four strums, four notches, and Clive climbs off onto the stage."],
      ["<=", false, "i goes 0 to 4. That's five strums, and the fifth is too loud. The landlord pulls the plug."],
      [">", false, "0 > 4 is false before the first lap, so the loop never runs. Jazz doesn't strum once. Not unheard of."],
    ],
  },
  {
    id: 4, slug: "the-stag-do", name: "The Stag Do", stop: "Wet Bottom Farm",
    puzzle: "Two farm gates, one behind the other, and two plates up in the hay loft, one for each gate. Clive needs Jazz on the first plate until he's between the gates, then on the second. A plain list of steps can't wait for that. A listener can: when Clive rings the bell in the pen, the callback walks Jazz along the loft.",
    file: "jazz.js", runs: "Jazz runs this.",
    code: "jazz.walk(2);\nbell.addEventListener({}, () => {\n  jazz.walk(4);\n});",
    options: [
      ["\"ring\"", true, "Clive rings the bell, the callback runs, and Jazz walks along the loft to the second plate."],
      ["\"click\"", false, "The bell never clicks. It rings. Jazz waits on the first plate for an event that never comes."],
      ["\"ding\"", false, "Close, but the event is called \"ring\". Jazz listens for a ding forever, which suits him."],
    ],
  },
  {
    id: 5, slug: "east-croydon", name: "East Croydon", stop: "East Croydon",
    puzzle: "The ticket barrier opens for one second when someone presses the help button, and the button is a long walk from the barrier. setTimeout presses it later, once Clive has had time to get there. On the platform, the train doors open when the tannoy hears \"mind\", \"the\", \"gap!\" in that order, and the laptop logs \"gap!\" from a setTimeout of 0.",
    file: "jazz.js", runs: "Jazz runs this.",
    code: "// Jazz is at the help button.\nsetTimeout(() => {\n  jazz.press();\n}, {});",
    options: [
      ["2500", true, "Two and a half seconds later Jazz presses the button, just as Clive reaches the barrier. It opens for him."],
      ["500", false, "Half a second is too soon. The barrier opens and shuts again while Clive is still walking."],
      ["0", false, "A timer of 0 still waits for the script to finish, but not for Clive. The barrier opens to nobody."],
    ],
  },
  {
    id: 6, slug: "the-wedding", name: "The Wedding", stop: "St Agatha's",
    puzzle: "Tess from Accounts is marrying Gary from Sales. Jazz is the music, and Clive, against his better judgement, is doing a reading. Jazz has to play the march once Clive reaches the altar, and await is how his script waits. Out the back, the getaway car leaves on car.drive(), so it should wait on Promise.all of both flatmates reaching it, or it goes with nobody in it.",
    file: "jazz.js", runs: "Jazz runs this.",
    code: "async function ceremony() {\n  {} clive.reach(altar);\n  jazz.strum();\n}\nceremony();",
    options: [
      ["await", true, "The function pauses until Clive reaches the altar, then Jazz plays the march, on cue for once."],
      ["", false, "Without await, Jazz strums straight away, to an empty aisle. Clive arrives to silence."],
    ],
  },
];
export const FM_KEYWORDS = new Set(["const", "let", "var", "for", "of", "in", "if", "else", "return", "function", "async", "await",
  "new", "true", "false", "null", "undefined", "typeof", "while"]);
// Python's Unicode \w, \d and \b, which the highlighters were written against.
export const W = String.raw`[\p{L}\p{N}_]`;
export const D = String.raw`\p{Nd}`;
export const NUMBER = String.raw`(?<!${W})${D}+(?:\.${D}+)?(?!${W})`;
export const FM_TOKEN = new RegExp(String.raw`(?<c>//[^\n]*)|(?<s>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|` + "`" + String.raw`(?:\\.|[^` + "`" + String.raw`\\])*` + "`)"
  + String.raw`|(?<n>${NUMBER})|(?<w>[A-Za-z_$](?:${W}|\$)*)(?<call>\s*\()?`, "gu");
export const FM_BLANK = "\x00";

/** JavaScript as HTML spans, with the game's editor's colors: keywords,
 * strings, numbers, comments, and the names of calls. FM_BLANK passes
 * through untouched. */
export function highlightJs(code: string): string {
  const out: string[] = [];
  let pos = 0;
  for (const m of code.matchAll(FM_TOKEN)) {
    const g = m.groups!;
    out.push(esc(code.slice(pos, m.index)));
    pos = m.index! + m[0].length;
    if (g.w) {
      const cls = FM_KEYWORDS.has(g.w) ? "k" : g.call ? "b" : "";
      out.push(cls ? `<span class="${cls}">${esc(g.w)}</span>` : esc(g.w));
      out.push(esc(g.call ?? ""));
    } else {
      const cls = g.c ? "c" : g.s ? "s" : "n";
      out.push(`<span class="${cls}">${esc(m[0])}</span>`);
    }
  }
  out.push(esc(code.slice(pos)));
  return out.join("");
}

export function jsBlock(code: string): string {
  return `<figure class="code"><pre><code>${highlightJs(code)}</code></pre></figure>`;
}

/** The stop's laptop: tap the blank or an option, then Run. Without
 * JavaScript, the options and the answer still show. */
export function fmLaptop(stop: FmStop): string {
  let code = highlightJs(rep(stop.code, "{}", FM_BLANK));
  code = rep(code, FM_BLANK, '<button class="blank" type="button" aria-label="The blank: tap to change it" disabled>?</button>');
  const picks = stop.options.map(([text, ok, result]) =>
    `<li><button class="pick" type="button" data-ok="${ok}" data-result="${esc(result)}" aria-pressed="false" disabled>`
    + `<code>${text ? esc(text) : "(nothing)"}</code></button></li>`,
  ).join("");
  const [answer, , why] = stop.options.find(([, ok]) => ok)!;
  return `<figure class="laptop" data-laptop>
  <figcaption><b>${esc(stop.file)}</b> ${esc(stop.runs)}</figcaption>
  <pre><code>${code}</code></pre>
  <div class="laptop-bar"><span>Options:</span><ul class="picks">${picks}</ul><button class="run" type="button" disabled>Run</button></div>
  <p class="out" role="status" hidden><b></b> <span></span></p>
  <details><summary>Show the answer</summary><p><code>${esc(answer)}</code>. ${esc(why)}</p></details>
</figure>`;
}

export const FM_WHO: Record<string, string> = { clive: "Clive", jazz: "Jazz" };

export function fmCard(card: Json): string {
  const who = card.who;
  return `<article class="voice voice-${who}">
  <p class="voice-kick">${FM_WHO[who]}'s inner voice</p>
  <h4>${esc(card.title)}</h4>
  ${jsBlock(card.code.join("\n"))}
  <p>${esc(card.text)}</p>
</article>`;
}

/** The Flatmates.js page. `prefix` reaches the site root; the game itself
 * is in `play/` next to this page. */
export function buildFlatmates(prefix: string): string {
  const img = `${prefix}static/img/flatmates/`;
  const bank = JSON.parse(read(join(FLATMATES, "data", "lessons.json")));
  const line = FM_STOPS.map((s) =>
    `<li><a href="#${s.slug}"><span class="ln-stop">${esc(s.stop)}</span>`
    + `<span class="ln-lesson">${esc(bank[String(s.id)].lesson)}</span></a></li>`,
  ).join("");
  const stops = FM_STOPS.map((s) => {
    const lesson = bank[String(s.id)];
    const cards = lesson.cards.filter((c: Json) => c.id !== "c1_heads").map(fmCard).join("");
    return `
<article class="stop" id="${s.slug}">
  <header>
    <p class="kicker"><span class="roundel">${s.id}</span> ${esc(s.stop)}</p>
    <h3>${esc(s.name)} <span>${esc(lesson.lesson)}</span></h3>
  </header>
  <div class="stop-grid">
    <div>
      <img src="${img}stage${s.id}_start.png" alt="${esc(s.name)}, as the stage opens" width="480" height="270" loading="lazy">
      <p>${esc(s.puzzle)}</p>
    </div>
    ${fmLaptop(s)}
  </div>
  <div class="voices">${cards}</div>
</article>`;
  });
  const controls = [
    ["Move", "A / D or ← / →", "D-pad or left stick"],
    ["Jump", "Space, W or ↑", "A / Cross"],
    ["Swap heads", "Tab or Q", "Y / Triangle or RB"],
    ["Open a laptop, ring a bell, pull a lever", "E", "X / Square"],
    ["Run the script", "R", "LB / L1"],
    ["Pause", "Esc or P", "Start / Options"],
  ];
  const rows = controls.map(([a, k, p]) => `<tr><th scope=row>${a}</th><td data-label=Keyboard>${k}</td><td data-label=Gamepad>${p}</td></tr>`).join("");
  const total = Object.values(bank).reduce((n: number, v: Json) => n + v.cards.length, 0);
  const body = `
<section class="hero fm-hero">
  <img class="hero-art" src="${img}title.png" alt="Pixel art of two flatmates, one in a suit with his arms folded and one holding a guitar, by their front door on a tower block landing at dusk" width="480" height="270">
  <div class="hero-copy">
    <p class="prompt" aria-hidden="true">&gt; node flat5b.js</p>
    <h1>flatmates<i>.js</i></h1>
    <p class="tag">Two flatmates. Two points of view. One of them runs your JavaScript.</p>
    <p class="hero-sub">Clive can't jump much. Jazz can jump, and that's about it. Swap between their heads to get the pair of them across Croydon, and write the script that the one you aren't playing runs, or he'll wander back to the sofa.</p>
    <div class="cta">
      <a class="btn" href="play/">Play in your browser</a>
      <a class="btn btn-ghost" href="#line">See the six stops</a>
      ${quizLink("flatmates", prefix, "btn btn-ghost")}
    </div>
    ${resumePanel("flatmates", "btn btn-small")}
    <p class="fine">Free, no signup. Keyboard, gamepad or touch.</p>
  </div>
</section>

<section class="section" id="trailer" aria-labelledby="trailer-h">
  <p class="kicker">The trailer</p>
  <h2 id="trailer-h">Earlier that Saturday</h2>
  ${trailerPlayer(FM_TRAILER_ID, `${img}trailer.png`, FM_THUMB_ALT, "Flatmates.js")}
  <p class="fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
${shortsSection("flatmates", prefix, "section", "Clive and Jazz teach")}
<section class="section" id="heads" aria-labelledby="heads-h">
  <p class="kicker">Two heads, one flat</p>
  <h2 id="heads-h">You're whichever one you aren't scripting</h2>
  <ul class="mates">
    <li class="mate-clive"><img src="${img}clive.png" alt="" width="64" height="96">
      <div><h3>Clive</h3><p>Works in credit at Croydon Credit. Owns a tie for weekends. Jumps like a man carrying a briefcase, because he usually is. Left alone, he drifts back to his armchair.</p></div></li>
    <li class="mate-jazz"><img src="${img}jazz.png" alt="" width="64" height="96">
      <div><h3>Jazz</h3><p>Would-be rock god, between bands. Jumps high and does very little else. Left alone, he drifts back to the sofa, where his real work happens.</p></div></li>
  </ul>
  <ol class="loop">
    <li><img src="${img}stage3_editor.png" alt="A laptop's editor open on jazz.js: a for loop with a blank where the comparison goes" width="480" height="270" loading="lazy">
      <h3>Open his laptop</h3><p>Laptops around each stage open the other flatmate's to-do list as real JavaScript, with blanks to fill. Pick what goes in each one.</p></li>
    <li><img src="${img}stage4_start.png" alt="The stag do at a farm: Clive in the pen below, Jazz up in the hay loft by two plates" width="480" height="270" loading="lazy">
      <h3>Run it, then swap</h3><p>Run the script and you swap into the other head. He does what you wrote while you play his flatmate, in JavaScript's order: his lines first, then timers, listeners and awaits.</p></li>
    <li><img src="${img}stage1_card.png" alt="Clive's inner voice card: Objects and methods, with jazz.walk(7) and jazz.jump()" width="480" height="270" loading="lazy">
      <h3>Listen to the inner voice</h3><p>Each flatmate thinks out loud along the top of the screen. Some thoughts open a lesson card, with the code and the idea behind it, in whoever's voice you're in.</p></li>
  </ol>
</section>

<section class="section" id="line" aria-labelledby="line-h">
  <p class="kicker">The Croydon line</p>
  <h2 id="line-h">Six stops, six pieces of JavaScript</h2>
  <p class="lede">The game is a tram line across Croydon, and each stop teaches one idea. They build on each other, from calling a method to awaiting two promises at once. Every stop has a laptop below, with one of its scripts to try.</p>
  <ol class="line">${line}</ol>
  ${stops.join("")}
  <p class="count"><b>${total}</b> lesson cards · <b>6</b> stops · every snippet checked against Node</p>
</section>

<section class="section" id="controls" aria-labelledby="controls-h">
  <p class="kicker">Controls</p>
  <h2 id="controls-h">How to play</h2>
  <div class="table-wrap"><table class="controls">
    <thead><tr><th scope=col>Action</th><th scope=col>Keyboard</th><th scope=col>Gamepad</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="fine">On a phone or tablet, turn it sideways: the on-screen buttons include Swap and Code. A fall sends you back to the last Wi-Fi router you passed. Each stop hides six custard creams. Your progress saves in this browser, separately from Dunder Quest's.</p>
  <a class="btn" href="play/">Play Flatmates.js</a>
</section>

<section class="section fm-family" aria-labelledby="family-h">
  <p class="kicker">a ${WORDMARK} game</p>
  <h2 id="family-h">Prefer Python?</h2>
  <p class="lede">Flatmates.js is the second Dunder Quest game. The first, <a href="${prefix}${QUEST_PAGE}">Dunder Quest</a>, teaches Python on a quest for the Grail: slice a list to lay a bridge, loop a lift up a cave wall, and duel the Bridgekeeper. The third, <a href="${prefix}curb/">Curb Your Oxidation</a>, teaches Rust on the Westside of LA, and the fifth, <a href="${prefix}prince/">Prince of Versions</a>, teaches Git with a dagger that turns back time.</p>
  <p class="fine">Flatmates.js is an homage to a certain Croydon flat-share sitcom. The names and jokes are winks, not the show's own characters or lines, and it isn't affiliated with or endorsed by anyone who made it.</p>
</section>`;
  return fmPage(body, prefix);
}

export const FM_NAV = [["#heads", "Two heads"], ["#line", "The stops"], ["#controls", "How to play"]];

export function fmPage(body: string, prefix: string): string {
  const links = FM_NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join("");
  const title = "Flatmates.js · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(FLATMATES_DESC)}">
${headTags(title, FLATMATES_DESC, "flatmates/", "flatmates.png", FLATMATES_ALT)}
<link rel="icon" href="${prefix}static/img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/style.css">
<link rel="stylesheet" href="${prefix}static/flatmates.css">
</head>
<body class="fm">
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="./"><img src="${prefix}static/img/flatmates/clive.png" alt="" width="16" height="24"><span>flatmates<i>.js</i></span></a>
  <nav aria-label="Flatmates.js">${links}<a class="fm-home" href="${prefix}">All games</a></nav>
  <a class="btn btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p><img src="${prefix}static/img/flatmates/jazz.png" alt="" width="16" height="24"> Flatmates.js. Two flatmates, one Croydon, six stops of JavaScript.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="#line">The stops</a> · ${otherGames("flatmates", prefix)} · <a href="${REPO}/tree/main/games/flatmates">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-flatmates">Dunder Club</a> · <a href="${prefix}feedback/?game=flatmates">Feedback</a></p>
</footer>
<script src="${prefix}static/laptop.js"></script>
<script src="${prefix}static/trailer.js"></script>
<script src="${prefix}static/fun/flatmates.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
