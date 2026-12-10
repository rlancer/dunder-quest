/**
 * Build the Dunder Quest website into a static folder.
 *
 * The site root is a splash of every game, the Dunder Club's invitation and
 * the newest game out front; Dunder Quest's own page is `dunder-quest/`. Every lesson page comes from `data/lessons.json`, the same bank the game
 * reads, so the scrolls and the guardian's questions on the site are the ones
 * the player meets on the trail. The web export of the game goes in `play/`
 * beside the pages (`scripts/export_web.sh` puts it there). Flatmates.js, the
 * JavaScript game, gets its own page in `flatmates/` and its export in
 * `flatmates/play/`, and Curb Your Oxidation, the Rust game, the same in
 * `curb/` and `curb/play/`. Prince of Versions, the Git
 * game, is in `prince/` and `prince/play/`, with a card of its own, and
 * Just One More JOIN, the SQL game, in `lieutenant/` and `lieutenant/play/`,
 * The Good, the Bad and the Greedy, the regex game, in `greedy/` and
 * `greedy/play/`, Yes, Shell!, the shell game, in `shell/` and
 * `shell/play/`, A Game About Nothing, the HTTP game, in `nothing/` and
 * `nothing/play/`, Docker Who, the Docker game, in `who/` and `who/play/`,
 * and Grid Designs, the CSS game, in `grid/` and `grid/play/`.
 * The blog is `blog/`, a page for each post in `site/blog/`.
 *
 *     bun site/build.ts build/site
 *     bun site/build.ts --play build/site/play/index.html
 *     bun site/build.ts --flatmates build/site/flatmates/play/index.html
 *     bun site/build.ts --curb build/site/curb/play/index.html
 *     bun site/build.ts --prince build/site/prince/play/index.html
 *     bun site/build.ts --lieutenant build/site/lieutenant/play/index.html
 *     bun site/build.ts --greedy build/site/greedy/play/index.html
 *     bun site/build.ts --shell build/site/shell/play/index.html
 *     bun site/build.ts --nothing build/site/nothing/play/index.html
 *     bun site/build.ts --who build/site/who/play/index.html
 *     bun site/build.ts --grid build/site/grid/play/index.html
 */

import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { type Counter, asked, respond, wire } from "../games/nothing/http/counter.ts";
import { gameIcon, gamePage, menuScript, siteNav } from "./static/social/bar.ts";
import { clubJoinHtml } from "./static/social/club_button.ts";
import { SKY_ART, skyHtml } from "./sky.ts";
import { GAMES, RELEASED, isNew, type GameDef, type GameKey } from "./static/social/games.ts";
import { Pixels } from "../deploy/src/png.ts";
import { THEMES } from "../deploy/src/cards.ts";
import { QUESTIONS, QUIZ_NAMES, QUIZ_SLUGS, type Quiz, loadQuizzes, rankFor } from "./quiz/quiz.ts";
import { KINDS, type Post, type PostKind, longDate, postLinks, readPost, renderHtml, sortPosts } from "../deploy/src/post.ts";

const SITE = import.meta.dir;
const ROOT = resolve(SITE, "..");
const QUEST = join(ROOT, "games", "dunder-quest");
const FLATMATES = join(ROOT, "games", "flatmates");
const CURB = join(ROOT, "games", "curb");
const PRINCE = join(ROOT, "games", "prince");
const LIEUTENANT = join(ROOT, "games", "lieutenant");
const GREEDY = join(ROOT, "games", "greedy");
const SHELL = join(ROOT, "games", "shell");
const NOTHING = join(ROOT, "games", "nothing");
const WHO = join(ROOT, "games", "who");
const GRID = join(ROOT, "games", "grid");
const REPO = "https://github.com/rlancer/dunder-quest";
// Social previews need absolute URLs, so every page points at production,
// even when built for the dev deploy.
const SITE_URL = "https://dunderquest.com/";
// Cloudflare Web Analytics site token (dashboard: Analytics & Logs, Web
// Analytics). It's public, since it ships in every page. Empty leaves the
// beacon out.
const CF_ANALYTICS_TOKEN = "6befdb51293b4efc966f8490afb169c8";
// The trailer on YouTube (built by tools/make_trailer.py). Dunder Quest's page
// shows its thumbnail and only loads the player once someone clicks it.
const TRAILER_ID = "7a-I7FzQdD8";
// Flatmates.js's trailer, once it's on YouTube. Empty shows the thumbnail
// without a player.
const FM_TRAILER_ID = "EJ2w4MgKSpU";
// Curb Your Oxidation's trailer, once it's on YouTube: paste its video ID
// here. Empty leaves the trailer off the /curb/ page.
const CURB_TRAILER_ID = "QZsFLN5z7R4";
// Prince of Versions' trailer (games/prince/tools/make_trailer.py), once it's
// on YouTube: paste its video ID here. Empty leaves the trailer off the
// /prince/ page and the splash's card, and shows the thumbnail alone on the
// brand kit.
const PRINCE_TRAILER_ID = "BGxekAJEUNA";
// Just One More JOIN's trailer (games/lieutenant/tools/make_trailer.py), on
// YouTube. Empty leaves the trailer off the
// /lieutenant/ page and shows the thumbnail alone on the brand kit.
const JOIN_TRAILER_ID = "ojUvSRr5Uq8";
// The Good, the Bad and the Greedy's trailer (games/greedy/tools/make_trailer.py),
// once it's on YouTube: paste its video ID here. Empty leaves the trailer off
// the /greedy/ page and the splash's card, and shows the thumbnail alone on
// the brand kit.
const GREEDY_TRAILER_ID = "zsXZ5G07tcc";
// Yes, Shell!'s trailer (games/shell/tools/make_trailer.py), once it's on
// YouTube: paste its video ID here. Empty leaves the trailer off the /shell/
// page and the splash's card, and shows the thumbnail alone on the brand kit.
const SHELL_TRAILER_ID = "";
// A Game About Nothing's trailer (games/nothing/tools/make_trailer.py), once
// it's on YouTube: paste its video ID here. Empty leaves the trailer off the
// /nothing/ page and the splash's card, and shows the thumbnail alone on the
// brand kit.
const NOTHING_TRAILER_ID = "Vv5iIuROf7Q";
// Docker Who's trailer, once there is one and it's on YouTube: paste its
// video ID here. Empty leaves the trailer off the /who/ page and the
// splash's card.
const WHO_TRAILER_ID = "nv5hdjsDqvU";
// Grid Designs' trailer (games/grid/tools/make_trailer.py), once it's on
// YouTube: paste its video ID here. Empty leaves the trailer off the /grid/
// page and the splash's card, and shows the thumbnail alone on the brand kit.
const GRID_TRAILER_ID = "SMZ90m7wcv4";
// The channel every trailer goes up on.
const CHANNEL = "https://www.youtube.com/@dunderquest";
// A rolling release CI refreshes on every push to main.
const DOWNLOADS = `${REPO}/releases/download/builds`;
const RELEASE_PAGE = `${REPO}/releases/tag/builds`;

// deno-lint-ignore no-explicit-any
type Json = any;

type Stage = {
  id: number; slug: string; name: string; wizard: string; x: number; y: number; tint: string; shot: string;
  puzzle_title: string; puzzle_code: string; puzzle: string; spoiler: string;
};

// Stage facts the lesson bank doesn't carry: names and map spots match
// `common/game_progression.gd` and `levels/world_map.gd`, and each puzzle
// is the gadget its `levels/level_0N.gd` builds. `x`/`y` place the marker on
// `static/img/trail_map.png`, the world map cropped 22px from the top.
// `wizard` is the guardian's name as it reads mid-sentence ("the Bridgekeeper").
const STAGES: Stage[] = [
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
const IMAGES: Record<string, string> = {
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
const SHOTS = [
  "tour_amber_scroll.png", "tour_amber_duel.png", "tour_amber_hint2.png",
  "tour_amber_book.png", "tour_bridge_built.png",
];
const FONTS: Record<string, string> = {
  "PixelifySans.ttf": "assets/fonts/PixelifySans.ttf",
  "VT323.ttf": "assets/fonts/VT323.ttf",
};

const BUILTINS = new Set(["print", "range", "len", "sum", "min", "max", "sorted", "list", "dict",
  "set", "str", "int", "hash", "ord", "abs", "enumerate", "zip", "type", "bool"]);
// Python's keyword.kwlist.
const PY_KEYWORDS = new Set(["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class",
  "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is",
  "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"]);

function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

// Every literal replace, in full: String.replace would read `$` in the
// replacement as a pattern.
function rep(text: string, from: string, to: string): string {
  return text.split(from).join(to);
}

// A string's length in characters, not UTF-16 units, so an emoji counts once,
// as it does in YouTube's and the platforms' limits.
function len(text: string): number {
  return [...text].length;
}

// JSON with Python's spacing (", " and ": "), the way trial.js and pad.js
// have always been fed it. `ascii` escapes everything past ~ as \uXXXX.
function pyJson(value: Json, ascii = true): string {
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
const PY_TOKEN = new RegExp([
  /(?<c>#[^\n]*)/u.source,
  /(?<s>(?<![\p{L}\p{N}_])(?:[rR][bBfF]?|[bBfF][rR]?|[uU])?(?:'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\[\s\S]|[^'\\\n])*'|"(?:\\[\s\S]|[^"\\\n])*"))/u.source,
  /(?<w>[\p{L}_][\p{L}\p{N}_]*)/u.source,
  /(?<n>(?:0[xX](?:_?[0-9a-fA-F])+|0[oO](?:_?[0-7])+|0[bB](?:_?[01])+|(?:\d(?:_?\d)*(?:\.(?:\d(?:_?\d)*)?)?|\.\d(?:_?\d)*)(?:[eE][+-]?\d(?:_?\d)*)?[jJ]?))/u.source,
  /(?<q>['"])/u.source,
].join("|"), "gu");

/** Python source as HTML spans. Falls back to plain text on a bad token. */
function highlight(code: string): string {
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

function codeBlock(code: string, label = ""): string {
  const head = label ? `<figcaption>${esc(label)}</figcaption>` : "";
  return `<figure class="code">${head}<pre><code>${highlight(code)}</code></pre></figure>`;
}

function stageUrl(stage: Stage, prefix: string): string {
  return `${prefix}lessons/${stage.slug}/`;
}

// The logo, `__dunder_quest__`: the name written as a real Python dunder.
// Screen readers get the plain name. On a narrow screen it breaks after
// `dunder_`.
const WORDMARK = '<span class="wordmark"><span class="sr">Dunder Quest</span>'
  + '<span aria-hidden="true"><i>__</i>dunder_<wbr>quest<i>__</i></span></span>';

// The site root is a splash of every game; Dunder Quest's own page is
// `dunder-quest/`, and its pages' logo goes there.
const QUEST_PAGE = "dunder-quest/";
const NAV: [string, string][] = [["lessons/", "Lessons"], ["guide/", "How to play"], [`${QUEST_PAGE}#download`, "Download"], ["", "All games"]];
/** The site-wide bar: a Games menu, Leaderboards and the Dunder Club (static/social/bar.ts), which the Worker's pages share. */
const HOME_NAV = "site";
/** A page that belongs to the whole site, not to one game: the site-wide bar, and a Play button that goes to the list of games. */
const SITE_PAGE = { nav: HOME_NAV, brand: "", play: "#games" } as const;

/** What each game teaches, where the name in games.ts (`lang`) isn't how a sentence would put it. */
const TOPICS: Partial<Record<GameKey, string>> = { greedy: "regex", shell: "the shell" };
const topic = (key: GameKey): string => TOPICS[key] ?? GAMES[key].lang;
/** "Python, JavaScript and Rust": every game's subject, oldest game first. */
function topicList(): string {
  const all = RELEASED.map(topic);
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

/** Social preview and analytics tags. `path` is the page's address under
 * the site root, or null for pages with no address of their own (the 404). */
function headTags(title: string, description: string, path: string | null, image: string, alt: string): string {
  const url = path !== null ? `${SITE_URL}${path}` : "";
  const tags = [
    url ? `<link rel="canonical" href="${url}">` : "",
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Dunder Quest">',
    '<meta property="og:locale" content="en_US">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    url ? `<meta property="og:url" content="${url}">` : "",
    `<meta property="og:image" content="${SITE_URL}static/img/og/${image}">`,
    `<meta property="og:image:secure_url" content="${SITE_URL}static/img/og/${image}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    `<meta property="og:logo" content="${SITE_URL}static/img/og/logo.png">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${SITE_URL}static/img/og/${image}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
    '<meta name="theme-color" content="#15122a">',
  ];
  if (CF_ANALYTICS_TOKEN) {
    tags.push(`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${CF_ANALYTICS_TOKEN}"}'></script>`);
  }
  return tags.filter((t) => t).join("\n");
}

/** A guardian's name at the start of a line: "the Bridgekeeper" -> "The Bridgekeeper". */
function cap(text: string): string {
  return text.slice(0, 1).toUpperCase() + text.slice(1);
}

const HOME_ALT = "Dunder Quest title art: a squire clapping coconut halves looks out over a misty valley toward a shining castle.";

type PageOptions = {
  active?: string; description?: string; scripts?: string; path?: string | null; image?: string; imageAlt?: string;
  nav?: [string, string][] | typeof HOME_NAV; brand?: string; play?: string; fonts?: string; fullTitle?: string; foot?: string;
  social?: boolean;
  /** Keep the page out of search engines (the club's leave page). */
  noindex?: boolean;
  /** More for the <head> (the blog's feed). */
  head?: string;
};

/** The sky behind every page() page: the same on all of them, so it's made once. */
const SKY = skyHtml();

function page(title: string, body: string, prefix: string, {
  active = "", description = "", scripts = "", path = null, image = "home.png", imageAlt = HOME_ALT,
  nav = NAV, brand = QUEST_PAGE, play = "play/", fonts = "", fullTitle = "", foot = "", social = false, noindex = false, head = "",
}: PageOptions = {}): string {
  const site = nav === HOME_NAV;
  const links = nav === HOME_NAV ? siteNav(prefix, active) : nav.map(([href, label]) => {
    const current = active && active === href ? ' aria-current="page"' : "";
    return `<a href="${prefix}${href}"${current}>${label}</a>`;
  }).join("");
  // The footer names every game, newest first, so a new one needs no edit here.
  const games = [...RELEASED].reverse().map((key) => `<a href="${gamePage(key, prefix)}">${esc(GAMES[key].name)}</a>`).join(" · ");
  const quest = site ? "" : ` · <a href="${prefix}play/">Play Dunder Quest</a> · <a href="${prefix}lessons/">Lessons</a> · <a href="${prefix}guide/">How to play</a>`;
  const current = (href: string) => (path === href ? ' aria-current="page"' : "");
  fullTitle = fullTitle || (!title ? "Dunder Quest" : `${title} · Dunder Quest`);
  const desc = description || "Dunder Quest is a pixel-art platformer that teaches Python. Play it in your browser or download it.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ""}
${headTags(fullTitle, desc, path, image, imageAlt)}
<link rel="icon" href="${prefix}static/img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400${fonts}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/style.css">${social ? "\n" + SOCIAL_CSS : ""}${head ? "\n" + head : ""}
</head>
<body>
${SKY}
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="${prefix}${brand}"><img src="${prefix}static/img/squire.png" alt="" width="16" height="24">${WORDMARK}</a>
  <nav aria-label="Site">${links}</nav>
  <a class="btn btn-small" href="${prefix}${play}">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p><img src="${prefix}static/img/tin.png" alt="" width="12" height="12"> ${foot || (site ? `Dunder Quest. Pixel-art games that teach ${topicList()}.` : "Dunder Quest. A squire's quest for the Grail, and six lessons of Python on the way.")}</p>
  <p class="fine">Python is named after Monty Python, so the quest is a Holy Grail homage. Python programmers call names like <code>__init__</code> “dunders”, short for <b>d</b>ouble <b>under</b>score. Say <code>__quest__</code> out loud and you get the name.</p>
  <p class="foot-games">${games}</p>
  <p><a href="${prefix}">All games</a>${quest} · <a href="${prefix}leaderboards/"${current("leaderboards/")}>Leaderboards</a> · <a href="${prefix}me/"${current("me/")}>Your progress</a> · <a href="${prefix}blog/"${current("blog/")}>Blog</a> · <a href="${prefix}shorts/"${current("shorts/")}>Shorts</a> · <a href="${prefix}quiz/"${current("quiz/")}>Quizzes</a> · <a href="${prefix}club/"${current("club/")}>Dunder Club</a> · <a href="${prefix}feedback/"${current("feedback/")}>Feedback</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}">Source on GitHub</a> · <a href="${prefix}privacy/"${current("privacy/")}>Privacy</a> · <a href="${prefix}terms/"${current("terms/")}>Terms</a></p>
  <p><a class="help" href="${prefix}brand/" title="The brand kit">&gt;&gt;&gt; help(dunder_quest)</a></p>
  <p><a class="continue" href="#main"><span aria-hidden="true">CONTINUE? <b>9</b></span><span class="sr">Back to the top</span></a></p>
</footer>
${site ? menuScript(prefix) + "\n" : ""}<script src="${prefix}static/arcade.js" defer></script>
${scripts}${social ? "\n" + SOCIAL_JS : ""}
</body>
</html>
`;
}

function downloadsSection(prefix: string): string {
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

function buildHome(bank: Json, prefix = ""): string {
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

/** "Rust in Curb Your Oxidation, Python in Dunder Quest ... and CSS in Grid Designs", for the descriptions search engines show. */
function topicsInGames(order: GameKey[]): string {
  const all = order.map((key) => `${topic(key)} in ${GAMES[key].name}`);
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

/** What the home page says about a game, beyond what games.ts knows: a line or
 * two on what it is, the words on its link, and its art and trailer. A new
 * game needs an entry here and its key on the end of RELEASED in games.ts;
 * the page, the bar's menu and the footer follow from those. */
type HomeGame = { hook: string; more: string; alt: string; trailer: string; thumbAlt: string; cameo: Cameo };

/** A game's characters on the home page, in the gaps between its sections
 * (the lanes; `.lane`, `.wall` and `.parade` in style.css). `peek` is all a
 * new game needs: head-and-shoulders portraits from its `static/img/<game>/`,
 * who look over the wall above the leaderboard now and then. `trundle` is a
 * portrait that goes along behind the wall instead. `act` is one of the
 * hand-made turns in ACTS, for a game whose sprites have frames. */
type Cameo = { peek?: string[]; trundle?: string; act?: keyof typeof ACTS };
/** The hand-made turns: which lane each plays in ("top" is the ledge under
 * the hero, "band" the foot of the newest game's band, "wall" the wall the
 * portraits peek over), its actors, and who it sends to the parade along
 * the footer. An actor is a `.cm` with a looping `.go` and a `.pose`; a
 * marcher is a `.pm`; style.css moves them, by class. */
const actor = (name: string, extra = "") => `<span class="cm cm-${name}"><i class="go"></i><i class="pose"></i>${extra}</span>`;
const march = (...names: string[]) => names.map((name) => `<i class="pm pm-${name}"></i>`).join("");
const ACTS = {
  // The Grail waits past the bunny. The squire gallops up, thinks again, and a very large foot lands where he stood.
  quest: { lane: "top", html: '<i class="cm-grail"></i>' + actor("bunny") + actor("squire") + '<i class="cm-foot"></i>', parade: march("walks", "tom", "mi", "squire") },
  rewind: { lane: "top", html: actor("prince", '<i class="back"></i>'), parade: "" }, // the Prince runs in, raises the dagger, and is run back out
  door: { lane: "band", html: actor("null") + actor("lt"), parade: march("null", "lt") }, // the Lieutenant reaches the door, and turns round
  flat: { lane: "band", html: actor("jazz") + actor("clive"), parade: march("jazz", "clive") }, // Jazz stops to play; Clive would like to get on
  stare: { lane: "wall", html: '<i class="cm-barry"></i>', parade: "" }, // Barry squints over the wall, then despairs
} as const;
/** The sprite sheets the turns use, copied from the games' own art to static/img/cameo/. */
const CAMEO_SHEETS: [string, string][] = [
  [PRINCE, "prince"], [LIEUTENANT, "lt"], [LIEUTENANT, "null"], [FLATMATES, "clive"], [FLATMATES, "jazz"], [CURB, "barry"],
  [QUEST, "foe_1"], [QUEST, "foe_3"], [QUEST, "foe_4"],
];
/** The side-scroller scenery behind two of the lanes: a Dunder Quest stage's three parallax layers each, copied the same way. */
const CAMEO_SCENES = ["castle", "gorge"];
const scene = (name: string, extra: string, lane: string) =>
  `<div class="scene scene-${name}${extra}" aria-hidden="true"><i class="sc sc-far"></i><i class="sc sc-mid"></i><i class="sc sc-near"></i>${lane}</div>`;

/** The home page's lanes of characters, from each game's cameo, in release order. Decoration: hidden from readers and the keyboard. */
function cameoLanes(home: Record<GameKey, HomeGame>, img: (key: GameKey, file: string) => string): { top: string; band: string; wall: string; parade: string } {
  const lanes = { top: "", band: "" };
  const wall: string[] = [];
  let trundle = "", parade = "";
  for (const key of RELEASED) {
    const cameo = home[key].cameo;
    const face = (file: string) => `<img src="${img(key, file)}" alt="" width="72" height="72" loading="lazy">`;
    for (const file of cameo.peek ?? []) wall.push(face(file));
    if (cameo.trundle) trundle += `<span class="trundle">${face(cameo.trundle)}</span>`;
    const act = cameo.act && ACTS[cameo.act];
    if (!act) continue;
    if (act.lane === "wall") wall.push(act.html);
    else lanes[act.lane] += act.html;
    parade = act.parade + parade; // the oldest game leads, at the right
  }
  // Each head comes up at its own moment: the golden ratio spreads them round the loop however many there are.
  const peeks = wall.reverse().map((inner, i) => `<span class="peek" style="--i:${i};--t:${((i * 0.618) % 1).toFixed(3)}"><span>${inner}</span></span>`).join("");
  return {
    top: lanes.top && scene("castle", "", `<div class="lane lane-top">${lanes.top}</div>`),
    band: lanes.band && `<div class="lane lane-band" aria-hidden="true">${lanes.band}</div>`,
    wall: peeks && `<div class="wall" aria-hidden="true"><div class="wall-in" style="--count:${wall.length}">${trundle}${peeks}</div></div>`,
    parade: parade && scene("gorge", " scene-foot", `<div class="lane lane-foot"><span class="parade">${parade}</span></div>`),
  };
}

function homeGames(): Record<GameKey, HomeGame> {
  return {
    "dunder-quest": { cameo: { act: "quest" }, more: "Meet the squire", alt: HOME_ALT, trailer: TRAILER_ID, thumbAlt: DQ_THUMB_ALT,
      hook: "A platformer on a very silly quest for the Grail. Slice a list to lay a bridge, loop a lift up a cave wall, then duel the Bridgekeeper by jumping into the right answer." },
    flatmates: { cameo: { act: "flat" }, more: "Meet the flatmates", alt: FLATMATES_ALT, trailer: FM_TRAILER_ID, thumbAlt: FM_THUMB_ALT,
      hook: "Two mismatched flatmates in a very small Croydon flat. Swap between Clive and Jazz, and script the one you aren't playing." },
    curb: { cameo: { act: "stare" }, more: "Meet Barry", alt: CURB_ALT, trailer: CURB_TRAILER_ID, thumbAlt: CURB_THUMB_ALT,
      hook: "The borrow checker is the unwritten social contract. Settle ten petty disputes on the Westside in Rust, and Sharon interrupts at the exact line rustc rejects." },
    prince: { cameo: { act: "rewind" }, more: "Meet the Prince", alt: PV_ALT, trailer: PRINCE_TRAILER_ID, thumbAlt: PV_THUMB_ALT,
      hook: "A palace platformer where the dagger that turns back time is version control. It only rewinds to a commit, so you learn when to make one." },
    lieutenant: { cameo: { act: "door" }, more: "Meet the Lieutenant", alt: JJ_ALT, trailer: JOIN_TRAILER_ID, thumbAlt: JJ_THUMB_ALT,
      hook: "A rumpled homicide lieutenant, and five people who thought of everything. You watch each of them do it, then write the query that proves it." },
    greedy: { cameo: { peek: ["cast_kid.png", "cast_sheriff.png"] }, more: "Meet the Sheriff", alt: GR_ALT, trailer: GREEDY_TRAILER_ID, thumbAlt: GR_THUMB_ALT,
      hook: "A town where everybody is named Hobson, and the law is the wanted poster. Write each one as a regular expression, and catch only who it says." },
    shell: { cameo: { peek: ["cast_shell.png", "cast_chef.png"] }, more: "Meet the kitchen", alt: YS_ALT, trailer: SHELL_TRAILER_ID, thumbAlt: YS_THUMB_ALT,
      hook: "A sandwich shop that ran on shouting, and a chef who came home with a system. Every station is a command, and the pass is a pipe." },
    nothing: { cameo: { peek: ["cast_zelnick.png", "cast_stu.png"] }, more: "Meet the gang", alt: AN_ALT, trailer: NOTHING_TRAILER_ID, thumbAlt: AN_THUMB_ALT,
      hook: "Four friends, one coffee shop, and five counters in New York that run on rules. Every counter is a web server, and every errand is a request." },
    who: { cameo: { peek: ["cast_pid.png"], trundle: "cast_pruner.png" }, more: "Meet the Docker", alt: DW_ALT, trailer: WHO_TRAILER_ID, thumbAlt: DW_THUMB_ALT,
      hook: "A blue shipping container that's bigger than it looks, and the last of the Uptime Lords. Every command changes the dock, and when it goes wrong, rewind." },
    grid: { cameo: { peek: ["cast_al.png", "cast_hugh.png"] }, more: "Meet Hugh", alt: GD_ALT, trailer: GRID_TRAILER_ID, thumbAlt: GD_THUMB_ALT,
      hook: "A presenter in a linen jacket, five self-builds and the rain. Nobody carries the furniture: write the CSS and the room lays itself out." },
  };
}

/** The site root. The Dunder Club's invitation shares the top with the name;
 * then the newest game, with its trailer; then every other game, newest
 * first, as cards of one size; then the leaderboard, the blog's latest posts
 * and the club again. Nothing here names a game by hand: the order
 * is RELEASED's, so the page stays right as games and acts come out. */
function buildSplash(posts: Post[], prefix = ""): string {
  const home = homeGames();
  const newestFirst = [...RELEASED].reverse();
  const [latest, ...rest] = newestFirst;
  const img = (key: GameKey, file: string) => gameIcon(key, prefix).replace("icon.svg", file);
  const count = (key: GameKey) => `${GAMES[key].levels.length} ${GAMES[key].unit[GAMES[key].levels.length === 1 ? 0 : 1]}`;
  const levels = RELEASED.reduce((n, key) => n + GAMES[key].levels.length, 0);

  // The subjects lead to their quizzes, oldest game first, like /quiz/.
  const quizzes = allQuizzes();
  const chips = quizzes.map((quiz) =>
    `<li><a href="${prefix}quiz/${quizSlug(quiz)}/" style="--accent:${GAMES[quiz.game].accent}">${esc(QUIZ_NAMES[quiz.game])}</a></li>`).join("");
  const shorts = allShorts();
  // The newest four, one a game, so the band shows four subjects.
  const picked = shorts.filter((s, i) => shorts.findIndex((t) => t.game === s.game) === i).slice(0, 4);
  const shortCards = picked.map((s) => `
    <li style="--accent:${GAMES[s.game].accent}"><a href="${prefix}shorts/#${s.name}">
      <img src="${prefix}static/img/shorts/${s.name}.png" alt="" width="480" height="270" loading="lazy">
      <span class="kicker">${esc(topic(s.game))}</span><b>${esc(s.title)}</b></a></li>`).join("");
  // The club's card shows the last few games out, and an empty place for the next.
  const slots = RELEASED.slice(-4).map((key) => `<img src="${gameIcon(key, prefix)}" alt="" width="44" height="44">`).join("");

  const cast = cameoLanes(home, img);
  const def = GAMES[latest];
  const lessons = def.levels.map((level) => `<li>${esc(level.lesson)}</li>`).join("");
  const cards = rest.map((key) => {
    const game = GAMES[key];
    const about = gamePage(key, prefix);
    return `
    <li class="game" id="game-${key}" style="--accent:${game.accent}">
      <a class="game-art" href="${about}"><img src="${prefix}static/img/og/${game.og}" alt="${esc(home[key].alt)}" width="1200" height="630" loading="lazy"></a>
      <div class="game-copy">
        <p class="game-kick"><span class="kicker">Learn ${esc(topic(key))}</span>${isNew(key) ? '<span class="new">New</span>' : ""}<span class="game-count">${count(key)}</span></p>
        <h3><a href="${about}">${esc(game.name)}</a></h3>
        <p>${home[key].hook}</p>
        <div class="cta"><a class="btn btn-small" href="${prefix}${game.play.slice(1)}">Play<span class="sr"> ${esc(game.name)}</span></a><a class="game-more" href="${about}">${home[key].more} →</a>${
  home[key].trailer ? `<a class="game-more" href="https://www.youtube.com/watch?v=${home[key].trailer}">Trailer<span class="sr"> for ${esc(game.name)}</span> →</a>` : ""}</div>
      </div>
    </li>`;
  }).join("");

  const body = `
<section class="home-hero">
  <div class="home-pitch">
    <p class="prompt" aria-hidden="true">&gt;&gt;&gt; help(games)</p>
    <h1>${WORDMARK}</h1>
    <p class="tag">Learn real programming, a few minutes at a time. Free, in your browser.</p>
    <ul class="doors">
      <li><a href="${prefix}quiz/"><span class="door-kick">${quizzes.length} quizzes</span><b>Test yourself</b><span>Ten questions, three minutes, then share your score.</span></a></li>
      <li><a href="${prefix}shorts/"><span class="door-kick">${shorts.length} lessons</span><b>Learn in a minute</b><span>The trap first, then the fix, shown working.</span></a></li>
      <li><a href="#games"><span class="door-kick">${RELEASED.length} games</span><b>Play to learn</b><span>One skill each, start to finish, with a story.</span></a></li>
    </ul>
    ${resumePanel("any", "btn btn-small")}
    <p class="chips-label" id="chips-h">Take a quiz on</p>
    <ul class="chips" aria-labelledby="chips-h">${chips}</ul>
  </div>
  <aside class="club-card" id="club" aria-labelledby="club-h">
    <span class="club-stamp" aria-hidden="true">Free</span>
    <p class="kicker">Dunder Club</p>
    <h2 id="club-h">Know when the next game is ready</h2>
    <p>A new game, or a new act of one, comes out every few weeks. Club members get an email when it's ready to play, and the <a href="${prefix}blog/">blog</a>'s other posts in between.</p>
    <div class="club-slots" aria-hidden="true">${slots}<span class="club-next">?</span><span class="club-next-label">The next one:<br>we'll write</span></div>
    ${clubJoinHtml(`${prefix}club/`, "home")}
  </aside>
</section>

${cast.top}
<section class="section home-shorts" aria-labelledby="shorts-h">
  <p class="kicker">One-minute lessons</p>
  <h2 id="shorts-h">Learn something in a minute</h2>
  <p class="lede">Short videos, each about one thing people search for, acted by the characters of our games: the trap first, then the fix, shown working. Every one has its code and every word that's said on <a href="${prefix}shorts/">our page of lessons</a>.</p>
  <ul class="shorts-home">${shortCards}
  </ul>
  <div class="cta"><a class="btn btn-small" href="${prefix}shorts/">Every lesson</a><a class="btn btn-small btn-ghost" href="${prefix}quiz/">Every quiz</a></div>
</section>

<section class="latest" style="--accent:${def.accent}" aria-labelledby="latest-h">
  <div class="latest-in">
    <div class="latest-copy">
      <p class="game-kick"><span class="new">Just out</span><span class="kicker">Learn ${esc(topic(latest))}</span></p>
      <h2 id="latest-h">${esc(def.name)}</h2>
      <p class="lede">${home[latest].hook}</p>
      <p class="latest-count">${count(latest)}, in this order:</p>
      <ol class="latest-lessons">${lessons}</ol>
      <div class="cta">
        <a class="btn" href="${prefix}${def.play.slice(1)}">Play ${esc(def.name)}</a>
        <a class="btn btn-ghost" href="${gamePage(latest, prefix)}">${home[latest].more}</a>
      </div>
    </div>
    <div class="latest-media">
      ${trailerPlayer(home[latest].trailer, img(latest, "trailer.png"), home[latest].thumbAlt, def.name)}
    </div>
  </div>
  ${cast.band}
</section>

<section class="section" id="games" aria-labelledby="games-h">
  <p class="kicker">Every game</p>
  <h2 id="games-h">One game, one skill, start to finish</h2>
  <p class="lede">Each one teaches a single thing from the first step, with a cast and a story of its own. They're free, they run in your browser, and you never have to sign up to play.</p>
  <ul class="games">${cards}
  </ul>
  <p class="count"><b>${RELEASED.length}</b> games · <b>${levels}</b> levels · every snippet checked against the real thing, from Python and rustc to git, SQLite, bash, Docker and Chrome. Trailers are on <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
${cast.wall}

<section class="section" aria-labelledby="board-h">
  <p class="kicker">Leaderboard</p>
  <h2 id="board-h">Top of the class</h2>
  <p class="lede">Every level you clear in any game earns XP and puts you on the boards, with no sign-up. Finish a game and you get a certificate with your name on it, ready for LinkedIn.</p>
  <div class="dq-mini" id="dq-mini-board"></div>
  <div class="cta"><a class="btn btn-small" href="${prefix}leaderboards/">Every leaderboard</a><a class="btn btn-small btn-ghost" href="${prefix}me/">Your progress</a></div>
</section>

<section class="section" aria-labelledby="blog-h">
  <p class="kicker">From the blog</p>
  <h2 id="blog-h">Things we tried</h2>
  <p class="lede">What happened on the way to each game, the ideas that didn't make it included.</p>
  <ul class="posts posts-home">${posts.slice(0, 3).map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>
  <div class="cta"><a class="btn btn-small btn-ghost" href="${prefix}blog/">Every post</a></div>
</section>

<section class="section" aria-labelledby="club-end-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="club-end-h">Don't miss the next one</h2>
      <p class="lede">A new game, or a new act of one, comes out every few weeks. Join the club and we'll write when each one is ready to play. The newsletter is the <a href="${prefix}blog/">blog</a>, by email: that, now and then how a game got made, and nothing else.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "home-end")}</div>
  </div>
</section>
${cast.parade}
`;
  // Links to the old home's sections (in trailer descriptions, for one) now
  // belong to Dunder Quest's page.
  const old = `<script>if (/^#(download|trailer)$/.test(location.hash)) location.replace("${prefix}${QUEST_PAGE}" + location.hash);</script>`;
  return page("", body, prefix, {
    description: `Free pixel-art games that teach real programming: ${topicsInGames(RELEASED)}. Play them in your browser.`,
    path: "", ...SITE_PAGE, fullTitle: "Dunder Quest · Games that teach programming",
    scripts: `${old}\n<script src="${prefix}static/trailer.js"></script>\n<script src="${prefix}static/cameo.js" defer></script>`, social: true,
  });
}

/** /leaderboards/: every game's board and the overall one (site/static/social/boards.ts fills them). */
function buildLeaderboards(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Leaderboards</p>
  <h1>Who's learning fastest</h1>
  <p class="lede">Clear a level in any game and you're on the board, under a silly name you can change. No sign-up: your progress saves to the cloud as you play. Finish a game for a certificate with your name on it.</p>
  <div id="dq-boards"><noscript>The leaderboards need JavaScript.</noscript></div>
</section>
<section class="section">
  <h2>Latest certificates</h2>
  <div class="dq-feed" id="dq-feed"></div>
</section>`;
  return page("Leaderboards", body, prefix, {
    description: `Leaderboards for every Dunder Quest game: free pixel-art games that teach ${topicList()}. Clear a level and you're on the board.`,
    path: "leaderboards/", ...SITE_PAGE, active: "leaderboards/", social: true,
  });
}

/** /me/: your player, progress, certificates, screenshots, sign-in and save key (site/static/social/me.ts). */
function buildMe(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Your progress</p>
  <div id="dq-me"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Your progress", body, prefix, {
    description: "Your progress, certificates and screenshots across every Dunder Quest game.", path: "me/",
    ...SITE_PAGE, social: true,
  });
}

/** /feedback/: the feedback form in the page (site/static/social/feedback.ts). `?game=<key>` preselects a game. */
function buildFeedback(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Feedback</p>
  <h1>Tell us what you think</h1>
  <p class="lede">A bug, a level you're stuck on, an idea for the next game, or just what you liked. No sign-up needed.</p>
  <div class="dq-fb-page">
    <div class="dq-fb-card" id="dq-feedback"><noscript>The form needs JavaScript. You can also <a href="${REPO}/issues">open an issue on GitHub</a>.</noscript></div>
    <aside class="dq-fb-aside">
      <div class="dq-fb-note">
        <h2>What happens next</h2>
        <p>Rob, who makes these games, reads every message. Bugs get fixed, and good ideas end up in the next update.</p>
        <p>Leave an email and he can write back. Leave it out and it's anonymous.</p>
      </div>
      <div class="dq-fb-note">
        <h2>In a game?</h2>
        <p>Use the speech bubble at the top right of the game. It says which level you're on for you.</p>
      </div>
    </aside>
  </div>
</section>`;
  return page("Feedback", body, prefix, {
    description: "Send feedback about any Dunder Quest game, or the site: a bug, a level you're stuck on, or an idea. No sign-up.",
    path: "feedback/", ...SITE_PAGE, social: true,
  });
}

const CLUB_DESC = "Join the Dunder Club: an email when the next Dunder Quest game is ready to play, and the blog's other posts in between. Nothing else. Free.";

/** /club/: the Dunder Club, its join form (site/static/social/club.ts). `?from=<place>` says where the link was. */
function buildClub(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Know when the next game is ready</h1>
  <p class="lede">A new game, or a new act of one, comes out every few weeks. Join the Dunder Club and we'll write when each one is ready to play.</p>
  <div class="dq-fb-page">
    <div class="dq-fb-card" data-dq-club="club"><noscript>The form needs JavaScript.</noscript></div>
    <aside class="dq-fb-aside">
      <div class="dq-fb-note">
        <h2>What you get</h2>
        <p>The club's newsletter is the <a href="${prefix}blog/">blog</a>, by email: a post when a new game or act is ready, with a link to play it, and now and then the story of something we tried. That's all: no sales, and nothing that isn't on the blog.</p>
      </div>
      <div class="dq-fb-note">
        <h2>Google or email</h2>
        <p>Either way, every address on the list belongs to someone who asked to be on it. With Google you're in at once, because Google has already checked the address; with an email address, we send a link, and you're in once you click it. The club keeps your address and nothing else, and it isn't linked to your player: playing still needs no sign-up. Leaving deletes it.</p>
      </div>
    </aside>
  </div>
</section>`;
  return page("Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/", ...SITE_PAGE, active: "club/", social: true,
  });
}

/** /club/confirm/: where the link mailed to an address typed into the join form goes, with its code in `?t=`. Not for search engines. */
function buildClubConfirm(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Join the Dunder Club</h1>
  <div class="dq-card dq-club-step" id="dq-club-confirm"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Join the Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/confirm/", ...SITE_PAGE, social: true, noindex: true,
  });
}

/** /club/leave/: where every newsletter's unsubscribe link goes, with the member's code in `?t=`. Not for search engines. */
function buildClubLeave(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Leave the Dunder Club</h1>
  <div class="dq-card dq-club-step" id="dq-club-leave"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Leave the Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/leave/", ...SITE_PAGE, social: true, noindex: true,
  });
}

// ---- The blog ----
//
// site/blog/*.md, one post a file (deploy/src/post.ts says how they're
// written). The Dunder Club's newsletter is these posts, mailed: the admin
// area's editor (stats/src/routes/club.tsx) starts from one, and mail.ts
// draws it with the same parser this does, so the two can't drift apart.

const BLOG = join(SITE, "blog");
const BLOG_DESC = "The Dunder Quest blog: each new game when it's ready, and the things we tried that didn't work. It's the Dunder Club's newsletter too.";
/** The blog's feed, for a page's <head>. */
const feedLink = (prefix: string) => `<link rel="alternate" type="application/rss+xml" title="The Dunder Quest blog" href="${prefix}blog/feed.xml">`;

/** Every post, newest first. A post that names a game must name a real one. */
function loadPosts(): Post[] {
  const files = readdirSync(BLOG).filter((f) => f.endsWith(".md")).sort();
  const posts = files.map((f) => readPost(f, read(join(BLOG, f))));
  const seen = new Set<string>();
  for (const post of posts) {
    if (post.game && !(post.game in GAMES)) throw new Error(`site/blog: "${post.slug}" names a game that isn't in games.ts: ${post.game}`);
    if (seen.has(post.slug)) throw new Error(`site/blog: two posts are called "${post.slug}"`);
    seen.add(post.slug);
  }
  return sortPosts(posts);
}

const postGame = (post: Post): GameDef | null => (post.game ? GAMES[post.game as GameKey] : null);
const postUrl = (post: Post, prefix: string) => `${prefix}blog/${post.slug}/`;
const postDate = (post: Post) => `<time datetime="${post.date}">${longDate(post.date)}</time>`;

/** A post's art: its game's card, or a slate with what kind of post it is. */
function postArt(post: Post, prefix: string): string {
  const game = postGame(post);
  if (game) return `<img src="${prefix}static/img/og/${game.og}" alt="" width="1200" height="630" loading="lazy">`;
  return `<span class="post-slate post-slate-${post.kind}" aria-hidden="true"><b>${esc(KINDS[post.kind])}</b><i>${esc(longDate(post.date))}</i></span>`;
}

/** A post on the index and the home page: its art, what it is, its title and its summary. */
function postCard(post: Post, prefix: string, heading = "h2"): string {
  const game = postGame(post);
  return `
    <li class="post-card" data-kind="${post.kind}"${game ? ` style="--accent:${game.accent}"` : ""}>
      <a class="post-art" href="${postUrl(post, prefix)}" tabindex="-1" aria-hidden="true">${postArt(post, prefix)}</a>
      <div class="post-copy">
        <p class="post-kick"><span class="post-kind post-kind-${post.kind}">${esc(KINDS[post.kind])}</span>${postDate(post)}</p>
        <${heading}><a href="${postUrl(post, prefix)}">${esc(post.title)}</a></${heading}>
        <p>${esc(post.summary)}</p>
      </div>
    </li>`;
}

/** /blog/: every post, newest first, with a filter by kind that needs no script (`.blog:has(...)` in style.css). */
function buildBlogIndex(posts: Post[], prefix: string): string {
  const kinds = (Object.keys(KINDS) as PostKind[]).filter((kind) => posts.some((p) => p.kind === kind));
  const plural: Record<PostKind, string> = { news: "New games", tried: "Things we tried", notes: "Behind the scenes" };
  const filter = [["all", "Everything"], ...kinds.map((kind) => [kind, plural[kind]])].map(([value, label], i) =>
    `<label><input type="radio" name="kind" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`).join("");
  const body = `
<section class="section page-head blog">
  <p class="kicker">The blog</p>
  <h1>New games, and the things we tried</h1>
  <p class="lede">Each new game when it's ready to play, and what happened on the way, the ideas that didn't make it included. It's the Dunder Club's newsletter too, so <a href="${prefix}club/?from=blog">join the club</a> and each post comes to you.</p>
  <form class="post-filter" aria-label="Show">${filter}</form>
  <ul class="posts">${posts.map((post) => postCard(post, prefix)).join("")}
  </ul>
  <p class="fine">The blog began in December 2026. Posts dated before that were written then, and dated for when the thing happened. There's a <a href="${prefix}blog/feed.xml">feed</a> for readers that take one.</p>
</section>

<section class="section" aria-labelledby="blog-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="blog-club-h">Get the next post by email</h2>
      <p class="lede">The club's newsletter is this blog: a post when a new game is ready, and now and then the story of something we tried. Nothing else, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "blog")}</div>
  </div>
</section>`;
  return page("Blog", body, prefix, {
    description: BLOG_DESC, path: "blog/", ...SITE_PAGE, active: "blog/", social: true, head: feedLink(prefix),
  });
}

/** /blog/<slug>/: one post, with the game it's about, the club's invitation, and the posts either side of it. */
function buildBlogPost(post: Post, posts: Post[], prefix: string): string {
  const game = postGame(post);
  const at = posts.indexOf(post);
  const newer = posts[at - 1], older = posts[at + 1];
  const hero = game ? `
  <a class="post-hero" href="${gamePage(post.game as GameKey, prefix)}"><img src="${prefix}static/img/og/${game.og}" alt="${esc(homeGames()[post.game as GameKey].alt)}" width="1200" height="630"></a>` : "";
  const play = game ? `
  <div class="cta post-play"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${gamePage(post.game as GameKey, prefix)}">${homeGames()[post.game as GameKey].more}</a></div>` : "";
  const beside = (p: Post | undefined, label: string, cls: string) => (p
    ? `<a class="${cls}" href="${postUrl(p, prefix)}"><span>${label}</span><b>${esc(p.title)}</b></a>` : "<span></span>");
  const url = (href: string) => (href.startsWith("/") ? prefix + href.slice(1) : href);
  const body = `
<article class="section page-head post post-${post.kind}"${game ? ` style="--accent:${game.accent}"` : ""}>
  <p class="post-kick"><a class="post-kind post-kind-${post.kind}" href="${prefix}blog/">${esc(KINDS[post.kind])}</a>${postDate(post)}</p>
  <h1>${esc(post.title)}</h1>
  <p class="lede">${esc(post.summary)}</p>${hero}
  <div class="post-body">
${renderHtml(post.body, { url })}
  </div>${play}
</article>

<section class="section post-after" aria-labelledby="post-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="post-club-h">Get the next one by email</h2>
      <p class="lede">The club's newsletter is this blog: a post when a new game is ready, and now and then the story of something we tried. Nothing else, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "blog-post")}</div>
  </div>
  <nav class="post-nav" aria-label="More posts">
    ${beside(older, "← Before this", "post-older")}
    ${beside(newer, "After this →", "post-newer")}
  </nav>
  <p class="post-all"><a href="${prefix}blog/">Every post</a></p>
</section>`;
  return page(post.title, body, prefix, {
    description: post.summary, path: `blog/${post.slug}/`, ...SITE_PAGE, active: "blog/", social: true, head: feedLink(prefix),
    fullTitle: `${post.title} · Dunder Quest blog`,
    ...(game ? { image: game.og, imageAlt: homeGames()[post.game as GameKey].alt } : {}),
  });
}

/** /blog/feed.xml: every post in full, as RSS, with whole addresses. */
function buildBlogFeed(posts: Post[]): string {
  const url = (href: string) => (href.startsWith("/") ? SITE_URL + href.slice(1) : href);
  const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const items = posts.map((post) => `  <item>
    <title>${xml(post.title)}</title>
    <link>${SITE_URL}blog/${post.slug}/</link>
    <guid isPermaLink="true">${SITE_URL}blog/${post.slug}/</guid>
    <pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate>
    <category>${xml(KINDS[post.kind])}</category>
    <description>${xml(post.summary)}</description>
    <content:encoded><![CDATA[${renderHtml(post.body, { url }).replace(/]]>/g, "]]]]><![CDATA[>")}]]></content:encoded>
  </item>`).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>The Dunder Quest blog</title>
  <link>${SITE_URL}blog/</link>
  <atom:link href="${SITE_URL}blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>${xml(BLOG_DESC)}</description>
  <language>en</language>
${items}
</channel>
</rss>
`;
}

/** Fails the build if a post links to a page or shows a picture the built site doesn't have. */
function checkPostLinks(posts: Post[], out: string): void {
  const plays = new Set(Object.values(GAMES).map((game) => game.play));
  for (const post of posts) {
    for (const href of postLinks(post.body)) {
      if (!href.startsWith("/")) continue;
      const path = href.split(/[?#]/)[0];
      if (plays.has(path)) continue; // the games themselves are exported into the site after this (scripts/export_web.sh)
      const file = join(out, path.endsWith("/") ? `${path}index.html` : path);
      if (!existsSync(file)) throw new Error(`site/blog: "${post.slug}" links to ${href}, which the site doesn't have`);
    }
  }
}

/** /privacy/: what the site and the social layer (deploy/src/) keep. Google's consent screen links here. */
function buildPrivacy(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Privacy</p>
  <h1>What Dunder Quest keeps</h1>
  <p class="lede">As little as it can. There's no sign-up and no advertising, and no email address unless you give one: with your feedback, so we can reply, or to join the Dunder Club.</p>
  <h2>Playing</h2>
  <p>The games run in your browser. The first time you clear a level, the site makes you an anonymous player with a silly name you can change. Your browser keeps that player's key in its local storage; the server keeps only a scrambled copy of the key (its SHA-256), so it can recognise you but can't hand the key out.</p>
  <p>For each game the server keeps your save (the levels you've cleared, your best time, tries and collectibles), your experience points and your place on the leaderboards, the certificates you've earned with the name on them, and any screenshots you choose to upload with their captions. Your player name, scores, certificates and uploaded screenshots are public: that's what the leaderboards, certificate links and screenshot links are for.</p>
  <h2>Signing in with Google</h2>
  <p>Signing in with Google is optional; it lets your progress follow you to another device. When you do, Google tells the site who you are, and the site keeps only your Google account number. It doesn't keep your email address, name or picture, and it never sees your Google password.</p>
  <h2>Feedback</h2>
  <p>The feedback form (the speech bubble in every game, and the <a href="${prefix}feedback/">feedback page</a>) needs no sign-up. With your message the server keeps what it's about (which game, what kind, your rating if you gave one, and in a game, the level you're up to), the email address if you leave one, which is used only to reply to you, the path of the page you sent it from, your browser's name (its user-agent), and your player id if you have a player. Only the person who makes these games reads it; it's never shown to other players. To keep bots out, the form uses Cloudflare Turnstile, which checks your browser (usually without a puzzle), and the server counts messages from each address for a minute to stop floods, without keeping the address.</p>
  <h2 id="club">The Dunder Club</h2>
  <p>The <a href="${prefix}club/">Dunder Club</a> is optional and separate from playing. You join by signing in with Google, or by typing your email address and clicking the link we send to it, so every address on the list was given by its owner. With Google, Google shares your email address, and that's the only thing the club keeps from Google. An address typed in is kept for up to a week while it waits for its link to be clicked, gets that one email and nothing else, and is deleted if the link isn't clicked. The server also keeps where on the site you joined (the home page, a game's certificate, and so on) and when. It isn't tied to your player, even if you also sign in with Google to keep your progress. Members get the <a href="${prefix}blog/">blog</a> by email: a post when a new game or act is ready to play, and now and then one about how the games are made. Nothing else. The emails, and the link for an address typed in, are sent through Resend, an email service, which handles your address only to deliver them. Every one has a link to leave, and leaving deletes your address straight away.</p>
  <h2>Analytics and videos</h2>
  <p>The site counts visits with Cloudflare Web Analytics, which doesn't use cookies or follow you across sites. Trailers are YouTube videos embedded from youtube-nocookie.com, and the pages use Google Fonts.</p>
  <h2 id="youtube">YouTube</h2>
  <p>Our trailers and Shorts are on our YouTube channel, <a href="${CHANNEL}">@dunderquest</a>. We put them there with a small uploader of our own (<a href="${REPO}/blob/main/scripts/youtube_upload.py">its source is on GitHub</a>), which uses YouTube API Services. Only the person who makes these games runs it, on their own computer, signed in as the channel's owner. It never asks anyone else to sign in, and it reads and changes nothing but our channel: it checks it's signed in to @dunderquest, uploads our video with its title, description, tags and thumbnail, and adds it to our playlists. It doesn't collect, keep or share any information about viewers or other YouTube users. The only thing it keeps is the sign-in token Google gives it, on that one computer, and it can be withdrawn at any time in the Google account's <a href="https://security.google.com/settings/security/permissions">security settings</a>.</p>
  <p>Using YouTube, including the videos embedded on this site, is subject to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>, and Google's handling of your information is described in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
  <h2>Deleting it all</h2>
  <p><a href="${prefix}me/">Your progress</a> has a button that deletes your player and everything that belongs to it: saves, certificates, screenshots and any feedback you sent while you had a player. Clearing your browser's storage forgets the key on that device. Feedback sent as a guest isn't tied to anyone, so it can't be found to delete it; leave out anything you'd rather we didn't keep. The Dunder Club isn't part of your player either: leave it with the link in any of its emails.</p>
  <h2>Questions</h2>
  <p>Dunder Quest is open source: <a href="${REPO}">open an issue on GitHub</a>.</p>
</section>`;
  return page("Privacy", body, prefix, {
    description: "What Dunder Quest keeps about players, and how to delete it.", path: "privacy/",
    ...SITE_PAGE,
  });
}

/** /terms/: the terms of use. Rob approved the wording in December 2026; the YouTube API audit links here. */
function buildTerms(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Terms</p>
  <h1>Terms of use</h1>
  <p class="lede">Last changed 8 December 2026.</p>
  <h2>Playing the games</h2>
  <p>The games on dunderquest.com are free to play in your browser, with no sign-up. The games and this site are provided as they are, without any warranty. We do our best to keep everything working and every lesson correct, but we can't promise either.</p>
  <h2>Your player and what you post</h2>
  <p>Player names, captions on screenshots and anything else you post must not be abusive, hateful, sexual or someone else's personal information. We may hide or delete anything that breaks this, and remove players who keep doing it. Your scores, certificates and the screenshots you choose to upload are public. What we keep, and how to delete it, is on the <a href="${prefix}privacy/">privacy page</a>.</p>
  <h2>Don't break things</h2>
  <p>Don't try to cheat the leaderboards with scripts, flood the forms, or get at other players' data.</p>
  <h2 id="youtube">YouTube</h2>
  <p>Our videos are on YouTube, and watching them, including the ones embedded on this site, is covered by the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. How Google handles your information is in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
  <h2>The code</h2>
  <p>The source for the site and the games is public <a href="${REPO}">on GitHub</a>. The code is MIT-licensed; the games' art, music, voices, characters and stories are not.</p>
  <h2>Changes</h2>
  <p>We may update these terms; the date at the top says when they last changed. Questions: <a href="${REPO}/issues">open an issue on GitHub</a>.</p>
</section>`;
  return page("Terms of use", body, prefix, {
    description: "The terms for playing Dunder Quest's games and using the site.", path: "terms/",
    ...SITE_PAGE,
  });
}

/** A YouTube Short, from its shorts/<name>/short.json (shorts/README.md). */
type Short = {
  name: string; game: GameKey; title: string; lesson: string; video: string; published: string; background: string;
  code: { label: string; code: string[] }[]; script: { who: string; text: string }[];
};

const SHORTS_DESC = "One-minute programming lessons from the Dunder Quest games: the trap first, then the fix, shown working, with the code and every word that's said.";

/** Every Short that's public on YouTube, newest first: one with a video ID and the date it went public (`youtube.published`, which `--publish` writes). */
function loadShorts(): Short[] {
  const dir = join(ROOT, "shorts");
  const shorts: Short[] = [];
  for (const name of readdirSync(dir).sort()) {
    const file = join(dir, name, "short.json");
    if (!existsSync(file)) continue;
    const data = JSON.parse(read(file));
    const yt = data.youtube ?? {};
    if (!yt.video || !yt.published) continue;
    const where = `shorts/${name}/short.json`;
    if (!(data.game in GAMES)) throw new Error(`${where}: "game" ${data.game} isn't in games.ts`);
    if (!/^\d{4}-\d\d-\d\d$/.test(yt.published)) throw new Error(`${where}: "published" should be a date, YYYY-MM-DD`);
    if (!data.lesson?.length) throw new Error(`${where}: a public Short needs a "lesson", the code it teaches, for /shorts/`);
    // A CSS Short's lesson may show only declarations its beats put on screen, where the renderer checked them in Chrome.
    if (data.room) {
      const shown = new Map<string, Set<string>>();
      const put = (sel: string, css: string) => { if (!shown.has(sel)) shown.set(sel, new Set()); shown.get(sel)!.add(css); };
      for (const css of data.room.css ?? []) put(`.${data.room.name}`, css);
      for (const css of data.item?.css ?? []) put(`.${data.item.name}`, css);
      for (const beat of data.beats) for (const act of beat.do ?? []) {
        const sel = act.add ?? act.swap;
        if (sel) put(sel, act.to ?? act.css);
      }
      for (const block of data.lesson) {
        let sel = "";
        for (const line of block.code as string[]) {
          const open = line.match(/^(\S+) \{$/);
          if (open) { sel = open[1]; continue; }
          const decl = line.trim().replace(/;$/, "");
          if (decl && decl !== "}" && !shown.get(sel)?.has(decl)) throw new Error(`${where}: the lesson's "${sel} { ${decl} }" never goes on in the Short`);
        }
      }
    }
    shorts.push({
      name, game: data.game, video: yt.video, published: yt.published, background: data.background,
      title: yt.title.replace(/\s*#\w+/g, "").trim(),
      lesson: yt.description.split("\n\n")[0],
      code: data.lesson,
      script: data.beats.map((b: Json) => ({ who: data.cast[b.who].name, text: b.text })),
    });
  }
  return shorts.sort((a, b) => b.published.localeCompare(a.published) || a.name.localeCompare(b.name));
}
let shortsRead: Short[] | undefined;
const allShorts = (): Short[] => (shortsRead ??= loadShorts());

/** Links to a game's Shorts on /shorts/, for its own page ("" if it has none yet): "<a>How to center a div</a>, <a>...</a>". */
function gameShortLinks(key: GameKey, prefix: string): string {
  return allShorts().filter((s) => s.game === key)
    .map((s) => `<a href="${prefix}shorts/#${s.name}">${esc(s.title)}</a>`).join(", ");
}

/** A game page's "One-minute lessons" section, linking its Shorts on /shorts/ ("" until it has one). `cls` is the
 * page's section class, and `who` says who teaches ("Hugh and Big Al teach"): "section" draws the shared kicker-and-heading style, any other ("pv-section"...) a bare h2. */
function shortsSection(key: GameKey, prefix: string, cls: string, who: string): string {
  const links = gameShortLinks(key, prefix);
  if (!links) return "";
  const text = `<p>${esc(who)} in YouTube Shorts too: one thing people search for, the trap first and then the fix, in under a minute. ${links}. Each is on <a href="${prefix}shorts/">our page of Shorts</a> with the code it teaches and every word that's said.</p>`;
  const head = cls === "section"
    ? `<p class="kicker">Shorts</p>\n  <h2 id="shorts-h">One-minute lessons</h2>`
    : `<h2>One-minute lessons</h2>`;
  return `
<section class="${cls}" id="shorts"${cls === "section" ? ' aria-labelledby="shorts-h"' : ""}>
  ${head}
  ${text}
</section>
`;
}

/** /shorts/: every public Short as a mini lesson, so the lessons can be found from search and the site, not only on YouTube. */
function buildShorts(shorts: Short[], prefix: string): string {
  const items = shorts.map((s) => {
    const game = GAMES[s.game];
    const code = s.code.map((block) =>
      `<figure class="code"><figcaption>${esc(block.label)}</figcaption><pre><code>${esc(block.code.join("\n"))}</code></pre></figure>`).join("");
    const script = s.script.map((line) => `<li><b>${esc(line.who)}</b> ${esc(line.text)}</li>`).join("");
    return `
    <li class="short" id="${s.name}" style="--accent:${game.accent}">
      <a class="trailer short-player" href="https://www.youtube.com/shorts/${s.video}" data-yt="${s.video}">
        <img src="${prefix}static/img/shorts/${s.name}.png" alt="" loading="lazy"><span class="short-hook" aria-hidden="true">${esc(s.title)}</span>
        <span class="trailer-play" aria-hidden="true"></span><span class="sr">Play the Short: ${esc(s.title)}</span></a>
      <div class="short-copy">
        <p class="post-kick"><a class="post-kind short-game" href="${gamePage(s.game, prefix)}">${esc(game.name)}</a><time datetime="${s.published}">${longDate(s.published)}</time></p>
        <h2><a href="#${s.name}">${esc(s.title)}</a></h2>
        <p class="short-lesson">${esc(s.lesson)}</p>
        ${code}
        <h3>What's said</h3>
        <ol class="short-script">${script}</ol>
        <div class="cta"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${gamePage(s.game, prefix)}">${esc(homeGames()[s.game].more)}</a></div>
      </div>
    </li>`;
  }).join("");
  // What search engines read: each Short as a video, with its words.
  const videos = shorts.map((s) => ({
    "@type": "VideoObject", name: s.title, description: s.lesson, uploadDate: s.published,
    thumbnailUrl: `https://i.ytimg.com/vi/${s.video}/hqdefault.jpg`,
    contentUrl: `https://www.youtube.com/shorts/${s.video}`, embedUrl: `https://www.youtube-nocookie.com/embed/${s.video}`,
    url: `${SITE_URL}shorts/#${s.name}`, transcript: s.script.map((l) => `${l.who}: ${l.text}`).join("\n"),
  }));
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": videos }).replace(/</g, "\\u003c")}</script>`;
  const body = `
<section class="section page-head shorts">
  <p class="kicker">Shorts</p>
  <h1>One-minute programming lessons</h1>
  <p class="lede">Each Short is one thing people search for, acted by the characters of one of our games: the trap first, then the fix, shown working. Under each one is the code it teaches and every word that's said. More are on <a href="${CHANNEL}/shorts">the YouTube channel</a>.</p>
  <ul class="shorts-list">${items}
  </ul>
</section>`;
  return page("Shorts", body, prefix, {
    description: SHORTS_DESC, path: "shorts/", ...SITE_PAGE, head: ld,
    fullTitle: "Shorts: one-minute programming lessons · Dunder Quest",
    scripts: `<script src="${prefix}static/trailer.js"></script>`,
  });
}

// The quizzes (site/quiz/<game>.json; site/quiz/quiz.ts says what's in one
// and site/quiz/verify.ts holds every answer to the real tool). /quiz/ lists
// them, /quiz/<slug>/ is one quiz, played by static/quiz.ts, and
// /quiz/<slug>/<score>/ is the page a shared score links to, with a card of
// its own for the link preview, drawn here like the Worker's certificates.

const QUIZ_DESC = "Ten-question quizzes on Python, JavaScript, Rust, Git, SQL, regex, the shell, HTTP, Docker and CSS, asked by the characters of the Dunder Quest games. Every answer is checked by running it.";
let quizzesRead: Quiz[] | undefined;
const allQuizzes = (): Quiz[] => (quizzesRead ??= loadQuizzes());
const quizSlug = (quiz: Quiz) => QUIZ_SLUGS[quiz.game];
/** "Python", "the shell": what the quiz asks about, mid-sentence. */
const quizTopic = (quiz: Quiz) => quiz.topic;
/** What the real tool is called in "every answer was checked by running it in ...". */
const QUIZ_TOOL: Record<Quiz["tool"], string> = {
  python: "Python", node: "Node", rust: "rustc", git: "git", sqlite: "SQLite", bash: "bash",
  http: "a real HTTP server and fetch", docker: "Docker", chrome: "Chrome",
};

/** A quiz's card for link previews: its score and rank, or, with score null, the quiz itself. */
async function quizPng(quiz: Quiz, score: number | null): Promise<Uint8Array> {
  const t = THEMES[quiz.game];
  const p = new Pixels(600, 315, t.bg);
  p.rect(12, 12, 576, 291, t.panel);
  p.frame(18, 18, 564, 279, 2, t.accent);
  p.text("DUNDER QUEST  •  QUIZ", 36, 32, t.muted, 1);
  p.text(quiz.title, 36, 52, t.title, p.fit(quiz.title, 528, 3));
  const big = score === null ? `?/${QUESTIONS}` : `${score}/${QUESTIONS}`;
  p.text(big, 36, 104, t.ink, 7);
  const x = 36 + p.measure(big, 7) + 28;
  const width = 564 - x;
  if (score === null) {
    p.wrap(`${QUESTIONS} questions, asked by ${quiz.host.name}. How many can you get?`, width, 2).slice(0, 4)
      .forEach((line, i) => p.text(line, x, 110 + i * 32, t.title, 2));
  } else {
    const rank = rankFor(quiz, score);
    p.text("RANK", x, 112, t.muted, 1);
    const scale = p.fit(rank.title, width, 3);
    p.wrap(rank.title, width, scale).slice(0, 3).forEach((line, i) => p.text(line, x, 132 + i * 16 * scale, t.title, scale));
  }
  // A square a question, filled for each one right.
  for (let i = 0; i < QUESTIONS; i++) {
    const sx = 36 + i * 26;
    if (score !== null && i < score) p.rect(sx, 232, 20, 20, t.seal);
    else p.frame(sx, 232, 20, 20, 2, t.muted);
  }
  if (score === null) p.text("Every answer checked by running it", 564, 236, t.ink, 1, "right");
  else p.text("Can you beat it?", 564, 230, t.ink, 2, "right");
  p.text(`dunderquest.com/quiz/${quizSlug(quiz)}/`, 300, 270, t.muted, 1, "center");
  return p.png(2);
}

/** "Take the Rust quiz", linking to a game's quiz, for its own page ("" if it has none). */
function quizLink(key: GameKey, prefix: string, cls: string): string {
  const quiz = allQuizzes().find((q) => q.game === key);
  return quiz ? `<a class="${cls}" href="${prefix}quiz/${quizSlug(quiz)}/">Take the ${esc(QUIZ_NAMES[key])} quiz${cls.endsWith("-more") ? " →" : ""}</a>` : "";
}

/** /quiz/'s card: every subject, in the colours of its game. */
async function quizIndexPng(quizzes: Quiz[]): Promise<Uint8Array> {
  const p = new Pixels(600, 315, "#15122a");
  p.rect(10, 10, 580, 295, "#232849");
  p.frame(14, 14, 572, 287, 2, "#4a4f86");
  p.text("DUNDER QUEST  •  QUIZZES", 32, 30, "#b0a9d0", 1);
  p.text("How good are you, really?", 32, 52, "#f4e4c4", p.fit("How good are you, really?", 536, 4));
  let x = 32;
  let y = 130;
  for (const quiz of quizzes) {
    const name = QUIZ_NAMES[quiz.game];
    const w = p.measure(name, 2) + 20;
    if (x + w > 568) { x = 32; y += 44; }
    p.rect(x, y, w, 36, "#15122a");
    p.frame(x, y, w, 36, 2, GAMES[quiz.game].accent);
    p.text(name, x + 10, y + 3, "#f4e4c4", 2);
    x += w + 10;
  }
  p.text(`${quizzes.length} quizzes  •  ${QUESTIONS} questions each  •  every answer checked by running it`, 300, 270, "#b0a9d0", 1, "center");
  return p.png(2);
}

/** A quiz's question, its code and its answers; the page works as a plain list without a script, with each answer behind a <details>. */
function quizQuestion(quiz: Quiz, q: Quiz["questions"][number], i: number): string {
  const letters = "ABCD";
  const html = quiz.tool === "chrome" && q.run.html ? `<figure class="code"><figcaption>HTML</figcaption><pre><code>${esc(q.run.html.trim())}</code></pre></figure>` : "";
  const code = q.code ? `<figure class="code"><figcaption>${esc(q.lang ?? quiz.lang)}</figcaption><pre><code>${esc(q.code)}</code></pre></figure>` : "";
  // Choices that are output, word for word, are shown in the code face; choices in words aren't.
  const mono = q.run.out === undefined ? " quiz-mono" : "";
  const choices = q.choices.map((c) => `<li>${esc(c)}</li>`).join("");
  return `
    <li class="quiz-q" id="q${i + 1}" data-answer="${q.answer}">
      <p class="quiz-n">Question ${i + 1} of ${quiz.questions.length}</p>
      <h2>${esc(q.ask)}</h2>
      ${code}${html}
      <ol class="quiz-choices${mono}" type="A">${choices}</ol>
      <details class="quiz-why"><summary>Show the answer</summary><p><b>${letters[q.answer]}: ${esc(q.choices[q.answer])}.</b> ${esc(q.why)}</p></details>
    </li>`;
}

/** A card for each quiz, for /quiz/ and under each quiz. */
function quizCards(quizzes: Quiz[], prefix: string): string {
  return quizzes.map((quiz) => `
    <li class="quiz-card" style="--accent:${GAMES[quiz.game].accent}" data-quiz-card="${quizSlug(quiz)}">
      <a href="${prefix}quiz/${quizSlug(quiz)}/"><img src="${prefix}static/img/${quiz.host.img}" alt="" loading="lazy">
        <span class="quiz-card-copy"><span class="kicker">${esc(GAMES[quiz.game].name)}</span><b>${esc(quiz.title)}</b><span class="quiz-card-host">Asked by ${esc(quiz.host.name)}</span><span class="quiz-card-best" hidden></span></span></a>
    </li>`).join("");
}

function buildQuizIndex(quizzes: Quiz[], prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Quizzes</p>
  <h1>How good are you, really?</h1>
  <p class="lede">Ten questions on each thing our games teach, asked by their characters. Most are about the traps that catch people out, so a good score is harder than it looks. Every answer was checked by running the code in the real thing, from Python and rustc to git, SQLite, bash, Docker and Chrome. When you're done, share your score and see if your friends can beat it.</p>
  <ul class="quiz-cards">${quizCards(quizzes, prefix)}
  </ul>
  <p class="fine">No sign-up, and nothing you answer leaves your browser: your best score is kept on this device only.</p>
</section>`;
  return page("Quizzes", body, prefix, {
    description: QUIZ_DESC, path: "quiz/", ...SITE_PAGE, social: true, image: "quiz/index.png",
    imageAlt: "Dunder Quest quizzes: how good are you, really? Python, JavaScript, Rust, Git, SQL, regex, the shell, HTTP, Docker and CSS.",
    fullTitle: "Programming quizzes: Python, JavaScript, Rust, Git, SQL and more · Dunder Quest",
    scripts: `<script src="${prefix}static/quiz.js" defer></script>`,
  });
}

function buildQuiz(quiz: Quiz, quizzes: Quiz[], prefix: string): string {
  const game = GAMES[quiz.game];
  const slug = quizSlug(quiz);
  const ranks = JSON.stringify(quiz.ranks.map((r) => ({ min: r.min, title: r.title, line: r.line })));
  const others = quizzes.filter((q) => q !== quiz);
  const body = `
<section class="section quiz" id="quiz" style="--accent:${game.accent}" data-quiz="${slug}" data-title="${esc(quiz.title)}" data-ranks="${esc(ranks)}">
  <div class="quiz-head">
    <img class="quiz-host" src="${prefix}static/img/${quiz.host.img}" alt="${esc(quiz.host.name)}">
    <div class="quiz-intro">
      <p class="kicker">Quiz · ${esc(quizTopic(quiz))} · from <a href="${gamePage(quiz.game, prefix)}">${esc(game.name)}</a></p>
      <h1>${esc(quiz.title)}</h1>
      <p class="quiz-blurb"><b>${esc(quiz.host.name)}:</b> “${esc(quiz.blurb)}”</p>
      <p class="fine">${quiz.questions.length} questions, about three minutes. Every answer was checked by running the code in ${QUIZ_TOOL[quiz.tool]}.</p>
      <p class="quiz-start" hidden><button type="button" class="btn quiz-go">Start the quiz</button><span class="quiz-best"></span></p>
    </div>
  </div>
  <div class="quiz-bar" hidden aria-hidden="true">${quiz.questions.map(() => "<i></i>").join("")}</div>
  <ol class="quiz-qs">${quiz.questions.map((q, i) => quizQuestion(quiz, q, i)).join("")}
  </ol>
  <div class="quiz-end" hidden></div>
</section>

<section class="section quiz-more" aria-labelledby="quiz-learn-h">
  <div class="quiz-learn" style="--accent:${game.accent}">
    <img src="${prefix}static/img/og/${game.og}" alt="" width="1200" height="630" loading="lazy">
    <div>
      <p class="kicker">Learn ${esc(topic(quiz.game))} properly</p>
      <h2 id="quiz-learn-h">Play ${esc(game.name)}</h2>
      <p>${homeGames()[quiz.game].hook}</p>
      <div class="cta"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${gamePage(quiz.game, prefix)}">${esc(homeGames()[quiz.game].more)}</a></div>
    </div>
  </div>
  <h2>More quizzes</h2>
  <ul class="quiz-cards">${quizCards(others, prefix)}
  </ul>
</section>`;
  return page(quiz.title, body, prefix, {
    description: `${quiz.questions.length} questions on ${quizTopic(quiz)}, asked by ${quiz.host.name} from ${game.name}. Mostly the traps that catch people out, and every answer checked in ${QUIZ_TOOL[quiz.tool]}. How many can you get?`,
    path: `quiz/${slug}/`, ...SITE_PAGE, social: true, image: `quiz/${slug}.png`,
    imageAlt: `${quiz.title}: ${quiz.questions.length} questions from ${game.name}. How many can you get?`,
    fullTitle: `${quiz.title}: ${quiz.questions.length} questions on ${quizTopic(quiz)} · Dunder Quest`,
    scripts: `<script src="${prefix}static/quiz.js" defer></script>`,
  });
}

/** /quiz/<slug>/<score>/: where a shared score lands, with its own preview card. Kept out of search: it's the same page eleven times. */
function buildQuizScore(quiz: Quiz, score: number, prefix: string): string {
  const game = GAMES[quiz.game];
  const slug = quizSlug(quiz);
  const rank = rankFor(quiz, score);
  const body = `
<section class="section page-head quiz-shared" style="--accent:${game.accent}">
  <p class="kicker">A shared score</p>
  <h1>${score} out of ${QUESTIONS} on ${esc(quiz.title.replace(/^The /, "the "))}</h1>
  <img class="quiz-shared-card" src="${prefix}static/img/og/quiz/${slug}-${score}.png" alt="" width="1200" height="630">
  <p class="lede">Rank: <b>${esc(rank.title)}</b>. ${esc(rank.line)}</p>
  <p class="lede">${QUESTIONS} questions on ${esc(quizTopic(quiz))}, asked by ${esc(quiz.host.name)} from ${esc(game.name)}. Can you beat it?</p>
  <div class="cta"><a class="btn" href="${prefix}quiz/${slug}/">Take ${esc(quiz.title.replace(/^The /, "the "))}</a><a class="btn btn-ghost" href="${prefix}quiz/">Every quiz</a></div>
</section>`;
  return page(`${score}/${QUESTIONS} on ${quiz.title.replace(/^The /, "the ")}`, body, prefix, {
    description: `${rank.title}: ${score} out of ${QUESTIONS} on ${quiz.title.replace(/^The /, "the ")}, from ${game.name}. Can you beat it?`,
    path: `quiz/${slug}/${score}/`, ...SITE_PAGE, social: true, noindex: true, image: `quiz/${slug}-${score}.png`,
    imageAlt: `${score} out of ${QUESTIONS} on ${quiz.title}. Rank: ${rank.title}.`,
  });
}

function scrollCard(scroll: Json, topic: string): string {
  const raises = scroll.raises;
  const note = raises ? `<p class="raises">This code stops with <code>${esc(raises)}</code>, and that error is the point of the scroll.</p>` : "";
  return `<article class="scroll" id="${esc(scroll.id)}">
  <p class="scroll-kick">Lore scroll · ${esc(topic)}</p>
  <h3>${esc(scroll.title)}</h3>
  ${codeBlock(scroll.code.join("\n"))}
  <p class="insight">${esc(scroll.insight)}</p>${note}
</article>`;
}

function buildLesson(stage: Stage, lesson: Json, prefix: string): string {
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

function buildLessonsIndex(bank: Json, prefix: string): string {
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

function buildGuide(prefix: string): string {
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

// The brand kit: /brand/ and a page for each part (BRAND_PAGES). The
// footer's `>>> help(dunder_quest)` is the only link to it.
// games/dunder-quest/trailer/PLAN.md §4 has the palette; dusk, line, moss
// and zap are the site's additions.
const PALETTE: [string, string, string][] = [
  ["GOLD", "#F2B544", "Headlines, the wordmark, strings in trailer code"],
  ["EMBER", "#FF8A3D", "Accents, the wordmark's underscores, keywords in trailer code"],
  ["PARCHMENT", "#F4E4C4", "Body text, numbers in trailer code"],
  ["ASH", "#B0A9D0", "Secondary text, comments in trailer code"],
  ["NIGHT", "#15122A", "Backgrounds, card fills, text shadows"],
  ["DUSK", "#232849", "The site's background, the game's sky"],
  ["LINE", "#4A4F86", "Panel borders"],
  ["MOSS", "#7BE08A", "A cleared stage, a right answer"],
  ["ZAP", "#FF7A7A", "A wrong answer, a hit"],
];
// Every line the game is pitched with, where it ships, and where to change it.
const COPY: [string, string, string][] = [
  ["A pixel platformer where Python is the magic.", "The pitch", "trailer/PLAN.md"],
  ["A platformer where every stage teaches you a piece of Python.", "Home page", "site/build.ts"],
  ["A pixel-art platformer that teaches Python", "Home social card", "tools/make_og.py"],
  ["Dunder Quest is a pixel-art platformer that teaches Python. Play it in your browser or download it.", "Search results", "site/build.ts"],
  ["LEARN PYTHON BY PLAYING", "Trailer thumbnail", "tools/make_trailer.py"],
  ["YOUR CODE / BUILDS THE WORLD", "Trailer hook", "tools/make_trailer.py"],
  ["A squire's quest for the Grail · Play free in your browser", "Trailer end card", "tools/make_trailer.py"],
];
type Art = [string, string, string, number, number, number];
// [file, name, note, native width, native height, scale]: art is only ever
// scaled by whole numbers, so each piece carries the scale it's shown at.
const ART: Art[] = [
  ["title_art.png", "Title art", "Behind the home page, every social card and the trailer's end card", 480, 270, 1],
  ["trail_map.png", "World map", "The six stages, from Shrubbery Wood to Castle Aargh", 480, 168, 1],
  ["squire.png", "The squire", "The hero", 16, 24, 4],
  ["foes/foe_1.png", "The Knight Who Says Mi", "The first of six guardians", 36, 56, 2],
  ["foes/foe_5.png", "The Bridgekeeper", "Asks his questions... four", 36, 56, 2],
  ["bunny.png", "Killer bunny", "Stomp it", 20, 12, 4],
  ["tin.png", "Tin of spam", "Collect it", 12, 12, 6],
  ["castle_gate.png", "Castle gate", "A stage's exit", 24, 40, 2],
  ["giant_foot.png", "The foot", "Stomps down when you clear a stage", 72, 96, 2],
  ["grail.png", "The Grail", "Over the very last gate", 12, 14, 6],
  ["shots/tour_bridge_built.png", "Bridge built", "span(5) lays the planks", 480, 270, 1],
  ["shots/tour_amber_duel.png", "Guardian duel", "Jump into the right answer", 480, 270, 1],
  ["shots/tour_amber_scroll.png", "Lore scroll", "A lesson card", 480, 270, 1],
];
const TRAILER_FACTS = [
  ["Length", "72 seconds, with a cold open"],
  ["Music", "A brass-band march, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Drawn at 480×270, scaled ×4 for 1080p and ×8 for 4K"],
];
const TRAILER_CUTS = [
  ["4K master", "3840×2160, 60 fps", "YouTube"],
  ["1080p master", "1920×1080, 60 fps", "itch.io, press"],
  ["Thumbnail", "1920×1080, from the Cave of the Bunny duel", "YouTube, the home page"],
  ["Vertical Short", "1080×1920, under 60 s", "Shorts, TikTok, Reels (coming)"],
  ["GIF loops", "3–6 s of the bridge and a duel", "Social posts (coming)"],
];
const PV_TRAILER_FACTS = [
  ["Length", "84 seconds, opening cold on the prologue"],
  ["Music", "The prologue's own, read aloud; then an original cue on oud, santur, ney and frame drums, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the console's text is sharp; 4K is ×2"],
];
// Its YouTube chapters: `python tools/make_trailer.py` prints them (CHAPTER m:ss ...).
const PV_CHAPTERS = "0:00 The Princess and the ledger\n0:18 The dagger turns back time\n0:35 The Vizier commits too\n0:50 The merge conflict\n1:06 Five rooms of real Git";
const FM_TRAILER_FACTS = [
  ["Length", "66 seconds, with a cold open"],
  ["Music", "A sitcom band cue, 123 BPM, with a piano breakdown for the awkward bit"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Drawn at 480×270, scaled ×4 for 1080p and ×8 for 4K"],
];
// What goes in YouTube's upload form. The chapter times are the cut's bars:
// the gadgets at bar 8, the duels at bar 20, the end card at bar 28 (see
// `edit()` in tools/make_trailer.py). YouTube ignores chapters shorter than
// 10 s, so the 8 s cold open shares the first one.
const YOUTUBE_TITLE = "Dunder Quest – Learn Python on a Very Silly Grail Quest | Official Trailer";
const YOUTUBE_DESCRIPTION = `Python is named after Monty Python. So we made learning it a quest for the Grail.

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
const YOUTUBE_TAGS = "learn python, python for beginners, coding game, educational game, pixel art, indie game, "
  + "godot, monty python, holy grail, dunder quest";
// The Flatmates.js trailer's chapters follow `cue_flat` (see `edit()` in
// flatmates/tools/make_trailer.py): the stops at bar 8 (18 s), the piano
// breakdown at bar 16 (34 s), the finale at bar 22 (45 s).
const FM_YOUTUBE_TITLE = "Flatmates.js – Learn JavaScript in a Very Small Croydon Flat | Official Trailer";
const FM_YOUTUBE_DESCRIPTION = `Two flatmates. Two points of view. One of them runs your JavaScript.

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
const FM_YOUTUBE_TAGS = "learn javascript, javascript for beginners, coding game, educational game, pixel art, "
  + "indie game, godot, sitcom, flatmates.js, dunder quest";
// Curb Your Oxidation's trailer (games/curb/trailer/). The chapters are the
// ones `make_trailer.py` writes to `recut.log`.
const CURB_YOUTUBE_TITLE = "Curb Your Oxidation – Learn Rust, One Petty Dispute at a Time | Official Trailer";
const CURB_YOUTUBE_DESCRIPTION = `The borrow checker is the unwritten social contract.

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
const CURB_YOUTUBE_TAGS = "learn rust, rust for beginners, rustlang, borrow checker, coding game, educational game, "
  + "pixel art, indie game, godot, sitcom, curb your oxidation, dunder quest";
const PV_YOUTUBE_TITLE = "Prince of Versions – Learn Git With a Dagger That Turns Back Time | Official Trailer";
const PV_YOUTUBE_DESCRIPTION = `Git is how you undo a mistake. Here, undo is a dagger that turns back time, and it only goes back to a commit.

Prince of Versions is a free pixel-art platformer that teaches Git. The Vizier has the Princess, the hourglass is running, and every torch, gate and bridge in the palace is a file in a real Git repository. Pull a lever and the file changes. Seal the moment with the dagger and that's a commit. Fall on the spikes and the only way on is git reset --hard, back to a moment you sealed; whatever you hadn't committed is gone.

▶ Play free in your browser: ${SITE_URL}prince/play/
▶ The five rooms and what each one teaches: ${SITE_URL}prince/
▶ More games that teach code (Rust, Python, JavaScript): ${SITE_URL}

What's inside
• 5 rooms, from your first commit to your first merge conflict: commit, status, reset --hard, log, revert, ORIG_HEAD, switch -c, merge, and a conflict with the Vizier
• Real commit ids: the game hashes every commit the way Git does
• Every room's solution replayed against the real git on every change, ids, files, conflicts and output
• The palace guard who refuses commits on main is a real pre-commit hook
• No typing: the dagger's commands are buttons, and each shows the exact command and Git's own reply
• Keyboard, gamepad or touch. No signup.

How it was made
Claude Opus 5.5 and Claude Fable 5.2 built the game together: every line of Godot code, a Git model written in GDScript, the sprites painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. Image, music and voice models made the backdrops, the soundtrack and the prologue's narration. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/prince

${PV_CHAPTERS}

An homage to a certain palace-run platformer and its time-rewinding sequel. The names, rooms, art and music are original; it isn't affiliated with or endorsed by anyone who made them.

#git #learngit #github #indiegame #pixelart #godot #codinggame`;
const PV_YOUTUBE_TAGS = "learn git, git for beginners, git tutorial, version control, git commit, merge conflict, coding game, "
  + "educational game, pixel art, indie game, godot, platformer, prince of versions, dunder quest";
// Just One More JOIN's trailer (games/lieutenant/trailer/). Its chapters are
// the ones `python tools/make_trailer.py` prints (CHAPTER m:ss ...).
const JJ_THUMB_ALT = "Just One More JOIN trailer thumbnail: the Lieutenant with a finger raised and Mrs. Harrow with her arms folded, under 'Learn SQL' and SELECT name FROM guests WHERE arrived > '21:00'";
const JJ_TRAILER_FACTS = [
  ["Length", "60 seconds"],
  ["Music", "An original cue for walking bass, brushes, vibraphone and a wry bassoon, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the notebook and the printouts are sharp; 4K is ×2"],
];
const JJ_CHAPTERS = "0:00 Every case opens on the murder\n0:14 Ask Records, in SQL\n0:27 One more question\n0:39 Real SQL, real errors";
const JJ_YOUTUBE_TITLE = "Just One More JOIN – Learn SQL as a Rumpled Homicide Detective | Official Trailer";
const JJ_YOUTUBE_DESCRIPTION = `Every case shows you the murder first. So the puzzle is never who did it. It's the query that proves it.

Just One More JOIN is a free pixel-art detective game that teaches SQL. Lieutenant Colonna, Homicide, looks like he slept in his raincoat and usually knows who did it inside five minutes. Knowing isn't proof. The city writes everything down, Doris in Records has typed it all into the department's new machine, and the machine only takes questions in SQL. Walk him round the room, find the records, and spell the one question that gives the alibi away.

▶ Play free in your browser: ${SITE_URL}lieutenant/play/
▶ The five cases and what each one teaches: ${SITE_URL}lieutenant/
▶ More games that teach code (Rust, Git, Python, JavaScript): ${SITE_URL}

What's inside
• 5 cases, from your first SELECT to the one row that isn't there: SELECT, WHERE, LIKE, AND and OR, ORDER BY, LIMIT, JOIN, COUNT, GROUP BY, HAVING, LEFT JOIN and IS NULL
• Real SQL: the game answers the way SQLite does, with the same rows and the same errors, word for word
• About fifteen thousand queries, every one the notebook can spell, checked against the real SQLite on every change
• Never seen SQL? A short prologue says what a database, a table and a query are
• No typing: you build each query from chips, and the SQL you can read is all that runs
• Keyboard, gamepad or touch. No signup.

How it was made
Claude built the game: every line of Godot code, a SQL engine written in GDScript, the cast and the rooms painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. A music model made the trailer's cue. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/lieutenant

${JJ_CHAPTERS}

An homage to a certain rumpled television detective and the mysteries that showed you the murder first. The names, cases, art and music are original; it isn't affiliated with or endorsed by anyone who made them.

#sql #learnsql #database #indiegame #pixelart #godot #codinggame`;
const JJ_YOUTUBE_TAGS = "learn sql, sql for beginners, sql tutorial, sql join, left join, group by, sqlite, database, coding game, "
  + "educational game, pixel art, indie game, godot, detective game, just one more join, dunder quest";
const GR_THUMB_ALT = "The Good, the Bad and the Greedy trailer thumbnail: Sheriff Reg Exley and Dot Starr either side of 'Learn regex', over a wanted poster that reads ^D.* Starr$";
const GR_TRAILER_FACTS = [
  ["Length", "68 seconds"],
  ["Music", "An original cue for twangy guitar, a whistle, trumpet and jaw harp, 120 BPM; every cut lands on a beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses eleven of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the posters and the line-ups are sharp; 4K is ×2"],
];
const GR_CHAPTERS = "0:00 The band, and a town called Hobson\n0:15 Dot Starr rides in\n0:26 A wanted poster is a pattern\n0:40 Big Backtrack\n0:50 The greedy and the lazy";
const GR_YOUTUBE_TITLE = "The Good, the Bad and the Greedy – Learn Regex in a Comic Western | Official Trailer";
const GR_YOUTUBE_DESCRIPTION = `In Backslash Ridge everybody is named Hobson, and nobody shoots anybody. The law is a wanted poster, and a wanted poster is a pattern.

The Good, the Bad and the Greedy is a free pixel-art comic western that teaches regular expressions. Dot Starr rode in and took the bank: Dot, as in anything at all, and Star, as in as much of it as she pleases. You're the new sheriff, Reg Exley. Read the line-up, write the poster from chips, watch the lines light up, then draw. A poster catches exactly what's written on it. Not who you meant. What you wrote.

▶ Play free in your browser: ${SITE_URL}greedy/play/
▶ The five jobs and what each one teaches: ${SITE_URL}greedy/
▶ More games that teach code (Rust, Git, SQL, Python, JavaScript): ${SITE_URL}

What's inside
• 5 jobs and 19 posters, from a plain word to a pattern that catches the same word twice: literals, the dot, [sets] and \\d, the anchors ^ and $, \\b, the quantifiers + * ? and {3}, greedy and lazy, groups, | and \\1
• Real regex: a real engine (PCRE2) reads every poster, and every pattern in the game is checked against JavaScript's RegExp too
• It ends on Big Backtrack and catastrophic backtracking, the mistake that has taken real websites down
• Never seen a regex? A narrated prologue says what a pattern is
• Every line is voiced
• No typing: you build each poster from chips, and the pattern you can read is all that runs
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the checks that hold it to real regex, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/greedy

${GR_CHAPTERS}

A comic spoof of the spaghetti western and of the comedies that send it up. The names, town, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the films it winks at.

#regex #regularexpressions #learntocode #indiegame #pixelart #godot #codinggame`;
const GR_YOUTUBE_TAGS = "learn regex, regex tutorial, regular expressions, regex for beginners, regex explained, greedy vs lazy regex, "
  + "catastrophic backtracking, capture groups, coding game, educational game, pixel art, indie game, godot, western game, "
  + "the good the bad and the greedy, dunder quest";
const YS_THUMB_ALT = "Yes, Shell! trailer thumbnail: Shell and the Chef either side of 'Learn the shell', over a terminal line that reads cut -d, -f2 flood.csv | sort | uniq -c | sort -rn | head -n 1, and its answer, 5 fries";
const YS_TRAILER_FACTS = [
  ["Length", "70 seconds"],
  ["Music", "An original cue for a scrappy rock band and a kitchen's pots and pans, 120 BPM; every cut lands on a beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses eleven of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the pass and the line are sharp; 4K is ×2"],
];
const YS_CHAPTERS = "0:00 The Standard Inn\n0:23 Build the line\n0:40 The pass is a pipe\n0:52 The critic's question";
const YS_YOUTUBE_TITLE = "Yes, Shell! – Learn the Command Line in a Kitchen Where the Pass Is a Pipe | Official Trailer";
const YS_YOUTUBE_DESCRIPTION = `The Standard Inn ran on shouting for forty years. Then the chef came home with a roll of green tape and a system: every station does one thing, does it well, and passes it down the line. That's also how the Unix shell works.

Yes, Shell! is a free pixel-art kitchen comedy that teaches the command line. You're Ash Bourne, the new chef. Read the ticket, build one line of shell from chips, and watch the pass print what it prints right now, or the shell's own error, word for word. Then fire. Every station is a command, and the pass is a pipe.

▶ Play free in your browser: ${SITE_URL}shell/play/
▶ The five shifts and what each one teaches: ${SITE_URL}shell/
▶ More games that teach code (Python, JavaScript, Rust, Git, SQL, regex): ${SITE_URL}

What's inside
• 5 shifts and 20 tickets: ls, cat, head, tail and wc; grep and its options; the pipe; sort and uniq; cut, tr, > and a five-command pipeline
• Real shell: every line the game can run is checked against the real bash and GNU tools, down to the words of every error
• It ends on the line people reach for every week to find the most common thing in a file: cut | sort | uniq -c | sort -rn | head
• Never opened a terminal? A narrated prologue says what a command, a file and a pipe are
• Every line is voiced
• No typing: you build each line from chips, and the text on the line is all that runs
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, a shell written in GDScript, the checks that hold it to the real bash, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/shell

${YS_CHAPTERS}

An affectionate spoof of the frantic restaurant-kitchen drama. The names, restaurant, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the shows it winks at.

#bash #commandline #linux #learntocode #indiegame #pixelart #godot #codinggame`;
const YS_YOUTUBE_TAGS = "learn bash, command line, linux command line, terminal for beginners, shell tutorial, unix pipe, grep, "
  + "sort uniq, bash for beginners, coding game, educational game, pixel art, indie game, godot, kitchen game, yes shell, "
  + "dunder quest";
const AN_THUMB_ALT = "A Game About Nothing trailer thumbnail: Stu Lerner and Mr. Pratt either side of 'Learn HTTP', over a response that reads HTTP/1.1 204 No Content";
const AN_TRAILER_FACTS = [
  ["Length", "80 seconds"],
  ["Music", "An original cue for a slapped bass, finger snaps and a light funk band, 122 BPM; every cut lands on its beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses seventeen of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the request slips and the responses are sharp; 4K is ×2"],
];
const AN_CHAPTERS = "0:00 People asking for things\n0:24 Every errand is a request\n0:40 204 No Content\n0:54 Versions, tokens and one laugh";
const AN_YOUTUBE_TITLE = "A Game About Nothing – Learn HTTP and REST APIs in a Sitcom | Official Trailer";
const AN_YOUTUBE_DESCRIPTION = `Four friends, one coffee shop, and absolutely nothing going on. Except that every counter in New York is a web server, and every errand is an HTTP request.

A Game About Nothing is a free pixel-art sitcom that teaches HTTP and REST APIs. Stu Lerner is a stand-up comedian who notices things, and what he's noticed is that the whole internet is people asking for things. You make each request from cards (a method, a path, headers, a body), send it over the counter, and read what comes back: the status line, the headers that matter and the body. Get one thing wrong at the broth counter and the answer is one word.

▶ Play free in your browser: ${SITE_URL}nothing/play/
▶ The five episodes and what each one teaches: ${SITE_URL}nothing/
▶ More games that teach code (Rust, Git, SQL, regex, the shell, Python, JavaScript): ${SITE_URL}

What's inside
• 5 episodes and 20 scenes, from a GET for the menu to a PATCH with a token, a version and a body: GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS, paths and ids, headers, JSON bodies, Content-Type and Accept, ETags, If-None-Match and If-Match, and Bearer tokens
• The status codes as they really are: 200, 201, 202, 204, 304, 400, 401, 403, 404, 405, 406, 412, 415 and 428
• Real HTTP: every request the cards can make, about 450 of them, is sent to a real HTTP server with real fetch on every change, and the game has to agree with it to the character
• Never looked under a website? A narrated prologue says what a request and a response are
• Every line is voiced
• No typing: you make each request from cards, and what's on the slip is all that's sent
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the checks that hold it to real HTTP, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/nothing

${AN_CHAPTERS}

A comic spoof of the 1990s New York sitcom. The names, counters, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the shows it winks at.

#http #restapi #webdev #learntocode #indiegame #pixelart #godot #codinggame`;
const AN_YOUTUBE_TAGS = "learn http, http tutorial, http explained, rest api, rest api tutorial, http status codes, http methods, "
  + "get post put patch delete, json, etag, bearer token, web development, coding game, educational game, pixel art, indie game, "
  + "godot, sitcom game, a game about nothing, dunder quest";
const DW_THUMB_ALT = "Docker Who trailer thumbnail: the Docker and Kit Marlow either side of 'Learn Docker', over the blue box on berth nine, with the command docker run -d --name lamp beacon on the console";
const DW_TRAILER_FACTS = [
  ["Length", "84 seconds"],
  ["Music", "An original cue for a twangy baritone guitar, analog synths, a punchy kit, anvils and chains, 120 BPM; every cut lands on its beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses sixteen of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the console and the dock are sharp; 4K is ×2"],
];
const DW_CHAPTERS = "0:00 A box that's bigger inside\n0:22 Run it, name it, prune it\n0:35 Volumes: what outlives a box\n0:48 Errors, the build cache and ports";
const DW_YOUTUBE_TITLE = "Docker Who – Learn Docker and Containers in a Box That's Bigger Inside | Official Trailer";
const DW_YOUTUBE_DESCRIPTION = `Three in the morning at Tilbury Docks: forty thousand containers on the manifest, and forty thousand and one on the quay. The extra one is blue, it's humming, and it's bigger on the inside.

Docker Who is a free pixel-art adventure that teaches Docker and containers. The Docker, last of the Uptime Lords, needs a hand with his boxes, and Kit Marlow, the night clerk, has been handed the controls. Every scene has a dock (containers, volumes, networks, published ports) and somebody who needs it a certain way. You put the command together from cards, run it, and Docker answers on the console, word for word as the real one does. The dock changes, and stays changed. Rewind puts it back.

▶ Play free in your browser: ${SITE_URL}who/play/
▶ The five episodes and what each one teaches: ${SITE_URL}who/
▶ More games that teach code (Rust, Git, SQL, regex, the shell, HTTP, Python, JavaScript): ${SITE_URL}

What's inside
• 5 episodes and 20 scenes, from a first docker run to two boxes on a network that find each other by name: run, ps, stop, start, rm, logs, exec, -d, --name, -p, -e, volumes, a Dockerfile (FROM, COPY, RUN, CMD) and the build cache, and networks
• The catches, taught as catches: a stopped container still holds its name, a running one won't be removed without -f, a volume in use won't go, a port can only be published by one box, and changing an early line of a Dockerfile rebuilds everything after it
• Real Docker: about 800 commands and 150 builds, every one the cards can make, are played through a real Docker daemon, and the game has to agree with it on the output, the errors and the exit codes
• Never run a container? A narrated prologue says what a container and an image are
• Every line is voiced
• No typing: you build each command from cards, and what's on the line is all that's run
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the checks that hold it to real Docker, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/who

${DW_CHAPTERS}

A comic spoof of the long-running British science-fiction adventure about a traveller in a box. The names, places, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the shows it winks at. Docker is a trademark of Docker, Inc.; this game isn't affiliated with or endorsed by Docker, Inc.

#docker #containers #devops #learntocode #indiegame #pixelart #godot #codinggame`;
const DW_YOUTUBE_TAGS = "learn docker, docker tutorial, docker for beginners, docker explained, containers, docker run, "
  + "docker volumes, dockerfile, docker build cache, docker networks, devops, coding game, educational game, pixel art, "
  + "indie game, godot, docker who, dunder quest";
const GD_THUMB_ALT = "Grid Designs trailer thumbnail: Hugh Lintel and Big Al either side of 'Learn CSS', over a floor plan laid out by a grid with the inspector's SIGNED OFF stamp, and display: grid";
const GD_CHAPTERS = "0:00 How hard can it be?\n0:25 Write the rule\n0:36 Over budget\n0:47 Near misses and the grid";
const GD_YOUTUBE_TITLE = "Grid Designs – Learn CSS Flexbox and Grid on a Self-Build | Official Trailer";
const GD_YOUTUBE_DESCRIPTION = `Every year, somebody stands in a muddy field in the rain, looks at a drawing, and says: how hard can it be?

Grid Designs is a free pixel-art game that teaches CSS layout: flexbox and grid. Hugh Lintel, a presenter in a linen jacket, follows five self-builders and their drawings, and every room is a box with every piece of furniture a box in it. Nobody carries anything. You put CSS rules on the card as chips, the furniture moves to wherever that CSS puts it, and the inspector signs it off, or doesn't. Every chip costs money, and Hugh notices when you go over budget.

▶ Play free in your browser: ${SITE_URL}grid/play/
▶ The five builds and what each one teaches: ${SITE_URL}grid/
▶ More games that teach code (Rust, Git, SQL, regex, the shell, HTTP, Python, JavaScript): ${SITE_URL}

What's inside
• 5 builds and 20 rooms, from display: flex on a long thin hall to a whole floor in grid: flex-direction, order, justify-content, align-items, align-self, gap, flex-grow, flex, flex-wrap, grid-template-columns and -rows, fr and spans
• Near misses on purpose: space-around beside space-evenly, gap: 20px beside gap: 10px, flex: 1 beside flex-grow: 1
• Real CSS: every stylesheet the chips can make, and thousands of random flex and grid rooms besides, is laid out in a real Chrome on every change, and the game has to agree with it to a tenth of a pixel
• Never looked under a web page? A narrated prologue says what CSS is
• Every line is voiced
• No typing: every rule is a chip, and what's on the card is all that's laid out
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the CSS layout engine and the checks that hold it to a real browser, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/grid

${GD_CHAPTERS}

An affectionate spoof of the British self-build television programme. The names, houses, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the programmes it winks at.

#css #flexbox #cssgrid #webdev #learntocode #indiegame #pixelart #godot #codinggame`;
const GD_YOUTUBE_TAGS = "learn css, css tutorial, flexbox, css flexbox, css grid, flexbox tutorial, css grid tutorial, "
  + "justify-content, align-items, css layout, web development, coding game, educational game, pixel art, indie game, "
  + "godot, grid designs, dunder quest";
// The channel's own fields, in YouTube Studio under Customization.
const CHANNEL_DESCRIPTION = `Free pixel-art games that teach you to code, playable in your browser.

Dunder Quest teaches Python on a silly quest for the Grail. Flatmates.js teaches JavaScript in a tiny Croydon flat, where your flatmate runs the to-do list you write. Curb Your Oxidation teaches Rust on the Westside, where the borrow checker is the unwritten social contract. Prince of Versions teaches Git with a dagger that turns back time, but only to a commit. Just One More JOIN teaches SQL to a rumpled detective who needs the query that proves it. The Good, the Bad and the Greedy teaches regular expressions in a frontier town where everybody is named Hobson and the law is the wanted poster. Yes, Shell! teaches the command line in a sandwich shop's kitchen, where every station is a command and the pass is a pipe. A Game About Nothing teaches HTTP and REST APIs at five counters in New York, where every errand is a request. Docker Who teaches Docker and containers in a blue shipping container that's bigger on the inside, where every command changes the dock.

Opus 5.5 built every game here: the code, the sprites, the websites, and the trailers, cut from code with no video editor. Image and music models made the backdrops and soundtracks. I prompt and playtest.

Why learning games? I'm dyslexic, and I failed my spelling tests until my dad wrote me a spelling game in BASIC. After that I got 100 on every one. My kids are 5 and 2. Maybe some day these games are theirs.

Play free, no signup: ${SITE_URL}`;
const CHANNEL_KEYWORDS = '"learn python" "learn javascript" "coding game" "educational game" "pixel art" '
  + '"indie game" godot "programming for beginners" "dunder quest" flatmates.js "learn rust" "curb your oxidation" "learn git" "prince of versions" "learn sql" "just one more join" "learn regex" "regular expressions" "learn bash" "command line" "yes shell" "learn http" "rest api" "a game about nothing" "learn docker" "docker who"';
const CHANNEL_LINKS = [
  ["Play Dunder Quest", `${SITE_URL}play/`],
  ["Play Flatmates.js", `${SITE_URL}flatmates/play/`],
  ["Play Curb Your Oxidation", `${SITE_URL}curb/play/`],
  ["Play Prince of Versions", `${SITE_URL}prince/play/`],
  ["Play Just One More JOIN", `${SITE_URL}lieutenant/play/`],
  ["Play The Good, the Bad and the Greedy", `${SITE_URL}greedy/play/`],
  ["Play Yes, Shell!", `${SITE_URL}shell/play/`],
  ["Play A Game About Nothing", `${SITE_URL}nothing/play/`],
  ["Play Docker Who", `${SITE_URL}who/play/`],
  ["Source on GitHub", REPO],
];
// [file, name, size YouTube asks for, where it goes, alt]
const CHANNEL_ART = [
  ["banner.png", "Banner", "2560×1440; phones show only the middle 1546×423",
    "Customization → Branding → Banner image",
    "The wordmark and 'Pixel-art games that teach you to code' over the title art, with the squire on the left and Clive and Jazz on the right"],
  ["avatar.png", "Profile picture", "800×800, shown as a circle as small as 98 px",
    "Customization → Branding → Picture", "The Dunder Quest q between its underscores, on night blue"],
  ["watermark.png", "Video watermark", "150×150, clear background",
    "Customization → Branding → Video watermark, shown for the entire video", "The Dunder Quest icon"],
];
const CHANNEL_PLAYLISTS = [
  ["Trailers", "Every trailer, newest first. Set the Dunder Quest trailer as the channel trailer for visitors who haven't subscribed."],
  ["Dunder Quest", "The Python game: its trailer, and later the Short and the GIF loops cut to video."],
  ["Flatmates.js", "The JavaScript game: its trailer, and later its Short."],
  ["Curb Your Oxidation", "The Rust game: its trailer, and later its Short."],
  ["Prince of Versions", "The Git game: its trailer, and later its Short."],
  ["Just One More JOIN", "The SQL game: its trailer, and later its Short."],
  ["The Good, the Bad and the Greedy", "The regex game: its trailer, and later its Short."],
  ["Yes, Shell!", "The shell game: its trailer, and later its Short."],
  ["A Game About Nothing", "The HTTP game: its trailer, and later its Short."],
  ["Docker Who", "The Docker game: its trailer, and later its Short."],
  ["Grid Designs", "The CSS layout game: its trailer and its Shorts."],
  ["Shorts", "Every Short, newest first: a quick lesson each, ending on the game that teaches the rest."],
];
// Studio's upload settings that are the same for every video.
const UPLOAD_SETTINGS = [
  ["Audience", "No, it's not made for kids. The trailers are pitched at teen and adult beginners and developers. Answer it honestly for each video, because it changes comments and notifications."],
  ["Altered or synthetic content", "No. YouTube asks only about realistic footage, and these are pixel art. The descriptions already say what the models made."],
  ["Category", "Gaming"],
  ["Language", "English, for the video and the title and description"],
  ["Thumbnail", "Upload the PNG below. Each is 1920×1080 and under YouTube's 2 MB limit."],
  ["Video file", "The 4K master from the game's trailer/out/. YouTube makes every smaller size from it."],
  ["End screen", "Subscribe, plus the other game's trailer, over the end card"],
];
// A launch post is the post itself, or [label, post] for one with its own label.
type Post = string | [string, string];
type Launch = [string, string, string, Post[], string];
// The launch: one post per platform, in the order they go out on launch
// day. Times are US Eastern on a Tuesday. Every post says what Opus 5.5 did
// and what other models made, because readers open the repo and check.
// [platform, when, title or "", [post, or [label, post]], tips]
const LAUNCH: Launch[] = [
  ["Hacker News", "8:30 AM", "Show HN: Dunder Quest – a Python platformer Opus 5.5 built in four days", [
    ["URL", `${SITE_URL}play/`],
    ["First comment, posted right away", "I wanted to see how far Opus 5.5 could take a game end to end, so I let it build one. "
    + "Dunder Quest is a pixel platformer where Python is the magic: you bump slice blocks to lay a bridge, "
    + "load a range() into a lift, and duel the Bridgekeeper by jumping into the right answer. Python is named after Monty Python, so it's a Holy Grail quest: a squire clopping coconuts, a Knight Who Says Mi, a giant foot. Six stages, free in the browser, no signup.\n\n"
    + "Over four days Opus wrote all of the Godot code, painted the tiles and the whole cast pixel by pixel from Python scripts, "
    + "prompted image, music and sound models for the rest, built this site, and cut the 62 s trailer from a scripted "
    + "gameplay capture with no video editor. I wrote the prompts and playtested.\n\n"
    + "Where it struggled: duels were hard to read until it added a camera that eases in, and some jumps still need a human playtest. "
    + "The list it kept is in GAME_IMPROVEMENTS.md.\n\n"
    + "Why a learning game: I'm dyslexic, and I was failing my spelling tests until my dad wrote me a spelling game in BASIC. "
    + "After that I got 100 on every one. My kids are 5 and 2, too young for Python, but maybe some day this is theirs.\n\n"
    + `Source: ${REPO}`],
  ], "Link the game itself, not the home page. Stay in the thread for the first three hours and answer everything, the skeptics first. Never ask anyone for upvotes: HN spots vote rings and buries the post. If it sinks, email hn@ycombinator.com and ask about the second-chance pool."],
  ["X", "8:45 AM", "", [
    "I let Opus 5.5 build a whole game in four days.\n\n"
    + "Dunder Quest: a pixel platformer where Python is the magic. Slice a list to lay a bridge, loop a lift up a wall, answer the Bridgekeeper's questions... four.\n\n"
    + `Free in your browser 👇\n${SITE_URL}`,
    "Opus wrote every line of Godot code, painted the tiles pixel by pixel in Python, and prompted image and music models for the rest.\n\n"
    + "It even cut the trailer from code. No video editor anywhere.",
    "Why a learning game? I'm dyslexic. I failed spelling tests until my dad wrote me a spelling game in BASIC. Then I got 100 on every one.\n\n"
    + "My kids are 5 and 2. Too young for Python, but maybe some day.",
    "My part: prompts and playtesting.\n\n"
    + `Everything it made is on GitHub, commit by commit:\n${REPO}`,
  ], "Upload the 1080p trailer to the first post as a video, not a YouTube link: native video autoplays in the feed. Tag @AnthropicAI and @claudeai on the last post. Pin the thread."],
  ["Bluesky", "9:00 AM", "", [
    "I let Opus 5.5 build a whole game in four days: Dunder Quest, a pixel platformer where Python is the magic. "
    + "Opus wrote the code, painted the tiles in Python and cut the trailer with no video editor.\n\n"
    + `Free in your browser: ${SITE_URL}`,
    "Why a learning game: I'm dyslexic, and I failed spelling tests until my dad wrote me a spelling game in BASIC. "
    + "Then I got 100 on every one.\n\n"
    + "My kids are 5 and 2, too young for Python. Maybe some day.",
  ], "Attach the trailer as a video to the first post and reply to it with the second. Bluesky caps posts at 300 characters. Add the GitHub link as a third reply."],
  ["r/godot", "10:00 AM", "Opus 5.5 built this Python-teaching platformer in Godot 4 in four days, trailer included", [
    "Dunder Quest is a pixel platformer where every stage teaches a piece of Python: slices, hashing, loops, conditions. "
    + "A Monty Python guardian at the end of each stage asks a question and you answer by jumping into a block.\n\n"
    + "The whole thing was built by Opus 5.5 over four days. It wrote the GDScript, painted the tiles from Python scripts, "
    + "and made the trailer by recording the game with --write-movie and compositing it in Python. I prompted and playtested.\n\n"
    + `Play it in the browser (web export): ${SITE_URL}play/\n`
    + `Source: ${REPO}\n\n`
    + "Happy to answer questions about how it handled the Godot side.",
  ], "Use the Showcase flair and upload the trailer as a Reddit video. r/godot cares about the engine, so lead with the Godot details in the comments."],
  ["r/Python", "11:00 AM", "Dunder Quest: a browser platformer that teaches Python, built end to end by Opus 5.5", [
    "**What My Project Does**\n\n"
    + "Dunder Quest is a free pixel platformer that teaches Python. Each of its six stages is built around one idea: "
    + "you slice a list to lay a bridge, hash keys into a vault, and run a for loop to raise a lift. "
    + "Monty Python-style guardians quiz you on real Python, and every question is checked against a real interpreter.\n\n"
    + "**Target Audience**\n\n"
    + "Beginners learning Python, and people curious about what a coding model can build alone. It's a finished, playable game, not a demo.\n\n"
    + "**Comparison**\n\n"
    + "Most coding games are puzzles in a code editor. Here the code changes the world you run and jump through. "
    + "It was also built entirely by Opus 5.5, from the game to its art pipeline and trailer, all in Python and GDScript.\n\n"
    + `Play: ${SITE_URL}\nSource: ${REPO}`,
  ], "r/Python only allows project posts as Showcase posts in exactly these three sections. Post it as a text post with the link inside."],
  ["LinkedIn", "12:00 PM", "", [
    "I'm dyslexic, and as a kid I failed my spelling tests. Then my dad wrote me a spelling game in BASIC. "
    + "After that I got 100 on every test.\n\n"
    + "This week I gave Opus 5.5 a blank repo and four days to make a learning game of its own. It came back with a finished one.\n\n"
    + "Dunder Quest is a pixel platformer that teaches Python: six stages, each built around one idea, and a Monty Python guardian at the end of each "
    + "who checks you understood it.\n\n"
    + "Opus wrote all of the code, painted the art in Python, directed image and music models for the rest, built the website, "
    + "and cut the trailer from code. My job was prompting and playtesting.\n\n"
    + "What struck me most was the judgment, not the speed. It kept its own list of what wasn't working, "
    + "like duels that were hard to read on a phone, and fixed them.\n\n"
    + "My kids are 5 and 2, too young for Python. But my dad's game is why I can spell, "
    + "and maybe some day this one is theirs.\n\n"
    + `Play it free in your browser: ${SITE_URL}`,
  ], "Native video gets far more reach than a link card, so upload the trailer. Put the link in the post, not the first comment."],
  ["r/WebGames", "1:00 PM", "Dunder Quest – a Monty Python quest that teaches Python [free, no signup]", [
    ["URL", `${SITE_URL}play/`],
  ], "A link post straight to the game. Check it loads on a phone first: most players will tap it there."],
];
// Curb Your Oxidation's own launch, in the same shape as LAUNCH. These are
// Rob's own posts, the one place that names the show, as "inspired by".
const CURB_LAUNCH: Launch[] = [
  ["LinkedIn", "", "", [
    "I wanted a fun way to learn Rust, so I had Claude make me a game inspired by Curb Your Enthusiasm. "
    + "What it made is pure brilliance.\n\n"
    + "In Curb Your Oxidation, the borrow checker is the unwritten social contract. Barry Danvers plots his petty etiquette "
    + "standoffs in Rust, and his wife Sharon cuts in at the exact line rustc would reject, with the real error code.\n\n"
    + "Everyone's vibe coding now. This one makes you understand the rules.\n\n"
    + `Learn Rust. Mind your manners. 👇\n${SITE_URL}curb/\n\n`
    + "#rustlang #learntocode #gamedev",
  ], "Upload the Curb trailer as a native video rather than leaning on the link card. Post it from your own account: it names the show, which only Rob's own posts may do. Keep it \"inspired by\", with nothing that suggests the network is involved."],
];
// Prince of Versions' launch, in the same shape. The hook is undo: everyone
// learning to code, and everyone building with AI, eventually needs Git to
// take back a mistake. Unlike Curb's posts these never name the original
// game, even on Rob's own accounts: it's "a certain palace platformer".
const PRINCE_LAUNCH: Launch[] = [
  ["LinkedIn", "", "", [
    "Everyone building with AI hits the same moment: the assistant made a change, it broke everything, and you want yesterday back. "
    + "That's what Git is for. Most people learn it by losing work.\n\n"
    + "So I had Claude make a game where undo is a dagger that turns back time.\n\n"
    + "In Prince of Versions, every torch, gate and bridge in the palace is a file in a real Git repository. Seal a moment and that's a commit. "
    + "Fall on the spikes and the only way on is git reset --hard, back to a moment you sealed. Whatever you didn't commit is gone. "
    + "Then the Vizier starts committing too.\n\n"
    + "No typing: the dagger's commands are buttons, and each one shows the exact command and Git's real reply. The commit ids are the real ones.\n\n"
    + `Learn Git. Turn back the sands. 👇\n${SITE_URL}prince/\n\n`
    + "#git #learntocode #gamedev",
  ], "Upload the Prince of Versions trailer as a native video rather than leaning on the link card. Never name the game it's a spoof of: \"a certain palace platformer\" at most."],
  ["X", "", "", [
    "Git is the thing every beginner, and everyone vibe coding, eventually needs: a way to undo.\n\n"
    + "So Claude made me a game where undo is a dagger that turns back time. It only rewinds to a commit.\n\n"
    + `Prince of Versions, free in your browser 👇\n${SITE_URL}prince/`,
    "Every torch, gate and bridge is a file in a real Git repo. Fall on the spikes with a torch uncommitted and git reset --hard takes it away.\n\n"
    + "Then the Vizier commits sabotage on top of your work, and you have to go back further than HEAD.",
    "The commit ids on screen are real: the game hashes commits the way Git does, and CI replays every room against the real git.\n\n"
    + `Opus 5.5 wrote all of it, trailer included. Source:\n${REPO}/tree/main/games/prince`,
  ], "Upload the 1080p trailer to the first post as a video. Tag @AnthropicAI and @claudeai on the last post."],
  ["Bluesky", "", "", [
    "Git is how you undo a mistake. So Claude made me a game where undo is a dagger that turns back time, "
    + "and it only rewinds to a commit.\n\n"
    + `Prince of Versions: a pixel palace platformer with a real Git repo inside. Free in your browser: ${SITE_URL}prince/`,
  ], "Attach the trailer as a video. Bluesky caps posts at 300 characters."],
  ["Hacker News", "", "Show HN: Prince of Versions – a platformer that teaches Git with a time-rewinding dagger", [
    ["URL", `${SITE_URL}prince/play/`],
    ["First comment, posted right away", "Git is the thing everyone learning to code, and now everyone building with an AI assistant, "
    + "eventually needs, usually right after they've lost something. I wanted a way to learn it before that.\n\n"
    + "Prince of Versions is a spoof of a certain palace platformer: the dagger that turns back the sands is version control, "
    + "and it only goes back to a commit. Every torch, gate and bridge in a room is a one-line file in a Git repo modelled in GDScript. "
    + "Act I is five rooms: commit and reset --hard, log and resetting past HEAD, revert and ORIG_HEAD, branches with a "
    + "pre-commit hook guarding main, and a three-way merge conflict.\n\n"
    + "You never type. The dagger's console is buttons, but each shows the exact command it runs and Git's output. The model hashes "
    + "blobs, trees and commits the way Git does with fixed dates, so the ids on screen are real, and CI replays every room's "
    + "solution and a set of wrong turns against the real git and demands the same ids, files, conflicts and output.\n\n"
    + "Opus 5.5 wrote the game, the Git model, the sprites (painted from Python), the page and the trailer. Image and music "
    + "models made the backdrops and soundtrack. I prompted and playtested.\n\n"
    + `Source: ${REPO}/tree/main/games/prince`],
  ], "Link the game itself. Stay in the thread and answer the Git pedants first: they'll check the commit ids, and they're real. Never ask anyone for upvotes."],
  ["r/godot", "", "Opus 5.5 built a Git-teaching platformer in Godot 4, with a Git model in GDScript that matches real commit ids", [
    "Prince of Versions is a pixel platformer where every mechanism in a room is a file in a Git repository, and the dagger that "
    + "turns back time is git reset --hard. The repo is modelled in GDScript (git/repo.gd): it hashes blobs, trees and commits like Git, "
    + "so a test can replay every room against the real git and demand identical ids.\n\n"
    + "The trailer is the game recorded with --write-movie at 1920x1080 and cut in Python, no video editor.\n\n"
    + `Play (web export): ${SITE_URL}prince/play/\nSource: ${REPO}/tree/main/games/prince`,
  ], "Use the Showcase flair and upload the trailer as a Reddit video."],
  ["r/WebGames", "", "Prince of Versions – a palace platformer where the rewind dagger is Git [free, no signup]", [
    ["URL", `${SITE_URL}prince/play/`],
  ], "A link post straight to the game. Check it loads on a phone held sideways first."],
];

// The brand kit's pages, in the order help(dunder_quest) lists them:
// [slug, title, what's on it].
const BRAND_PAGES = [
  ["identity", "Logo, voice, colors and type", "The wordmark, every line the game is pitched with, the palette and the fonts."],
  ["art", "Art and social cards", "The sprites and scenes, and the card each page shows when its link is shared."],
  ["curb", "Curb Your Oxidation", "The Rust game's name, lines, palette, type, cast and cards."],
  ["flatmates", "Flatmates.js", "The JavaScript game's wordmark, lines, palette, type, art and cards."],
  ["prince", "Prince of Versions", "The Git game's name, lines, palette, type, cast and cards."],
  ["trailers", "The trailers", "Every game's trailer, how each is made, and every cut."],
  ["youtube", "The YouTube channel", "The @dunderquest channel art, its description and links, and each video's upload form."],
  ["launch", "The launch posts", "One post per platform, ready to paste, in the order they go out."],
];

/** Text to paste somewhere else, with a Copy button (static/copy.js) and
 * an optional length against that field's limit. */
function copyBlock(label: string, text: string, count = ""): string {
  count = count ? ` <span class="count">${count}</span>` : "";
  return `<figure class="code post"><figcaption>${esc(label)}${count}`
    + '<button class="copy" type="button" hidden>Copy</button></figcaption>'
    + `<pre><code>${esc(text)}</code></pre></figure>`;
}

/** One page of the brand kit at /brand/<slug>/, under a row of links to
 * the others. */
function brandPage(slug: string, body: string, prefix: string, scripts = "", fonts = ""): string {
  const [, title, description] = BRAND_PAGES.find(([s]) => s === slug)!;
  const links = BRAND_PAGES.map(([s]) =>
    `<a href="${prefix}brand/${s}/"${s === slug ? " aria-current=page" : ""}>${s}</a>`).join("");
  const head = `
<nav class="kit-nav" aria-label="Brand kit"><a href="${prefix}brand/">help(dunder_quest)</a>${links}</nav>
<section class="section page-head kit-head">
  <p class="kicker">&gt;&gt;&gt; help(dunder_quest.${slug})</p>
  <h1>${esc(title)}</h1>
  <p class="lede">${esc(description)}</p>
</section>`;
  return page(`${title} · Brand kit`, head + body, prefix, {
    description: `The Dunder Quest brand kit: ${description[0].toLowerCase()}${description.slice(1)}`,
    scripts: scripts + `<script src="${prefix}static/copy.js"></script>`, path: `brand/${slug}/`, fonts,
  });
}

/** /brand/, the way in: what help() prints for a package, with each page
 * of the kit as one of its modules. */
function buildBrand(prefix: string): string {
  const width = Math.max(...BRAND_PAGES.map(([s]) => s.length));
  const contents = BRAND_PAGES.map(([s, t]) =>
    `    <a href="${s}/">${s}</a>${" ".repeat(width - s.length)}  ${esc(t)}`).join("\n");
  const pages = BRAND_PAGES.map(([s, t, d]) =>
    `<li><a href="${s}/"><code>dunder_quest.${s}</code><b>${esc(t)}</b><span>${esc(d)}</span></a></li>`).join("");
  const body = `
<section class="section page-head">
  <p class="kicker">&gt;&gt;&gt; help(dunder_quest)</p>
  <h1>The brand kit</h1>
  <figure class="code pydoc"><pre><code>Help on package dunder_quest:

NAME
    dunder_quest - pixel-art games that teach you to code
    (and Monty Python is the plot)

DESCRIPTION
    The logo, colors, fonts, art, trailers, YouTube channel and
    launch posts, and where each one is made.

PACKAGE CONTENTS
${contents}</code></pre></figure>
  <ul class="kit-pages">${pages}</ul>
</section>`;
  return page("Brand kit", body, prefix, {
    description: "The Dunder Quest brand kit: the logo, colors, fonts, art, trailers, YouTube channel and launch posts.",
    path: "brand/",
  });
}

function swatchList(palette: [string, string, string][]): string {
  return palette.map(([name, hex, use]) =>
    `<li><span class="chip" style="background:${hex}"></span>`
    + `<code>${name} = "${hex}"</code><span>${esc(use)}</span></li>`,
  ).join("");
}

function copyTable(rows: [string, string, string][]): string {
  const body = rows.map(([line, where, src]) =>
    `<tr><td>${esc(line)}</td><td>${esc(where)}</td><td>`
    + src.split(", ").map((one) => `<code>${esc(one)}</code>`).join("<br>") + "</td></tr>",
  ).join("");
  return `<div class="table-wrap"><table>\n    <thead><tr><th>Line</th><th>Where</th><th>Made in</th></tr></thead>\n`
    + `    <tbody>${body}</tbody>\n  </table></div>`;
}

function buildBrandIdentity(prefix: string): string {
  const img = `${prefix}static/img/`;
  const body = `
<section class="section kit" aria-labelledby="logo-h">
  <p class="kicker">dunder_quest.__logo__</p>
  <h2 id="logo-h">The wordmark</h2>
  <p class="lede">The name written as a real Python dunder: gold letters between ember underscores, the way <code>__init__</code> sits between its own. Lowercase, one word, underscores kept. In a sentence, the game is just Dunder Quest.</p>
  <div class="kit-logo">
    <p class="kit-mark" aria-hidden="true"><i>__</i>dunder_<wbr>quest<i>__</i></p>
    <a href="${img}og/logo.png"><img src="${img}og/logo.png" alt="The Dunder Quest icon: a pixel q between two pairs of underscores" width="128" height="128"></a>
  </div>
  <p class="fine">Download the icon as <a href="${img}og/logo.png">PNG</a> or <a href="${img}icon.svg">SVG</a>.</p>
</section>

<section class="section kit" aria-labelledby="voice-h">
  <p class="kicker">dunder_quest.__doc__</p>
  <h2 id="voice-h">How it's described</h2>
  <p class="lede">Every line says "platformer" and "Python", because the hook is that your code changes the world.</p>
  ${copyTable(COPY)}
</section>

<section class="section kit" aria-labelledby="color-h">
  <p class="kicker">dunder_quest.__colors__</p>
  <h2 id="color-h">The palette</h2>
  <ul class="swatches">${swatchList(PALETTE)}</ul>
  <figure class="code kit-code"><figcaption>Code in the trailer and on the cards</figcaption><pre><code><i class="kw">for</i> i <i class="kw">in</i> range(<i class="nm">4</i>):
    lift.rise()  <i class="cm"># one notch</i>
key = <i class="st">"spam"</i></code></pre></figure>
</section>

<section class="section kit" aria-labelledby="type-h">
  <p class="kicker">dunder_quest.__fonts__</p>
  <h2 id="type-h">The type</h2>
  <ul class="specimens">
    <li><p class="sp-pixel">Six stages to the Grail</p><b>Pixelify Sans</b> <span>Headlines and the wordmark · <a href="${prefix}static/fonts/PixelifySans.ttf">TTF</a></span></li>
    <li><p class="sp-label">&gt;&gt;&gt; import adventure</p><b>VT323</b> <span>Code, prompts and labels · <a href="${prefix}static/fonts/VT323.ttf">TTF</a></span></li>
    <li><p class="sp-body">Guide a squire across six stages to the Grail.</p><b>Atkinson Hyperlegible</b> <span>Body text on this site</span></li>
  </ul>
  <p class="fine">All three are under the SIL Open Font License.</p>
</section>`;
  return brandPage("identity", body, prefix);
}

/** Pieces of art as [file, name, note, native width, native height, scale]. */
function artList(img: string, art: Art[]): string {
  return art.map(([file, name, note, w, h, s]) =>
    `<li><a href="${img}${file}"><img src="${img}${file}" alt="" width="${w * s}" height="${h * s}" loading="lazy"></a>`
    + `<b>${esc(name)}</b><span>${esc(note)}</span></li>`,
  ).join("");
}

/** Social cards from static/img/og/, each with the square a chat app
 * might cut from it. */
function cardList(img: string, cards: [string, string, string][]): string {
  return cards.map(([file, name, used]) =>
    `<li><a href="${img}og/${file}"><img src="${img}og/${file}" alt="The ${esc(name)} social card" width="1200" height="630" loading="lazy"></a>`
    + `<span class="og-crop" aria-hidden="true"><img src="${img}og/${file}" alt="" loading="lazy"></span>`
    + `<b>${esc(name)}</b><span>${esc(used)}</span></li>`,
  ).join("");
}

function buildBrandArt(prefix: string): string {
  const img = `${prefix}static/img/`;
  const art = artList(img, ART);
  const cards: [string, string, string][] = [["home.png", "Home", "Home, Dunder Quest, How to play, and any page without its own card"],
    ["lessons.png", "Lessons", "The lessons index"],
    ["flatmates.png", "Flatmates.js", "The Flatmates.js page and its game"],
    ["curb.png", "Curb Your Oxidation", "The Curb Your Oxidation page and its game"],
    ["prince.png", "Prince of Versions", "The Prince of Versions page and its game"]];
  cards.push(...STAGES.map((s): [string, string, string] => [`${s.slug}.png`, `${s.id} · ${s.name}`, "That stage's lesson page"]));
  const cardItems = cardList(img, cards);
  const body = `
<section class="section kit" aria-labelledby="art-h">
  <p class="kicker">dunder_quest.__art__</p>
  <h2 id="art-h">The art</h2>
  <p class="lede">The game draws at 480×270. Scale it by whole numbers with nearest-neighbor, never by fractions, or the pixels come out uneven. Click a piece for the original file.</p>
  <ul class="art">${art}</ul>
</section>

<section class="section kit" aria-labelledby="cards-h">
  <p class="kicker">dunder_quest.__cards__</p>
  <h2 id="cards-h">The social cards</h2>
  <p class="lede">What a link to each page looks like when it's shared. Chat apps show either the full card or a small square cut from its middle, shown beside each one, so anything that has to be read sits in the center.</p>
  <ul class="cards">${cardItems}</ul>
  <p class="fine">Painted by <code>games/dunder-quest/tools/make_og.py</code>, <code>games/flatmates/tools/og.py</code>, <code>site/curb_art.py</code> and <code>games/prince/tools/site_art.py</code>.</p>
</section>`;
  return brandPage("art", body, prefix);
}

// Python's round(), which rounds halves to even.
function pyRound(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** A game's core/palette.gd as hex, so the kit's swatches are the game's
 * own colors and can't drift from them. */
function godotPalette(game: string): Record<string, string> {
  const text = read(join(game, "core", "palette.gd"));
  const out: Record<string, string> = {};
  for (const m of text.matchAll(/const (\w+) := Color\(([\d.]+), ([\d.]+), ([\d.]+)/g)) {
    out[m[1]] = "#" + m.slice(2).map((v) => pyRound(parseFloat(v) * 255).toString(16).padStart(2, "0")).join("");
  }
  return out;
}

// Curb Your Oxidation's page of the kit: [palette.gd name, what it's for].
const CURB_PALETTE = [
  ["YELLOW", "The name, and the accents on black"],
  ["INK", "Title cards, and the trailer's cards"],
  ["PAPER", "Text on the title cards"],
  ["RUST", "Rust itself, and the pad's line marker"],
  ["RED", "The line rustc rejects, where Sharon comes in"],
  ["STUCCO", "Westside walls"],
  ["POOL", "Westside pools"],
  ["SEPIA", "The rehearsal: a plan playing in Barry's head"],
  ["PAD", "Barry's yellow legal pad"],
  ["PAD_RULE", "The pad's blue rules"],
  ["PAD_MARGIN", "The pad's red margin"],
  ["PAD_INK", "The plans, written on the pad"],
];
const CURB_ROLES: Record<string, string> = {
  barry: "The hero", gil: "Barry's manager and best friend", sharon: "The borrow checker",
  carol: "Barry's ex-wife", lamont: "The houseguest", ted: "The neighbor with the lawnmower",
};
const CURB_PAD_SAMPLE = 'let wine = String::from("a nice Barolo");\n'
  + "let host_gift = &wine; // a borrow, not a move\n"
  + 'println!("I brought {host_gift}.");';

/** A trailer's YouTube thumbnail, in a row of social cards. */
function thumbItem(src: string, alt: string): string {
  return `<li><a href="${src}"><img src="${src}" alt="${esc(alt)}" width="1920" height="1080" loading="lazy"></a>`
    + "<b>Trailer thumbnail</b><span>The YouTube video, and the page's trailer</span></li>";
}

function buildBrandCurb(prefix: string): string {
  const img = `${prefix}static/img/`;
  const cy = `${img}curb/`;
  const colors = godotPalette(CURB);
  const names = JSON.parse(read(join(CURB, "data", "scenes.json"))).cast;
  const copy: [string, string, string][] = [
    ["The borrow checker is the unwritten social contract. Learn Rust.", "Page hero", "site/build.ts"],
    ["The borrow checker is the unwritten social contract.", "Social card, the home page's title card",
      "site/curb_art.py, site/build.ts"],
    ["learn Rust · a __dunder_quest__ game", "Social card", "site/curb_art.py"],
    ["Barry Danvers has rules. So does Rust. And somebody is always checking.", "Trailer cold open, a card at a time",
      "games/curb/tools/make_trailer.py"],
    ["Learn Rust. Mind your manners.", "Trailer end card", "games/curb/tools/make_trailer.py"],
    ["LEARN RUST · error[E0382]: borrow of moved value", "Trailer thumbnail", "games/curb/tools/make_trailer.py"],
    [CURB_DESC, "Search results", "site/build.ts"],
  ];
  const art: Art[] = [["title.png", "Title art", "The title screen, the page's hero and the social card", 480, 270, 1]];
  art.push(...CURB_CAST.map((w): Art => [`${w}.png`, names[w].full, CURB_ROLES[w], 24, 48, 2]));
  art.push(...["barry", "sharon"].map((w): Art => [`${w}_face.png`, `${names[w].full}, close up`, "On the page's cast list", 48, 48, 2]));
  art.push(["03_pad.png", "The legal pad", "Writing the plan", 480, 270, 1],
    ["03_rant.png", "The interruption", "Sharon, at the line rustc rejects", 480, 270, 1],
    ["03_run.png", "The plan plays out", "Every println! said out loud", 480, 270, 1]);
  const cast = CURB_CAST.map((w) => names[w].full).join(", ");
  const body = `
<section class="section kit" aria-labelledby="cy-logo-h">
  <p class="kicker">curb.__logo__</p>
  <h2 id="cy-logo-h">The name</h2>
  <p class="lede">Set like a title card: heavy Franklin Gothic, in yellow on black, centered. The game uses Libre Franklin at weight 800 to 900. The URL and the repo folder are just <code>curb</code>.</p>
  <div class="kit-logo cy-logo">
    <p class="kit-mark cy-mark">Curb Your Oxidation</p>
    <a href="${cy}icon.svg"><img src="${cy}icon.svg" alt="The Curb Your Oxidation icon: a pixel face squinting inside a rust-orange frame" width="128" height="128"></a>
  </div>
  <p class="fine">Download the icon as <a href="${cy}icon.svg">SVG</a>. It's <code>games/curb/icon.svg</code>.</p>
</section>

<section class="section kit" aria-labelledby="cy-voice-h">
  <p class="kicker">curb.__doc__</p>
  <h2 id="cy-voice-h">How it's described</h2>
  <p class="lede">The hook is that Rust's rules are etiquette, so the lines pair the borrow checker with manners.</p>
  ${copyTable(copy)}
  <p>It's an homage to a certain LA cringe-comedy series, and copies its format, tone and tropes as closely as it can, with three limits. Names are homage names only: ${esc(cast)}. None of the show's catchphrases or lines appear. The music is original, never a recreation of its theme. And nothing public names the show.</p>
</section>

<section class="section kit" aria-labelledby="cy-color-h">
  <p class="kicker">curb.__colors__</p>
  <h2 id="cy-color-h">The palette</h2>
  <p class="lede">Westside daylight and black title cards, read from <code>games/curb/core/palette.gd</code>.</p>
  <ul class="swatches">${swatchList(CURB_PALETTE.map(([n, use]): [string, string, string] => [n, colors[n], use]))}</ul>
  <figure class="code kit-pad"><figcaption>Code on Barry's pad</figcaption><pre><code>${highlightRs(CURB_PAD_SAMPLE)}</code></pre></figure>
</section>

<section class="section kit" aria-labelledby="cy-type-h">
  <p class="kicker">curb.__fonts__</p>
  <h2 id="cy-type-h">The type</h2>
  <ul class="specimens">
    <li><p class="sp-franklin">Curb Your Oxidation</p><b>Libre Franklin</b> <span>The name and every title card, in the game, on this site and in the trailer · <a href="${prefix}static/fonts/LibreFranklin.ttf">TTF</a></span></li>
    <li><p class="sp-label">error[E0382]: borrow of moved value</p><b>VT323</b> <span>The code on Barry's pad in the game, and the trailer's URL · <a href="${prefix}static/fonts/VT323.ttf">TTF</a></span></li>
    <li><p class="sp-pixel">LEARN RUST</p><b>Pixelify Sans</b> <span>Lesson card titles in the game, and the trailer thumbnail · <a href="${prefix}static/fonts/PixelifySans.ttf">TTF</a></span></li>
    <li><p class="sp-body">Barry Danvers lives by rules nobody else has heard of.</p><b>Atkinson Hyperlegible</b> <span>Body text on this site</span></li>
  </ul>
  <p class="fine">All four are under the SIL Open Font License. Libre Franklin is a free revival of Franklin Gothic, whose heavy cut is commercial.</p>
</section>

<section class="section kit" aria-labelledby="cy-art-h">
  <p class="kicker">curb.__art__</p>
  <h2 id="cy-art-h">The cast and the art</h2>
  <p class="lede">The game draws at 480×270. Scale it by whole numbers with nearest-neighbor. Click a piece for the original file.</p>
  <ul class="art">${artList(cy, art)}</ul>
</section>

<section class="section kit" aria-labelledby="cy-cards-h">
  <p class="kicker">curb.__cards__</p>
  <h2 id="cy-cards-h">The social card and the thumbnail</h2>
  <ul class="cards">${cardList(img, [["curb.png", "Curb Your Oxidation", "The Curb Your Oxidation page and its game"]])}${thumbItem(cy + "trailer.png", CURB_THUMB_ALT)}</ul>
  <p class="fine">The card is painted by <code>site/curb_art.py</code>, the thumbnail by <code>games/curb/tools/make_trailer.py</code>. The trailer itself is on <a href="${prefix}brand/trailers/">the trailers page</a>, and its upload form on <a href="${prefix}brand/youtube/">the YouTube page</a>.</p>
</section>

<section class="section kit" aria-labelledby="cy-launch-h">
  <p class="kicker">curb.__launch__</p>
  <h2 id="cy-launch-h">The launch posts</h2>
  <p class="lede">Curb's LinkedIn post and the rest of its launch copy lead <a href="${prefix}brand/launch/#launch-curb-h">the launch page</a>.</p>
</section>`;
  return brandPage("curb", body, prefix, "", "&family=Libre+Franklin:wght@800..900");
}

// Flatmates.js's page of the kit: [palette.gd name, what it's for].
const FM_PALETTE = [
  ["JS", "JavaScript yellow: the .js of the wordmark"],
  ["PAPER", "The rest of the wordmark, and text"],
  ["INK", "Outlines and shadows"],
  ["CLIVE", "Clive's blue, for when you're in his head"],
  ["JAZZ", "Jazz's red, for when you're in his"],
  ["AMBER", "\"a __dunder_quest__ game\" on the card"],
  ["MAGNOLIA", "The flat's magnolia walls"],
  ["CARPET", "The flat's brown carpet"],
  ["CODE_BG", "A laptop's screen"],
  ["GREEN", "A lit amp, a keypad that took the code"],
  ["RED", "A keypad that didn't"],
];

function buildBrandFlatmates(prefix: string): string {
  const img = `${prefix}static/img/`;
  const fm = `${img}flatmates/`;
  const colors = godotPalette(FLATMATES);
  const copy: [string, string, string][] = [
    ["Two flatmates. Two points of view. One of them runs your JavaScript.", "Page hero, social card, trailer title card",
      "site/build.ts, games/flatmates/tools/og.py, games/flatmates/tools/make_trailer.py"],
    ["Two mismatched flatmates in a very small Croydon flat.", "Home page card", "site/build.ts"],
    ["Learn JavaScript. Blame your flatmate.", "Trailer thumbnail", "games/flatmates/tools/make_trailer.py"],
    ["Learn JavaScript. Mostly by accident.", "Trailer end card", "games/flatmates/tools/make_trailer.py"],
    ["a __dunder_quest__ game", "Social card, trailer end card",
      "games/flatmates/tools/og.py, games/flatmates/tools/make_trailer.py"],
    [FLATMATES_DESC, "Search results", "site/build.ts"],
  ];
  const art: Art[] = [["title.png", "Title art", "The page's hero and the social card", 480, 270, 1],
    ["clive.png", "Clive", "Works in credit. Can't jump much", 16, 24, 4],
    ["jazz.png", "Jazz", "Between bands. Can jump, and that's about it", 16, 24, 4],
    ["stage3_editor.png", "The laptop", "The other flatmate's script, with a blank to fill", 480, 270, 1],
    ["stage1_card.png", "An inner voice", "A lesson card, in whoever's head you're in", 480, 270, 1]];
  art.push(...FM_STOPS.map((s): Art => [`stage${s.id}_start.png`, s.name, `Stop ${s.id}, ${s.stop}`, 480, 270, 1]));
  const sample = rep(FM_STOPS[0].code, "{}", "jazz.jump();");
  const body = `
<section class="section kit" aria-labelledby="fm-logo-h">
  <p class="kicker">flatmates.__logo__</p>
  <h2 id="fm-logo-h">The wordmark</h2>
  <p class="lede">The name written as a JavaScript file: lowercase <b>flatmates</b> in paper, then <b>.js</b> in JavaScript yellow, in Pixelify Sans. In a sentence, it's Flatmates.js.</p>
  <div class="kit-logo fm-logo">
    <p class="kit-mark fm-mark">flatmates<i>.js</i></p>
    <a href="${fm}icon.svg"><img src="${fm}icon.svg" alt="The Flatmates.js icon: two front doors side by side in a yellow frame" width="128" height="128"></a>
  </div>
  <p class="fine">Download the icon as <a href="${fm}icon.svg">SVG</a>. It's <code>games/flatmates/icon.svg</code>.</p>
</section>

<section class="section kit" aria-labelledby="fm-voice-h">
  <p class="kicker">flatmates.__doc__</p>
  <h2 id="fm-voice-h">How it's described</h2>
  <p class="lede">The hook is the other point of view: you write the script, and your flatmate lives with it.</p>
  ${copyTable(copy)}
  <p>It's an homage to a certain Croydon flat-share sitcom. Names are homage names only: Clive, Jazz, Big Ron, Tess from Accounts. None of the show's lines appear, and nothing public names the show.</p>
</section>

<section class="section kit" aria-labelledby="fm-color-h">
  <p class="kicker">flatmates.__colors__</p>
  <h2 id="fm-color-h">The palette</h2>
  <p class="lede">A Croydon flat and a laptop's syntax colors, read from <code>games/flatmates/core/palette.gd</code>.</p>
  <ul class="swatches">${swatchList(FM_PALETTE.map(([n, use]): [string, string, string] => [n, colors[n], use]))}</ul>
  <figure class="code kit-laptop"><figcaption>jazz.js, on a laptop</figcaption><pre><code>${highlightJs(sample)}</code></pre></figure>
</section>

<section class="section kit" aria-labelledby="fm-type-h">
  <p class="kicker">flatmates.__fonts__</p>
  <h2 id="fm-type-h">The type</h2>
  <ul class="specimens">
    <li><p class="sp-pixel">flatmates.js</p><b>Pixelify Sans</b> <span>The wordmark, on the title screen, the social card and the trailer · <a href="${prefix}static/fonts/PixelifySans.ttf">TTF</a></span></li>
    <li><p class="sp-label">Two flatmates. Two points of view.</p><b>VT323</b> <span>Names and labels in the game, and the lines on the card and in the trailer · <a href="${prefix}static/fonts/VT323.ttf">TTF</a></span></li>
    <li><p class="sp-mono">jazz.walk(7);</p><b>Atkinson Hyperlegible Mono</b> <span>The laptops' code on this site</span></li>
    <li><p class="sp-body">Clive can't jump much. Jazz can jump, and that's about it.</p><b>Atkinson Hyperlegible</b> <span>Body text on this site</span></li>
  </ul>
  <p class="fine">All four are under the SIL Open Font License.</p>
</section>

<section class="section kit" aria-labelledby="fm-art-h">
  <p class="kicker">flatmates.__art__</p>
  <h2 id="fm-art-h">The flatmates and the art</h2>
  <p class="lede">The game draws at 480×270. Scale it by whole numbers with nearest-neighbor. Click a piece for the original file.</p>
  <ul class="art">${artList(fm, art)}</ul>
</section>

<section class="section kit" aria-labelledby="fm-cards-h">
  <p class="kicker">flatmates.__cards__</p>
  <h2 id="fm-cards-h">The social card and the thumbnail</h2>
  <ul class="cards">${cardList(img, [["flatmates.png", "Flatmates.js", "The Flatmates.js page and its game"]])}${thumbItem(fm + "trailer.png", FM_THUMB_ALT)}</ul>
  <p class="fine">The card is painted by <code>games/flatmates/tools/og.py</code>, the thumbnail by <code>games/flatmates/tools/make_trailer.py</code>. The trailer itself is on <a href="${prefix}brand/trailers/">the trailers page</a>, and its upload form on <a href="${prefix}brand/youtube/">the YouTube page</a>.</p>
</section>`;
  return brandPage("flatmates", body, prefix);
}

// Prince of Versions' page of the kit: [palette.gd name, what it's for].
const PV_PALETTE = [
  ["SAND", "The Sands of HEAD: the name, the sand trail and every highlight"],
  ["SAND_PALE", "\"Prince of\" in the name, the hourglass"],
  ["NIGHT", "The palace at night: backgrounds and title cards"],
  ["INK", "Outlines, the console's panels"],
  ["STONE", "Palace stone"],
  ["PAPER", "Text, and the Prince's tunic"],
  ["TEAL", "Commands on the title cards, the palace tiles"],
  ["CRIMSON", "The Prince's sash, a modified file, a death"],
  ["VIOLET", "The Vizier, and his commits on the trail"],
  ["GREEN", "A lever that took, a clean working tree"],
  ["STEEL", "Spikes, gates and the portcullis"],
];
// The lines Prince of Versions' trailer cuts to, in order (tools/make_trailer.py).
const PV_TRAILER_CARDS = ["A dagger that turns back time.", "But only to a moment you sealed.", "A seal is a git commit.",
  "The Vizier commits too.", "Real Git. Real commit ids."];
const PV_THUMB_ALT = "Prince of Versions trailer thumbnail: the Prince raising the dagger of sand, the Vizier opposite, under 'Learn Git' and git reset --hard HEAD~1";
const PV_CARD_SAMPLE = 'git status                   # what changed since the last commit\n'
  + 'git commit -am "Light the first torch"\n'
  + "git reset --hard HEAD         # throw away everything since";

function buildBrandPrince(prefix: string): string {
  const img = `${prefix}static/img/`;
  const pv = `${img}prince/`;
  const colors = godotPalette(PRINCE);
  const data = JSON.parse(read(join(PRINCE, "data", "levels.json")));
  const copy: [string, string, string][] = [
    ["The Vizier has the Princess, the hourglass is running, and all you have is a dagger full of sand. It turns back time, but only to a moment you sealed. A seal is a git commit.",
      "Page hero", "site/build.ts"],
    ["Learn Git. Turn back the sands.", "Title screen, social card, trailer end card",
      "games/prince/ui/title.gd, games/prince/tools/site_art.py, games/prince/tools/make_trailer.py"],
    ["a __dunder_quest__ game", "Title screen, social card, trailer end card",
      "games/prince/ui/title.gd, games/prince/tools/site_art.py, games/prince/tools/make_trailer.py"],
    ["A palace platformer where the dagger that turns back time is version control.", "Home page card", "site/build.ts"],
    [PV_TRAILER_CARDS.join(" "), "Trailer cards, one at a time", "games/prince/tools/make_trailer.py"],
    ["LEARN GIT · git reset --hard HEAD~1", "Trailer thumbnail", "games/prince/tools/make_trailer.py"],
    ["One prince, one dagger, and every commit you'll wish you'd made.", "Page footer", "site/build.ts"],
    [PV_DESC, "Search results", "site/build.ts"],
  ];
  const cast = Object.values(data.cast).map((p: Json) => p.full).join(", ");
  const art: Art[] = [["title.png", "Title art", "The title screen, the page's hero and the social card", 480, 270, 1],
    ["cast_prince.png", data.cast.prince.full, "The hero, in a white tunic and red sash", 64, 64, 2],
    ["cast_dagger.png", "The Dagger of HEAD", "Drawn: the console comes up", 64, 64, 2],
    ["cast_vizier.png", data.cast.vizier.full, "The villain, who commits sabotage", 48, 80, 2],
    ["cast_princess.png", data.cast.princess.full, "Keeps the palace ledger", 48, 72, 2],
    ["kit_tiles.png", "The palace tiles", "Stone, spikes, gates, bridges, levers, torches, a scroll: each one a file", 512, 32, 1],
    ["kit_door.png", "The exit", "Shut, open, and barred by the Vizier", 144, 64, 2],
    ["commit.png", "A torch, uncommitted", "git status lists it until it's sealed", 480, 270, 1],
    ["dead.png", "Dead", "The only way on is git reset --hard", 480, 270, 1],
    ["vizier.png", "The Vizier's commit", "His seal on the sand trail, in violet", 480, 270, 1],
    ["conflict.png", "The merge conflict", "In the markers Git really writes", 480, 270, 1]];
  const body = `
<section class="section kit" aria-labelledby="pv-logo-h">
  <p class="kicker">prince.__logo__</p>
  <h2 id="pv-logo-h">The name</h2>
  <p class="lede">Two lines of Pixelify Sans on palace night: <b>Prince of</b> small in pale sand, <b>Versions</b> big in the sand of the dagger, left-aligned the way the title screen sets it. The URL and the repo folder are just <code>prince</code>.</p>
  <div class="kit-logo pv-logo">
    <p class="kit-mark pv-mark"><small>Prince of</small> Versions</p>
    <a href="${pv}icon.svg"><img src="${pv}icon.svg" alt="The Prince of Versions icon" width="128" height="128"></a>
  </div>
  <p class="fine">Download the icon as <a href="${pv}icon.svg">SVG</a>. It's <code>games/prince/icon.svg</code>.</p>
</section>

<section class="section kit" aria-labelledby="pv-voice-h">
  <p class="kicker">prince.__doc__</p>
  <h2 id="pv-voice-h">How it's described</h2>
  <p class="lede">The hook is undo: Git is how you take back a mistake, and here undo is a dagger that turns back time, but only to a commit.</p>
  ${copyTable(copy)}
  <p>It's an homage to a certain palace-run platformer and its time-rewinding sequel. Names are homage names only: ${esc(cast)}. The sprites, rooms and music are its own, never copies, and nothing public names the original.</p>
</section>

<section class="section kit" aria-labelledby="pv-color-h">
  <p class="kicker">prince.__colors__</p>
  <h2 id="pv-color-h">The palette</h2>
  <p class="lede">A palace at night, read from <code>games/prince/core/palette.gd</code>.</p>
  <ul class="swatches">${swatchList(PV_PALETTE.map(([n, use]): [string, string, string] => [n, colors[n], use]))}</ul>
  <figure class="code kit-pv"><figcaption>A lesson card, as the clear card shows it</figcaption><pre><code>${pvCode(PV_CARD_SAMPLE.split("\n"))}</code></pre></figure>
</section>

<section class="section kit" aria-labelledby="pv-type-h">
  <p class="kicker">prince.__fonts__</p>
  <h2 id="pv-type-h">The type</h2>
  <ul class="specimens">
    <li><p class="sp-pixel">Prince of Versions</p><b>Pixelify Sans</b> <span>The name, the title cards and the game's words, on this site and in the trailer · <a href="${prefix}static/fonts/PixelifySans.ttf">TTF</a></span></li>
    <li><p class="sp-label">$ git reset --hard HEAD~1</p><b>VT323</b> <span>The dagger's console: every command and Git's reply · <a href="${prefix}static/fonts/VT323.ttf">TTF</a></span></li>
    <li><p class="sp-body">The dagger only goes back to a commit.</p><b>Atkinson Hyperlegible</b> <span>Body text on this site</span></li>
  </ul>
  <p class="fine">All three are under the SIL Open Font License.</p>
</section>

<section class="section kit" aria-labelledby="pv-art-h">
  <p class="kicker">prince.__art__</p>
  <h2 id="pv-art-h">The cast and the art</h2>
  <p class="lede">The game draws at 480×270. Scale it by whole numbers with nearest-neighbor. Click a piece for the original file.</p>
  <ul class="art">${artList(pv, art)}</ul>
  <p class="fine">Sprites and tiles are painted by <code>games/prince/tools/paint.py</code>, the backdrops by <code>tools/scenery.py</code>; <code>tools/site_art.py</code> cuts them out for this page.</p>
</section>

<section class="section kit" aria-labelledby="pv-cards-h">
  <p class="kicker">prince.__cards__</p>
  <h2 id="pv-cards-h">The social card and the thumbnail</h2>
  <ul class="cards">${cardList(img, [["prince.png", "Prince of Versions", "The Prince of Versions page and its game"]])}${thumbItem(pv + "trailer.png", PV_THUMB_ALT)}</ul>
  <p class="fine">The card is painted by <code>games/prince/tools/site_art.py</code>, the thumbnail by <code>games/prince/tools/make_trailer.py</code>. The trailer itself is on <a href="${prefix}brand/trailers/">the trailers page</a>, and its upload form on <a href="${prefix}brand/youtube/">the YouTube page</a>.</p>
</section>

<section class="section kit" aria-labelledby="pv-launch-h">
  <p class="kicker">prince.__launch__</p>
  <h2 id="pv-launch-h">The launch posts</h2>
  <p class="lede">Prince of Versions' posts are on <a href="${prefix}brand/launch/#launch-prince-h">the launch page</a>.</p>
</section>`;
  return brandPage("prince", body, prefix);
}

const DQ_THUMB_ALT ="Trailer thumbnail: Tom the Enchanter's duel on print(list(range(4))), under the Dunder Quest wordmark";
const FM_THUMB_ALT = "Flatmates.js trailer thumbnail: Clive and Jazz on their sofas, under 'Learn JavaScript. Blame your flatmate.' and jazz.walk(7);";
const CURB_THUMB_ALT = "Curb Your Oxidation trailer thumbnail: the title in yellow serif on black, over Sharon interrupting with error[E0382]";

/** A trailer's thumbnail that turns into the player when clicked
 * (static/trailer.js), or just the thumbnail before it's uploaded. */
function trailerPlayer(video: string, thumb: string, alt: string, name: string): string {
  const image = `<img src="${thumb}" alt="${esc(alt)}" width="1920" height="1080" loading="lazy">`;
  if (!video) return `<div class="trailer">${image}</div>`;
  return `<a class="trailer" href="https://www.youtube.com/watch?v=${video}" data-yt="${video}">${image}`
    + `<span class="trailer-play" aria-hidden="true"></span><span class="sr">Play the ${esc(name)} trailer</span></a>`;
}

function buildBrandTrailers(prefix: string): string {
  const img = `${prefix}static/img/`;
  const facts = TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const fmFacts = FM_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const cuts = TRAILER_CUTS.map(([a, b, c]) => `<tr><td>${a}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("");
  const body = `
<section class="section kit" aria-labelledby="trailer-h">
  <p class="kicker">dunder_quest.__trailer__</p>
  <h2 id="trailer-h">Dunder Quest</h2>
  <p class="lede">Built entirely from the game's repo by a Python script, with no video editor: real gameplay, captured frame by frame, with motion graphics in the game's own fonts and colors.</p>
  <div id="trailer">${trailerPlayer(TRAILER_ID, `${img}trailer.png`, DQ_THUMB_ALT, "Dunder Quest")}</div>
  <dl class="facts">${facts}</dl>
  <div class="table-wrap"><table>
    <thead><tr><th>Cut</th><th>Format</th><th>Where</th></tr></thead>
    <tbody>${cuts}</tbody>
  </table></div>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/dunder-quest/trailer/README.md">games/dunder-quest/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="fm-trailer-h">
  <p class="kicker">flatmates.__trailer__</p>
  <h2 id="fm-trailer-h">Flatmates.js</h2>
  <p class="lede">Played as a flat-share sitcom: the inner voices do the talking, the camera sits in one flatmate's head and stares at the other, and the jokes land in the awkward silences. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(FM_TRAILER_ID, `${img}flatmates/trailer.png`, FM_THUMB_ALT, "Flatmates.js")}
  <dl class="facts">${fmFacts}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/flatmates/trailer/README.md">games/flatmates/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="cy-trailer-h">
  <p class="kicker">curb.__trailer__</p>
  <h2 id="cy-trailer-h">Curb Your Oxidation</h2>
  <p class="lede">Cut like the series it's an homage to: black title cards, a squint, a freeze frame and a tuba, cut fast to the music. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(CURB_TRAILER_ID, `${img}curb/trailer.png`, CURB_THUMB_ALT, "Curb Your Oxidation")}
  <p class="fine">Its working files are in <code>games/curb/trailer/</code>.</p>
</section>

<section class="section kit" aria-labelledby="pv-trailer-h">
  <p class="kicker">prince.__trailer__</p>
  <h2 id="pv-trailer-h">Prince of Versions</h2>
  <p class="lede">A palace run cut fast to an original cue on oud, santur and frame drums: a commit, a death and the sands running back, the Vizier's sabotage commit, branches on the sand trail, and a merge conflict on the music's dead stop. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(PRINCE_TRAILER_ID, `${img}prince/trailer.png`, PV_THUMB_ALT, "Prince of Versions")}
  <dl class="facts">${PV_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/prince/trailer/README.md">games/prince/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="jj-trailer-h">
  <p class="kicker">lieutenant.__trailer__</p>
  <h2 id="jj-trailer-h">Just One More JOIN</h2>
  <p class="lede">Cut to an original cue for a small jazz band: a cold open, the Lieutenant and his dog, a query spelled from chips and read to Records, and then the false exit in one take, with the bubble landing on the music's stop. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(JOIN_TRAILER_ID, `${img}lieutenant/trailer.png`, JJ_THUMB_ALT, "Just One More JOIN")}
  <dl class="facts">${JJ_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/lieutenant/trailer/README.md">games/lieutenant/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="gr-trailer-h">
  <p class="kicker">greedy.__trailer__</p>
  <h2 id="gr-trailer-h">The Good, the Bad and the Greedy</h2>
  <p class="lede">Cut to an original cue for a scrappy western band, with the game's own voices: the band standing in the desert, a town where everybody is a Hobson, a wanted poster written chip by chip, Big Backtrack in the music's dead stop, and greedy against lazy. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(GREEDY_TRAILER_ID, `${img}greedy/trailer.png`, GR_THUMB_ALT, "The Good, the Bad and the Greedy")}
  <dl class="facts">${GR_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/greedy/trailer/README.md">games/greedy/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="ys-trailer-h">
  <p class="kicker">shell.__trailer__</p>
  <h2 id="ys-trailer-h">Yes, Shell!</h2>
  <p class="lede">Cut to an original cue for a scrappy rock band and a kitchen's pots and pans, with the game's own voices: a kitchen that ran on shouting, a line of shell written chip by chip with the pass printing as it goes, the shell's own error word for word, the pipe, the ticket machine in the music's dead stop, and the five-command line that answers the critic. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(SHELL_TRAILER_ID, `${img}shell/trailer.png`, YS_THUMB_ALT, "Yes, Shell!")}
  <dl class="facts">${YS_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/shell/trailer/README.md">games/shell/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="an-trailer-h">
  <p class="kicker">nothing.__trailer__</p>
  <h2 id="an-trailer-h">A Game About Nothing</h2>
  <p class="lede">Cut to an original cue for a slapped bass and a light funk band, with the game's own voices: Stu on stage noticing that the whole internet is people asking for things, a request slip made card by card, the broth counter's one word, and then the music drops to almost nothing for 204 No Content. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(NOTHING_TRAILER_ID, `${img}nothing/trailer.png`, AN_THUMB_ALT, "A Game About Nothing")}
  <dl class="facts">${AN_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/nothing/trailer/README.md">games/nothing/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="dw-trailer-h">
  <p class="kicker">who.__trailer__</p>
  <h2 id="dw-trailer-h">Docker Who</h2>
  <p class="lede">Cut to an original cue for a baritone guitar, analog synths, anvils and chains, with the game's own voices: forty thousand and one containers, "Docker who?" just before the band slams in, a box run in the background and named, the Docker's regeneration in the music's dead stop (what he remembers is in the volume), Docker's own error word for word, a build with its cache, and the Root losing her port. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(WHO_TRAILER_ID, `${img}who/trailer.png`, DW_THUMB_ALT, "Docker Who")}
  <dl class="facts">${DW_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/who/trailer/README.md">games/who/trailer/README.md</a>.</p>
</section>

<section class="section kit">
  <p>Uploading them? The titles, descriptions and thumbnails are on <a href="${prefix}brand/youtube/">the YouTube page</a>.</p>
</section>`;
  return brandPage("trailers", body, prefix, `<script src="${prefix}static/trailer.js"></script>`);
}

// Every trailer's upload form. The brand kit's YouTube page shows them, and
// the build writes them to brand/youtube/uploads.json for
// scripts/youtube_upload.py, so a terminal upload uses the same words.
type Upload = { game: string; name: string; video: string; thumb: string; download: string; title: string;
  description: string; tags: string; playlist: string; master: string };
const UPLOADS: Upload[] = [
  { game: "dunder-quest", name: "Dunder Quest", video: TRAILER_ID, thumb: "trailer.png", download: "dunder_quest_thumbnail.png",
    title: YOUTUBE_TITLE, description: YOUTUBE_DESCRIPTION, tags: YOUTUBE_TAGS, playlist: "Dunder Quest",
    master: "games/dunder-quest/trailer/out/dunder_quest_trailer_4k.mp4" },
  { game: "flatmates", name: "Flatmates.js", video: FM_TRAILER_ID, thumb: "flatmates/trailer.png", download: "flatmates_thumbnail.png",
    title: FM_YOUTUBE_TITLE, description: FM_YOUTUBE_DESCRIPTION, tags: FM_YOUTUBE_TAGS, playlist: "Flatmates.js",
    master: "games/flatmates/trailer/out/flatmates_trailer_4k.mp4" },
  { game: "curb", name: "Curb Your Oxidation", video: CURB_TRAILER_ID, thumb: "curb/trailer.png", download: "curb_thumbnail.png",
    title: CURB_YOUTUBE_TITLE, description: CURB_YOUTUBE_DESCRIPTION, tags: CURB_YOUTUBE_TAGS, playlist: "Curb Your Oxidation",
    master: "games/curb/trailer/out/curb_trailer_4k.mp4" },
  { game: "prince", name: "Prince of Versions", video: PRINCE_TRAILER_ID, thumb: "prince/trailer.png", download: "prince_thumbnail.png",
    title: PV_YOUTUBE_TITLE, description: PV_YOUTUBE_DESCRIPTION, tags: PV_YOUTUBE_TAGS, playlist: "Prince of Versions",
    master: "games/prince/trailer/out/prince_trailer_4k.mp4" },
  { game: "lieutenant", name: "Just One More JOIN", video: JOIN_TRAILER_ID, thumb: "lieutenant/trailer.png", download: "join_thumbnail.png",
    title: JJ_YOUTUBE_TITLE, description: JJ_YOUTUBE_DESCRIPTION, tags: JJ_YOUTUBE_TAGS, playlist: "Just One More JOIN",
    master: "games/lieutenant/trailer/out/join_trailer_4k.mp4" },
  { game: "greedy", name: "The Good, the Bad and the Greedy", video: GREEDY_TRAILER_ID, thumb: "greedy/trailer.png", download: "greedy_thumbnail.png",
    title: GR_YOUTUBE_TITLE, description: GR_YOUTUBE_DESCRIPTION, tags: GR_YOUTUBE_TAGS, playlist: "The Good, the Bad and the Greedy",
    master: "games/greedy/trailer/out/greedy_trailer_4k.mp4" },
  { game: "shell", name: "Yes, Shell!", video: SHELL_TRAILER_ID, thumb: "shell/trailer.png", download: "shell_thumbnail.png",
    title: YS_YOUTUBE_TITLE, description: YS_YOUTUBE_DESCRIPTION, tags: YS_YOUTUBE_TAGS, playlist: "Yes, Shell!",
    master: "games/shell/trailer/out/shell_trailer_4k.mp4" },
  { game: "nothing", name: "A Game About Nothing", video: NOTHING_TRAILER_ID, thumb: "nothing/trailer.png", download: "nothing_thumbnail.png",
    title: AN_YOUTUBE_TITLE, description: AN_YOUTUBE_DESCRIPTION, tags: AN_YOUTUBE_TAGS, playlist: "A Game About Nothing",
    master: "games/nothing/trailer/out/nothing_trailer_4k.mp4" },
  { game: "who", name: "Docker Who", video: WHO_TRAILER_ID, thumb: "who/trailer.png", download: "who_thumbnail.png",
    title: DW_YOUTUBE_TITLE, description: DW_YOUTUBE_DESCRIPTION, tags: DW_YOUTUBE_TAGS, playlist: "Docker Who",
    master: "games/who/trailer/out/who_trailer_4k.mp4" },
  { game: "grid", name: "Grid Designs", video: GRID_TRAILER_ID, thumb: "grid/trailer.png", download: "grid_thumbnail.png",
    title: GD_YOUTUBE_TITLE, description: GD_YOUTUBE_DESCRIPTION, tags: GD_YOUTUBE_TAGS, playlist: "Grid Designs",
    master: "games/grid/trailer/out/grid_trailer_4k.mp4" },
];

/** One video's YouTube upload form, field by field. */
function uploadKit(name: string, video: string, thumb: string, download: string, title: string, description: string,
  tags: string, playlist: string, master: string): string {
  const status = video
    ? `Live at <a href="https://www.youtube.com/watch?v=${video}">youtube.com/watch?v=${video}</a>.`
    : "Not uploaded yet.";
  return `
  <article class="upload">
    <h3>${esc(name)} trailer</h3>
    <p class="fine">${status} Playlists: Trailers, ${esc(playlist)}. Video file: <code>${esc(master)}</code>.</p>
    <div class="upload-grid">
      <figure class="shot"><a href="${thumb}" download="${download}"><img src="${thumb}" alt="" width="1920" height="1080" loading="lazy"></a>
        <figcaption>Thumbnail: <a href="${thumb}" download="${download}">${download}</a>, 1920×1080</figcaption></figure>
      <div>
        ${copyBlock("Title", title, `${len(title)} / 100`)}
        ${copyBlock("Tags", tags, `${len(tags)} / 500`)}
      </div>
    </div>
    ${copyBlock("Description", description, `${len(description)} / 5000`)}
  </article>`;
}

function buildBrandYoutube(prefix: string): string {
  const img = `${prefix}static/img/`;
  const art = CHANNEL_ART.map(([file, name, size, where, alt]) =>
    `<li class="yt-${file.slice(0, -4)}"><a href="${img}youtube/${file}" download="dunder_quest_${file}">`
    + `<img src="${img}youtube/${file}" alt="${esc(alt)}" loading="lazy"></a>`
    + `<b>${esc(name)}</b><span>${esc(size)}</span><span>${esc(where)}</span></li>`,
  ).join("");
  const links = CHANNEL_LINKS.map(([title, url], i) =>
    copyBlock(`Link ${i + 1}: title`, title) + copyBlock(`Link ${i + 1}: URL`, url)).join("");
  const playlists = CHANNEL_PLAYLISTS.map(([n, what]) => `<tr><td>${esc(n)}</td><td>${esc(what)}</td></tr>`).join("");
  const settings = UPLOAD_SETTINGS.map(([k, v]) => `<tr><th scope=row>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const kits = UPLOADS.map((u) => uploadKit(u.name, u.video, `${img}${u.thumb}`, u.download, u.title,
    u.description, u.tags, u.playlist, u.master)).join("");
  const body = `
<section class="section kit" aria-labelledby="channel-h">
  <p class="kicker">dunder_quest.__channel__</p>
  <h2 id="channel-h">@dunderquest</h2>
  <p class="lede">One channel for every game: <a href="${CHANNEL}">youtube.com/@dunderquest</a>. Everything YouTube Studio asks for is below, ready to upload or paste.</p>
  <dl class="facts">
    <div><dt>Name</dt><dd>Dunder Quest</dd></div>
    <div><dt>Handle</dt><dd>@dunderquest</dd></div>
    <div><dt>Channel trailer</dt><dd>The Dunder Quest trailer</dd></div>
    <div><dt>Featured video</dt><dd>The newest trailer</dd></div>
  </dl>
</section>

<section class="section kit" aria-labelledby="yt-art-h">
  <p class="kicker">dunder_quest.__channel__.art</p>
  <h2 id="yt-art-h">The channel art</h2>
  <p class="lede">Click one to download it. On the banner, the dashed box is what a phone shows; the cast stands just outside it, so desktops and TVs see them and phones lose nothing they need.</p>
  <ul class="yt-art">${art}</ul>
  <p class="fine">Painted by <code>games/dunder-quest/tools/make_channel.py</code>.</p>
</section>

<section class="section kit" aria-labelledby="yt-about-h">
  <p class="kicker">dunder_quest.__channel__.about</p>
  <h2 id="yt-about-h">The channel's details</h2>
  <p class="lede">In Studio under Customization → Basic info, plus the keywords under Settings → Channel.</p>
  ${copyBlock("Description", CHANNEL_DESCRIPTION, `${len(CHANNEL_DESCRIPTION)} / 1000`)}
  ${copyBlock("Keywords", CHANNEL_KEYWORDS, `${len(CHANNEL_KEYWORDS)} / 500`)}
  <div class="yt-links">${links}</div>
  <h3>Playlists</h3>
  <div class="table-wrap"><table>
    <thead><tr><th>Playlist</th><th>What goes in it</th></tr></thead>
    <tbody>${playlists}</tbody>
  </table></div>
</section>

<section class="section kit" aria-labelledby="yt-videos-h">
  <p class="kicker">dunder_quest.__channel__.videos</p>
  <h2 id="yt-videos-h">The videos</h2>
  <p class="lede">Each trailer's upload form, field by field. Check the chapter times against the uploaded video: YouTube needs the first at 0:00, at least three, and each at least 10 seconds long.</p>
  <div class="table-wrap"><table class="settings">
    <thead><tr><th scope=col>Setting</th><th scope=col>For every video</th></tr></thead>
    <tbody>${settings}</tbody>
  </table></div>
  ${kits}
  <p class="fine">Once a trailer is up, put its video ID in <code>TRAILER_ID</code>, <code>FM_TRAILER_ID</code>, <code>CURB_TRAILER_ID</code>, <code>PRINCE_TRAILER_ID</code>, <code>JOIN_TRAILER_ID</code>, <code>GREEDY_TRAILER_ID</code>, <code>SHELL_TRAILER_ID</code>, <code>NOTHING_TRAILER_ID</code> <code>WHO_TRAILER_ID</code> or <code>GRID_TRAILER_ID</code> in <code>site/build.ts</code>, and the site embeds it.</p>
</section>`;
  return brandPage("youtube", body, prefix);
}

function buildBrandLaunch(prefix: string): string {
  const launch = LAUNCH.map((post) => launchPost(...post)).join("");
  const curb = CURB_LAUNCH.map((post) => launchPost(...post)).join("");
  const prince = PRINCE_LAUNCH.map((post) => launchPost(...post)).join("");
  const body = `
<section class="section kit" aria-labelledby="launch-curb-h">
  <p class="kicker">curb.__launch__</p>
  <h2 id="launch-curb-h">Curb Your Oxidation</h2>
  <p class="lede">The Rust game's posts. The hook: a fun way to learn Rust, in a world where everyone's vibe coding. They're for Rob's own accounts, so unlike the rest of Curb's copy they name the show, as "inspired by".</p>
  <ol class="launch">${curb}</ol>
</section>

<section class="section kit" aria-labelledby="launch-prince-h">
  <p class="kicker">prince.__launch__</p>
  <h2 id="launch-prince-h">Prince of Versions</h2>
  <p class="lede">The Git game's posts. The hook: Git is what every learner, and everyone building with AI, eventually needs to undo a mistake, and here undo is a dagger that turns back time. Unlike Curb's, these never name the game it spoofs, not even on Rob's own accounts.</p>
  <ol class="launch">${prince}</ol>
</section>

<section class="section kit" aria-labelledby="launch-h">
  <p class="kicker">dunder_quest.__launch__</p>
  <h2 id="launch-h">Dunder Quest's launch day</h2>
  <p class="lede">Post on a Tuesday, Wednesday or Thursday, starting with Hacker News at 8:30 AM Eastern, when both the US and Europe are reading. The rest follow through the day. Each one says what Opus 5.5 built and plainly what other models made. The ones with room for a story say why it's a learning game at all.</p>
  <ol class="launch">${launch}</ol>
  <p class="fine">Never ask for upvotes on any of them. Sharing a post is fine; asking for votes gets it removed. Once one does well, mention it in the others.</p>
</section>`;
  return brandPage("launch", body, prefix);
}

// X counts every link as 23 characters, whatever its length.
const LIMITS: Record<string, number> = { X: 280, Bluesky: 300 };

function postLength(platform: string, text: string): number {
  if (platform === "X") return len(text.replace(/https?:\/\/\S+/g, "x".repeat(23)));
  return len(text);
}

function launchPost(platform: string, when: string, title: string, posts: Post[], tips: string): string {
  const block = (label: string, text: string): string => {
    const limit = LIMITS[platform];
    return copyBlock(label, text, limit ? `${postLength(platform, text)} / ${limit}` : "");
  };
  let blocks = title ? block("Title", title) : "";
  posts.forEach((post, i) => {
    const [label, text] = Array.isArray(post) ? post
      : [posts.length > 1 ? `Post ${i + 1} of ${posts.length}` : "Post", post];
    blocks += block(label, text);
  });
  when = when ? `<span class="when">${esc(when)}</span> ` : ""; // Curb's launch has no times yet
  return `<li><h3>${when}${esc(platform)}</h3>`
    + `${blocks}<p class="fine">${esc(tips)}</p></li>`;
}

function build404(prefix: string): string {
  const body = `
<section class="section page-head lost">
  <p class="kicker">404</p>
  <h1>That page isn't on the trail</h1>
  <figure class="code traceback"><pre><code>Traceback (most recent call last):
  File "quest.py", line 404, in &lt;module&gt;
    page = trail.pages[address]
<span class="err">KeyError</span>: 'this page'</code></pre></figure>
  <p class="lede">Check the address for a typo, or start again from one of these.</p>
  <div class="cta"><a class="btn" href="${prefix}">Home</a><a class="btn btn-ghost" href="${prefix}lessons/">Lessons</a><a class="btn btn-ghost" href="${prefix}play/">Play</a></div>
</section>`;
  return page("Page not found", body, prefix);
}

// Lesson pages renamed in the Holy Grail rework: old slug -> new slug. Their
// old addresses were already shared, so `_redirects` keeps them working.
const OLD_SLUGS: Record<string, string> = {
  "amber-hollow": "shrubbery-wood",
  "cinder-span": "cheese-shoppe",
  "kiln-mouth": "cave-of-the-bunny",
  "smelters-fork": "ministry-of-walks",
  "bellows-bridge": "bridge-of-peril",
  "crucible-crown": "castle-aargh",
};

// A text file with \n line ends, however git checked it out.
function read(path: string): string {
  return readFileSync(path, "utf-8").replace(/\r\n?/g, "\n");
}

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf-8");
}

/** Give a game's exported page the same preview and analytics tags as the
 * site. Godot (or Vite) writes the page after this script builds the site,
 * so `scripts/export_web.sh` runs this as a second step. */
function tagGamePage(index: string, title: string, desc: string, path: string, image: string, alt: string, game = ""): void {
  const text = read(index);
  if (text.includes('property="og:title"')) return;
  const tags = `<meta name="description" content="${esc(desc)}">\n${headTags(title, desc, path, image, alt)}\n${game ? socialPlayTags(game) : ""}`;
  write(index, text.replace("</head>", () => tags + "</head>"));
  console.log(`tagged ${index}`);
}

// The social layer (site/static/social/, served by deploy/src): the
// leaderboards, cloud saves, certificates and screenshot sharing. Its paths
// are absolute, since the API only exists on the real host anyway.
const SOCIAL_CSS = '<link rel="stylesheet" href="/static/social/social.css">';
const SOCIAL_JS = '<script type="module" src="/static/social/site.js"></script>';
/** "Welcome back": a returning player's place in a game (or, with "any", their last game) and a button to carry on.
 * Hidden until site/static/social/resume.ts fills it; `btn` is the page's own button class. */
function resumePanel(game: string, btn = "btn"): string {
  return `<div data-dq-resume="${game}" data-dq-btn="${btn}" hidden></div>`;
}
const RESUME_JS = '<script type="module" src="/static/social/resume.js"></script>';

/** What a play page needs for the social layer. The first script asks WebGL to
 * keep each frame, so the screenshot button can read the canvas; it has to run
 * before Godot makes its context. play.js is the toolbar and the bridge the
 * game's Social autoload calls. */
function socialPlayTags(game: string): string {
  const keep = "(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){"
    + "if(t==='webgl2'||t==='webgl'){o=Object.assign({},o,{preserveDrawingBuffer:true});}return g.call(this,t,o);};})();";
  return `<script>${keep}</script>\n${SOCIAL_CSS}\n<script type="module" src="/static/social/play.js?game=${game}"></script>\n`;
}

function tagPlayPage(index: string): void {
  const desc = "Play Dunder Quest, a pixel-art platformer that teaches Python, right in your browser.";
  tagGamePage(index, "Play Dunder Quest", desc, "play/", "home.png", HOME_ALT, "dunder-quest");
}

const FLATMATES_ALT = "Flatmates.js title art: two flatmates by their front door on a Croydon tower block landing at dusk.";
const FLATMATES_DESC = "Flatmates.js, a Dunder Quest game: two mismatched flatmates, two points of view, and the JavaScript "
  + "one of them runs. Play it free in your browser.";

/** The same tags for Flatmates.js, the JavaScript game in flatmates/,
 * which Godot exports to flatmates/play/index.html. */
function tagFlatmatesPage(index: string): void {
  const desc = "Play Flatmates.js, the Dunder Quest game that teaches JavaScript, right in your browser.";
  tagGamePage(index, "Play Flatmates.js · Dunder Quest", desc, "flatmates/play/", "flatmates.png", FLATMATES_ALT, "flatmates");
}

type FmStop = {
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
const FM_STOPS: FmStop[] = [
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
const FM_KEYWORDS = new Set(["const", "let", "var", "for", "of", "in", "if", "else", "return", "function", "async", "await",
  "new", "true", "false", "null", "undefined", "typeof", "while"]);
// Python's Unicode \w, \d and \b, which the highlighters were written against.
const W = String.raw`[\p{L}\p{N}_]`;
const D = String.raw`\p{Nd}`;
const NUMBER = String.raw`(?<!${W})${D}+(?:\.${D}+)?(?!${W})`;
const FM_TOKEN = new RegExp(String.raw`(?<c>//[^\n]*)|(?<s>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|` + "`" + String.raw`(?:\\.|[^` + "`" + String.raw`\\])*` + "`)"
  + String.raw`|(?<n>${NUMBER})|(?<w>[A-Za-z_$](?:${W}|\$)*)(?<call>\s*\()?`, "gu");
const FM_BLANK = "\x00";

/** JavaScript as HTML spans, with the game's editor's colors: keywords,
 * strings, numbers, comments, and the names of calls. FM_BLANK passes
 * through untouched. */
function highlightJs(code: string): string {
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

function jsBlock(code: string): string {
  return `<figure class="code"><pre><code>${highlightJs(code)}</code></pre></figure>`;
}

/** The stop's laptop: tap the blank or an option, then Run. Without
 * JavaScript, the options and the answer still show. */
function fmLaptop(stop: FmStop): string {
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

const FM_WHO: Record<string, string> = { clive: "Clive", jazz: "Jazz" };

function fmCard(card: Json): string {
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
function buildFlatmates(prefix: string): string {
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

const FM_NAV = [["#heads", "Two heads"], ["#line", "The stops"], ["#controls", "How to play"]];

function fmPage(body: string, prefix: string): string {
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
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="#line">The stops</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${REPO}/tree/main/games/flatmates">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-flatmates">Dunder Club</a> · <a href="${prefix}feedback/?game=flatmates">Feedback</a></p>
</footer>
<script src="${prefix}static/laptop.js"></script>
<script src="${prefix}static/trailer.js"></script>
<script src="${prefix}static/fun/flatmates.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

const CURB_ALT = "Curb Your Oxidation: a black title card, the name in yellow serif, over a palm-lined Westside street at sunset.";
const CURB_DESC = "Curb Your Oxidation, a Dunder Quest game that teaches Rust: the borrow checker is the unwritten "
  + "social contract, and every petty dispute is settled by a Rust program. Play it free in your browser.";

/** The same tags for Curb Your Oxidation, the Rust game in curb/, which
 * Godot exports to curb/play/index.html. */
function tagCurbPage(index: string): void {
  const desc = "Play Curb Your Oxidation, the Dunder Quest game that teaches Rust, right in your browser.";
  tagGamePage(index, "Play Curb Your Oxidation · Dunder Quest", desc, "curb/play/", "curb.png", CURB_ALT, "curb");
}

// Curb Your Oxidation's own page at /curb/: black title cards in heavy Franklin Gothic
// on a bright Westside page. Everything about the season comes from
// `curb/data/scenes.json`, the data the game plays, and every pad answers
// from `site/curb_cases.json`, the in-game checker's verdict on each
// combination of blanks (both made by `site/curb_art.py`, which also copies
// the art).
const CURB_RS_KEYWORDS = new Set(["fn", "let", "mut", "match", "if", "else", "for", "in", "impl", "struct", "enum", "self",
  "Self", "return", "pub", "use", "while", "loop", "as", "ref", "move", "true", "false"]);
const CURB_RS_TYPES = new Set(["i32", "i64", "u32", "usize", "f64", "bool", "str", "String", "Vec", "Option", "Result",
  "Some", "None", "Ok", "Err"]);
const CURB_TOKEN = new RegExp(String.raw`(?<c>//[^\n]*)|(?<s>"(?:\\.|[^"\\])*")|(?<l>'[a-z_]+(?!${W})(?!'))`
  + String.raw`|(?<n>${NUMBER})|(?<w>[A-Za-z_]${W}*)(?<bang>!)?(?<call>\s*\()?`, "gu");
// The cast on the page, in the order they're introduced.
const CURB_CAST = ["barry", "gil", "sharon", "carol", "lamont", "ted"];
const CURB_CAST_NOTES: Record<string, string> = {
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
function highlightRs(code: string): string {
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
function pyTitle(text: string): string {
  return text.replace(/\p{L}+/gu, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
}

/** One line of dialogue, as a script would print it. */
function curbSaid(data: Json, line: Json[]): string {
  const who = data.cast[line[0]]?.name ?? pyTitle(line[0]);
  return `<p><b>${esc(who)}</b> ${esc(line[1])}</p>`;
}

// A string split once, the way Python's str.split(sep, 1) does it.
function splitOnce(text: string, sep: string): [string, string] {
  const at = text.indexOf(sep);
  return [text.slice(0, at), text.slice(at + sep.length)];
}

/** What the scene does with one combination of blanks, the way the game
 * plays it: Sharon's interruption, the scene playing out, or a panic. */
function curbVerdict(data: Json, plan: Json, c: Json): Json {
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
function curbPad(data: Json, plan: Json, cases: Json[]): string {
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

function curbCard(data: Json, card: Json): string {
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
function buildCurb(prefix: string): string {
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
  <h2 id="family-h">Prefer Python, JavaScript, or Git?</h2>
  <p class="lede">Curb Your Oxidation is the third Dunder Quest game. <a href="${prefix}${QUEST_PAGE}">Dunder Quest</a> teaches Python on a quest for the Grail, <a href="${prefix}flatmates/">Flatmates.js</a> teaches JavaScript in a very small Croydon flat, and <a href="${prefix}prince/">Prince of Versions</a> teaches Git with a dagger that turns back time.</p>
  <p class="fine">Curb Your Oxidation is an homage to a certain LA cringe-comedy series. The names, lines and music are original, not the show's own, and it isn't affiliated with or endorsed by anyone who made it.</p>
</section>`;
  return curbPage(body, prefix);
}

const CURB_NAV = [["#cast", "The cast"], ["#season", "Episodes"], ["#controls", "How to play"]];

function curbPage(body: string, prefix: string): string {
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
  <nav aria-label="Curb Your Oxidation">${links}<a class="cy-home" href="${prefix}">All games</a></nav>
  <a class="btn btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p><img src="${prefix}static/img/curb/sharon.png" alt="" width="12" height="24"> Curb Your Oxidation. One Westside, ten petty disputes, ten pieces of Rust.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="#season">The episodes</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${REPO}/tree/main/games/curb">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-curb">Dunder Club</a> · <a href="${prefix}feedback/?game=curb">Feedback</a></p>
</footer>
<script src="${prefix}static/pad.js"></script>
<script src="${prefix}static/trailer.js"></script>
<script src="${prefix}static/fun/curb.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// Prince of Versions' page at /prince/, the Git game: a palace at night, in
// deep blue and sand gold. The rooms, their lesson cards, the cast and the
// palace guard's hook all come from `prince/data/levels.json`, the data the
// game plays and `prince/tests/verify_git.ts` holds to the real git. The
// screenshots are copied in by `prince/tools/site_art.py`.
const PV_ALT = "Prince of Versions: the name in sand-gold pixel type beside a moonlit palace on a cliff, a ribbon of sand blowing across the sky.";
const PV_DESC = "Prince of Versions, a Dunder Quest game that teaches Git: the dagger that turns back the sands is version control, "
  + "and it only takes you back to a commit. Play it free in your browser.";
// Act II, from prince/GAME.md: designed, not built yet.
const PV_NEXT: [string, string][] = [["git stash", "put a change down, switch timelines, pick it back up"],
  ["git cherry-pick", "take one commit from another timeline without the rest"],
  ["git bisect", "find which commit sprang the trap by halving the history"],
  ["git reflog", "the last resort: everywhere HEAD has been, even after a reset"],
  ["git rebase", "the Vizier rewrites history, and why nobody rewrites a shared branch"]];

/** The same tags for Prince of Versions, the Git game in prince/, which
 * Godot exports to prince/play/index.html. */
function tagPrincePage(index: string): void {
  const desc = "Play Prince of Versions, the Dunder Quest game that teaches Git, right in your browser.";
  tagGamePage(index, "Play Prince of Versions · Dunder Quest", desc, "prince/play/", "prince.png", PV_ALT, "prince");
}

/** A lesson card's lines: commands in sand, comments dimmed. */
function pvCode(lines: string[]): string {
  return lines.map((line) => {
    const at = line.indexOf("#");
    if (at < 0) return esc(line);
    return `${esc(line.slice(0, at))}<span class="c">${esc(line.slice(at))}</span>`;
  }).join("\n");
}

function buildPrince(prefix: string): string {
  const data = JSON.parse(read(join(PRINCE, "data", "levels.json")));
  const img = `${prefix}static/img/prince/`;
  const steps = [
    ["commit.png", "Seal the moment", "The Prince lighting a torch, with git commit -am \"Light the first torch\" and its real output along the top",
      "Every torch, gate and bridge in a room is a file in a real Git repository. Pull a lever and the file changes. "
      + "Draw the dagger and commit, and that moment is yours to come back to."],
    ["dead.png", "Die, and turn back the sands", "The dagger's console over a sepia room: the Prince is dead, and the only command offered is git reset --hard",
      "Fall on the spikes and time stops. The dagger only goes back to a commit, so whatever you hadn't sealed is gone. "
      + "You learn when to commit the way everybody does: by losing something."],
    ["conflict.png", "Settle the conflict", "The console showing a merge conflict in gate, with Git's own markers: HEAD says open, winch says barred",
      "Later rooms need two timelines at once. Branch, pull a lever in each, and merge. When both changed the same "
      + "line, Git stops and asks, in the markers it really writes."],
  ];
  const stepHtml = steps.map(([shot, h, alt, p]) =>
    `<li><img src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy"><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const rooms = data.levels.map((level: Json) => `
    <li class="pv-room">
      <p class="pv-num">Room ${level.id}${level.boss ? " · boss" : ""}</p>
      <h3>${esc(level.title)}</h3>
      <p class="pv-git"><code>${esc(level.git)}</code></p>
      <figure class="pv-card"><figcaption>${esc(level.card.title)}</figcaption><pre><code>${pvCode(level.card.code)}</code></pre></figure>
      <p>${esc(level.card.insight)}</p>
    </li>`).join("");
  const cast = Object.values(data.cast).map((p: Json) => `<li><b>${esc(p.full)}</b> <span>${esc(p.role)}</span></li>`).join("");
  // No trailer yet: the section appears once PRINCE_TRAILER_ID is set.
  const trailer = !PRINCE_TRAILER_ID ? "" : `
<section class="pv-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(PRINCE_TRAILER_ID, `${img}trailer.png`, PV_THUMB_ALT, "Prince of Versions")}
  <p class="pv-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const next = PV_NEXT.map(([cmd, what]) => `<li><code>${esc(cmd)}</code> <span>${esc(what)}</span></li>`).join("");
  const body = `
<section class="pv-hero">
  <div class="pv-hero-copy">
    <p class="pv-kicker">a dunder_quest game · learn Git</p>
    <h1><span>Prince of</span> Versions</h1>
    <p class="pv-lede">The Vizier has the Princess, the hourglass is running, and all you have is a dagger full of sand. It turns back time, but only to a moment you sealed. A seal is a <code>git commit</code>.</p>
    <p class="pv-actions"><a class="pv-btn" href="play/">Play in your browser</a><a class="pv-more" href="#rooms">The five rooms →</a>${quizLink("prince", prefix, "pv-more")}</p>
    ${resumePanel("prince", "pv-btn pv-btn-small")}
    <p class="pv-fine">Free. Works on a phone held sideways, or with a keyboard or gamepad. Act I is playable now.</p>
  </div>
  <img class="pv-shot" src="${img}title.png" alt="${esc(PV_ALT)}" width="960" height="540">
</section>

${trailer}${shortsSection("prince", prefix, "pv-section", "The Prince teaches")}
<section class="pv-section" id="how">
  <h2>How it plays</h2>
  <ol class="pv-steps">${stepHtml}</ol>
</section>

<section class="pv-section" id="rooms">
  <h2>The rooms</h2>
  <p class="pv-intro">Act I is five rooms, from your first commit to your first merge conflict. Every room ends on a card with the commands you just used, as you'd type them.</p>
  <ol class="pv-rooms">${rooms}
  </ol>
</section>

<section class="pv-section pv-real" id="real">
  <h2>It's real Git</h2>
  <p>The dagger does the typing, and it shows every command it runs and Git's own reply. The commit ids on screen are the ones Git computes: the game hashes each commit the way Git does. On every change to the game, a script replays each room's solution, and a set of wrong turns, in a real repository and checks that <code>git</code> gives the same ids, the same files, the same conflicts and the same output.</p>
  <p>The palace guard who refuses commits on <code>main</code> is a real <code>pre-commit</code> hook. This is all of him:</p>
  <figure class="pv-card"><figcaption>.git/hooks/pre-commit</figcaption><pre><code>${esc(data.guard_hook.join("\n"))}</code></pre></figure>
</section>

<section class="pv-section" id="cast">
  <h2>The palace</h2>
  <ul class="pv-cast">${cast}</ul>
  <img class="pv-shot" src="${img}vizier.png" alt="The Vizier on a balcony over armed spikes and a barred door, his own commit on the sand trail in violet" width="960" height="540" loading="lazy">
</section>

<section class="pv-section" id="next">
  <h2>Act II: the Vizier rewrites history</h2>
  <p class="pv-intro">Designed, not built yet. The dagger still has tricks to learn:</p>
  <ul class="pv-next">${next}</ul>
</section>

<section class="pv-section" id="controls">
  <h2>How to play</h2>
  <ul class="pv-keys">
    <li><b>Keyboard</b> <span>Arrows or A/D to run, Space to jump, Q to draw the dagger. Arrows and Enter (or the mouse) pick a command.</span></li>
    <li><b>Phone</b> <span>Hold it sideways. Arrows on the left, JUMP and GIT on the right; the dagger's commands are buttons.</span></li>
    <li><b>Gamepad</b> <span>D-pad or stick to run, A to jump, Y to draw the dagger.</span></li>
  </ul>
  <p class="pv-fine">Prince of Versions is an homage to a certain palace-run platformer and its time-rewinding sequel. The names, rooms, art and music are its own, and it isn't affiliated with or endorsed by anyone who made them.</p>
</section>
`;
  return pvPage(body, prefix);
}

function pvPage(body: string, prefix: string): string {
  const title = "Prince of Versions · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(PV_DESC)}">
${headTags(title, PV_DESC, "prince/", "prince.png", PV_ALT)}
<link rel="icon" href="${prefix}static/img/prince/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Pixelify+Sans:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/prince.css">
</head>
<body class="pv">
<a class="skip" href="#main">Skip to content</a>
<header class="pv-bar">
  <a class="pv-brand" href="./">Prince of Versions</a>
  <nav aria-label="Prince of Versions"><a href="#how">How it plays</a><a href="#rooms">The rooms</a><a href="#real">Real Git</a><a href="${prefix}">All games</a></nav>
  <a class="pv-btn pv-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="pv-foot">
  <p>Prince of Versions. One prince, one dagger, and every commit you'll wish you'd made.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/prince">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-prince">Dunder Club</a> · <a href="${prefix}feedback/?game=prince">Feedback</a></p>
</footer>
${PRINCE_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>
` : ""}<script src="${prefix}static/fun/prince.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// Just One More JOIN's page at /lieutenant/, the SQL game: Los Angeles after
// dark, in the title's cream and ember. The cases, their lesson cards and
// the cast all come from `lieutenant/data/cases.json`, the data the game
// plays and `lieutenant/tests/verify_sql.ts` holds to the real SQLite. The
// screenshots and the social card are made by `lieutenant/tools/site_art.py`.
const JJ_ALT = "Just One More JOIN: the name in fat cream and orange letters over a Los Angeles street at night, a rumpled detective in a raincoat and his basset hound under a street lamp.";
const JJ_DESC = "Just One More JOIN, a Dunder Quest game that teaches SQL: a rumpled homicide lieutenant knows who did it, "
  + "and you write the query that proves it. Play it free in your browser.";
// Act II, from lieutenant/README.md: designed, not built yet.
const JJ_NEXT: [string, string][] = [["subqueries", "a question inside a question: everyone who paid more than the average"],
  ["WITH", "give a query a name, then ask it something"],
  ["window functions", "the row before this one: who used the key card just ahead of the victim"],
  ["UPDATE and DELETE", "what happens to a ledger when somebody forgets the WHERE"],
  ["transactions", "the transfer that was started and never committed"]];

/** The same tags for Just One More JOIN, the SQL game in lieutenant/, which
 * Godot exports to lieutenant/play/index.html. */
function tagLieutenantPage(index: string): void {
  const desc = "Play Just One More JOIN, the Dunder Quest game that teaches SQL, right in your browser.";
  tagGamePage(index, "Play Just One More JOIN · Dunder Quest", desc, "lieutenant/play/", "lieutenant.png", JJ_ALT, "lieutenant");
}

/** A lesson card's SQL: keywords and strings picked out. */
function jjSql(sql: string): string {
  return esc(sql)
    .replace(/&#39;[^&]*&#39;|&#x27;[^&]*&#x27;|'[^']*'/g, (m) => `<span class="s">${m}</span>`)
    .replace(/\b(SELECT|FROM|LEFT JOIN|JOIN|ON|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|AND|OR|IS NULL|LIKE|DESC)\b/g, '<span class="k">$1</span>');
}

function buildLieutenant(prefix: string): string {
  const data = JSON.parse(read(join(LIEUTENANT, "data", "cases.json")));
  const img = `${prefix}static/img/lieutenant/`;
  const steps = [
    ["cold.png", "Watch them do it", "A letterboxed street at night: Sterling Voss under a lamp, and the caption that he strolls into the gala at 9:50 and hands over his overcoat",
      "Every case opens on the crime. You see who did it and how they covered it, before the Lieutenant has even "
      + "arrived. So the question is never who. It's what record gives them away."],
    ["notebook.png", "Write the query", "The Lieutenant's notebook: a question for Records, the tables found so far, chips for each clause, and the SQL they spell underneath",
      "Walk him round the room. Every record he finds goes into the notebook as a table. Then build the question a "
      + "clause at a time: what to SELECT, FROM which table, JOINed to what, WHERE."],
    ["null.png", "Read what comes back", "A green-bar printout of ten guests and their dishes; beside Augusta Harrow, the dish is NULL",
      "Doris in Records reads back exactly what the database returns: the rows, or its own error. A case moves on "
      + "when your query returns what the question asked for, however you got there."],
  ];
  const stepHtml = steps.map(([shot, h, alt, p]) =>
    `<li><img src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy"><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const cases = data.cases.map((c: Json) => {
    const ids: string[] = [];
    for (const beat of c.beats) if (beat.card && !ids.includes(beat.card)) ids.push(beat.card);
    const cards = ids.map((id) => {
      const card = data.cards[id];
      return `<figure class="jj-card"><figcaption>${esc(card.title)}</figcaption><pre><code>${jjSql(card.sql)}</code></pre><p>${esc(card.text)}</p></figure>`;
    }).join("");
    const who = data.cast[c.killer];
    return `
    <li class="jj-case">
      <p class="jj-num">Case ${c.id} · ${esc(c.place)}</p>
      <h3>${esc(c.title)}</h3>
      <p class="jj-sql"><code>${esc(c.lesson)}</code></p>
      <p class="jj-who">Tonight's suspect: <b>${esc(who.full)}</b>, ${esc(who.role)}. ${c.beats.length} questions for Records.</p>
      <div class="jj-cards">${cards}</div>
    </li>`;
  }).join("");
  const regulars = ["lt", "null", "doris"];
  const cast = Object.entries(data.cast).map(([id, p]: [string, Json]) =>
    `<li><b>${esc(p.full)}</b> <span>${esc(p.role)}${regulars.includes(id) ? "" : " (a suspect)"}</span></li>`).join("");
  // No trailer yet: the section appears once JOIN_TRAILER_ID is set.
  const trailer = !JOIN_TRAILER_ID ? "" : `
<section class="jj-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(JOIN_TRAILER_ID, `${img}trailer.png`, JJ_THUMB_ALT, "Just One More JOIN")}
  <p class="jj-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const next = JJ_NEXT.map(([what, about]) => `<li><code>${esc(what)}</code> <span>${esc(about)}</span></li>`).join("");
  const body = `
<section class="jj-hero">
  <div class="jj-hero-copy">
    <p class="jj-kicker">a dunder_quest game · learn SQL</p>
    <h1><span>Just One More</span> JOIN</h1>
    <p class="jj-lede">He knows who did it inside five minutes. Knowing isn't proof. Proof is one question, asked exactly right, and the department's new machine only takes questions in <code>SQL</code>.</p>
    <p class="jj-actions"><a class="jj-btn" href="play/">Play in your browser</a><a class="jj-more" href="#cases">The five cases →</a>${quizLink("lieutenant", prefix, "jj-more")}</p>
    ${resumePanel("lieutenant", "jj-btn jj-btn-small")}
    <p class="jj-fine">Free. Works on a phone held sideways, or with a keyboard or gamepad. No typing: you build each query from chips.</p>
  </div>
  <img class="jj-shot" src="${img}title.png" alt="${esc(JJ_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("lieutenant", prefix, "jj-section", "Lieutenant Colonna and Doris teach")}
<section class="jj-section" id="how">
  <h2>How it plays</h2>
  <ol class="jj-steps">${stepHtml}</ol>
</section>

<section class="jj-section" id="story">
  <h2>Never seen SQL? It starts there</h2>
  <p>A first game opens on a short prologue that tells the story and says what a database is: a table is a file of records, a row is one record, a column is one fact about it, and a query is a question you ask it. Then it types one, and the rows it matches light up.</p>
  <div class="jj-pair">
    <img class="jj-shot" src="${img}query.png" alt="The prologue: a query typed on a notebook page, SELECT name, arrived FROM guests WHERE arrived > '21:00', beside the guest book as a table with the three matching rows lit" width="960" height="540" loading="lazy">
    <img class="jj-shot" src="${img}door.png" alt="The Lieutenant by the hotel's service elevator, a finger raised, telling Mrs. Harrow he has one more join" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="jj-section" id="cases">
  <h2>The cases</h2>
  <p class="jj-intro">Five cases, from your first <code>SELECT</code> to finding the one row that isn't there. Each new clause arrives on a card from the Lieutenant's notebook, with a query and what it returns. These are the cards.</p>
  <ol class="jj-cases">${cases}
  </ol>
</section>

<section class="jj-section jj-real" id="real">
  <h2>It's real SQL</h2>
  <p>The chips only spell text. What runs is the SQL you can read on the page, through a SQL engine written for the game, and it answers the way SQLite does: the same rows, the same column names, and the same errors, word for word. On every change to the game, a script takes every query that every page of the notebook can spell, about fifteen thousand of them, runs each one through the real SQLite, and fails if the game disagrees on a single row or message.</p>
  <p>There is one place the game is stricter than SQLite, on purpose. Ask for a column beside a <code>COUNT(*)</code> without grouping by it, and SQLite will answer with a value from whichever row it likes. PostgreSQL and most other databases refuse, and so does Doris, in PostgreSQL's words. The same script checks that SQLite really would have let it through.</p>
  <figure><img class="jj-shot" src="${img}error.png" alt="A printout: WHERE COUNT(*) > 2 refused with SQLite's error, misuse of aggregate: COUNT(), and the Lieutenant's note that a test on a count goes in HAVING" width="960" height="540" loading="lazy"></figure>
  <p class="jj-fine">SQL was first described in 1974, as SEQUEL, by two researchers at IBM. The game is set that year. The department got its copy early.</p>
</section>

<section class="jj-section" id="cast">
  <h2>Homicide, and the people it calls on</h2>
  <ul class="jj-cast">${cast}</ul>
  <img class="jj-shot" src="${img}freeze.png" alt="The end of a case, frozen: the Lieutenant thinking, Mrs. Harrow caught" width="960" height="540" loading="lazy">
</section>

<section class="jj-section" id="next">
  <h2>Act II: the paper trail</h2>
  <p class="jj-intro">Designed, not built yet. More cases, and more of the language:</p>
  <ul class="jj-next">${next}</ul>
</section>

<section class="jj-section" id="controls">
  <h2>How to play</h2>
  <ul class="jj-keys">
    <li><b>Keyboard</b> <span>Arrows or A/D to walk, E to talk or to look at a record. In the notebook, arrows move between chips, Space picks one, Enter calls Records.</span></li>
    <li><b>Phone</b> <span>Hold it sideways. Arrows on the left, TALK on the right; in the notebook, tap the chips.</span></li>
    <li><b>Gamepad</b> <span>D-pad or stick to walk, X to talk, A to pick a chip, Y to call Records.</span></li>
  </ul>
  <p class="jj-fine">Just One More JOIN is an homage to a certain rumpled television detective and the mysteries that showed you the murder first. The names, cases, art and music are its own, and it isn't affiliated with or endorsed by anyone who made them.</p>
</section>
`;
  return jjPage(body, prefix);
}

function jjPage(body: string, prefix: string): string {
  const title = "Just One More JOIN · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(JJ_DESC)}">
${headTags(title, JJ_DESC, "lieutenant/", "lieutenant.png", JJ_ALT)}
<link rel="icon" href="${prefix}static/img/lieutenant/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Caprasimo&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/lieutenant.css">
</head>
<body class="jj">
<a class="skip" href="#main">Skip to content</a>
<header class="jj-bar">
  <a class="jj-brand" href="./">Just One More JOIN</a>
  <nav aria-label="Just One More JOIN"><a href="#how">How it plays</a><a href="#cases">The cases</a><a href="#real">Real SQL</a><a href="${prefix}">All games</a></nav>
  <a class="jj-btn jj-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="jj-foot">
  <p>Just One More JOIN. One lieutenant, one basset hound, and a records desk that takes you at your exact word.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/lieutenant">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-lieutenant">Dunder Club</a> · <a href="${prefix}feedback/?game=lieutenant">Feedback</a></p>
</footer>
${JOIN_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/lieutenant.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// The Good, the Bad and the Greedy's page at /greedy/, the regex game:
// Backslash Ridge at sundown, in star gold, weathered wood, wanted-poster
// parchment and a deep purple dusk, with the game's own western face (Rye)
// for headings. The jobs, the lesson cards, the example poster and the cast
// all come from `greedy/data/jobs.json`, the data the game plays and
// `greedy/tests/verify_regex.ts` holds to JavaScript's RegExp. Every match
// this page shows is worked out here, by JavaScript's RegExp, at build time.
const GR_NAME = "The Good, the Bad and the Greedy";
const GR_ALT = "The Good, the Bad and the Greedy: a dusty frontier main street at sundown, under a tall red butte that leans like a backslash.";
const GR_DESC = "The Good, the Bad and the Greedy, a Dunder Quest game that teaches regular expressions: in a town where "
  + "everybody is named Hobson, the law is the wanted poster, and a poster catches exactly what's written on it. Play it free in your browser.";
// Each job's screenshot, by job id.
const GR_SHOTS: Record<number, [string, string]> = {
  1: ["street.png", "The first job's desk: the Kid's brief, a line-up of seven Hobsons marked catch or free, and the poster H.nk lighting up Hank, Honk, Hunk and Hink"],
  2: ["toll.png", "The second job: the Sheriff and the Kid at a toll gate standing on its own in open desert"],
  3: ["beans.png", "The third job's title card, Beans, over the gang's campfire at night"],
  4: ["saloon.png", "Inside the saloon, where Dot Starr is waiting, the fourth job"],
  5: ["showdown.png", "The last poster of the fifth job: ^D.*Starr$ catching Dot Starr under every name she owns"],
};
// The cast, in the order the page shows them, with their portraits.
const GR_CAST: [string, string, string][] = [
  ["sheriff", "Sheriff Reg Exley", "You. New in town, calm, tan hat, gold star. Never fires a shot: writes a poster instead."],
  ["kid", "The Lazy Kid", "Your deputy. Used to be the fastest match in the West. These days he matches as little as he can get away with, and stops the first chance he gets."],
  ["dot", "Dot Starr", "The villain. “Dot, as in any one thing at all. Star, as in as many as I please.” She takes everything on the line."],
  ["mayor", "Mayor Hobson", "Runs the town. Keeps the stationery simple."],
  ["gibber", "Gibber Hobson", "An old prospector nobody has understood in thirty years, because he speaks fluent regex. By the end of the week, you will."],
  ["backtrack", "Big Backtrack", "Dot's enormous henchman. Tries every way, then goes back and tries every other way."],
];

/** The same tags for The Good, the Bad and the Greedy, the regex game in
 * greedy/, which Godot exports to greedy/play/index.html. */
function tagGreedyPage(index: string): void {
  const desc = "Play The Good, the Bad and the Greedy, the Dunder Quest game that teaches regular expressions, right in your browser.";
  tagGamePage(index, `Play ${GR_NAME} · Dunder Quest`, desc, "greedy/play/", "greedy.png", GR_ALT, "greedy");
}

/** A pattern with its parts picked out: escapes, counters, anchors, and the brackets that group. */
function grPattern(pattern: string): string {
  const parts = pattern.match(/\\.|\{\d+(?:,\d*)?\}|\[[^\]]*\]|[+*?]|[\^$]|[()|]|./g) ?? [];
  return parts.map((t) => {
    const e = esc(t);
    if (/^\\[dwsb1]$/.test(t)) return `<span class="e">${e}</span>`;
    if (/^\\/.test(t)) return `<span class="x">${e}</span>`;
    if (/^[+*?]$|^\{/.test(t)) return `<span class="q">${e}</span>`;
    if (/^[\^$]$/.test(t)) return `<span class="a">${e}</span>`;
    if (/^[()|]$|^\[/.test(t)) return `<span class="g">${e}</span>`;
    return e;
  }).join("");
}

/** A line with what the pattern catches marked: the whole match, or one group's part of it.
 * Returns the line's HTML and whether anything matched. */
function grMark(pattern: string, line: string, group = 0): [string, boolean] {
  const re = new RegExp(pattern, "gd");
  let out = "";
  let at = 0;
  let hit = false;
  for (const m of line.matchAll(re)) {
    const span = m.indices?.[group];
    if (!span) continue;
    hit = true;
    const [from, to] = span;
    if (to === from) continue;
    out += esc(line.slice(at, from)) + `<mark>${esc(line.slice(from, to))}</mark>`;
    at = to;
  }
  return [out + esc(line.slice(at)), hit];
}

function buildGreedy(prefix: string): string {
  const data = JSON.parse(read(join(GREEDY, "data", "jobs.json")));
  const img = `${prefix}static/img/greedy/`;
  const posters: Json[] = data.jobs.flatMap((j: Json) => j.posters);
  // The example poster: the stage robber who signs the hotel book a new way every night.
  const ex: Json = posters.find((p) => p.id === "1b") ?? posters[0];
  const exPattern = ex.solution.join("");
  const lineup = ex.lines.map((l: Json) => {
    const [html, hit] = grMark(exPattern, l.text);
    const right = hit === l.want;
    return `<li class="${hit ? "gr-hit" : ""}"><span class="gr-line">${html}</span><span class="gr-tag ${l.want ? "gr-catch" : "gr-free"}">${l.want ? "CATCH" : "FREE"}</span><span class="gr-ok" aria-label="${right ? "right" : "wrong"}">${right ? "✓" : "✗"}</span></li>`;
  }).join("");
  const chips = ex.chips.map((c: string) =>
    `<span class="gr-chip${ex.solution.includes(c) ? " gr-chip-on" : ""}">${grPattern(c)}</span>`).join("");
  const exTitle = data.jobs[0].title;

  const steps = [
    ["Read the lineup", "Every line on the board is somebody in town, tagged CATCH or FREE. Nearly all of them are named Hobson."],
    ["Build the poster", "Pick chips to write the poster's pattern. No typing: letters, a dot, a set, a backslash, one chip at a time."],
    ["Watch it light up", "Every line lights up live with what your pattern matches, as you build it. A real regex engine is doing the reading."],
    ["Draw!", "Put the poster up. Catch every CATCH and not one FREE, and the job moves on. Fewer draws is better, and a poster written in par, the fewest chips it can be done in, earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="gr-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const jobs = data.jobs.map((j: Json) => {
    const ids: string[] = [];
    for (const p of j.posters) {
      if (p.card && !ids.includes(p.card)) ids.push(p.card);
      for (const beat of p.then ?? []) if (beat.card && !ids.includes(beat.card)) ids.push(beat.card);
    }
    const cards = ids.map((id) => {
      const card = data.cards[id];
      const toks = (card.chips ?? []).map(([t, what]: [string, string]) =>
        `<li><code>${grPattern(t)}</code> <span>${esc(what)}</span></li>`).join("");
      let demo = "";
      if (card.demo) {
        const rows = card.demo.lines.map((l: string) => {
          const [html, hit] = grMark(card.demo.pattern, l, card.demo.group ?? 0);
          return `<li class="${hit ? "gr-hit" : ""}">${html}</li>`;
        }).join("");
        demo = `<div class="gr-demo"><p><code>${grPattern(card.demo.pattern)}</code>${card.demo.group ? " <span>group 1 marked</span>" : ""}</p><ul>${rows}</ul></div>`;
      } else if (card.count) {
        demo = `<div class="gr-demo"><p><code>${grPattern(card.chips[0][0])}</code> <span>against</span></p><ul><li>${esc(card.count)}</li></ul></div>`;
      }
      return `<figure class="gr-card"><figcaption>${esc(card.title)}</figcaption><ul class="gr-toks">${toks}</ul>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = GR_SHOTS[j.id] ?? ["title.png", GR_ALT];
    return `
    <li class="gr-job">
      <img class="gr-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="gr-job-copy">
        <p class="gr-num">Job ${j.id} · ${j.posters.length} posters</p>
        <h3>${esc(j.title)}</h3>
        <p class="gr-lesson">${esc(j.lesson)}</p>
        <div class="gr-cards">${cards}</div>
      </div>
    </li>`;
  }).join("");

  const cast = GR_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");
  const testedCount = posters.length;

  // No trailer yet: the section appears once GREEDY_TRAILER_ID is set.
  const trailer = !GREEDY_TRAILER_ID ? "" : `
<section class="gr-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(GREEDY_TRAILER_ID, `${img}trailer.png`, GR_THUMB_ALT, "The Good, the Bad and the Greedy")}
  <p class="gr-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="gr-hero">
  <div class="gr-hero-copy">
    <p class="gr-kicker">a dunder_quest game · learn regex</p>
    <h1><span>The Good, the Bad and the</span> Greedy</h1>
    <p class="gr-lede">In Backslash Ridge everybody is named Hobson, which makes wanted posters hell. Nobody shoots anybody here. The law is the wanted poster, and a poster catches exactly what's written on it. Not who you meant. What you wrote.</p>
    <p class="gr-actions"><a class="gr-btn" href="play/">Play in your browser</a><a class="gr-more" href="#jobs">The five jobs →</a>${quizLink("greedy", prefix, "gr-more")}</p>
    ${resumePanel("greedy", "gr-btn gr-btn-small")}
    <p class="gr-fine">Free. No typing: you build every poster from chips, and a real regex engine reads it.</p>
  </div>
  <img class="gr-shot" src="${img}title.png" alt="${esc(GR_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("greedy", prefix, "gr-section", "Sheriff Exley and the Lazy Kid teach")}
<section class="gr-section" id="how">
  <h2>How it plays</h2>
  <p>You're the new sheriff, Reg Exley. Each job is a handful of wanted posters, and each poster is a pattern: a <b>regular expression</b>, the little language programmers use to find, check and pull apart text.</p>
  <figure class="gr-poster">
    <div class="gr-poster-head"><p class="gr-wanted">Wanted</p><p class="gr-brief">${esc(ex.brief.text)}</p></div>
    <p class="gr-pattern" aria-label="The poster's pattern"><code>${grPattern(exPattern)}</code></p>
    <p class="gr-chips" aria-label="The chips to build it from">${chips}</p>
    <ol class="gr-lineup">${lineup}</ol>
    <figcaption>A poster from job 1, ${esc(exTitle)}. The chips that make it are lit; the marked letters are what <code>${esc(exPattern)}</code> matches on each line.</figcaption>
  </figure>
  <ol class="gr-steps">${stepHtml}</ol>
</section>

<section class="gr-section" id="story">
  <h2>Never seen a regex? It starts there</h2>
  <p>A first game opens on a narrated prologue that sets up the town and says what a pattern is: a description of text, which a regex engine checks against every line and marks wherever it fits. Every line of dialogue in the jobs is voiced, and the music is twangy guitar, whistling and harmonica.</p>
  <div class="gr-pair">
    <img class="gr-shot" src="${img}intro.png" alt="The prologue: the Lazy Kid writes Slim on a poster, and it lights up every Slim in the line-up, Slimy Pete the preacher included" width="960" height="540" loading="lazy">
    <img class="gr-shot" src="${img}card.png" alt="A lesson card from the game: a new piece of regex, what it means, and a pattern lighting up what it matches" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="gr-section" id="jobs">
  <h2>The jobs</h2>
  <p class="gr-intro">Five jobs, from a plain word to a pattern that catches the same word twice. Each new piece of regex arrives on a lesson card, with what it means and a pattern lighting up a few lines. These are the cards, and the marks on them are what JavaScript's RegExp matches.</p>
  <ol class="gr-jobs">${jobs}
  </ol>
</section>

<section class="gr-section gr-real" id="real">
  <h2>It's real regex</h2>
  <p>The chips only write text. What reads your poster is a real regex engine: Godot's <code>RegEx</code>, which is PCRE2, the library behind regular expressions in PHP, R and plenty more. And so that nothing you learn is true of one engine only, on every change to the game a script runs every pattern of up to three chips that any poster's chips can make, hundreds of longer ones, the solutions to all ${testedCount} posters and every lesson card's example through JavaScript's <code>RegExp</code> as well, and fails if the two engines disagree on a single match, a single group, or on which patterns aren't patterns at all.</p>
  <p>The last job ends on a warning, from Big Backtrack: a pattern with one quantifier inside another, like <code>${grPattern("(a+)+$")}</code>, can try a huge number of ways to fit a line before it gives up, about twice as many for every letter you add. It's called catastrophic backtracking, and it has taken real websites down.</p>
</section>

<section class="gr-section" id="cast">
  <h2>Folks in Backslash Ridge</h2>
  <ul class="gr-cast">${cast}</ul>
</section>

<section class="gr-section" id="small">
  <p class="gr-fine">The Good, the Bad and the Greedy is a comic spaghetti-western spoof, with a wink or two at a certain western comedy. The names, town, art and music are its own, and it isn't affiliated with or endorsed by anyone who made the films it winks at.</p>
</section>
`;
  return grPage(body, prefix);
}

function grPage(body: string, prefix: string): string {
  const title = `${GR_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(GR_DESC)}">
${headTags(title, GR_DESC, "greedy/", "greedy.png", GR_ALT)}
<link rel="icon" href="${prefix}static/img/greedy/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/greedy.css">
</head>
<body class="gr">
<a class="skip" href="#main">Skip to content</a>
<header class="gr-bar">
  <a class="gr-brand" href="./">The Good, the Bad and the Greedy</a>
  <nav aria-label="${GR_NAME}"><a href="#how">How it plays</a><a href="#jobs">The jobs</a><a href="#real">Real regex</a><a href="${prefix}">All games</a></nav>
  <a class="gr-btn gr-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="gr-foot">
  <p>The Good, the Bad and the Greedy. One sheriff, one lazy deputy, and a town full of Hobsons who all fit the description.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/greedy">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-greedy">Dunder Club</a> · <a href="${prefix}feedback/?game=greedy">Feedback</a></p>
</footer>
${GREEDY_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/greedy.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// Yes, Shell!'s page at /shell/, the shell game: the Standard Inn's kitchen
// at night, in stainless steel, ticket paper, heat-lamp amber and a
// terminal's black, with the game's own tall capitals (Bebas Neue) for
// headings. The shifts, the lesson cards, the example ticket and what every
// line prints all come from `shell/data/shifts.json`, the data the game
// plays and `shell/tests/verify_shell.ts` holds to the real bash: nothing on
// this page is run here, so every line of output on it is one bash printed.
const YS_NAME = "Yes, Shell!";
const YS_ALT = "Yes, Shell!: a small brick sandwich shop at night under the elevated train tracks, its window lit amber, with the city across the water.";
const YS_DESC = "Yes, Shell!, a Dunder Quest game that teaches the Unix command line: in the kitchen of the Standard Inn every "
  + "station is a command, the pass is a pipe, and the kitchen does exactly what you say. Play it free in your browser.";
// Each shift's screenshot, by shift id.
const YS_SHOTS: Record<number, [string, string]> = {
  1: ["family.png", "The first shift's pass: orders.txt on the rail, the line head -n 3 orders.txt on a terminal, and the first three orders printed between them"],
  2: ["rail.png", "The second shift: a line that printed every order when the ticket only wanted the ones that aren't melts, and Shell saying which line was too much"],
  3: ["pass.png", "The third shift: grep melt orders.txt, piped into grep -v turkey, piped into wc -l, printing 2"],
  4: ["mise.png", "The fourth shift: sort sold.txt piped into uniq -c, every line of the ticket ticked, and the order-up banner"],
  5: ["critic.png", "The last ticket: five commands joined by pipes, cut, sort, uniq -c, sort -rn and head -n 1, printing 5 fries"],
};
// The cast, in the order the page shows them, with their portraits.
const YS_CAST: [string, string, string][] = [
  ["chef", "Ash Bourne", "You. Home from the finest kitchen in the country with a roll of green tape, a marker and a system. Says very little, and most of it is “Yes, Shell.”"],
  ["shell", "Shell", "Michelle Tee, who runs the pass, and has been typing the orders up behind Uncle Awk's back. She teaches every command. She never guesses, and neither does the kitchen."],
  ["awk", "Uncle Awk", "Front of house for thirty years. Ran the window with a pencil and his voice, and would like it noted that it worked."],
  ["dev", "Dev Null", "The dish pit. Whatever you hand him, you never see again. Keeps everything in order, and nobody notices until he doesn't."],
  ["root", "Regina Root", "The critic from the Lakeside Ledger, with a table for one on Friday. What Root asks for, Root gets."],
];

/** The same tags for Yes, Shell!, the shell game in shell/, which Godot
 * exports to shell/play/index.html. */
function tagShellPage(index: string): void {
  const desc = "Play Yes, Shell!, the Dunder Quest game that teaches the Unix command line, right in your browser.";
  tagGamePage(index, `Play ${YS_NAME} · Dunder Quest`, desc, "shell/play/", "shell.png", YS_ALT, "shell");
}

/** A line of shell with each word marked for what it is: a command, an option, a file, a pipe. */
function ysLine(line: string): string {
  const commands = ["ls", "cat", "head", "tail", "wc", "grep", "sort", "uniq", "cut", "tr"];
  return line.split(" ").map((w) => {
    const e = esc(w);
    if (w === "|" || w === ">" || w === "<") return `<span class="p">${e}</span>`;
    if (commands.includes(w)) return `<span class="c">${e}</span>`;
    if (/^-./.test(w)) return `<span class="o">${e}</span>`;
    if (w.includes(".")) return `<span class="f">${e}</span>`;
    return e;
  }).join(" ");
}

function buildShell(prefix: string): string {
  const data = JSON.parse(read(join(SHELL, "data", "shifts.json")));
  const img = `${prefix}static/img/shell/`;
  const tickets: Json[] = data.shifts.flatMap((s: Json) => s.tickets);
  // The example ticket: two beef, on the fly.
  const ex: Json = tickets.find((t) => t.id === "3b") ?? tickets[0];
  const exLine = ex.solution.join(" ");
  const exFile: string = ex.files[0];
  const exShift = data.shifts.find((s: Json) => s.tickets.includes(ex));
  const pre = (lines: string[]) => lines.map((l) => esc(l)).join("\n");
  const chips = ex.chips.map((c: string) =>
    `<span class="ys-chip${ex.solution.includes(c) ? " ys-chip-on" : ""}">${ysLine(c)}</span>`).join("");

  const steps = [
    ["Read the ticket", "Every ticket says exactly what has to reach the pass: these lines, in this order. The kitchen's files are on the rail beside it."],
    ["Build the line", "Put chips on the command line: a command, an option, a file, a pipe. No typing, and nothing runs but the text on the line."],
    ["Watch the pass", "The line runs as you build it. The pass shows what it prints, or the shell's own error, word for word, when it won't run."],
    ["Fire!", "Send it. If the pass matches the ticket, order up. Fewer fires is better, and a line with the fewest chips it can be done in earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="ys-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const shifts = data.shifts.map((j: Json) => {
    const ids: string[] = [];
    for (const t of j.tickets) if (t.card && !ids.includes(t.card)) ids.push(t.card);
    const cards = ids.map((id) => {
      const card = data.cards[id];
      const toks = (card.chips ?? []).map(([t, what]: [string, string]) =>
        `<li><code>${ysLine(t)}</code> <span>${esc(what)}</span></li>`).join("");
      const note = card.demo.into ? `<span class="ys-note">(nothing printed: it's in ${esc(card.demo.into)})</span>\n` : "";
      const demo = `<div class="ys-demo"><pre><span class="d">$</span> <code>${ysLine(card.demo.line)}</code>\n${note}${pre(card.demo.out)}</pre></div>`;
      return `<figure class="ys-card"><figcaption>${esc(card.title)}</figcaption><ul class="ys-toks">${toks}</ul>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = YS_SHOTS[j.id] ?? ["title.png", YS_ALT];
    return `
    <li class="ys-shift">
      <img class="ys-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="ys-shift-copy">
        <p class="ys-num">Shift ${j.id} · ${j.tickets.length} tickets</p>
        <h3>${esc(j.title)}</h3>
        <p class="ys-lesson">${esc(j.lesson)}</p>
        <div class="ys-cards">${cards}</div>
      </div>
    </li>`;
  }).join("");

  const cast = YS_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");
  const last: Json = tickets[tickets.length - 1];

  // No trailer yet: the section appears once SHELL_TRAILER_ID is set.
  const trailer = !SHELL_TRAILER_ID ? "" : `
<section class="ys-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(SHELL_TRAILER_ID, `${img}trailer.png`, YS_THUMB_ALT, YS_NAME)}
  <p class="ys-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="ys-hero">
  <div class="ys-hero-copy">
    <p class="ys-kicker">a dunder_quest game · learn the command line</p>
    <h1><span>The Standard Inn presents</span> Yes, Shell!</h1>
    <p class="ys-lede">The Standard Inn ran on shouting for forty years. Then the chef came home with a roll of green tape and a system: every station does one thing, does it well, and passes it down the line. That is also, word for word, how the Unix shell works.</p>
    <p class="ys-actions"><a class="ys-btn" href="play/">Play in your browser</a><a class="ys-more" href="#shifts">The five shifts →</a>${quizLink("shell", prefix, "ys-more")}</p>
    ${resumePanel("shell", "ys-btn ys-btn-small")}
    <p class="ys-fine">Free. No typing: you build every line from chips, and it runs exactly as written.</p>
  </div>
  <img class="ys-shot" src="${img}title.png" alt="${esc(YS_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("shell", prefix, "ys-section", "Chef Bourne and Shell teach")}
<section class="ys-section" id="how">
  <h2>How it plays</h2>
  <p>You're the new chef, Ash Bourne. Each shift is a handful of tickets, and each ticket is answered with one line of <b>shell</b>: the commands people type into a terminal to list, search, sort, count and slice text. Every station in the kitchen is a command. The pass, where one cook's plate becomes the next cook's job, is the pipe.</p>
  <div class="ys-ticket">
    <div class="ys-rail"><h3>${esc(exFile)}</h3><pre>${pre(data.files[exFile])}</pre></div>
    <div class="ys-pass"><h3>The pass</h3><pre>${pre(ex.want)}</pre></div>
    <div class="ys-want"><h3>The ticket</h3><pre>${pre(ex.want)}</pre></div>
    <div class="ys-prompt"><code><span class="d">$</span> ${ysLine(exLine)}</code></div>
    <p class="ys-chips" aria-label="The chips to build it from">${chips}</p>
  </div>
  <p class="ys-caption">A ticket from shift ${exShift.id}, ${esc(exShift.title)}: “${esc(ex.brief.text)}” The file is on the left, what the line prints is in the middle, and it matches the ticket.</p>
  <ol class="ys-steps">${stepHtml}</ol>
</section>

<section class="ys-section" id="story">
  <h2>Never opened a terminal? It starts there</h2>
  <p>A first game opens on a prologue that sets up the kitchen and says what the shell is: a place to type commands, each a small program that does one job, with a way to hand one's output to the next. Every new command arrives on a card, with what it means and a line run in a terminal, and every line of dialogue is voiced.</p>
  <div class="ys-pair">
    <img class="ys-shot" src="${img}intro.png" alt="The prologue: Shell at the pass, a file called orders.txt, and under it a terminal where grep beef orders.txt piped into wc -l prints 2" width="960" height="540" loading="lazy">
    <img class="ys-shot" src="${img}card.png" alt="A lesson card from the game: the pipe, what it means, and cat specials.txt piped into wc -l printing 3" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="ys-section" id="shifts">
  <h2>The shifts</h2>
  <p class="ys-intro">Five shifts, from one word that lists the files to five commands in a row. These are the cards the game teaches from, and what's printed under each line is what bash prints.</p>
  <ol class="ys-shifts">${shifts}
  </ol>
</section>

<section class="ys-section ys-real" id="real">
  <h2>It's the real shell</h2>
  <p>The chips only write text. What runs it in the game is a small shell written for it, and on every change to the game a script runs every line of up to three chips that any ticket's chips can spell, a couple of thousand longer ones, the solutions to all ${tickets.length} tickets, every card's example and a set of harder cases, more than seven thousand lines in all, through the real <code>bash</code> and the GNU tools as well. It fails if the two disagree on a single character of output, on a file written, or on the words of an error: when the game shows you <code>grep: beef: No such file or directory</code>, that is what your own terminal would say.</p>
  <p>The last ticket is the line people who work in terminals reach for every week, to find the most common thing in a file: <code>${ysLine(last.solution.join(" "))}</code>. By then you can read every word of it.</p>
</section>

<section class="ys-section" id="cast">
  <h2>The Standard Inn</h2>
  <ul class="ys-cast">${cast}</ul>
</section>

<section class="ys-section" id="small">
  <p class="ys-fine">Yes, Shell! is an affectionate spoof of the frantic restaurant-kitchen drama. The names, the restaurant, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the shows it winks at.</p>
</section>
`;
  return ysPage(body, prefix);
}

function ysPage(body: string, prefix: string): string {
  const title = `${YS_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(YS_DESC)}">
${headTags(title, YS_DESC, "shell/", "shell.png", YS_ALT)}
<link rel="icon" href="${prefix}static/img/shell/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/shell.css">
</head>
<body class="ys">
<a class="skip" href="#main">Skip to content</a>
<header class="ys-bar">
  <a class="ys-brand" href="./">Yes, Shell!</a>
  <nav aria-label="${YS_NAME}"><a href="#how">How it plays</a><a href="#shifts">The shifts</a><a href="#real">Real shell</a><a href="${prefix}">All games</a></nav>
  <a class="ys-btn ys-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="ys-foot">
  <p>Yes, Shell! One chef, one pass, and a kitchen that does exactly what you say.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${prefix}nothing/">A Game About Nothing, the HTTP game</a> · <a href="${prefix}who/">Docker Who, the Docker game</a> · <a href="${prefix}grid/">Grid Designs, the CSS game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/shell">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-shell">Dunder Club</a> · <a href="${prefix}feedback/?game=shell">Feedback</a></p>
</footer>
${SHELL_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/shell.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// A Game About Nothing's page at /nothing/, the HTTP game: a 1990s sitcom
// apartment in plum, teal and mustard, with the game's own rounded capitals
// (Righteous) for headings. The episodes, Stu's sets, the example scene and
// every response on the page come from `nothing/data/episodes.json`, the
// data the game plays, answered by `nothing/http/counter.ts`: the same
// counters `nothing/tests/verify_http.ts` serves from a real HTTP server and
// holds the game's own (http/http.gd) to.
const AN_NAME = "A Game About Nothing";
const AN_ALT = "A Game About Nothing: a corner coffee shop on a New York street at dusk, its window lit, beside brick apartment buildings with fire escapes.";
const AN_DESC = "A Game About Nothing, a Dunder Quest game that teaches HTTP and REST APIs: four friends, five counters in New York that "
  + "run on rules, and a request slip made from cards. GET, POST, PUT, PATCH, DELETE, headers, status codes and ETags. Free in your browser.";
// Each episode's screenshot, by episode id.
const AN_SHOTS: Record<number, [string, string]> = {
  1: ["order.png", "The first episode at Vic's Diner: a POST to /orders with a JSON body on the request slip, and the 201 Created coming back with its Location"],
  2: ["counter.png", "The second episode at the broth counter: an order with the right Content-Type and every field, and the counter's response"],
  3: ["duplicate.png", "The third episode at the Jade Lantern: a PUT, a PATCH or a DELETE to one table's own path"],
  4: ["mail.png", "The fourth episode at the post office: a request with If-Match and the version on the board, and the answer it gets"],
  5: ["tableread.png", "The table read: a PATCH with an Authorization token, Content-Type, If-Match and a JSON body, and the network's 200 OK"],
};
// The cast, in the order the page shows them, with their portraits.
const AN_CAST: [string, string, string][] = [
  ["stu", "Stu Lerner", "A stand-up comedian who notices things. He teaches every card, at the Rimshot, between jokes. Small things. Things nobody else bothers to notice."],
  ["lenny", "Lenny Kaplan", "Stu's oldest friend. Lies for a living, though nobody has ever paid him for one. Books every table twice, to be safe."],
  ["dana", "Dana Wexler", "Stu's ex, still his friend, mostly out of spite. Knows exactly what she wants, and exactly how to ask for it."],
  ["zelnick", "Zelnick", "From across the hall. Has never once knocked. Wants to know all his options, every time."],
  ["kasimir", "Kasimir", "Runs the broth counter on 55th Street. The line goes round the block. Get one rule wrong and he says one word."],
  ["vernon", "Vernon", "A mail carrier at the post office on 81st Street. Every parcel has a version, and he wants to know which one you saw."],
  ["pratt", "Mr. Pratt", "Runs the network. Keeps the pilots behind a login. Has never been seen to laugh. Not once. Not even at a wedding."],
];

/** The same tags for A Game About Nothing, the HTTP game in nothing/, which
 * Godot exports to nothing/play/index.html. */
function tagNothingPage(index: string): void {
  const desc = "Play A Game About Nothing, the Dunder Quest game that teaches HTTP and REST APIs, right in your browser.";
  tagGamePage(index, `Play ${AN_NAME} · Dunder Quest`, desc, "nothing/play/", "nothing.png", AN_ALT, "nothing");
}

/** A request and what a counter answers it, a line at a time each, as the game shows them. */
function anTake(counters: Record<string, Counter>, counter: string, data: Json, versions: Json, cards: string[]): { asked: string[]; answered: string[] } {
  const c = counters[counter];
  const req = asked(cards);
  const a = respond(c, { items: structuredClone(data), v: { ...(versions ?? {}) } }, req);
  const lines = [`${req.method} ${req.path} HTTP/1.1`, `Host: ${c.host}`, ...cards.filter((x) => x.includes(": ") && !x.startsWith("{"))];
  if (req.body) lines.push("", req.body);
  return { asked: lines, answered: wire(a, req.method) };
}

/** Lines of HTTP, the first (the request or status line) set apart. */
function anPre(lines: string[]): string {
  return lines.map((l, i) => (i === 0 ? `<b>${esc(l)}</b>` : esc(l))).join("\n");
}

/** A card on the table, coloured by what it is. */
function anCard(card: string, on: boolean): string {
  const kind = /^[A-Z]+$/.test(card) ? "m" : card.startsWith("/") ? "p" : card.startsWith("{") ? "b" : "h";
  return `<span class="an-chip an-chip-${kind}${on ? " an-chip-on" : ""}">${esc(card)}</span>`;
}

function buildNothing(prefix: string): string {
  const data = JSON.parse(read(join(NOTHING, "data", "episodes.json")));
  const counters: Record<string, Counter> = data.counters;
  const img = `${prefix}static/img/nothing/`;
  const scenes: Json[] = data.episodes.flatMap((e: Json) => e.scenes);
  // The example scene: a toast for table 4.
  const ex: Json = scenes.find((s) => s.id === "1c") ?? scenes[0];
  const exEp = data.episodes.find((e: Json) => e.scenes.includes(ex));
  const take = anTake(counters, ex.counter, ex.data, ex.versions, ex.solution);
  const cards = (ex.cards as string[]).map((c) => anCard(c, ex.solution.includes(c))).join("");

  const steps = [
    ["Read what the scene wants", "Every scene has somebody who wants something done at a counter, and the status it should come back with: 200 OK, 201 Created, 204 No Content."],
    ["Make the slip", "Put cards on the request slip: a method, a path, headers, a body. No typing, and nothing goes over but what's on the slip."],
    ["Send it", "The counter answers exactly as a real web server would: the status line, the headers that matter, the body. Or a 4xx, and the reason in the body."],
    ["And scene!", "Every take starts from the same counter, so a miss changes nothing. Fewer takes is better, and a slip with the fewest cards it can be done in earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="an-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const episodes = data.episodes.map((e: Json) => {
    const ids: string[] = [];
    for (const s of e.scenes) if (s.card && !ids.includes(s.card)) ids.push(s.card);
    const sets = ids.map((id) => {
      const card = data.cards[id];
      const t = anTake(counters, card.demo.counter, card.demo.data, card.demo.versions, card.demo.request);
      const demo = `<div class="an-demo"><pre>${anPre(t.asked)}</pre><pre class="an-logs">${anPre(t.answered)}</pre></div>`;
      return `<figure class="an-card"><figcaption>${esc(card.title)}</figcaption>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = AN_SHOTS[e.id] ?? ["title.png", AN_ALT];
    return `
    <li class="an-episode">
      <img class="an-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="an-episode-copy">
        <p class="an-num">Episode ${e.id} · ${e.scenes.length} scenes · ${esc(counters[e.scenes[0].counter].name)}</p>
        <h3>${esc(e.title)}</h3>
        <p class="an-lesson">${esc(e.lesson)}</p>
        <div class="an-cards">${sets}</div>
      </div>
    </li>`;
  }).join("");

  const cast = AN_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");

  // No trailer yet: the section appears once NOTHING_TRAILER_ID is set.
  const trailer = !NOTHING_TRAILER_ID ? "" : `
<section class="an-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(NOTHING_TRAILER_ID, `${img}trailer.png`, AN_THUMB_ALT, "A Game About Nothing")}
  <p class="an-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="an-hero">
  <div class="an-hero-copy">
    <p class="an-kicker">a dunder_quest game · learn HTTP and REST APIs</p>
    <h1><span>A game about</span> Nothing</h1>
    <p class="an-lede">Four friends, one coffee shop, and five counters in New York that run on rules nobody explains. A diner, a broth stand with a line round the block, a restaurant, the post office and a television network. Every one of them is a web server, and every errand is a request.</p>
    <p class="an-actions"><a class="an-btn" href="play/">Play in your browser</a><a class="an-more" href="#episodes">The five episodes →</a>${quizLink("nothing", prefix, "an-more")}</p>
    ${resumePanel("nothing", "an-btn an-btn-small")}
    <p class="an-fine">Free. No typing: every request is made from cards, and what's on the slip is exactly what's sent.</p>
  </div>
  <img class="an-shot" src="${img}title.png" alt="${esc(AN_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("nothing", prefix, "an-section", "Stu Lerner and Lenny Kaplan teach")}
<section class="an-section" id="how">
  <h2>How it plays</h2>
  <p>Every app on your phone and every website talks to its servers in <b>HTTP</b>: a request with a method (GET, POST, PUT, PATCH, DELETE) and a path, a few headers, maybe a body, and a response that starts with a status code. A <b>REST</b> API is a server laid out as things at paths: <code>/orders</code> is all the orders, <code>/orders/7</code> is one of them. In the game each counter is one, and you work it by hand.</p>
  <div class="an-scene">
    <div class="an-script"><h3>The request slip</h3><pre>${anPre(take.asked)}</pre></div>
    <div class="an-read"><h3>What comes back</h3><pre>${anPre(take.answered)}</pre></div>
    <p class="an-table" aria-label="The cards on the table">${cards}</p>
  </div>
  <p class="an-caption">A scene from episode ${exEp.id}, ${esc(exEp.title)}: “${esc(ex.brief.text)}” The highlighted cards make the slip. Leave off the Content-Type and the counter says 415 Unsupported Media Type; send it to <code>/orders/7</code> and it's 405 Method Not Allowed, with an Allow header saying what that path does take.</p>
  <ol class="an-steps">${stepHtml}</ol>
</section>

<section class="an-section" id="story">
  <h2>Never looked under a website? It starts there</h2>
  <p>A first game opens on a prologue that meets the gang and says what a request and a response are, with a few real ones written out as they go over the wire. Every new idea arrives in one of Stu's stand-up sets, with a request and what a counter answers it, and every line of dialogue is voiced.</p>
  <div class="an-pair">
    <img class="an-shot" src="${img}intro.png" alt="The prologue: Stu on stage at the Rimshot, beside a GET request for an order that isn't there, and the 404 Not Found that comes back" width="960" height="540" loading="lazy">
    <img class="an-shot" src="${img}card.png" alt="One of Stu's sets: 204 No Content, a DELETE request and the empty response it gets" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="an-section" id="episodes">
  <h2>The episodes</h2>
  <p class="an-intro">Five episodes at five counters, from a GET for the menu to a PATCH with a token, a version and a JSON body. These are the sets the game teaches from, and every response beside them is what the counter answers.</p>
  <ol class="an-episodes">${episodes}
  </ol>
</section>

<section class="an-section an-real" id="real">
  <h2>It's real HTTP</h2>
  <p>The cards only write a request. What answers it in the game is a set of counters written for it, and on every change to the game a script sends every request the cards on every table can make, each of Stu's examples and a set of harder cases, about four hundred and fifty in all, to a real web server running the same counters, over a real connection with <code>fetch</code>. It fails if the two disagree on a status, a reason phrase, a header, a single character of a body, or what was left on the counter. It also holds every answer to the rules of HTTP the game teaches: a 201 says where in Location, a 405 says what's allowed, a 401 says how to log in, and a 204, a 304 and an answer to HEAD never have a body.</p>
  <p>The last scene's slip has a method, a path, an Authorization token, a Content-Type, an If-Match with the version on the board, and a JSON body: the shape of a real request to a real API. By then you can say what every line of it is for.</p>
</section>

<section class="an-section" id="cast">
  <h2>The gang</h2>
  <ul class="an-cast">${cast}</ul>
</section>

<section class="an-section" id="small">
  <p class="an-fine">A Game About Nothing is an affectionate spoof of the 1990s New York sitcom. The names, the city's counters, the jokes, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the shows it winks at.</p>
</section>
`;
  return anPage(body, prefix);
}

function anPage(body: string, prefix: string): string {
  const title = `${AN_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(AN_DESC)}">
${headTags(title, AN_DESC, "nothing/", "nothing.png", AN_ALT)}
<link rel="icon" href="${prefix}static/img/nothing/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/nothing.css">
</head>
<body class="an">
<a class="skip" href="#main">Skip to content</a>
<header class="an-bar">
  <a class="an-brand" href="./">A Game About Nothing</a>
  <nav aria-label="${AN_NAME}"><a href="#how">How it plays</a><a href="#episodes">The episodes</a><a href="#real">Real HTTP</a><a href="${prefix}">All games</a></nav>
  <a class="an-btn an-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="an-foot">
  <p>A Game About Nothing. Four friends, five counters, and a request for everything.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${prefix}shell/">Yes, Shell!, the shell game</a> · <a href="${prefix}who/">Docker Who, the Docker game</a> · <a href="${prefix}grid/">Grid Designs, the CSS game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/nothing">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-nothing">Dunder Club</a> · <a href="${prefix}feedback/?game=nothing">Feedback</a></p>
</footer>
${NOTHING_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/nothing.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// Docker Who's page at /who/, the Docker game: a container port at night in
// container blue and hi-vis amber, with the game's own wide capitals
// (Audiowide) for headings. The episodes, the manual's pages and the example
// scene come from `who/data/episodes.json`, the data the game plays, and
// every console on the page from `who/data/page.json`: what the game's own
// Docker (dock/docker.gd) prints, written out by `who/tests/replay.gd`
// (which fails if the file is out of date) and held to a real Docker daemon
// by `who/tests/verify_docker.ts`.
const DW_NAME = "Docker Who";
const DW_ALT = "Docker Who: a container port at night, and one blue shipping container with its doors ajar and far more light spilling out than a box that size should hold.";
const DW_DESC = "Docker Who, a Dunder Quest game that teaches Docker and containers: a blue shipping container that's bigger than it looks, "
  + "and a dock that changes with every command. docker run, ps, stop, rm, logs, exec, ports, volumes, a Dockerfile and networks. Free in your browser.";
// Each episode's screenshot, by episode id.
const DW_SHOTS: Record<number, [string, string]> = {
  1: ["berth.png", "The first episode on the docks: docker run -d --name lamp beacon on the console, and a box called lamp, Up, on the dock"],
  2: ["lighthouse.png", "The second episode at the lighthouse: a box run again with -p 8080:80, and the dock showing its door"],
  3: ["regenerate.png", "The third episode inside the Crate: a new diary box run on the same volume, with its notes still there"],
  4: ["foundry.png", "The fourth episode at the foundry: a four-line Dockerfile built twice, with RUN forge CACHED on the second build"],
  5: ["fleet.png", "The last episode on the flagship: two boxes on a network called fleet, a volume and a published port"],
};
// The cast, in the order the page shows them, with their portraits.
const DW_CAST: [string, string, string][] = [
  ["docker", "The Docker", "Last of the Uptime Lords. Travels in a blue shipping container that's bigger than it looks, with a mug of tea in one hand. Explains everything, cheerfully, slightly too late."],
  ["kit", "Kit Marlow", "Night clerk at Tilbury Docks. Counts containers for a living, found one too many, and was handed the controls eleven minutes later. Reads the manifest. Somebody has to."],
  ["pid", "Pid", "A robot dog, and process one: the program that keeps a box going. While Pid is up, the box is Up. Says woof, then something exact."],
  ["pruner", "The Pruners", "Forklift-sized, with shears. They hold that anything left lying about should be removed: stopped boxes, spare volumes, small moons. They take orders from a file."],
  ["root", "The Root", "The other Uptime Lord, who was removed a long time ago and keeps coming back. Has a fleet, and runs everything on it as herself."],
];

/** The same tags for Docker Who, the Docker game in who/, which Godot
 * exports to who/play/index.html. */
function tagWhoPage(index: string): void {
  const desc = "Play Docker Who, the Dunder Quest game that teaches Docker and containers, right in your browser.";
  tagGamePage(index, `Play ${DW_NAME} · Dunder Quest`, desc, "who/play/", "who.png", DW_ALT, "who");
}

/** A console's lines, [text, kind] each, as the game colours them. */
function dwConsole(rows: [string, string][]): string {
  const cls: Record<string, string> = { prompt: "dw-p", bad: "dw-bad", cached: "dw-cached", note: "dw-note" };
  return rows.map(([text, kind]) => (cls[kind] ? `<span class="${cls[kind]}">${esc(text)}</span>` : esc(text))).join("\n");
}

/** A card on the table, coloured by what it is. */
function dwCard(card: string, on: boolean, programs: Set<string>): string {
  const first = card.split(" ")[0];
  const kind = /^(FROM|COPY|RUN|CMD)$/.test(first) ? "l" : card.startsWith("docker ") || card === "curl" ? "v" : card.startsWith("-") ? "f" : programs.has(first) ? "c" : "t";
  return `<span class="dw-chip dw-chip-${kind}${on ? " dw-chip-on" : ""}">${esc(card)}</span>`;
}

function buildWho(prefix: string): string {
  const data = JSON.parse(read(join(WHO, "data", "episodes.json")));
  const shown = JSON.parse(read(join(WHO, "data", "page.json")));
  const img = `${prefix}static/img/who/`;
  const programs = new Set<string>(["cat", "echo", "printenv", "wget"]);
  for (const image of Object.values(data.images) as Json[]) for (const name of Object.keys(image.programs ?? {})) programs.add(name);
  const scenes: Json[] = data.episodes.flatMap((e: Json) => e.scenes);
  // The example scene: the lamp gets a door.
  const ex: Json = scenes.find((s) => s.id === "2c") ?? scenes[0];
  const exEp = data.episodes.find((e: Json) => e.scenes.includes(ex));
  const after = shown.scenes[ex.id];
  const used = new Set<string>((ex.solution as string[][]).flat());
  const cards = (ex.cards as string[]).map((c) => dwCard(c, used.has(c), programs)).join("");
  const boxes = (after.boxes as [string, string, string][]).map(([name, state, about]) =>
    `<li${state === "running" ? "" : ' class="dw-off"'}><b>${esc(name)}</b><span>${esc(about)}</span></li>`).join("");

  const steps = [
    ["Read what's wanted", "Every scene has somebody who needs the dock a certain way: a box called lamp, Up, with a door on port 8080. It's written on the dock, under the boxes."],
    ["Put cards on the line", "A command, its flags, what it's aimed at, what to run inside. No typing, and the line on the console is exactly what's run."],
    ["Run it", "Docker answers word for word as the real one does: the id of a new container, a table, or the error and its exit code. And the dock changes."],
    ["Or rewind", "Nothing is put back between commands, as in life. Rewind puts the dock back as the scene found it, for free. Fewer commands is better, and a scene done in the fewest earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="dw-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const episodes = data.episodes.map((e: Json) => {
    const ids: string[] = [];
    for (const s of e.scenes) if (s.card && !ids.includes(s.card)) ids.push(s.card);
    const pages = ids.map((id) => {
      const card = data.cards[id];
      const file = card.build ? `<pre>${(card.build.file as string[]).map((l) => l.replace(/^(\S+)(.*)$/, (_m, w, rest) => `<b>${esc(w)}</b>${esc(rest)}`)).join("\n")}</pre>` : "";
      const rows = shown.cards[id];
      const demo = rows || file ? `<div class="dw-demo">${file}${rows ? `<pre class="dw-logs">${dwConsole(rows)}</pre>` : ""}</div>` : "";
      const note = card.note ? ` <i>${esc(card.note)}</i>` : "";
      return `<figure class="dw-card"><figcaption>${esc(card.title)}</figcaption>${demo}<p>${esc(card.text)}${note}</p></figure>`;
    }).join("");
    const [shot, alt] = DW_SHOTS[e.id] ?? ["title.png", DW_ALT];
    return `
    <li class="dw-episode">
      <img class="dw-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="dw-episode-copy">
        <p class="dw-num">Episode ${e.id} · ${e.scenes.length} scenes</p>
        <h3>${esc(e.title)}</h3>
        <p class="dw-lesson">${esc(e.lesson)}</p>
        <div class="dw-cards">${pages}</div>
      </div>
    </li>`;
  }).join("");

  const cast = DW_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");

  // The section appears once WHO_TRAILER_ID is set.
  const trailer = !WHO_TRAILER_ID ? "" : `
<section class="dw-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(WHO_TRAILER_ID, `${img}trailer.png`, DW_THUMB_ALT, DW_NAME)}
  <p class="dw-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="dw-hero">
  <div class="dw-hero-copy">
    <p class="dw-kicker">a dunder_quest game · learn Docker and containers</p>
    <h1>Docker <span>Who</span></h1>
    <p class="dw-lede">Three in the morning at Tilbury Docks. Forty thousand containers on the manifest, and forty thousand and one on the quay. The extra one is blue, it's humming, and the inside doesn't match the outside. The man who lives in it needs a hand with his boxes.</p>
    <p class="dw-actions"><a class="dw-btn" href="play/">Play in your browser</a><a class="dw-more" href="#episodes">The five episodes →</a>${quizLink("who", prefix, "dw-more")}</p>
    ${resumePanel("who", "dw-btn dw-btn-small")}
    <p class="dw-fine">Free. No typing: every command is made from cards, and what's on the line is exactly what's run.</p>
  </div>
  <img class="dw-shot" src="${img}title.png" alt="${esc(DW_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("who", prefix, "dw-section", "The Docker and Kit Marlow teach")}
<section class="dw-section" id="how">
  <h2>How it plays</h2>
  <p>A <b>container</b> is a box with its own little world inside: its own files, its own programs, its own network. An <b>image</b> is the sealed blueprint a box is made from. <b>Docker</b> is the tool that makes them, runs them, wires them together and throws them away, and most software now ships in one. In the game the dock is yours: every command you run changes it, and it stays changed.</p>
  <div class="dw-scene">
    <div class="dw-dock"><h3>The dock</h3><ul>${boxes}</ul><p class="dw-wanted"><b>WANTED</b>${(ex.want as string[]).map(esc).join("<br>")}</p></div>
    <div class="dw-console"><h3>Console</h3><pre>${dwConsole(after.console)}</pre></div>
    <p class="dw-table" aria-label="The cards on the table">${cards}</p>
  </div>
  <p class="dw-caption">A scene from episode ${exEp.id}, ${esc(exEp.title)}: “${esc(ex.brief.text)}” The highlighted cards made the two commands. Try the second one first and Docker says the name lamp is already in use, in its own words, and leaves the dock as it was.</p>
  <ol class="dw-steps">${stepHtml}</ol>
</section>

<section class="dw-section" id="story">
  <h2>Never run a container? It starts there</h2>
  <p>A first game opens on a prologue that says what a container and an image are, with a real <code>docker run</code> on the console as it's told. Every new idea arrives as a page of the Crate's manual, with a command or two run there and then, and every line of dialogue is voiced.</p>
  <div class="dw-pair">
    <img class="dw-shot" src="${img}intro.png" alt="The prologue: the Docker inside the Crate, beside a console where docker run postcard has just printed its one line" width="960" height="540" loading="lazy">
    <img class="dw-shot" src="${img}card.png" alt="A page of the Crate's manual: stop, start and rm, with docker rm refusing to remove a running container" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="dw-section" id="episodes">
  <h2>The episodes</h2>
  <p class="dw-intro">Five stops, from a first <code>docker run</code> to two boxes on a network with a volume and a published port. These are the pages the game teaches from, and every console beside them is what the game's Docker prints.</p>
  <ol class="dw-episodes">${episodes}
  </ol>
</section>

<section class="dw-section dw-real" id="real">
  <h2>It's real Docker</h2>
  <p>The cards only write a command line. What answers it in the game is a model of Docker written for it: images, containers, volumes, networks and published ports. On every change to the game, a script takes every scene's solution, every page of the manual, every line a card away from a solution and a spread of Dockerfiles, about eight hundred commands and a hundred and fifty builds, and runs them through a real Docker daemon. It fails if the two disagree on a line of output, the wording of an error, an exit code, or the containers, volumes and networks left behind.</p>
  <p>Three things are the game's own, and say so on screen. Its console can't stay attached to a program that never ends, so a box like that has to be run with <code>-d</code>. A real flag the game hasn't taught yet is turned down politely. And there's no registry a thousand years from anywhere, so only the images in the hold can be run. The <code>docker ps</code> table shows four of its seven columns, without the clock.</p>
</section>

<section class="dw-section" id="cast">
  <h2>Aboard</h2>
  <ul class="dw-cast">${cast}</ul>
</section>

<section class="dw-section" id="small">
  <p class="dw-fine">Docker Who is an affectionate spoof of the long-running television adventures of a traveller in a box that's bigger inside. The names, the places, the jokes, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the shows it winks at. Docker is a trademark of Docker, Inc.; this game is a fan's way of teaching the tool, and isn't affiliated with or endorsed by them either.</p>
</section>
`;
  return dwPage(body, prefix);
}

function dwPage(body: string, prefix: string): string {
  const title = `${DW_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(DW_DESC)}">
${headTags(title, DW_DESC, "who/", "who.png", DW_ALT)}
<link rel="icon" href="${prefix}static/img/who/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/who.css">
</head>
<body class="dw">
<a class="skip" href="#main">Skip to content</a>
<header class="dw-bar">
  <a class="dw-brand" href="./">Docker Who</a>
  <nav aria-label="${DW_NAME}"><a href="#how">How it plays</a><a href="#episodes">The episodes</a><a href="#real">Real Docker</a><a href="${prefix}">All games</a></nav>
  <a class="dw-btn dw-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="dw-foot">
  <p>Docker Who. One blue box, five stops, and a dock that changes with every command.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${prefix}shell/">Yes, Shell!, the shell game</a> · <a href="${prefix}nothing/">A Game About Nothing, the HTTP game</a> · <a href="${prefix}grid/">Grid Designs, the CSS game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/who">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-who">Dunder Club</a> · <a href="${prefix}feedback/?game=who">Feedback</a></p>
</footer>
${WHO_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/who.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

// Grid Designs' page at /grid/, the CSS game: a building site in the rain,
// blueprint blue and hi-vis orange, with the game's own Josefin Sans for
// headings. Its builds, Hugh's pieces to camera and the example room come
// from `grid/data/episodes.json`, the data the game plays, and every room on
// the page is real CSS on real boxes: the visitor's own browser lays them
// out, as `grid/tests/verify_css.ts` has Chrome lay out every room the game
// can show and holds the game's engine (css/css.gd) to it.
const GD_NAME = "Grid Designs";
const GD_ALT = "Grid Designs: a half-built glass and timber house on a muddy English hillside under rain clouds, with scaffolding and a digger.";
const GD_DESC = "Grid Designs, a Dunder Quest game that teaches CSS flexbox and grid: a presenter in a linen jacket, five self-builds in the rain, "
  + "and a box of chips that are real CSS. display: flex, justify-content, align-items, flex-grow, flex-wrap and grid. Free in your browser.";
// Each build's screenshot, by build id.
const GD_SHOTS: Record<number, [string, string]> = {
  1: ["hall.png", "The first build, in Hastings: a porch laid out with flex-direction: row-reverse, Hugh saying which piece isn't where the drawing has it, and the client's drawing in dashed red"],
  2: ["kitchen.png", "The second build, in Leeds: justify-content: space-between puts the fridge and the sink hard against each end, and the cooker halfway"],
  3: ["barn.png", "The third build, in Devon: align-items: flex-end puts the dresser and chest on the floor, and align-self lifts the clock to the beam"],
  4: ["warehouse.png", "The fourth build, in Bristol: four frames wrapped onto two rows with flex-wrap, a gap and flex-grow"],
  5: ["glassbox.png", "The last build, in Cornwall: a whole floor in CSS grid, the stairs two rows tall and the deck two columns wide"],
};
// The cast, in the order the page shows them, with their portraits.
const GD_CAST: [string, string, string][] = [
  ["hugh", "Hugh Lintel", "The presenter. Linen jacket, scarf, a raised eyebrow. Has watched people build the house of their dreams for twenty years, and watched the budget go. Teaches every rule in a piece to camera."],
  ["al", "Big Al", "Site foreman. Would have just put the fridge where it fitted. Wants to know what he's for, if nobody carries anything."],
  ["fern", "Fern Pocock", "Hastings. Drew the whole house on a napkin, and it's exactly what's being built."],
  ["nigel", "Nigel Pocock", "Hastings. Thinks it's better than the napkin. The napkin had a curry stain where the kitchen should be."],
  ["priya", "Priya Mistry", "Leeds. Fifteen years running a restaurant kitchen. Wants everything in its place. Not near its place. In it."],
  ["hattie", "Hattie Fairweather", "Devon. Converting a barn with her husband and two dogs, one of whom steals."],
  ["tom", "Tom Fairweather", "Devon. A carpenter. Misses the drip in the old roof: it was a sort of alarm clock."],
  ["marcus", "Marcus Venn", "Bristol. Has never built anything, and is project-managing a warehouse himself. With a spreadsheet."],
  ["anouk", "Anouk Crane", "Cornwall. A glass house on a clifftop. The glass arrived. It was the wrong glass. They kept it."],
  ["julian", "Julian Crane", "Cornwall. Wants a study for his books, twice the size of the lounge. He has a lot of books."],
];

type GdRoom = { name: string; w: number; h: number; style?: Record<string, string> };
type GdItem = { name: string; w?: number; h?: number; style?: Record<string, string> };

/** A chip as its selector (the room's if none), property and value: `.sofa flex-grow: 1`. */
function gdChip(chip: string): { sel: string; prop: string; value: string } {
  const m = /^\.([\w-]+) (.*)$/.exec(chip);
  const decl = m ? m[2] : chip;
  const at = decl.indexOf(": ");
  return { sel: m ? m[1] : "", prop: decl.slice(0, at), value: decl.slice(at + 2) };
}

/** The stylesheet as the game writes it (css/css.gd's `stylesheet`): a rule for the
 * room and each class of furniture, what it's given and then each chip, the
 * chips marked. */
function gdRules(room: GdRoom, items: GdItem[], chips: string[]): { name: string; decls: [string, string, boolean][] }[] {
  const rules = new Map<string, [string, string, boolean][]>();
  const given = (name: string, style: [string, string][]) => { if (!rules.has(name)) rules.set(name, style.map(([p, v]) => [p, v, false])); };
  given(room.name, [["width", `${room.w}px`], ["height", `${room.h}px`], ...Object.entries(room.style ?? {})]);
  for (const it of items) {
    const st: [string, string][] = [];
    if (it.w !== undefined) st.push(["width", `${it.w}px`]);
    if (it.h !== undefined) st.push(["height", `${it.h}px`]);
    given(it.name, [...st, ...Object.entries(it.style ?? {})]);
  }
  for (const chip of chips) {
    const c = gdChip(chip);
    rules.get(c.sel || room.name)!.push([c.prop, c.value, true]);
  }
  return [...rules].map(([name, decls]) => ({ name, decls }));
}

/** The stylesheet to show: the chips' lines picked out. */
function gdSheet(room: GdRoom, items: GdItem[], chips: string[]): string {
  return gdRules(room, items, chips).map(({ name, decls }) => (decls.length === 0 ? `.${esc(name)} { }`
    : `.${esc(name)} {\n${decls.map(([p, v, on]) => (on ? `  <b>${esc(p)}: ${esc(v)};</b>` : `  ${esc(p)}: ${esc(v)};`)).join("\n")}\n}`)).join("\n");
}

/** A room for the browser to lay out: real boxes, and the same stylesheet,
 * scoped to this room. The chips' rules apply while the switch beside it is
 * on (:has), so turning it off shows the room without them. Labels sit
 * absolutely in each box, so they take no part in its size. */
let gdRooms = 0;
function gdLive(room: GdRoom, items: GdItem[], chips: string[], label: string): { html: string; css: string } {
  const id = `gd-r${++gdRooms}`;
  const scope = (name: string, on: boolean) => `.${id}${on ? ":has(.gd-on:checked)" : ""} .${name}`;
  const css = gdRules(room, items, chips).map(({ name, decls }) => {
    const base = decls.filter((d) => !d[2]).map(([p, v]) => `${p}: ${v};`).join(" ");
    const added = decls.filter((d) => d[2]).map(([p, v]) => `${p}: ${v};`).join(" ");
    return `${scope(name, false)} { ${base} }` + (added ? `\n${scope(name, true)} { ${added} }` : "");
  }).join("\n");
  const names = [...new Set(items.map((i) => i.name))];
  const boxes = items.map((i) => `<div class="${esc(i.name)} gd-p${names.indexOf(i.name) % 6}"><span>${esc(i.name)}</span></div>`).join("");
  const html = `<div class="gd-live ${id}">
  <label class="gd-switch"><input class="gd-on" type="checkbox" checked> ${esc(label)}</label>
  <div class="gd-site" style="--w:${room.w};--h:${room.h}"><div class="gd-room ${esc(room.name)}">${boxes}</div></div>
</div>`;
  return { html, css };
}

/** The same tags for Grid Designs, the CSS game in grid/, which Godot
 * exports to grid/play/index.html. */
function tagGridPage(index: string): void {
  const desc = "Play Grid Designs, the Dunder Quest game that teaches CSS flexbox and grid, right in your browser.";
  tagGamePage(index, `Play ${GD_NAME} · Dunder Quest`, desc, "grid/play/", "grid.png", GD_ALT, "grid");
}

/** A chip on the table, its stripe the colour of what it sets. */
function gdChipHtml(chip: string, on: boolean): string {
  const c = gdChip(chip);
  const kind = c.sel ? "i" : c.prop === "display" ? "d" : c.prop.startsWith("grid") ? "g" : c.prop === "gap" ? "s" : "f";
  return `<span class="gd-chip gd-chip-${kind}${on ? " gd-chip-on" : ""}">${esc(chip)}</span>`;
}

function buildGrid(prefix: string): string {
  gdRooms = 0;
  const data = JSON.parse(read(join(GRID, "data", "episodes.json")));
  const img = `${prefix}static/img/grid/`;
  const styles: string[] = [];
  const scenes: Json[] = data.episodes.flatMap((e: Json) => e.scenes);
  // The example room: Priya's counter.
  const ex: Json = scenes.find((s) => s.id === "2c") ?? scenes[0];
  const exEp = data.episodes.find((e: Json) => e.scenes.includes(ex));
  const exLive = gdLive(ex.room, ex.items, ex.solution, "the chips on");
  styles.push(exLive.css);
  const chips = (ex.chips as string[]).map((c) => gdChipHtml(c, ex.solution.includes(c))).join("");

  const steps = [
    ["Read the drawing", "Every room has a client with a drawing: where every piece of furniture should end up, in dashed pencil on the plan."],
    ["Put chips on the card", "Each chip is one line of CSS, for the room or for one piece in it. No typing: the card is the stylesheet, and it's all that's laid out."],
    ["Watch it move", "The moment a chip goes on or comes off, the furniture moves to wherever that CSS puts it, laid out the way a browser would."],
    ["Sign it off", "Nothing tells you it's right but your eye: the inspector checks every piece against the drawing. Fewer inspections is better. Every chip costs money, and a room signed off on budget, in the fewest chips it can be, earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="gd-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const builds = data.episodes.map((e: Json) => {
    const ids: string[] = [];
    for (const s of e.scenes) if (s.card && !ids.includes(s.card)) ids.push(s.card);
    const pieces = ids.map((id) => {
      const card = data.cards[id];
      const live = gdLive(card.demo.room, card.demo.items, card.demo.chips, "the rule on");
      styles.push(live.css);
      const demo = `<div class="gd-demo"><pre>${gdSheet(card.demo.room, card.demo.items, card.demo.chips)}</pre>${live.html}</div>`;
      return `<figure class="gd-card"><figcaption>${esc(card.title)}</figcaption>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = GD_SHOTS[e.id] ?? ["title.png", GD_ALT];
    return `
    <li class="gd-build">
      <img class="gd-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="gd-build-copy">
        <p class="gd-num">Build ${e.id} · ${e.scenes.length} rooms</p>
        <h3>${esc(e.title)}</h3>
        <p class="gd-lesson">${esc(e.lesson)}</p>
        <div class="gd-cards">${pieces}</div>
      </div>
    </li>`;
  }).join("");

  const cast = GD_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");

  // No trailer yet: the section appears once GRID_TRAILER_ID is set.
  const trailer = !GRID_TRAILER_ID ? "" : `
<section class="gd-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(GRID_TRAILER_ID, `${img}trailer.png`, GD_THUMB_ALT, GD_NAME)}
  <p class="gd-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const shorts = shortsSection("grid", prefix, "gd-section", "Hugh and Big Al teach");
  const body = `
<section class="gd-hero">
  <div class="gd-hero-copy">
    <p class="gd-kicker">a dunder_quest game · learn CSS flexbox and grid</p>
    <h1>Grid <span>Designs</span></h1>
    <p class="gd-lede">A presenter in a linen jacket, a site foreman called Big Al, five self-builders with a drawing and a deadline, and the rain. Nobody carries the furniture. You write the rule, and the house lays itself out.</p>
    <p class="gd-actions"><a class="gd-btn" href="play/">Play in your browser</a><a class="gd-more" href="#builds">The five builds →</a>${quizLink("grid", prefix, "gd-more")}</p>
    ${resumePanel("grid", "gd-btn gd-btn-small")}
    <p class="gd-fine">Free. No typing: every rule is a chip, and what's on the card is exactly the CSS that's laid out.</p>
  </div>
  <img class="gd-shot" src="${img}title.png" alt="${esc(GD_ALT)}" width="960" height="540">
</section>
${trailer}${shorts}
<section class="gd-section" id="how">
  <h2>How it plays</h2>
  <p>Every web page is boxes inside boxes, and <b>CSS</b> is the rules that say where each box goes. Left alone, boxes stack one under another. Put <code>display: flex</code> on a box and it lays out the boxes inside it in a row; put <code>display: grid</code> on it and it draws rows and columns and puts one box in each cell. In the game every room is a box and every piece of furniture is a box in it.</p>
  <div class="gd-scene">
    <div class="gd-script"><h3>The stylesheet</h3><pre>${gdSheet(ex.room, ex.items, ex.solution)}</pre></div>
    <div class="gd-plan"><h3>The room, laid out by your browser</h3>${exLive.html}</div>
    <p class="gd-table" aria-label="The chips on the table">${chips}</p>
  </div>
  <p class="gd-caption">A room from build ${exEp.id}, ${esc(exEp.title)}: “${esc(ex.brief.text)}” The highlighted chips make the stylesheet, and the room beside it is real CSS: turn the chips off and it goes back to how the room was given. Swap space-between for space-around and the fridge and the sink come away from the walls by half a gap.</p>
  <ol class="gd-steps">${stepHtml}</ol>
</section>

<section class="gd-section" id="story">
  <h2>Never looked under a web page? It starts there</h2>
  <p>A first game opens on a prologue in the site office that meets Hugh and Big Al and says what CSS is: boxes, and the rules that place them, with a little room that moves as the rules change. Every new idea arrives in one of Hugh's pieces to camera, with a room that goes from where it stood to where the rule puts it, and every line of dialogue is voiced.</p>
  <div class="gd-pair">
    <img class="gd-shot" src="${img}intro.png" alt="The prologue: Hugh in the site office beside a stylesheet with display: flex on the hall, and the post, the parcel and the card lined up along the wall" width="960" height="540" loading="lazy">
    <img class="gd-shot" src="${img}card.png" alt="One of Hugh's pieces to camera: space-between, space-around and space-evenly, with a room laid out by the rule" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="gd-section" id="builds">
  <h2>The builds</h2>
  <p class="gd-intro">Five builds, from one rule on a long thin hall to a whole floor in grid. These are the pieces to camera the game teaches from, and each room beside them is laid out by your own browser. Untick a switch to see the room without the rule.</p>
  <ol class="gd-builds">${builds}
  </ol>
</section>

<section class="gd-section gd-real" id="real">
  <h2>It's real CSS</h2>
  <p>The chips only write a stylesheet. What lays it out in the game is a layout engine written for it, following the CSS specifications for flexbox and grid. On every change to the game a script lays out every stylesheet the chips in every room can make, every piece to camera's room, every prologue page's, and thousands of random flex and grid rooms besides, then opens every one of them in a real Chrome as real CSS on real boxes, and fails if the two disagree about where a single box goes by a tenth of a pixel.</p>
  <p>The last room's card has <code>grid-template-columns</code>, <code>grid-template-rows</code> and two spans: a page layout, the way the web is laid out today. By then you can say what every line of it does.</p>
</section>

<section class="gd-section" id="cast">
  <h2>On site</h2>
  <ul class="gd-cast">${cast}</ul>
</section>

<section class="gd-section" id="small">
  <p class="gd-fine">Grid Designs is an affectionate spoof of the British self-build television programme. The names, the houses, the lines, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the programmes it winks at.</p>
</section>
`;
  return gdPage(body, styles.join("\n"), prefix);
}

function gdPage(body: string, rooms: string, prefix: string): string {
  const title = `${GD_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(GD_DESC)}">
${headTags(title, GD_DESC, "grid/", "grid.png", GD_ALT)}
<link rel="icon" href="${prefix}static/img/grid/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/grid.css">
<style>
/* Every room on this page, as the game writes its stylesheet. */
${rooms}
</style>
</head>
<body class="gd">
<a class="skip" href="#main">Skip to content</a>
<header class="gd-bar">
  <a class="gd-brand" href="./">Grid Designs</a>
  <nav aria-label="${GD_NAME}"><a href="#how">How it plays</a><a href="#builds">The builds</a><a href="#real">Real CSS</a><a href="${prefix}">All games</a></nav>
  <a class="gd-btn gd-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="gd-foot">
  <p>Grid Designs. Five builds, a box of chips, and the rain.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · <a href="${prefix}curb/">Curb Your Oxidation, the Rust game</a> · <a href="${prefix}${QUEST_PAGE}">Dunder Quest, the Python game</a> · <a href="${prefix}flatmates/">Flatmates.js, the JavaScript game</a> · <a href="${prefix}prince/">Prince of Versions, the Git game</a> · <a href="${prefix}lieutenant/">Just One More JOIN, the SQL game</a> · <a href="${prefix}greedy/">The Good, the Bad and the Greedy, the regex game</a> · <a href="${prefix}shell/">Yes, Shell!, the shell game</a> · <a href="${prefix}nothing/">A Game About Nothing, the HTTP game</a> · <a href="${prefix}who/">Docker Who, the Docker game</a> · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/grid">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}shorts/">Shorts</a> · <a href="${prefix}club/?from=foot-grid">Dunder Club</a> · <a href="${prefix}feedback/?game=grid">Feedback</a></p>
</footer>
${GRID_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/grid.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}

/**
 * The browser code in site/static is TypeScript; browsers get JavaScript, at
 * the same paths with .js (static/social/play.js, static/pad.js, ...).
 * The social layer is ES modules that import each other and load me.js,
 * boards.js, resume.js and feedback.js lazily, so it's one build with code
 * splitting: every file stays an entry at its own URL, and what they share
 * goes in chunks beside them, loaded once per page. The page scripts outside
 * social/ are classic <script>s, so each is bundled on its own as an IIFE.
 */
async function buildScripts(statics: string): Promise<void> {
  const dir = join(SITE, "static");
  const ts = (sub: string) => readdirSync(join(dir, sub)).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts")).map((f) => join(dir, sub, f));
  const builds = [
    Bun.build({
      entrypoints: ts("social"), root: dir, outdir: statics, target: "browser", format: "esm", splitting: true,
      naming: { entry: "[dir]/[name].[ext]", chunk: "social/chunk-[hash].[ext]" },
    }),
    // The game pages' playthings (static/fun/<game>.ts) are page scripts too; what they share is in fun/shared/.
    Bun.build({ entrypoints: [...ts("."), ...ts("fun")], root: dir, outdir: statics, target: "browser", format: "iife", naming: "[dir]/[name].[ext]" }),
  ];
  for (const result of await Promise.all(builds)) {
    if (!result.success) throw new AggregateError(result.logs, "Couldn't compile the browser code in site/static");
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const tag: Record<string, (index: string) => void> = {
    "--play": tagPlayPage,
    "--flatmates": tagFlatmatesPage, "--curb": tagCurbPage, "--prince": tagPrincePage,
    "--lieutenant": tagLieutenantPage, "--greedy": tagGreedyPage, "--shell": tagShellPage, "--nothing": tagNothingPage, "--who": tagWhoPage, "--grid": tagGridPage,
  };
  if (args[0] in tag) {
    tag[args[0]](args[1]);
    return;
  }
  const out = resolve(args[0] ?? join(ROOT, "build", "site"));
  mkdirSync(out, { recursive: true });
  const bank = JSON.parse(read(join(QUEST, "data", "lessons.json")));

  const statics = join(out, "static");
  if (existsSync(statics)) rmSync(statics, { recursive: true });
  // Everything but the TypeScript is copied as it is; buildScripts compiles that.
  cpSync(join(SITE, "static"), statics, { recursive: true, filter: (src) => !src.endsWith(".ts") });
  await buildScripts(statics);
  copyFileSync(join(SITE, "favicon.ico"), join(out, "favicon.ico")); // painted by tools/make_og.py
  for (const [name, src] of Object.entries(IMAGES)) copyFileSync(join(QUEST, src), join(statics, "img", name));
  mkdirSync(join(statics, "img", "cameo"), { recursive: true }); // the home page's characters
  for (const [game, name] of CAMEO_SHEETS) copyFileSync(join(game, "assets", "sprites", `${name}.png`), join(statics, "img", "cameo", `${name}.png`));
  for (const name of CAMEO_SCENES) for (const layer of ["far", "mid", "near"]) {
    copyFileSync(join(QUEST, "assets", "backgrounds", `${name}_${layer}.png`), join(statics, "img", "cameo", `${name}_${layer}.png`));
  }
  mkdirSync(join(statics, "img", "sky"), { recursive: true }); // the sky, the coins, the cursor and the ground (site/sky.ts)
  for (const [name, svg] of Object.entries(SKY_ART)) write(join(statics, "img", "sky", name), svg);
  mkdirSync(join(statics, "img", "shots"), { recursive: true });
  for (const name of [...SHOTS, ...STAGES.map((s) => s.shot)]) {
    copyFileSync(join(QUEST, "tests", "shots", name), join(statics, "img", "shots", name));
  }
  mkdirSync(join(statics, "fonts"), { recursive: true });
  for (const [name, src] of Object.entries(FONTS)) copyFileSync(join(QUEST, src), join(statics, "fonts", name));
  copyFileSync(join(CURB, "assets", "fonts", "LibreFranklin.ttf"), join(statics, "fonts", "LibreFranklin.ttf"));
  for (const font of ["Rye", "VT323", "PixelifySans"]) { // the regex game's faces, for greedy.css
    copyFileSync(join(GREEDY, "assets", "fonts", `${font}.ttf`), join(statics, "fonts", `${font}.ttf`));
  }
  copyFileSync(join(SHELL, "assets", "fonts", "BebasNeue.ttf"), join(statics, "fonts", "BebasNeue.ttf")); // the shell game's titles, for shell.css
  copyFileSync(join(NOTHING, "assets", "fonts", "Righteous.ttf"), join(statics, "fonts", "Righteous.ttf")); // the HTTP game's titles, for nothing.css
  copyFileSync(join(WHO, "assets", "fonts", "Audiowide.ttf"), join(statics, "fonts", "Audiowide.ttf")); // the Docker game's titles, for who.css
  copyFileSync(join(GRID, "assets", "fonts", "JosefinSans.ttf"), join(statics, "fonts", "JosefinSans.ttf")); // the CSS game's titles, for grid.css
  for (const [game, folder] of [[CURB, "curb"], [FLATMATES, "flatmates"], [PRINCE, "prince"], [LIEUTENANT, "lieutenant"], [GREEDY, "greedy"], [SHELL, "shell"], [NOTHING, "nothing"], [WHO, "who"], [GRID, "grid"]]) { // their icons, for the brand kit and the tab
    copyFileSync(join(game, "icon.svg"), join(statics, "img", folder, "icon.svg"));
  }

  const posts = loadPosts();
  write(join(out, "index.html"), buildSplash(posts, ""));
  write(join(out, QUEST_PAGE, "index.html"), buildHome(bank, "../"));
  write(join(out, "lessons", "index.html"), buildLessonsIndex(bank, "../"));
  for (const stage of STAGES) {
    write(join(out, "lessons", stage.slug, "index.html"), buildLesson(stage, bank[String(stage.id)], "../../"));
  }
  write(join(out, "guide", "index.html"), buildGuide("../"));
  write(join(out, "brand", "index.html"), buildBrand("../"));
  const brand: [string, (prefix: string) => string][] = [["identity", buildBrandIdentity], ["art", buildBrandArt],
    ["curb", buildBrandCurb], ["flatmates", buildBrandFlatmates], ["prince", buildBrandPrince],
    ["trailers", buildBrandTrailers],
    ["youtube", buildBrandYoutube], ["launch", buildBrandLaunch]];
  for (const [slug, build] of brand) write(join(out, "brand", slug, "index.html"), build("../../"));
  write(join(out, "brand", "youtube", "uploads.json"), JSON.stringify(Object.fromEntries(UPLOADS.map((u) => [u.game, {
    name: u.name, video: u.video, title: u.title, description: u.description,
    tags: u.tags.split(", "), playlist: u.playlist, master: u.master,
    thumbnail: u.master.replace(/[^/]+$/, u.download) }])), null, 2) + "\n");
  write(join(out, "flatmates", "index.html"), buildFlatmates("../"));
  write(join(out, "curb", "index.html"), buildCurb("../"));
  write(join(out, "prince", "index.html"), buildPrince("../"));
  write(join(out, "lieutenant", "index.html"), buildLieutenant("../"));
  write(join(out, "greedy", "index.html"), buildGreedy("../"));
  write(join(out, "shell", "index.html"), buildShell("../"));
  write(join(out, "nothing", "index.html"), buildNothing("../"));
  write(join(out, "who", "index.html"), buildWho("../"));
  write(join(out, "grid", "index.html"), buildGrid("../"));
  write(join(out, "leaderboards", "index.html"), buildLeaderboards("../"));
  write(join(out, "me", "index.html"), buildMe("../"));
  write(join(out, "privacy", "index.html"), buildPrivacy("../"));
  write(join(out, "terms", "index.html"), buildTerms("../"));
  // Each Short's poster on /shorts/ is the game art its first frame is drawn on.
  mkdirSync(join(statics, "img", "shorts"), { recursive: true });
  for (const short of allShorts()) copyFileSync(join(ROOT, short.background), join(statics, "img", "shorts", `${short.name}.png`));
  write(join(out, "shorts", "index.html"), buildShorts(allShorts(), "../"));
  const quizzes = allQuizzes();
  mkdirSync(join(statics, "img", "og", "quiz"), { recursive: true });
  writeFileSync(join(statics, "img", "og", "quiz", "index.png"), await quizIndexPng(quizzes));
  write(join(out, "quiz", "index.html"), buildQuizIndex(quizzes, "../"));
  for (const quiz of quizzes) {
    const slug = quizSlug(quiz);
    write(join(out, "quiz", slug, "index.html"), buildQuiz(quiz, quizzes, "../../"));
    writeFileSync(join(statics, "img", "og", "quiz", `${slug}.png`), await quizPng(quiz, null));
    for (let score = 0; score <= QUESTIONS; score++) {
      write(join(out, "quiz", slug, String(score), "index.html"), buildQuizScore(quiz, score, "../../../"));
      writeFileSync(join(statics, "img", "og", "quiz", `${slug}-${score}.png`), await quizPng(quiz, score));
    }
  }
  write(join(out, "feedback", "index.html"), buildFeedback("../"));
  write(join(out, "club", "index.html"), buildClub("../"));
  write(join(out, "club", "confirm", "index.html"), buildClubConfirm("../../"));
  write(join(out, "club", "leave", "index.html"), buildClubLeave("../../"));
  write(join(out, "blog", "index.html"), buildBlogIndex(posts, "../"));
  for (const post of posts) write(join(out, "blog", post.slug, "index.html"), buildBlogPost(post, posts, "../../"));
  write(join(out, "blog", "feed.xml"), buildBlogFeed(posts));
  checkPostLinks(posts, out);
  write(join(out, "404.html"), build404("/"));
  write(join(out, "_redirects"), Object.entries(OLD_SLUGS).map(([old, slug]) =>
    `/lessons/${old}/ /lessons/${slug}/ 301\n/lessons/${old} /lessons/${slug}/ 301\n`).join(""));
  console.log(`site built into ${out}`);
}

await main();
