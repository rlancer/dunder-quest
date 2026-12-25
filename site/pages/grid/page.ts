// Grid Designs' page at /grid/, its play page's tags, and its trailer's facts
// and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, GRID, GRID_TRAILER_ID, Json, REPO, RESUME_JS, SITE_URL, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const GD_THUMB_ALT = GAMES.grid.trailer.thumbAlt;
export const GD_CHAPTERS = "0:00 How hard can it be?\n0:25 Write the rule\n0:36 Over budget\n0:47 Near misses and the grid";
export const GD_YOUTUBE_TITLE = "Grid Designs – Learn CSS Flexbox and Grid on a Self-Build | Official Trailer";
export const GD_YOUTUBE_DESCRIPTION = `Every year, somebody stands in a muddy field in the rain, looks at a drawing, and says: how hard can it be?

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
export const GD_YOUTUBE_TAGS = "learn css, css tutorial, flexbox, css flexbox, css grid, flexbox tutorial, css grid tutorial, "
  + "justify-content, align-items, css layout, web development, coding game, educational game, pixel art, indie game, "
  + "godot, grid designs, dunder quest";
// Grid Designs' page at /grid/, the CSS game: a building site in the rain,
// blueprint blue and hi-vis orange, with the game's own Josefin Sans for
// headings. Its builds, Hugh's pieces to camera and the example room come
// from `grid/data/episodes.json`, the data the game plays, and every room on
// the page is real CSS on real boxes: the visitor's own browser lays them
// out, as `grid/tests/verify_css.ts` has Chrome lay out every room the game
// can show and holds the game's engine (css/css.gd) to it.
export const GD_NAME = "Grid Designs";
export const GD_ALT = GAMES.grid.ogAlt;
export const GD_DESC = "Grid Designs, a Dunder Quest game that teaches CSS flexbox and grid: a presenter in a linen jacket, five self-builds in the rain, "
  + "and a box of chips that are real CSS. display: flex, justify-content, align-items, flex-grow, flex-wrap and grid. Free in your browser.";
// Each build's screenshot, by build id.
export const GD_SHOTS: Record<number, [string, string]> = {
  1: ["hall.png", "The first build, in Hastings: a porch laid out with flex-direction: row-reverse, Hugh saying which piece isn't where the drawing has it, and the client's drawing in dashed red"],
  2: ["kitchen.png", "The second build, in Leeds: justify-content: space-between puts the fridge and the sink hard against each end, and the cooker halfway"],
  3: ["barn.png", "The third build, in Devon: align-items: flex-end puts the dresser and chest on the floor, and align-self lifts the clock to the beam"],
  4: ["warehouse.png", "The fourth build, in Bristol: four frames wrapped onto two rows with flex-wrap, a gap and flex-grow"],
  5: ["glassbox.png", "The last build, in Cornwall: a whole floor in CSS grid, the stairs two rows tall and the deck two columns wide"],
};
// The cast, in the order the page shows them, with their portraits.
export const GD_CAST: [string, string, string][] = [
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

export type GdRoom = { name: string; w: number; h: number; style?: Record<string, string> };
export type GdItem = { name: string; w?: number; h?: number; style?: Record<string, string> };

/** A chip as its selector (the room's if none), property and value: `.sofa flex-grow: 1`. */
export function gdChip(chip: string): { sel: string; prop: string; value: string } {
  const m = /^\.([\w-]+) (.*)$/.exec(chip);
  const decl = m ? m[2] : chip;
  const at = decl.indexOf(": ");
  return { sel: m ? m[1] : "", prop: decl.slice(0, at), value: decl.slice(at + 2) };
}

/** The stylesheet as the game writes it (css/css.gd's `stylesheet`): a rule for the
 * room and each class of furniture, what it's given and then each chip, the
 * chips marked. */
export function gdRules(room: GdRoom, items: GdItem[], chips: string[]): { name: string; decls: [string, string, boolean][] }[] {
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
export function gdSheet(room: GdRoom, items: GdItem[], chips: string[]): string {
  return gdRules(room, items, chips).map(({ name, decls }) => (decls.length === 0 ? `.${esc(name)} { }`
    : `.${esc(name)} {\n${decls.map(([p, v, on]) => (on ? `  <b>${esc(p)}: ${esc(v)};</b>` : `  ${esc(p)}: ${esc(v)};`)).join("\n")}\n}`)).join("\n");
}

/** A room for the browser to lay out: real boxes, and the same stylesheet,
 * scoped to this room. The chips' rules apply while the switch beside it is
 * on (:has), so turning it off shows the room without them. Labels sit
 * absolutely in each box, so they take no part in its size. */
export let gdRooms = 0;
export function gdLive(room: GdRoom, items: GdItem[], chips: string[], label: string): { html: string; css: string } {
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
export function tagGridPage(index: string): void {
  const desc = "Play Grid Designs, the Dunder Quest game that teaches CSS flexbox and grid, right in your browser.";
  tagGamePage(index, `Play ${GD_NAME} · Dunder Quest`, desc, "grid/play/", "grid.png", GD_ALT, "grid");
}

/** A chip on the table, its stripe the colour of what it sets. */
export function gdChipHtml(chip: string, on: boolean): string {
  const c = gdChip(chip);
  const kind = c.sel ? "i" : c.prop === "display" ? "d" : c.prop.startsWith("grid") ? "g" : c.prop === "gap" ? "s" : "f";
  return `<span class="gd-chip gd-chip-${kind}${on ? " gd-chip-on" : ""}">${esc(chip)}</span>`;
}

export function buildGrid(prefix: string): string {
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

export function gdPage(body: string, rooms: string, prefix: string): string {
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
  <nav aria-label="${GD_NAME}"><a href="#how">How it plays</a><a href="#builds">The builds</a><a href="#real">Real CSS</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="gd-btn gd-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="gd-foot">
  <p>Grid Designs. Five builds, a box of chips, and the rain.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("grid", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/grid">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}shorts/">Shorts</a> · <a href="${prefix}club/?from=foot-grid">Dunder Club</a> · <a href="${prefix}feedback/?game=grid">Feedback</a></p>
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
