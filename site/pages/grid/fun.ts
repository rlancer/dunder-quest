// Grid Designs' page is a building site in the rain. Between the hero and the
// trailer it gets a plot of its own (room the page makes for it, so nothing
// there can reach text): a tower crane, a room drawn on blueprint paper, a
// hoarding with the budget on it, and a cloud, because it always rains on
// the build.
//
// - The crane's hook follows a mouse, swinging as the trolley runs along the
//   jib. There's always a piece of furniture on it.
// - Click (or tap) the plot and the crane lets go: the piece drops, lands on
//   whatever's under it and snaps to the grid, and £25k comes off the budget.
//   Go over and Big Al looks over the hoarding; fill the room and it's signed
//   off. Either way the site is cleared and the budget starts again.
// - Click the cloud and it pours, and Hugh turns up under an umbrella.
// - With a mouse, the page's empty space is drawing paper: the grid shows
//   round the pointer, with the cell under it measured and named the way CSS
//   grid would name it. The pointer is a carpenter's pencil.
//
// All of it is decoration: hidden from readers, never over text, and for
// anybody who has asked for less motion it stands still.

import { pixelUrl, type Art } from "../shared/pixel.ts";
import { calm, layer, mouse } from "../shared/page.ts";

const script = (document.currentScript as HTMLScriptElement).src;
const art = (file: string) => new URL(`../img/grid/${file}`, script).href;

// Crane steel in the page's hi-vis orange; cloud greys; site mud.
const STEEL = { L: "#ffb266", O: "#e8822a", D: "#8a4512", B: "#9fc3ea", K: "#5c6573", M: "#c9d1db" };
const MAST: Art = { colors: STEEL, rows: ["LO....OD", "LOO..OOD", "LO.OO.OD", "LO.OO.OD", "LOO..OOD", "LO....OD", "LO....OD", "LDDDDDDD"] };
const JIB: Art = { colors: STEEL, rows: ["LLLLLLLL", "O.O...O.", "O..O.O..", "O...O...", "DDDDDDDD"] };
const APEX: Art = { colors: STEEL, rows: ["...LO...", "...LO...", "..LO.O..", "..LO.O..", ".LO...O.", ".LO...O.", "LO.....O", "LO.....O", "LO.....O", "LOOOOOOD"] };
const CAB: Art = { colors: STEEL, rows: ["DDDDDDDDDD", "DOOOOOOOOD", "DOBBBBBBOD", "DOBBBBBBOD", "DOBBBBBBOD", "DOOOOOOOOD", "DDDDDDDDDD"] };
const TROLLEY: Art = { colors: STEEL, rows: [".K....K.", "DDDDDDDD", "DOOOOOOD", "DDDDDDDD", "...KK..."] };
const HOOK: Art = { colors: STEEL, rows: [".DDDD.", "DOLLOD", "DOOOOD", ".DDDD.", "..MM..", "..M...", "..M..M", "..M..M", "...MM."] };
const CLOUD: Art = {
  colors: { L: "#aab6c6", M: "#7d8a9c", D: "#5b6778" },
  rows: [
    "..........LLLLL.................",
    ".......LLLLLLLLLL....LLLL.......",
    ".....LLLLLLLLLLLLLLLLLLLLLL.....",
    "...LLLLLLLLLLLLLLLLLLLLLLLLLL...",
    "..LLLLLLLLLLLLLLLLLLLLLLLLLLLLL.",
    ".MLLLLLLLLLLLLLLLLLLLLLLLLLLLLM.",
    "MMMLLLLLLLLLLLLLLLLLLLLLLLLLLMMM",
    "MMMMMMLLLLLLLLLLLLLLLLLLLLMMMMMM",
    "MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM",
    ".MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM.",
    "..DDDDDDDDDDDDDDDDDDDDDDDDDDDD..",
  ],
};
const UMBRELLA: Art = {
  colors: { K: "#0e131a", B: "#2f5d9e", L: "#5685c9", M: "#c9d1db" },
  rows: [
    "...........KK...........", ".......KKKBLLBKKK.......", "....KKBBBBLLLLBBBBKK....", "..KBBBBBBBLLLLBBBBBBBK..",
    ".KBBBBBBBBLLLLBBBBBBBBK.", "KBBBBBBBBBLLLLBBBBBBBBBK", "KKKK.KKKK..KK..KKKK.KKKK",
    ...Array(16).fill("...........M............"),
  ],
};
const LEVEL: Art = {
  colors: { Y: "#d6a042", D: "#8a6420", K: "#0e131a", G: "#9fd4a0", B: "#eef3f8" },
  rows: ["KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK", "KYYYYYYYYYYKGGKGGKGGKYYYYYYYYYYK", "KYYYYYYYYYYKGGGGGGGGKYYYYYYYYYYK", "KDDDDDDDDDDKGGKGGKGGKDDDDDDDDDDK", "KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK"],
};
const MUD: Art = {
  colors: { T: "#6b5440", M: "#4a3a2c", D: "#3a2d22", S: "#7d6a55" },
  rows: ["TTTTTTTTTTTTTTTT", "MMMTMMMMMMMTMMMM", "MMMMMMMSMMMMMMMM", "MDMMMMMMMMMMDMMM", "MMMMMDMMMMMMMMMM", "MMSMMMMMMMMMMMSM", "MMMMMMMMMDMMMMMM", "DMMMMMMMMMMMMMMD", "MMMMMDMMMMMMMMMM"],
};
const HILLS: Art = {
  colors: { H: "#1c2633", R: "#222e3d" },
  rows: [
    "..........RRRR..........................RRR.....",
    "......RRRRHHHHRRR.................RRRRRRHHHRRR..",
    "...RRRHHHHHHHHHHHRRR.........RRRRRHHHHHHHHHHHHRR",
    "RRRHHHHHHHHHHHHHHHHHRRR...RRRHHHHHHHHHHHHHHHHHHH",
    "HHHHHHHHHHHHHHHHHHHHHHHRRRHHHHHHHHHHHHHHHHHHHHHH",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  ],
};

/** A carpenter's pencil lying corner to corner, its point at the bottom left, worked out rather than drawn. */
function pencil(): Art {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) {
      const vx = x, vy = y - 15;
      const along = (vx - vy) / Math.SQRT2, across = (vx + vy) / Math.SQRT2;
      const half = along < 6 ? 0.35 + along * 0.32 : 2.1;
      const a = Math.abs(across);
      let c = ".";
      if (along > 21 || a > half + 0.75) c = ".";
      else if (a > half - 0.25) c = "K";
      else if (along < 2.2) c = "G";
      else if (along < 6) c = "W";
      else if (along < 17) c = across < -0.5 ? "L" : "O";
      else if (along < 18.6) c = "M";
      else c = "P";
      row += c;
    }
    rows.push(row);
  }
  return { rows, colors: { K: "#0e131a", G: "#45546a", W: "#e8c89a", O: "#e8822a", L: "#ffb266", M: "#aab6c6", P: "#d98aa0" } };
}

// The pieces the game's rooms are furnished with, in tens of the game's pixels.
const PIECES: [string, number, number][] = [
  ["sofa", 6, 3], ["fridge", 4, 4], ["lamp", 2, 5], ["clock", 3, 3], ["chest", 6, 4], ["desk", 5, 4], ["bed", 5, 4], ["bin", 2, 3],
  ["sink", 4, 4], ["table", 6, 4], ["dresser", 5, 6], ["shelf", 3, 5], ["crate", 6, 4], ["boots", 4, 2], ["basket", 6, 3], ["coat", 3, 5], ["hob", 5, 4], ["jar", 4, 2],
];
const U = 15; // one of those tens on the page, as the page's pieces to camera draw them
const BUDGET = 250, COST = 25; // £k: the game's budget is £25k a chip

if (mouse.matches) document.documentElement.style.cursor = `url("${pixelUrl(pencil(), 2)}") 1 30, auto`;

// ---- The plot ----

const hero = document.querySelector(".gd-hero");
const lane = document.createElement("div");
lane.className = "gdf-lane";
lane.setAttribute("aria-hidden", "true");
lane.style.setProperty("--hills", `url("${pixelUrl(HILLS, 3)}")`);
lane.style.setProperty("--mud", `url("${pixelUrl(MUD, 2)}")`);
lane.innerHTML = `<div class="gdf-in">
  <div class="gdf-cloud"><img alt="" src="${pixelUrl(CLOUD, 3)}"><i></i><i></i><i></i><i></i><i></i></div>
  <div class="gdf-tie"></div><div class="gdf-tie gdf-tie-back"></div>
  <div class="gdf-apex" style="background-image:url('${pixelUrl(APEX, 2)}')"></div>
  <div class="gdf-mast" style="background-image:url('${pixelUrl(MAST, 2)}')"></div>
  <div class="gdf-jib" style="background-image:url('${pixelUrl(JIB, 2)}')"></div>
  <div class="gdf-weight"></div>
  <div class="gdf-cab" style="background-image:url('${pixelUrl(CAB, 2)}')"></div>
  <div class="gdf-room"></div><b class="gdf-tab">the plot</b>
  <div class="gdf-peek gdf-hugh"><img class="gdf-brolly" alt="" src="${pixelUrl(UMBRELLA, 3)}"><img alt="" src="${art("cast_hugh.png")}"></div>
  <div class="gdf-peek gdf-al"><img alt="" src="${art("cast_al.png")}"></div>
  <div class="gdf-hoard"><span>Budget</span><b></b></div>
  <div class="gdf-level"><img alt="" src="${pixelUrl(LEVEL, 2)}"><i></i></div>
  <div class="gdf-trolley" style="background-image:url('${pixelUrl(TROLLEY, 2)}')"></div>
  <div class="gdf-swing"><i class="gdf-cable"></i><i class="gdf-hook" style="background-image:url('${pixelUrl(HOOK, 2)}')"></i></div>
  <div class="gdf-stamp"></div>
</div>`;
hero?.after(lane);

const inner = lane.querySelector<HTMLElement>(".gdf-in")!;
const $ = (sel: string) => inner.querySelector<HTMLElement>(sel)!;
const [cloud, room, hoard, trolley, swing, stamp] = [".gdf-cloud", ".gdf-room", ".gdf-hoard", ".gdf-trolley", ".gdf-swing", ".gdf-stamp"].map($);
const cable = $(".gdf-cable"), hook = $(".gdf-hook"), board = hoard.querySelector("b")!;
const hugh = $(".gdf-hugh"), al = $(".gdf-al"), level = $(".gdf-level"), bubble = level.querySelector("i")!;

type Placed = { el: HTMLElement; col: number; row: number; w: number; h: number };
type Fall = { el: HTMLElement; p: Placed; dx0: number; dy0: number; dy: number; v: number };

const G = 18, JIB_Y = 30, TOP = JIB_Y + 18, HOOK_H = 18, SLING = 12; // px: the mud, the jib, where the cable leaves the trolley
let W = 0, H = 0, ground = 0, roomX = 0, cols = 0, rows = 0, minX = 0, maxX = 0, restX = 0;
let heights: number[] = [];
let placed: Placed[] = [];
let falls: Fall[] = [];
let spent = 0, busy = false, last = "";
let hanging: { el: HTMLElement; name: string; w: number; h: number } | null = null;

function makePiece(name: string, w: number, h: number): HTMLElement {
  const el = document.createElement("div");
  el.className = `gdf-piece gd-p${PIECES.findIndex((p) => p[0] === name) % 6}`;
  Object.assign(el.style, { width: `${w * U}px`, height: `${h * U}px` });
  el.innerHTML = `<span>${name}</span>`;
  return el;
}

function hookNext(): void {
  if (hanging) return; // one on the hook at a time, whoever asks
  const choice = PIECES.filter((p) => p[0] !== last && p[2] <= rows - 1);
  const [name, w, h] = choice[Math.floor(Math.random() * choice.length)];
  last = name;
  const el = makePiece(name, w, h);
  el.classList.add("gdf-hang");
  el.style.top = `${HOOK_H + SLING}px`;
  swing.append(el);
  hanging = { el, name, w, h };
  lowest = maxLength();
  len = Math.min(len, lowest);
}

function showBudget(): void {
  const left = BUDGET - spent;
  hoard.classList.toggle("is-over", left < 0);
  board.textContent = left < 0 ? "OVER" : `£${left}k`;
}

/** Puts a piece in the room for good: where it is, and how high the room now stands under it. */
function settle(p: Placed): void {
  placed.push(p);
  for (let c = p.col; c < p.col + p.w; c++) heights[c] = p.row + p.h;
}

function place(p: Placed): void {
  Object.assign(p.el.style, { left: `${roomX + p.col * U}px`, top: `${ground - (p.row + p.h) * U}px` });
}

/** Lays the site out for the width it has, and starts the room again if that changes how many columns it has. */
function layout(): void {
  W = inner.clientWidth;
  H = inner.clientHeight;
  if (W < 300) return; // not laid out (or going away): nothing to fit
  const wide = W > 700;
  ground = H - G;
  const mastX = wide ? 76 : 28, cj = wide ? 52 : 18;
  const hoardW = wide ? 124 : 84;
  const hoardX = W - 16 - hoardW;
  const from = mastX + 16 + (wide ? 44 : 14), to = hoardX - (wide ? 44 : 12);
  const width = Math.floor(Math.min(to - from, 600) / U) * U;
  roomX = Math.round(from + (to - from - width) / 2);
  const newRows = Math.min(10, Math.floor((ground - TOP - 34) / U));
  const jibEnd = roomX + width + 22;
  const box = (el: HTMLElement, x: number, y: number, w: number, h: number) =>
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  box($(".gdf-mast"), mastX, JIB_Y + 10, 16, ground - JIB_Y - 10);
  box($(".gdf-apex"), mastX, JIB_Y - 20, 16, 20);
  box($(".gdf-jib"), mastX - cj, JIB_Y, jibEnd - mastX + cj, 10);
  box($(".gdf-weight"), mastX - cj + 2, JIB_Y + 10, 22, 16);
  box($(".gdf-cab"), mastX + 16, JIB_Y + 10, 20, 14);
  box($(".gdf-tie"), mastX + 8, JIB_Y - 20, jibEnd - mastX - 8, 21);
  box($(".gdf-tie-back"), mastX - cj + 4, JIB_Y - 20, cj + 4, 21);
  box(room, roomX, ground - newRows * U, width, newRows * U);
  Object.assign($(".gdf-tab").style, { left: `${roomX - 4}px`, top: `${ground - newRows * U - 24}px` });
  box(hoard, hoardX, ground - (wide ? 96 : 72), hoardW, wide ? 96 : 72);
  box(stamp, roomX, ground - newRows * U, width, newRows * U);
  for (const peek of [hugh, al]) Object.assign(peek.style, { left: `${hoardX + hoardW / 2}px`, top: `${ground - (wide ? 96 : 72)}px` });
  level.hidden = !wide || roomX - mastX - 16 < 90;
  level.style.left = `${Math.round((mastX + 16 + roomX) / 2 - 32)}px`;
  level.style.top = `${ground - 10}px`;
  cloud.style.setProperty("--span", `${Math.max(0, W - 120)}px`);
  minX = roomX + 10;
  maxX = roomX + width - 10;
  restX = roomX + Math.min(width / 3, 160);
  if (width / U !== cols || newRows !== rows) {
    cols = width / U;
    rows = newRows;
    clearSite();
    furnish();
  }
  lowest = maxLength();
  if (!running) draw();
}

function clearSite(): void {
  for (const p of placed) p.el.remove();
  for (const f of falls) f.el.remove();
  placed = [];
  falls = [];
  heights = new Array(cols).fill(0);
  spent = 0;
  showBudget();
}

/** The room isn't empty when you arrive: a sofa and a lamp went in before the cameras did. */
function furnish(): void {
  for (const [name, w, h, col] of [["sofa", 6, 3, 1], ["lamp", 2, 5, 8]] as const) {
    if (col + w > cols || h > rows) continue;
    const p: Placed = { el: makePiece(name, w, h), col, row: 0, w, h };
    place(p);
    inner.insertBefore(p.el, trolley);
    settle(p);
    spent += COST;
  }
  showBudget();
  if (!hanging) hookNext();
}

// ---- The crane: a trolley that runs along the jib, and a hook on a pendulum under it ----

let tx = 0, vx = 0, theta = 0, omega = 0, len = 24, lowest = 60;
let px = -1, py = -1, moved = -Infinity, pending: number | null = null;
let running = false, seen = false, then = 0, restTimer = 0;
const IDLE = 5000;

function maxLength(): number {
  return Math.max(16, ground - TOP - HOOK_H - SLING - (hanging ? hanging.h * U : 0) - 4);
}

function draw(): void {
  if (!tx) tx = restX;
  trolley.style.translate = `${(tx - 8).toFixed(1)}px ${JIB_Y + 10}px`;
  swing.style.transform = `translate(${tx.toFixed(1)}px, ${TOP}px) rotate(${(-theta).toFixed(4)}rad)`;
  cable.style.height = `${len.toFixed(1)}px`;
  hook.style.top = `${len.toFixed(1)}px`;
  if (hanging) hanging.el.style.top = `${(len + HOOK_H + SLING).toFixed(1)}px`;
}

function wake(): void {
  if (running || calm.matches) return;
  clearTimeout(restTimer);
  running = true;
  then = performance.now();
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  const dt = Math.min(0.033, (now - then) / 1000);
  then = now;
  const box = inner.getBoundingClientRect();
  const awake = now - moved < IDLE;
  let want = restX, wantLen = 24;
  if (awake) {
    want = Math.max(minX, Math.min(maxX, px - box.left));
    if (py > box.top && py < box.bottom) wantLen = py - box.top - TOP - HOOK_H / 2;
  }
  if (pending !== null) want = pending;
  wantLen = Math.max(12, Math.min(lowest, wantLen));

  // Cranes move steadily: the trolley speeds up and slows down, and the hook swings from what it does.
  // No faster than it can stop in, so it never overshoots.
  const gap = want - tx;
  const vWant = Math.sign(gap) * Math.min(360, Math.abs(gap) * 4, Math.sqrt(800 * Math.abs(gap)));
  const ax = Math.max(-480, Math.min(480, (vWant - vx) * 16));
  vx += ax * dt;
  tx += vx * dt;
  len += Math.max(-240 * dt, Math.min(240 * dt, wantLen - len));
  const arm = len + HOOK_H + SLING + (hanging ? (hanging.h * U) / 2 : 0);
  omega += (-(1400 * Math.sin(theta) + ax * Math.cos(theta)) / arm - 4 * omega) * dt;
  theta = Math.max(-0.6, Math.min(0.6, theta + omega * dt));
  draw();
  // The level's bubble runs to whichever end the pointer is past, as if that end were lifted.
  const lv = level.getBoundingClientRect();
  bubble.style.translate = `${awake && !level.hidden ? Math.max(-6, Math.min(6, (px - lv.left - lv.width / 2) / 40)).toFixed(1) : 0}px 0`;
  if (pending !== null && Math.abs(tx - pending) < 6) release();

  for (const f of falls) {
    f.v += 2200 * dt;
    f.dy = Math.min(0, f.dy + f.v * dt);
    const dx = f.dy0 ? f.dx0 * (f.dy / f.dy0) : 0;
    f.el.style.translate = `${dx.toFixed(1)}px ${f.dy.toFixed(1)}px`;
    if (f.dy === 0) land(f);
  }
  falls = falls.filter((f) => f.dy < 0);

  const still = Math.abs(gap) < 0.5 && Math.abs(vx) < 1 && Math.abs(theta) < 0.006 && Math.abs(omega) < 0.04 && Math.abs(wantLen - len) < 0.5;
  if (falls.length || pending !== null || (seen && !still)) return void requestAnimationFrame(frame);
  running = false;
  // Still, but still following: come back when the pointer has been left alone long enough to go back to rest.
  if (seen && awake) restTimer = setTimeout(wake, IDLE - (now - moved) + 20);
}

/** Lets go of what's on the hook: it falls into the columns under it, onto whatever's there. */
function release(): void {
  pending = null;
  if (!hanging || busy) return;
  const { el, w, h } = hanging;
  hanging = null;
  const reach = len + HOOK_H + SLING;
  const hx = tx + reach * Math.sin(theta), hy = TOP + reach * Math.cos(theta);
  const col = Math.max(0, Math.min(cols - w, Math.round((hx - roomX) / U - w / 2)));
  let row = 0;
  for (let c = col; c < col + w; c++) row = Math.max(row, heights[c]);
  const p: Placed = { el, col, row, w, h };
  el.classList.remove("gdf-hang", "is-new");
  el.style.top = "";
  place(p);
  inner.insertBefore(el, trolley);
  settle(p);
  spent += COST;
  if (calm.matches) return landed(p);
  const top = ground - (row + h) * U;
  const dy0 = Math.min(-12, hy - top);
  const dx0 = hx - (w * U) / 2 - (roomX + col * U);
  el.style.translate = `${dx0}px ${dy0}px`;
  falls.push({ el, p, dx0, dy0, dy: dy0, v: 0 });
  wake();
}

function land(f: Fall): void {
  f.el.style.translate = "";
  f.el.classList.add("is-landed");
  const tag = document.createElement("i");
  tag.className = "gdf-tag";
  tag.textContent = `−£${COST}k`;
  tag.style.left = `${roomX + (f.p.col + f.p.w / 2) * U}px`;
  tag.style.top = `${ground - (f.p.row + f.p.h) * U}px`;
  inner.append(tag);
  tag.addEventListener("animationend", () => tag.remove());
  landed(f.p);
}

/** What the site makes of the piece that just went in: the room's full, the money's gone, or there's another to hook. */
function landed(p: Placed): void {
  showBudget();
  if (p.row + p.h > rows) wrapUp("Signed off");
  else if (spent > BUDGET) wrapUp("Over budget");
  else setTimeout(hookNext, calm.matches ? 300 : 450);
}

/** Stamps the room, then clears it for the next lot. */
function wrapUp(says: string): void {
  busy = true;
  stamp.innerHTML = `<b>${says}</b>`;
  stamp.className = `gdf-stamp is-on${says === "Over budget" ? " is-red" : ""}`;
  al.classList.add("is-up");
  setTimeout(() => placed.forEach((p) => p.el.classList.add("is-gone")), 2200);
  setTimeout(() => {
    clearSite();
    stamp.className = "gdf-stamp";
    al.classList.remove("is-up");
    busy = false;
    hookNext();
    draw();
  }, 2900);
}

// ---- The cloud ----

let pouring = false;

function pour(): void {
  if (pouring) return;
  pouring = true;
  cloud.classList.add("is-pouring");
  hugh.classList.add("is-up");
  const drops: HTMLElement[] = [];
  if (!calm.matches) {
    const c = cloud.getBoundingClientRect(), box = inner.getBoundingClientRect();
    const x0 = c.left - box.left + 10, y0 = c.bottom - box.top - 8;
    for (let i = 0; i < 34; i++) {
      const drop = document.createElement("i");
      drop.className = "gdf-drop";
      drop.style.left = `${x0 + Math.random() * (c.width - 20)}px`;
      drop.style.top = `${y0}px`;
      drop.style.setProperty("--to", `${ground - y0 - 6}px`);
      drop.style.animationDelay = `${(Math.random() * 0.5).toFixed(2)}s`;
      drop.style.animationDuration = `${(0.38 + Math.random() * 0.18).toFixed(2)}s`;
      inner.append(drop);
      drops.push(drop);
    }
  }
  setTimeout(() => {
    drops.forEach((d) => d.remove());
    cloud.classList.remove("is-pouring");
    if (!calm.matches) {
      // What's left of it on the mud dries up in its own time.
      const c = cloud.getBoundingClientRect(), box = inner.getBoundingClientRect();
      for (let i = 0; i < 3; i++) {
        const puddle = document.createElement("i");
        puddle.className = "gdf-puddle";
        puddle.style.left = `${c.left - box.left + 6 + i * (c.width / 3) + Math.random() * 10}px`;
        puddle.style.top = `${ground + 3 + (i % 2) * 5}px`;
        inner.append(puddle);
        puddle.addEventListener("animationend", () => puddle.remove());
      }
    }
  }, 3600);
  setTimeout(() => {
    hugh.classList.remove("is-up");
    pouring = false;
  }, 4800);
}

lane.addEventListener("click", (event) => {
  if ((event.target as Element).closest(".gdf-cloud")) return pour();
  if (!hanging || busy) return;
  const x = Math.max(minX, Math.min(maxX, event.clientX - inner.getBoundingClientRect().left));
  if (calm.matches) {
    tx = x;
    theta = 0;
    draw();
    return release();
  }
  pending = x;
  wake();
});

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || !mouse.matches || calm.matches) return;
  px = event.clientX;
  py = event.clientY;
  moved = performance.now();
  if (seen) wake();
}, { passive: true });

new IntersectionObserver(([entry]) => {
  seen = entry.isIntersecting;
  lane.classList.toggle("is-seen", seen);
  if (seen && performance.now() - moved < IDLE) wake();
}).observe(lane);
new ResizeObserver(layout).observe(inner);

// ---- The drawing paper: the grid round the pointer, in the page's empty space ----

const EMPTY = "html, body, main, .gd-section, .gd-hero, .gd-hero-copy, .gd-builds, .gd-cast, .gd-steps, .gd-pair, .gd-scene, .gd-foot";
const CELL = 40;

if (mouse.matches && !calm.matches) {
  const paper = layer("gdf-paper", true);
  paper.innerHTML = `<div class="gdf-cell"><i class="gdf-dim"><b>${CELL}px</b></i><i class="gdf-dim gdf-dim-v"><b>${CELL}px</b></i><span></span></div>`;
  const cell = paper.firstElementChild as HTMLElement;
  const name = cell.querySelector("span")!;
  let over = false, queued = false, cx = 0, cy = 0;

  const show = () => {
    queued = false;
    paper.classList.toggle("is-on", over);
    if (!over) return;
    const x = cx + scrollX, y = cy + scrollY;
    const col = Math.floor(x / CELL), row = Math.floor(y / CELL);
    paper.style.setProperty("--x", `${cx}px`);
    paper.style.setProperty("--y", `${cy}px`);
    paper.style.backgroundPosition = `${-scrollX % CELL}px ${-scrollY % CELL}px`;
    cell.style.translate = `${col * CELL - scrollX}px ${row * CELL - scrollY}px`;
    name.textContent = `grid-area: ${row + 1} / ${col + 1}`;
    // The name sits under the cell, kept on screen.
    const mid = col * CELL - scrollX + CELL / 2, half = name.offsetWidth / 2;
    name.style.setProperty("--nudge", `${Math.min(0, innerWidth - 6 - mid - half) + Math.max(0, 6 - mid + half)}px`);
  };
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(show); } };

  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches) return;
    cx = event.clientX;
    cy = event.clientY;
    over = (event.target as Element).matches?.(EMPTY) ?? false;
    soon();
  }, { passive: true });
  // Scrolling moves the page under a pointer that stays put, so ask again what it's over.
  addEventListener("scroll", () => {
    if (cx || cy) over = document.elementFromPoint(cx, cy)?.matches(EMPTY) ?? false;
    soon();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { over = false; soon(); });
}
