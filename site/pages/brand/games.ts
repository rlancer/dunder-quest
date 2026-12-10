// The brand kit's pages for Curb Your Oxidation, Flatmates.js and Prince of
// Versions: palettes, roles and samples.

import { join } from "node:path";
import { CURB, FLATMATES, Json, PRINCE, esc, read, rep } from "../../lib.ts";
import { Art, artList, brandPage, cardList, copyTable, godotPalette, swatchList, thumbItem } from "./kit.ts";
import { PV_DESC, PV_THUMB_ALT, pvCode } from "../prince/page.ts";
import { FLATMATES_DESC, FM_STOPS, FM_THUMB_ALT, highlightJs } from "../flatmates/page.ts";
import { CURB_CAST, CURB_DESC, CURB_THUMB_ALT, highlightRs } from "../curb/page.ts";

// Curb Your Oxidation's page of the kit: [palette.gd name, what it's for].
export const CURB_PALETTE = [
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
export const CURB_ROLES: Record<string, string> = {
  barry: "The hero", gil: "Barry's manager and best friend", sharon: "The borrow checker",
  carol: "Barry's ex-wife", lamont: "The houseguest", ted: "The neighbor with the lawnmower",
};
export const CURB_PAD_SAMPLE = 'let wine = String::from("a nice Barolo");\n'
  + "let host_gift = &wine; // a borrow, not a move\n"
  + 'println!("I brought {host_gift}.");';

export function buildBrandCurb(prefix: string): string {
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
export const FM_PALETTE = [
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

export function buildBrandFlatmates(prefix: string): string {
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
export const PV_PALETTE = [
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
export const PV_TRAILER_CARDS = ["A dagger that turns back time.", "But only to a moment you sealed.", "A seal is a git commit.",
  "The Vizier commits too.", "Real Git. Real commit ids."];
export const PV_CARD_SAMPLE = 'git status                   # what changed since the last commit\n'
  + 'git commit -am "Light the first torch"\n'
  + "git reset --hard HEAD         # throw away everything since";

export function buildBrandPrince(prefix: string): string {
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
