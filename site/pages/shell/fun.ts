// Yes, Shell!'s page: a bit of the line at the Standard Inn, in a strip of its
// own under the hero. Nothing else is in that strip, so nothing here can
// cover text, a link or a button.
//
// - The ticket printer: click it and it prints a ticket, a real line of shell,
//   which goes up on the rail and pushes the others along the pass; the one
//   off the end is taken. Somebody on the line calls back "Heard!". Left
//   alone it prints one now and then, as ticket machines do.
// - The pans: a mouse passing over one makes its burner flare; click or tap
//   one and it tosses what's in it.
// - Steam rises off the pans, the flames flicker, and the pointer is a
//   chef's knife.
//
// Under reduced motion nothing moves: tickets still print, straight onto the
// rail, and the steam and flames stand still.

import { calm, mouse } from "../shared/page.ts";
import { pixelUrl, sheet, type Art } from "../shared/pixel.ts";

const here = (document.currentScript as HTMLScriptElement | null)?.src ?? location.href;
const CAST = ["chef", "shell", "dev"].map((who) => new URL(`../img/shell/cast_${who}.png`, here).href);

/** What the printer prints: one pipe stage a line, every one real shell, none longer than a ticket. */
const ORDERS: string[][] = [
  ["grep beef orders.txt", "| head -n 2"],
  ["sort orders.txt", "| uniq -c"],
  ["wc -l orders.txt"],
  ["grep -c fries orders.txt"],
  ["cut -d, -f2 menu.csv", "| sort"],
  ["grep -v veggie orders.txt"],
  ["tail -n 3 orders.txt"],
  ["sort -n tips.txt", "| tail -n 1"],
  ['echo "86 soup" >> board'],
  ["ls", "| wc -l"],
  ["grep -i onion notes.txt"],
  ["cut -d, -f1 menu.csv", "| sort", "| uniq"],
  ["head -n 1 orders.txt"],
];

// --- Drawing ---------------------------------------------------------------

const KNIFE: Art = {
  rows: [
    "kk..............",
    "kwk.............",
    "kswk............",
    ".kswk...........",
    "..kswk..........",
    "...kswk.........",
    "....kswk........",
    ".....kswk.......",
    "......kswk......",
    ".......kssgk....",
    "........kggbk...",
    ".........kbbbk..",
    "..........kbrbk.",
    "...........kbbbk",
    "............kbrk",
    ".............kk.",
  ],
  colors: { k: "#0b0e14", w: "#ffffff", s: "#b8c2cc", g: "#8b939c", b: "#8a5a2b", r: "#e8d8a8" },
};

const PRINTER: Art = {
  rows: [
    ".......pppppppppppp.......",
    ".......pqqqqqqqqqqp.......",
    "...kkkkppppppppppppkkkk...",
    "..kllllssssssssssssllllk..",
    "..kggggkkkkkkkkkkkkggggk..",
    ".kllllllllllllllllllllllk.",
    "kggggggggggggggggggggggggk",
    "kggggggggggggggggggggggggk",
    "kgggggggggggggggggggggeggk",
    "kggggggggggggggggggggggggk",
    "kgddddddddddddgggggggggggk",
    "kggggggggggggggggggggggggk",
    "kgddddddddddddggggggrrrggk",
    "kggggggggggggggggggggggggk",
    "kgddddddddddddgggggggggggk",
    "kggggggggggggggggggggggggk",
    "kggggggggggggggggggggggggk",
    "kddddddddddddddddddddddddk",
    "kddddddddddddddddddddddddk",
    ".kkkkkkkkkkkkkkkkkkkkkkkk.",
    "..kk..................kk..",
  ],
  colors: { k: "#0b0e14", l: "#eef0ee", g: "#c9cfd6", d: "#8b939c", s: "#3d4856", p: "#f2f0e6", q: "#b9b7aa", e: "#78de91", r: "#c22c22" },
};

const PAN: Art = {
  rows: [
    "kkkkkkkkkkkkkkkkkk......",
    "kllllllllllllllllk......",
    "kggggggggggggggggkkkkkkk",
    "kggggggggggggggggkhhhhhk",
    ".kggggggggggggggk.kkkkkk",
    "..kddddddddddddk........",
    "...kkkkkkkkkkkk.........",
  ],
  colors: { k: "#0b0e14", l: "#8d98a4", g: "#3a4048", d: "#23272d", h: "#6b4226" },
};

const FLAME: Art = {
  rows: sheet([
    ["..o....o....o...", ".oyo..oyo..oyo..", ".oyyo.oyyooyyo..", "bbbbbbbbbbbbbbbb"],
    ["...o....o....o..", "..oyo..oyo..oyo.", ".oyyoooyyo.oyyo.", "bbbbbbbbbbbbbbbb"],
  ]),
  colors: { o: "#f59e2e", y: "#ffd16b", b: "#4a8bff" },
};

/** A burner turned right up: flames licking up round the sides of the pan. */
function burst(): Art {
  const rows: string[] = [];
  const tall = Array.from({ length: 22 }, (_, x) => {
    const edge = Math.min(x, 21 - x);
    const n = Math.sin(x * 12.9898) * 43758.5453;
    return edge === 0 ? 0 : Math.round((6 + 10 * (n - Math.floor(n))) * Math.min(1, edge / 3));
  });
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 22; x++) {
      const up = 16 - y, h = tall[x];
      row += up > h ? "." : up > h - 2 ? "r" : up > h * 0.45 ? "o" : "y";
    }
    rows.push(row);
  }
  return { rows, colors: { r: "#e8502a", o: "#f59e2e", y: "#ffd16b" } };
}

/** What's in each pan: an egg, a steak, greens. */
const FOOD: Art[] = [
  { rows: [".wwww..", "wwwyyw.", "wwwyyww", ".wwwww."], colors: { w: "#f6f4ec", y: "#ffc22e" } },
  { rows: [".fmmmm.", "fmmmmmm", "mmmmmmf", ".mmmmf."], colors: { m: "#8a3a22", f: "#e8c8a8" } },
  { rows: ["..v.V..", ".vVvvV.", "vVvVvvV", ".vvVvv."], colors: { v: "#3f8a35", V: "#78de91" } },
];

const STEAM: Art = {
  rows: [".s...", "ss...", ".ss..", "..ss.", "..st.", ".tt..", ".t...", "..t..", "...t."],
  colors: { s: "rgba(226, 232, 240, 0.5)", t: "rgba(226, 232, 240, 0.28)" },
};

/** White subway tile, at night. */
function tiles(): Art {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) row += y % 8 === 0 || x === (y < 8 ? 0 : 8) ? "u" : y % 8 === 1 ? "h" : "t";
    rows.push(row);
  }
  return { rows, colors: { t: "#222b36", h: "#2c3745", u: "#151a21" } };
}

// --- The strip -------------------------------------------------------------

const hero = document.querySelector(".ys-hero");
const strip = document.createElement("div");
strip.className = "ysf";
strip.setAttribute("aria-hidden", "true");
const urls: Record<string, Art> = { tiles: tiles(), printer: PRINTER, pan: PAN, flame: FLAME, burst: burst(), steam: STEAM };
for (const [name, art] of Object.entries(urls)) strip.style.setProperty(`--ysf-${name}`, `url("${pixelUrl(art)}")`);
const pans = FOOD.map((food) =>
  `<i class="ysf-pan"><i class="ysf-steam"></i><i class="ysf-steam"></i><i class="ysf-flame"></i><i class="ysf-skillet"></i><i class="ysf-food" style="--food:url('${pixelUrl(food)}')"></i></i>`).join("");
strip.innerHTML = `
<div class="ysf-wall"></div>
<div class="ysf-in">
  <i class="ysf-rail"></i>
  <i class="ysf-head"><img alt="" src="${CAST[0]}"></i>
  <i class="ysf-bubble"></i>
  <i class="ysf-stove">${pans}</i>
  <i class="ysf-printer"></i>
</div>
<div class="ysf-counter"></div>`;
if (hero) hero.after(strip);

const inner = strip.querySelector<HTMLElement>(".ysf-in")!;
const rail = strip.querySelector<HTMLElement>(".ysf-rail")!;
const printer = strip.querySelector<HTMLElement>(".ysf-printer")!;
const stove = strip.querySelector<HTMLElement>(".ysf-stove")!;
const head = strip.querySelector<HTMLElement>(".ysf-head")!;
const face = head.querySelector("img")!;
const bubble = strip.querySelector<HTMLElement>(".ysf-bubble")!;

if (mouse.matches) document.body.style.cursor = `url("${pixelUrl(KNIFE, 2)}") 0 0, auto`;

// --- Tickets ---------------------------------------------------------------

type Ticket = { el: HTMLElement; x: number };
const tickets: Ticket[] = [];
let number = 400 + Math.floor(Math.random() * 300), next = Math.floor(Math.random() * ORDERS.length);
let railLeft = 0, pitch = 0, room = 1;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** One stage of a line, coloured the way the page colours commands, options, files and pipes. */
function stage(line: string): string {
  let first = true;
  return line.split(" ").map((word) => {
    let kind = "a";
    if (word === "|" || word === ">>" || word === ">") kind = "p";
    else if (first) { kind = "c"; first = false; }
    else if (word.startsWith("-")) kind = "o";
    else if (/\.\w+$|^board$/.test(word)) kind = "f";
    return `<span class="ysf-${kind}">${esc(word)}</span>`;
  }).join(" ");
}

function write(): HTMLElement {
  const el = document.createElement("i");
  el.className = "ysf-ticket";
  const table = 1 + Math.floor(Math.random() * 12);
  el.innerHTML = `<b>#${String(++number).padStart(4, "0")} T${table}</b>${ORDERS[next++ % ORDERS.length].map(stage).join("\n")}`;
  el.style.rotate = `${(Math.random() * 4 - 2).toFixed(1)}deg`;
  el.dataset.table = String(table);
  inner.append(el);
  return el;
}

/** Where the rail runs, and so how many tickets it holds, at this width. */
function measure(): void {
  const width = inner.clientWidth;
  railLeft = printer.offsetLeft + printer.offsetWidth + 14;
  const end = width - stove.offsetWidth - (head.offsetParent ? 100 : 14);
  rail.style.left = `${railLeft - 6}px`;
  rail.style.width = `${Math.max(0, end - railLeft + 12)}px`;
  const probe = tickets[0]?.el.offsetWidth ?? 0;
  pitch = probe + 14;
  room = pitch ? Math.max(1, Math.floor((end - railLeft) / pitch)) : 1;
  while (tickets.length > room) tickets.pop()!.el.remove();
  place(false);
}

function place(moving: boolean): void {
  tickets.forEach((t, i) => {
    t.x = railLeft + i * pitch;
    t.el.classList.toggle("is-moving", moving);
    t.el.style.translate = `${t.x}px 0`;
  });
}

let printed = -Infinity;
function print(): void {
  const now = performance.now();
  if (now - printed < 800) return; // the printer is still going
  printed = now;
  const el = write();
  tickets.unshift({ el, x: 0 });
  if (!pitch) measure();
  // The oldest goes along to the pass.
  while (tickets.length > room) {
    const gone = tickets.pop()!.el;
    gone.classList.add("is-gone");
    if (calm.matches) gone.remove();
    else setTimeout(() => gone.remove(), 600);
  }
  place(!calm.matches);
  call(`Heard${Math.random() < 0.4 ? `, table ${el.dataset.table}` : ""}!`);
  if (calm.matches) return;
  printer.classList.add("is-printing");
  setTimeout(() => printer.classList.remove("is-printing"), 700);
  // Out of the slot in jerks, then up onto the rail.
  const fromX = printer.offsetLeft + (printer.offsetWidth - el.offsetWidth) / 2;
  const fromY = printer.offsetTop + 9 - el.offsetHeight - el.offsetTop; // its foot in the slot
  el.animate([
    { translate: `${fromX}px ${fromY}px`, scale: "0.4 0", easing: "steps(4, end)" },
    { translate: `${fromX}px ${fromY}px`, scale: "0.4 0.4", offset: 0.45, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" },
    { translate: `${railLeft}px 0`, scale: "1 1" },
  ], { duration: 1100 });
}

let calling = 0, caller = 0;
function call(words: string): void {
  clearTimeout(calling);
  if (head.offsetParent) face.src = CAST[caller++ % CAST.length];
  bubble.textContent = words;
  strip.classList.add("is-calling");
  calling = setTimeout(() => strip.classList.remove("is-calling"), 1700);
}

printer.addEventListener("click", print);
for (let i = 0; i < 2; i++) tickets.unshift({ el: write(), x: 0 });
measure();
addEventListener("resize", measure, { passive: true });
document.fonts?.ready.then(measure); // the tickets' width is in the ticket font's ch

// The machine that won't stop, while anybody can see it.
let seen = false, timer = 0;
const awake = () => seen && !document.hidden;
function later(first = false): void {
  clearTimeout(timer);
  if (!awake() || calm.matches) return;
  timer = setTimeout(() => {
    if (awake() && !calm.matches) print();
    later();
  }, first ? 4000 : 16000 + Math.random() * 16000);
}
const wake = () => {
  strip.classList.toggle("is-away", !awake());
  if (awake()) later(printed < 0); else clearTimeout(timer);
};
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(strip);
document.addEventListener("visibilitychange", wake);

// --- Pans ------------------------------------------------------------------

for (const pan of strip.querySelectorAll<HTMLElement>(".ysf-pan")) {
  const flame = pan.querySelector<HTMLElement>(".ysf-flame")!;
  const flare = () => {
    if (calm.matches) return;
    flame.classList.remove("is-flare");
    void flame.offsetWidth; // start it again if it was still going
    flame.classList.add("is-flare");
  };
  flame.addEventListener("animationend", (event) => { if (event.animationName === "ysf-flare") flame.classList.remove("is-flare"); });
  pan.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse" && mouse.matches) flare(); });
  pan.addEventListener("click", () => {
    if (calm.matches) return;
    flare();
    const spin = Math.random() < 0.5 ? -360 : 360;
    pan.querySelector(".ysf-food")!.animate([
      { translate: "0 0", rotate: "0deg" },
      { translate: "0 -70px", rotate: `${spin / 2}deg`, offset: 0.45, easing: "cubic-bezier(0.5, 0, 0.8, 0.6)" },
      { translate: "0 0", rotate: `${spin}deg` },
    ], { duration: 800, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" });
    pan.querySelector(".ysf-skillet")!.animate([{ rotate: "0deg" }, { rotate: "-9deg", offset: 0.15 }, { rotate: "0deg", offset: 0.4 }], { duration: 800 });
  });
}
