// Prince of Versions' page, played with (prince.css draws it, at the end):
//
// - The pointer is the dagger, and it leaves a trail of glittering sand.
// - Click an empty patch of the palace and it's sealed with a commit, which
//   says what Git says: "[main 3fa94c1] Open the gate".
// - Hold the button down on an empty patch and time turns back: the Prince runs
//   backwards along the way you came, the sand falls upwards, and the page goes
//   back as far as the last commit, never further, just as the dagger does.
// - On a wide screen, torches burn in the margins. Click one to put it out (or
//   light it): that's a change to the working tree, so turning back the sands
//   puts every torch back the way it was at the last commit.
//
// All of it is decoration: hidden from readers, behind the text (only the
// torches, out in the margins, take the pointer), and nothing moves for
// anybody who has asked for less motion.

import { calm, mouse, layer } from "../shared/page.ts";
import { pixelUrl, sheet, type Art } from "../shared/pixel.ts";

const here = (document.currentScript as HTMLScriptElement).src;
/** The Prince's own sprite sheet, as the home page's cameo uses it: 18 frames of 64×64, running in 2 to 11, the dagger raised in 17. */
const PRINCE = new URL("../img/cameo/prince.png", here).href;

/** Where a click counts as empty: the palace floor between things, never text, a control or a picture. */
const EMPTY = "html, body, main, .pv-section, .pv-hero, .pv-hero-copy, .pv-actions, .pv-steps, .pv-rooms, .pv-cast, .pv-next, .pv-keys, .pv-foot";
/** What the commits say, in turn: the game's own commit messages first. */
const MESSAGES = ["Light the first torch", "Open the gate", "Lower the bridge", "Arm the spikes", "Bar the door", "Rescue the Princess"];
const HOLD = 450; // ms the button is held before the sands turn

const SAND = ["#e9b949", "#f6e3a1", "#c8902c", "#fff4c8"];

/** Plot points into a grid and ring it in ink, so it reads on dark stone and light paper alike. */
function outlined(size: number, points: [number, number, string][]): string[] {
  const grid = Array.from({ length: size }, () => Array(size).fill("."));
  for (const [x, y, c] of points) grid[y + 1][x + 1] = c;
  const out = grid.map((row) => [...row]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (grid[y][x] !== ".") continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy]?.[x + dx] && grid[y + dy][x + dx] !== ".")) out[y][x] = "k";
  }
  return out.map((row) => row.join(""));
}

// The dagger, point up and to the left where the pointer's hot spot is.
const dagger: [number, number, string][] = [[0, 0, "w"]];
for (let i = 1; i <= 8; i++) dagger.push([i, i, "w"], [i + 1, i, "s"]);
for (const [x, y] of [[12, 7], [11, 8], [10, 9], [9, 10], [8, 11]]) dagger.push([x, y, "g"]);
for (let i = 10; i <= 12; i++) dagger.push([i, i, "r"], [i + 1, i, "r"]);
dagger.push([13, 13, "g"], [14, 13, "g"], [14, 14, "g"]);
const DAGGER: Art = { rows: outlined(17, dagger), colors: { k: "#120d1a", w: "#fff4c8", s: "#b6b3c4", g: "#e9b949", r: "#c23b3b" } };

// A wall torch: three flames over an iron bowl, and the same bowl cold.
const FLAMES = [
  ["....f.....", "...ff.....", "...fyf....", "..fyyf....", "..fyoyf...", ".fyoooyf..", ".fyowoyf..", "..fyooyf..", "...fyyf..."],
  [".....f....", ".....ff...", "....fyf...", "...fyyf...", "..fyoyyf..", "..fyooyf..", ".fyowoyf..", "..fyooyf..", "...fyyf..."],
  ["...f......", "...ff..f..", "..fyf.ff..", "..fyyffy..", "..fyoyyf..", ".fyooyf...", ".fyowoyf..", "..fyooyf..", "...fyyf..."],
  ["..........", "..........", "..........", "..........", "..........", "..........", "....a.....", "...a.a....", "....a....."],
];
const BRACKET = ["bbbbbbbbbb", ".bccccccb.", "..bccccb..", "...bbbb...", "....bb....", "....bb....", "...bbbb...", "..bb..bb..", "..b....b.."];
const TORCH_COLORS = { f: "#c2401c", y: "#f08a24", o: "#f6c64a", w: "#fff4c8", a: "#5a5468", b: "#2a2234", c: "#6b5a3a" };
const TORCH = pixelUrl({ rows: sheet(FLAMES.map((flame) => [...flame, ...BRACKET])), colors: TORCH_COLORS }, 4);

const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 7);

type Grain = { x: number; y: number; vx: number; vy: number; age: number; life: number; c: string; s: number };
type Torch = { el: HTMLElement; lit: boolean };
type Commit = { id: string; msg: string; x: number; y: number; torches: boolean[]; el: HTMLElement };

const torches: Torch[] = [];
const commits: Commit[] = [];
/** Where the pointer has been since the last commit, in page coordinates: the way back. */
let path: [number, number][] = [];
let grains: Grain[] = [];
let running = false, last = 0, px = -1, py = -1;
let rewind: { pts: [number, number][]; at: number; speed: number; ghost: HTMLElement; to: Commit } | null = null;
let rewound = false; // the click that ends a hold isn't a commit

// Commits and the Prince live on the page itself, so they scroll with it: commits behind the text, the Prince in front while he runs.
const marks = document.createElement("div");
marks.className = "pv-marks";
marks.setAttribute("aria-hidden", "true");
const front = marks.cloneNode() as HTMLDivElement;
front.classList.add("is-front");
document.body.append(marks, front);

let sky: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null, sepia: HTMLElement | null = null;
if (!calm.matches) {
  sky = document.createElement("canvas");
  layer("pv-sand", true).append(sky);
  ctx = sky.getContext("2d");
  sepia = layer("pv-sepia");
  const size = () => { if (sky) { sky.width = innerWidth; sky.height = innerHeight; } };
  size();
  addEventListener("resize", size);
}
if (mouse.matches && !calm.matches) document.documentElement.style.cursor = `url("${pixelUrl(DAGGER, 2)}") 2 2, auto`;

function start(): void {
  if (running || document.hidden) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function sprinkle(x: number, y: number, n: number, up = false): void {
  for (let i = 0; i < n && grains.length < 500; i++) {
    grains.push({
      x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 40, vy: up ? -40 - Math.random() * 60 : -20 + Math.random() * 30,
      age: 0, life: 0.7 + Math.random() * 0.9, c: SAND[(Math.random() * SAND.length) | 0], s: Math.random() < 0.2 ? 3 : 2,
    });
  }
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (rewind) stepBack(dt);
  // Sand falls; while time runs backwards, it falls up.
  const g = rewind ? -260 : 220;
  for (const p of grains) { p.age += dt; p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  grains = grains.filter((p) => p.age < p.life);
  if (ctx && sky) {
    ctx.clearRect(0, 0, sky.width, sky.height);
    for (const p of grains) {
      // Every grain glints now and then.
      ctx.globalAlpha = (1 - p.age / p.life) * (Math.random() < 0.12 ? 1 : 0.75);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - scrollX), Math.round(p.y - scrollY), p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }
  if ((grains.length || rewind) && !document.hidden) requestAnimationFrame(frame);
  else running = false;
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches || !mouse.matches) return;
  const x = event.clientX + scrollX, y = event.clientY + scrollY;
  const moved = px < 0 ? 0 : Math.hypot(x - px, y - py);
  px = x; py = y;
  if (hold && Math.hypot(x - downX, y - downY) > 6) cancelHold(); // dragging, not holding
  if (rewind) return;
  sprinkle(x, y, Math.min(5, Math.ceil(moved / 7)));
  const end = path[path.length - 1];
  if (!end || Math.hypot(x - end[0], y - end[1]) > 10) {
    path.push([x, y]);
    // A long way round keeps its shape, at half the detail.
    if (path.length > 600) path = path.filter((_, i) => i === 0 || i % 2 === 1);
  }
  start();
}, { passive: true });

const empty = (target: EventTarget | null) => (target as Element | null)?.matches?.(EMPTY) ?? false;

function commit(x: number, y: number): void {
  const id = hex();
  const msg = MESSAGES[commits.length % MESSAGES.length];
  const el = document.createElement("div");
  el.className = "pv-seal";
  if (x > document.documentElement.clientWidth - 360) el.classList.add("is-left"); // keep the line on the page
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.innerHTML = `<i></i><b>${id}</b><span>[main ${commits.length ? "" : "(root-commit) "}${id}] ${msg}</span>`;
  marks.append(el);
  setTimeout(() => el.classList.add("is-sealed"), 2600);
  commits.push({ id, msg, x, y, torches: torches.map((t) => t.lit), el });
  // Only the newest few stay on the floor.
  if (commits.length > 6) commits[commits.length - 7].el.remove();
  path = [[x, y]];
  // The first time, say how to use it.
  if (commits.length === 1 && mouse.matches) setTimeout(() => note(x, y + 40, "Hold the button down to come back here.", 3200), 900);
  sprinkle(x, y, 18, true);
  start();
}

let hold = 0, downX = 0, downY = 0;
function cancelHold(): void { clearTimeout(hold); hold = 0; }

addEventListener("pointerdown", (event) => {
  rewound = false;
  if (event.pointerType !== "mouse" || event.button !== 0 || calm.matches || rewind || !empty(event.target)) return;
  downX = event.clientX + scrollX;
  downY = event.clientY + scrollY;
  hold = setTimeout(turnBack, HOLD);
});
addEventListener("pointerup", cancelHold);

addEventListener("click", (event) => {
  if (rewound) { rewound = false; return; }
  if (calm.matches || event.button !== 0 || event.detail === 0 || rewind || !empty(event.target)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text, not sealing a moment
  commit(event.clientX + scrollX, event.clientY + scrollY);
});

function note(x: number, y: number, text: string, ms: number): void {
  const el = document.createElement("div");
  el.className = "pv-note";
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.textContent = text;
  marks.append(el);
  // Kept on the page, near the edges too.
  const half = el.offsetWidth / 2 + 8;
  el.style.left = `${Math.max(half, Math.min(document.documentElement.clientWidth - half, x))}px`;
  setTimeout(() => el.remove(), ms);
}

function turnBack(): void {
  hold = 0;
  rewound = true;
  getSelection()?.removeAllRanges();
  const to = commits[commits.length - 1];
  if (!to) {
    // The dagger only goes back to a commit, and there isn't one.
    note(px, py, "Nothing sealed yet. Click to commit first.", 2600);
    return;
  }
  const pts = [...path, [px, py] as [number, number]].reverse();
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const ghost = document.createElement("i");
  ghost.className = "pv-ghost";
  ghost.style.backgroundImage = `url("${PRINCE}")`;
  front.append(ghost);
  document.documentElement.classList.add("pv-rewinding");
  sepia?.classList.add("is-on");
  rewind = { pts, at: 0, speed: Math.max(500, length / 2.2), ghost, to };
  start();
}

/** Runs the Prince one step back along the way the pointer came, and keeps him on screen. */
function stepBack(dt: number): void {
  if (!rewind) return;
  const r = rewind;
  let budget = r.speed * dt;
  let dx = 0;
  while (budget > 0 && r.at < r.pts.length - 1) {
    const [ax, ay] = r.pts[r.at], [bx, by] = r.pts[r.at + 1];
    const seg = Math.hypot(bx - ax, by - ay);
    dx += bx - ax;
    if (seg <= budget) { budget -= seg; r.at++; r.pts[r.at] = [bx, by]; }
    else { const t = budget / seg; r.pts[r.at] = [ax + (bx - ax) * t, ay + (by - ay) * t]; budget = 0; }
  }
  const [x, y] = r.pts[r.at];
  r.ghost.style.translate = `${Math.round(x - 32)}px ${Math.round(y - 52)}px`;
  // He faces the way he came, so going back he runs backwards.
  if (Math.abs(dx) > 0.5) r.ghost.style.scale = dx > 0 ? "-1 1" : "1 1";
  sprinkle(x, y - 20, 2, true);
  const top = y - scrollY;
  if (top < 90 || top > innerHeight - 40) scrollTo({ top: y - innerHeight / 2, behavior: "instant" });
  if (r.at >= r.pts.length - 1) arrive();
}

function arrive(): void {
  if (!rewind) return;
  const { ghost, to } = rewind;
  rewind = null;
  ghost.classList.add("is-there");
  // reset --hard: every torch goes back to how it was when the commit was made.
  torches.forEach((torch, i) => { if (to.torches[i] !== undefined && torch.lit !== to.torches[i]) light(torch, to.torches[i]); });
  path = [[to.x, to.y]];
  to.el.classList.remove("is-sealed");
  to.el.querySelector("span")!.textContent = `HEAD is now at ${to.id} ${to.msg}`;
  sprinkle(to.x, to.y, 24, true);
  setTimeout(() => { to.el.classList.add("is-sealed"); }, 3000);
  setTimeout(() => ghost.classList.add("is-gone"), 900);
  setTimeout(() => { ghost.remove(); sepia?.classList.remove("is-on"); document.documentElement.classList.remove("pv-rewinding"); }, 1400);
}

function light(torch: Torch, lit: boolean): void {
  torch.lit = lit;
  torch.el.classList.toggle("is-out", !lit);
}

// The torches, a pair to each part of the palace, out in the margins (prince.css shows them only where there's room).
for (const part of document.querySelectorAll<HTMLElement>(".pv-hero, #how, #rooms, #cast, #next")) {
  for (const side of ["left", "right"]) {
    const el = document.createElement("i");
    el.className = `pv-torch is-${side}`;
    el.setAttribute("aria-hidden", "true");
    el.style.backgroundImage = `url("${TORCH}")`;
    el.style.animationDelay = `${-Math.random() * 2}s`;
    part.append(el);
    const torch: Torch = { el, lit: true };
    torches.push(torch);
    if (calm.matches) continue;
    el.addEventListener("click", () => {
      light(torch, !torch.lit);
      const head = commits[commits.length - 1];
      const i = torches.indexOf(torch);
      if (head && head.torches[i] !== torch.lit) {
        // A change to the working tree, as `git status` would list it.
        const box = el.getBoundingClientRect();
        note(box.left + scrollX + box.width / 2, box.top + scrollY - 8, "modified: torch", 1500);
      }
    });
  }
}

document.addEventListener("visibilitychange", () => { if (!document.hidden && (grains.length || rewind)) start(); });
