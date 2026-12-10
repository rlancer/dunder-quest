// The general claims the Short makes, checked in a real headless Chrome before
// it renders (the Short's own barn is checked frame by frame by its stamps).
// What's on top is Chrome's own hit test, document.elementFromPoint, at the
// middle of the lamp's shade, which hangs out of the loft over the hall:
//   with the loft position: relative; z-index: 1 and the hall position:
//   relative; z-index: 2, the lamp (position: absolute) is under the hall with
//   no z-index and still under it with z-index: 9999 (Chrome's computed
//   z-indexes are 1, 9999 and 2, so the 9999 isn't simply ignored);
//   inside the loft the 9999 does count: it beats a sibling in the loft with
//   z-index: 5 across its cord, that a z-index of 1 loses to;
//   the loft at z-index: 3 puts the lamp over the hall, and doesn't move a box;
//   the loft's z-index taken off (position: relative still on) puts the 9999
//   over the hall too ("no stacking context, and the 9999 takes on the hall");
//   and opacity below 1, a transform, or isolation: isolate on the loft, with
//   no z-index, each make it a stacking context again and the lamp goes back
//   under the hall.
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const { room, item, page: pg } = short;
const hallDef = short.others[0];
const acts = short.beats.flatMap((b: any) => b.do ?? []);
const lampAdds: string[] = acts.filter((a: any) => a.add === `.${item.name}`).map((a: any) => a.css);
const loftSwaps = acts.filter((a: any) => a.swap === `.${room.name}`).map((a: any) => [a.css, a.to]);

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

if (JSON.stringify(room.css) !== JSON.stringify(["position: relative", "z-index: 1"])) throw new Error(`the loft's declarations aren't the lesson's: ${room.css}`);
if (JSON.stringify(hallDef.css) !== JSON.stringify(["position: relative", "z-index: 2"])) throw new Error(`the hall's declarations aren't the lesson's: ${hallDef.css}`);
if (JSON.stringify(item.css) !== JSON.stringify(["position: absolute"])) throw new Error(`the lamp's declarations aren't the lesson's: ${item.css}`);
if (JSON.stringify(lampAdds) !== JSON.stringify(["z-index: 9999"])) throw new Error(`the lamp's added declarations aren't the lesson's: ${lampAdds}`);
if (JSON.stringify(loftSwaps) !== JSON.stringify([["z-index: 1", "z-index: 3"]])) throw new Error(`the loft's fix isn't the lesson's: ${loftSwaps}`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: pg.w, height: pg.h } });
type Got = { top: string; z: string[]; loft: number[]; hall: number[] };
// The barn as the Short's page builds it: the loft (holding the lamp, and an
// optional beam), then the hall; sizes and where the lamp hangs are the same.
async function lay(loftCss: string[], lampCss: string[], beam = ""): Promise<Got> {
  return page.evaluate(({ body, l, m, h, b }) => {
    document.documentElement.style.overflow = "hidden";
    document.body.style.cssText = `margin:0;padding:${body}`;
    document.body.innerHTML = `<div id=loft style="${l}"><div id=lamp style="${m}"><div id=shade style="width:18px;height:0;border-bottom:22px solid orange;border-left:8px solid transparent;border-right:8px solid transparent;margin-top:42px"></div></div>${b ? `<div id=beam style="${b}"></div>` : ""}</div><div id=hall style="${h}"></div>`;
    const g = (id: string) => document.getElementById(id)!;
    for (const id of ["loft", "hall"]) g(id).style.background = "#ccc";
    if (b) g("beam").style.background = "#333";
    // At the shade's middle (over the hall), or, with a beam, at the lamp's middle up in the loft, on the beam.
    const s = g(b ? "beam" : "shade").getBoundingClientRect(), lb = g("lamp").getBoundingClientRect(), lo = g("loft").getBoundingClientRect();
    const px = (lb.left + lb.right) / 2, py = (s.top + s.bottom) / 2;
    if (b && !(py > lo.top && py < lo.bottom && py > lb.top && px > s.left && px < s.right)) throw new Error("the beam's test point isn't in the loft, on the lamp and the beam");
    const hit = document.elementFromPoint(px, py);
    const top = !hit ? "none" : g("lamp").contains(hit) ? "lamp" : hit.id;
    const box = (id: string) => { const x = g(id).getBoundingClientRect(); return [x.left, x.top, x.width, x.height]; };
    return { top, z: ["loft", "lamp", "hall"].map((id) => getComputedStyle(g(id)).zIndex), loft: box("loft"), hall: box("hall") };
  }, { body: pg.padding.map((p: number) => p + "px").join(" "),
       l: [`width:${room.w}px`, `height:${room.h}px`, ...loftCss].join(";"),
       m: [`width:${item.w}px`, `height:${item.h}px`, `left:${item.left}px`, `top:${item.top}px`, ...lampCss].join(";"),
       h: [`width:${hallDef.w}px`, `height:${hallDef.h}px`, ...hallDef.css].join(";"), b: beam });
}

const start = await lay(room.css, item.css);
need(start.top === "hall", `before: the lamp's shade is under the hall (top: ${start.top})`);
const trap = await lay(room.css, [...item.css, ...lampAdds]);
need(trap.top === "hall", `lamp z-index: 9999, loft z-index: 1, hall z-index: 2: the shade is still under the hall (top: ${trap.top})`);
need(JSON.stringify(trap.z) === JSON.stringify(["1", "9999", "2"]), `Chrome keeps every z-index: loft ${trap.z[0]}, lamp ${trap.z[1]}, hall ${trap.z[2]}`);

// Inside the loft, the 9999 counts: a beam in the loft at z-index: 5, across the lamp's cord.
const beam = `position:absolute;left:${item.left - 10}px;top:${item.top + 8}px;width:${item.w + 20}px;height:16px;z-index:5`;
const inside = await lay(room.css, [...item.css, ...lampAdds], beam);
need(inside.top === "lamp", `inside the loft, the lamp's 9999 beats a beam at z-index: 5 (top: ${inside.top})`);
const insideLow = await lay(room.css, [...item.css, "z-index: 1"], beam);
need(insideLow.top === "beam", `inside the loft, a lamp at z-index: 1 loses to that beam (top: ${insideLow.top})`);

const fixedCss = room.css.map((c: string) => (c === loftSwaps[0][0] ? loftSwaps[0][1] : c));
const fixed = await lay(fixedCss, [...item.css, ...lampAdds]);
need(fixed.top === "lamp", `loft ${fixedCss.join("; ")}: the lamp's shade is over the hall (top: ${fixed.top})`);
need(JSON.stringify(fixed.loft) === JSON.stringify(trap.loft) && JSON.stringify(fixed.hall) === JSON.stringify(trap.hall), "raising the loft moves no box");
const fixedNo9999 = await lay(fixedCss, item.css);
console.log(`     (the loft at 3 with the lamp at auto: top is ${fixedNo9999.top}; not a claim)`);

const dropped = await lay(["position: relative"], [...item.css, ...lampAdds]);
need(dropped.top === "lamp" && dropped.z[0] === "auto", `the loft's z-index off (position: relative, z-index ${dropped.z[0]}): the 9999 is over the hall (top: ${dropped.top})`);

for (const ctx of ["opacity: 0.99", "transform: translateX(0)", "isolation: isolate"]) {
  const g = await lay(["position: relative", ctx], [...item.css, ...lampAdds]);
  need(g.top === "hall" && g.z[0] === "auto", `loft position: relative; ${ctx}, no z-index: a stacking context again, and the 9999 is back under the hall (top: ${g.top})`);
}
console.log(`(${await browser.version()})`);
await browser.close();
if (fails.length) process.exit(1);
