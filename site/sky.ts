// The site's small pixel pictures: the coins, the pointer, and the clouds, stars
// and weather its pages can use. Original pixel art, drawn here as grids of
// letters and turned into SVG by site/build.ts (static/img/sky/).

import { pixelSvg, sheet } from "./pages/shared/pixel.ts";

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
  "cursor.svg": pixelSvg({ rows: ARROW, colors: { k: "#0a0f45", w: "#f8f5ec" } }, 2),
  "hand.svg": pixelSvg({ rows: HAND, colors: { k: "#0a0f45", w: "#f8f5ec" } }, 2),
  "ground.svg": pixelSvg({ rows: GROUND, colors: { g: "#3f8a4e", G: "#2f6b3c", t: "#3de092", f: "#ff5636", y: "#ffc233", d: "#4a2e22", D: "#5e3b2b" } }),
};
