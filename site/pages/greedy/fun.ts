// The Good, the Bad and the Greedy's page: the edge of Backslash Ridge at
// sundown, in a strip of its own under the hero. Nothing else is in that
// strip, so nothing here can cover text, a link or a button.
//
// - Tumbleweeds blow through now and then. Run the mouse into one and it's
//   kicked the way the mouse was going; click or tap one and it hops.
// - Click the lone cloud and it stops to rain on the saguaro, which flowers
//   (a bloom a shower, three at most).
// - Two vultures circle over the desert. Leave the mouse still in the strip
//   and they come over and circle it, hopefully.
// - The ridge shimmers in the heat, and the pointer is a sheriff's star.
//
// Under reduced motion nothing moves: a tumbleweed rests by the cactus, the
// vultures stay away, and the cloud's rain is just the flowers.

import { calm, mouse } from "../shared/page.ts";
import { pixelUrl, sheet, type Art } from "../shared/pixel.ts";

// --- Drawing ---------------------------------------------------------------

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill("."));

/** A block of "g"; `round` leaves its top corners (or all four) empty, so shapes come out rounded. */
function fill(g: Grid, x: number, y: number, w: number, h: number, round: "top" | "all" | "" = "") {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const corner = (i === x || i === x + w - 1) && (j === y || (round === "all" && j === y + h - 1));
    if (!(round && corner)) g[j][i] = "g";
  }
}

/** Light one side of every body of "g" (l) and shadow the other (d), with an outline (k) if asked. */
function shade(g: Grid, lit: "left" | "top", outline: boolean): string[] {
  const at = (x: number, y: number) => g[y]?.[x] ?? ".";
  const [lx, ly] = lit === "left" ? [-1, 0] : [0, -1];
  return g.map((row, y) => row.map((c, x) => {
    if (c === "g") return at(x + lx, y + ly) === "." ? "l" : at(x - lx, y - ly) === "." ? "d" : "g";
    if (outline && c === "." && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) === "g")) return "k";
    return c;
  }).join(""));
}

/** The same pixel noise every time for the same numbers. */
const noise = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
};

const STAR: Art = {
  rows: [
    "......o......",
    ".....oyo.....",
    ".....oyo.....",
    "....oyyyo....",
    "ooooywyyyoooo",
    "oyyywyyyyyyyo",
    ".oyyyyyyyyyo.",
    "..oyyyyyyyo..",
    "...oyyyyyo...",
    "..oyyyoyyyo..",
    "..oyyo.oyyo..",
    ".oyo.....oyo.",
    ".oo.......oo.",
  ],
  colors: { o: "#4a2a0c", y: "#e8a13a", w: "#fff1b8" },
};

function saguaro(): Art {
  const g = grid(19, 34);
  fill(g, 7, 1, 5, 33, "top");     // trunk
  fill(g, 2, 7, 3, 10, "top");     // left arm
  fill(g, 2, 14, 6, 3);            // and its elbow
  fill(g, 14, 11, 3, 10, "top");   // right arm
  fill(g, 11, 18, 6, 3);
  g[16][2] = g[20][16] = ".";
  const rows = shade(g, "left", true).map((row, y) => y > 2 && row[9] === "g" ? row.slice(0, 9) + "m" + row.slice(10) : row);
  return { rows, colors: { k: "#1b3320", d: "#2c5a33", g: "#3f7a45", m: "#33683a", l: "#6aa860" } };
}
const BLOOM: Art = { rows: ["p.p.p", "ppypp", ".ppp."], colors: { p: "#ff7aa8", y: "#ffd46b" } };
/** Where the blooms go, in the cactus's pixels: the trunk's top, then each arm's. */
const BLOOMS = [[9, 1], [3, 7], [15, 11]];

function cloud(rain: boolean): Art {
  const g = grid(26, 10);
  fill(g, 1, 4, 24, 5, "all");
  fill(g, 4, 2, 8, 3, "all");
  fill(g, 10, 0, 9, 5, "all");
  fill(g, 17, 2, 6, 3, "all");
  const colors = rain ? { l: "#a99bb8", g: "#7f7092", d: "#574a6b" } : { l: "#ffe9d6", g: "#f5c4b0", d: "#c98a8f" };
  return { rows: shade(g, "top", false), colors };
}

function tumbleweed(seed: number): Art {
  const rows: string[] = [];
  for (let y = 0; y < 15; y++) {
    let row = "";
    for (let x = 0; x < 15; x++) {
      const r = Math.hypot(x - 7, y - 7), n = noise(x, y, seed);
      const strand = Math.abs(r - 3) < 0.6 || Math.abs(r - 5.5) < 0.6 || Math.abs(r - 7) < 0.5;
      const on = r < 7.4 && ((strand && n < 0.8) || n < 0.22);
      row += !on ? "." : n < 0.18 ? "b" : n > 0.7 ? "c" : "a";
    }
    rows.push(row);
  }
  return { rows, colors: { a: "#c9a062", b: "#8a6436", c: "#f0d49a" } };
}

// Wings level, then a flap; facing right.
const VULTURE: Art = {
  rows: sheet([
    ["k..............k", ".kk..........kk.", "..kkk......kkk..", "...kkkkkkkkkkrw.", "....kkkkkkk.....", "...kk..........."],
    ["................", "................", "...kkkkkkkkkkrw.", "..kkk.kkkkk.....", ".kk.........kk..", "k.............k."],
  ]),
  colors: { k: "#1d1418", r: "#b8483e", w: "#e6d3a8" },
};

function sun(): Art {
  const rows: string[] = [];
  for (let y = 0; y < 32; y++) {
    let row = "";
    for (let x = 0; x < 32; x++) {
      const inside = Math.hypot(x - 15.5, y - 15.5) < 15.6;
      const stripe = y >= 17 && (y - 17) % 4 === 3; // the old sunset stripes
      row += !inside || stripe ? "." : y < 10 ? "a" : y < 17 ? "b" : "c";
    }
    rows.push(row);
  }
  return { rows, colors: { a: "#ffe08a", b: "#ffb347", c: "#f47a3a" } };
}

/** A skyline of mesas, `w` pixels wide and `h` tall, from [middle, flat top, height] each. */
function ridge(w: number, h: number, mesas: number[][], base: (x: number) => number, color: string, spire?: number): Art {
  const tall = Array.from({ length: w }, (_, x) => Math.max(base(x), ...mesas.map(([at, top, height]) =>
    height - Math.max(0, Math.abs(x - at) - top / 2) * 2)));
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = "";
    for (let x = 0; x < w; x++) {
      // The ridge the town is named for leans like a backslash.
      const leaning = spire !== undefined && x >= spire + Math.floor(y * 0.45) && x < spire + Math.floor(y * 0.45) + 6;
      row += leaning || y >= h - tall[x] ? "m" : ".";
    }
    rows.push(row);
  }
  return { rows, colors: { m: color } };
}

// --- The strip -------------------------------------------------------------

const hero = document.querySelector(".gr-hero");
const strip = document.createElement("div");
strip.className = "grf";
strip.setAttribute("aria-hidden", "true");
const far = ridge(520, 26, [[40, 30, 12], [120, 10, 18], [300, 50, 10], [420, 16, 15], [500, 20, 9]],
  (x) => 2 + Math.round(Math.sin(x / 17) * 1.5 + 1.5), "#4a2448", 186);
const near = ridge(520, 16, [[90, 8, 12], [260, 4, 9], [440, 14, 13]], (x) => 1 + Math.round(Math.sin(x / 9) + 1), "#2c1520");
const vars: Record<string, string> = {
  "--grf-far": `url("${pixelUrl(far)}")`, "--grf-near": `url("${pixelUrl(near)}")`,
  "--grf-sun": `url("${pixelUrl(sun())}")`, "--grf-cactus": `url("${pixelUrl(saguaro())}")`,
  "--grf-bloom": `url("${pixelUrl(BLOOM)}")`, "--grf-cloud": `url("${pixelUrl(cloud(false))}")`,
  "--grf-rain": `url("${pixelUrl(cloud(true))}")`, "--grf-vulture": `url("${pixelUrl(VULTURE)}")`,
  "--grf-weed": `url("${pixelUrl(tumbleweed(1))}")`,
};
for (const [name, value] of Object.entries(vars)) strip.style.setProperty(name, value);
const blooms = BLOOMS.map(([x, y]) => `<i class="grf-bloom" style="left:${((x - 2) / 19) * 100}%;top:${((y - 3) / 34) * 100}%"></i>`).join("");
const orbit = (r: number, t: number, d: number) =>
  `<i class="grf-orbit" style="--r:${r}px;--t:${t}s;--d:${d}s"><i class="grf-orbit-y"><i class="grf-vulture"></i></i></i>`;
strip.innerHTML = `
<svg class="grf-defs" width="0" height="0"><filter id="grf-heat" x="0" y="-20%" width="100%" height="140%">
  <feTurbulence type="turbulence" baseFrequency="0.012 0.2" numOctaves="1" seed="4">
    <animate attributeName="baseFrequency" dur="5s" values="0.012 0.2;0.014 0.26;0.012 0.2" repeatCount="indefinite"/>
  </feTurbulence>
  <feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/>
</filter></svg>
<div class="grf-glow"></div>
<div class="grf-far"><i class="grf-sun"></i><i class="grf-mesa"></i></div>
<div class="grf-near"></div>
<div class="grf-flock">${orbit(64, 11, 0)}${orbit(40, 8, -5)}</div>
<i class="grf-cloud"></i>
<i class="grf-cactus">${blooms}</i>
<i class="grf-rest"></i>
<div class="grf-ground"></div>`;
if (hero) hero.after(strip);

const cactus = strip.querySelector<HTMLElement>(".grf-cactus")!;
const cloudEl = strip.querySelector<HTMLElement>(".grf-cloud")!;
const flock = strip.querySelector<HTMLElement>(".grf-flock")!;
const defs = strip.querySelector<SVGSVGElement>(".grf-defs")!;
const weedArt = [1, 2, 3].map((seed) => `url("${pixelUrl(tumbleweed(seed))}")`);

if (mouse.matches) document.body.style.cursor = `url("${pixelUrl(STAR, 2)}") 13 12, auto`;

let width = 0, ground = 0; // the strip's width, and how far down its ground is
const measure = () => {
  width = strip.clientWidth;
  ground = strip.clientHeight - (strip.querySelector<HTMLElement>(".grf-ground")?.offsetHeight ?? 0);
};
measure();
addEventListener("resize", measure, { passive: true });

// Only busy while it can be seen.
let seen = false;
const awake = () => seen && !document.hidden;
const wake = () => {
  strip.classList.toggle("is-away", !awake());
  if (awake()) defs.unpauseAnimations(); else defs.pauseAnimations();
  if (awake()) later();
};
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(strip);
document.addEventListener("visibilitychange", wake);

// --- Tumbleweeds -----------------------------------------------------------

type Weed = { el: HTMLElement; ball: HTMLElement; x: number; y: number; vx: number; vy: number; wind: number; turn: number; kicked: number };
const weeds: Weed[] = [];
const SIZE = 30, GRAVITY = 900;
let running = false, last = 0, spawning = 0;

function blow(): void {
  if (weeds.length >= (width < 600 ? 1 : 2)) return;
  const dir = Math.random() < 0.7 ? 1 : -1; // mostly blowing east, out of town
  const el = document.createElement("i");
  el.className = "grf-weed";
  const ball = document.createElement("i");
  ball.style.backgroundImage = weedArt[Math.floor(Math.random() * 3)];
  el.append(ball);
  el.style.top = `${ground - SIZE}px`;
  strip.append(el);
  const wind = dir * (70 + Math.random() * 50);
  const weed: Weed = { el, ball, x: dir > 0 ? -SIZE : width, y: 0, vx: wind, vy: 0, wind, turn: 0, kicked: 0 };
  el.addEventListener("pointerdown", (event) => hop(weed, event.clientX - strip.getBoundingClientRect().left));
  weeds.push(weed);
  roll();
}

function hop(weed: Weed, from: number): void {
  if (calm.matches) return;
  weed.vy = 420;
  weed.vx += (from < weed.x + SIZE / 2 ? 1 : -1) * 160; // away from the tap
  roll();
}

function roll(): void {
  if (running || calm.matches) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const w of [...weeds]) {
    w.vy -= GRAVITY * dt;
    w.y += w.vy * dt;
    if (w.y <= 0) {
      w.y = 0;
      w.vy = w.vy < -90 ? -w.vy * 0.45 : 0;
      if (Math.random() < dt * 0.9) w.vy = 90 + Math.random() * 120; // the odd bounce on a stone
    }
    w.vx += (w.wind - w.vx) * Math.min(1, dt * (w.y > 0 ? 0.25 : 1.1));
    w.x += w.vx * dt;
    w.turn += (w.vx * dt) / (SIZE / 2);
    w.el.style.translate = `${w.x.toFixed(1)}px 0`;
    w.el.style.setProperty("--up", (Math.min(w.y, 120) / 120).toFixed(2));
    w.ball.style.transform = `translateY(${(-w.y).toFixed(1)}px) rotate(${w.turn.toFixed(2)}rad)`;
    if (w.x < -SIZE * 2 || w.x > width + SIZE) {
      w.el.remove();
      weeds.splice(weeds.indexOf(w), 1);
    }
  }
  if (weeds.length && awake()) requestAnimationFrame(frame);
  else running = false;
}

/** The next tumbleweed in a while; the first soon, so a visitor sees one. */
function later(): void {
  if (spawning || calm.matches) return;
  const wait = weeds.length || last ? 9000 + Math.random() * 16000 : 1500;
  spawning = setTimeout(() => {
    spawning = 0;
    if (!awake() || calm.matches) return;
    blow();
    roll();
    later();
  }, wait);
}

// --- The mouse: kicks, and vultures that wait --------------------------------

let mx = 0, my = 0, mt = 0, mvx = 0, resting = 0;
const flockHome = () => [width * (width < 600 ? 0.62 : 0.56), 34];
const circle = (x: number, y: number) => {
  flock.style.translate = `${Math.max(70, Math.min(width - 70, x)).toFixed(0)}px ${Math.max(22, Math.min(ground - 40, y)).toFixed(0)}px`;
};
circle(...(flockHome() as [number, number]));
requestAnimationFrame(() => flock.classList.add("is-on")); // glide from now on, not on the way in
addEventListener("resize", () => circle(...(flockHome() as [number, number])), { passive: true });

strip.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches || !mouse.matches) return;
  const box = strip.getBoundingClientRect();
  const x = event.clientX - box.left, y = event.clientY - box.top, now = performance.now();
  const dt = Math.max(0.008, (now - mt) / 1000);
  mvx = mvx * 0.5 + ((x - mx) / dt) * 0.5;
  const speed = Math.abs(mvx);
  mx = x; my = y; mt = now;
  for (const w of weeds) {
    const gap = Math.hypot(w.x + SIZE / 2 - x, ground - w.y - SIZE / 2 - y);
    if (gap > SIZE * 0.75 || now - w.kicked < 300) continue;
    w.kicked = now;
    w.vx = Math.max(-700, Math.min(700, speed > 80 ? mvx * 0.8 : Math.sign(w.x + SIZE / 2 - x || 1) * 160));
    w.vy = Math.min(520, 200 + speed * 0.25);
    roll();
  }
  // Keep still a moment and the vultures take an interest.
  clearTimeout(resting);
  resting = setTimeout(() => circle(mx, my - 46), 1200);
}, { passive: true });

strip.addEventListener("pointerleave", () => {
  clearTimeout(resting);
  resting = setTimeout(() => circle(...(flockHome() as [number, number])), 2500);
});

// --- The cloud -------------------------------------------------------------

let raining = false, bloomed = 0;
cloudEl.addEventListener("click", () => {
  if (raining) return;
  const bloom = () => {
    if (bloomed < BLOOMS.length) cactus.children[bloomed++].classList.add("is-out");
  };
  if (calm.matches) { bloom(); return; }
  raining = true;
  cloudEl.classList.add("is-raining");
  const box = strip.getBoundingClientRect(), at = cloudEl.getBoundingClientRect();
  const top = at.bottom - box.top - 8;
  const drops: HTMLElement[] = [];
  for (let i = 0; i < 16; i++) {
    const drop = document.createElement("i");
    drop.className = "grf-drop";
    drop.style.left = `${(at.left - box.left + 8 + Math.random() * (at.width - 16)).toFixed(0)}px`;
    drop.style.top = `${top.toFixed(0)}px`;
    drop.style.setProperty("--fall", `${(ground - top).toFixed(0)}px`);
    drop.style.animationDelay = `${(Math.random() * 0.6).toFixed(2)}s`;
    strip.append(drop);
    drops.push(drop);
  }
  setTimeout(bloom, 1600);
  setTimeout(() => {
    for (const drop of drops) drop.remove();
    cloudEl.classList.remove("is-raining");
    raining = false;
  }, 2700);
});
