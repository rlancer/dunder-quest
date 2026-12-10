// Flatmates.js's page gets a few things from the flat (flatmates.css draws them):
//
// - A Croydon drizzle cloud hangs in the hero's sky and drifts along it.
//   Click it and it drizzles; the drops collect in puddles underneath.
// - Clive and Jazz, in their cards, the bar and the footer, turn to face the
//   pointer.
// - Beside their cards, on a wide screen, the kettle. Click it and it boils,
//   and the REPL has something to say about the flat (all of it real Node).
//
// All of it is decoration: hidden from readers, out of the keyboard's way,
// and still for anybody who has asked for less motion.

import { pixelUrl } from "../shared/pixel.ts";
import { calm, mouse } from "../shared/page.ts";

const CLOUD = [
  "..............llll..................",
  "...........lllllllllll..............",
  "..........llllllllllll...lllll......",
  ".....llll.lllllllllllll.lllllllll...",
  "...lllllllllllllllllllllllllllllll..",
  "..llllllllllllllllllllllllllllllllll",
  ".mllllllllllllllllllllllllllllllllmm",
  "mmmlllllllllllllllllllllllllllllmmmm",
  "mmmmmmlllllllllllllllllllllllmmmmmmm",
  "mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm",
  ".mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm.",
  "..ddmmmmmmmmmmmmmmmmmmmmmmmmmmmmdd..",
  "....dddddddddddddddddddddddddddd....",
];
// Grey as a Croydon Tuesday, and greyer while it's raining.
const DRY = { l: "#b4b3c4", m: "#8b8a9e", d: "#68677c" };
const WET = { l: "#8d8ca0", m: "#6c6b80", d: "#4c4b5e" };

const KETTLE = [
  "....oooooooo........",
  "...owwwwwwwwo.......",
  "..oooooooooooo......",
  "ooowwwwwwwwwwwoooo..",
  "owswwwwwwwwwwwo..o..",
  ".oowbbwwwwwwwwo..o..",
  "..owbbwwwwwwwwo..o..",
  "..owbbwwwwwwwwo..o..",
  "..owbbwwwwwwwwo..o..",
  "..owbbwwwwwwwwoooo..ooooooo..",
  "..owwwwwwwwwwso.....orrjrro..",
  "..osssssssssssso....orjjjrooo",
  ".oooooooooooooooo...orrrrro.o",
  ".ogggggggggLgggggo..orrrrrooo",
  ".oooooooooooooooo...ooooooo..",
];
// A white plastic jug kettle and Jazz's mug, outlined light enough to stand out on the dark page.
const KETTLE_COLORS = { o: "#6c6b80", w: "#ece6d6", s: "#b5ae9c", b: "#7fb0e8", g: "#3b3c55", r: "#fa6b61", j: "#f7de1f" };

// What the REPL says when the kettle boils, in turn. Every answer is what Node prints.
const REPL = [
  [["in", "kettle.boil()"], ["log", "Tea, Clive?"], ["ret", "undefined"]],
  [["in", "typeof milk"], ["ret", "'undefined'"]],
  [["in", "mugs.filter(m => m.clean)"], ["ret", "[]"]],
  [["in", '"2" * "sugars"'], ["ret", "NaN"]],
  [["in", "jazz.washUp()"], ["err", "Uncaught TypeError: jazz.washUp is not a function"]],
];

const hero = document.querySelector<HTMLElement>(".fm-hero");
const copy = hero?.querySelector<HTMLElement>(".hero-copy");

// The drizzle cloud

if (hero && copy) {
  const sky = document.createElement("div");
  sky.className = "fm-sky";
  sky.setAttribute("aria-hidden", "true");
  const cloud = document.createElement("div");
  cloud.className = "fm-cloud";
  cloud.style.setProperty("--dry", `url("${pixelUrl({ rows: CLOUD, colors: DRY }, 4)}")`);
  cloud.style.setProperty("--wet", `url("${pixelUrl({ rows: CLOUD, colors: WET }, 4)}")`);
  sky.append(cloud);
  hero.append(sky);

  const puddles: { el: HTMLElement; x: number; w: number }[] = [];
  let floor = 0, raining = false;

  /** Where the hero's words end on the right, so the rain can fall clear of them. */
  function wordsRight(): number {
    let right = 0;
    const range = document.createRange();
    const walk = document.createTreeWalker(copy!, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      right = Math.max(right, range.getBoundingClientRect().right);
    }
    for (const el of copy!.querySelectorAll("a, button")) right = Math.max(right, el.getBoundingClientRect().right);
    return right - hero!.getBoundingClientRect().left;
  }

  // Where it drifts, and where its rain lands: beside the words if there's room,
  // otherwise across the sky with the rain stopping above them.
  function place(): void {
    const box = hero!.getBoundingClientRect();
    const width = cloud.offsetWidth;
    const from = wordsRight() + 24, to = box.width - width - 16;
    let a: number, b: number;
    if (to - from >= 160) {
      [a, b] = [from, to];
      floor = box.height - 10;
    } else {
      [a, b] = [12, Math.max(12, box.width - width - 12)];
      const words = copy!.firstElementChild?.getBoundingClientRect().top ?? box.bottom;
      floor = words - box.top - 6; // the puddle sits on the prompt line
    }
    cloud.style.left = `${a}px`;
    cloud.style.setProperty("--span", `${b - a}px`);
    cloud.style.setProperty("--drift", `${Math.max(20, (b - a) / 9)}s`);
    sky.style.setProperty("--floor", `${floor}px`);
  }
  place();
  addEventListener("resize", place, { passive: true });
  document.fonts?.ready.then(place);

  /** A drop has landed at x: it splashes and joins the nearest puddle, or starts one. */
  function land(x: number): void {
    let puddle = puddles.find((p) => Math.abs(p.x - x) < 70);
    if (!puddle && puddles.length >= 5) puddle = puddles.reduce((a, b) => (Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b));
    if (!puddle) {
      const el = document.createElement("i");
      el.className = "fm-puddle";
      sky.append(el);
      puddle = { el, x, w: 16 };
      puddles.push(puddle);
    }
    puddle.w = Math.min(180, puddle.w + 3);
    puddle.el.style.left = `${puddle.x - puddle.w / 2}px`;
    puddle.el.style.width = `${Math.round(puddle.w / 4) * 4}px`;
    if (calm.matches) return;
    const splash = document.createElement("i");
    splash.className = "fm-splash";
    splash.style.left = `${x}px`;
    sky.append(splash);
    splash.addEventListener("animationend", () => splash.remove());
  }

  cloud.addEventListener("click", () => {
    if (raining) return;
    const box = hero.getBoundingClientRect();
    const at = cloud.getBoundingClientRect();
    const middle = at.left - box.left + at.width / 2;
    if (calm.matches) {
      // Nothing falls; the puddle is just there, as if you'd looked away.
      for (let i = 0; i < 12; i++) land(middle);
      return;
    }
    raining = true;
    cloud.classList.add("is-raining");
    const top = at.bottom - box.top - 10;
    let left = 70;
    const timer = setInterval(() => {
      if (--left < 0) {
        clearInterval(timer);
        cloud.classList.remove("is-raining");
        raining = false;
        return;
      }
      const drop = document.createElement("i");
      drop.className = "fm-drop";
      const x = at.left - box.left + 12 + Math.random() * (at.width - 24);
      const fall = floor - top;
      drop.style.left = `${x}px`;
      drop.style.top = `${top}px`;
      drop.style.setProperty("--fall", `${fall}px`);
      drop.style.setProperty("--time", `${(fall / 650 + Math.random() * 0.12).toFixed(2)}s`);
      sky.append(drop);
      drop.addEventListener("animationend", () => {
        drop.remove();
        land(x);
      });
    }, 45);
  });

  // No need to drift while nobody can see it.
  new IntersectionObserver(([entry]) => cloud.classList.toggle("is-away", !entry.isIntersecting)).observe(hero);
}

// Clive and Jazz look round at the pointer

const heads = [...document.querySelectorAll<HTMLImageElement>(".mates img, .fm .brand img, .fm .foot img")];
let px = 0, looking = false;

function look(): void {
  looking = false;
  for (const head of heads) {
    const box = head.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) continue;
    head.classList.toggle("fm-faces-left", px < box.left + box.width / 2);
  }
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches || !mouse.matches) return;
  px = event.clientX;
  if (!looking) {
    looking = true;
    requestAnimationFrame(look);
  }
}, { passive: true });

// The kettle

const flat = document.querySelector<HTMLElement>("#heads");
if (flat) {
  const kettle = document.createElement("div");
  kettle.className = "fm-kettle";
  kettle.setAttribute("aria-hidden", "true");
  kettle.style.setProperty("--off", `url("${pixelUrl({ rows: KETTLE, colors: { ...KETTLE_COLORS, L: "#22212d" } }, 3)}")`);
  kettle.style.setProperty("--on", `url("${pixelUrl({ rows: KETTLE, colors: { ...KETTLE_COLORS, L: "#ff5a4a" } }, 3)}")`);
  flat.append(kettle);
  let turn = 0, busy = false;

  function say(lines: string[][]): void {
    const bubble = document.createElement("div");
    bubble.className = "fm-repl";
    kettle.append(bubble);
    lines.forEach(([kind, text], i) => {
      const line = document.createElement("p");
      line.className = `is-${kind}`;
      line.textContent = kind === "in" ? `> ${text}` : text;
      if (!calm.matches) line.style.animationDelay = `${i * 0.5}s`;
      bubble.append(line);
    });
    setTimeout(() => {
      bubble.remove();
      busy = false;
    }, 3000 + lines.length * 900);
  }

  kettle.addEventListener("click", () => {
    if (busy) return;
    busy = true;
    const lines = REPL[turn++ % REPL.length];
    if (calm.matches) {
      say(lines);
      return;
    }
    kettle.classList.add("is-boiling");
    for (let i = 0; i < 6; i++) {
      const puff = document.createElement("i");
      puff.className = "fm-steam";
      puff.style.animationDelay = `${0.5 + i * 0.25}s`;
      puff.style.setProperty("--sway", `${(Math.random() - 0.5) * 16}px`);
      kettle.append(puff);
      puff.addEventListener("animationend", () => puff.remove());
    }
    setTimeout(() => {
      kettle.classList.remove("is-boiling");
      say(lines);
    }, 1900);
  });
}
