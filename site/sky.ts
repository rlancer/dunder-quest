// The sky behind the site's pages, and the little arcade things around it:
// pixel art drawn here as grids of letters, turned into SVG by site/build.ts
// (static/img/sky/), and the layer of clouds, stars, birds and a moon that
// page() puts behind every page that wears the dusk colours. Every picture is
// original: a cloud, a star, a coin and a cursor are everybody's.
//
// A grid is rows of letters; "." is empty and every other letter is a colour
// from the picture's palette. A run of one colour along a row is one <rect>.

type Art = { rows: string[]; colors: Record<string, string> };

/** Pixel art as an SVG, `scale` CSS pixels to a pixel, crisp at any zoom. */
export function pixelSvg({ rows, colors }: Art, scale = 1): string {
  const width = Math.max(...rows.map((row) => row.length));
  let rects = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      if (c !== ".") rects += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${colors[c]}"/>`;
      x = end;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${rows.length * scale}" viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges">${rects}</svg>\n`;
}

/** Several grids side by side, as frames of one sprite sheet. */
function sheet(frames: string[][]): string[] {
  return frames[0].map((_, y) => frames.map((frame) => frame[y]).join(""));
}

// Dusk clouds: lit from above by the last of the sun, with a warm rim underneath.
const CLOUD = { h: "#5d6299", b: "#454b86", s: "#383d72", r: "#7a5585" };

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

// A gull, wings up and wings down.
const BIRD = sheet([
  [".k.....k.", "k.k...k.k", "...k.k...", "....k...."],
  [".........", "...k.k...", ".kk.k.kk.", "k.......k"],
]);

// A coin turning: face, three-quarter, edge, three-quarter the other way.
const COIN_FACE = ["..oooo..", ".ohhggo.", "ohhggggo", "ohggggso", "ohggggso", "ogggggso", ".oggsso.", "..oooo.."];
const COIN_TURN = ["...oo...", "..ohgo..", ".ohggso.", ".ohggso.", ".ohggso.", ".ohggso.", "..ogso..", "...oo..."];
const COIN_EDGE = ["...oo...", "...ho...", "...ho...", "...ho...", "...ho...", "...ho...", "...ho...", "...oo..."];
const COIN = sheet([COIN_FACE, COIN_TURN, COIN_EDGE, COIN_TURN.map((row) => [...row].reverse().join(""))]);

// The pointer, as an old desktop drew it, and its hand for links.
const ARROW = [
  "k........", "kk.......", "kwk......", "kwwk.....", "kwwwk....", "kwwwwk...", "kwwwwwk..",
  "kwwwwwwk.", "kwwwkkkkk", "kwkkwk...", "kk..kwk..", "k....kwk.", "......kk.",
];
const HAND = [
  "...kk.........", "..kwwk........", "..kwwk........", "..kwwk........", "..kwwkkk......", "..kwwkwwkkk...",
  "..kwwkwwkwwkk.", "kkkwwkwwkwwkwk", "kwkwwwwwwwwkwk", "kwwkwwwwwwwwwk", ".kwwwwwwwwwwwk", "..kwwwwwwwwwk.",
  "...kwwwwwwwwk.", "....kkkkkkkk..",
];

// The ground along the top of the footer: grass, tufts, a flower now and then.
const GROUND = [
  "....f...........t.......",
  "...fyf..t......tgt...t..",
  "..t.fg.tgt..t..gGg..tg.t",
  "gGggGgggGggggGgggggGgggG",
  "GGGGGGGGGGGGGGGGGGGGGGGG",
  "dDddddDdddddddDddddddDdd",
  "ddddddddddDddddddddddddd",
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

/** Every picture the sky and the arcade use, by file name under static/img/sky/. */
export const SKY_ART: Record<string, string> = {
  "cloud_big.svg": pixelSvg({ rows: CLOUD_BIG, colors: CLOUD }),
  "cloud_mid.svg": pixelSvg({ rows: CLOUD_MID, colors: CLOUD }),
  "cloud_puff.svg": pixelSvg({ rows: CLOUD_PUFF, colors: CLOUD }),
  "star.svg": pixelSvg({ rows: STAR, colors: { w: "#b0a9d0", y: "#fff4d6" } }),
  "bird.svg": pixelSvg({ rows: BIRD, colors: { k: "#15122a" } }),
  "moon.svg": pixelSvg({ rows: moon(), colors: { m: "#f4e4c4", c: "#d9c7a4" } }),
  "coin.svg": pixelSvg({ rows: COIN, colors: { o: "#9a5f12", h: "#ffe08a", g: "#f2b544", s: "#d18a2a" } }),
  "cursor.svg": pixelSvg({ rows: ARROW, colors: { k: "#15122a", w: "#fff8e8" } }, 2),
  "hand.svg": pixelSvg({ rows: HAND, colors: { k: "#15122a", w: "#fff8e8" } }, 2),
  "ground.svg": pixelSvg({ rows: GROUND, colors: { g: "#3f8a4e", G: "#2f6b3c", t: "#7be08a", f: "#ff8a3d", y: "#ffe08a", d: "#4a2e22", D: "#5e3b2b" } }),
};

/** A seeded shuffle of numbers, so the sky is the same on every build and every page. */
function random(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

const pct = (n: number) => `${(n * 100).toFixed(1)}`;

/** The layer behind a page: decoration only, hidden from readers, and it never takes the pointer.
 * style.css moves it; under reduced motion everything stands where it is put here. */
export function skyHtml(): string {
  const rand = random(1975);
  let html = "";
  // Stars, thicker towards the top of the screen. The bright ones keep to the edges, out
  // from behind the text (a page's column is 1100px at most); the rest are small and dim.
  // The later ones are dropped on a phone.
  for (let i = 0; i < 36; i++) {
    const bright = i % 3 === 0;
    const x = !bright ? rand() : rand() < 0.5 ? rand() * 0.13 : 0.87 + rand() * 0.13;
    const y = rand() ** 1.6 * 0.85;
    html += `<i class="star${bright ? "" : " dim"}" style="left:${pct(x)}%;top:${pct(y)}%;--tw:${(2.4 + rand() * 3).toFixed(1)}s;--twd:-${(rand() * 5).toFixed(1)}s"></i>`;
  }
  // Clouds in three bands: small and slow far off, big and quicker close up.
  const clouds: [string, number, number, number][] = [
    // kind, how many, seconds to cross, pixels to a pixel
    ["puff", 4, 260, 3], ["mid", 4, 190, 4], ["big", 3, 140, 5],
  ];
  for (const [kind, count, cross, scale] of clouds) {
    for (let i = 0; i < count; i++) {
      const at = (i + rand() * 0.6) / count; // spread along the crossing, so they never bunch
      html += `<i class="cloud cloud-${kind}" style="--x:${pct(at)}vw;top:${pct(0.04 + rand() * 0.82)}%;--s:${scale};--dur:${cross}s;--d:-${(at * cross).toFixed(0)}s"></i>`;
    }
  }
  html += '<i class="moon"></i><i class="shoot"></i>';
  html += '<span class="flock"><i class="bird"></i><i class="bird"></i><i class="bird"></i></span>';
  return `<div class="sky" aria-hidden="true">${html}</div>`;
}
