// Just One More JOIN's page, played with (lieutenant.css draws it, at the end):
//
// - The pointer carries a flashlight. In its circle, the clues on the floor
//   of the page show up: fingerprints, a shoe print, a coffee ring, cigar ash,
//   a dead match, and the paw prints of a basset hound who was here first.
// - A rain cloud drifts across the top of the page. Click it and it rains on
//   Los Angeles for a while.
// - Above the footer the Lieutenant stands with his cigar, and Null, his
//   basset hound, sniffs his way along the floor to wherever the pointer is.
// - Head for the top of the window as if to leave, and the Lieutenant turns
//   round: he has one more question.
//
// All of it is decoration: hidden from readers, behind the text or in the gaps
// (only the cloud takes the pointer), and nothing moves for anybody who has
// asked for less motion.

import { calm, mouse, layer } from "../shared/page.ts";
import { pixelSvg, pixelUrl, svgUrl, type Art } from "../shared/pixel.ts";

const here = (document.currentScript as HTMLScriptElement).src;
/** The game's own sprite sheets, as the home page's cameos use them: the Lieutenant in ten frames (idle, a hand out, the cigar, a finger raised, six walking), Null in five (sitting, four walking). */
const LT = new URL("../img/cameo/lt.png", here).href;
const NULL = new URL("../img/cameo/null.png", here).href;

/** What he says when he turns round at the door: one more question, never anybody else's words. */
const LINES = ["Oh, sorry. One more question.", "One more join, and I'll go.", "Before you go: my wife has a question."];

// The clues, drawn small and dusty, for the flashlight to find.
const DUST = { x: "#c4b8a6", e: "#f08033", a: "#8a7f73", b: "#6b4a2e", w: "#fce6ad", r: "#c2401c" };
const art = (rows: string[]): Art => ({ rows, colors: DUST });
const PRINT = art(["....xxxxx....", "..xx.....xx..", ".x..xxxxx..x.", "x..x.....x..x", "x.x..xxx..x.x", "x.x.x...x.x.x", "x.x.x.x.x.x.x",
  "x.x.x.x.x.x.x", "x.x.x..x..x.x", "x.x..xx..x..x", ".x.x....x..x.", ".x..xxxx..x..", "..x......x...", "...xxxxxx...."]);
const SHOE = art([".xxxx.", "xxxxxx", "xxxxxx", "xxxxxx", "xxxxxx", "xxxxxx", ".xxxx.", "..xx..", "......", ".xxxx.", "xxxxxx", "xxxxxx", ".xxxx."]);
const PAW = art([".x.x.", "x...x", "..x..", ".xxx.", ".xxx."]);
const RING = art(["....xxxx....", "..xx....xx..", ".x........x.", ".x........x.", "x..........x", "x..........x",
  "x..........x", "x..........x", ".x........x.", ".x........x.", "..xx....xx..", "....xxxx...."]);
const ASH = art(["...a..a.......", ".a..a...a.....", "a...bbbbbbbbea", "...abbbbbbbbe.", "..a..a........"]);
const MATCH = art(["wwwwwwwwwwab", "wwwwwwwwwwaa"]);

/** One tile of the floor, clues scattered over it; the page repeats it. */
function floor(): string {
  const W = 540, H = 480;
  const put: [Art, number, number][] = [
    [PRINT, 40, 50], [PRINT, 420, 300], [SHOE, 250, 30], [SHOE, 280, 80], [RING, 120, 300], [ASH, 360, 150], [MATCH, 60, 420],
    [PAW, 200, 220], [PAW, 228, 238], [PAW, 256, 222], [PAW, 284, 240], [PAW, 470, 60], [PAW, 498, 76],
  ];
  const inner = put.map(([clue, x, y]) => pixelSvg(clue, 3).replace("<svg ", `<svg x="${x}" y="${y}" `)).join("");
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" opacity="0.7">${inner}</svg>`);
}

// A rumpled rain cloud, in two moods: drifting, and raining.
const CLOUD = ["......xxxx..........", "....xxyyyyxx..xxx...", "...xyyyyyyyyxxyyyx..", ".xxyyyyyyyyyyyyyyyx.",
  "xyyyyyyyyyyyyyyyyyyx", "xyyzzyyyyyyyyzzzyyyx", ".xzzzzzzzzzzzzzzzzx.", "..xxxxxxxxxxxxxxxx.."];
const CLOUD_DRY = pixelUrl({ rows: CLOUD, colors: { x: "#4a3e48", y: "#8c7f8e", z: "#625666" } }, 3);
const CLOUD_WET = pixelUrl({ rows: CLOUD, colors: { x: "#241c22", y: "#4a3f4c", z: "#33293a" } }, 3);

const moving = () => !calm.matches;

// The flashlight, and the floor it lights.
if (mouse.matches && moving()) {
  const glow = layer("jj-torchlight", true);
  const clues = layer("jj-clues", true);
  clues.style.backgroundImage = `url("${floor()}")`;
  let x = -999, y = -999, queued = false;
  const paint = () => {
    queued = false;
    for (const el of [glow, clues]) { el.style.setProperty("--x", `${x}px`); el.style.setProperty("--y", `${y}px`); }
    clues.style.backgroundPositionY = `${-scrollY}px`; // the clues are on the page, so they scroll with it
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    x = event.clientX; y = event.clientY;
    document.body.classList.add("jj-lit");
    ask();
  }, { passive: true });
  addEventListener("scroll", ask, { passive: true });
  document.addEventListener("mouseleave", () => document.body.classList.remove("jj-lit"));
}

// The cloud, along the top of the page, and the rain it holds.
const hero = document.querySelector<HTMLElement>(".jj-hero");
if (hero) {
  const cloud = document.createElement("i");
  cloud.className = "jj-cloud";
  cloud.setAttribute("aria-hidden", "true");
  cloud.style.backgroundImage = `url("${CLOUD_DRY}")`;
  hero.append(cloud);
  if (moving()) cloud.addEventListener("click", () => rain(cloud));
}

type Drop = { x: number; y: number; v: number; l: number };
let drops: Drop[] = [], until = 0, raining = false, last = 0;
let sky: HTMLCanvasElement | null = null;

function rain(cloud: HTMLElement): void {
  until = performance.now() + 12000;
  cloud.style.backgroundImage = `url("${CLOUD_WET}")`;
  cloud.classList.add("is-raining");
  if (!sky) {
    sky = document.createElement("canvas");
    layer("jj-rain", true).append(sky);
  }
  sky.width = innerWidth;
  sky.height = innerHeight;
  if (raining) return;
  raining = true;
  last = performance.now();
  const ctx = sky.getContext("2d")!;
  const fall = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = sky!.width, h = sky!.height;
    // It comes on hard, and eases off over the last few seconds.
    const left = until - now;
    const want = left > 0 ? Math.round(Math.min(1, left / 3000) * Math.min(220, w / 6)) : 0;
    if (drops.length < want) for (let i = 0; i < 8; i++) drops.push({ x: Math.random() * (w + 200), y: -20 - Math.random() * h * 0.3, v: 700 + Math.random() * 400, l: 10 + Math.random() * 14 });
    for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.18 * dt; }
    drops = drops.filter((d) => d.y < h + 20);
    // Drops that land are replaced while it's still raining.
    while (drops.length > want && left > 0) drops.pop();
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(153, 187, 219, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of drops) { ctx.moveTo(Math.round(d.x) + 0.5, d.y); ctx.lineTo(Math.round(d.x + d.l * 0.18) + 0.5, d.y - d.l); }
    ctx.stroke();
    if ((left > 0 || drops.length) && !document.hidden) requestAnimationFrame(fall);
    else {
      // Over, or nobody's looking: it stops.
      drops = [];
      ctx.clearRect(0, 0, w, h);
      raining = false;
      cloud.style.backgroundImage = `url("${CLOUD_DRY}")`;
      cloud.classList.remove("is-raining");
    }
  };
  requestAnimationFrame(fall);
}

// The floor above the footer: the Lieutenant with his cigar, and Null.
const foot = document.querySelector<HTMLElement>(".jj-foot");
let lt: HTMLElement | null = null, dog: HTMLElement | null = null, lane: HTMLElement | null = null;
if (foot) {
  lane = document.createElement("div");
  lane.className = "jj-lane";
  lane.setAttribute("aria-hidden", "true");
  lane.innerHTML = `<i class="jj-null"></i><i class="jj-lt"><b></b><b></b><b></b></i><span class="jj-say"></span>`;
  foot.prepend(lane);
  lt = lane.querySelector(".jj-lt");
  dog = lane.querySelector(".jj-null");
  lt!.style.backgroundImage = `url("${LT}")`;
  dog!.style.backgroundImage = `url("${NULL}")`;
}

// Null follows the pointer along the floor, nose down, and sits when he gets there.
if (lane && dog && mouse.matches && moving()) {
  const pup = dog, floorEl = lane;
  let at = -1, to = 0, running = false, then = 0, px = 0;
  const walk = (now: number) => {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    const box = floorEl.getBoundingClientRect();
    if (at < 0) at = pup.getBoundingClientRect().left - box.left; // from where he was sitting
    to = Math.max(0, Math.min(box.width - pup.offsetWidth, px - box.left - pup.offsetWidth / 2));
    const gap = to - at;
    const step = Math.sign(gap) * Math.min(Math.abs(gap), 110 * dt);
    at += step;
    pup.style.translate = `${at.toFixed(1)}px 0`;
    if (step) pup.style.scale = step < 0 ? "-1 1" : "1 1";
    const going = Math.abs(gap) > 1;
    pup.classList.toggle("is-walking", going);
    if (going && !document.hidden) requestAnimationFrame(walk);
    else running = false;
  };
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    px = event.clientX;
    const box = floorEl.getBoundingClientRect();
    // Only when he can see it: the floor on screen, the pointer not far above it.
    if (box.bottom < 0 || box.top > innerHeight || event.clientY < box.top - 320) return;
    if (!running) { running = true; then = performance.now(); requestAnimationFrame(walk); }
  }, { passive: true });
}

// Heading off the top of the window, as if to leave: he turns round at the door.
let asked = -Infinity, line = 0;
let door: HTMLElement | null = null;
document.addEventListener("mouseout", (event) => {
  if (event.relatedTarget || event.clientY > 4 || !mouse.matches || !moving()) return;
  const now = performance.now();
  if (now - asked < 15000) return;
  const say = LINES[line++ % LINES.length];
  const box = lane?.getBoundingClientRect();
  if (lt && box && box.bottom > 0 && box.top < innerHeight) {
    asked = now;
    turnRound(lt, lane!.querySelector(".jj-say")!, say);
  } else if (innerWidth >= 1400) {
    asked = now;
    // In the margin, by the top of the page: he was on his way out.
    if (!door) {
      door = layer("jj-door");
      door.innerHTML = `<i class="jj-lt is-big"></i><span class="jj-say"></span>`;
      (door.firstElementChild as HTMLElement).style.backgroundImage = `url("${LT}")`;
    }
    door.classList.add("is-in");
    turnRound(door.firstElementChild as HTMLElement, door.querySelector(".jj-say")!, say);
    setTimeout(() => door?.classList.remove("is-in"), 4400);
  }
});

function turnRound(who: HTMLElement, bubble: HTMLElement, say: string): void {
  who.classList.add("is-leaving");
  setTimeout(() => {
    who.classList.remove("is-leaving");
    who.classList.add("is-asking");
    bubble.textContent = say;
    bubble.classList.add("is-on");
  }, 900);
  setTimeout(() => {
    // And back to where he was.
    who.classList.replace("is-asking", "is-returning");
    bubble.classList.remove("is-on");
  }, 4200);
  setTimeout(() => who.classList.remove("is-returning"), 5100);
}
