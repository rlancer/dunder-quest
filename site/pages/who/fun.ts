// Docker Who's page, with a night at the docks in it:
//
// - Stars over the top of the page, a few of them twinkling. With a mouse they
//   lean as it moves, the near ones more than the far, as if you were looking
//   round the quay.
// - Click an empty patch of page and a crane lowers a blue shipping container
//   there. The doors swing open on far more inside than outside, it shows its
//   short container ID (the twelve characters `docker ps` shows), and it's
//   hoisted away again.
// - Above the footer, the quay: stacks of containers with a lamp each, green
//   while they're Up. Click one to stop it (Exited) or start it again. Now and
//   then one exits by itself, and a Pruner trundles along and prunes the
//   stopped ones, as `docker container prune` does; new ones are craned in.
//   Pid, the robot dog, trots after a mouse along the quay, and clicked, he
//   counts the containers, exactly.
//
// All of it is decoration, hidden from readers. Nothing moves for anybody who
// has asked for less motion, only a mouse is followed, and the loop runs only
// while Pid has somewhere to go.

import { calm, layer, mouse } from "../shared/page.ts";
import { pixelUrl, sheet } from "../shared/pixel.ts";

/** Pixel art drawn in rectangles and lines on a grid of letters, "." for empty. */
type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill("."));
function box(g: Grid, x: number, y: number, w: number, h: number, c: string): void {
  for (let j = Math.max(0, y); j < Math.min(g.length, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(g[0].length, x + w); i++) g[j][i] = c;
}
function line(g: Grid, x0: number, y0: number, x1: number, y1: number, c: string): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) box(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1, c);
}
const rows = (g: Grid): string[] => g.map((row) => row.join(""));

const visible = (el: Element, on: (seen: boolean) => void): void =>
  new IntersectionObserver(([entry]) => on(entry.isIntersecting)).observe(el);
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const hex = (n: number): string => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

// ---- The stars

function stars(count: number, colors: string[], seed: number): string {
  const g = grid(200, 140);
  let s = seed;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * 200), y = Math.floor(random() * 140), c = String(Math.floor(random() * colors.length));
    box(g, x, y, 1, 1, c);
    if (c === "0" && colors.length > 1 && random() < 0.5) { box(g, x - 1, y, 3, 1, c); box(g, x, y - 1, 1, 3, c); } // a bright one gets its cross
  }
  return pixelUrl({ rows: rows(g), colors: Object.fromEntries(colors.map((c, i) => [String(i), c])) }, 2);
}

const sky = document.createElement("div");
sky.className = "dwf-sky";
sky.setAttribute("aria-hidden", "true");
const few = innerWidth < 600 ? 0.5 : 1;
sky.innerHTML = [
  [stars(44 * few, ["#34507f", "#4a6493"], 7), 6],
  [stars(26 * few, ["#9fb4d9", "#c9d6ee"], 19), 14],
  [stars(9 * few, ["#ffdb73", "#f2f0e0"], 31), 26],
].map(([url, depth], i) => `<i style="background-image:url('${url}');--d:${depth}px"${i === 2 ? ' class="is-twinkle"' : ""}></i>`).join("");
document.body.prepend(sky);
// No stars behind the hero's words, where one could pass for a full stop.
const copy = document.querySelector(".dw-hero-copy");
function hole(): void {
  if (!copy) return;
  const at = copy.getBoundingClientRect(), top = at.top + scrollY;
  sky.style.setProperty("--hole", `${at.left - 12}px ${top - 12}px`);
  sky.style.setProperty("--hole-size", `${at.width + 24}px ${at.height + 24}px`);
}
hole();
addEventListener("resize", hole);
document.fonts?.ready.then(hole);
let skySeen = true;
visible(sky, (seen) => { skySeen = seen; sky.classList.toggle("is-live", seen); });

let leaning = false, lx = 0, ly = 0;
function lean(): void {
  leaning = false;
  sky.style.setProperty("--lx", lx.toFixed(3));
  sky.style.setProperty("--ly", ly.toFixed(3));
}

// ---- A container on the end of a crane

const CRATE = { B: "#2457b3", L: "#4a7ad4", D: "#163a7a", K: "#0a1326", G: "#a5b4cc", w: "#f5b021", o: "#c98a1a", Y: "#ffdb73", W: "#fff6d0" };

function crate(open: boolean): string {
  const g = grid(20, 18);
  box(g, 0, 0, 20, 18, "D");
  if (!open) {
    box(g, 1, 1, 18, 16, "B");
    for (let x = 1; x < 19; x += 3) box(g, x, 1, 1, 16, "L");
    box(g, 9, 1, 2, 16, "D");
    for (const x of [4, 7, 12, 15]) { box(g, x, 1, 1, 16, "G"); box(g, x - 1, 9, 2, 1, "K"); }
  } else {
    // Doors swung right back, and inside, a lit hold that goes on further than the box does.
    box(g, 0, 1, 3, 16, "B"); box(g, 1, 1, 1, 16, "L"); box(g, 17, 1, 3, 16, "B"); box(g, 18, 1, 1, 16, "L");
    box(g, 3, 1, 14, 16, "w"); box(g, 6, 4, 8, 10, "Y"); box(g, 8, 6, 4, 6, "W");
    line(g, 3, 1, 6, 4, "o"); line(g, 16, 1, 13, 4, "o"); line(g, 3, 16, 6, 13, "o"); line(g, 16, 16, 13, 13, "o");
  }
  for (const [x, y] of [[0, 0], [18, 0], [0, 16], [18, 16]]) box(g, x, y, 2, 2, "K");
  return pixelUrl({ rows: rows(g), colors: CRATE }, 3);
}

/** Where a click is on nothing: the page between things, never text, a control or a picture. */
const EMPTY = "html, body, main, .dw-hero, .dw-hero-copy, .dw-section, .dw-steps, .dw-episodes, .dw-cast, .dw-pair, .dw-scene, .dw-foot";
const drops = layer("dwf-drops");
drops.style.zIndex = "4"; // under the page's bar, so the cable never crosses its links
drops.style.setProperty("--shut", `url("${crate(false)}")`);
drops.style.setProperty("--open", `url("${crate(true)}")`);

addEventListener("click", (event) => {
  if (event.button !== 0 || event.detail === 0) return; // a keyboard "click" has nowhere to land
  const target = event.target as Element;
  if (!target.matches?.(EMPTY)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text
  if (drops.childElementCount > 5) return;
  const drop = document.createElement("div");
  drop.className = `dwf-drop${calm.matches ? " is-still" : ""}`;
  drop.style.cssText = `left:${event.clientX}px;top:${event.clientY}px;--y:${event.clientY}px`;
  drop.innerHTML = `<i class="dwf-shut"></i><i class="dwf-open"></i><b class="dwf-id">${hex(12)}</b>`;
  drops.append(drop);
  drop.addEventListener("animationend", (e) => { if (e.target === drop) drop.remove(); });
});

// ---- The quay

const RUST = ["#b84d24", "#8a3a1c", "#d4693a"], TEAL = ["#336e85", "#234f61", "#4b8ea8"], MOSS = ["#3f7a3a", "#2b5a28", "#5a9a52"];
const AMBER = ["#c98a1a", "#93630f", "#e8a838"], PLUM = ["#7a3a5c", "#562842", "#9a5278"];

function can([main, dark, light]: string[]): string {
  const g = grid(40, 16);
  box(g, 0, 0, 40, 16, "M");
  for (let x = 3; x < 34; x += 3) box(g, x, 2, 1, 12, "L");
  box(g, 0, 0, 40, 2, "D"); box(g, 0, 14, 40, 2, "D"); box(g, 0, 0, 2, 16, "D"); box(g, 38, 0, 2, 16, "D");
  box(g, 34, 2, 1, 12, "D"); box(g, 36, 2, 1, 12, "D");
  for (const [x, y] of [[0, 0], [38, 0], [0, 14], [38, 14]]) box(g, x, y, 2, 2, "K");
  return pixelUrl({ rows: rows(g), colors: { M: main, D: dark, L: light, K: "#0a1326" } }, 2);
}
const CANS = [RUST, TEAL, MOSS, AMBER, PLUM].map(can);
const NAMES = ["web", "db", "cache", "lamp", "radio", "kettle", "beacon", "queue", "worker", "proxy", "cron", "api"];

const PRUNER = { O: "#d9731f", o: "#9c4a14", K: "#1d1a1f", Y: "#f5b021", G: "#8a93a3", g: "#4d5563", E: "#ffdb73" };

function pruner(frame: 0 | 1 | 2): string[] {
  const g = grid(32, 28);
  box(g, 24, 0, 2, 3, "g");
  box(g, 15, 2, 11, 1, "K"); box(g, 15, 3, 11, 8, "o"); box(g, 16, 5, 5, 2, "E"); box(g, 16, 8, 5, 1, "K");
  box(g, 12, 11, 17, 10, "O"); box(g, 12, 19, 17, 2, "o");
  for (let x = 12; x < 29; x++) for (let y = 15; y < 17; y++) box(g, x, y, 1, 1, (x + y) % 4 < 2 ? "Y" : "K");
  box(g, 10, 3, 2, 20, "g"); box(g, 10, 3, 1, 20, "G");
  box(g, 0, 23, 12, 1, "G"); box(g, 0, 24, 12, 1, "g");
  if (frame === 2) { box(g, 1, 9, 9, 1, "G"); box(g, 1, 10, 9, 1, "g"); }
  else { line(g, 9, 9, 1, 3, "G"); line(g, 9, 10, 1, 4, "g"); line(g, 9, 10, 1, 16, "G"); line(g, 9, 11, 1, 17, "g"); }
  box(g, 8, 9, 2, 2, "K");
  for (const wx of [12, 22]) {
    box(g, wx + 1, 22, 4, 1, "K"); box(g, wx, 23, 6, 4, "K"); box(g, wx + 1, 27, 4, 1, "K");
    box(g, wx + 2, 24, 2, 2, "G");
    box(g, wx + (frame === 1 ? 4 : 1), frame === 1 ? 26 : 23, 1, 1, "Y"); // a bolt on the wheel, to show it turning
  }
  return rows(g);
}

const PID = { B: "#2f5fb3", b: "#1e3f7a", L: "#5a86d1", d: "#1a2c52", G: "#8a93a3", K: "#0a1326", Y: "#ffdb73", R: "#e0533a" };

function pid(frame: 0 | 1 | 2): string[] {
  const g = grid(22, 17);
  box(g, 16, 0, 1, 2, "G"); box(g, 16, 0, 1, 1, "R");
  box(g, 14, 2, 7, 6, "B"); box(g, 15, 2, 5, 1, "L"); box(g, 19, 5, 3, 3, "b"); box(g, 20, 6, 1, 1, "K"); box(g, 21, 6, 1, 1, "K");
  box(g, 17, 3, 2, 2, "Y"); box(g, 18, 4, 1, 1, "K");
  box(g, 13, 3, 2, 6, "d");
  box(g, 14, 8, 2, 1, "G");
  if (frame === 0) { // sitting
    box(g, 5, 9, 10, 4, "B"); box(g, 6, 9, 8, 1, "L"); box(g, 5, 12, 4, 4, "b"); box(g, 4, 16, 5, 1, "K");
    for (const x of [12, 14]) { box(g, x, 12, 1, 4, "G"); box(g, x, 16, 1, 1, "K"); }
    line(g, 4, 9, 2, 7, "G"); box(g, 2, 6, 1, 1, "R");
  } else {
    box(g, 5, 8, 11, 4, "B"); box(g, 6, 8, 9, 1, "L"); box(g, 5, 11, 11, 1, "b");
    for (const x of frame === 1 ? [6, 8, 12, 14] : [5, 9, 11, 15]) { box(g, x, 12, 1, 4, "G"); box(g, x, 16, 1, 1, "K"); }
    line(g, 4, 8, 2, 6, "G"); box(g, 2, 5, 1, 1, "R");
  }
  return rows(g);
}

type Can = { el: HTMLElement; name: string; up: boolean; slot: number };
const SLOT = 88, GROUND = 10, HIGH = 32;
const foot = document.querySelector(".dw-foot");
const stacks: Can[][] = [];
let yard: HTMLElement | null = null, quaySeen = false, pruning = false, full = 0;
let prunerEl: HTMLElement | null = null, pidEl: HTMLElement | null = null;

function place(slot: number): void {
  stacks[slot].forEach((c, j) => {
    c.slot = slot;
    c.el.style.left = `${24 + slot * SLOT}px`;
    c.el.style.bottom = `${GROUND + j * HIGH}px`;
  });
}

function addCan(slot: number, up: boolean, craned: boolean): void {
  if (!yard) return;
  const el = document.createElement("span");
  const name = pick(NAMES);
  el.className = `dwf-can${up ? "" : " is-exited"}${craned ? " is-new" : ""}`;
  el.style.backgroundImage = `url("${pick(CANS)}")`;
  el.innerHTML = `<i></i><em>${name}</em>`;
  const c: Can = { el, name, up, slot };
  el.addEventListener("click", () => {
    c.up = !c.up;
    el.classList.toggle("is-exited", !c.up);
    if (!c.up) setTimeout(prune, 2200);
  });
  if (craned) el.addEventListener("animationend", () => el.classList.remove("is-new"), { once: true });
  stacks[slot].push(c);
  yard.prepend(el); // behind Pid and the Pruner
  place(slot);
}

const everyCan = (): Can[] => stacks.flat();

async function drive(el: HTMLElement, from: number, to: number, speed: number): Promise<void> {
  const time = Math.abs(to - from) / speed;
  el.style.transition = `translate ${time}s linear`;
  el.style.translate = `${to}px 0`;
  el.classList.add("is-driving");
  await wait(time * 1000);
  el.classList.remove("is-driving");
}

/** A Pruner comes along from the right and takes out every stopped container on its way. */
async function prune(): Promise<void> {
  if (pruning || !yard || !prunerEl || calm.matches || !quaySeen || document.hidden) return;
  if (!everyCan().some((c) => !c.up)) return;
  pruning = true;
  const el = prunerEl, say = el.querySelector("b")!;
  let x = innerWidth - yard.getBoundingClientRect().left + 10;
  el.style.transition = "none";
  el.style.translate = `${x}px 0`;
  el.hidden = false;
  el.getBoundingClientRect();
  for (;;) {
    const next = everyCan().filter((c) => !c.up && 24 + c.slot * SLOT < x - 40).sort((a, b) => b.slot - a.slot)[0];
    if (!next) break;
    const to = 24 + next.slot * SLOT + 80 - 10; // its shears on the container's end
    await drive(el, x, to, 90);
    x = to;
    if (next.up || !next.el.isConnected) continue; // somebody started it again in time
    for (let i = 0; i < 2; i++) { el.classList.add("is-snip"); await wait(170); el.classList.remove("is-snip"); await wait(130); }
    say.classList.add("is-on");
    next.el.classList.add("is-pruned");
    await wait(420);
    const stack = stacks[next.slot];
    stack.splice(stack.indexOf(next), 1);
    next.el.remove();
    place(next.slot); // what was on top of it comes down
    await wait(500);
    say.classList.remove("is-on");
  }
  await drive(el, x, -yard.getBoundingClientRect().left - 80, 90);
  el.hidden = true;
  pruning = false;
  setTimeout(refill, 3000 + Math.random() * 4000);
}

/** The crane puts back what was pruned, one at a time, on the lowest stacks. */
function refill(): void {
  if (pruning || calm.matches || everyCan().length >= full) return;
  if (quaySeen && !document.hidden) {
    const low = Math.min(...stacks.map((s) => s.length));
    addCan(pick(stacks.map((s, i) => (s.length === low ? i : -1)).filter((i) => i >= 0)), true, true);
  }
  setTimeout(refill, 4000 + Math.random() * 5000);
}

// Pid follows the pointer along the quay.
let pidX = 24, pidOn = false, px = 0, moved = -Infinity, last = 0, running = false;
const IDLE = 5000; // ms of a still mouse before Pid sits down where he is

function trot(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!yard || !pidEl) return;
  const art = pidEl.firstElementChild as HTMLElement;
  const left = yard.getBoundingClientRect().left;
  const chase = now - moved < IDLE && quaySeen && !calm.matches;
  const to = Math.max(0, Math.min(yard.clientWidth - 44, px - left - 22));
  const gap = to - pidX;
  const moving = chase && Math.abs(gap) > 2;
  if (moving) {
    const step = Math.sign(gap) * Math.min(Math.abs(gap), 150 * dt);
    pidX += step;
    art.style.scale = step < 0 ? "-1 1" : "1 1";
    pidEl.style.translate = `${pidX.toFixed(1)}px 0`;
  }
  pidEl.classList.toggle("is-moving", moving);
  if (chase) requestAnimationFrame(trot);
  else running = false;
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || !mouse.matches || calm.matches) return;
  px = event.clientX;
  moved = performance.now();
  if (skySeen) {
    lx = (event.clientX / innerWidth) * 2 - 1;
    ly = (event.clientY / innerHeight) * 2 - 1;
    if (!leaning) { leaning = true; requestAnimationFrame(lean); }
  }
  if (quaySeen && pidOn && !running) {
    running = true;
    last = moved;
    requestAnimationFrame(trot);
  }
}, { passive: true });

if (foot) {
  const quay = document.createElement("div");
  quay.className = "dwf-quay";
  quay.setAttribute("aria-hidden", "true");
  quay.innerHTML = `<div class="dwf-yard"><i class="dwf-pruner" hidden><i></i><b>PRUNE!</b></i><i class="dwf-pid"><i></i><b></b></i></div>`;
  foot.before(quay);
  yard = quay.firstElementChild as HTMLElement;
  prunerEl = yard.querySelector<HTMLElement>(".dwf-pruner");
  pidEl = yard.querySelector<HTMLElement>(".dwf-pid");
  yard.style.setProperty("--pruner", `url("${pixelUrl({ rows: sheet([pruner(0), pruner(1), pruner(2)]), colors: PRUNER }, 2)}")`);
  yard.style.setProperty("--pid", `url("${pixelUrl({ rows: sheet([pid(0), pid(1), pid(2)]), colors: PID }, 2)}")`);

  // Stacks one or two high, with a gap here and there, and one stopped already, so a Pruner comes by soon after the quay's seen.
  const slots = Math.max(3, Math.floor((yard.clientWidth - 48) / SLOT));
  const heights = [2, 1, 2, 0, 2, 1, 0, 1, 2, 2, 0, 1, 2, 1];
  for (let i = 0; i < slots; i++) {
    stacks.push([]);
    for (let j = 0; j < heights[i % heights.length]; j++) addCan(i, true, false);
  }
  full = everyCan().length;
  pick(everyCan()).el.click();

  pidEl!.style.translate = `${pidX}px 0`;
  pidOn = true;
  const bark = pidEl!.querySelector("b")!;
  let hush = 0;
  pidEl!.addEventListener("click", () => {
    const all = everyCan(), up = all.filter((c) => c.up).length;
    bark.textContent = `Woof. ${up} Up, ${all.length - up} Exited.`;
    bark.classList.toggle("is-right", pidX > yard!.clientWidth - 200);
    bark.classList.add("is-on");
    clearTimeout(hush);
    hush = setTimeout(() => bark.classList.remove("is-on"), 2200);
  });

  visible(quay, (seen) => {
    quaySeen = seen;
    if (seen) setTimeout(prune, 2500);
  });
  // Every so often a container's program finishes by itself, and it exits.
  setInterval(() => {
    if (!quaySeen || document.hidden || calm.matches || pruning || Math.random() > 0.3) return;
    const up = everyCan().filter((c) => c.up);
    if (up.length > 2) pick(up).el.click();
  }, 9000);
}
