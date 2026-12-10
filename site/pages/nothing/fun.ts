// A Game About Nothing's page, with a few things from the city in it:
//
// - Pigeons on a fire escape under the hero, beside somebody's diner mug that
//   is still steaming. They peck about; bring a mouse near and they sidle up
//   to it, but lunge at one (or click the railing) and they're off. They come
//   back.
// - Click an empty patch of page and that's a request for nothing, so the city
//   answers the way a server would: 204 No Content. The same spot again sends
//   the ETag it was given and gets 304 Not Modified, and a flurry gets 429 Too
//   Many Requests. All real HTTP, like the game: no 418 teapot, which isn't.
// - Over the footer, the skyline at night: windows going on and off, and snow.
//
// All of it is decoration, hidden from readers. Nothing moves for anybody who
// has asked for less motion, only a mouse is followed, and the loop runs only
// while a pigeon is on the move.

import { calm, layer, mouse } from "../shared/page.ts";
import { pixelUrl } from "../shared/pixel.ts";

/** Pixel art drawn in rectangles on a grid of letters, "." for empty. */
type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill("."));
function box(g: Grid, x: number, y: number, w: number, h: number, c: string): void {
  for (let j = Math.max(0, y); j < Math.min(g.length, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(g[0].length, x + w); i++) g[j][i] = c;
}
const rows = (g: Grid): string[] => g.map((row) => row.join(""));

/** A seeded random, so the skyline is the same city on every visit. */
function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const visible = (el: Element, on: (seen: boolean) => void): void =>
  new IntersectionObserver(([entry]) => on(entry.isIntersecting)).observe(el);

// ---- The pigeons and the mug

const BIRD = { G: "#9a9cad", g: "#6c6f84", H: "#7d8199", N: "#4c9a83", P: "#8c62a8", K: "#30303b", E: "#ff8a3d", b: "#2c2c36", W: "#cfd0db", O: "#d9707c" };
type Pose = "stand" | "peck" | "step" | "up" | "down";

function pigeon(pose: Pose): string {
  const g = grid(15, 12);
  if (pose === "up" || pose === "down") {
    box(g, 1, 6, 4, 2, "g"); box(g, 4, 5, 8, 3, "G"); box(g, 5, 7, 6, 1, "W");
    box(g, 10, 3, 3, 3, "H"); box(g, 10, 5, 2, 1, "N"); box(g, 11, 4, 1, 1, "E"); box(g, 13, 4, 1, 1, "b");
    if (pose === "up") { box(g, 5, 4, 5, 1, "g"); box(g, 5, 3, 5, 1, "g"); box(g, 5, 2, 4, 1, "g"); box(g, 5, 1, 3, 1, "g"); box(g, 5, 0, 2, 1, "K"); }
    else { box(g, 5, 8, 5, 1, "g"); box(g, 5, 9, 4, 1, "g"); box(g, 6, 10, 3, 1, "g"); box(g, 6, 11, 2, 1, "K"); }
  } else {
    box(g, 0, 7, 4, 2, "g"); box(g, 0, 8, 2, 1, "K"); // tail
    box(g, 3, 5, 9, 4, "G"); box(g, 5, 9, 6, 1, "W"); // body, pale belly
    box(g, 3, 5, 6, 3, "g"); box(g, 5, 7, 3, 1, "K"); // wing and its bar
    if (pose === "peck") { box(g, 10, 6, 2, 2, "N"); box(g, 11, 7, 3, 3, "H"); box(g, 12, 8, 1, 1, "E"); box(g, 14, 9, 1, 1, "b"); }
    else { box(g, 9, 3, 3, 3, "N"); box(g, 9, 5, 2, 1, "P"); box(g, 10, 1, 3, 3, "H"); box(g, 11, 2, 1, 1, "E"); box(g, 13, 2, 1, 1, "b"); }
    if (pose === "step") { box(g, 5, 10, 1, 1, "O"); box(g, 4, 11, 2, 1, "O"); box(g, 8, 10, 1, 1, "O"); box(g, 8, 11, 2, 1, "O"); }
    else { box(g, 6, 10, 1, 1, "O"); box(g, 5, 11, 2, 1, "O"); box(g, 9, 10, 1, 1, "O"); box(g, 9, 11, 2, 1, "O"); }
  }
  return pixelUrl({ rows: rows(g), colors: BIRD }, 3);
}

function mug(): string {
  const g = grid(10, 9);
  box(g, 0, 0, 8, 9, "W"); box(g, 0, 0, 8, 1, "S"); box(g, 7, 1, 1, 8, "S"); box(g, 0, 2, 8, 1, "R"); box(g, 0, 8, 8, 1, "S");
  box(g, 8, 2, 2, 1, "W"); box(g, 9, 3, 1, 3, "W"); box(g, 8, 6, 2, 1, "W");
  return pixelUrl({ rows: rows(g), colors: { W: "#f3ecf5", S: "#c9c0d4", R: "#b5452e" } }, 3);
}

const hero = document.querySelector(".an-hero");
type Bird = { el: HTMLElement; x: number; y: number; to: number; face: number; state: "ground" | "fly" | "away" | "back"; t: number; x0: number; vx: number; pose: Pose };
const birds: Bird[] = [];
let rail: HTMLElement | null = null, perch: HTMLElement | null = null;
let px = -999, py = -999, moved = -Infinity, last = 0, running = false, railSeen = false;
const IDLE = 4000; // ms of a still mouse before the pigeons stop paying attention
const BW = 45; // a pigeon's width

if (hero) {
  rail = document.createElement("div");
  rail.className = "anf-rail";
  rail.setAttribute("aria-hidden", "true");
  for (const pose of ["stand", "peck", "step", "up", "down"] as Pose[]) rail.style.setProperty(`--b-${pose}`, `url("${pigeon(pose)}")`);
  rail.innerHTML = `<div class="anf-perch"><i class="anf-mug" style="background-image:url('${mug()}')"><b></b><b></b><b></b></i></div>`;
  perch = rail.firstElementChild as HTMLElement;
  hero.after(rail);
  const count = innerWidth < 600 ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("i");
    el.className = "anf-bird";
    rail.append(el);
    birds.push({ el, x: 0, y: 0, to: 0, face: i % 2 ? -1 : 1, state: "ground", t: 0, x0: 0, vx: 0, pose: "stand" });
  }
  const [lo, hi] = range();
  birds.forEach((b, i) => { b.x = b.to = lo + (hi - lo) * (0.3 + i * 0.25); draw(b); });
  perch.addEventListener("click", () => scatter(px));
  visible(rail, (seen) => { railSeen = seen; rail?.classList.toggle("is-live", seen); });
  setInterval(fidget, 1900);
}

/** Where a pigeon may stand along the railing, clear of the mug, in the rail's own pixels. */
function range(): [number, number] {
  const left = perch ? perch.offsetLeft : 0, width = perch ? perch.clientWidth : innerWidth;
  return [left + 64, left + width - BW - 20];
}

function draw(b: Bird): void {
  b.el.dataset.pose = b.pose;
  b.el.style.translate = `${b.x.toFixed(1)}px ${b.y.toFixed(1)}px`;
  b.el.style.scale = b.face < 0 ? "-1 1" : "1 1";
}

function wake(): void {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function flee(b: Bird, from: number): void {
  if (b.state !== "ground" || calm.matches) return;
  b.state = "fly";
  b.t = 0;
  b.x0 = b.x;
  b.face = b.x + BW / 2 < from ? -1 : b.x + BW / 2 > from ? 1 : Math.random() < 0.5 ? -1 : 1;
  b.vx = b.face * (420 + Math.random() * 120);
  wake();
}

function scatter(from: number): void {
  birds.forEach((b, i) => setTimeout(() => flee(b, from + (Math.random() - 0.5) * 20), i * 90));
}

/** Now and then, with nobody about, one pecks at the railing or shuffles along it. */
function fidget(): void {
  if (!railSeen || document.hidden || calm.matches || running) return;
  const idle = birds.filter((b) => b.state === "ground");
  const b = idle[Math.floor(Math.random() * idle.length)];
  if (!b) return;
  if (Math.random() < 0.35) {
    const [lo, hi] = range();
    b.to = Math.max(lo, Math.min(hi, b.x + (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 26)));
    wake();
  } else {
    b.pose = "peck";
    draw(b);
    setTimeout(() => { if (b.pose === "peck") { b.pose = "stand"; draw(b); } }, 320);
  }
}

/** With the pointer near, each walks to a spot beside it, keeping its distance, the nearest closest. */
function aim(at: number): void {
  const [lo, hi] = range();
  const ground = birds.filter((b) => b.state === "ground");
  const left = ground.filter((b) => b.x + BW / 2 < at).sort((a, b) => b.x - a.x);
  const right = ground.filter((b) => b.x + BW / 2 >= at).sort((a, b) => a.x - b.x);
  left.forEach((b, i) => { b.to = Math.max(lo, Math.min(hi, at - 56 - i * 50 - BW / 2)); });
  right.forEach((b, i) => { b.to = Math.max(lo, Math.min(hi, at + 56 + i * 50 - BW / 2)); });
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!rail) return;
  const area = rail.getBoundingClientRect();
  const at = px - area.left;
  const near = now - moved < IDLE && py > area.top - 180 && py < area.bottom + 40 && !calm.matches;
  if (near) aim(at);
  let busy = false;
  for (const b of birds) {
    if (b.state === "ground") {
      const gap = b.to - b.x;
      if (Math.abs(gap) > 1) {
        busy = true;
        b.face = Math.sign(gap);
        b.x += b.face * Math.min(Math.abs(gap), 48 * dt);
        b.t += dt;
        b.pose = Math.floor(b.t * 9) % 2 ? "step" : "stand";
      } else if (b.pose === "step") b.pose = "stand";
      // Bottom of the railing is the pigeon's feet: it bolts if the pointer gets within reach.
      if (near && Math.hypot(at - (b.x + BW / 2), py - (area.bottom - 42)) < 40) flee(b, at);
    } else if (b.state === "fly" || b.state === "back") {
      busy = true;
      b.t += dt;
      b.pose = Math.floor(b.t * 11) % 2 ? "down" : "up";
      if (b.state === "fly") {
        b.x = b.x0 + b.vx * b.t;
        b.y = -46 * (1 - Math.exp(-b.t * 3)); // up off the railing, then level, and away
        if (b.x < -60 || b.x > area.width + 60) {
          b.state = "away";
          b.el.hidden = true;
          setTimeout(() => comeBack(b), 6000 + Math.random() * 9000);
        }
      } else {
        const k = Math.min(1, b.t / 1.5), ease = 1 - (1 - k) ** 2;
        b.x = b.x0 + (b.to - b.x0) * ease;
        b.y = -70 * (1 - ease);
        if (k === 1) { b.state = "ground"; b.y = 0; b.pose = "stand"; b.t = 0; }
      }
    }
    if (b.state !== "away") draw(b);
  }
  if (busy || near) requestAnimationFrame(frame);
  else running = false;
}

function comeBack(b: Bird): void {
  if (!rail) return;
  const [lo, hi] = range();
  const fromLeft = Math.random() < 0.5;
  b.state = "back";
  b.t = 0;
  b.x0 = fromLeft ? -40 : rail.clientWidth + 10;
  // Somewhere along the railing that isn't already somebody's spot.
  for (let tries = 0; tries < 8; tries++) {
    b.to = lo + Math.random() * (hi - lo);
    if (birds.every((o) => o === b || o.state === "away" || Math.abs(o.to - b.to) > BW + 10)) break;
  }
  b.face = fromLeft ? 1 : -1;
  b.el.hidden = false;
  wake();
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || !mouse.matches || calm.matches) return;
  px = event.clientX;
  py = event.clientY;
  moved = performance.now();
  if (railSeen) wake();
}, { passive: true });

addEventListener("resize", () => {
  const [lo, hi] = range();
  for (const b of birds) if (b.state === "ground") { b.x = b.to = Math.max(lo, Math.min(hi, b.x)); draw(b); }
});

// ---- A request for nothing

/** Where a click is on nothing: the page between things, never text, a control or a picture. */
const EMPTY = "html, body, main, .an-hero, .an-hero-copy, .an-section, .an-steps, .an-episodes, .an-cast, .an-pair, .an-scene, .an-foot, .anf-rail, .anf-city";
const pops = layer("anf-pops");
let lastX = -999, lastY = -999, lastAt = -Infinity;
const recent: number[] = [];

function answer(x: number, y: number, now: number): [string[], string, string[]] {
  recent.push(now);
  while (now - recent[0] > 2500) recent.shift();
  const again = Math.hypot(x - lastX, y - lastY) < 14 && now - lastAt < 10000;
  lastX = x; lastY = y; lastAt = now;
  if (recent.length >= 7) return [["GET /nothing"], "429 Too Many Requests", ["Retry-After: 5"]];
  if (again) return [["GET /nothing", 'If-None-Match: "nothing"'], "304 Not Modified", []];
  return [["GET /nothing"], "204 No Content", ['ETag: "nothing"']];
}

addEventListener("click", (event) => {
  if (event.button !== 0 || event.detail === 0) return; // a keyboard "click" has nowhere to pop from
  const target = event.target as Element;
  if (!target.matches?.(EMPTY)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text
  if (pops.childElementCount > 6) return;
  const [asked, status, after] = answer(event.clientX, event.clientY, performance.now());
  const pop = document.createElement("div");
  pop.className = `anf-pop is-${status[0]}${calm.matches ? " is-still" : ""}`;
  for (const line of asked) pop.append(Object.assign(document.createElement("span"), { textContent: line }));
  pop.append(Object.assign(document.createElement("b"), { textContent: `HTTP/1.1 ${status}` }));
  for (const line of after) pop.append(Object.assign(document.createElement("span"), { textContent: line }));
  pops.append(pop);
  const half = pop.offsetWidth / 2 + 8;
  pop.style.left = `${Math.max(half, Math.min(innerWidth - half, event.clientX))}px`;
  pop.style.top = `${Math.max(pop.offsetHeight + 8, event.clientY - 6)}px`;
  pop.addEventListener("animationend", () => pop.remove());
});

// ---- The skyline over the footer

const CITY = { q: "#2b2040", p: "#1d1527", r: "#22192d", u: "#2f2439", L: "#ffd980", l: "#e8b03a", m: "#a8823c" };
const TILE = 480, TALL = 72;

function skyline(): string[] {
  const random = rng(81);
  const base = grid(TILE, TALL);
  const lit = [grid(TILE, TALL), grid(TILE, TALL), grid(TILE, TALL), grid(TILE, TALL)];
  // A row of taller buildings behind, then the street's in front.
  for (let x = 0; x < TILE;) {
    const w = 16 + Math.floor(random() * 26), h = 34 + Math.floor(random() * 30);
    box(base, x, TALL - h, w - 1, h, "q");
    for (let wy = TALL - h + 4; wy < TALL - 6; wy += 6)
      for (let wx = x + 3; wx < x + w - 4; wx += 5) if (random() < 0.12) box(lit[Math.floor(random() * 4)], wx, wy, 2, 2, "m");
    x += w;
  }
  for (let x = 0; x < TILE;) {
    const w = 14 + Math.floor(random() * 22), h = 16 + Math.floor(random() * 26), top = TALL - h;
    const wall = random() < 0.5 ? "p" : "r";
    box(base, x, top, w, h, wall);
    if (w >= 18 && random() < 0.4) { // a water tower on the roof
      const t = x + 3 + Math.floor(random() * (w - 12));
      box(base, t + 1, top - 3, 1, 3, wall); box(base, t + 5, top - 3, 1, 3, wall);
      box(base, t, top - 9, 7, 6, wall); box(base, t + 1, top - 10, 5, 1, wall); box(base, t + 2, top - 11, 3, 1, wall);
    }
    for (let wy = top + 4; wy < TALL - 4; wy += 5)
      for (let wx = x + 2; wx < x + w - 3; wx += 4) {
        const r = random();
        box(base, wx, wy, 2, 2, r < 0.06 ? "L" : "u");
        if (r >= 0.06 && r < 0.3) box(lit[Math.floor(random() * 4)], wx, wy, 2, 2, random() < 0.6 ? "L" : "l");
      }
    x += w + (random() < 0.3 ? 2 : 0);
  }
  return [base, ...lit].map((g) => pixelUrl({ rows: rows(g), colors: CITY }, 2));
}

const foot = document.querySelector(".an-foot");
if (foot) {
  const city = document.createElement("div");
  city.className = "anf-city";
  city.setAttribute("aria-hidden", "true");
  const [base, ...lit] = skyline();
  city.style.setProperty("--city", `url("${base}")`);
  city.innerHTML = lit.map((url, i) => `<i class="anf-lit" style="background-image:url('${url}');--i:${i}"></i>`).join("");
  const flakes = innerWidth < 600 ? 10 : 24;
  for (let i = 0; i < flakes; i++) {
    const flake = document.createElement("b");
    flake.className = "anf-snow";
    flake.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;--d:${(7 + Math.random() * 6).toFixed(1)}s;--w:${(-Math.random() * 13).toFixed(1)}s;--s:${((Math.random() - 0.5) * 50).toFixed(0)}px`;
    if (Math.random() < 0.3) flake.classList.add("is-big");
    city.append(flake);
  }
  foot.before(city);
  visible(city, (seen) => city.classList.toggle("is-live", seen));
}
