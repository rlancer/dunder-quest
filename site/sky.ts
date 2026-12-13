// The subtle Midnight Arcade ambient backdrop behind the site's pages:
// original pixel art drawn here as grids of letters, turned into SVG by
// site/build.ts (static/img/sky/), arranged into three parallax depth layers
// (.sky-far, .sky-mid, .sky-near) that drift gently and respond to scroll
// and mouse movement (static/arcade.ts). Everything is aria-hidden, never
// takes the pointer, keeps the center reading column calm, and stands still
// under prefers-reduced-motion.

import { pixelSvg, sheet } from "./pages/shared/pixel.ts";

// Midnight Arcade obsidian clouds: dark charcoal-slate with a whisper of warm ember underneath.
const CLOUD = { h: "#31374a", b: "#212533", s: "#171a24", r: "#4d3336" };

const CLOUD_BIG = [
  "...........hhhhh..................",
  ".........hhbbbbbhh.....hhhh.......",
  "........hbbbbbbbbbh..hhbbbbhh.....",
  "....hhhhbbbbbbbbbbbhhbbbbbbbbh....",
  "...hbbbbbbbbbbbbbbbbbbbbbbbbbbh...",
  "..hbbbbbbbbbbbbbbbbbbbbbbbbbbbbhh.",
  ".hbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbh",
  "hbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "sbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbs",
  ".ssbbbbbbbbbbbbbbbbbbbbbbbbbbbbss.",
  "...sssrrrrsssssssssrrrrrrsssssss..",
  ".....rrr...........rrrr...........",
];
const CLOUD_MID = [
  "......hhhh.............",
  "....hhbbbbhh..hhh......",
  "...hbbbbbbbbhhbbbhh....",
  ".hhbbbbbbbbbbbbbbbbh...",
  "hbbbbbbbbbbbbbbbbbbbhh.",
  "bbbbbbbbbbbbbbbbbbbbbbh",
  "sbbbbbbbbbbbbbbbbbbbbbs",
  ".sssrrrssssssssrrrsss..",
];
const CLOUD_PUFF = [
  "....hhh.......",
  "..hhbbbhhhh...",
  ".hbbbbbbbbbh..",
  "hbbbbbbbbbbbhh",
  "sbbbbbbbbbbbbs",
  ".ssrrrsssrrss.",
];

// A star that twinkles: a plus, then a dot (the two frames of its sheet).
const STAR = sheet([
  ["..w..", ".wyw.", "wyyyw", ".wyw.", "..w.."],
  [".....", "..w..", ".wyw.", "..w..", "....."],
]);

// A gull silhouette, wings up and wings down.
const BIRD = sheet([
  [".k.....k.", "k.k...k.k", "...k.k...", "....k...."],
  [".........", "...k.k...", ".kk.k.kk.", "k.......k"],
]);

// A coin turning: face, three-quarter, edge, three-quarter the other way.
const COIN_FACE = ["..oooo..", ".ohhggo.", "ohhggggo", "ohggggso", "ohggggso", "ogggggso", ".oggsso.", "..oooo.."];
const COIN_TURN = ["...oo...", "..ohgo..", ".ohggso.", ".ohggso.", ".ohggso.", ".ohggso.", "..ogso..", "...oo..."];
const COIN_EDGE = ["...oo...", "...ho...", "...ho...", "...ho...", "...ho...", "...ho...", "...ho...", "...oo..."];
const COIN = sheet([COIN_FACE, COIN_TURN, COIN_EDGE, COIN_TURN.map((row) => [...row].reverse().join(""))]);

// Subtle original arcade charms for the outer parallax margins.
const GEM = [
  "...cc...",
  "..chhc..",
  ".chbbhc.",
  "chbbbbsc",
  ".cbbbs..",
  "..cbs...",
  "...s....",
];
const SPARK = [
  "...y...",
  "...y...",
  "..ywy..",
  "yywwwyy",
  "..ywy..",
  "...y...",
  "...y...",
];
const HEART = [
  ".rr.rr.",
  "rhhrrtr",
  "rhrrrrr",
  "rrrrrrt",
  ".rrrrt.",
  "..rrt..",
  "...t...",
];

// Kept for SKY_ART compatibility with build/sky assets.
const ARROW = [
  "k........", "kk.......", "kwk......", "kwwk.....", "kwwwk....", "kwwwwk...", "kwwwwwk..",
  "kwwwwwwk.", "kwwwkkkkk", "kwkkwk...", "kk..kwk..", "k....kwk.", "......kk.",
];
const HAND = [
  "...kk.........", "..kwwk........", "..kwwk........", "..kwwk........", "..kwwkkk......", "..kwwkwwkkk...",
  "..kwwkwwkwwkk.", "kkkwwkwwkwwkwk", "kwkwwwwwwwwkwk", "kwwkwwwwwwwwwk", ".kwwwwwwwwwwwk", "..kwwwwwwwwwk.",
  "...kwwwwwwwwk.", "....kkkkkkkk..",
];
const GROUND = [
  "....f...........t.......",
  "...fyf..t......tgt...t..",
  "..t.fg.tgt..t..gGg..tg.t",
  "gGggGgggGggggGgggggGgggG",
  "GGGGGGGGGGGGGGGGGGGGGGGG",
  "dDddddDdddddddDddddddDdd",
  "ddddddddddDddddddddddddd",
];
const BOLT = [
  "....wyy", "...wyy.", "...wy..", "..wyy..", "..wy...", ".wyyyyy", "....wy.", "...wy..", "...y...", "..wy...", "..y....", ".y.....",
];

/** A crescent moon, worked out rather than drawn: a disc, less a disc further right. */
function moon(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < 14; y++) {
    let row = "";
    for (let x = 0; x < 14; x++) {
      const lit = (x - 6.5) ** 2 + (y - 6.5) ** 2 < 42;
      const bite = (x - 10) ** 2 + (y - 5) ** 2 < 36;
      const crater = (x - 3) ** 2 + (y - 8) ** 2 < 2;
      row += !lit || bite ? "." : crater ? "c" : "m";
    }
    rows.push(row);
  }
  return rows;
}

/** Every picture the ambient sky and arcade easter eggs use, under static/img/sky/. */
export const SKY_ART: Record<string, string> = {
  "cloud_big.svg": pixelSvg({ rows: CLOUD_BIG, colors: CLOUD }),
  "cloud_mid.svg": pixelSvg({ rows: CLOUD_MID, colors: CLOUD }),
  "cloud_puff.svg": pixelSvg({ rows: CLOUD_PUFF, colors: CLOUD }),
  "star.svg": pixelSvg({ rows: STAR, colors: { w: "#8991a3", y: "#ffc233" } }),
  "star_mint.svg": pixelSvg({ rows: STAR, colors: { w: "#58b8ff", y: "#3de092" } }),
  "gem.svg": pixelSvg({ rows: GEM, colors: { c: "#1e4b7a", h: "#c4ecff", b: "#58b8ff", s: "#2b7cc4" } }),
  "spark.svg": pixelSvg({ rows: SPARK, colors: { w: "#fff6d6", y: "#ffc233" } }),
  "heart.svg": pixelSvg({ rows: HEART, colors: { r: "#ff5636", h: "#ffa694", t: "#a82a17" } }),
  "bird.svg": pixelSvg({ rows: BIRD, colors: { k: "#3b4257" } }),
  "moon.svg": pixelSvg({ rows: moon(), colors: { m: "#f8f5ec", c: "#c2bbae" } }),
  "bolt.svg": pixelSvg({ rows: BOLT, colors: { w: "#fff6d6", y: "#ffc233" } }),
  "coin.svg": pixelSvg({ rows: COIN, colors: { o: "#9a5f12", h: "#ffe08a", g: "#ffc233", s: "#d98a1c" } }),
  "cursor.svg": pixelSvg({ rows: ARROW, colors: { k: "#111216", w: "#f8f5ec" } }, 2),
  "hand.svg": pixelSvg({ rows: HAND, colors: { k: "#111216", w: "#f8f5ec" } }, 2),
  "ground.svg": pixelSvg({ rows: GROUND, colors: { g: "#3f8a4e", G: "#2f6b3c", t: "#3de092", f: "#ff5636", y: "#ffc233", d: "#4a2e22", D: "#5e3b2b" } }),
};

/** A seeded shuffle of numbers, so the sky is deterministic on every build and every page. */
function random(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

const pct = (n: number) => `${(n * 100).toFixed(1)}`;

/** Three-layer subtle Midnight Arcade parallax backdrop:
 *  - sky-far:  distant twinkling stars, crescent moon, occasional shooting star
 *  - sky-mid:  slow drifting obsidian clouds (clickable for rain/lightning) & distant gulls
 *  - sky-near: floating pixel charms, code glyphs and fireflies kept strictly in the outer margins */
export function skyHtml(): string {
  const rand = random(1975);
  let far = "";
  let mid = "";
  let near = "";

  // Far layer: twinkling stars — bright ones hug the outer margins so the reading column stays serene.
  for (let i = 0; i < 38; i++) {
    const bright = i % 3 === 0;
    const mint = i % 7 === 0;
    const x = !bright ? rand() : rand() < 0.5 ? 0.015 + rand() * 0.12 : 0.865 + rand() * 0.12;
    const y = rand() ** 1.4 * 0.92;
    const cls = `star${bright ? "" : " dim"}${mint ? " is-mint" : ""}`;
    far += `<i class="${cls}" style="left:${pct(x)}%;top:${pct(y)}%;--tw:${(2.6 + rand() * 3.2).toFixed(1)}s;--twd:-${(rand() * 5).toFixed(1)}s"></i>`;
  }
  far += '<i class="moon"></i><i class="shoot"></i><i class="shoot shoot-2"></i>';

  // Mid layer: slow obsidian pixel clouds across three altitude bands + occasional distant flock.
  const clouds: [string, number, number, number][] = [
    ["puff", 3, 290, 3],
    ["mid", 3, 215, 4],
    ["big", 2, 165, 5],
  ];
  for (const [kind, count, cross, scale] of clouds) {
    for (let i = 0; i < count; i++) {
      const at = (i + 0.15 + rand() * 0.55) / count;
      mid += `<i class="cloud cloud-${kind}" style="--x:${pct(at)}vw;top:${pct(0.06 + rand() * 0.78)}%;--s:${scale};--dur:${cross}s;--d:-${(at * cross).toFixed(0)}s"></i>`;
    }
  }
  mid += '<span class="flock"><i class="bird"></i><i class="bird"></i><i class="bird"></i></span>';

  // Near layer: whimsical margin-only floating pixel charms, code tokens, and drifting arcade fireflies.
  const charms: [string, string, number, number, number, number][] = [
    // kind, text (empty for pixel icon), left%, top%, duration(s), delay(s)
    ["gem", "", 3.4, 22, 13, -2],
    ["code", "{ }", 93.8, 28, 16, -7],
    ["spark", "", 5.2, 49, 11, -4],
    ["code", "&lt;/&gt;", 92.5, 55, 18, -9],
    ["heart", "", 3.0, 74, 15, -5],
    ["code", "&gt;&gt;", 94.6, 79, 14, -3],
    ["spark", "", 91.2, 16, 12, -8],
    ["gem", "", 6.4, 86, 17, -11],
  ];
  for (const [kind, text, left, top, dur, delay] of charms) {
    if (kind === "code") {
      near += `<span class="charm charm-code" style="left:${left}%;top:${top}%;--fd:${dur}s;--fw:${delay}s">${text}</span>`;
    } else {
      near += `<i class="charm charm-${kind}" style="left:${left}%;top:${top}%;--fd:${dur}s;--fw:${delay}s"></i>`;
    }
  }
  for (let i = 0; i < 12; i++) {
    const leftSide = i % 2 === 0;
    const x = leftSide ? 1.5 + rand() * 9.5 : 89 + rand() * 9.5;
    const y = 14 + rand() * 76;
    const mint = i % 3 === 0;
    near += `<i class="mote${mint ? " is-mint" : ""}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--md:${(10 + rand() * 10).toFixed(1)}s;--mw:-${(rand() * 14).toFixed(1)}s;--mxo:${((rand() - 0.5) * 28).toFixed(0)}px"></i>`;
  }

  return `<div class="sky" aria-hidden="true">`
    + `<div class="sky-layer sky-far">${far}</div>`
    + `<div class="sky-layer sky-mid">${mid}</div>`
    + `<div class="sky-layer sky-near">${near}</div>`
    + `</div>`;
}
