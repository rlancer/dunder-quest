// Curb Your Oxidation's page gets a few things from the Westside (curb.css draws them):
//
// - Palm shadows sway over the sunny page, out in its margins.
// - On a wide screen, a pair of eyes peers in from the right-hand edge and
//   follows the pointer. Keep it still and they narrow; bring it close and
//   they widen. Click them and rustc explains that they've borrowed it.
// - Click an empty patch of page and the moment freezes: grain, a slow push
//   in, and a black title card with a petty episode title.
//
// All of it is decoration: hidden from readers, out of the keyboard's way,
// and still for anybody who has asked for less motion.

import { pixelUrl } from "../shared/pixel.ts";
import { calm, layer, mouse } from "../shared/page.ts";

// Palm shadows: a crown of drooping fronds drawn in code, one shadow colour.

function palm(): string[] {
  const W = 56, H = 50, cx = 26, cy = 16;
  const grid = Array.from({ length: H }, () => Array<string>(W).fill("."));
  const dot = (x: number, y: number) => {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i >= 0 && i < W && j >= 0 && j < H) grid[j][i] = "x";
  };
  // [angle, length, droop]: each frond arcs out and down under its own weight.
  const fronds = [[-170, 24, 10], [-140, 22, 12], [-110, 14, 9], [-70, 15, 10], [-38, 23, 12], [-8, 25, 10], [150, 17, 6], [30, 18, 6]];
  for (const [angle, length, droop] of fronds) {
    const [dx, dy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
    for (let t = 0; t <= 1; t += 0.02) {
      const x = cx + dx * length * t, y = cy + dy * length * t + droop * t * t;
      dot(x, y);
      dot(x, y + 1);
      // Leaflets hang off both sides, shorter towards the tip.
      if (t > 0.15 && Math.round(t * 50) % 3 === 0) {
        const leaf = 5 * (1 - t) + 1;
        for (let s = 1; s <= leaf; s++) {
          dot(x - dy * s * 0.6, y + dx * s * 0.6 + s * 0.5);
          dot(x + dy * s * 0.6, y - dx * s * 0.6 + s * 0.5);
        }
      }
    }
  }
  for (let y = cy; y < H; y++) for (let w = -1; w <= 1; w++) dot(cx + (y - cy) * 0.18 + w, y); // the trunk
  return grid.map((row) => row.join(""));
}

const shade = layer("cy-palms", true);
const art = pixelUrl({ rows: palm(), colors: { x: "#5a3a14" } }, 5);
for (const side of ["left", "right"]) {
  const tree = document.createElement("i");
  tree.className = `cy-palm cy-palm-${side}`;
  tree.style.backgroundImage = `url("${art}")`;
  shade.append(tree);
}

// The eyes at the edge

const EYE = { w: 6, h: 4, y: 7, at: [4, 14] }; // in the eyes' own pixels: size, top row, left of each
const SCALE = 4;
const peek = document.createElement("div");
peek.className = "cy-peek";
peek.setAttribute("aria-hidden", "true");
const canvas = document.createElement("canvas");
canvas.width = 26;
canvas.height = 16;
peek.append(canvas);
const pen = canvas.getContext("2d")!;
const wide = matchMedia("(min-width: 1300px)");

let px = innerWidth / 2, py = innerHeight / 2, moved = 0, running = false, footerUp = false, sulking = false;

/** Draw the eyes looking at the pointer, as open as `open` rows (4 wide open, 1 a slit). */
function draw(open: number): void {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = "#0d0b0c";
  pen.fillRect(2, 0, 24, 16); // the dark it peers out of, its near corners cut
  pen.fillRect(1, 1, 1, 14);
  pen.fillRect(0, 2, 1, 12);
  const box = canvas.getBoundingClientRect();
  for (const left of EYE.at) {
    const ex = box.left + (left + EYE.w / 2) * SCALE, ey = box.top + (EYE.y + EYE.h / 2) * SCALE;
    const look = Math.atan2(py - ey, px - ex), near = Math.hypot(px - ex, py - ey);
    const reach = Math.min(1, near / 200);
    const top = EYE.y + Math.floor((EYE.h - open) / 2) + (open === 1 ? 1 : 0);
    pen.fillStyle = "#f7f0db";
    pen.fillRect(left, top, EYE.w, open);
    pen.fillStyle = "#0d0b0c";
    if (open >= 3) for (const [cx, cy] of [[left, top], [left + EYE.w - 1, top], [left, top + open - 1], [left + EYE.w - 1, top + open - 1]]) pen.fillRect(cx, cy, 1, 1); // rounder
    const dx = Math.round(Math.cos(look) * 2 * reach), dy = Math.round(Math.sin(look) * 1.4 * reach);
    const pupil = Math.max(top, Math.min(top + open - 2, EYE.y + 1 + dy));
    pen.fillRect(left + 2 + dx, pupil, 2, Math.min(2, open));
    // The brows come down as the eyes narrow, lower on the inside: suspicion.
    pen.fillStyle = "#fad41c";
    const brow = EYE.y - 2 + (open <= 2 ? 1 : 0);
    const inner = left < 10 ? left + EYE.w - 2 : left;
    pen.fillRect(left, brow, EYE.w, 1);
    pen.fillRect(inner, brow + (open <= 3 ? 1 : 0), 2, 1);
  }
}

/** How open the eyes are: wide when the pointer's near or just moved, a slit when it's been still a while. */
function openness(now: number): number {
  const box = peek.getBoundingClientRect();
  if (Math.hypot(px - (box.left + box.width / 2), py - (box.top + box.height / 2)) < 160) return 4;
  const still = now - moved;
  return still < 900 ? 4 : still < 1800 ? 3 : still < 2900 ? 2 : 1;
}

function frame(now: number): void {
  const open = openness(now);
  draw(open);
  if (open > 1 || now - moved < 3000) requestAnimationFrame(frame);
  else running = false;
}

function wake(): void {
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
}

function showPeek(): void {
  peek.classList.toggle("is-in", wide.matches && mouse.matches && !calm.matches && !footerUp && !sulking && moved > 0);
}

if (!calm.matches) {
  document.body.append(peek);
  draw(4);
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !mouse.matches || !wide.matches || calm.matches) return;
    px = event.clientX;
    py = event.clientY;
    moved = performance.now();
    showPeek();
    wake();
  }, { passive: true });
  wide.addEventListener("change", showPeek);
  // The footer's words run nearly edge to edge: the eyes go when it comes up.
  const foot = document.querySelector(".foot");
  if (foot) {
    new IntersectionObserver(([entry]) => {
      footerUp = entry.isIntersecting;
      showPeek();
    }, { rootMargin: "0px 0px -50% 0px" }).observe(foot);
  }
  peek.addEventListener("click", () => {
    if (peek.querySelector(".cy-borrow")) return;
    const note = document.createElement("p");
    note.className = "cy-borrow";
    note.innerHTML = "<b>error[E0502]</b>: cannot borrow <code>`cursor`</code> as mutable because it is also borrowed as immutable";
    peek.append(note);
    // They give it back: the note goes, then so do they, for a little while.
    setTimeout(() => {
      note.remove();
      sulking = true;
      showPeek();
      setTimeout(() => { sulking = false; showPeek(); }, 4000);
    }, 3800);
  });
}

// Freeze frame

const EMPTY = "html, body, main, .section, .cy-hero, .cy-title, .ep, .ep-grid, .ep-meta, .rules, .cast, .guide, .loop, .rulebook, .foot";
const TITLES = [
  "The Click Nobody Asked For",
  "The Borrowed Pixel",
  "Who Clicks on Nothing?",
  "The Second Mutable Reference",
  "Dropped at the End of Scope",
  "The Unwritten Rule of White Space",
  "Moved, Not Copied",
  "A Lifetime Too Short",
];
let told = 0, frozen = false;
const main = document.querySelector<HTMLElement>("main");

function freeze(x: number, y: number): void {
  if (!main) return;
  frozen = true;
  const box = main.getBoundingClientRect();
  main.style.transformOrigin = `${x - box.left}px ${y - box.top}px`;
  if (!calm.matches) main.classList.add("cy-frozen");
  const still = layer("cy-freeze");
  still.innerHTML = `<div class="cy-grain"></div><div class="cy-card"><p>Curb Your Oxidation</p><b></b></div>`;
  still.querySelector("b")!.textContent = TITLES[told++ % TITLES.length];
  const cut = setTimeout(() => still.classList.add("is-card"), calm.matches ? 0 : 700);
  const over = setTimeout(thaw, calm.matches ? 2600 : 3000);
  function thaw(): void {
    clearTimeout(cut);
    clearTimeout(over);
    main!.classList.remove("cy-frozen");
    still.remove();
    removeEventListener("pointerdown", thaw);
    removeEventListener("keydown", thaw);
    removeEventListener("wheel", thaw);
    setTimeout(() => { frozen = false; }, 600);
  }
  // Anything they do next unfreezes it, so it never gets in the way.
  setTimeout(() => {
    addEventListener("pointerdown", thaw);
    addEventListener("keydown", thaw);
    addEventListener("wheel", thaw, { passive: true });
  });
}

addEventListener("click", (event) => {
  if (frozen || event.button !== 0 || event.detail === 0) return; // keyboard "clicks" have nowhere to freeze
  if (!mouse.matches) return; // the card covers the page for a moment: worth it for a click, not for a stray tap on a phone
  if (!(event.target as Element).matches?.(EMPTY)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text
  freeze(event.clientX, event.clientY);
});
