// The brand kit at /brand/: its index, identity, art and launch posts, and
// the YouTube channel's copy and settings.

import { join } from "node:path";
import { REPO, SITE_URL, esc, len, page, read } from "../../lib.ts";
import { STAGES } from "../dunder-quest/page.ts";

// The brand kit: /brand/ and a page for each part (BRAND_PAGES). The
// footer's `>>> help(dunder_quest)` is the only link to it.
// games/dunder-quest/trailer/PLAN.md §4 has the palette; the last three are
// the site's own (site/static/style.css).
export const PALETTE: [string, string, string][] = [
  ["GOLD", "#F2B544", "Headlines, the wordmark, strings in trailer code"],
  ["EMBER", "#FF8A3D", "Accents, the wordmark's underscores, keywords in trailer code"],
  ["PARCHMENT", "#F4E4C4", "Body text, numbers in trailer code"],
  ["ASH", "#B0A9D0", "Secondary text, comments in trailer code"],
  ["NIGHT", "#15122A", "Backgrounds, card fills, text shadows"],
  ["DUSK", "#232849", "The game's sky"],
  ["LINE", "#4A4F86", "Panel borders"],
  ["MOSS", "#7BE08A", "A cleared stage, a right answer"],
  ["ZAP", "#FF7A7A", "A wrong answer, a hit"],
  ["GUIDE", "#1A2396", "The site's background"],
  ["CELL", "#2530AD", "The site's panels, a channel in the guide"],
  ["SELECTED", "#FFDF3D", "On the site: what's selected, or what to press"],
];
// Every line the game is pitched with, where it ships, and where to change it.
export const COPY: [string, string, string][] = [
  ["A pixel platformer where Python is the magic.", "The pitch", "trailer/PLAN.md"],
  ["A platformer where every stage teaches you a piece of Python.", "Home page", "site/build.ts"],
  ["A pixel-art platformer that teaches Python", "Home social card", "tools/make_og.py"],
  ["Dunder Quest is a pixel-art platformer that teaches Python. Play it in your browser or download it.", "Search results", "site/build.ts"],
  ["LEARN PYTHON BY PLAYING", "Trailer thumbnail", "tools/make_trailer.py"],
  ["YOUR CODE / BUILDS THE WORLD", "Trailer hook", "tools/make_trailer.py"],
  ["A squire's quest for the Grail · Play free in your browser", "Trailer end card", "tools/make_trailer.py"],
];
export type Art = [string, string, string, number, number, number];
// [file, name, note, native width, native height, scale]: art is only ever
// scaled by whole numbers, so each piece carries the scale it's shown at.
export const ART: Art[] = [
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
// The channel's own fields, in YouTube Studio under Customization.
export const CHANNEL_DESCRIPTION = `Free pixel-art coding games, live browser playgrounds, quizzes and 1-minute lessons.

10 browser games, verified against real tools: Dunder Quest (Python), Flatmates.js (JavaScript), Curb Your Oxidation (Rust), Prince of Versions (Git), Just One More JOIN (SQL), The Good, the Bad and the Greedy (regex), Yes, Shell! (Unix shell), A Game About Nothing (HTTP/REST), Docker Who (Docker) and Grid Designs (CSS layout). Plus 6 live browser playgrounds (Python, JS, Rust, SQL, regex, CSS), 10 quizzes and 80 one-minute Shorts.

Claude built the games, site, Shorts and trailers from code with no video editor; image, music and voice models made the art, soundtracks and dialogue. I prompt and playtest.

Why learning games? I'm dyslexic, and I failed spelling tests until my dad wrote me a spelling game in BASIC. After that I got 100 on every one. My kids are 5 and 2. Maybe some day these games are theirs.

Play free, no signup: ${SITE_URL}`;
export const CHANNEL_KEYWORDS = '"learn python" "learn javascript" "learn rust" "learn git" "learn sql" "learn regex" '
  + '"learn bash" "learn http" "learn docker" "learn css" flexbox "css grid" "coding game" "pixel art" godot '
  + '"dunder quest" flatmates.js "curb your oxidation" "prince of versions" "just one more join" '
  + '"the good the bad and the greedy" "yes shell" "a game about nothing" "docker who" "grid designs" '
  + '"coding playground" "coding shorts" "one minute coding"';
export const CHANNEL_LINKS = [
  ["Try Live Playgrounds", `${SITE_URL}learn/`],
  ["1-Minute Coding Lessons", `${SITE_URL}shorts/`],
  ["Play Dunder Quest", `${SITE_URL}play/`],
  ["Play Flatmates.js", `${SITE_URL}flatmates/play/`],
  ["Play Curb Your Oxidation", `${SITE_URL}curb/play/`],
  ["Play Prince of Versions", `${SITE_URL}prince/play/`],
  ["Play Just One More JOIN", `${SITE_URL}lieutenant/play/`],
  ["Play The Good, the Bad and the Greedy", `${SITE_URL}greedy/play/`],
  ["Play Yes, Shell!", `${SITE_URL}shell/play/`],
  ["Play A Game About Nothing", `${SITE_URL}nothing/play/`],
  ["Play Docker Who", `${SITE_URL}who/play/`],
  ["Play Grid Designs", `${SITE_URL}grid/play/`],
  ["Source on GitHub", REPO],
];
// [file, name, size YouTube asks for, where it goes, alt]
export const CHANNEL_ART = [
  ["banner.png", "Banner", "2560×1440; phones show only the middle 1546×423",
    "Customization → Branding → Banner image",
    "The wordmark and 'Pixel-art games that teach you to code' over the title art, with the squire on the left and Clive and Jazz on the right"],
  ["avatar.png", "Profile picture", "800×800, shown as a circle as small as 98 px",
    "Customization → Branding → Picture", "The Dunder Quest q between its underscores, on night blue"],
  ["watermark.png", "Video watermark", "150×150, clear background",
    "Customization → Branding → Video watermark, shown for the entire video", "The Dunder Quest icon"],
];
export const CHANNEL_PLAYLISTS = [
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
export const UPLOAD_SETTINGS = [
  ["Audience", "No, it's not made for kids. The trailers are pitched at teen and adult beginners and developers. Answer it honestly for each video, because it changes comments and notifications."],
  ["Altered or synthetic content", "No. YouTube asks only about realistic footage, and these are pixel art. The descriptions already say what the models made."],
  ["Category", "Gaming"],
  ["Language", "English, for the video and the title and description"],
  ["Thumbnail", "Upload the PNG below. Each is 1920×1080 and under YouTube's 2 MB limit."],
  ["Video file", "The 4K master from the game's trailer/out/. YouTube makes every smaller size from it."],
  ["End screen", "Subscribe, plus the other game's trailer, over the end card"],
];
// A launch post is the post itself, or [label, post] for one with its own label.
export type Post = string | [string, string];
export type Launch = [string, string, string, Post[], string];
// The launch: one post per platform, in the order they go out on launch
// day. Times are US Eastern on a Tuesday. Every post says what Opus 5.5 did
// and what other models made, because readers open the repo and check.
// [platform, when, title or "", [post, or [label, post]], tips]
export const LAUNCH: Launch[] = [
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
export const CURB_LAUNCH: Launch[] = [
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
export const PRINCE_LAUNCH: Launch[] = [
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
export const BRAND_PAGES = [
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
export function copyBlock(label: string, text: string, count = ""): string {
  count = count ? ` <span class="count">${count}</span>` : "";
  return `<figure class="code post"><figcaption>${esc(label)}${count}`
    + '<button class="copy" type="button" hidden>Copy</button></figcaption>'
    + `<pre><code>${esc(text)}</code></pre></figure>`;
}

/** One page of the brand kit at /brand/<slug>/, under a row of links to
 * the others. */
export function brandPage(slug: string, body: string, prefix: string, scripts = "", fonts = ""): string {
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
export function buildBrand(prefix: string): string {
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

export function swatchList(palette: [string, string, string][]): string {
  return palette.map(([name, hex, use]) =>
    `<li><span class="chip" style="background:${hex}"></span>`
    + `<code>${name} = "${hex}"</code><span>${esc(use)}</span></li>`,
  ).join("");
}

export function copyTable(rows: [string, string, string][]): string {
  const body = rows.map(([line, where, src]) =>
    `<tr><td>${esc(line)}</td><td>${esc(where)}</td><td>`
    + src.split(", ").map((one) => `<code>${esc(one)}</code>`).join("<br>") + "</td></tr>",
  ).join("");
  return `<div class="table-wrap"><table>\n    <thead><tr><th>Line</th><th>Where</th><th>Made in</th></tr></thead>\n`
    + `    <tbody>${body}</tbody>\n  </table></div>`;
}

export function buildBrandIdentity(prefix: string): string {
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
    <li><p class="sp-pixel">Six stages to the Grail</p><b>Pixelify Sans</b> <span>Headlines and the wordmark in the game and the trailer · <a href="${prefix}static/fonts/PixelifySans.ttf">TTF</a></span></li>
    <li><p class="sp-label">&gt;&gt;&gt; import adventure</p><b>VT323</b> <span>Code, prompts and labels · <a href="${prefix}static/fonts/VT323.ttf">TTF</a></span></li>
    <li><p class="sp-body">Guide a squire across six stages to the Grail.</p><b>Atkinson Hyperlegible</b> <span>Body text on this site</span></li>
    <li><p style="font: 2rem/1 var(--display)">What do you want to learn?</p><b>Jersey 15</b> <span>Headings and the wordmark on this site, from Google Fonts</span></li>
  </ul>
  <p class="fine">All three are under the SIL Open Font License.</p>
</section>`;
  return brandPage("identity", body, prefix);
}

/** Pieces of art as [file, name, note, native width, native height, scale]. */
export function artList(img: string, art: Art[]): string {
  return art.map(([file, name, note, w, h, s]) =>
    `<li><a href="${img}${file}"><img src="${img}${file}" alt="" width="${w * s}" height="${h * s}" loading="lazy"></a>`
    + `<b>${esc(name)}</b><span>${esc(note)}</span></li>`,
  ).join("");
}

/** Social cards from static/img/og/, each with the square a chat app
 * might cut from it. */
export function cardList(img: string, cards: [string, string, string][]): string {
  return cards.map(([file, name, used]) =>
    `<li><a href="${img}og/${file}"><img src="${img}og/${file}" alt="The ${esc(name)} social card" width="1200" height="630" loading="lazy"></a>`
    + `<span class="og-crop" aria-hidden="true"><img src="${img}og/${file}" alt="" loading="lazy"></span>`
    + `<b>${esc(name)}</b><span>${esc(used)}</span></li>`,
  ).join("");
}

export function buildBrandArt(prefix: string): string {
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
export function pyRound(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** A game's core/palette.gd as hex, so the kit's swatches are the game's
 * own colors and can't drift from them. */
export function godotPalette(game: string): Record<string, string> {
  const text = read(join(game, "core", "palette.gd"));
  const out: Record<string, string> = {};
  for (const m of text.matchAll(/const (\w+) := Color\(([\d.]+), ([\d.]+), ([\d.]+)/g)) {
    out[m[1]] = "#" + m.slice(2).map((v) => pyRound(parseFloat(v) * 255).toString(16).padStart(2, "0")).join("");
  }
  return out;
}

/** A trailer's YouTube thumbnail, in a row of social cards. */
export function thumbItem(src: string, alt: string): string {
  return `<li><a href="${src}"><img src="${src}" alt="${esc(alt)}" width="1920" height="1080" loading="lazy"></a>`
    + "<b>Trailer thumbnail</b><span>The YouTube video, and the page's trailer</span></li>";
}

export function buildBrandLaunch(prefix: string): string {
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
export const LIMITS: Record<string, number> = { X: 280, Bluesky: 300 };

export function postLength(platform: string, text: string): number {
  if (platform === "X") return len(text.replace(/https?:\/\/\S+/g, "x".repeat(23)));
  return len(text);
}

export function launchPost(platform: string, when: string, title: string, posts: Post[], tips: string): string {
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
