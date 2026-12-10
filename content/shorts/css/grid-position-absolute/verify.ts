// The general claims the Short makes, checked in a real headless Chrome before
// it renders (the Short's own page is checked frame by frame by its stamps):
//   with nothing above it positioned, position: absolute; top: 0; right: 0
//   puts the lamp in the corner of the page (the initial containing block, the
//   viewport), not of the lounge, at every page width the Short shows;
//   position: relative on the lounge puts it in the lounge's top right corner
//   and, with no offsets, doesn't move the lounge at all; "any position but
//   static makes a frame": absolute, fixed and sticky on the lounge do it too,
//   and static doesn't; the nearest positioned ancestor wins over one further
//   up; and the frame is the lounge's padding box (inside a border), which
//   is why the lamp sits flush in the corner.
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const { room, item, page: pg } = short;
const lampCss: string[] = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.add === `.${item.name}`).map((a: any) => a.css));
const fix: string[] = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.add === `.${room.name}`).map((a: any) => a.css));
const widths: number[] = [pg.w, ...short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.resize).map((a: any) => a.resize[0]))];

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };
const eq = (a: number, b: number) => Math.abs(a - b) < 1 / 32;

if (JSON.stringify(lampCss) !== JSON.stringify(["position: absolute", "top: 0", "right: 0"])) throw new Error(`the lamp's declarations aren't the lesson's: ${lampCss}`);
if (JSON.stringify(fix) !== JSON.stringify(["position: relative"])) throw new Error(`the lounge's declaration isn't the lesson's: ${fix}`);

const browser = await chromium.launch();
const page = await browser.newPage();
type Got = { vw: number; vh: number; room: number[]; pad: number[]; house: number[]; lamp: number[] };
// A page of this size, its body padded as the Short's is; the lounge (inside an
// optional house), the lamp inside the lounge.
async function lay(width: number, roomCss: string[], opts: { house?: string; border?: string } = {}): Promise<Got> {
  await page.setViewportSize({ width, height: pg.h });
  return page.evaluate(({ body, house, rcss, lcss }) => {
    document.documentElement.style.overflow = "hidden";
    document.body.style.cssText = `margin:0;padding:${body}`;
    document.body.innerHTML = `<div id=h style="${house}"><div id=r style="${rcss}"><div id=l style="${lcss}"></div></div></div>`;
    const b = (id: string) => { const x = document.getElementById(id)!.getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom]; };
    const r = document.getElementById("r")!, rb = r.getBoundingClientRect();
    const de = document.documentElement;
    return { vw: de.clientWidth, vh: de.clientHeight, room: b("r"), house: b("h"), lamp: b("l"),
             pad: [rb.left + r.clientLeft, rb.top + r.clientTop, rb.left + r.clientLeft + r.clientWidth] };
  }, { body: pg.padding.map((p: number) => p + "px").join(" "), house: opts.house ?? "",
       rcss: [`width:${room.w}px`, `height:${room.h}px`, opts.border ?? "", ...roomCss].join(";"),
       lcss: [`width:${item.w}px`, `height:${item.h}px`, ...lampCss].join(";") });
}
const inRoomCorner = (g: Got) => eq(g.lamp[2], g.pad[2]) && eq(g.lamp[1], g.pad[1]);
const inPageCorner = (g: Got) => eq(g.lamp[2], g.vw) && eq(g.lamp[1], 0);
const [pt, , , pl] = pg.padding;

for (const w of widths) {
  const trap = await lay(w, []);
  need(inPageCorner(trap) && !inRoomCorner(trap), `${w}px page, lounge static: the lamp's top right is the page's (${trap.lamp[2]}, ${trap.lamp[1]}), not the lounge's`);
  const fixed = await lay(w, fix);
  need(inRoomCorner(fixed) && !inPageCorner(fixed), `${w}px page, lounge position: relative: the lamp's top right is the lounge's (${fixed.lamp[2]}, ${fixed.lamp[1]})`);
  need(eq(fixed.room[0], pl) && eq(fixed.room[1], pt) && JSON.stringify(fixed.room) === JSON.stringify(trap.room), `${w}px page: position: relative with no offsets leaves the lounge where it was`);
}
for (const p of ["relative", "absolute", "fixed", "sticky"]) {
  const g = await lay(pg.w, [`position: ${p}`]);
  need(inRoomCorner(g), `lounge position: ${p}: the lamp goes to the lounge's corner`);
}
need(inPageCorner(await lay(pg.w, ["position: static"])), "lounge position: static: the lamp goes to the page's corner");
const nested = await lay(pg.w, [], { house: "position: relative; padding: 6px" });
need(eq(nested.lamp[2], nested.house[2]) && eq(nested.lamp[1], nested.house[1]) && !inRoomCorner(nested), "only a house above the lounge positioned: the lamp goes to the house's corner");
const both = await lay(pg.w, fix, { house: "position: relative; padding: 6px" });
need(inRoomCorner(both), "house and lounge both positioned: the nearest, the lounge, wins");
const bordered = await lay(pg.w, fix, { border: "border: 5px solid black" });
need(inRoomCorner(bordered) && eq(bordered.lamp[2], bordered.room[2] - 5) && eq(bordered.lamp[1], bordered.room[1] + 5), "with a border on the lounge, the lamp sits inside it: the padding box");
console.log(`(${await browser.version()})`);
await browser.close();
if (fails.length) process.exit(1);
