// The home page's cameos (the lanes site/build.ts lays out, moved by the
// .cm-* rules in style.css) do their turns on their own. This adds what a
// mouse can do to them: the scenery behind them slides a little with the
// pointer, each layer by its own amount; the squire and Null leave their
// turns to chase it along their lanes, and go back when it stops; and the
// head on the wall nearest the pointer comes up for a look. None of it runs
// for touch, or for anybody who has asked for less motion.

const still = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover) and (pointer: fine)");

/** Somebody who follows the pointer along their lane. */
type Led = { el: HTMLElement; lane: HTMLElement; speed: number; x: number; on: boolean };

const IDLE = 5000; // ms without the pointer moving before everybody goes back to what they were doing
const led: Led[] = [];
for (const [selector, speed] of [[".cm-squire", 150], [".cm-null", 120]] as const) {
  const el = document.querySelector<HTMLElement>(selector);
  const lane = el?.closest<HTMLElement>(".lane");
  if (el && lane) led.push({ el, lane, speed, x: 0, on: false });
}
const scenes = [...document.querySelectorAll<HTMLElement>(".scene")];
const wall = document.querySelector<HTMLElement>(".wall-in");
const heads = wall ? [...wall.querySelectorAll<HTMLElement>(".peek")] : [];

let px = 0, py = 0, moved = -Infinity, last = 0, running = false;
let near: HTMLElement | null = null;

function lookOver(head: HTMLElement | null): void {
  if (head === near) return;
  if (near) {
    const was = near;
    was.classList.remove("is-near");
    was.classList.add("is-leaving");
    setTimeout(() => was.classList.remove("is-leaving"), 240);
  }
  near = head;
  near?.classList.remove("is-leaving");
  near?.classList.add("is-near");
}

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const awake = now - moved < IDLE;
  let busy = false;

  for (const who of led) {
    const lane = who.lane.getBoundingClientRect();
    const width = who.el.offsetWidth;
    const chase = awake && lane.bottom > 0 && lane.top < innerHeight && who.el.offsetParent !== null;
    if (chase && !who.on) {
      who.x = who.el.getBoundingClientRect().left - lane.left; // from wherever the turn had them
      who.el.classList.add("is-led");
      who.on = true;
    }
    if (!who.on) continue;
    busy = true;
    // Chasing, they stop under the pointer; let go, they walk off the left end, where their turn starts.
    const to = chase ? Math.max(0, Math.min(lane.width - width, px - lane.left - width / 2)) : -width - 24;
    const gap = to - who.x;
    const step = Math.sign(gap) * Math.min(Math.abs(gap), who.speed * dt);
    who.x += step;
    const moving = Math.abs(gap) > 1;
    who.el.classList.toggle("is-moving", moving);
    who.el.style.translate = `${who.x.toFixed(1)}px 0`;
    if (moving) who.el.style.scale = step < 0 ? "-1 1" : "1 1";
    if (!chase && !moving) {
      who.el.classList.remove("is-led", "is-moving");
      who.el.style.translate = who.el.style.scale = "";
      who.on = false;
    }
  }

  if (wall) {
    const box = wall.getBoundingClientRect();
    let best: HTMLElement | null = null, bestGap = 150;
    if (awake && py > box.top - 220 && py < box.bottom + 220) {
      for (const head of heads) {
        if (head.offsetParent === null) continue;
        const at = head.getBoundingClientRect();
        const gap = Math.abs(at.left + at.width / 2 - px);
        if (gap < bestGap) { best = head; bestGap = gap; }
      }
    }
    lookOver(best);
    if (best) busy = true;
  }

  if (busy || awake) requestAnimationFrame(frame);
  else running = false;
}

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || still.matches || !mouse.matches) return;
  px = event.clientX;
  py = event.clientY;
  moved = performance.now();
  const lean = ((px / innerWidth) * 2 - 1).toFixed(3);
  for (const scene of scenes) scene.style.setProperty("--px", lean);
  if (!running) {
    running = true;
    last = moved;
    requestAnimationFrame(frame);
  }
}, { passive: true });
