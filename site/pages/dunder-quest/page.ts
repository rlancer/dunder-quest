// Dunder Quest's own pages: /dunder-quest/ (buildHome), the lessons at
// /lessons/ from the game's data/lessons.json, the guide, its play page's
// tags, and its trailer's facts and upload form.

import { GAMES } from "../../static/social/games.ts";
import { CHANNEL, DOWNLOADS, HOME_ALT, Json, QUEST_PAGE, RELEASE_PAGE, REPO, RESUME_JS, SITE_URL, TRAILER_ID, WORDMARK, cap, esc, page, rep, resumePanel, tagGamePage } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export type Stage = {
  id: number; slug: string; name: string; wizard: string; x: number; y: number; tint: string; shot: string;
  puzzle_title: string; puzzle_code: string; puzzle: string; spoiler: string;
};

// Stage facts the lesson bank doesn't carry: names and map spots match
// `common/game_progression.gd` and `levels/world_map.gd`, and each puzzle
// is the gadget its `levels/level_0N.gd` builds. `x`/`y` place the marker on
// `static/img/trail_map.png`, the world map cropped 22px from the top.
// `wizard` is the guardian's name as it reads mid-sentence ("the Bridgekeeper").
export const STAGES: Stage[] = [
  {
    id: 1, slug: "shrubbery-wood", name: "Shrubbery Wood", wizard: "the Knight Who Says Mi",
    x: 60, y: 138, tint: "#8cd9ff",
    shot: "tour_amber_slice.png",
    puzzle_title: "The slice bridge",
    puzzle_code: "bridge = planks[?]\n# the pit is cells 1 to 10",
    puzzle: "Near the end of the stage, a pit ten tiles wide is too far to jump. A ruler numbers its cells like a list, from 0 on the near edge to 11 on the far edge. Four slice blocks hang in front of it: 1:10, 1:11, 2:11 and :10. Bumping one lays planks on the cells that slice takes. A bridge holds only if it reaches both edges, so a slice that misses even one pit cell crumbles. (Over the start of the stage, a row of ? blocks under a slate reading row[2] hides a bonus scroll.)",
    spoiler: "planks[1:11] takes cells 1 to 10, because a slice stops just before its second number. planks[1:10] stops at cell 9 and leaves a gap. For the bonus scroll, count from zero: row[2] is the third block.",
  },
  {
    id: 2, slug: "cheese-shoppe", name: "The Cheese Shoppe", wizard: "the Cheesemonger",
    x: 130, y: 110, tint: "#f28cff",
    shot: "tour_span_vault.png",
    puzzle_title: "The hash vault",
    puzzle_code: "bucket = rune_hash(key) % 4",
    puzzle: "Two rune keys, \"brie\" and \"edam\", lie on the route. Near the end a vault door has one lock per key and four bucket blocks numbered 0 to 3. Store each key by bumping the bucket it hashes to. The vault's rune hash adds up the letter codes of the key (ord in Python), then % 4 picks the bucket.",
    spoiler: "\"brie\" is 98 + 114 + 105 + 101 = 418, and 418 % 4 is 2. \"edam\" adds up to 407, and 407 % 4 is 3.",
  },
  {
    id: 3, slug: "cave-of-the-bunny", name: "Cave of the Bunny", wizard: "Tom the Enchanter",
    x: 430, y: 128, tint: "#80ffa6",
    shot: "tour_kiln_forge.png",
    puzzle_title: "The loop lift",
    puzzle_code: "for i in ?:\n    lift.rise()  # one notch\nA: range(1, 9, 3)\nB: range(4)\nC: range(10, 13)",
    puzzle: "The cave wall is ten tiles of sheer brick. At its foot, an iron lift runs a for loop and rises one notch for every lap, and a gauge on the wall numbers the notches. Three range blocks each load a different range into the lift. Stand on the plate to run the loop and watch i count off each lap. You need four notches to jump onto the wall.",
    spoiler: "range(4) runs four laps: 0, 1, 2, 3. The other two have bigger numbers but only three laps each: 1, 4, 7 and 10, 11, 12. Count the laps, not the size of the numbers.",
  },
  {
    id: 4, slug: "ministry-of-walks", name: "Ministry of Walks", wizard: "the Under-Minister",
    x: 400, y: 66, tint: "#99c7ff",
    shot: "tour_fork_gate_shut.png",
    puzzle_title: "The truth gates",
    puzzle_code: "if heat > 1 and heat != 3:\n    gate.open()\n\nif heat % 2 == 1 and not heat == 1:\n    gate.open()",
    puzzle: "Two of the Ministry's gates, walls of glass bars too tall to jump, each stand on an if. A heat dial block in front of each gate turns heat through 0, 1, 2 and 3. The bars sink while the condition is True and rise again as soon as it turns False.",
    spoiler: "The first gate opens at heat 2. The second opens only at heat 3.",
  },
  {
    id: 5, slug: "bridge-of-peril", name: "Bridge of Peril", wizard: "the Bridgekeeper",
    x: 250, y: 76, tint: "#ff9e66",
    shot: "tour_bridge_calls.png",
    puzzle_title: "The span bridge",
    puzzle_code: "def span(n):\n    return n * 2 + 4\nbridge = span(?)  # gap 14",
    puzzle: "The chasm is fourteen tiles wide, too far for any jump. Four call blocks marked 3, 4, 5 and 6 hang before the edge. Bumping one calls span with that number and lays a plank bridge as long as the value it returns. Too short and the planks fall into the chasm. Too long and they hit the far cliff and break.",
    spoiler: "span(5) returns 5 * 2 + 4 = 14, the exact width of the gap.",
  },
  {
    id: 6, slug: "castle-aargh", name: "Castle Aargh", wizard: "the Taunting Knight",
    x: 96, y: 36, tint: "#ffd15c",
    shot: "tour_crown_forges.png",
    puzzle_title: "The comprehension stair",
    puzzle_code: "A: [n for n in range(3)]\nB: [n * 2 for n in range(1, 5)]\nC: [n * 4 for n in range(3) if n != 1]\nsteps = ?  # up the wall",
    puzzle: "The castle wall is eight tiles of sheer stone. Three blocks, A, B and C, each run a list comprehension. Bumping one builds a stair with one plank step for each number in its list, placed that many tiles high. A 0 builds nothing. Only one list gives you a stair you can climb.",
    spoiler: "B builds [2, 4, 6, 8]: even steps, two tiles apart, all the way to the top.",
  },
];

// Every image the pages use, copied from the game's own art and test captures.
// `static/img` also holds the cropped world map and each guardian's first
// frame (`foes/foe_N.png`), both made by tools/make_og.py.
export const IMAGES: Record<string, string> = {
  "title_art.png": "assets/backgrounds/title_art.png",
  "squire.png": "assets/sprites/squire.png",
  "tin.png": "assets/sprites/tin.png",
  "bunny.png": "assets/sprites/bunny.png",
  "lantern_lit.png": "assets/sprites/lantern_lit.png",
  "castle_gate.png": "assets/sprites/castle_gate.png",
  "giant_foot.png": "assets/sprites/giant_foot.png",
  "grail.png": "assets/sprites/grail.png",
  "cache_stone.png": "assets/sprites/cache_stone.png",
  "clay_brick.png": "assets/sprites/clay_brick.png",
  "tile_ash.png": "assets/sprites/tile_ash.png",
  "icon.svg": "icon.svg",
};
export const SHOTS = [
  "tour_amber_scroll.png", "tour_amber_duel.png", "tour_amber_hint2.png",
  "tour_amber_book.png", "tour_bridge_built.png",
];
export const FONTS: Record<string, string> = {
  "PixelifySans.ttf": "assets/fonts/PixelifySans.ttf",
  "VT323.ttf": "assets/fonts/VT323.ttf",
};

export const BUILTINS = new Set(["print", "range", "len", "sum", "min", "max", "sorted", "list", "dict",
  "set", "str", "int", "hash", "ord", "abs", "enumerate", "zip", "type", "bool"]);
// Python's keyword.kwlist.
export const PY_KEYWORDS = new Set(["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class",
  "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is",
  "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"]);

// JSON with Python's spacing (", " and ": "), the way trial.js and pad.js
// have always been fed it. `ascii` escapes everything past ~ as \uXXXX.
export function pyJson(value: Json, ascii = true): string {
  if (Array.isArray(value)) return `[${value.map((v) => pyJson(v, ascii)).join(", ")}]`;
  if (value instanceof Map) value = Object.fromEntries(value);
  if (value && typeof value === "object") {
    return `{${Object.entries(value).map(([k, v]) => `${pyJson(k, ascii)}: ${pyJson(v, ascii)}`).join(", ")}}`;
  }
  const text = JSON.stringify(value);
  return ascii ? text.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`) : text;
}

// Python's tokens, as far as the highlighter needs them: comments, strings
// (with their prefixes), numbers and names.
export const PY_TOKEN = new RegExp([
  /(?<c>#[^\n]*)/u.source,
  /(?<s>(?<![\p{L}\p{N}_])(?:[rR][bBfF]?|[bBfF][rR]?|[uU])?(?:'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\[\s\S]|[^'\\\n])*'|"(?:\\[\s\S]|[^"\\\n])*"))/u.source,
  /(?<w>[\p{L}_][\p{L}\p{N}_]*)/u.source,
  /(?<n>(?:0[xX](?:_?[0-9a-fA-F])+|0[oO](?:_?[0-7])+|0[bB](?:_?[01])+|(?:\d(?:_?\d)*(?:\.(?:\d(?:_?\d)*)?)?|\.\d(?:_?\d)*)(?:[eE][+-]?\d(?:_?\d)*)?[jJ]?))/u.source,
  /(?<q>['"])/u.source,
].join("|"), "gu");

/** Python source as HTML spans. Falls back to plain text on a bad token. */
export function highlight(code: string): string {
  const out: string[] = [];
  let pos = 0;
  for (const m of code.matchAll(PY_TOKEN)) {
    const g = m.groups!;
    if (g.q) return esc(code); // a string that never ends
    let cls = "";
    if (g.c) cls = "c";
    else if (g.s) cls = "s";
    else if (g.n) cls = "n";
    else if (PY_KEYWORDS.has(g.w)) cls = "k";
    else if (BUILTINS.has(g.w)) cls = "b";
    // A token across lines (a triple-quoted string) stays plain.
    if (!cls || m[0].includes("\n")) continue;
    out.push(esc(code.slice(pos, m.index)), `<span class="${cls}">${esc(m[0])}</span>`);
    pos = m.index! + m[0].length;
  }
  out.push(esc(code.slice(pos)));
  return out.join("");
}

export function codeBlock(code: string, label = ""): string {
  const head = label ? `<figcaption>${esc(label)}</figcaption>` : "";
  return `<figure class="code">${head}<pre><code>${highlight(code)}</code></pre></figure>`;
}

export function stageUrl(stage: Stage, prefix: string): string {
  return `${prefix}lessons/${stage.slug}/`;
}

export function downloadsSection(prefix: string): string {
  const rows = [
    ["Windows", "dunder-quest-windows.zip", "64-bit. Unzip and run <code>Dunder Quest.exe</code>. If SmartScreen warns about an unknown app, choose <em>More info</em>, then <em>Run anyway</em>. The build isn't code-signed."],
    ["macOS", "dunder-quest-macos.zip", "Universal, so it runs on Apple silicon and Intel. Unzip and move the app to Applications. The first time, right-click it and choose <em>Open</em>, because the build isn't notarized."],
    ["Linux", "dunder-quest-linux.zip", "x86_64. Unzip, then run <code>./dunder-quest.x86_64</code>. If it won't start, run <code>chmod +x</code> on the file first."],
  ];
  const items = rows.map(([osName, file, note]) =>
    `<li><a class="dl" href="${DOWNLOADS}/${file}"><span class="dl-os">${osName}</span><span class="dl-file">${file}</span></a><p>${note}</p></li>`,
  ).join("");
  return `
<section class="section" id="download" aria-labelledby="dl-h">
  <p class="kicker">Download</p>
  <h2 id="dl-h">Play without a browser</h2>
  <p class="lede">The desktop builds are the same game, run natively instead of in WebAssembly. They start faster, have no audio unlock step, and keep your save in a normal file instead of browser storage.</p>
  <ul class="downloads">${items}</ul>
  <p class="fine">CI rebuilds these every time the game changes on main. SHA-256 checksums are on the <a href="${RELEASE_PAGE}">release page</a>.</p>
</section>`;
}

export function buildHome(bank: Json, prefix = ""): string {
  const markers = STAGES.map((s) =>
    `<a class="pin" href="${stageUrl(s, prefix)}" style="left:${(s.x / 480 * 100).toFixed(3)}%;top:${(s.y / 168 * 100).toFixed(3)}%;--tint:${s.tint}">`
    + `<span class="pin-label"><b>${s.id} · ${esc(s.name)}</b>${esc(bank[String(s.id)].topic)}</span></a>`,
  ).join("");
  const trailList = STAGES.map((s) =>
    `<li><a href="${stageUrl(s, prefix)}"><span class="tl-name">${esc(s.name)}</span>`
    + `<span class="tl-topic">${esc(bank[String(s.id)].topic)}</span></a></li>`,
  ).join("");
  const totalQ = Object.values(bank).reduce((n: number, v: Json) => n + v.questions.length, 0);
  const totalS = Object.values(bank).reduce((n: number, v: Json) => n + v.scrolls.length, 0);
  const body = `
<section class="hero">
  <img class="hero-art" src="${prefix}static/img/title_art.png" alt="Pixel art of a small squire with coconut halves on a cliff, looking out over a misty valley toward a shining castle" width="480" height="270">
  <div class="hero-copy">
    <p class="prompt" aria-hidden="true">&gt;&gt;&gt; squire.__quest__()</p>
    <h1>${WORDMARK}</h1>
    <p class="tag">A platformer where every stage teaches you a piece of Python.</p>
    <p class="hero-sub">Guide a squire across six stages to the Grail. Read the lore scrolls on the way, and use real code to open the path through each stage. Then duel the guardian at the exit, from the Knight Who Says Mi to the Bridgekeeper: jump into the block with the right answer while you dodge his spells.</p>
    <div class="cta">
      <a class="btn" href="${prefix}play/">Play in your browser</a>
      <a class="btn btn-ghost" href="#download">Download for desktop</a>
      <a class="btn btn-ghost" href="#trailer">Watch the trailer</a>
      ${quizLink("dunder-quest", prefix, "btn btn-ghost")}
    </div>
    ${resumePanel("dunder-quest", "btn btn-small")}
    <p class="fine">Keyboard, gamepad or touch. On a phone, turn it sideways and use the on-screen buttons.</p>
  </div>
</section>

<section class="section" id="trailer" aria-labelledby="trailer-h">
  <p class="kicker">The trailer</p>
  <h2 id="trailer-h">One minute on the trail</h2>
  <a class="trailer" href="https://www.youtube.com/watch?v=${TRAILER_ID}" data-yt="${TRAILER_ID}">
    <img src="${prefix}static/img/trailer.png" alt="Trailer thumbnail: Tom the Enchanter's duel on print(list(range(4))), under the Dunder Quest wordmark" width="1920" height="1080" loading="lazy">
    <span class="trailer-play" aria-hidden="true"></span>
    <span class="sr">Play the Dunder Quest trailer</span>
  </a>
  <p class="fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
${shortsSection("dunder-quest", prefix, "section", "The squire and Tom the Enchanter teach")}
<section class="section" aria-labelledby="trail-h">
  <p class="kicker">The trail</p>
  <h2 id="trail-h">Six stages, six lessons</h2>
  <p class="lede">Each stop on the map is a Python topic, and they build on each other: lists first, comprehensions last. Pick a stage to read its lesson and practice its trial here on the site.</p>
  <div class="map">
    <img src="${prefix}static/img/trail_map.png" alt="The Dunder Quest world map: six stages across a storybook kingdom, from Shrubbery Wood to Castle Aargh" width="480" height="168">
    ${markers}
  </div>
  <ol class="trail-list">${trailList}</ol>
</section>

<section class="section" aria-labelledby="stage-h">
  <p class="kicker">Inside a stage</p>
  <h2 id="stage-h">Learn it, use it, prove it</h2>
  <ol class="loop">
    <li><img src="${prefix}static/img/shots/tour_amber_scroll.png" alt="A lore scroll card titled Counting from Zero, showing a short list example" width="480" height="270" loading="lazy">
      <h3>Read the scrolls</h3><p>Lore scrolls lie along the route. Touch one and it opens a card with a few lines of code and the idea behind them. Every scroll you read goes into your Spellbook.</p></li>
    <li><img src="${prefix}static/img/shots/tour_bridge_built.png" alt="A plank bridge built by calling span(5) across the Bridge of Peril chasm" width="480" height="270" loading="lazy">
      <h3>Code the way forward</h3><p>The only way through each stage is a gadget that runs real Python. You slice planks into a bridge, store keys in hash buckets, load a loop into a lift, or call the function that builds a bridge the exact length of the gap. Only the right code gets you across.</p></li>
    <li><img src="${prefix}static/img/shots/tour_amber_duel.png" alt="The Knight Who Says Mi's duel: his question across the top of the screen and four lettered answer blocks over the arena floor" width="480" height="270" loading="lazy">
      <h3>Duel the guardian</h3><p>A guardian holds every exit. His question shows at the top of the screen, and you answer by jumping into the lettered block while you dodge his spells. Each right answer breaks a ward. A wrong one gets you zapped and a new question. He'll give you a hint if you ask.</p></li>
  </ol>
  <p class="count"><b>${totalS}</b> lore scrolls · <b>${totalQ}</b> trial questions · every snippet checked against real Python</p>
</section>

<section class="section" aria-labelledby="fm-h">
  <p class="kicker">The second game</p>
  <h2 id="fm-h">Flatmates.js teaches JavaScript</h2>
  <a class="next-game" href="${prefix}flatmates/">
    <img src="${prefix}static/img/og/flatmates.png" alt="Flatmates.js: two flatmates by their front door on a Croydon tower block landing at dusk" width="1200" height="630" loading="lazy">
    <span><b>Two flatmates. Two points of view. One of them runs your JavaScript.</b>
    Swap between Clive and Jazz across six stops in Croydon, from calling a method to awaiting two promises, and script the one you aren't playing.
    <span class="next-go">Meet the flatmates →</span></span>
  </a>
</section>

<section class="section" aria-labelledby="cy-h">
  <p class="kicker">The third game</p>
  <h2 id="cy-h">Curb Your Oxidation teaches Rust</h2>
  <a class="next-game next-curb" href="${prefix}curb/">
    <img src="${prefix}static/img/og/curb.png" alt="Curb Your Oxidation: a black title card, the name in yellow serif, over a palm-lined Westside street at sunset" width="1200" height="630" loading="lazy">
    <span><b>The borrow checker is the unwritten social contract.</b>
    Ten petty disputes on the Westside, from a second latte to a houseguest who won't leave, each settled by a Rust program, from <code>let mut</code> to lifetimes.
    <span class="next-go">Meet Barry →</span></span>
  </a>
</section>
${downloadsSection(prefix)}
`;
  return page("", body, prefix, { scripts: `<script src="${prefix}static/trailer.js"></script>
${RESUME_JS}`, path: QUEST_PAGE });
}

export function scrollCard(scroll: Json, topic: string): string {
  const raises = scroll.raises;
  const note = raises ? `<p class="raises">This code stops with <code>${esc(raises)}</code>, and that error is the point of the scroll.</p>` : "";
  return `<article class="scroll" id="${esc(scroll.id)}">
  <p class="scroll-kick">Lore scroll · ${esc(topic)}</p>
  <h3>${esc(scroll.title)}</h3>
  ${codeBlock(scroll.code.join("\n"))}
  <p class="insight">${esc(scroll.insight)}</p>${note}
</article>`;
}

export function buildLesson(stage: Stage, lesson: Json, prefix: string): string {
  const idx = stage.id - 1;
  const prevS = idx > 0 ? STAGES[idx - 1] : null;
  const nextS = idx + 1 < STAGES.length ? STAGES[idx + 1] : null;
  const scrolls = lesson.scrolls.map((s: Json) => scrollCard(s, lesson.topic)).join("");
  const titles = new Map(lesson.scrolls.map((s: Json) => [s.id, s.title]));
  const insights = new Map(lesson.scrolls.map((s: Json) => [s.id, s.insight]));
  const questions = lesson.questions.map((q: Json) => ({
    code: highlight(q.code.join("\n")),
    prompt: q.prompt,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
    hint: q.hint ?? "",
    scroll: titles.get(q.scroll ?? "") ?? "",
    insight: insights.get(q.scroll ?? "") ?? "",
  }));
  const trial = { wizard: cap(stage.wizard), trial: lesson.trial, questions };
  const data = rep(pyJson(trial, false), "</", "<\\/");
  let pager = '<nav class="pager" aria-label="Lessons">';
  pager += prevS ? `<a href="${stageUrl(prevS, prefix)}" rel="prev"><small>Previous stage</small>${esc(prevS.name)}</a>` : "<span></span>";
  pager += nextS ? `<a href="${stageUrl(nextS, prefix)}" rel="next"><small>Next stage</small>${esc(nextS.name)}</a>` : `<a href="${prefix}play/" rel="next"><small>Finished the trail?</small>Play the game</a>`;
  pager += "</nav>";
  const body = `
<article class="lesson" style="--tint:${stage.tint}">
  <header class="lesson-head">
    <p class="kicker">Stage ${stage.id} · ${esc(stage.name)}</p>
    <h1>${esc(lesson.topic)}</h1>
    <blockquote class="taunt"><img src="${prefix}static/img/foes/foe_${stage.id}.png" alt="" width="36" height="56"><p>“${esc(lesson.taunt)}”<cite>${esc(cap(stage.wizard))}</cite></p></blockquote>
  </header>

  <section class="section" aria-labelledby="scrolls-h">
    <h2 id="scrolls-h">Scrolls on the trail</h2>
    <p class="lede">These are the ${lesson.scrolls.length} lore scrolls you'll find in ${esc(stage.name)}, in the order the lesson teaches them. The comment after each <code>print</code> shows what it outputs.</p>
    <div class="scrolls">${scrolls}</div>
  </section>

  <section class="section puzzle" aria-labelledby="puzzle-h">
    <h2 id="puzzle-h">The stage puzzle: ${esc(stage.puzzle_title)}</h2>
    <div class="puzzle-grid">
      <img src="${prefix}static/img/shots/${stage.shot}" alt="In-game view of ${esc(stage.puzzle_title)} in ${esc(stage.name)}" width="480" height="270" loading="lazy">
      <div>
        <p>${esc(stage.puzzle)}</p>
        ${codeBlock(stage.puzzle_code, "Slate in the stage")}
        <details><summary>Show the answer</summary><p>${esc(stage.spoiler)}</p></details>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="trial-h">
    <h2 id="trial-h">Practice ${esc(stage.wizard)}'s trial</h2>
    <p class="lede">In the game, ${esc(stage.wizard)} duels you in a sealed arena. His question shows across the top of the screen, and you answer by jumping up into the lettered block, A to D, while you dodge his spells. You need ${lesson.trial} right answers to banish him. These are his questions, drawn from all ${questions.length} in his bank. The hints work the same as in the game: ask once for his riddle, and ask again for him to rule out a wrong answer.</p>
    <div class="trial" data-trial>
      <noscript><p>The practice trial needs JavaScript. You can still play the game to sit the real one.</p></noscript>
    </div>
    <script type="application/json" id="trial-data">${data}</script>
  </section>
  ${pager}
</article>`;
  return page(`${lesson.topic} (${stage.name})`, body, prefix, {
    active: "lessons/",
    description: `Stage ${stage.id} of Dunder Quest teaches ${lesson.topic}: the lore scrolls, the stage puzzle, and a practice run of ${stage.wizard}'s trial.`,
    scripts: `<script src="${prefix}static/trial.js"></script>`,
    path: `lessons/${stage.slug}/`, image: `${stage.slug}.png`,
    imageAlt: `Stage ${stage.id}, ${stage.name}: ${lesson.topic}, with ${stage.wizard}'s duel question on screen.`,
  });
}

export function buildLessonsIndex(bank: Json, prefix: string): string {
  const items = STAGES.map((stage) => {
    const lesson = bank[String(stage.id)];
    const scrollNames = lesson.scrolls.map((s: Json) => esc(s.title)).join(", ");
    return `<li style="--tint:${stage.tint}"><a href="${stageUrl(stage, prefix)}">
  <span class="li-stage">Stage ${stage.id} · ${esc(stage.name)}</span>
  <span class="li-topic">${esc(lesson.topic)}</span>
  <span class="li-scrolls">${scrollNames}</span>
  <span class="li-meta">${lesson.scrolls.length} scrolls · ${lesson.questions.length} questions · ${esc(cap(stage.wizard))}</span>
</a></li>`;
  });
  const body = `
<section class="section page-head">
  <p class="kicker">Lessons</p>
  <h1>The Python you learn on the trail</h1>
  <p class="lede">Every scroll, puzzle and guardian question from the game, one stage per page. Read them before you play, or come back after a stage to review. All the code is plain Python 3, so you can paste any snippet into a Python prompt and run it.</p>
</section>
<ol class="lesson-list">${items.join("")}</ol>`;
  return page("Lessons", body, prefix, {
    active: "lessons/", description: "All six Python lessons from Dunder Quest: lists, dictionaries, loops, conditions, functions and comprehensions.",
    path: "lessons/", image: "lessons.png", imageAlt: "The six Python topics in Dunder Quest, one per stage.",
  });
}

export function buildGuide(prefix: string): string {
  const controls = [
    ["Move", "A / D or ← / →", "D-pad or left stick", "Arrow buttons, bottom left"],
    ["Jump", "Space, W or ↑ (hold to jump higher and float)", "A / Cross", "Jump button, bottom right"],
    ["Confirm, next card", "Space or Enter", "A / Cross", "Tap anywhere"],
    ["Pause and Spellbook", "Esc or P", "Start / Options", "Pause, top right"],
    ["Back to world map", "M", "LB / L1", "Pause, then World map"],
    ["Ask the guardian for a hint", "H", "Y / Triangle", "? button, during a duel"],
    ["Fullscreen", "F11", "", "Fullscreen on the title screen (not on iPhone)"],
  ];
  const rows = controls.map(([a, k, p, t]) => `<tr><th scope=row>${a}</th><td data-label=Keyboard>${k}</td><td data-label=Gamepad>${p || "-"}</td><td data-label=Touch>${t}</td></tr>`).join("");
  const things: [string, number, number, string, string][] = [
    ["tin.png", 12, 12, "Tin of spam", "The collectible. Each stage counts how many you found, and your best count shows on the world map."],
    ["cache_stone.png", 16, 16, "Cache stone", "Bump it from below and it gives you its tin. It only does this once."],
    ["clay_brick.png", 16, 16, "Clay brick", "Jump into it from below to break it."],
    ["bunny.png", 20, 12, "Killer bunny", "Looks harmless. Walks back and forth on its ledge. Landing on it beats it. Touching it from the side knocks you out."],
    ["tile_ash.png", 16, 16, "Ash shelf", "Cracks under your feet, then falls. Keep moving. It comes back when you respawn."],
    ["lantern_lit.png", 12, 28, "Lantern", "A checkpoint. Walk past it to light it, and that's where you come back after a fall."],
    ["castle_gate.png", 24, 40, "Castle gate", "The exit. It's behind the guardian's barrier, so you have to win his duel before you can reach it. When you get there, watch the sky."],
    ["foes/foe_1.png", 12, 18, "Guardians", "Each stage ends in a guardian's arena: the Knight Who Says Mi, the Cheesemonger, Tom the Enchanter, the Under-Minister, the Bridgekeeper and the Taunting Knight. Walk in and the duel starts. Touching him knocks you back."],
  ];
  const cards = things.map(([img, w, h, name, text]) =>
    `<li><span class="sprite"><img src="${prefix}static/img/${img}" alt="" width="${w * 3}" height="${h * 3}"></span><div><h3>${name}</h3><p>${text}</p></div></li>`,
  ).join("");
  const body = `
<section class="section page-head">
  <p class="kicker">How to play</p>
  <h1>Field guide to the trail</h1>
  <p class="lede">Dunder Quest is a side-scrolling platformer. You play as a squire on a quest for the Grail, clopping coconut halves for want of a horse, and you clear a stage by reaching its castle gate. There are six stages, and clearing one opens the next on the world map.</p>
  <a class="btn" href="${prefix}play/">Play in your browser</a>
</section>

<section class="section" aria-labelledby="controls-h">
  <h2 id="controls-h">Controls</h2>
  <div class="table-wrap"><table class="controls">
    <thead><tr><th scope=col>Action</th><th scope=col>Keyboard</th><th scope=col>Gamepad</th><th scope=col>Touch</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="fine">Holding jump floats you for a moment at the top and carries you further. Let go and you drop fast. In the browser, the game can't play sound until you press a key, click or tap once. The title screen takes care of that with your first press. On a phone, the buttons appear once you start a stage; in the Spellbook, tap the sides of the screen to turn pages.</p>
</section>

<section class="section" aria-labelledby="things-h">
  <h2 id="things-h">What you'll meet</h2>
  <ul class="things">${cards}</ul>
  <p>Glowing <b>ember tiles</b> knock you out if you touch them. A fall sends you back to the last lantern you lit, or to the start of the stage, and the clock keeps running.</p>
</section>

<section class="section" aria-labelledby="lessons-h">
  <h2 id="lessons-h">Lessons, puzzles and the guardian's duel</h2>
  <div class="two">
    <figure class="shot"><img src="${prefix}static/img/shots/tour_amber_hint2.png" alt="The guardian's duel with one wrong answer dimmed and its block cracked after a second hint" width="480" height="270" loading="lazy"><figcaption>After a second hint, the guardian rules out one wrong answer and its block cracks.</figcaption></figure>
    <div>
      <p><b>Lore scrolls</b> teach the stage's topic. Touching one pauses the game and opens its card. Press Space or tap to keep going.</p>
      <p><b>The stage puzzle</b> is the way forward. Slates in the scenery show its code, and blocks you bump from below run it. Only the right answer builds the path. The <a href="${prefix}lessons/">lesson pages</a> explain each one.</p>
      <p><b>The guardian's duel</b> starts when you walk into his arena at the end of the stage. A seal closes behind you, his question appears across the top of the screen, and four lettered blocks hang over the floor. Jump up into the block with the right answer. Each right answer breaks one ward, the pips above his name. A wrong answer cracks that block, zaps you, and brings a different question. He mostly asks about scrolls you've read, so reading them on the way pays off.</p>
      <p><b>His spells:</b> after giving you a moment to read, he casts. Ward waves roll along the floor, so jump them. From Cave of the Bunny on, hexes mark a spot and then strike, so step aside. You have three sparks, shown next to his name. A spell, a zap or bumping into him costs one. Lose all three and you wake at the lantern outside, but the wards you broke stay broken. The clock stops for the whole duel.</p>
      <p><b>Hints:</b> press H (or tap the ? button) once for his riddle and a reminder of the scroll the question comes from. Press it again and he rules out one wrong answer, and its block cracks. There's no third hint.</p>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="book-h">
  <h2 id="book-h">Spellbook, results and saving</h2>
  <div class="two">
    <div>
      <p><b>Spellbook:</b> pause with Esc or the Pause button to open it. It keeps every scroll you've read, so you can study before a trial.</p>
      <p><b>Results:</b> when you clear a stage, you see your tins, time and falls. Your best time and tin count for each stage show on the world map.</p>
      <p><b>Saving</b> happens automatically. In the browser, your progress is stored in that browser on that device, so clearing site data erases it. The desktop builds save to a file in the Godot user folder: <code>%APPDATA%\\Godot\\app_userdata\\Dunder Quest\\</code> on Windows, <code>~/Library/Application Support/Godot/app_userdata/Dunder Quest/</code> on macOS, and <code>~/.local/share/godot/app_userdata/Dunder Quest/</code> on Linux. To start over, choose <em>New game</em> on the title screen and press it a second time to confirm.</p>
    </div>
    <figure class="shot"><img src="${prefix}static/img/shots/tour_amber_book.png" alt="The Spellbook in the pause menu listing scrolls read so far" width="480" height="270" loading="lazy"><figcaption>The Spellbook, from the pause menu.</figcaption></figure>
  </div>
</section>`;
  return page("How to play", body, prefix, {
    active: "guide/", description: "Controls, enemies, checkpoints, lore scrolls, the guardian's trial and saving in Dunder Quest.", path: "guide/",
  });
}

export const TRAILER_FACTS = [
  ["Length", "72 seconds, with a cold open"],
  ["Music", "A brass-band march, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Drawn at 480×270, scaled ×4 for 1080p and ×8 for 4K"],
];
export const TRAILER_CUTS = [
  ["4K master", "3840×2160, 60 fps", "YouTube"],
  ["1080p master", "1920×1080, 60 fps", "itch.io, press"],
  ["Thumbnail", "1920×1080, from the Cave of the Bunny duel", "YouTube, the home page"],
  ["Vertical Short", "1080×1920, under 60 s", "Shorts, TikTok, Reels (coming)"],
  ["GIF loops", "3–6 s of the bridge and a duel", "Social posts (coming)"],
];
// What goes in YouTube's upload form. The chapter times are the cut's bars:
// the gadgets at bar 8, the duels at bar 20, the end card at bar 28 (see
// `edit()` in tools/make_trailer.py). YouTube ignores chapters shorter than
// 10 s, so the 8 s cold open shares the first one.
export const YOUTUBE_TITLE = "Dunder Quest – Learn Python on a Very Silly Grail Quest | Official Trailer";
export const YOUTUBE_DESCRIPTION = `Python is named after Monty Python. So we made learning it a quest for the Grail.

Dunder Quest is a free pixel-art platformer where every stage teaches a piece of real Python. Slice a list to lay a bridge. Hash a key into the right bucket. Loop a lift up a cave wall. Then face the guardian at the exit, from the Knight Who Says Mi to the Bridgekeeper, who asks his questions... four. Answer by jumping into the right block while you dodge his spells.

▶ Play free in your browser: ${SITE_URL}play/
▶ Windows, macOS and Linux: ${SITE_URL}${QUEST_PAGE}#download
▶ Every lesson and question: ${SITE_URL}lessons/
▶ Prefer JavaScript? Flatmates.js: ${SITE_URL}flatmates/
▶ Or Rust? Curb Your Oxidation: ${SITE_URL}curb/
▶ Or Git? Prince of Versions: ${SITE_URL}prince/

What's inside
• 6 stages, 6 Python topics: lists, dictionaries, loops, booleans, functions, comprehensions
• 63 quiz questions, each checked against a real Python interpreter
• Lore scrolls and a Spellbook to study before each duel
• A squire, two coconut halves, killer bunnies, tins of spam, and a giant foot
• Keyboard, gamepad or touch. No signup.

How it was made
Opus 5.5 built the whole game: every line of Godot code, the pixel art painted from Python scripts, this website, and this trailer, cut from a scripted gameplay capture with no video editor. Image and music models made the backgrounds and soundtrack. My part was prompting and playtesting.
Source: ${REPO}

0:00 Six stages to the Grail
0:22 Your code builds the world
0:46 Guardian duels
1:02 Play free

A fan homage. Not affiliated with or endorsed by Monty Python.

#python #learnpython #indiegame #pixelart #godot #codinggame`;
export const YOUTUBE_TAGS = "learn python, python for beginners, coding game, educational game, pixel art, indie game, "
  + "godot, monty python, holy grail, dunder quest";
export const DQ_THUMB_ALT = GAMES["dunder-quest"].trailer.thumbAlt;
export function tagPlayPage(index: string): void {
  const desc = "Play Dunder Quest, a pixel-art platformer that teaches Python, right in your browser.";
  tagGamePage(index, "Play Dunder Quest", desc, "play/", "home.png", HOME_ALT, "dunder-quest");
}
